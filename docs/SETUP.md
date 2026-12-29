# Setup and operator runbook

The app is a single Clerk + Supabase runtime. There is no demo mode and no separate pilot process. Without Clerk and Supabase environment variables only the public landing pages render; app routes show `RL-SETUP`.

## Before collecting real data

1. Obtain the operator identity, merchant permission, address, image rights, funded offer, bilingual terms, consent versions, privacy notice and support contact. Wire approved documents into the join flow before collecting data. Verify the operator independently. Confirm an incident contact and escalation procedure.
2. Use a dedicated origin, Clerk application, Supabase project, analytics boundary and database backups. Set the stable custom HTTPS origin as `APP_ORIGIN` (no path or trailing slash) and use it for the build, runtime and Clerk app URLs. Never paste keys into chat or logs.
3. Set `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY`. Only the Clerk publishable key and Supabase URL and publishable key reach browsers. Never supply a service role key.
4. In Clerk, enable the sign-in methods you want. Prebuilt components use `fr-FR` / `en-US` localizations. Verify cancellation, sign-out, expiration and the return to `/q/[code]`.
5. Enable Clerk's native Supabase integration and the matching Clerk issuer in Supabase third-party auth. Verify signed session claims `iss`, `sub`, `sid`, `role=authenticated` and `verified=true` against a real token before accepting users. The database denies first provisioning without the verified claim.
6. Review the migrations in `supabase/migrations` with a database administrator. Apply them in filename order to an authorized empty isolated target; on an existing project apply only the not-yet-applied files in that order (the onboarding progress migration is additive and backfills completion metadata without changing member numbers, passports, stamps, preferences or consents). Add the exact trusted issuer as database owner:

```sql
insert into passport.trusted_issuers(issuer) values ('https://<your-clerk-issuer>');
```

Expose only `api` schema RPCs; keep `passport` private. Keep Storage closed until media policies exist.

7. Sign in once with the independently verified operator account, then as database owner match the issuer + Clerk subject to one internal UUID and run once, then verify the bootstrap audit row. Never grant this RPC to the app:

```sql
select passport.bootstrap('<profile-uuid>'::uuid);
```

## Restaurant rehearsal

- Use `/restaurants/start` as the owner. A separate operator reviews in `/admin`. Approval creates an owner grant and default counter placement. The owner publishes separately. Issue day counts as day one.
- Verify access using two restaurants, two owners, two staff accounts and two members. Test revocation before proceeding. Never leave a shared authenticated terminal unattended.
- Check the owner report, local card and public sign. Confirm current code, domain and address. Print at 100% with browser headers disabled, measure at least 35 mm, four clear white modules, no clipping. Test iOS Safari and Android Chrome, camera allowed and refused, and the manual queue fallback. Do not reuse a localhost sign on phones.
- Verify day-boundary expiry, replay receipts, immutable snapshots and tenant scope. Reconcile approved visits with ledger totals and rewards before resuming a held cycle. Never edit a balance directly.

## Cashier card

**FR** — Comparez le code. Vérifiez l’achat. Confirmez une seule fois. En cas de doute, consultez le reçu. Pour utiliser une récompense, demandez un nouveau code. Sans connexion, arrêtez la validation et demandez de l’aide.

**EN** — Match the code. Check the purchase. Confirm once. If uncertain, check the receipt. Ask for a new code for redemption. If offline, stop validation and ask for help.

## Incident and rollout

Treat a timeout as unknown. Reopen the original request or obtain operator reconciliation before retrying. Do not issue replacement credit or redeem twice. Use the owner pause for new cards. Use operator suspension for a hard stop and preserve earned benefits. Rotation or disabling a sign requires checking every printed copy.

Deploy after checking runtime environment, redirects, tenant access, built assets, migration history and backups. On incident, pause activity, preserve audit data and recover a backup into an isolated project for comparison. Use reviewed forward corrections.
