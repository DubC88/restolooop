import { database, story, call, session } from "./store.mjs";
import assert from "node:assert/strict";
try {
  const db = await database();
  const { key, venues } = await story(db);
  const run = (role, op, arg = "", i = 0, detail = "") =>
    db.transaction((tx) => call(tx, key + role, op, venues[i].id, arg, detail));
  assert.equal((await run("diner", "card")).progress, 4);
  const { id, token } = await run("diner", "visit");
  await assert.rejects(run("staff", "view", id, 1));
  await assert.rejects(run("diner", "approve", id));
  await assert.rejects(run("staff", "report"));
  assert.equal((await run("staff", "scan", token)).id, id);
  await Promise.all(["staff", "owner"].map((a) => run(a, "approve", id)));
  const card = await run("diner", "card");
  assert.equal(card.progress, 0);
  assert.equal(card.wallet.length, 1);
  const use = await run("diner", "redeem", card.wallet[0].id);
  await run("staff", "view", use.id);
  await run("staff", "approve", use.id);
  await run("staff", "approve", use.id);
  await assert.rejects(run("diner", "redeem", card.wallet[0].id));
  const report = await run("owner", "report");
  assert.equal(report.today, 1);
  assert.equal(report.visits, 5);
  assert.equal(report.issued, 1);
  assert.equal(report.used, 1);
  assert.equal(report.repeat, 1);
  assert.equal(
    (await run("admin", "reverse", id, 0, "correction")).spent,
    true,
  );
  await assert.rejects(run("admin", "reverse", id, 0, "twice"));
  assert.equal(
    (await db.query("select sum(delta)::int n from passport.stamp_ledger"))
      .rows[0].n,
    4,
  );
  const other = await story(db, 0, true);
  await assert.rejects(
    db.transaction((tx) =>
      call(tx, key + "owner", "report", other.venues[0].id),
    ),
  );
  assert.equal(
    (
      await db.transaction((tx) =>
        call(tx, other.key + "diner", "card", other.venues[0].id),
      )
    ).gold,
    true,
  );
  const manage = (role, op, loc = null, payload = {}) =>
    db.transaction(async (tx) => {
      await session(tx, key + role);
      return (
        await tx.query("select api.manage($1,$2,$3) result", [
          op,
          loc,
          JSON.stringify(payload),
        ])
      ).rows[0].result;
    });
  const draft = (
    await manage("owner", "submit", null, {
      name: "Test",
      city: "Laval",
      area: "Vimont",
      address: "Test",
      terms_fr: "test",
      terms_en: "test",
      reward_fr: "test",
      reward_en: "test",
      days: 1,
      target: 2,
    })
  ).id;
  await assert.rejects(manage("owner", "approve_application", draft));
  await assert.rejects(manage("owner", "publish", draft, { accept: "yes" }));
  await manage("admin", "approve_application", draft);
  assert.equal(
    (await manage("owner", "applications")).applications[0].state,
    "draft",
  );
  await manage("owner", "publish", draft, { accept: "yes" });
  await manage("owner", "rotate", draft);
  await manage("owner", "pause", draft);
  await manage("owner", "resume", draft);
  await manage("admin", "suspend", draft);
  await assert.rejects(
    db.transaction((tx) => call(tx, key + "owner", "report", draft)),
  );
  const second = (op, arg) =>
    db.transaction((tx) =>
      call(tx, other.key + "diner", op, other.venues[0].id, arg),
    );
  assert.deepEqual(
    await run(
      "diner",
      "preferences",
      "save",
      0,
      JSON.stringify({ areas: ["Vimont"], tastes: ["brunch"] }),
    ),
    { areas: ["Vimont"], tastes: ["brunch"] },
  );
  const old = await second("visit");
  const fresh = await second("visit");
  assert.equal(
    (
      await db.transaction((tx) =>
        call(tx, other.key + "staff", "view", other.venues[0].id, old.id),
      )
    ).status,
    "cancelled",
  );
  assert.equal((await second("cancel", fresh.id)).status, "cancelled");
  const loc = venues[1].id;
  for (let person = 0; person < 5; person++) {
    const sub = key + "person" + person;
    await db.transaction(async (tx) => {
      await session(tx, sub);
      await tx.query("select api.identity(true)");
      await call(tx, sub, "enroll", loc, "1");
      for (const age of person < 2
        ? [40, 10]
        : person === 2
          ? [40, 40]
          : person === 3
            ? [40]
            : [2]) {
        const { id } = await call(tx, sub, "visit", loc);
        await call(tx, key + "staff", "view", loc, id);
        await call(tx, key + "staff", "approve", loc, id);
        await tx.query(
          "update passport.visits set local_date=current_date-$1::int,confirmed_at=now()-$1::int*interval '1 day' where request_id=$2",
          [age, id],
        );
      }
    });
  }
  assert.deepEqual(
    (
      await db.query(
        "select passport.retention($1,current_date-60,current_date,30) c",
        [loc],
      )
    ).rows[0].c,
    { eligible: 4, returned: 2, excluded: 1 },
  );
  await db.close();
  console.log("Counter, access, ledger and Gold passed");
} catch (e) {
  console.error(e.message, e.where, e.detail, e.position);
  process.exit(1);
}
