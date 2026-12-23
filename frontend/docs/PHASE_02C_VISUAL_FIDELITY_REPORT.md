# PHASE_02C_VISUAL_FIDELITY_REPORT

Method: the Phase 01 Visual Lab dashboard study (captures from 02B in `visual-evidence/reference/`, source `Auzolan-Phase-01/preview/js/dashboard.js`, `studies.css`) was compared by eye with the Phase 02C Command Center rendered in Demo mode (its deterministic state is the closest counterpart) at 1182 px and 390 px, and checked at 360 / 768 / 1024 / 1440. **No pixel-perfect or percentage-similarity claim is made.** The Command Center is a different page from the lab study (more panels, real-data states), so a pixel diff would not be meaningful; side-by-sides are provided instead.

## Evidence (`visual-evidence/command/`)
- `side-by-side/sbs-dashboard-1182.png`, `sbs-dashboard-390.png`: lab reference (left) vs 02C implementation (right), first screen only. Raw inputs beside them: `impl-demo-1182.png`, `impl-demo-390.png`; reference files in `../reference/dash-desktop.png`, `dash-mobile390.png`.
- Responsive full-page captures: `command-{live-offline,live-mock,demo}-{360,768,1024,1440}.png`.
- `command-checks.json`: machine-readable check, console and overflow results.
- Caveat: the lab reference capture caught the lab mid-animation (nav fading, a marker on a line), which is lab behaviour, not a 02C difference. The "live-mock" captures use fabricated mock data; the red square in the QR slot is a mock placeholder image.

## Preserved (observed)
Carbon/graphite surfaces, porcelain text, hairline rules, mono uppercase labels, Inter body, `.dash` shell and `.dgrid` panel grid, the topology (same viewBox, ring layout, node colour, hollow-vs-filled core for WASM-vs-WebGPU, dashed disconnected node with slash, coordinator hub), `.ovr` metric cells, `.tbl`, `.log`, `.fchip`, `.bar`, `.frame` chart frame, provenance pills, DEMO hazard bar, status glyph set. No gradients, glassmorphism, shadows or rounded cards were introduced. The landing page serif headline is untouched (brief decision; resolves K-1).

## Deviations and reasons
| # | Deviation | Reason |
|---|---|---|
| V-1 | Overview has 14 cells (lab 9) and each shows a source tag (coordinator / derived / simulated / unavailable) | Brief scope A and provenance rules; cell styling reused. `.cc-ovr` removes the grey filler cell the lab grid shows when cells do not fill a row (1px borders instead of grid-gap background) |
| V-2 | Lab's chunk-progress grid, "Jump to failure", motion toggle, in-flight marker on topology lines, benchmark preview and modelled 7.5x speedup / cost are **not** reproduced | Live backend exposes no per-chunk or transfer telemetry; the lab's modelled benchmark and cost figures must never appear as results. Not implied by any animation |
| V-3 | Worker inspector is text key/values; lab's heartbeat track and "if this worker answers late" note are omitted | No live heartbeat series exists (heartbeats do not broadcast); explanatory note replaced by the real caveat |
| V-4 | Added panels: worker table, workload table, session charts, onboarding | Brief scopes D, E, H, G. Built from lab table/bar/chart-frame/kv styles |
| V-5 | Charts are small line charts (4 per row at 1440) in the lab chart frame, not the lab throughput plot | Session-derived data, labelled; lab plot is modelled data |
| V-6 | Event rows show `t=` / clock time, origin (`buffer` / `session` / `sim`), glyph, category, message in a 5-column row with wrapped text | Brief F distinguishes session history from coordinator buffer; lab row has sequence number and no origin |
| V-7 | Overview unit ("items/s") sits inline in the value; at 1182 px it wraps under the number | Narrow cell; wrap rule added after review |
| V-8 | Topology panel keeps the 02B 640 px max width, leaving empty space beside it on wide screens | Preserves lab node scale (D-8); not changed in 02C |
| V-9 | Below 900 px container width, w4/w5/w7/w8 panels stack to full width | Lab container rule only handled its own panels |

## Not verified
Fidelity of fonts under the real Vite build; automated contrast re-audit (02B values reused; the only new colours are existing tokens); light surfaces are not used by this page.
