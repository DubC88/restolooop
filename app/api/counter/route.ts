import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createClient } from "@supabase/supabase-js";
import { configured, expectedIssuer, sameIssuer } from "@/lib/config";

const limit = new Map<string, number>();

function sameOrigin(req: NextRequest) {
  // Fetch Metadata is set by the browser itself, so it still proves
  // same-origin when a preview proxy rewrites Host/X-Forwarded-Host.
  const site = req.headers.get("sec-fetch-site");
  if (site === "same-origin") return true;
  if (site === "cross-site") return false;
  const origin = req.headers.get("origin");
  if (!origin) return false;
  let host: string;
  try {
    host = new URL(origin).host;
  } catch {
    return false;
  }
  const allowed = new Set<string>();
  for (const value of [
    req.nextUrl.host,
    req.headers.get("host"),
    ...(req.headers.get("x-forwarded-host")?.split(",") ?? []),
  ])
    if (value?.trim()) allowed.add(value.trim());
  for (const value of [
    process.env.APP_ORIGIN,
    process.env.VERCEL_URL,
    process.env.VERCEL_BRANCH_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL,
  ]) {
    if (!value) continue;
    try {
      allowed.add(
        new URL(value.startsWith("http") ? value : `https://${value}`).host,
      );
    } catch {}
  }
  return allowed.has(host);
}

export async function POST(req: NextRequest) {
  const fail = (error: string, status = 403) =>
    NextResponse.json(
      { error, incident: crypto.randomUUID().slice(0, 8) },
      { status },
    );
  if (
    !sameOrigin(req) ||
    !req.headers.get("content-type")?.startsWith("application/json") ||
    Number(req.headers.get("content-length") ?? Infinity) > 4096
  )
    return fail("denied");
  try {
    const {
      op,
      loc = "",
      arg = "",
      detail = "",
      payload = {},
    } = await req.json();
    if (
      ![op, loc, arg, detail].every(
        (v) => typeof v === "string" && v.length <= 300,
      ) ||
      typeof payload !== "object" ||
      payload === null ||
      Array.isArray(payload)
    )
      return fail("invalid");
    const ip =
      req.headers.get("x-real-ip") ||
      req.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
      "local";
    const key = Math.floor(Date.now() / 60000) + "/" + ip;
    if (limit.size > 1000) limit.clear();
    limit.set(key, (limit.get(key) || 0) + 1);
    if (limit.get(key)! > 240) return fail("busy", 429);
    if (["pair", "reset"].includes(op)) return fail("denied");
    if (!configured()) return fail("setup", 503);
    const session = await auth();
    if (
      !session.userId ||
      !sameIssuer(session.sessionClaims?.iss, expectedIssuer())
    )
      return fail("login", 401);
    const db = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_PUBLISHABLE_KEY!,
      { accessToken: () => session.getToken(), db: { schema: "api" } },
    );
    const { data, error } =
      op === "onboarding"
        ? await db.rpc("onboarding", { op: arg, payload })
        : op === "preferences"
        ? await db.rpc("preferences", { arg, detail })
        : op === "manage"
          ? await db.rpc("manage", { op: arg, loc: loc || null, payload })
          : op === "init" || op === "join"
            ? await db.rpc("workspace", {
                join_diner: op === "join",
                invite: arg || null,
              })
            : await db.rpc("counter", {
                op: op === "open" ? "card" : op,
                loc,
                arg,
                detail,
              });
    if (error) throw Error(error.message);
    if (op === "init" || op === "join")
      data.live = {
        actor: data.actor,
        url: process.env.SUPABASE_URL,
        key: process.env.SUPABASE_PUBLISHABLE_KEY,
      };
    return NextResponse.json(data, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (e) {
    return fail(
      e instanceof Error &&
        [
          "denied",
          "invalid",
          "repeat",
          "terms",
          "expired",
          "used",
          "closed",
        ].includes(e.message)
        ? e.message
        : "unavailable",
    );
  }
}
