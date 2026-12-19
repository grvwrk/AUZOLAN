# DESIGN_SYSTEM_MAPPING

How the Phase 01 visual laboratory (`Auzolan-Phase-01/`, read-only) becomes production frontend. Sources inspected: `preview/css/tokens.css`, `preview/css/lab.css`, `preview/css/studies.css`, `preview/js/*.js`, `DESIGN_DIRECTION.md`, `docs/design/DESIGN_TOKENS.md`, `docs/design/CONTRAST_AUDIT.md`, `docs/decisions/PHASE_01_DECISIONS.md`.

## 0. Status of Phase 01 decisions (important)
`PHASE_01_DECISIONS.md` lists every decision as **proposed, none approved**: direction (A/B/C/hybrid), fonts, wordmark, lime policy, semantic colour extensions, dark/porcelain balance, P0–P3, and the SVG/Canvas-vs-library question. The 02A brief says to preserve the original creative identity but does not record answers. **Working assumption for 02B planning only, to be confirmed (Q-D1):** the Phase 01 recommendation: editorial frame (Direction B) for the landing narrative, instrument language (Direction A) for product modules; carbon-dark product views; porcelain sections on the landing. Nothing downstream is blocked on this; it only decides the landing layout.

## 1. Identity carried over unchanged
| Element | Value | Source |
|---|---|---|
| Concept | "Collective intelligence, engineered." (Phase 00 brief) | `DESIGN_DIRECTION.md` |
| Palette (provisional, not official branding) | carbon `#08090B`, graphite `#16181C`, signal lime `#C7FA75`, electric blue `#5C9EFF`, titanium `#92969C`, porcelain `#F4F4F0` | `tokens.css:38-43` |
| Extensions | graphite-2 `#1E2126`, porcelain-2 `#E8E8E2`, ink `#0E1013`, ink-2 `#4A4E55`, ink-3 `#5B5F66`, rule `#2A2E35`, rule-2 `#3A3F47`, edge `#6B7077` | `tokens.css:46-53` |
| Lime rule | operational signal only (active path, reroute, primary action); ≈2% of a view; on porcelain use ink-lime `#3F6B00` | `DESIGN_DIRECTION.md` addenda |
| Typography | Inter bundled (OFL-1.1); display/mono candidates unverified (Space Grotesk, Instrument Serif, Geist, IBM Plex, JetBrains Mono, Space Mono) | `fonts/README.md` |
| Type scale | fluid `--t-display … --t-label` | `tokens.css:89-95` |
| Spacing / radius | 4px scale `--s-1…--s-10`; radius 0–4px | `tokens.css:98-101` |
| Motion | `--dur-instant 90ms`, `--dur-quick 160ms`, `--dur-std 280ms`, `--dur-narr 800ms`; `--ease-std`, `--ease-emph` | `tokens.css:104-106` |
| Layout | hard edges, ruled grids, monospace metadata, no gradients/glass/bento/icon-in-circle | `DESIGN_DIRECTION.md §4, §9` |

**Port, don't import:** copy `tokens.css` values into `frontend/src/design/tokens.css` (keep names) and map to Tailwind `@theme` (`--color-carbon` etc.). Record the copy hash and source path in the file header. The lab files themselves are never edited or imported.

**Fonts:** production must not depend on `local()` fonts that may not exist. Decision needed (Q-D2): supply licensed font files, or ship Inter only (already OFL, bundled). Until decided, product views use Inter + system monospace stack (`--stack-mono-fallback`) and say so in the design notes. Self-hosted only.

## 2. Semantic status mapping (backend enum → Phase 01 state)
Phase 01 defined seven states with distinct glyph shapes (`core.js:STATES/glyph`): queued, processing, completed, warning, failure, recovery, disconnected. Backend vocabularies are richer; mapping:

