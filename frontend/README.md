# Auzolan Frontend & Swarm Interface

React + TypeScript frontend for the Auzolan distributed AI compute swarm, developed from the Phase 01 Visual Lab and integrated with the existing FastAPI coordinator.

## Development Approach

- Developed independently on the `feat/frontend-phase-02` branch.
- Implemented within a dedicated `frontend/` directory without modifying the existing backend or browser worker.
- Preserves the Phase 01 visual direction, design system and interface architecture.
- Integrates with existing REST APIs and WebSocket contracts without requiring backend changes.
- Maintains isolated live and deterministic simulation environments.

## Install Frontend Dependencies

```powershell
cd frontend
npm install
```

## Run Frontend

```powershell
npm run dev
```

Open the local Vite development URL printed in the terminal.

## Run Coordinator

In a separate terminal, from the repository root:

```powershell
cd backend
.\.venv\Scripts\python.exe run.py --port 8000
```

The frontend communicates with the existing coordinator through the configured development proxy.

## Workflow

1. Start the coordinator and frontend development server.
2. Open the frontend and navigate to Settings.
3. Configure the coordinator connection and verify the organizer PIN.
4. Open the Command Center to monitor cluster connectivity and worker status.
5. Connect browser workers through the existing worker interface or QR code.
6. Switch to Demo mode to explore the deterministic swarm simulation without a running coordinator.

## Run Tests

```powershell
npm run typecheck
npm test
```

## Build Frontend

```powershell
npm run build
```

## Phase 02B — Validation

- TypeScript validation passed.
- 56 automated tests passed across 7 test suites.
- Production build completed successfully.
- Live coordinator connectivity verified.
- Worker registration and disconnection displays verified.
- No tracked backend or browser worker modifications.

## Development Status

Phase 02B — Application Foundation completed.

The Command Center currently provides foundational live monitoring. Remaining product modules, complete dashboard implementation and final visual fidelity validation are scheduled for subsequent development phases.

All frontend development remains isolated from the `main` branch until integration review.

## Phase 02C: Command Center

`/command` now shows live cluster intelligence from the coordinator's dashboard WebSocket: overview metrics, an interactive swarm topology, a worker inspector and table (shared selection), a read-only workload overview, a session event stream, session-derived charts and device onboarding (coordinator QR and join URL). Missing data is shown as an em dash, never as zero. Demo mode is a deterministic, clearly labelled simulation with its own state and no network access.

Phase 02C results come from substitute tooling in this build environment (no network): the official `npm install`, typecheck, Vitest, build and dev runs and a real coordinator were not executed. Please run them locally and see `docs/PHASE_02C_TEST_REPORT.md`, `docs/PHASE_02C_IMPLEMENTATION_REPORT.md`, `docs/COMMAND_CENTER_ARCHITECTURE.md`, `docs/METRIC_CAPABILITY_MATRIX.md`, `docs/LIVE_TELEMETRY_MAPPING.md` and `docs/KNOWN_ISSUES.md`.

Worker onboarding: the join URL and QR are whatever the coordinator returns, built from the request Host header. Open the dashboard through an address your phone can reach, or use direct-origin mode in Settings; `localhost` never works from a phone.
