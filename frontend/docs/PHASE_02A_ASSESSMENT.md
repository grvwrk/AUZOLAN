# PHASE_02A_ASSESSMENT

Phase 02A: discovery and contract audit. Assessment and architecture planning only: no application code, no dependency installs, no change to protected files.

## 1. Summary
- The backend is a compact FastAPI coordinator (~1,100 lines coordinator, ~560 lines routes) with an SQLite store, a PIN gate on mutations, three WebSockets and a Transformers.js worker served from `/worker/`. Its surface is small and well-factored, so a frontend-only adapter layer is feasible **without any backend change**.
- **Everything the P0 modules need exists** (snapshot, live dashboard socket, models, datasets, jobs, results, export, benchmarks, join URL/QR).
- Four Phase 01 ideas **cannot** be fully live against this backend: per-chunk visualisation, history/time series, in-chunk progress, and job cancellation. They are handled as *derived* or *unavailable* with explicit labels, and optional backend proposals are written up (OPEN_QUESTIONS §A).
- No hard blocker for 02B. Four decisions are requested (OPEN_QUESTIONS Q-D1, Q-D2, Q-H1, Q-B1); each has a stated default.

## 2. Phase 01 assessment (repository copy, read-only)
Inspected: `DESIGN_DIRECTION.md`, `CLAUDE.md`, `DEVELOPMENT_ROADMAP.md`, `docs/design/*`, `docs/decisions/PHASE_01_DECISIONS.md`, `docs/OPEN_QUESTIONS.md`, `preview/index.html`, `preview/css/{tokens,lab,studies}.css`, `preview/js/*.js`, `tools/*`.
- **Identity:** carbon/graphite/lime/blue/titanium/porcelain palette (provisional), hard-edged ruled layouts, mono metadata, procedural network art, lime as operational signal only.
- **Tokens, type, spacing, motion:** complete and portable as CSS custom properties (DESIGN_SYSTEM_MAPPING §1).
- **Reusable component patterns:** status glyph set, provenance labels, buttons/tabs/tooltip/table/metrics/log/progress/chart frame, command palette, contrast tooling.
- **Prototypes that become product interfaces:** dashboard → Command Center; topology/worker panels → Swarm Explorer; benchmark preview → Benchmark Lab; hero + Living Swarm → Landing/Demonstration mode; component lab → component library. Worker phone studies are **not** rebuilt (worker is protected). Full table: DESIGN_SYSTEM_MAPPING §4.
- **Caveat:** all Phase 01 decisions are still *proposed*; the working assumption is documented and listed as Q-D1…Q-D7.
- **Lab numbers that must not leak into product:** the modelled speed-up (7.5×), and the placeholder cost basis (120 tokens/item × $1.00/1M tokens) which differs from the backend's own placeholder ($0.25 per 1,000 items).

## 3. Backend contract coverage (brief §2)
| Topic | Found? | Where (source) | Doc |
|---|---|---|---|
| REST endpoints | Yes: 22 REST routes, plus the organizer page (`GET /`) and the `/worker` static mount | `main.py` | API §2 |
| Request/response schemas | Requests typed; most responses are untyped dicts | `models.py`, `coordinator.py:get_snapshot/_serialize_job` | API §3–4 |
| WebSockets | 3 (`/ws/worker`, `/ws/dashboard`, `/ws/ingest/{job}`) | `main.py` | WS doc |
| WS message/event payloads | Yes | `coordinator.py`, `worker/src/*` | WS §1–3 |
| Organizer PIN | Yes (header or query; WS ingest uses query) | `main.py:require_organizer_pin` | API §1 |
| Worker registration/lifecycle | Yes, WS only | `coordinator.py:register_worker` … | WS §2 |
| Model selection / deployment / mirroring | Yes (set, HF mirror, upload, LAN serve) | `main.py`, `lan_models.py` | API §2.2 |
| Batch and streaming workloads | Yes | `coordinator.py:create_job/append_job_items/close_job_stream` | API §2.4 |
| Dataset management | Built-ins and per-job upload only | `datasets.py`, `main.py:_parse_uploaded_items` | API §2.3 |
| Job cancellation | **No** (enum value exists, unused) | `models.py:132` | API §2.4, Q-B1 |
| Recovery | Automatic: heartbeat reaper, requeue, speculative backup | `coordinator.py` | WS §2.3 |
| Result inspection/export | Yes (JSON results; CSV/JSON export) | `main.py:get_job_results/export_job_results` | API §2.4 |
| Benchmark execution | Yes (1-worker vs N-worker, sequential) | `coordinator.py:run_benchmark` | API §2.5 |
| Persistence/restoration | Jobs, items, results, benchmarks only | `storage.py` | API §7 |
| Error handling | FastAPI `detail`; 401/404/400/422 | `main.py` | API §8 |
| HTTPS | Optional self-signed or supplied cert | `run.py` | API §9 |
| CORS/origin restrictions | CORS `*`; no WS origin checks | `main.py:78-84` | API §9 |

