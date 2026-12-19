# FRONTEND_ARCHITECTURE

Proposal only. Nothing in this document has been installed or built. Contracts referenced: BACKEND_API_CONTRACT.md (API), WEBSOCKET_EVENT_CONTRACT.md (WS).

## 1. Principles
1. The backend and worker are read-only inputs. The frontend adapts to them, never the reverse.
2. Every value on screen has a **provenance**: `live`, `derived`, `simulated`, `unavailable` or `planned`. It is carried in the type system, not just the copy.
3. The frontend never connects to `/ws/worker`, never fabricates telemetry, and never hides a missing capability behind a plausible-looking number.
4. No secret persistence. The organizer PIN lives in memory (optionally `sessionStorage`, as the existing organizer console does). Never `localStorage`, never logs, never URLs the app generates.
5. TLS verification is never disabled. Authentication is never weakened.
6. Self-hosted fonts and assets; no third-party runtime requests, analytics or CDNs (carried over from Phase 00).

## 2. Dependency assessment

Assessed against the actual needs found in the backend contract. "Install in 02B" means installed when the phase that needs it begins, one commit-able step at a time. Versions are not chosen here; they are pinned from the registry at install time and audited with `npm audit` (the audit environment has no registry access, so no version or advisory claims are made).

| Dependency | Needed? | Decision and scope |
|---|---|---|
| React + React DOM | Yes | Core UI. |
| Vite | Yes | Dev server, build, **dev proxy**. |
| TypeScript (strict) | Yes | Contract types, adapters, derived-metric purity. |
| Tailwind CSS | Conditionally | Phase 01 already has a complete CSS custom-property token system. Use Tailwind (v4 `@theme` mapped 1:1 onto the Phase 01 tokens) for layout and utilities only; the token file stays the single source of truth. If 02B shows no benefit over plain CSS modules, dropping it costs nothing. **Recommend: adopt, tokens-first.** |
| GSAP (+ ScrollTrigger) | Landing only | Narrative scroll choreography (P3 polish). Load **lazily and only on the landing route**; never in product views. Licence terms must be re-read at install time (carried as Q-E2). |
| Motion (`motion/react`) | Narrowly | Route and layout transitions in product views (shared-layout, presence). One animation library per element: GSAP = landing scroll scenes, Motion = React components. Keep CSS transitions for hover/focus. If product views need only CSS transitions, defer Motion entirely. **Recommend: defer to the motion phase.** |
| Zustand | Yes | A small number of stores (connection, snapshot, derived-history, ui). Selectors to avoid whole-snapshot re-renders. |
| React Router | Yes | Eight modules, deep-linkable job/worker ids, route-level code splitting. |
| Recharts | Benchmark Lab and Command Center charts only | Phase 01 concluded custom SVG is enough for sparklines and the chunk grid; Recharts earns its weight for axes/tooltips/legends on throughput and benchmark comparisons. Load in lazy route chunks; provide a table alternative for every chart. Custom SVG for micro-visuals. |
| React Flow (`@xyflow/react`) | **Defer; decide in the Swarm Explorer phase** | The topology is a star (one coordinator, N workers) not a DAG. Custom SVG/Canvas covered it in Phase 01. React Flow adds pan/zoom/minimap and a11y focus handling worth having beyond ~30 nodes. Start with the custom renderer; adopt only if the acceptance criteria demand pan/zoom. |
| Lucide (`lucide-react`) | Yes | Icons, tree-shaken. No icon-in-circle patterns (Phase 01 rejection list). |
| Vitest (+ Testing Library, jsdom) | Yes | Adapters, derived metrics, store logic, components. |
| **Additions to evaluate** | | **zod** (runtime validation of every inbound payload; the backend returns `dict[str, Any]` for most routes so OpenAPI gives no response schemas). **Playwright** for e2e (already in Phase 00 plan; needs browsers: network). **openapi-typescript** (optional, request bodies only). **MSW** or a tiny in-repo mock server for REST/WS contract tests. |
| Not adding | | Axios (fetch is enough), Redux, a UI kit, a date library (Intl), a charting second library, any analytics. |

## 3. Layering

