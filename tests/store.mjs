import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
export async function database() {
  const db = new PGlite();
  await db.exec(readFileSync("tests/local.sql", "utf8"));
  for (const file of readdirSync("supabase/migrations").sort())
    await db.exec(readFileSync("supabase/migrations/" + file, "utf8"));
  await db.exec("insert into passport.trusted_issuers values('fiction')");
  return db;
}
export async function session(tx, sub) {
  await tx.query("select set_config('request.jwt.claims',$1,true)", [
    JSON.stringify({
      sub,
      iss: "fiction",
      sid: "local",
      role: "authenticated",
      verified: true,
    }),
  ]);
}
export async function call(tx, sub, op, loc, arg = "", detail = "") {
  await session(tx, sub);
  if (op === "preferences")
    return (
      await tx.query("select api.preferences($1,$2) as data", [arg, detail])
    ).rows[0].data;
  return (
    await tx.query("select api.counter($1,$2,$3,$4) as data", [
      op,
      loc,
      arg,
      detail,
    ])
  ).rows[0].data;
}
export async function story(db, count = 4, gold = false) {
  return db.transaction(async (tx) => {
    const key = crypto.randomUUID();
    const people = {};
    for (const role of ["diner", "staff", "owner", "admin", "friend"]) {
      await session(tx, key + role);
      people[role] = (
        await tx.query("select api.identity($1) id", [role === "diner"])
      ).rows[0].id;
    }
    if (gold) {
      await session(tx, key + "diner");
      await tx.exec(
        "set local search_path=passport,public;insert into invitations(inviter,code_digest) values(actor(),encode(sha256(convert_to('" +
          key +
          "','UTF8')),'hex'))",
      );
      await session(tx, key + "friend");
      await tx.query("select api.identity(true,$1)", [key]);
    }
    const venues = [];
    await tx.exec(
      "set local search_path=passport,public; insert into operators(user_id) values('" +
        people.admin +
        "')",
    );
    for (const [name, area, city, photo] of [
      ["Café Lune", "Villeray", "Montréal", "06"],
      ["Bol Minuit", "Vimont", "Laval", "04"],
    ]) {
      const id = crypto.randomUUID(),
        code = crypto.randomUUID();
      venues.push({
        id,
        name,
        area,
        city,
        photo,
        code: photo === "06" ? "demo-lune" : "demo-minuit",
      });
      await tx.exec(`insert into organizations values('${id}','${name}');
 insert into brands values('${id}','${name}');
 insert into areas(city,name) values('${city}','${area}') on conflict do nothing;
 insert into locations(id,brand_id,org_id,area_id,name,address,slug,status,approved_at) select '${id}','${id}','${id}',id,'${name}','${city}','${id}','active',now() from areas where name='${area}';
 insert into location_roles(location_id,user_id,role) values('${id}','${people.owner}','owner'),('${id}','${people.staff}','staff');
 insert into placements(id,location_id,kind,label,is_default) values('${id}','${id}','counter','Comptoir',true);
 insert into qr_links(code,placement_id) values('${code}','${id}');
 insert into programs(location_id,paused,repeat_warning_seconds) values('${id}',false,0);
 insert into rules(location_id,version,published_at,starts_at,threshold,minimum_cents,pre_tax,reward_fr,reward_en,terms_fr,terms_en,valid_days)
 values('${id}',1,now(),now()-interval '30 days',5,0,true,'Un petit café','One small coffee','Une étampe par achat. Café offert après 5 achats, valide 30 jours.','One stamp per purchase. Free coffee after 5 purchases, valid for 30 days.',30);`);
    }
    const loc = venues[0].id;
    const run = (role, op, arg) => call(tx, key + role, op, loc, arg);
    await run("diner", "enroll", "1");
    for (let i = count; i > 0; i--) {
      const { id } = await run("diner", "visit");
      await run("staff", "view", id);
      await run("staff", "approve", id);
      await tx.query(
        "update visits set confirmed_at=confirmed_at-$1::int*interval '1 day', local_date=local_date-$1::int where request_id=$2",
        [i, id],
      );
      await tx.query(
        "update requests set created_at=created_at-$1::int*interval '1 day',expires_at=expires_at-$1::int*interval '1 day',viewed_at=viewed_at-$1::int*interval '1 day',decided_at=decided_at-$1::int*interval '1 day' where id=$2",
        [i, id],
      );
    }
    await tx.query(
      "update programs set repeat_warning_seconds=900 where location_id=$1",
      [loc],
    );
    return { key, venues };
  });
}
