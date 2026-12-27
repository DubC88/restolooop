import "server-only";
import { database, story, call } from "../tests/store.mjs";
import { NextRequest, NextResponse } from "next/server";
type Space = Awaited<ReturnType<typeof story>> & {
  until: number;
  first: boolean;
  pair: string;
};
type Store = { db: ReturnType<typeof database>; spaces: Map<string, Space> };
const host = globalThis as typeof globalThis & { fiction?: Store };
export async function demo(
  req: NextRequest,
  op: string,
  loc: string,
  arg: string,
  detail: string,
) {
  const store = (host.fiction ??= {
    db: database(),
    spaces: new Map<string, Space>(),
  });
  const db = await store.db;
  for (const [k, s] of store.spaces)
    if (s.until < Date.now()) store.spaces.delete(k);
  let space = store.spaces.get(req.cookies.get("rl-space")?.value ?? "");
  if (op === "pair") {
    space = [...store.spaces.values()].find((x) => x.pair === arg);
    if (!space) throw Error("expired");
  } else if (op === "reset" || (!space && op === "init")) {
    if (store.spaces.size >= 64) throw Error("busy");
    if (space) store.spaces.delete(space.key);
    space = {
      ...(await story(db, arg === "zero" ? 0 : 4, arg === "gold")),
      until: Date.now() + 7200000,
      first: arg !== "zero",
      pair: crypto.randomUUID(),
    };
    store.spaces.set(space.key, space);
  }
  if (!space) throw Error("expired");
  if (["init", "reset", "pair"].includes(op)) {
    const res = NextResponse.json({ venues: space.venues, pair: space.pair });
    res.cookies.set("rl-space", space.key, {
      sameSite: "lax",
      httpOnly: true,
      maxAge: 7200,
      secure: req.nextUrl.protocol === "https:",
    });
    return res;
  }
  if (!space.venues.some((v: { id: string }) => v.id === loc))
    throw Error("denied");
  if (op === "open") {
    op = space.first && space.venues[0].id === loc ? "visit" : "card";
    if (op === "visit") space.first = false;
  }
  const role = ["queue", "scan", "view", "approve", "reject"].includes(op)
    ? "staff"
    : op === "report"
      ? "owner"
      : ["review", "reverse"].includes(op)
        ? "admin"
        : "diner";
  const sub = space.key + role;
  return NextResponse.json(
    await db.transaction((tx) => call(tx, sub, op, loc, arg, detail)),
  );
}
