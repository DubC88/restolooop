# Local verification

All results below concern disposable data on the Cloud computer. Production builds were run locally. No real venue, provider, device or deployment was tested.

| Check | Result |
|---|---|
| npm run lint, npm run typecheck, git diff --check | Passed |
| npm run build:demo and npm run build:pilot | Passed with separate outputs and explicit mode |
| npm test | Passed on PGlite with local JWT and Broadcast stand-ins. Two spaces, wrong venue, role denial, approval replay, redemption replay, spent reversal, ledger sum, Gold, preferences, submitted application, reviewer separation, publish, QR rotation, pause, suspension, request rotation and cancellation |
| npm run test:race | Passed on a fresh native PostgreSQL 19 server with Unix socket only. Concurrent staff and owner approvals on separate connections produced one fifth visit, one award and one redemption. Revoked staff and anonymous table access denied |
| npm run test:isolation | Unconfigured pilot showed setup recovery. Demo controls absent on pilot /demo. Pilot rejected reset and init and demo rejected a cross-origin request |
| npm run test:ui | Chromium passed. Checked page overflow at 360, 390, 768, 1024 and 1440 px, locale toggle, two contexts paired by link, fallback decisions, fresh cycle, redemption, owner figures, QR decode, review, rejection, offline recovery, Gold reset, accent-insensitive area selection and empty search |
| Retention | SQL fixture passed with two returns among four mature accounts (50%) and one excluded. The same-day second visit did not qualify |
| Print | Chromium produced one 288 × 432 pt page. Decoded the canvas screenshot and the Poppler raster of the PDF with jsQR. Both target the local demo. Other paper sizes have no physical proof |

## Evidence

[French desktop](screens/home-1440.png) · [English desktop](screens/home-en.png) · [Phone](screens/home-360.png) · [Tablet](screens/home-768.png) · [Split checkout](screens/demo.png) · [Cashier](screens/staff.png) · [Receipt](screens/receipt.png) · [Used reward](screens/redemption.png) · [Report](screens/owner.png) · [Review](screens/review.png) · [Rejected](screens/rejected.png) · [Offline](screens/offline.png) · [Gold](screens/gold.png) · [Preferences](screens/onboarding.png) · [Empty search](screens/empty.png) · [4 × 6 sample](sample.pdf)

## Limits

A browser with network disabled simulates lost connectivity. The app needs its server. No physical camera, real Clerk callbacks, real Supabase policies, remote session revocation, external message, live sign, Storage or private Broadcast delivery was exercised. The original SQL was never run. Test doubles do not prove native third-party JWT mapping. Still needed are full bilingual route sweeps, keyboard and 200% zoom audits, all print formats, long-running performance, provider failure paths, device locks, timed repeat override, DST and attribution checks. No remote configuration was changed.
