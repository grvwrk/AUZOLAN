# PHASE_01_COMPONENT_INVENTORY

What exists in `Auzolan-Phase-01/preview/` (read-only), what was inspected, and how each part relates to Phase 02B. Counts are lines of source.

## Files
| File | Lines | Role |
|---|---|---|
| `index.html` | – | Lab page: concept heroes A/B/C, chapters, component laboratory, dashboard study, phone studies |
| `css/tokens.css` | – | Design tokens, `@font-face`, `.surface-light` remaps, `.dirA/.dirB` stacks (migrated) |
| `css/lab.css` | – | Lab chrome (labbar, rail, sections) + component specimen CSS (171-307 migrated) |
| `css/studies.css` | – | Hero studies (54-82 migrated), dashboard study (144-206 migrated), phone studies |
| `js/core.js` | 195 | rng, motion state, canvas helper, contrast, wordmark/mark builders, STATES + glyph (migrated) |
| `js/components.js` | 181 | Component specimens (migrated except chart/palette) |
| `js/dashboard.js` | 156 | Deterministic model `sim()` + dashboard (model → `features/simulation/model.ts`; topology → `Topology.tsx`) |
| `js/heroes.js` | 132 | Canvas hero artwork A/B/C (B migrated) |
| `js/lab.js` | 305 | Lab navigation, palette, review controls (lab-only, not migrated) |
| `js/swarm.js`, `phones.js`, `motionlab.js`, `review.js` | 144/89/140/90 | Narrative swarm study, device studies, motion lab, review harness (not migrated) |
| `fonts/inter/*.otf` | 7 files | Inter + Inter Display + licence (copied to `public/fonts/inter/`) |

## Creative directions found
Hero **A** (orthogonal bus), **B** (editorial constellation), **C** (chunk map). The brief names the *Hybrid — Editorial Intelligence × Precision Engineering* direction. Hero B and the `.dirA` dashboard study are its two visible halves, so B was used for the landing and the dashboard/Direction-A language for product views. A and C were not migrated. **Assumption flagged for confirmation** (see KNOWN_ISSUES K-1).

## Tokens (actual source values)
Carbon `#08090B`, Graphite `#16181C`, Graphite-2 `#1E2126`, Signal Lime `#C7FA75`, Electric Blue `#5C9EFF`, Titanium `#92969C`, Porcelain `#F4F4F0`, Porcelain-2 `#E8E8E2`, Ink `#0E1013`, Ink-2 `#4A4E55`, Ink-3 `#5B5F66`, Rule `#2A2E35`, Rule-2 `#3A3F47`, Edge `#6B7077`. State colours: queued Titanium, processing Blue, completed Lime, recovery `#6FE3D2`, warning `#F2B84B`, failure `#FF6B5E`, disconnected `#7D828A`. **No discrepancy** with the six foundational colours in the brief.

## Typography as actually rendered
Body Inter (self-hosted .otf, 400/500/600/700); Inter Display 500/600/700 for headings; system monospace for technical labels. Hero B's display line renders with the **fallback serif stack** (Iowan Old Style → Palatino Linotype → Georgia → DejaVu Serif) because the lab references Instrument Serif but never bundles it. Phase 02B preserves what the lab *renders*, not what its comments intend (KNOWN_ISSUES K-1).

## Motion tokens
`--dur-instant 90ms`, `--dur-quick 160ms`, `--dur-std 280ms`, `--dur-narr 800ms`; `--ease-std cubic-bezier(.2,.7,.2,1)`, `--ease-emph cubic-bezier(.65,0,.2,1)`; `html[data-motion="paused"]` and `prefers-reduced-motion` collapse durations to 1 ms. Migrated unchanged.

## Responsive behaviour
Container queries on `.vp` (`@container (max-width:900px)` for the dashboard; `760px` for Hero B) and one `@media (min-width:900px)` for the spec grid. The app wraps its shell in `.vp` so the same rules fire.
