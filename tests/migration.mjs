import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
import assert from "node:assert/strict";

const MIGRATION = "20261229000001_onboarding_progress.sql";
const files = readdirSync("supabase/migrations").sort();
assert.ok(files.includes(MIGRATION));

const db = new PGlite();
await db.exec(readFileSync("tests/local.sql", "utf8"));
for (const file of files.filter((name) => name < MIGRATION))
  await db.exec(readFileSync("supabase/migrations/" + file, "utf8"));
await db.exec("insert into passport.trusted_issuers values('fiction')");

const claims = (sub) =>
  JSON.stringify({
    sub,
    iss: "fiction",
    sid: "local",
    role: "authenticated",
    verified: true,
  });
async function session(tx, sub) {
  await tx.query("select set_config('request.jwt.claims',$1,true)", [
    claims(sub),
  ]);
}
async function rpc(sub, op, payload = {}) {
  return db.transaction(async (tx) => {
    await session(tx, sub);
    return (
      await tx.query("select api.onboarding($1,$2) data", [
        op,
        JSON.stringify(payload),
      ])
    ).rows[0].data;
  });
}
const stamp = (value) => (value ? new Date(value).toISOString() : null);
const snapshot = async (ids) =>
  (
    await db.query(
      `select pr.id, pr.display_name,
         mp.completed_at, to_jsonb(mp)->>'onboarding_step' onboarding_step,
         p.member_no, p.issued_at,
         (select count(*)::int from passport.passport_welcome_stamps w where w.member_id=pr.id) welcome,
         (select count(*)::int from passport.member_areas ma where ma.member_id=pr.id) areas,
         (select count(*)::int from passport.member_interests mi where mi.member_id=pr.id) tastes,
         (select count(*)::int from passport.consents c where c.user_id=pr.id and c.purpose='marketing') marketing,
         mt.waitlist_no
       from passport.profiles pr
       left join passport.members mt on mt.id=pr.id
       left join passport.member_preferences mp on mp.member_id=pr.id
       left join passport.passports p on p.member_id=pr.id
       where pr.id = any($1::uuid[])
       order by pr.id`,
      [ids],
    )
  ).rows.map((row) => ({
    ...row,
    completed_at: stamp(row.completed_at),
    issued_at: stamp(row.issued_at),
  }));

try {
  const done = await rpc("migrated-done", "complete", {
    firstName: "Terminé",
    areas: ["Villeray"],
    tastes: ["pizza"],
    marketing: true,
  });
  assert.equal(done.completed, true);
  const legacy = await db.transaction(async (tx) => {
    await session(tx, "migrated-legacy");
    return (await tx.query("select api.identity(true) id")).rows[0].id;
  });

  const before = await snapshot([done.actor, legacy]);
  const doneBefore = before.find((row) => row.id === done.actor);
  const legacyBefore = before.find((row) => row.id === legacy);
  assert.equal(doneBefore.onboarding_step, null);
  assert.equal(legacyBefore.member_no, null);
  assert.equal(legacyBefore.completed_at, null);

  await db.exec(readFileSync("supabase/migrations/" + MIGRATION, "utf8"));
  const after = await snapshot([done.actor, legacy]);
  const doneAfter = after.find((row) => row.id === done.actor);
  const legacyAfter = after.find((row) => row.id === legacy);

  // Completed member keeps every value; only the step is backfilled.
  assert.deepEqual(doneAfter, { ...doneBefore, onboarding_step: "complete" });

  // Incomplete member is not reclassified as complete and gains no passport.
  assert.deepEqual(legacyAfter, legacyBefore);

  await db.query(
    "insert into passport.member_preferences(member_id) values($1)",
    [legacy],
  );
  await assert.rejects(
    db.query(
      "update passport.member_preferences set onboarding_step='bogus' where member_id=$1",
      [legacy],
    ),
    /check constraint/i,
  );

  const progress = await rpc("migrated-legacy", "progress", {
    step: "nominate",
  });
  assert.equal(progress.completed, false);
  assert.equal(progress.step, "nominate");
  await assert.rejects(
    rpc("migrated-legacy", "complete", { firstName: "Ancien" }),
    /invalid/,
  );
  const legacyDone = await rpc("migrated-legacy", "complete", {
    firstName: "Ancien",
    areas: ["Rosemont"],
  });
  assert.equal(legacyDone.completed, true);
  assert.equal(legacyDone.step, "complete");
  assert.equal(
    legacyDone.memberNo,
    "RL-" + String(legacyBefore.waitlist_no).padStart(5, "0"),
  );

  await db.close();
  console.log("Onboarding progress migration and existing-member backfill passed");
} catch (e) {
  console.error(e.message, e.where, e.detail, e.position);
  process.exit(1);
}
