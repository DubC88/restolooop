# Pilot decision · BLOCKED

Use the fictional demo for meetings. No public release, real sign, customer collection, staff invitation or merchant activation is authorized. These are operator instructions for a separately approved environment. No production changes were made.

## Before connecting

1. Obtain the operator identity, merchant permission, address, image rights, funded offer, bilingual terms, consent versions, privacy notice and support contact. Wire approved documents into the join flow before collecting data. Verify the operator independently. Confirm an incident contact and escalation procedure.
2. Use a dedicated origin, Clerk application, Supabase project, analytics boundary and database backups. Use a stable custom HTTPS origin for PILOT_ORIGIN with no path or trailing slash. Never print a preview URL. Use that same origin for the build, runtime, allowed redirects, authorized parties and Clerk app URLs. Do not mix DEMO_ORIGIN or demo credentials. Pilot explicitly rejects Clerk test keys.
3. Set NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY, CLERK_SECRET_KEY, CLERK_ISSUER, SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY in the host secret store. Only the Clerk publishable key and Supabase URL and publishable key may reach browsers. Never supply a service role key. Never paste keys into chat or logs.
4. In Clerk, enable passwordless email codes and configure the Google OAuth client and Apple Services ID, Team ID, signing key, redirect URI and relay domains. Follow the provider-specific Clerk dashboard callback addresses. Disable any unavailable provider there. Verify mobile redirects, cancellation, sign-out, expiration and the return to /q/[code]. Clerk prebuilt components use fr-FR and en-US as the available localizations.
5. Enable Clerk's native Supabase integration and the matching Clerk domain in Supabase third-party auth. Verify signed session claims iss, sub, sid, role=authenticated and verified=true. The last claim must come from a trustworthy provider verification source, never client-editable metadata. The database denies first provisioning without it. Test a real token against current provider configuration before accepting any user.
6. Review the six migrations with a database administrator. Apply only to an authorized empty isolated target after checking for conflicts. Add the exact trusted issuer to passport.trusted_issuers as database owner. Expose only api for these RPCs. Keep passport private. Disable public Realtime and browser publishing. Inspect other policies for permissive overlaps. Test private member and queue events, fresh access checks, logout, revocation and fallback polling. Keep Storage closed. Private original and public derivative buckets, file validation, rights metadata and EXIF stripping still need implementation.
7. First sign in as the independently verified operator through /admin to provision a profile. As a privileged database administrator, match the exact trusted issuer and Clerk subject to one internal UUID. Verify it again outside the application. Execute the following once with a bound UUID, then check the bootstrap audit row. Never grant this RPC to the app.

```sql
select passport.bootstrap($1::uuid);
```

## Restaurant rehearsal

- Use /restaurants/start as the owner. Check the terms, restrictions, funding and physical address outside the app. A separate operator reviews in /admin. Approval creates an owner grant and default counter placement. The owner publishes separately. Issue day counts as day one. A June 1 reward with 30 days ends at Toronto midnight beginning July 1.
- Verify access using two restaurants, two owners, two staff accounts and two members. Only grant a staff role to an independently matched internal profile. Test revocation before proceeding. Invitation acceptance, locked devices and handover remain incomplete. Never leave a shared authenticated terminal unattended.
- Check the owner report, local card and public sign. Confirm current code, domain and address. Do not test against live metrics until the excluded test path exists. Print at 100% with browser headers disabled. Measure at least 35 mm, four clear white modules, no clipping. Test in venue lighting from iOS Safari and Android Chrome, camera allowed and refused, and exercise manual fallback. Test duplicate taps, rotation, expired codes, rejection and poor connectivity. Do not reuse the localhost sample sign on phones.
- Verify day-boundary expiry, replay receipts, immutable snapshots and tenant scope. Compare approved visit IDs with ledger totals. Reconcile each award, redeemed receipt and reversal. Investigate held cycles before resuming. Never edit a balance directly.

## Cashier card

**FR** — Comparez le code. Vérifiez l’achat. Confirmez une seule fois. En cas de doute, consultez le reçu. Pour utiliser une récompense, demandez un nouveau code. Sans connexion, arrêtez la validation et demandez de l’aide.

**EN** — Match the code. Check the purchase. Confirm once. If uncertain, check the receipt. Ask for a new code for redemption. If offline, stop validation and ask for help.

## Incident and rollout

Support contact pending approval. Treat a timeout as unknown. Reopen the original request or obtain operator reconciliation before retrying. Do not issue replacement credit or redeem twice. Use the owner pause for new cards. Use operator suspension for a hard stop and preserve earned benefits. Revocation, disabling or rotating a sign requires checking every printed copy.

If separately authorized, use a private staging host first. Build with npm run build:pilot. Keep authorization-protected previews separate from permanent printed destinations. Check runtime environment, redirects, tenant access, built assets, migration history and backups. Release only after technical and physical sign-off. On incident pause activity, revert the application to a schema-compatible known build, preserve audit data, and recover a backup into an isolated project for comparison. Use reviewed forward corrections. Never replay the old SQL.
