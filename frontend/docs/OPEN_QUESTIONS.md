# OPEN_QUESTIONS

Format: **proposed default** is what 02B will assume if you do not answer. Backend items are *proposals only*: nothing will be changed without explicit approval.

## A. Backend change requests (proposals, not implemented)
| ID | Question / gap | Frontend-only alternative | Proposed backend change (if you want it) |
|---|---|---|---|
| Q-B1 | No job cancel/delete/pause; `JobStatus.CANCELLED` unused | Omit the control and explain; allow closing stream jobs | `POST /api/jobs/{id}/cancel` (PIN) that drains queues, cancels in-flight attempts, sets `cancelled`, persists |
| Q-B2 | No chunk/attempt telemetry, no history, no in-chunk progress | Derive from snapshots and results; mark unavailable | Read-only `GET /api/jobs/{id}/chunks` (chunk status, retry_count, attempts incl. speculative) and event ids in dashboard `payload` |
| Q-B3 | Backend cannot serve a second frontend | Separate host/reverse proxy | Optional static mount of `frontend/dist` under `/app` |
| Q-B4 | Read endpoints and `/ws/dashboard` are unauthenticated (item text and predictions readable on the LAN); `/ws/worker` open | Disclose in UI | PIN on reads, join token for workers |
| Q-B5 | Prefix-based path checks, unreferenced benchmark task, benchmarks not cleared on reset, order mismatch | none needed | Small fixes listed in BACKEND_API_CONTRACT §10 |
| Q-B6 | Model spec and cluster settings not persisted across restart | Banner + guided re-select | Persist `ModelSpec` |
| Q-B7 | PIN only 6 digits, no rate limit | Advise custom PIN | Rate limit / lockout |
Default if unanswered: no backend changes; frontend handles all of it with disclosure.

## B. Hosting and run mode
| ID | Question | Proposed default |
|---|---|---|
| Q-H1 | How will you run the frontend for demos? (dev server, static build on another port, reverse proxy) | Vite dev server with proxy for development; static build + reverse proxy documented for demos |
| Q-H2 | Backend over HTTP or `--auto-https` during frontend work? | HTTP for development; HTTPS only when testing phones; `NODE_EXTRA_CA_CERTS` for the proxy (no `secure:false`) |
| Q-H3 | Do you want the PIN remembered for the tab (`sessionStorage`) or entered each reload? | Tab-scoped `sessionStorage`, like the organizer console |
| Q-H4 | Is network access available on your machine for `npm install` (it is not in this assistant's environment)? | Yes, on your Windows machine; installs happen in 02B in `frontend/` |

## C. Design and product
| ID | Question | Proposed default |
|---|---|---|
| Q-D1 | Visual direction: A, B, C or hybrid (Phase 01 decisions are all unapproved) | Hybrid per Phase 01 recommendation: B-style editorial landing, A-style instrument product views |
| Q-D2 | Fonts: supply licensed files or ship Inter only | Inter + system mono, self-hosted |
| Q-D3 | Wordmark selection | Defer; placeholder text wordmark until chosen |
| Q-D4 | Approve two new status states (`ready`, `standby`) and the data-provenance axis (live/derived/simulated/unavailable/planned) | Approve |
| Q-D5 | Keep Phase 01 phone studies as labelled design notes only (worker is protected) | Yes |
| Q-D6 | Basque etymology of "Auzolan" remains unverified | Not used as fact |
| Q-D7 | Dark product views / porcelain landing balance | Dark product, porcelain landing sections |

## D. Libraries
| ID | Question | Proposed default |
|---|---|---|
| Q-L1 | Tailwind: adopt tokens-first or plain CSS | Adopt, tokens-first |
| Q-L2 | Motion library: install now or only in the motion phase | Defer |
| Q-L3 | React Flow: adopt or custom SVG | Custom first, decide in 02F |
| Q-L4 | Recharts for Benchmark Lab/Command Center charts | Yes, lazy chunks, tables as fallback |
| Q-L5 | Add zod and Playwright | Yes |
| Q-L6 | GSAP licence (carried from Phase 00 Q-E2) | Re-check at install; landing only |

## E. Scope
| ID | Question | Proposed default |
|---|---|---|
| Q-S1 | The "Demonstration mode" (simulated swarm) stays in the product, isolated and labelled | Yes |
| Q-S2 | Model Studio scope: HF mirror, LAN upload and set-model only (no delete exists) | Yes |
| Q-S3 | Should the worker's owner receive a recommendations note based on the Phase 01 phone studies | Yes, as a doc |
| Q-S4 | Is the owner's claim "12 tests pass" something you want re-verified in your environment as part of 02B | Optional, read-only (needs backend venv; run by you) |
