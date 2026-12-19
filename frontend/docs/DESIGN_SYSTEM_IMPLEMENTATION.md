# DESIGN_SYSTEM_IMPLEMENTATION

## Structure
| File | Content | Origin |
|---|---|---|
| `src/styles/tokens.css` | All custom properties, Inter `@font-face`, `.surface-light` remaps | Phase 01 `tokens.css`, three documented changes (below) |
| `src/styles/base.css` | Reset, typography base, `.pv` provenance tags | lab.css 1-23, 62-71 |
| `src/styles/components.css` | Component specimens' CSS | lab.css 171-307 + `.tablewrap` (lab.css 84) |
| `src/styles/landing.css` | Hero B + `.vp` container | studies.css 54-82 |
| `src/styles/shell.css` | Dashboard shell + panels | studies.css 144-206 |
| `src/styles/app.css` | **New** rules only: skip link, shell links, feedback states, dialog, toast, page layout | Phase 02B |

`tokens.css` changes: (1) `@font-face` URLs now `/fonts/inter/…`; (2) the never-loaded candidate faces (Instrument Serif etc.) were removed from the `.dirA/.dirB` stacks because they were never bundled and only slowed font probing; (3) no `.dirC` rule is present in the migrated file (Direction C is not migrated). Rendering is unchanged by all three.

## Semantic token groups (all already present in the lab)
Surfaces `--c-carbon/graphite/graphite-2`, `--bg/--fg/--fg-2`; borders `--rule/--rule-2/--edge`; interactive `--accent` (lime; ink-lime on light), focus ring `--focus` via the global `:focus-visible{outline:2px solid var(--focus);outline-offset:3px}` in `base.css`; state `--st-*`; disabled (reduced opacity + dashed border on secondary). Success/warning/error are `--st-completed/warning/failure`. **No palette value was changed.**

## Contrast audit (WCAG 2.x relative luminance, computed 2026-12-19, not a certification)
| Pair | Ratio |
|---|---|
| Porcelain on Carbon | 18.07 |
| Titanium on Carbon / on Graphite | 6.70 / 5.98 |
| Lime on Carbon | 16.47 |
| Blue on Carbon | 7.39 |
| Warning / Failure / Recovery on Carbon | 11.13 / 7.13 / 12.89 |
| Disconnected `#7D828A` on Carbon | 5.15 |
| Edge `#6B7077` on Carbon | **3.99** (hairlines/decoration only; below 4.5 for text, never used for text) |
| Ink on Porcelain; Ink-2; Ink-3 | 17.28; 7.58; 5.82 |
| Ink-lime `#3F6B00` on Porcelain | 5.75 |
| Hero italic `#2458C4` on Porcelain | 5.83 |
| **Lime on Porcelain** | **1.10 – fails; the lab already switches to ink-lime on light surfaces, and this is preserved** |

No global palette change was made for any localized issue.

## Typography
Inter + Inter Display + system monospace as rendered by the lab; `font-variant-numeric: tabular-nums` on `.tnum`, `.m`, `.v`, `.tclock` (inherited from the lab CSS).

## Components
See `COMPONENT_MIGRATION_MAP.md`. React API surface: `Button`, `Switch`, `Tabs`, `Tooltip`, `Dialog`, `Provenance`, `ErrorMessage`, `SectionHeader` (`ui/primitives.tsx`); `Glyph`; `Wordmark`, `Mark`; `Loading`, `Skeleton`, `EmptyState`, `ErrorState`, `ToastProvider/useToast` (`feedback/feedback.tsx`); `Topology`, `Constellation`; `Shell`. **New components not present in the lab** (built from lab tokens, no new visual language): `Dialog`, toasts, skeleton, empty/error boxes, `SectionHeader`. They are unit-rendered but **not visually compared** because no reference exists.

## Keyboard, focus, motion
Roving-tabindex tabs, grid arrow-key nav, Esc-dismissed tooltips, focus-trapping dialog (unit-rendered; trap logic not browser-exercised), visible focus on links and buttons (verified), skip link in the shell, `html[data-motion]` driven by `prefers-reduced-motion` and an in-app pause (Settings), canvas hero draws a single static frame when still.

## Showcase
Route `/design-system`, reachable from the shell footer. It reproduces the lab specimens with identical markup so each element can be compared to its reference capture.
