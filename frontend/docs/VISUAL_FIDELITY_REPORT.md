# VISUAL_FIDELITY_REPORT

**Conclusion first.** The migrated specimens, hero and topology reproduce the Phase 01 renders at matching dimensions and match by inspection of the side-by-side images, with a small number of documented differences. **This is not a pixel-perfect claim**: every comparison still shows differing pixels (counts below), which are dominated by sub-pixel text anti-aliasing and 1 px vertical offsets. No similarity percentage is claimed.

## Method (all real, reproducible; scripts in `tools/visual/`)
* **Reference**: Phase 01 lab opened from disk in Chromium (Playwright, Chrome for Testing), 1440×900, DPR 1, `reducedMotion: reduce`, fonts awaited; element screenshots in `visual-evidence/reference/` (captured before any migration).
* **Implementation**: app bundled with esbuild (surrogate for Vite, which could not be installed), served statically, same browser settings. For specimen comparison the viewport was tuned (1400 px) so `.spec-grid` is 1184 px wide, which makes every specimen the same pixel size as its reference.
* **Diff**: per-pixel max channel delta > 16 counts as differing. The reference is tried at a vertical offset of 0 and 1 px (the lab captures carry a 1 px top border/gap) and the better alignment is reported with the offset used. Overlays are in `visual-evidence/diff/`, triptychs (reference | implementation | diff) in `visual-evidence/side-by-side/`.
* Responsive captures at 360/768/1024/1440 of landing, Command Center (live-offline and demo), Settings, a development-state page and the design-system route: `visual-evidence/responsive/`. Raw data: `visual-evidence/data/`.

## Results (differing pixels / compared pixels; sizes ref → impl)
| Item | Size | Offset | Differing |
|---|---|---|---|
| Buttons · states | 788×460 → 788×460 | 0 | 1 182 / 362 480 |
| Buttons · light surface | 394×460 | 0 | 926 / 181 240 |
| Navigation | 591×215 | 0 | 1 038 / 127 065 |
| Tabs | 591×215 | 0 | 590 / 127 065 |
| Tooltips | 394×295 | 1 | 2 770 / 115 836 |
| Select/slider/toggle | 394×295 | 1 | 2 723 / 115 836 |
| Input · error | 394×295 | 1 | 1 875 / 115 836 |
| Status markers | 492×507 | 1 | 2 293 / 248 952 |
| Worker node glyphs | 690×507 | 1 | 681 / 349 140 |
| Metric readouts | 690×432 → 690×431 | 0 | 6 510 / 297 390 |
| Progress | 492×432 → 492×431 | 0 | 3 434 / 212 052 |
| Data table | 690×425 → 690×426 | 0 | 16 501 / 293 250 |
| Chunk grid | 492×425 → 492×426 | 0 | 6 142 / 209 100 |
| Event log | 690×410 → 690×300 | 0 | 10 574 / 207 000 (not like-for-like, D-3) |
| Hero B desktop (1182 px) | 1182×803 → 1182×802 | 1 | 7 719 / 947 964 |
| Hero B mobile (390 px) | 390×1228 → 390×1227 | 1 | 5 213 / 478 530 |
| Topology (demo, t=19, W05 selected) | 560×378 → 559×378 | 0 | 4 535 / 211 302 |

Reading the overlays: remaining red is thin glyph-edge ghosting (sub-pixel x/y shifts of text and 1 px rules), not missing or recoloured elements. Items with the larger counts (data table, event log, metrics) are those whose rows accumulate sub-pixel height drift. Not compared: shell (D-7), dashboard panels (deferred), dialogs/toasts/feedback states (no reference exists).

## Deviations
| ID | Component | Original | Migrated | Reason | Impact | Resolution |
|---|---|---|---|---|---|---|
| D-1 | Hero B copy/links | CTAs "Watch the swarm form" / "Read the five chapters", TOC anchors to lab chapters | "Open the command center" / "Connect a coordinator", TOC links to product routes | Lab anchors do not exist in the app; lab-only review chrome must not ship | Wording and CTA width only; layout identical | Confirm final marketing copy |
| D-2 | Specimen heights | Metrics 432, table 425, chunk grid 425 | 431, 426, 426 | Sub-pixel row height differences; lab rows were stretched by grid neighbours | ≤1 px | None needed |
| D-3 | Event log | Row stretched to 410 px by the lab's neighbouring chart-frame specimen | 300 px natural height | Chart-frame specimen deferred | Empty space only | Re-compare when chart frame is migrated |
| D-4 | Input error | Empty `.err-msg` kept (margin only) | Same | Reproduced deliberately | None | – |
| D-5 | Chunk-grid readout | Lab text computed attempt label | Simplified readout text | Illustrative text only | Text differs in the readout line | None |
| D-6 | Segmented progress | Animated on a timer | Static 13/20 | The loop is decoration; reduced-motion safe | No loop | Restore if wanted |
| D-7 | Shell | Dashboard study nav: Overview/Workers/Jobs/Benchmarks/Events anchors, job header with play/scrub | Product nav (7 routes) + connection indicator + Live/Demo switch | Required by brief §8 | Nav labels/header content differ by design; geometry, classes, container-query behaviour and the hatched SIMULATED bar are the lab's | – |
| D-8 | Topology | In-flight chunk marker and requeue route drawn | Not drawn | Brief §11: no fabricated chunk movement; simulation view does not draw it either (not re-added) | Two decorative elements absent | Add in 02C for demo mode only, labelled simulated |
| D-9 | `ready`/`standby` glyphs | – | New glyphs | Approved in 02A (Q-D4); backend has these states | New shapes without reference | Review |
| D-10 | Typography | Hero B display renders in fallback serif | Same fallback stack | Faithful to what the lab renders | Depends on system fonts (DejaVu Serif on Linux, Georgia/Iowan on Windows/macOS) – so the headline will look different per OS, as the lab does | Decide on bundling a licensed serif (K-1) |
| D-11 | Tokens | Unbundled candidate fonts listed | Removed | Never loaded | None | – |
| D-12 | Tabs/nav indicator | Positioned by JS | Positioned by React layout effect | Same measurement approach | None | – |

## Animations not migrated (brief §12)
Hero A and C canvases; segmented-progress timer; narrative swarm and motion-lab studies; lab theme-transition review controls; command palette. Migrated: hero B constellation (including still frame), tab/nav indicator transitions (CSS), tooltip delay, button loading blocks, reveal of `.fresh` log row, reduced-motion handling.

## Not verified
Windows/macOS font rendering; real GPU/DPR 2; Firefox/Safari; animated frames (only static frames compared).