| Backend value (source) | Phase 01 state | Label shown | Gap / note |
|---|---|---|---|
| `WorkerStatus.connected` | queued | "Connected, no model" | |
| `loading_model` | processing | "Loading model N%" (from `model_progress`) | uses `model_message` text |
| `ready` | **new: ready** | "Ready" | **Gap**: Phase 01 has no idle/ready state. Propose a ring glyph, lime reserved for *active* signal so ready = porcelain/titanium ring |
| `inferring` | processing | "Inferring" | |
| `standby` | **new: standby** | "Standby (tab hidden)" | **Gap**: propose half-filled titanium glyph |
| `disconnected` | disconnected | "Disconnected" | text on graphite-2 fails AA (4.18:1); use carbon/graphite surfaces only |
| `error` | failure | "Model error" + `model_message` | |
| `AttemptStatus.timed_out` | failure | "Timed out" | |
| `failed` | failure | "Failed" + error | |
| `cancelled` | queued (muted) | "Cancelled (peer finished)" | |
| chunk requeued (`retry_count>0`) | recovery | "Requeued ×n" | |
| `JobStatus.pending` | queued | "Pending" | |
| `running` / `streaming` | processing | "Running" / "Streaming" | |
| `completed` | completed | "Completed" | |
| `cancelled` (job) | warning | "Cancelled" | never produced by backend today |
| Event `speculative_assigned` | recovery | "Backup attempt" | |
Accepted: the two additions (`ready`, `standby`) need your approval; both obey "never colour alone".

## 3. Two provenance axes (do not conflate)
| Axis | Question | Values | Where used |
|---|---|---|---|
| **Content** (Phase 01) | Is this *copy* a confirmed fact from Auzolan.pdf, a proposal, an option, a simulation or the future? | Confirmed (solid), Proposed (outline), Optional (dashed), Simulated (hatched), Future (dotted) | Landing copy, architecture statements |
| **Data** (new, Phase 02A) | Where did this *number* come from? | **Live** (solid, signal edge), **Derived** (outline + "∆"), **Simulated** (hatched, same as Phase 01), **Unavailable** (dotted, empty state + reason), **Planned** (dotted + "soon") | Every metric, chart, table cell |

New tags reuse Phase 01 shape vocabulary so the system stays one language: "Live" is the only new solid treatment and uses text label + small glyph, not a colour change. Contrast of each tag is checked against the audit table.

## 4. Phase 01 prototype → product module
| Phase 01 prototype (lab section) | Becomes | Data source | What changes |
|---|---|---|---|
| Directions A/B/C heroes | **Product Landing** (one direction, chosen by you) | static | Live-status chip added from `/api/health`; art stays procedural and *labelled conceptual* |
| Living Swarm (7-state walk-through, canvas) | Landing explainer **and** a "Demonstration mode" in Swarm Explorer | **simulated** | Stays labelled simulated, uses a clearly separate component; never shares stores with live data |
| Coordinator dashboard study | **Command Center** | snapshot + derived | Replace the lab's deterministic model with live snapshot; chunk grid reduced to what the backend exposes (see §5); cost uses backend `cost_assumptions` not the lab's 120 tokens × $1/1M placeholder |
| Topology / worker panels | **Swarm Explorer** | `workers`, events | Star topology (coordinator + N workers) with status glyphs; worker detail from `WorkerInfo` |
| Worker phone studies (onboarding, loading, processing, stopped) | **Not reimplemented.** Kept as labelled design studies in a "Worker design notes" page and as recommendations for the worker owner | simulated | Worker is protected |
| Components lab (buttons, tabs, tooltip, table, metrics, log, progress, chart frame) | Component library `frontend/src/components` | n/a | Add real data-table (virtualised), file dropzone, PIN gate, confirm-destructive dialog |
| Benchmark preview (dashboard) | **Benchmark Lab** | `/api/benchmarks` | Lab's modelled "7.5×" is removed; only backend reports are shown, with measurement caveats |
| Command palette | Global palette (P2) | local | Actions only for supported operations (no cancel) |
| Motion lab (10 studies) | `frontend/src/design/motion` utilities | n/a | Reduced-motion and pause carried over |
| Wordmark explorations | Wordmark pick pending (Q-D3) | n/a | |
| Review/decision scaffolding, "Study A/3" labels | **Dropped** (lab chrome) | | |