```
  ┌────────────────────────────────────────────────────────────────────┐
  │ UI  routes/ modules/ components/            (React, Tailwind, tokens)│
  └──────────────▲─────────────────────────────────────────▲───────────┘
                 │ selectors / hooks                       │ commands
  ┌──────────────┴───────────┐                ┌────────────┴───────────┐
  │ stores/ (Zustand)         │                │ services/commands      │
  │  connection  snapshot     │                │  createJob, setModel…   │
  │  history(derived) ui      │                │  (return Result<T,E>)   │
  └──────────────▲───────────┘                └────────────▲───────────┘
                 │ validated events                        │ typed requests
  ┌──────────────┴─────────────────────────────────────────┴───────────┐
  │ adapters/  schemas (zod)  mappers  errors  provenance tagging       │
  └──────────────▲─────────────────────────────────────────▲───────────┘
                 │                                          │
  ┌──────────────┴───────────┐                ┌─────────────┴───────────┐
  │ transport/ws              │                │ transport/http          │
  │  DashboardSocket, Ingest  │                │  fetch wrapper, PIN hdr │
  └──────────────▲───────────┘                └─────────────▲───────────┘
                 └──────────── Vite dev proxy / direct URL ─┘
                                         │
                      EXISTING BACKEND (read-only)  ──  /worker/ (read-only)
```

`src/sim/`-style purity from Phase 00 is kept for `derive/`: pure functions of snapshots, no I/O, no clock reads (time is passed in), fully unit-testable.

## 4. Proposed directory layout (all inside `frontend/`)

```
frontend/
  docs/                     # this phase
  public/                   # self-hosted fonts, icons
  src/
    app/                    # router, providers, error boundaries, shell layouts
    design/                 # tokens.css (ported from Phase 01), tailwind theme, primitives
    components/             # Button, StatusGlyph, ProvenanceTag, DataTable, ChunkGrid…
    modules/
      landing/ command-center/ swarm-explorer/ model-studio/
      workload-manager/ prediction-inspector/ benchmark-lab/ worker-join/
    services/
      http.ts               # fetch wrapper, ApiError normalisation, PIN header
      api/                  # one file per resource: cluster, models, datasets, jobs, benchmarks
      ws/                   # dashboardSocket.ts, ingestSocket.ts (backoff, keepalive, staleness)
      auth.ts               # in-memory PIN holder, verify(), lock()
    contracts/              # zod schemas + inferred TS types mirroring the contract docs
    derive/                 # pure derived-metric functions (throughput history, recovery, accuracy…)
    stores/                 # zustand slices
    lib/                    # time, format, csv helpers
  tests/                    # unit, contract fixtures, e2e
  index.html  vite.config.ts  tsconfig.json  package.json  .env.example
```
Root `.gitignore` (protected) already ignores `node_modules/`, `dist/`, `build/`, `*.log`, `.env`, `.env.*` (except `.env.example`) at any depth, so `frontend/` needs no change to it. A local `frontend/.gitignore` may be added if needed.

## 5. Connection and configuration

`VITE_BACKEND_URL` (optional, build-time) and a runtime "Connect" panel (stored in memory/sessionStorage):

| Mode | Base URL | Notes |
|---|---|---|
| **A. Dev proxy** (default in dev) | relative `/api`, `/ws`, `/models`, `/worker` | Vite proxies to the backend. Same-origin to the browser: no CORS, no mixed content, PIN header added by the page. |
| **B. Direct** | absolute `http(s)://host:8000` | Uses the backend's `allow_origins=["*"]`. WebSocket to `wss://` requires the user to have trusted the backend certificate in that browser first. |

The adapter exposes `backend.origin`, `backend.wsOrigin()` and `backend.workerUrl()`; the UI never builds URLs by hand. `workerUrl()` = `snapshot.cluster.join_url` when present (it is what the QR encodes), otherwise `${origin}/worker/`.

**Vite proxy sketch (documented, not created):**
```ts
server: { proxy: {
  '/api':    { target: BACKEND, changeOrigin: false },
  '/models': { target: BACKEND },
  '/worker': { target: BACKEND },
  '/ws':     { target: BACKEND, ws: true },
}}
```
- `changeOrigin:false` keeps the `Host` header the coordinator uses in `_sync_origin` to compute the join URL; with `true` the join URL would reflect the proxy target instead of the address the user opened. To be verified in 02B.
- **HTTPS backend (`--auto-https`)**: Vite's proxy option `secure:false` would disable certificate verification; **not allowed**. Instead use one of: (1) run the backend over plain HTTP for local development (the existing default); (2) start Vite with `NODE_EXTRA_CA_CERTS=<path to backend/.certs/lan-cert.pem>` so Node trusts that specific self-signed certificate (it carries `localhost`/LAN-IP SANs); (3) a real certificate via `--ssl-certfile`. Option 2 is read-only with respect to the backend files.
- WebGPU on phones needs a secure context at the **worker** origin. That is the backend's HTTPS mode and independent of where the new frontend is hosted.

