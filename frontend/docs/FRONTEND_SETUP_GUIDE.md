# FRONTEND_SETUP_GUIDE (Windows PowerShell)

> **Important.** This package was assembled in an environment with no npm registry access. `npm install`, `npm run dev`, `npm run build` and `npm test` have **not been run by the author**. Expect to resolve small issues the first time (see Troubleshooting) and tell us what you hit.

## 1. Place the folder
Extract so you have `AUZOLAN\frontend\` next to `backend\`, `worker\`, `src\`. Nothing outside `frontend\` is modified or needed.

## 2. Install and run (PowerShell; `npm.cmd` avoids the script-execution policy block on `npm.ps1`)
```powershell
cd AUZOLAN\frontend
npm.cmd install
npm.cmd run typecheck
npm.cmd test
npm.cmd run dev        # http://127.0.0.1:5173
npm.cmd run build      # outputs frontend\dist (not committed)
npm.cmd run preview
```
Requires Node 20+ (22 recommended). Dependencies: `react`, `react-dom`; dev: `vite`, `@vitejs/plugin-react`, `typescript`, `vitest`, `jsdom`, `@types/*`. (React Router, Zustand, Tailwind, GSAP, Motion and Lucide were **not** used; see KNOWN_ISSUES.)

## 3. Start the existing coordinator (unchanged)
In another terminal start it the way you already do (the 02A roadmap documents `cd backend; .\.venv\Scripts\python.exe run.py --port 8000`). Use plain HTTP for development. It prints a 6-digit Organizer PIN unless started with `--pin none`.
```powershell
$env:VITE_BACKEND_URL = "http://127.0.0.1:8000"   # default if unset
npm.cmd run dev
```
`frontend\.env.example` lists `VITE_BACKEND_URL`; copy to `.env.local` if you prefer. It contains no secrets – never put the Organizer PIN in any env file.

## 4. Connectivity
The dev server proxies `/api`, `/models`, `/worker` and `/ws` (WebSocket upgrades enabled) to `VITE_BACKEND_URL` and listens on 127.0.0.1 only. The app shows **Backend unreachable** (never fake data) when the coordinator is down. Alternatively set a direct origin in **Settings → Coordinator origin** (relies on the backend's existing CORS policy; leave empty for the proxy).

**Join URL / QR caveat (R-1):** the coordinator builds the worker join URL from the request `Host`. Through the dev proxy that can be `127.0.0.1:5173`, which phones cannot reach. For real worker joins, open the **coordinator's own LAN address** (its organizer page / `/worker/`) or use direct-origin mode; the Command Center warns when the URL is a loopback address.

## 5. HTTPS (limits)
Do not disable certificate verification and do not add `secure:false`. If the coordinator runs with `--auto-https` (self-signed), either use HTTP in development, or trust its certificate for Node: 
```powershell
$env:NODE_EXTRA_CA_CERTS = "C:\path\to\coordinator-cert.pem"
$env:VITE_BACKEND_URL = "https://<lan-ip>:<port>"
npm.cmd run dev
```
(The browser→Vite leg stays HTTP on localhost.) This path is **untested**.

## 6. Authentication
Settings → Organizer PIN → Verify. The PIN is held in memory (lost on reload); "Remember for this tab" stores it in session storage only. It is sent only as the `X-Auzolan-Pin` header on the read-only verify call in this phase. Invalid PIN shows an error; **Forget PIN** clears it.

## 7. Demonstration mode
Header **Demo** button (or Settings). Shows a persistent hatched DEMO bar; deterministic Phase 01 model, play/pause/scrub/reset on the Command Center; no network traffic. **Live** returns to the coordinator; live never silently becomes demo.

## 8. Assets
Inter fonts are served from `public/fonts/inter` (SIL OFL licence included). No CDN or third-party requests.

## 9. Troubleshooting
| Symptom | Likely cause / fix |
|---|---|
| `npm.ps1 cannot be loaded` | Use `npm.cmd` as above |
| Blank page, console TS/JSX error | Run `npm.cmd run typecheck`; real React types may flag props the offline check could not – report them |
| Proxy 502 / "Backend unreachable" | Coordinator not running or wrong `VITE_BACKEND_URL`; restart `npm.cmd run dev` after changing env |
| WebSocket keeps reconnecting | Normal while the coordinator is down; backoff is bounded (1 s → 15 s) |
| QR/join URL shows 127.0.0.1 or :5173 | See R-1 above |
| Self-signed cert errors | See §5; never disable verification |
| Hero headline font differs from screenshots | Hero B uses system serif fallback, as in the Phase 01 lab |
| Vitest cannot find `window`/jsdom | `npm.cmd install` did not finish; re-run |
