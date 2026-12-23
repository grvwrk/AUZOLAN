# KNOWN_ISSUES

Severity: **B** blocks real use until resolved/confirmed, **H** high, **M** medium, **L** low.

| ID | Sev | Issue | Detail / workaround |
|---|---|---|---|
| K-0 | B | **Toolchain never run** | `npm install`, Vite build/dev, Vitest, real-React `tsc` were not run (no registry access). First real install may surface type errors that the weak React shim cannot (JSX props, event types), Vite config errors, or Vitest/jsdom differences (e.g. `Response`/`sessionStorage` globals in tests). Run `npm.cmd run typecheck` and `npm.cmd test` first and send output |
| K-1 | H | **Hero B serif is a fallback** | Lab renders Hero B's display with the system serif fallback (Instrument Serif was never bundled). Migrated as rendered. Brief says "Inter + system monospace": confirm whether the landing should use Inter Display (Direction A) instead, or bundle a licensed serif. Landing glyph shapes will differ per OS |
| K-2 | H | **Join URL via Vite proxy (R-1)** | Coordinator builds join URL/QR from request `Host`; via the dev proxy this is the Vite address. Use the coordinator's own address for worker joins, direct-origin mode, or decide on an approved workaround. No backend change was made |
| K-3 | M | React Router and Zustand not used | Replaced by a ~50-line History-API router (`app/router.tsx`) and a Zustand-vanilla-shaped store (`utils/store.ts`). Interfaces kept small to swap in the real libraries. Deviates from §6 |
| K-4 | M | Tailwind, GSAP, Motion, Lucide, zod not used | Phase 01 uses vanilla CSS, rAF, own SVG glyphs; hand-written tolerant validators instead of zod. Not needed for fidelity |
| K-5 | M | Vite dev proxy unverified | Config written, never run; WebSocket upgrade and `/worker` mount untested |
| K-6 | M | Live path never run against a real coordinator | Only fakes; the 02A contract is the sole evidence |
| K-7 | M | Shell not pixel-compared | Nav content/header differ by design (D-7) |
| K-8 | M | Dialog focus trap, toasts, empty/error/skeleton states | New components, unit-rendered only; not browser-exercised; no reference design |
| K-9 | L | Topology omits lab's in-flight marker and recovery route | By design (D-8) |
| K-10 | L | Chart frame and command palette specimens not migrated | Deferred / lab-only |
| K-11 | L | Hero A/C, phone studies, swarm/motion studies not migrated | Not the approved product shell |
| K-12 | L | `ready`/`standby` glyphs are new | Need design sign-off |
| K-13 | L | Worker page link not in nav | Planned URL `/worker/` verified in 02A only; add in 02C |
| K-14 | L | No automated a11y audit or screen-reader pass | Keyboard and ARIA structure checked only |
| K-16 | L | Settings keeps `auzolan_backend_origin` in localStorage | Non-secret (an origin); remove if undesired |
| K-17 | L | `tools/offline-verify/*` are verification aids, not product code | Delete after a real `npm install` works |
| K-18 | L | Pre-existing `Auzolan-Phase-01/tools/__pycache__` file exists in the supplied repo | It is part of the 02A baseline and unchanged |

## Phase 02C update
Status changes: **K-1** closed by the brief (retain the rendered Phase 01 serif headline; no change made). **K-2** refined, see `LIVE_TELEMETRY_MAPPING.md`: via the proxy at `127.0.0.1:5173` the coordinator substitutes its LAN IP and port; at any other dashboard host the join URL carries the dashboard host and port. The UI flags loopback and dev-server-port join URLs and never rewrites them; not exercised against a real coordinator. **K-6** still open: the live path ran only against fakes and a Playwright mock in 02C, though the user's own 02B run against the real coordinator succeeded. **K-13** unchanged (worker page link still not in nav).

| ID | Sev | Issue | Detail |
|---|---|---|---|
| K-15 | B | **Toolchain not run in 02C** | `npm install/typecheck/test/build/dev` and the real coordinator were not available. Results are from substitutes (esbuild, node:test with a Vitest shim, weak React types, Playwright). Please re-run locally; see `PHASE_02C_TEST_REPORT.md` |
| K-16 | M | Worker "last contact" is not live | Heartbeats do not broadcast; `last_seen_at` only refreshes when a snapshot is sent |
| K-17 | M | Event history is partial by nature | Coordinator log is in memory, 40 events per snapshot; events missed while disconnected cannot be recovered. History is session-only (200) |
| K-18 | M | Charts start empty on every page load | Session-derived only, event-driven (not evenly spaced); no historical data exists to back-fill |
| K-19 | M | Throughput is an estimate | Sum of per-worker EMA speeds; unavailable until a worker completes a chunk |
| K-20 | L | Jobs list includes persisted jobs from earlier runs | Totals such as "Items completed" sum all listed jobs |
| K-21 | L | Large clusters untested | Topology goes label-less above 14 workers; untested beyond about 60 |
| K-22 | L | Demo job uses 1 tick = 1 simulated second | Needed to show a rate; labelled simulated |
| K-23 | L | Unsupported telemetry | Per-worker CPU/GPU/memory use, latency, bandwidth, task transfer, history, job cancel: not exposed by the backend; not shown |
| K-24 | L | `package.json` version still `0.2.0-phase02b` | Left unchanged to keep `package-lock.json` consistent without running npm |
| K-25 | L | Screen reader pass and automated a11y audit not done | Keyboard and ARIA structure checked only |