**Authentication UX:** a PIN gate when `GET /api/health` reports `auth_required:true`. `GET /api/auth/verify` validates. The PIN is held in a module-scoped variable and optional `sessionStorage` (cleared on tab close). Read-only views work without a PIN (the backend permits it) but mutating controls are disabled with a visible reason. A 401 on any mutation locks the app and re-prompts. The PIN is sent in `X-Auzolan-Pin`; it is put in a URL query **only** for `/ws/ingest`, where the backend gives no alternative.

## 6. Data model and provenance

```ts
type Provenance = 'live' | 'derived' | 'simulated' | 'unavailable' | 'planned';
interface Tagged<T> { value: T | null; provenance: Provenance; asOf?: number; source: string; note?: string }
```
- **live**: copied from a backend field (source = `GET /api/cluster#workers[].status`).
- **derived**: computed in `derive/` from live data (source lists inputs and window). Examples: throughput history from successive snapshots (`completed_items` Δ / Δt), recovery time (event timestamps), per-worker contribution share (from results `worker_id`), latency percentiles (from results `latency_ms`).
- **simulated**: produced by the demo engine (Landing explainer, "Demonstration mode"). Always hatched, always labelled, never in a product view that claims to show the cluster, never written into the live stores.
- **unavailable**: the backend does not expose it (chunk-level state, in-chunk progress, CPU/battery, per-worker latency percentiles, job cancel). Rendered as an explicit "Not exposed by the backend" state with the reason, not as 0 or an empty chart.
- **planned**: shipped as a labelled placeholder for functionality in the roadmap.

`ProvenanceTag` is a required prop on every metric component (compile-time: `Tagged<T>` is the component input). Phase 01's content classification (Confirmed/Proposed/Optional/Simulated/Future) remains for *copy*; this new axis is for *data*. The two do not replace each other (DESIGN_SYSTEM_MAPPING §3).

## 7. State management

| Store | Holds | Updated by |
|---|---|---|
| `connection` | `status: connecting\|live\|stale\|offline\|auth-required`, `lastSnapshotAt`, `retry`, `backendOrigin`, `authRequired`, `pinPresent` | transport |
| `snapshot` | latest validated `Snapshot` + previous (for diffing) | dashboard socket (coalesced once per frame) |
| `history` | ring buffers (default 15 min) of derived series: items/s per job and cluster, online workers, requeue counts | `derive/` on each new snapshot; **cleared on cluster reset** (new `cluster_id`) |
| `jobDetail` (by id) | results fetched on demand, with `fetchedAt` | REST |
| `ui` | selection, filters, panels, density, motion preference | UI |

History is **frontend-derived and in-memory**: it starts when the page connects, is lost on reload, and is labelled "since you connected". Nothing in the backend provides history (no endpoint), so a chart must never imply otherwise.

Reconciliation: replace snapshot; detect `cluster_id` change → reset history and drop job details; detect worker status transitions by diffing for animation cues (failure → recovery sequence in the Command Center is driven by events/diffs, not scripted).

## 8. Hosting and delivery options (the backend serves no second frontend)

| Option | Backend change? | Notes |
|---|---|---|
| **1. Vite dev server** (development) | No | Proxy as above. |
| **2. Static build served by any static server on its own port** (e.g. `vite preview`, or a small file server) | No | Direct mode (B) with CORS. If the page is https, the backend must be https too (mixed content blocks `ws://`/`http://` from an https page). If the page is http, an https backend works but its certificate must be trusted. |
| **3. Reverse proxy in front of both** (Caddy/nginx/IIS) | No (deployment concern) | One origin, one cert, paths `/` → frontend, `/api` `/ws` `/models` `/worker` → backend. Cleanest for demos; operations burden on the user. |
| **4. Mount `frontend/dist` inside the backend** | **Yes: requires `main.py` change. Not done.** | Documented as an approval-gated proposal (OPEN_QUESTIONS Q-B3). |

