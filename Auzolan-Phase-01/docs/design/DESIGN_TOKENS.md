# DESIGN_TOKENS (Phase 01, provisional)

Source of truth for the lab: `preview/css/tokens.css`. Not official branding. Contrast results: `CONTRAST_AUDIT.md`.

## Colour
| Token | Hex | Use |
|---|---|---|
| carbon | #08090B | base dark |
| graphite / graphite-2 | #16181C / #1E2126 | raised surfaces |
| rule / rule-2 | #2A2E35 / #3A3F47 | decorative lines only |
| edge | #6B7077 | control borders (3:1 on carbon and graphite only) |
| titanium | #92969C | secondary text (not on porcelain) |
| porcelain / porcelain-2 | #F4F4F0 / #E8E8E2 | light surfaces, text on dark |
| lime | #C7FA75 | operational signal only |
| blue | #5C9EFF | secondary data signal |
| recovery | #6FE3D2 | recovered / healed |
| warning | #F2B84B | slow / at risk |
| failure | #FF6B5E | timed out / failed |
| disconnected | #7D828A | gone (not on graphite-2 as text) |
| ink / ink-2 / ink-3 | #0E1013 / #4A4E55 / #5B5F66 | text on porcelain |
| ink-lime, ink-blue, ink-recovery, ink-warning, ink-failure | #3F6B00, #2458C4, #00695F, #7A4F00, #B3261E | signal text on porcelain |

States (queued, processing, completed, warning, failure, recovery, disconnected) each use colour + glyph shape + label.

## Type
Three candidate stacks in `tokens.css` (`.dirA/.dirB/.dirC`). Only Inter is bundled; the others fall back and the lab says so. Fluid type scale and 4px spacing scale are defined as custom properties.

## Motion
Duration and easing tokens collapse to 1ms when `data-motion="paused"` (OS reduced motion or the in-lab pause control).