New modules with no Phase 01 prototype: **Model Studio** (compose from component library + `ModelSpec` form, mirror/upload progress), **Workload Manager** (dataset picker, file upload, stream ingest console), **Prediction Inspector** (results table + detail), **Worker Experience integration** (`/join`).

## 5. Phase 01 ideas the backend cannot currently support
| Phase 01 idea | Backend reality | Frontend treatment |
|---|---|---|
| Per-chunk grid with in-flight / retry / reassigned animation | Chunks and attempts are not serialized. Only counters (`in_flight_chunks`, `retry_chunks`, `pending_items`) and worker `active_chunk_id` | **Item grid from results** (completed items by worker) + counters; per-chunk grid marked **Unavailable**. Optional: Q-B2 asks for a read-only chunks endpoint |
| Failure → recovery narrative on live data | Visible only as events `chunk_requeued` / `worker_disconnected` / `worker_joined` and counters | Event-driven toast + timeline from `snapshot.events`, **derived** |
| Throughput time series | None | Derived from snapshot deltas, in-memory, "since you connected" |
| Time-to-recover | No timestamp pairs beyond events | Derived: `chunk_requeued.ts` → next `job` progress / worker ready; labelled approximate |
| Latency p50/p95 per worker | `latency_ms` per item in results | Derived on demand from fetched results |
| Cost comparison | `estimated_cloud_cost_usd` = items/1000 × placeholder (default $0.25/1k) | Show with the backend's `note` verbatim and the assumption editable only at job creation |
| Job cancel | Not implemented | Control absent; explanatory "not supported by this backend" in the job panel |
| Battery/CPU/network per worker | Not collected (`cores`, `memory_gb` only, Chrome-only memory) | Unavailable |
| Dataset management UI | Built-ins + per-job upload only | Dataset picker + upload; no create/delete |
| LAN privacy claims | Backend does not claim privacy; model files and items travel over LAN HTTP(S) | Copy follows Phase 00 rule: no privacy guarantees |

## 6. Component inventory with data contracts (for 02B)
`StatusGlyph(state)`, `ProvenanceTag(kind)`, `MetricCard(Tagged<number>)`, `Sparkline(series, provenance)`, `ChartFrame` (with table fallback), `WorkerRow/WorkerNode`, `JobProgress`, `ChunkOrItemGrid`, `EventStream(events)`, `ModelSpecForm`, `MirrorProgress`, `DatasetPicker`, `FileDropzone`, `StreamConsole`, `ResultsTable(virtualised)`, `ResultDetail`, `BenchmarkCompare`, `PinGate`, `ConfirmDestructive`, `ConnectionBanner`, `EmptyState(reason)`, `JoinPanel(QR,url,checklist)`.

## 7. Motion rules carried over
No scroll hijacking; GSAP only on landing scenes; Motion for React transitions; CSS for hover/focus; every animation has a still equivalent; pause control; reduced-motion honoured at load (verified in Phase 01 with Chromium emulation). Live-data animation is driven by diffs of real snapshots, never timers pretending to be telemetry.

## 8. Acceptance criteria
1. Every colour in `frontend/src` resolves to a token in `frontend/src/design/tokens.css`; a lint rule forbids raw hex outside it.
2. A script regenerates the contrast table from the ported tokens and fails if any required pair drops below its threshold.
3. Each backend enum value in §2 renders a distinct glyph + label (unit test enumerates the enums).
4. No chart or number renders without a provenance tag (type-enforced + test).
5. No Phase 01 lab chrome ships.
