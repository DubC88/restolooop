import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createClient } from "@supabase/supabase-js";
import { configured } from "@/lib/config";
const demoMode = process.env.NEXT_PUBLIC_RESTO_MODE === "demo";
const limit = new Map<string, number>();
export async function POST(req: NextRequest) {
  const origin = demoMode
    ? process.env.DEMO_ORIGIN || "http://localhost:3000"
    : process.env.PILOT_ORIGIN;
  const fail = (error: string, status = 403) =>
    NextResponse.json(
      { error, incident: crypto.randomUUID().slice(0, 8) },
      { status },
    );
  if (
    !origin ||
    req.headers.get("origin") !== origin ||
    !req.headers.get("content-type")?.startsWith("application/json") ||
    Number(req.headers.get("content-length") ?? Infinity) > 2048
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
      )
    )
      return fail("invalid");
    const key =
      Math.floor(Date.now() / 60000) +
      "/" +
      ((demoMode && req.cookies.get("rl-space")?.value) ||
        req.headers.get("x-real-ip") ||
        "local");
    if (limit.size > 1000) limit.clear();
    limit.set(key, (limit.get(key) || 0) + 1);
    if (limit.get(key)! > 240) return fail("busy", 429);
    if (process.env.NEXT_PUBLIC_RESTO_MODE === "demo")
      return await (await import("@/lib/demo")).demo(req, op, loc, arg, detail);
    if (!configured()) return fail("setup", 503);
    if (["pair", "reset"].includes(op)) return fail("denied");
    const session = await auth();
    if (
      !session.userId ||
      session.sessionClaims?.iss !== process.env.CLERK_ISSUER
    )
      return fail("login", 401);
    const db = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_PUBLISHABLE_KEY!,
      { accessToken: () => session.getToken(), db: { schema: "api" } },
    );
    const { data, error } =
      op === "preferences"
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
        ["denied", "repeat", "terms", "expired", "used", "closed"].includes(
          e.message,
        )
        ? e.message
        : "unavailable",
    );
  }
}
