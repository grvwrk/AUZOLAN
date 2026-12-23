# PHASE_02C_TEST_REPORT

## Honest status of the toolchain
This session had no network access. **The official toolchain (`npm install`, `npm run typecheck`, Vitest, `vite build`, `npm run dev`) was NOT run, and no real coordinator was contacted.** Numbers below come from substitute tooling in `tools/offline-verify/` and must not be read as official Vitest/Vite results:

| Check | Tool actually used | Result |
|---|---|---|
| Type check | TypeScript 7.0.2 with a hand-written weak React type shim (not `@types/react`) | 0 errors. Real `@types/react` 19 not exercised; code avoids the global `JSX` namespace as in 02B |
| Unit/component tests | Node `node:test` with a small Vitest-API shim (`describe/it/expect` subset) over an esbuild bundle; components rendered with `react-dom/server` (no jsdom) | **103 passed, 0 failed** (56 inherited 02B tests + 47 new) |
| Bundle | esbuild (not Vite) | builds; unminified 738 kB JS / 39.8 kB CSS |
| Browser behaviour | Playwright Chromium against the static esbuild bundle served by `tools/offline-verify/serve.mjs` | 27 checks passed, 0 failed; no horizontal overflow at 360/768/1024/1440 |

The shim gained one matcher (`toBeGreaterThan`) for the new tests; it implements the same semantics as Vitest.

**Mocked coordinator.** "Live" browser scenarios use Playwright to fake `/api/health`, `/api/cluster/qr` and the `/ws/dashboard` WebSocket with fabricated data. They validate the UI's handling of the documented contract, not the real backend. The mock QR is a 1x1 placeholder PNG.

The only console errors recorded are HTTP 502 / WebSocket-handshake 502 from the offline server that deliberately simulates an unreachable coordinator.

## New tests (47)
`command-logic.test.ts` (worker status classification, metric derivation incl. unavailable/zero/registered-vs-connected/throughput/queue/model readiness/staleness, job progress, session series bounds, filtering, sorting with nulls last, shared selection, event categorisation/merge/dedup/origin/cap/filter/time format, QR/join URL assessment, live view mapping and malformed input), `command-integration.test.ts` (live frames to metrics, connection interruption and recovery with history kept, malformed frames, no simulated data in live mode, demo determinism, demo state transitions, mode-switch cleanup), `command-render.test.tsx` (overview unavailable/registered/connected, inspector, table, topology selection/keyboard/stale, read-only workload, onboarding, event stream, charts). One inherited test (live-unreachable page text) was kept unchanged and still passes.

## Browser checks (`tools/visual/command-checks.mjs`)
Topology click and table click share one selection; arrow keys and Enter on topology nodes; search, status filter, sort (`aria-sort`); workload progress; join URL and QR shown from coordinator; loopback join URL flagged; failed QR degrades to a message; event category filter; live push updates counts; charts appear after two samples; socket closed shows the stale banner with data retained; Demo switch gives 10 workers, DEMO bar, cleared selection; return to Live gives fresh state; offline Live shows the unreachable error and `—` values with no demo bar.

## Not tested
Official Vitest/jsdom run; real `@types/react`; `vite build` and the Vite dev proxy; WebSocket upgrade through Vite; real coordinator behaviour (including the join-URL derivation); screen readers and automated a11y audit (ARIA structure and keyboard only); clusters of 60+ workers; very long sessions; Safari/Firefox.

## Please run locally
```powershell
cd frontend
npm.cmd install
npm.cmd run typecheck
npm.cmd test
npm.cmd run build
npm.cmd run dev
```
