# Schema and migration review

The reference SQL was read only. The ordered files in supabase/migrations are for an empty project; the 20261228 and 20261229 files also apply forward to an existing project. No remote database was reset or migrated by these files. The database guide and master brief take precedence over the reference drafts' Auth assumptions.

| Migration suffix | Change | Remaining verification |
|---|---|---|
| 01_clerk | Private passport schema, UUID profiles with unique trusted issuer and text Clerk subject, actor lookup, RLS, indexes, brands, campaign, acceptance and stamp snapshots | Inspect target schemas, role grants and existing data before any application |
| 02_clerk | Receive-only private Broadcast policy and triggers. Member topics use internal UUIDs | Review all existing policies, real delivery and disconnect behavior |
| 03_counter | Identity, verified diner consent, referrals, enrollment, code issuance, decisions, cycles, ledger, wallet, corrections and report | Verify real JWT and session revocation, repeat override UX, corrected-cycle reconciliation |
| 04_workspace | Scoped role projection and approved locations | Review public projection and listing access |
| 05_operations | Bootstrap, submitted listing, independent approval, publication, staff grants, suspension, QR lifecycle and campaign closure | Complete invitation, claim, device, publication version and media lifecycle |
| 06_preferences | Seed neighbourhoods and interest vocabulary, read and update authenticated preferences | Optional personal fields and onboarding recovery |
| 20261228000001_onboarding | Passports, welcome stamps, preferences, nominations and consent via api.onboarding; completion lives in passport.member_preferences.completed_at | Apply before serving onboarding; existing incomplete members are prompted, not auto-completed |
| 20261229000001_onboarding_progress | Adds passport.member_preferences.onboarding_step, records resumable steps through api.onboarding('progress'), requires a neighbourhood for completion, and backfills step='complete' only where completed_at is already set | Backfill leaves names, member numbers, passports, stamps, preferences and consents untouched |

The API functions pin their search path to pg_catalog and the private schema, with public execute revoked. Never grant users CREATE in either schema. SQL derives actors from auth.jwt(). The application uses Clerk's session token callback. There is no Supabase Auth user or UUID cast for the Clerk subject.

## Transaction policy

Lock access and enrollment before request, cycle and applicable reward. A successful decision writes visit, stamp ledger, threshold award and events atomically. Only a separate redeem request can use the reward. Toronto's issue day counts as the first calendar day. A one-day award issued June 1 expires at local midnight starting June 2. A reversal records a negative entry and reason. For a completed cycle it holds further earning for review and revokes unused value. A spent award stays recorded. A reviewer must reconcile remaining valid credit and record an authorized resolution before lifting the hold. No automatic balance edits.

## Safe verification

Run npm test for a new PGlite database and npm run test:race for temporary PostgreSQL with Unix sockets only. Both use tests/local.sql for auth and Realtime stand-ins. Never run that file in Supabase. Tests create and discard their own data. For staging, after authorization take a backup, check migration history and schema conflicts, apply in filename order, verify grants, run JWT isolation checks, reconcile signed deltas with unreversed visits, and inspect EXPLAIN ANALYZE on representative data. On conflict stop and prepare a forward migration. For an authorized local Supabase stack, generate API types with supabase gen types typescript --local --schema api. Current UI response types are hand-written. Do not reset a shared project.
