# PHASE_02D_HANDOFF

Phase 02C is complete and awaiting review. Phase 02D has **not** been started.

## Ready to build on
- `SwarmView` now carries `jobs`, `events`, `series`, `config`, `lanIp`, `registeredWorkers`, `hasData`; selection is shared (`features/command/selection.ts`); `deriveMetrics`, table filters, event merging and join-URL assessment are pure and tested.
- Still read-only: `api/endpoints.ts` wraps only health, auth verify, cluster, QR. Mutations (model config, job create, benchmark, cluster reset) remain unwrapped. Never call `POST /api/cluster` casually; it wipes cluster state.
- Placeholder routes: `/swarm /models /workloads /inspect /benchmarks` still show development-state pages.

## Verify first (before 02D)
1. Run the official toolchain (`PHASE_02C_TEST_REPORT.md`, "Please run locally") and fix anything real `@types/react`, Vitest/jsdom or Vite surface.
2. Open the Command Center against the real coordinator with a worker joined; compare overview counts with `GET /api/cluster`; check the join URL/QR for the three ways of opening the dashboard (`LIVE_TELEMETRY_MAPPING.md`).
3. Review the visual deviations V-1..V-9 and the Command Center layout.

## Decisions needed from you
1. Approve the new overview set and provenance tags, or trim cells.
2. Approve the session-only event/chart approach, or ask for coordinator-side history (needs a backend change, currently out of scope).
3. Join URL: accept the documented guidance, or approve a backend/proxy change later (for example forwarding the original Host).
4. Which module comes next (suggested: Workload Manager, then Model Studio, both need mutation wrappers with PIN handling).
5. Whether to bump `package.json` version when you next run npm.

## Constraints that continue
Protected files; no new dependencies without justification; PIN memory-only by default; never disable TLS verification; no commits made by Claude unless asked.
