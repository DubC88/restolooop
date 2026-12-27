# Restolooop Passport · handoff

**Demo** — Local sales rehearsal verified at http://localhost:3000/demo with npm run dev:demo. The production command pair is npm run build:demo followed by npm run start:demo. See [90-second script](DEMO-SCRIPT.md).

**Pilot** — BLOCKED for real users. npm run dev:pilot on port 3001. Local production build and fail-closed behavior verified. Authentication, database integration, merchant approval and physical validation are outstanding. No deployment or remote migration. [Pilot gates](PILOT-RUNBOOK.md) · [QA and screenshots](QA.md) · [Migration map](SCHEMA-CHANGES.md).

## First unresolved check

On an explicitly authorized isolated Clerk and Supabase staging pair, prove the signed issuer, role, session and verified claim, idempotent first profile creation, scoped channel access and physical QR return. Without credentials, continue the local checklist below. No customer collection until privacy, terms, consent, funding and support are approved.

## Baseline and inputs

Started from a clean work branch, Next 16.5.3, React 19.3.1, npm, strict TypeScript and Tailwind 4 Turbopack. Retained App Router, cache components, partial prefetching and experimental agent settings. No shadcn setup, project skills, tests, local credentials or existing migrations were present. Reviewed AGENTS.md, installed Next docs, the complete master prompt, separate V2 brand kit, both SQL drafts and the subsequently supplied database guide. The combined archive exceeded 32 MiB. Restolooop-1-Passport.png and Restolooop-3-Neighbourhood.png are missing. Used the supplied V2 artwork, cover reference, licensed fonts, icons and sample food photos with the written layout directions.

## Route inventory

| Path | Implemented |
|---|---|
| / and /restaurants | Bilingual public layouts, language preference, food selection, merchant callout and FAQ |
| /demo and /pair | Demo only. Server-side fictional spaces, paired browsers, split view, scenario reset, 0/5, 4/5 and Gold |
| /sign-in, /join, /invite/[code] | Pilot Clerk components and return allowlist, explicit diner join, referral qualification |
| /explore, /onboarding, /me, /me/saved, /me/passport, /me/rewards, /me/invites | Search, neighbourhood and food choices, profile cover, local favorites, card, wallet, stamp history, achievements and invitations |
| /q/[code], /staff | Sign lookup, enrollment, timed request, camera, queue, explicit decision, receipt and separate redemption |
| /restaurants/start, /dashboard | Pilot application with session draft, publication, staff grant, pause and QR management. Shared totals, retention, CSV and print view |
| /admin | Location review, reasoned reversal. Pilot operator application review, suspension and campaign closure |
| /api/counter | Same-origin POST with trusted server mode. Demo PGlite or user-token Supabase RPCs |

## Phase progress and remaining work

- **A** Local demo flow works. Single process and two-hour space cookie. Roles are selectable within a paired fictional space. No durable multi-instance store. Reset replaces the active space and old records remain unreachable until server exit. Do not host this demo publicly.
- **B** Clerk-adapted migrations and UI present. Replace the pilot's basic return allowlist with expiring signed intent, complete consent content and idempotent verified account recovery. Test real sign-in, owner verification and policy behavior. Validate generated schema types.
- **C** Local counter, reward and concurrency checks passed. Finish authenticated device enrollment, lock and handoff, guaranteed original receipt recovery after timeouts, staff override UX, operator reconciliation, durable QR open attribution and excluded test mode. Check expiry and reversal around changes of day and rule versions.
- **D** Public site and diner routes are partial. Complete signed-out browsing, canonical listings, true cross-location saved and wallet views, preference-driven discovery, full book animation, all stamp motifs, optional private fields, invitation history and closed-campaign messaging. The demo uses qualified Gold fixtures.
- **E** Basic owner and review flows are present. Finish claims, secure staff invitation acceptance, hours, media rights and Storage policies, configurable version publication and draft resumption across devices. Add customer and audit views, staff timing, placement and custom date reporting. Dashboard currently uses 7 or 30 days. The 30-day return cohort explicitly extends the selected start by 30 days.
- **F** Finish remaining bilingual state captures, accessibility, print formats, physical rehearsal, performance and SEO. Compare missing references once supplied. Re-run every check in README after changes.

The original drafts remain outside the migration sequence. Six new files are applied only in disposable tests. Demo and pilot compile to separate output directories. Do not apply migrations, deploy, invite people, send messages or publish a restaurant without explicit authorization for the environment.

## Local startup fix
The npm mode scripts now use Node instead of POSIX environment syntax. Start-Demo.cmd installs dependencies on Windows on first use. Verified dev:demo on Linux with the page and initialization endpoint returning HTTP 200. Windows launcher not run on Windows.

## GitHub integration
Based on main at 102aa83. That later commit supplied shadcn configuration, Button, SplitText, theme variables, dependencies and skills absent from the original checkout. Retained them alongside the Passport changes.