## 9. Routes (all lazy-loaded)

| Route | Module | Data |
|---|---|---|
| `/` | Product Landing | static copy + labelled **simulated** explainer; live status chip from `/api/health` |
| `/command` | Command Center | snapshot, history |
| `/swarm` , `/swarm/:workerId` | Swarm Explorer | `workers`, events, derived |
| `/models` | Model Studio | `/api/models`, `cluster.model`, mirror progress |
| `/workloads`, `/workloads/:jobId` | Workload Manager | jobs, datasets, ingest socket |
| `/inspect/:jobId` | Prediction Inspector | results (REST) |
| `/benchmarks` | Benchmark Lab | `/api/benchmarks`, snapshot |
| `/join` | Worker Experience integration | `join_url`, QR PNG, health of workers |

## 10. Worker Experience integration (worker unchanged)

Supported interfaces only:
1. **Link**: open `join_url` (or `${origin}/worker/`) in a new tab. The worker is a standalone page that registers itself.
2. **QR**: `<img src="{origin}/api/cluster/qr">`. The PNG encodes `cluster.join_url`; the URL host depends on the Host header of the *first* request that reached the backend (`_sync_origin`), so the UI shows the encoded address as text and warns if it is `127.0.0.1`/`localhost` (phones cannot use it).
3. **Observe**: the dashboard socket shows the worker joining within seconds; `/join` highlights newly-registered workers.
4. **Readiness checklist** (derived, labelled): backend reachable, join URL not loopback, scheme https (WebGPU on phones needs a secure context), model configured, ≥1 worker `ready`.
5. **Not done**: iframing the worker (it is same-origin to the backend; `X-Frame-Options` is not set by the app, but embedding adds a second WebSocket-registered "worker" per frame and offers no value), re-implementing the worker UI, or posting to `/ws/worker`.
The Phase 01 phone studies are retained as **design studies** (labelled "Simulated design study, not the worker") and as a recommendations document for the worker's owner; implementing them would modify `worker/`, which is out of scope.

## 11. Error, loading and empty states (required for each module)
`offline` (no backend), `auth-required`, `connecting`, `empty` (no workers, no model, no jobs), `stale` (socket down, last good data shown with age), `forbidden` (401 on mutation), `validation` (422 → field errors), `conflict` (400 stream closed), `partial` (benchmark failed with report error). Destructive actions (`POST /api/cluster`) require typed confirmation, because the backend wipes jobs and results.

## 12. Accessibility, performance, motion
- WCAG 2.2 AA using the audited tokens (`Auzolan-Phase-01/docs/design/CONTRAST_AUDIT.md`, read-only). Status never by colour alone (glyph + label, from Phase 01).
- Live regions are rate-limited (do not announce every snapshot); `aria-live="polite"` for job completion and worker loss only.
- Snapshot coalescing, `React.memo` rows keyed by id, virtualised tables beyond ~200 rows (results are unpaginated: 120 items today, potentially thousands).
- `prefers-reduced-motion` and an in-app pause carried over from Phase 01 (`AUZ.motion` pattern).
- Budgets are set in the roadmap (02B) and measured, not asserted.

## 13. Testing strategy
- Unit: `derive/*`, adapters (schema accept/reject, unknown-field tolerance), stores.
- Contract: fixtures from the contract docs; optional script that hits a **running** backend and validates shapes (developer-run, not CI, never against production data).
- Component: status glyph mapping for every enum value; provenance required.
- E2E (Playwright, later): fake backend (in-repo Node server implementing the contract) for deterministic runs; one optional real-backend smoke test run by the user on Windows.
- Protected-file check as a test/CI step (PROTECTED_FILES_POLICY).

## 14. Acceptance criteria for this architecture (checked at 02B entry)
1. Every backend field the UI shows maps to a row in BACKEND_API_CONTRACT.md or is tagged `derived`.
2. No module imports from `backend/`, `worker/`, `src/auzolan/` or `Auzolan-Phase-01/` (Phase 01 assets are *copied* into `frontend/src/design/` with attribution).
3. A single `grep` for `ws/worker` in `frontend/src` returns nothing.
4. No `secure:false`, `rejectUnauthorized:false` or equivalent anywhere.
5. Provenance is enforced by types on all metric components.
