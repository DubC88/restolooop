# Restolooop Passport

Next.js 16.5.3 App Router, React 19.3.1, strict TypeScript, Tailwind 4 and the supplied V2 artwork. Use Node 24 and npm. Run from this directory. On Windows, extract the ZIP first and double-click Start-Demo.cmd. Keep its window open while using the demo. The existing ESLint dependency tree requires legacy peer resolution.

```sh
npm ci --legacy-peer-deps
npm run dev:demo
```

Open http://localhost:3000/demo for the fictional checkout or http://localhost:3000/ for the public design. Keep dev dependencies installed for PGlite. Use one long-running Node process with the project directory, tests/local.sql and supabase/migrations available. Restarting clears demo data. No Clerk account or database needed. Do not put pilot settings in a demo process.

For two devices, set DEMO_ORIGIN to the exact trusted private HTTPS origin without trailing slash before building and starting. Open that origin on both phones and pair from the first with Jumeler. A QR pointing at localhost only works on the machine serving it. Camera permission needs a secure context. Keep the demo private. Use two separate browser profiles for local rehearsal.

```sh
npm run build:demo
npm run start:demo
```

Use a separate process and environment for the pilot. The unconfigured pilot displays a setup message at http://localhost:3001/me/passport. Never use a public pilot for rehearsal. See [pilot gates](docs/PILOT-RUNBOOK.md) before configuration. The example file contains variable names only.

```sh
npm run dev:pilot
# For production compilation and local verification instead of dev
npm run build:pilot
npm run start:pilot
```

The mode scripts set RESTO_MODE and isolate the two Next outputs. Plain npm run build requires an explicit mode. Do not serve both modes from the same origin or reuse cookies. Stop the corresponding server before rebuilding.

## Verification

```sh
npm run lint
npm run typecheck
npm test
npm run test:race
# With demo running on 3000
npm run test:ui
# With both demo and unconfigured pilot running
npm run test:isolation
```

The race test uses a disposable Linux x64 PostgreSQL binary or a PostgreSQL bin directory supplied via PGBIN. Use an unprivileged account. Browser tests default to /usr/bin/chromium and accept CHROME. They write fictional screenshots and a sample PDF under docs. [Build status](docs/BUILD-STATUS.md) · [Demo script](docs/DEMO-SCRIPT.md) · [Schema](docs/SCHEMA-CHANGES.md) · [QA](docs/QA.md).
