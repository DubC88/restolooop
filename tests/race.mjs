import { mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";
import { Pool } from "pg";
import { story, call } from "./store.mjs";
const dir = mkdtempSync(join(tmpdir(), "rl-"));
const bin =
  process.env.PGBIN || "node_modules/@embedded-postgres/linux-x64/native/bin";
const control = (...args) =>
  execFileSync(join(bin, "pg_ctl"), ["-D", dir + "/db", "-w", ...args]);
const pool = new Pool({ host: dir, user: "postgres", database: "postgres" });
const db = {
  async transaction(fn) {
    const c = await pool.connect();
    try {
      await c.query("begin");
      const result = await fn({
        query: c.query.bind(c),
        exec: c.query.bind(c),
      });
      await c.query("commit");
      return result;
    } catch (e) {
      await c.query("rollback");
      throw e;
    } finally {
      c.release();
    }
  },
};
execFileSync(join(bin, "initdb"), [
  "-U",
  "postgres",
  "--locale=C",
  "-E",
  "UTF8",
  "-D",
  dir + "/db",
  "-A",
  "trust",
]);
control("-l", dir + "/log", "-o", "-k " + dir + " -h ''", "start");
try {
  for (const file of [
    "tests/local.sql",
    ...readdirSync("supabase/migrations")
      .sort()
      .map((f) => "supabase/migrations/" + f),
  ])
    await pool.query(readFileSync(file, "utf8"));
  await pool.query("insert into passport.trusted_issuers values('fiction')");
  const { key, venues } = await story(db);
  const run = (role, op, arg = "") =>
    db.transaction((tx) => call(tx, key + role, op, venues[0].id, arg));
  const { id } = await run("diner", "visit");
  await run("staff", "view", id);
  await Promise.all(["staff", "owner"].map((role) => run(role, "approve", id)));
  const card = await run("diner", "card");
  assert.equal(card.history.length, 5);
  assert.equal(card.wallet.length, 1);
  const request = await run("diner", "redeem", card.wallet[0].id);
  await run("staff", "view", request.id);
  await Promise.all(
    ["staff", "owner"].map((role) => run(role, "approve", request.id)),
  );
  assert.equal((await run("owner", "report")).used, 1);
  await pool.query(
    "update passport.location_roles set revoked_at=now() where role='staff'",
  );
  await assert.rejects(run("staff", "approve", id), /denied/);
  await assert.rejects(
    db.transaction(async (tx) => {
      await tx.query("set local role anon");
      await tx.query("select * from passport.members");
    }),
    /permission denied/,
  );
  console.log("PostgreSQL race, revocation, anonymous denial passed");
} finally {
  await pool.end();
  control("stop");
  rmSync(dir, { recursive: true });
}
