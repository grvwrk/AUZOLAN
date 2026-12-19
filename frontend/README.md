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