# INTEGRATION_VALIDATION_REPORT

**No real AUZOLAN backend was reachable or runnable in this environment** (no FastAPI installed, no network). Therefore nothing below is "verified against a live coordinator". Verification is against (a) the backend source read in 02A, (b) fake servers/sockets in tests.

| Area | Status | Evidence / limit |
|---|---|---|
| REST client (origin, PIN header, 401, errors, malformed, timeout, abort) | **Implemented and verified against mocks** | `http.test.ts`; contract from 02A (`X-Auzolan-Pin`, 401 body) |
| Read endpoints used: `GET /api/health`, `/api/cluster`, `/api/auth/verify`, `/api/cluster/qr` | Implemented; **not runtime-verified against the real backend** | Shapes validated with tolerant parsers from 02A contract |
| Dashboard WebSocket (`/ws/dashboard`) lifecycle | **Implemented and verified against a fake socket**; not against the real server | `dashboardSocket.test.ts`; frame shape from `WEBSOCKET_EVENT_CONTRACT.md` |
| Duplicate-connection prevention (StrictMode) | Implemented (idempotent `connect()`, single module `boot()`, gateway guard); unit-verified; **real StrictMode in Vite dev not run** | |
| Stale detection | **Intentionally not implemented**: the server sends no pings and an idle cluster is silent, so silence is not staleness (contract §). Connection loss is detected from socket close only | |
| Organizer PIN | Implemented for the read-only `GET /api/auth/verify` check; invalid, required and recovery states in UI; PIN memory-only by default, opt-in session storage, never in URL/log/DOM | Mutating, PIN-protected calls are **deferred** |
| Vite proxy (`/api`,`/models`,`/worker`,`/ws` with `ws:true`, `changeOrigin:false`, no `secure:false`, host 127.0.0.1) | Configured; **never executed** | `vite.config.ts` could not be run or type-checked |
| Join URL / QR | The app displays `cluster.join_url` from the coordinator and loads the QR from `/api/cluster/qr`; shows a loopback warning. Because the backend derives the URL from the request `Host` header, a proxied request carrying the Vite `Host` would yield a **frontend-proxy URL** – hence `changeOrigin:false` is insufficient on its own: with the default proxy the coordinator sees `Host: 127.0.0.1:5173`. **Blocker/risk R-1** | Not verified at runtime. Mitigation options: open the frontend via the same LAN address as the coordinator, set `VITE_BACKEND_URL` and use direct origin mode (Settings → origin, uses backend CORS `*`), or ask for a backend change (prohibited here) |
| HTTPS / self-signed | Documented (`NODE_EXTRA_CA_CERTS`); **not tested** | Browser→Vite is HTTP; Vite→coordinator TLS verification stays on |
| Worker page | Not touched; reachable at `/worker/` through the proxy (link planned, not yet exposed as a nav item) | |
| Mutations (cluster reset, model deploy, job create) | **Not implemented**, by design | |
| Job cancel | **Omitted** – backend has no endpoint | |
| Live never falls back to simulation | **Verified by test and browser check** | `controller.test.ts`, behaviour checks |
| Mode switch cleanup / stale events | **Verified by test** | `controller.test.ts` |

## Simulation isolation
`SimulationSwarmGateway` imports nothing from the live path; tests and a browser check confirm zero network requests while simulating; it is labelled `provenance: 'simulated'`, shows the persistent DEMO bar, and exposes play/pause/scrub/reset only.

## Discrepancies with the 02A contract found while implementing
None new. Open items remain as in `OPEN_QUESTIONS.md` and `INTEGRATION_RISK_REGISTER.md`.
