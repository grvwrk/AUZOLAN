# TEST_REPORT

Everything below was actually executed in the Phase 02B build environment (Linux, Node 22, **no network, no npm installs**, no real backend). Items not executed are listed explicitly at the end. **The official toolchain (Vite, Vitest, jsdom, real `@types/react`) could not be installed, so `npm run build`, `npm test` and `npm run typecheck` were never run.**

## What stood in for what
| Intended tool | Used instead | Weakness |
|---|---|---|
| `tsc --noEmit` with `@types/react` | `tsc` 7.0.2 strict (`noUncheckedIndexedAccess`) on all `.ts` (logic) + all `.ts/.tsx` with a hand-written React type shim (`tools/offline-verify/react-shim.d.ts`) | Shim does not check JSX attributes or React prop types. Two logic files import `react` and error without any React types ("Cannot find module 'react'") – the only reported errors in the logic-only run |
| `vite build` | esbuild bundle (`tools/offline-verify/build.mjs`) | No Vite plugin pipeline, no hashing/minify; `vite.config.ts` **never executed or type-checked** |
| `vitest` + jsdom | `node:test` via `tools/offline-verify/vitest-shim.mjs` (describe/it/expect subset), tests bundled with esbuild | Not Vitest; no jsdom, so component tests use `react-dom/server` rendering only (no event simulation) |
| Vite dev proxy | Not exercisable | Proxy config unverified at runtime |

## Results
| Check | Command (see `tools/offline-verify`) | Result |
|---|---|---|
| Strict type-check, logic files | `tsc -p tools/offline-verify/tsconfig.logic.json` | 2 errors, both "cannot find module 'react'" (types absent); no other errors |
| Strict type-check, all TS/TSX with shim | `tsc -p tools/offline-verify/tsconfig.tsx.json` | **0 errors** (weak, see above) |
| Unit/integration tests (shim runner) | `node tools/offline-verify/run-tests.mjs <out>` | **56 tests, 56 pass, 0 fail** (`visual-evidence/data/test-run-shim.txt`) |
| Bundle | `node tools/offline-verify/build.mjs <out>` | OK, app.js ≈ 684 kB unminified, app.css ≈ 37 kB |
| Browser behaviour checks (Playwright/Chromium against the bundle, backend answering 502) | `node tools/visual/behaviour-checks.mjs` | **28 checks, 28 pass** (`visual-evidence/data/behaviour-checks.json`) |
| Horizontal overflow at 360/768/1024/1440 on 6 routes | `capture-implementation.mjs` | None found |
| Browser console at those widths | same | Only the expected failed network requests to the deliberately unreachable `/api` and `/ws`; no script errors, no missing assets or fonts |
| Fonts | behaviour check | Inter 400/600 loaded from `/fonts/inter` |

### Unit tests by area (56)
`validate` 6 · `http` 8 (success, PIN header only when `auth`, 401, HTTP error detail normalisation, malformed JSON/shape, network failure, timeout + cancellation, no mutating wrappers) · `dashboardSocket` 7 (bounded backoff, idempotent connect, malformed frames, reconnect + attempt reset, disconnect cleanup/stale callbacks, handler detachment, keepalive) · `simulation` 6 (determinism, lab anchor W05 disconnected at t=19, no hidden state, reset, labelling, injected timer) · `controller` 7 (live offline shows no fabricated data, live frames, switch closes socket and ignores late frames, epoch/stale guard, simulation does no I/O, single new socket on return, dispose) · `auth-status` 6 (PIN in memory, no PIN in store state, no persistence by default / opt-in, storage unavailable, status mapping, origin/ws URL rules) · `components` 16 (glyphs, button aria, tabs roles, switch, dialog, provenance, topology geometry/labels/interactivity, seeded constellation, router matching, all 9 routes render, no unsupported controls, development-state labelling, DEMO indicator presence/absence, live-offline empty state).

### Browser checks (28)
Tabs arrow/Home/End; tooltip focus/Esc; input error state; table sort; chunk-grid arrow keys; progress; keyboard focus ring; reduced-motion attribute; live-offline state (no fabricated workers); single `/api/health` request at boot; demo indicator; ten demo workers; playback/reset; **zero network requests while simulating**; switching back to live removes simulated state; invalid origin rejected; PIN input cleared; PIN absent from DOM; PIN not persisted by default; unknown route; first tab stop; font loading.

## Not executed (do not treat as passed)
`npm install`; `npm run build` (Vite); `npm test` (Vitest/jsdom); `npm run typecheck` with real React types; Vite dev server and its proxy (REST + WebSocket upgrade, `changeOrigin:false` effect on join URLs); React 19 StrictMode double-effect behaviour in the real dev server (only guarded by design + unit tests of idempotent `connect()` and `boot()`); any test against a real coordinator (none was available); HTTPS/self-signed certificate path; Windows; Firefox/Safari; screen-reader testing; automated a11y audit (axe); Dialog focus trap in a browser; toast rendering in a browser; live (non-simulated) reconnect against a real server.

## Safety
No mutating request is implemented in the client (`readApi` exposes only `health`, `verifyAuth`, `cluster`, `qrUrl`; a test asserts this). No test touched a real coordinator.
