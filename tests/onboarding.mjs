import { database, session } from "./store.mjs";
import assert from "node:assert/strict";

const db = await database();
const rpc = (sub, op, payload = {}) =>
  db.transaction(async (tx) => {
    await session(tx, sub);
    return (
      await tx.query("select api.onboarding($1,$2) data", [
        op,
        JSON.stringify(payload),
      ])
    ).rows[0].data;
  });
const count = async (sql, args = []) =>
  Number((await db.query(sql, args)).rows[0].n);

try {
  const grants = await db.query(
    "select has_function_privilege('authenticated','api.onboarding(text,jsonb)','execute') auth, has_function_privilege('anon','api.onboarding(text,jsonb)','execute') anon, has_function_privilege('authenticated','passport.onboarding_state(uuid)','execute') state",
  );
  assert.deepEqual(grants.rows[0], { auth: true, anon: false, state: false });

  const initial = await rpc("alice", "state");
  assert.equal(initial.member, false);
  assert.equal(initial.completed, false);
  assert.equal(initial.areas.length, 0);
  assert.ok(initial.launch.some((x) => x.name === "Ville-Marie"));
  await assert.rejects(rpc("alice", "progress", { step: "tastes" }), /denied/);

  const draft = {
    firstName: "Alice",
    areas: ["Vimont", "Villeray"],
    tastes: ["brunch", "sushi"],
    dining: ["date", "casual"],
    dietary: ["vegetarian"],
    budget: "moderate",
    nominations: [
      { name: "Chez Test", area: "Vimont", comment: "Bonne soupe" },
    ],
    marketing: true,
  };
  const alice = await rpc("alice", "complete", draft);
  assert.equal(alice.member, true);
  assert.equal(alice.completed, true);
  assert.equal(alice.step, "complete");
  assert.equal(alice.serial, 1);
  assert.equal(alice.memberNo, "RL-00001");
  assert.equal(alice.firstName, "Alice");
  assert.equal(alice.primary, "Vimont");
  assert.deepEqual(alice.areas, ["Vimont", "Villeray"]);
  assert.deepEqual(alice.tastes, ["brunch", "sushi"]);
  assert.deepEqual(alice.dining, ["date", "casual"]);
  assert.deepEqual(alice.dietary, ["vegetarian"]);
  assert.equal(alice.budget, "moderate");
  assert.equal(alice.marketing, true);
  assert.equal(alice.gold, false);
  assert.equal(alice.verified, 0);
  assert.ok(alice.welcome);
  assert.equal(alice.nominations.length, 1);
  assert.equal(alice.nominations[0].name, "Chez Test");

  const again = await rpc("alice", "complete", draft);
  assert.equal(again.welcome, alice.welcome);
  assert.equal(again.memberNo, alice.memberNo);
  assert.equal(again.step, "complete");
  assert.equal(
    (await rpc("alice", "progress", { step: "neighbourhood" })).step,
    "complete",
  );
  assert.equal(await count("select count(*) n from passport.passports"), 1);
  assert.equal(await count("select count(*) n from passport.passports"), 1);
  assert.equal(
    await count("select count(*) n from passport.passport_welcome_stamps"),
    1,
  );
  assert.equal(
    await count(
      "select count(*) n from passport.consents where purpose='marketing'",
    ),
    1,
  );
  assert.equal(
    await count("select count(*) n from passport.restaurant_nominations"),
    1,
  );
  assert.equal(
    await count(
      "select count(*) n from passport.visits where member_id=$1",
      [alice.actor],
    ),
    0,
  );

  for (const bad of [
    { prefs: { areas: ["Atlantis"] } },
    { prefs: { areas: ["Vimont", "Vimont"] } },
    { prefs: { tastes: ["nope"] } },
    { prefs: { tastes: [{ slug: "pizza" }] } },
    { prefs: { dietary: ["celery"] } },
    { prefs: { budget: "luxury" } },
    { prefs: { dining: "date" } },
    { complete: { ...draft, marketing: "yes" } },
    { complete: { ...draft, firstName: "x".repeat(61) } },
    { complete: { ...draft, invite: "not-a-token" } },
    { complete: { ...draft, areas: Array(7).fill("Vimont") } },
    { complete: { ...draft, areas: [] } },
    { complete: { firstName: "Sans quartier" } },
    { progress: { step: "complete" } },
    { progress: { step: "inconnu" } },
    { progress: {} },
    { progress: "tastes" },
    { nominations: { nominations: [{ name: "" }] } },
    { nominations: { nominations: [{ name: "a\nb" }] } },
    { nominations: { nominations: [{ name: "x".repeat(81) }] } },
    { nominations: { nominations: [{ name: "ok", comment: "x".repeat(301) }] } },
    { nominations: { nominations: Array(4).fill({ name: "x" }) } },
    { consent: { marketing: "yes" } },
    { consent: {} },
  ]) {
    const [op, payload] = Object.entries(bad)[0];
    await assert.rejects(
      rpc("alice", op, payload),
      /invalid/,
      JSON.stringify(bad),
    );
  }
  await assert.rejects(rpc("alice", "nope"), /invalid/);
  await assert.rejects(rpc("alice", "consent", "no"), /invalid/);

  const updated = await rpc("alice", "preferences", {
    areas: ["Chomedey"],
    tastes: ["pizza"],
    dining: [],
    dietary: [],
    budget: null,
  });
  assert.equal(updated.primary, "Chomedey");
  assert.deepEqual(updated.areas, ["Chomedey"]);
  assert.deepEqual(updated.tastes, ["pizza"]);
  assert.deepEqual(updated.dining, []);
  assert.deepEqual(updated.dietary, []);
  assert.equal(updated.budget, null);
  assert.equal(updated.completed, true);
  assert.equal(updated.firstName, "Alice");

  await db.query(
    "update passport.restaurant_nominations set status='contacted' where member_id=$1",
    [alice.actor],
  );
  const nominated = await rpc("alice", "nominations", {
    nominations: [
      { name: "Chez Test", area: "Chomedey", comment: "Mis à jour" },
      { name: "Deux", area: "", comment: "" },
      { name: "chez test", comment: "doublon ignoré" },
    ],
  });
  assert.equal(nominated.nominations.length, 2);
  const kept = nominated.nominations.find((n) => n.name === "Chez Test");
  assert.equal(kept.status, "contacted");
  assert.equal(kept.area, "Chomedey");
  assert.ok(nominated.nominations.some((n) => n.name === "Deux"));
  assert.equal(
    (await rpc("alice", "nominations", { nominations: [] })).nominations.length,
    0,
  );

  assert.equal((await rpc("alice", "consent", { marketing: false })).marketing, false);
  assert.equal((await rpc("alice", "consent", { marketing: false })).marketing, false);
  assert.equal(
    await count("select count(*) n from passport.consents where purpose='marketing'"),
    2,
  );
  assert.equal((await rpc("alice", "consent", { marketing: true })).marketing, true);
  assert.equal(
    await count("select count(*) n from passport.consents where purpose='marketing'"),
    3,
  );

  const invited = await rpc("alice", "invite");
  assert.match(invited.invite, /^[a-f0-9-]{36}$/);
  assert.equal(
    await count("select count(*) n from passport.invitations"),
    1,
  );

  await assert.rejects(rpc("stranger", "invite"), /denied/);
  await assert.rejects(
    rpc("stranger", "preferences", { areas: ["Vimont"] }),
    /denied/,
  );

  const bob = await rpc("bob", "complete", {
    firstName: "Bob",
    areas: ["Villeray"],
    invite: invited.invite,
    marketing: false,
  });
  assert.match(bob.memberNo, /^RL-[0-9]{5}$/);
  assert.notEqual(bob.memberNo, alice.memberNo);
  assert.equal(bob.gold, true);
  const aliceAfter = await rpc("alice", "state");
  assert.equal(aliceAfter.gold, true);
  assert.equal(aliceAfter.referrals, 1);
  const bobAgain = await rpc("bob", "complete", {
    firstName: "Bob",
    areas: ["Villeray"],
    invite: invited.invite,
  });
  assert.equal(bobAgain.welcome, bob.welcome);
  assert.equal((await rpc("alice", "state")).referrals, 1);
  assert.equal(await count("select count(*) n from passport.passports"), 2);

  const staffId = await db.transaction(async (tx) => {
    await session(tx, "staffer");
    return (await tx.query("select api.identity(false) id")).rows[0].id;
  });
  const loc = crypto.randomUUID();
  const code = crypto.randomUUID();
  await db.exec(
    `insert into passport.organizations values('${loc}','Bistrot Test');
     insert into passport.brands values('${loc}','Bistrot Test');
     insert into passport.locations(id,brand_id,org_id,area_id,name,slug,address,photo_key,status,approved_at)
      select '${loc}','${loc}','${loc}',id,'Bistrot Test','${loc}','Villeray','06','active',now() from passport.areas where name='Villeray';
     insert into passport.location_roles(location_id,user_id,role) values('${loc}','${staffId}','staff');
     insert into passport.placements(id,location_id,kind,label,is_default) values('${loc}','${loc}','counter','Comptoir',true);
     insert into passport.qr_links(code,placement_id) values('${code}','${loc}');
     insert into passport.programs(location_id,paused,repeat_warning_seconds) values('${loc}',false,0);
     insert into passport.rules(location_id,version,published_at,starts_at,threshold,minimum_cents,pre_tax,reward_fr,reward_en,terms_fr,terms_en,valid_days)
      values('${loc}',1,now(),now()-interval '1 day',5,0,true,'Café','Coffee','Achat','Purchase',30);
     insert into passport.locations(id,brand_id,org_id,area_id,name,slug,address,status)
      select gen_random_uuid(),'${loc}','${loc}',id,'En préparation','prep-${loc}','Vimont','draft' from passport.areas where name='Vimont';`,
  );

  const counter = (sub, op, arg = "") =>
    db.transaction(async (tx) => {
      await session(tx, sub);
      return (
        await tx.query("select api.counter($1,$2,$3) data", [op, loc, arg])
      ).rows[0].data;
    });
  await counter("alice", "enroll", "1");
  const { id } = await counter("alice", "visit");
  await db.transaction(async (tx) => {
    await session(tx, "staffer");
    await tx.query("select api.counter('view',$1,$2)", [loc, id]);
    await tx.query("select api.counter('approve',$1,$2)", [loc, id]);
  });
  const visited = await rpc("alice", "state");
  assert.equal(visited.verified, 1);
  assert.equal(visited.visits[0].name, "Bistrot Test");
  assert.equal(visited.visits[0].date.length, 10);
  assert.equal(visited.venues.length, 1);
  assert.equal(visited.venues[0].code, code);
  assert.equal(visited.venues[0].photo, "06");
  const status = (name) =>
    visited.launch.find((x) => x.name === name).status;
  assert.equal(status("Villeray"), "live");
  assert.equal(status("Vimont"), "recruiting");
  assert.equal(status("Chomedey"), "coming_soon");

  await db.query("update passport.members set suspended_at=now() where id=$1", [
    bob.actor,
  ]);
  await assert.rejects(rpc("bob", "state"), /denied/);
  await assert.rejects(rpc("alice", "state", { big: "x".repeat(5000) }), /invalid/);

  // Existing member from the earlier join flow: keep the waitlist number and
  // saved preferences, stay incomplete until the missing details are saved.
  const legacy = await db.transaction(async (tx) => {
    await session(tx, "legacy");
    const id = (await tx.query("select api.identity(true) id")).rows[0].id;
    await tx.query("select api.preferences($1,$2)", [
      "save",
      JSON.stringify({ areas: ["Rosemont"], tastes: ["sushi"] }),
    ]);
    return id;
  });
  const legacyState = await rpc("legacy", "state");
  assert.equal(legacyState.member, true);
  assert.equal(legacyState.completed, false);
  assert.equal(legacyState.step, null);
  assert.equal(legacyState.primary, null);
  assert.deepEqual(legacyState.areas, ["Rosemont"]);
  assert.deepEqual(legacyState.tastes, ["sushi"]);
  assert.equal(
    await count(
      "select count(*) n from passport.passports where member_id=$1",
      [legacy],
    ),
    0,
  );
  const resumed = await rpc("legacy", "progress", { step: "neighbourhood" });
  assert.equal(resumed.step, "neighbourhood");
  assert.equal(resumed.completed, false);
  await rpc("legacy", "consent", { marketing: true });
  const serial = legacyState.serial;
  const doneLegacy = await rpc("legacy", "complete", {
    firstName: "Ancien",
    areas: ["Rosemont"],
    tastes: ["sushi"],
    marketing: true,
  });
  assert.equal(doneLegacy.completed, true);
  assert.equal(doneLegacy.step, "complete");
  assert.equal(doneLegacy.memberNo, "RL-" + String(serial).padStart(5, "0"));
  assert.equal(doneLegacy.marketing, true);
  assert.equal(
    await count(
      "select count(*) n from passport.consents where user_id=$1 and purpose='marketing'",
      [legacy],
    ),
    1,
  );
  assert.equal(
    await count(
      "select count(*) n from passport.passports where member_id=$1",
      [legacy],
    ),
    1,
  );
  assert.equal(
    await count(
      "select count(*) n from passport.passport_welcome_stamps where member_id=$1",
      [legacy],
    ),
    1,
  );
  assert.deepEqual((await rpc("legacy", "state")).tastes, ["sushi"]);

  await assert.rejects(
    db.transaction(async (tx) => {
      await tx.exec("set local role authenticated");
      await tx.query("select count(*) from passport.passports");
    }),
    /permission denied/,
  );

  await db.close();
  console.log("Onboarding, passport, consent, referral and launch passed");
} catch (e) {
  console.error(e.message, e.where, e.detail, e.position);
  process.exit(1);
}
