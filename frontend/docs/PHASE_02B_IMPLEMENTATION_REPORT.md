# PHASE_02B_IMPLEMENTATION_REPORT

Phase 02B: application foundation, Phase 01 visual migration, integration infrastructure. Stops here; Phase 02C not started.

## Environment limits that shape this report
No network (npm/pip refused), no Vite/Vitest/React Router/Zustand/jsdom, no FastAPI, so the backend could not be run. Verification used `tsc` strict, an esbuild bundle, Node's test runner behind a Vitest-API shim, and Playwright/Chromium. Details and weaknesses: `TEST_REPORT.md`.

## Status classification
**Implemented and verified (against mocks/bundle, not the official toolchain)**
* Typed REST client: origin, timeouts, cancellation, PIN header (only when requested), 401/HTTP/malformed/unavailable handling (unit tests).
* Dashboard WebSocket manager: single connection, bounded backoff, cleanup, malformed frames, keepalive (unit tests with fake socket).
* Live/simulation isolation, epoch guard, mode-switch cleanup, "live never falls back to simulation" (unit tests + browser checks).
* Deterministic simulation (port of the lab model), reset, persistent DEMO bar, zero network in demo (unit + browser).
* PIN handling: memory-only default, opt-in session storage, not in DOM/URL/logs (unit + browser).
* Phase 01 CSS migrated into 6 token-driven stylesheets; fonts self-hosted.
* Design-system showcase (`/design-system`, 15 specimens), hero B landing, SVG topology, shell, routes (all 9 render; keyboard behaviour in browser).
* Visual comparison against 17 Phase 01 reference captures (`VISUAL_FIDELITY_REPORT.md`).
* Layout: no horizontal overflow at 360/768/1024/1440; no unexpected console errors; Inter loaded.

**Implemented but not runtime-verified**
* `vite.config.ts` and the dev proxy (REST + WS upgrade); `npm run build/test/typecheck` scripts; React 19 StrictMode in the dev server; HTTPS via `NODE_EXTRA_CA_CERTS`; live behaviour against a real coordinator; `Dialog` focus trap; toasts; real-React type correctness of TSX.

**Simulated**
* Demo mode data (Phase 01 deterministic model; "not measured" labelling). Landing constellation is conceptual artwork (labelled "Conceptual").

**Deferred**
* Full Command Center, Swarm Explorer, Model Studio, Workload Manager, Prediction Inspector, Benchmark Lab (clearly labelled development states in the shell); mutations; chart frame; command palette; hero A/C and phone studies.

**Blocked / needs a decision**
* Join URL via dev proxy shows the Vite host (R-1); landing serif choice (K-1); toolchain run on a networked machine (K-0).

## Architecture decisions
1. **Gateway boundary** (`types/swarm.ts`): `SwarmGateway` → `LiveSwarmGateway` (REST health + `/ws/dashboard`) and `SimulationSwarmGateway`; `SwarmController` owns exactly one gateway, stops the old one first, bumps an epoch and ignores late notifications.
2. **Provenance in the types** (`Provenance`) and in the UI (`.pv` tags, DEMO bar).
3. **Read-only client**: `readApi` has no mutating methods; a test enforces this.
4. **Faithful CSS migration** rather than rewrite: lab selectors retained, so markup parity gives rendering parity.
5. **Minimal dependencies**: React only at runtime. Router and store are in-house (K-3).
6. **Silence ≠ staleness**: no stale-timer on the dashboard socket because the server sends no pings.
7. **Local origin persistence** only for the non-secret backend origin.

## Migrated components
See `COMPONENT_MIGRATION_MAP.md` (23 rows) and `PHASE_01_COMPONENT_INVENTORY.md`.

## Dependencies
Runtime: `react`, `react-dom`. Dev: `vite`, `@vitejs/plugin-react`, `typescript`, `vitest`, `jsdom`, `@types/node`, `@types/react`, `@types/react-dom`. None installed here; versions in `package.json` are unverified ranges.

## New files
All under `frontend/`: `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `.env.example`, `.gitignore`, `README.md`, `public/fonts/inter/*`, `src/**` (≈45 files), `src/tests/*` (8), `tools/visual/*`, `tools/offline-verify/*`, `visual-evidence/**`, and the 11 new docs. Phase 02A docs preserved.

## Visual fidelity assessment
Close at matching dimensions with documented differences (12 deviations) and ≤1 px offsets; **not claimed pixel-perfect**.

## Protected files
See `PROTECTED_FILES_VERIFICATION.md`.

## Next steps
1. Run the setup guide and send results. 2. Decide K-1, R-1, K-3. 3. Approve Phase 02C scope (`PHASE_02C_HANDOFF.md`).
