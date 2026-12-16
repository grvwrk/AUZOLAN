# DESIGN_DIRECTION

Concept: **Collective Intelligence, Engineered.**
Language: hybrid editorial design + industrial intelligence + scientific visualization + modern infrastructure engineering.

Palette and type are **provisional creative direction**, not official Auzolan branding. Say so in the design-system section.

## 1. Principles

1. **Diagram as hero.** The visual identity comes from the system itself: nodes, heartbeats, chunks, queues. Decoration is replaced by structure.
2. **Editorial over template.** Large expressive headings, deliberate scale contrast, asymmetric but balanced compositions, a visible grid.
3. **Instrument, not ornament.** Data visuals look like lab/infra instruments: tabular numerals, ticks, axes, units, timestamps.
4. **Every section has its own composition.** No two consecutive sections share a layout skeleton.
5. **Honest provenance.** Visual language separates confirmed / proposed / simulated / future (see §7).
6. **Motion explains.** Animation shows causality (a chunk leaves the queue, reaches a node, returns). No motion without a function.
7. **Restraint.** Lime is a signal colour, used sparingly. Whitespace is intentional.

## 2. Palette (provisional)

| Token | Hex | Role |
|---|---|---|
| Carbon | `#08090B` | Base background (dark surfaces) |
| Graphite | `#16181C` | Raised surfaces, panels, rules on dark |
| Signal lime | `#C7FA75` | Active/healthy/primary signal; highlights; focus accents |
| Electric blue | `#5C9EFF` | Data/secondary signal; links; in-flight work |
| Titanium | `#92969C` | Secondary text, metadata, inactive |
| Porcelain | `#F4F4F0` | Light editorial sections; primary text on dark |

Notes:
- Semantic status colours beyond the palette (e.g., failure, warning) are **not yet defined**. Phase 01 must propose them (derived, restrained, accessible) and mark them as extensions. Do not rely on colour alone for status (add shape/label/icon).
- Phase 01 must verify contrast of every text/background pair against WCAG AA before tokens are frozen. Titanium on Graphite and lime on Porcelain are known risks to check, not assumed to pass.
- Dark/light: dark is the primary canvas; Porcelain sections provide editorial relief. A user-facing theme toggle is optional.

## 3. Typography direction

Three roles:
- **Expressive editorial headings** — a serif or high-contrast display face with character.
- **Readable body** — a clean grotesque/sans with good screen metrics.
- **Monospace technical metadata** — for IDs, timestamps, counters, labels, code.

Font selection is a **Phase 01 decision**. Constraints:
- Licence must permit web embedding (open licences preferred, e.g. SIL OFL).
- Self-host, subset, `font-display: swap`, preload only the critical weights.
- No network font CDN dependency at runtime (the build environment may also lack network access).
- Tabular figures for all live numbers.
- Fluid type scale defined as tokens; body ≥ 16px; line length 60–75ch.

## 4. Layout and composition

- 12-column grid, visible hairline rules and coordinate/section markers as editorial devices.
- Asymmetric compositions: narrow label rail + wide content, offset figures, large numerals as section anchors.
- Radius: mostly 0–4px. Rounded corners are the exception, not the default.
- Surfaces separated by hairlines and tone shifts rather than shadows or cards.
- Spacing on a 4px base with a defined scale; consistent vertical rhythm.

## 5. Procedural graphics

- Network hero: procedural, seeded, derived from the same graph model as the simulation, so it is a truthful metaphor.
- Chunk visualization: grid of cells whose state maps to simulation state.
- Topology: force/ring/cluster layouts computed deterministically.
- Charts: custom-styled; axes, units, and assumptions always visible.
- No stock illustrations, no generated "AI brain" imagery, no random glow blobs.

## 6. Components (to be designed in Phase 01)

Token set, type styles, buttons, focus ring, tabs, tooltips, status marker, metric readout, log row, chunk grid, node glyph, toggle, slider, progress, command palette, provenance tag, section header, data table, chart frame.

Rules:
- Every interactive element has hover, focus-visible, active, disabled states.
- Target size ≥ 24×24 CSS px minimum (prefer 44px on touch surfaces).
- Focus ring is high-contrast and never removed.

## 7. Provenance labelling

A consistent, low-noise marker system:

| Class | Meaning | Treatment (to finalize in Phase 01) |
|---|---|---|
| Confirmed | From Auzolan.pdf | Solid marker + "Confirmed" label |
| Proposed | Author's frontend proposal | Outline marker + "Proposed" |
| Optional | Enhancement | Dashed marker + "Optional" |
| Simulated | Prototype data/behaviour | Persistent "SIMULATED" indicator on every prototype view and on every chart/metric group |
| Future | Needs backend/API | Dotted marker + "Needs integration" |

Differentiate by shape/pattern and text, not colour alone. Avoid pill-badge overuse: prefer inline mono labels and rule-attached tags.

## 8. Copy principles

- Plain, specific, technical. No hype, no filler like "revolutionary", "seamless", "unleash".
- Write for a reader who builds software (Auzolan maintainers, hackathon organizers).
- First person singular where describing the author's proposal; third person for Auzolan facts.
- Quote nothing at length from the PDF; paraphrase and cite page/section.
- No invented numbers. Illustrative numbers are always inside a labelled simulation.

## 9. Inspiration boundaries

Quality benchmarks only: Linear, Vercel, Resend, Stripe, Active Theory. Do not copy layouts, assets, wordmarks, illustration styles, or distinctive compositions. If a section starts to resemble a specific reference, change it.

## 10. Review test

A section passes if: it has a clear focal point; it would not be mistaken for a generic SaaS template; each visual encodes real information; it works at 360px and at 1920px; it remains understandable with motion disabled.

## Phase 01 additions (provisional, pending review)

- **Lime** is an operational signal only (active path, reroute, primary action), roughly 2% of a view at most. Never a decorative wall, never headline emphasis. On porcelain surfaces use ink-lime `#3F6B00` (raw lime is 1.10:1).
- **Semantic extensions:** recovery `#6FE3D2`, warning `#F2B84B`, failure `#FF6B5E`, disconnected `#7D828A`. Each state also has a distinct glyph shape and a text label.
- **Ink variants for porcelain:** ink `#0E1013`, ink-2 `#4A4E55`, ink-3 `#5B5F66`, plus ink-blue/recovery/warning/failure (see DESIGN_TOKENS).
- **Provenance** is shown by shape plus text: Confirmed solid, Proposed outline, Optional dashed, Simulated hatched, Future dotted.
- **Fonts:** candidates are unverified fallbacks except Inter. See `preview/fonts/README.md`.
- Three directions explored (A Precision Engineering, B Editorial Intelligence, C Computational Brutalism). None is chosen.