## 4. Data integrity classification (brief §5)
| Class | Examples in this product |
|---|---|
| **Live** | worker status/backend/cores/model progress, job counters, `cluster.model`, events, benchmark reports, results |
| **Derived (frontend)** | throughput history, recovery time, accuracy over time, per-worker contribution, latency percentiles, readiness checklist, join-URL warnings |
| **Simulated** | Living Swarm explainer, Demonstration mode, Phase 01 worker design studies |
| **Unavailable** | chunk/attempt records, in-chunk progress, history before connect, CPU/battery/network, job cancel |
| **Planned** | per roadmap, labelled |
Enforced by a `Tagged<T>` type and required `ProvenanceTag` (architecture §6).

## 5. Architecture and dependencies
See FRONTEND_ARCHITECTURE.md. Dependency verdicts: required: React, Vite, TS, Zustand, React Router, Lucide, Vitest; adopt tokens-first: Tailwind; narrow/lazy: Recharts, GSAP; defer: Motion, React Flow; add: zod, Playwright. The Vite proxy approach is documented with the TLS rule (no `secure:false`; use HTTP in dev or `NODE_EXTRA_CA_CERTS`).

## 6. Risks and blockers
32 risks in INTEGRATION_RISK_REGISTER.md. Highest: self-signed TLS (R-03), CORS/WS verification (R-01/R-02), destructive `POST /api/cluster` (R-06), unauthenticated reads/dashboard/worker sockets (R-05), no slot to host the frontend on the backend (R-07), phone secure-context requirements (R-10), cancel missing (R-18). **Blockers: none for starting 02B.**

## 7. What I could not verify (stated plainly)
- **No running backend.** The environment has no FastAPI/pydantic and no network, so nothing was executed. All contracts are read from source with file/function references. CORS preflight behaviour, `openapi.json` content and the exact JSON datetime format are to be verified in 02B.
- **The owner's "12 tests passed" claim** is consistent with the file counts (11 in `test_coordinator.py` + 1 browser e2e) but was **not run** here. The e2e test needs Edge and a built `worker/dist`.
- **Worker bundle** (`worker/dist`) was not built; behaviour was read from `worker/src`.
- **npm registry/advisories**: no network, so no versions, licences or audit results are claimed.
- Real-device behaviour (phones, WebGPU) not tested.

## 8. Protected-file verification
Run at the end of this phase: `sha256sum -c PROTECTED_BASELINE.sha256` over all 71 pre-existing files (everything outside `frontend/`): **71 OK, 0 changed, 0 missing**; no extra files exist outside `frontend/`; no file outside `frontend/` has a newer modification time than the baseline. No git operations were performed (the extracted snapshot is not a git repository). No `__pycache__` or `node_modules` was created.

## 9. Recommended next steps
1. Answer or accept defaults for Q-D1, Q-D2, Q-H1, Q-B1 (OPEN_QUESTIONS).
2. Decide whether any backend proposal (Q-B1…Q-B7) should be requested from the backend owner. None are required to proceed.
3. Approve Phase 02B (foundation) and confirm that npm network access is available on your machine, since installs happen only in `frontend/`.

## 10. Deliverables (all in `frontend/docs/`)
`PHASE_02A_ASSESSMENT.md`, `BACKEND_API_CONTRACT.md`, `WEBSOCKET_EVENT_CONTRACT.md`, `FRONTEND_ARCHITECTURE.md`, `DESIGN_SYSTEM_MAPPING.md`, `INTEGRATION_RISK_REGISTER.md`, `FRONTEND_DEVELOPMENT_ROADMAP.md`, `PROTECTED_FILES_POLICY.md`, `OPEN_QUESTIONS.md`, plus `PROTECTED_BASELINE.sha256`.

Acceptance of 02A: every contract statement cites source; no invented endpoint/event/field (checked by re-reading each route and `broadcast_dashboard(` call site, see below); no protected change.
