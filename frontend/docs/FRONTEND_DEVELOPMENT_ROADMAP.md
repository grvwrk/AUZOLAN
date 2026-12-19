# FRONTEND_DEVELOPMENT_ROADMAP

Gated: each phase ends with a report and waits for approval. No effort estimates (scope depends on your decisions in OPEN_QUESTIONS.md). Priorities carry over from Phase 01 (P0–P3); full scope is retained.

## Module priorities
| Priority | Module | Needs from backend | Notes |
|---|---|---|---|
| P0 | **Command Center** | snapshot, dashboard WS | Live cluster, jobs, workers, events, derived throughput history |
| P0 | **Worker Experience integration** (`/join`) | `join_url`, QR, health | Link/QR/readiness; worker untouched |
| P0 | **Workload Manager** | datasets, jobs, upload, ingest WS, close | No cancel (Q-B1) |
| P0 | **Model Studio** | models, mirror, upload, set model | Long-running mirror UX |
| P1 | **Prediction Inspector** | results, export | Virtualised table, accuracy, confusion view from `ground_truth`/`predicted_label` |
| P1 | **Benchmark Lab** | benchmarks, run | Caveats beside every speed-up |
| P1 | **Swarm Explorer** | workers, events | Star topology; React Flow decision here |
| P2 | **Product Landing** | health | Narrative, labelled simulated explainer; direction pending |
| P3 | Motion polish (GSAP scenes, Motion transitions), command palette, optional demonstration mode | none | After P0–P2 solid; reduced-motion parity never P3 |

(Landing is P2 in build order because the product is the proof, but its design direction question is raised now so it does not block later.)

## Phases

### 02A (this phase): discovery and contract audit: **done, awaiting approval**
Output: nine docs in `frontend/docs/` + protected baseline. No dependencies installed, no code.

### 02B: Foundation (needs approval; first phase that installs anything)
Scope: `frontend/` scaffold (React + Vite + strict TS), design tokens ported from Phase 01, Tailwind mapped to tokens, zod, Zustand, React Router, Lucide, Vitest + Testing Library (+ ESLint, Prettier). `services/http`, `services/ws`, `contracts/`, `derive/` skeleton, `connection`/`snapshot` stores, PinGate, ConnectionBanner, app shell, empty routes, status glyph + provenance components, contrast script, protected-file check script.
Install policy: network is required; installs only in `frontend/`; record each addition; run `npm audit`; no postinstall scripts.
Acceptance:
1. `npm run typecheck`, `lint`, `test`, `build` pass in `frontend/`.
2. Contract tests pass against hand-written fixtures; schema rejects malformed frames and tolerates unknown fields.
3. Against a **running** backend (user-run, PowerShell instructions provided): `/api/health` and snapshot load through the dev proxy; dashboard socket goes `live`; killing the backend produces `stale` then `offline` and recovery on restart; wrong PIN yields lock + re-prompt.
4. `grep -r "ws/worker" frontend/src` is empty; no `secure:false`.
5. Protected baseline check passes.
6. Provenance and status mapping unit tests cover every enum value.

### 02C: Command Center + Worker join (P0)
Live cluster view, worker table/cards with status glyphs, job list/progress, event timeline, derived throughput + recovery history, "restored jobs, no model" state, `/join` with QR and readiness checklist.
Acceptance: all numbers carry provenance; with the user's backend and ≥1 real worker the view updates within the socket latency; disconnecting a real worker shows `disconnected` and `chunk_requeued` events and recovery; mobile 390/320 no overflow; reduced-motion verified; axe-class automated a11y checks pass; no simulated data in live views.

### 02D: Model Studio + Workload Manager (P0)
Model list, `ModelSpec` form with validation (min≤max, labels for zero-shot, prompt placeholders), set model, mirror with progress, upload with relative paths; dataset picker, file upload (`json/jsonl/csv/txt` per backend parser), pasted items, stream ingest console, close stream, destructive-action confirmation.
Acceptance: each endpoint exercised against the fake contract server in CI and once against the real backend by the user; error mapping for 400/401/404/422 shown in-context; duplicate-id warning.

### 02E: Prediction Inspector + Benchmark Lab (P1)
Results table (virtualised), filters (incorrect, low confidence, worker, retried-chunk), exports via backend endpoints, accuracy/latency derived stats; benchmark runner and report comparison with caveats and cost assumptions displayed verbatim.
Acceptance: 1,000+ synthetic results render smoothly in tests; speed-up never shown without `workers_used`, `elapsed_seconds`, model id and caveat; every chart has a table.

### 02F: Swarm Explorer (P1)
Star topology renderer (custom SVG/canvas first; React Flow only if pan/zoom requirement accepted), worker detail, "Demonstration mode" clearly labelled simulated and isolated.
Acceptance: no data crosses between demo and live stores (test); keyboard-operable graph with text alternative.

### 02G: Landing (P2) and motion polish (P3)
Chosen direction, narrative chapters, GSAP scenes (lazy), Motion transitions, command palette.
Acceptance: Lighthouse-style budgets stated in 02B and measured; no scroll hijacking; reduced-motion parity; copy follows Phase 00 accuracy rules.

### 02H: Hardening
Playwright e2e on fake backend + optional real smoke, cross-browser pass (Chromium/Firefox/WebKit where available, Edge on Windows), dependency audit, docs for Windows run/deploy, QUALITY_CHECKLIST pass.

## Cross-cutting definition of done
Typecheck/lint/tests green; protected baseline unchanged; every metric has provenance; no TODO placeholders in shipped UI; no dead buttons (unsupported operations are absent or explained); a11y checks; responsive 320–1440; docs updated.

## Windows run notes (to be validated in 02B)
```powershell
# backend (owner's instructions, unchanged)
cd C:\Auzolan\backend; .\.venv\Scripts\python.exe run.py --port 8000
# frontend (after 02B)
cd C:\Auzolan\frontend; npm install; npm run dev
```
