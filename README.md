# Restolooop Passport

Next.js 16.5.3 App Router, React 19.3.1, strict TypeScript, Tailwind 4 and the supplied V2 artwork. Use Node 24 and npm. Run from this directory. The existing ESLint dependency tree requires legacy peer resolution.

```sh
npm ci --legacy-peer-deps
npm run dev
```

Open http://localhost:3000. Sign-in uses Clerk; data lives in Supabase through Clerk's native Supabase integration (the browser never holds a Supabase service key). The app has a single runtime: Clerk plus Supabase. Without those environment variables the public pages still render and application routes show a setup notice (`RL-SETUP`).

## Environment

Copy `.env.example` to `.env.local` (or set the same names in the Vercel project) and fill in:

| Name | Where to find it |
|---|---|
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Clerk dashboard → API keys (`pk_test_…` or `pk_live_…`) |
| `CLERK_SECRET_KEY` | Clerk dashboard → API keys (`sk_test_…` or `sk_live_…`) |
| `SUPABASE_URL` | Supabase project → Project Settings → API |
| `SUPABASE_PUBLISHABLE_KEY` | Supabase project → Project Settings → API (publishable/anon key) |
| `CLERK_ISSUER` | Optional. Defaults to the issuer encoded in the publishable key (`https://<frontend-api>`). |
| `APP_ORIGIN` | Optional canonical HTTPS origin used for invite links, printed QR codes and Clerk authorized parties. |

Server-side code derives the expected issuer from `CLERK_ISSUER` or the publishable key and rejects sessions whose `iss` claim does not match. Every Supabase call forwards the signed-in user's Clerk session token, so Postgres row-level security and `passport.actor()` enforce access.

## Clerk + Supabase setup

1. In Clerk, enable the sign-in methods you want and set the app's sign-in URL to `/sign-in`.
2. Enable Clerk's native Supabase integration, then add the Clerk issuer (`https://<your-instance>`) under Supabase **Authentication → Third-party auth**.
3. Apply the ordered files in `supabase/migrations` to an empty Supabase project (see [setup notes](docs/SETUP.md)). On an existing project, apply pending files in filename order; onboarding completion and progress live in `passport.member_preferences` and are reached only through `api.onboarding`.
4. As database owner, add the exact issuer to `passport.trusted_issuers`.
5. Sign in once, provision your operator profile, then run `select passport.bootstrap('<profile-uuid>')` once as database owner.

See [docs/SETUP.md](docs/SETUP.md) for the full checklist and [docs/SCHEMA-CHANGES.md](docs/SCHEMA-CHANGES.md) for the migration map.

## Routes

| Path | Purpose |
|---|---|
| `/`, `/restaurants` | Bilingual public landing pages and language toggle |
| `/sign-in` | Clerk sign-in / sign-up (`next` redirect allowlist) |
| `/join`, `/invite/[code]` | Explicit diner join and referral qualification |
| `/explore`, `/onboarding`, `/me`, `/me/passport`, `/me/saved`, `/me/rewards`, `/me/invites` | Discovery, preferences, profile, card, wallet, history and invitations |
| `/q/[code]`, `/staff` | Sign lookup, enrollment, timed request, camera, queue and decision |
| `/restaurants/start`, `/dashboard` | Restaurant application, publication, staff access, QR and report |
| `/admin` | Operator review, reversals and campaign closure |
| `/api/counter` | Same-origin JSON POST, Clerk session check, Supabase RPC (`api` schema) |

Application routes (`/join`, `/invite/*`, `/me/*`, `/explore`, `/onboarding`, `/q/*`, `/staff`, `/dashboard`, `/admin`, `/restaurants/start`) are protected by `proxy.ts` (`clerkMiddleware`). `/api/counter` verifies the Clerk session and issuer itself and returns JSON errors.

## Verification

```sh
npm run lint
npm run typecheck
npm test
npm run test:race
```

`npm test` runs the SQL schema, RLS and API checks on an in-memory PGlite database. `npm run test:race` runs the concurrency checks on a disposable local PostgreSQL binary (or a bin directory supplied via `PGBIN`). Both use `tests/local.sql` as a local auth/Realtime stand-in and never touch a remote database. Browser verification needs a configured Clerk + Supabase environment.
