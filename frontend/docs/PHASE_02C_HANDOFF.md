# PHASE_02C_HANDOFF

Not started. Needs explicit approval. Proposed scope and inputs.

## Before 02C starts (decisions/verification needed)
1. Run the setup guide on your machine; send `typecheck`, `test`, `build`, `dev` output (K-0).
2. Decide K-1 (landing typography) and K-2/R-1 (join URL strategy).
3. Confirm adoption of React Router/Zustand (K-3) or keep the in-house versions.
4. Approve `ready`/`standby` glyphs (K-12).

## Recommended 02C content
* **Command Center** – migrate the dashboard panels already present as CSS (`shell.css`): overview metric strip from `snapshot.stats` (live) or the simulation model (demo), topology + worker panel, event stream from `snapshot.events` (live) / model events (demo), chunk grid **only where backed by data** (the live backend exposes counts, not per-chunk state – show counts, not cells, in live mode).
* Read-only job list from `snapshot.jobs`.
* Add `Skeleton`/`EmptyState` usage to every panel; wire `Dialog`/toasts where a mutation is first needed.
* Worker link/QR panel moved into a join dialog; `/worker/` nav link.
* Chart frame specimen migration (needed for throughput) and its visual compare.
* Re-run the visual comparison scripts; add shell comparison against the lab dashboard with matching content.

## Later
Model Studio, Workload Manager (no cancel), Prediction Inspector, Benchmark Lab (measured values only; lab's "7.5×" and cost basis are illustrative and must not reappear), Swarm Explorer.

## Mutation safety rules to carry forward
No cluster reset, deploy or job creation in tests against a real coordinator; mock them. Add each mutating call to `readApi` successor deliberately, with PIN handling and a test that asserts the header.

## Reusable assets
`src/features/connection` (gateways/controller), `src/services`, `src/components`, `tools/visual/*` (capture, aligned diff, side-by-side), `visual-evidence/reference` (Phase 01 captures; recapture command in `tools/visual/capture-reference.mjs`).
