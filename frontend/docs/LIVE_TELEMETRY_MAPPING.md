# LIVE_TELEMETRY_MAPPING (Phase 02C)

How coordinator data reaches each Command Center region. Only `GET /api/health`, `GET /api/cluster` (type validation only), `GET /api/cluster/qr` and `WS /ws/dashboard` are used. No mutating call is wrapped in the API layer (a test pins `readApi` to four keys). The browser never connects to `/ws/worker`.

## Pipeline

`DashboardSocket` -> `parseDashboardFrame` (tolerant validators; unknown worker/job statuses dropped, malformed frames counted and ignored) -> `LiveSwarmGateway.viewFromSnapshot(snapshot, view, now, frameType, payload)` -> `SwarmView` -> `deriveMetrics(view)` and components.

Each frame carries a full snapshot, so coordinator state is **replaced** on every frame; only the session history (events, series) is merged.

| Snapshot / frame field | View field | UI |
|---|---|---|
| `stats.total_workers_seen` | `registeredWorkers` | Overview "Registered workers" |
| `workers[]` | `workers[]` (+ `detail`) | Topology, inspector, table, counts |
| `workers[].avg_items_per_sec` (0 = none yet) | `detail.itemsPerSec` (null) | Speed columns, throughput |
| `workers[].last_seen_at` | `detail.lastSeenAt` | "Last contact" (with caveat) |
| `jobs[]` | `jobs[]` | Workload overview, queue/active/completed/retry metrics |
| `events[]` | `events[]` (merged, dedup key `ts|kind|message`, cap 200) | Event stream |
| frame `model_mirror_progress` payload | event entry | Event stream (only payload-bearing frame type) |
| `cluster.heartbeat_*`, chunk durations | `config` | Inspector caveat text |
| `cluster.join_url`, `/api/health.lan_ip`, `/api/cluster/qr` | `joinUrl`, `lanIp`, image | Device onboarding |
| each applied snapshot | `series[]` (cap 240) | Performance charts |

## Join URL and the Host header (refined from 02A)

`update_network_origin` (coordinator.py) rebuilds `cluster.join_url` from the `Host` header of the latest `/api/cluster` or `/api/cluster/qr` request: a loopback host (`localhost`, `127.0.0.1`) is replaced by the coordinator's detected LAN IP and **its own port**; any other host is used verbatim.

Consequences for the Vite dev proxy (`changeOrigin:false`):
- Dashboard opened at `http://127.0.0.1:5173`: join URL becomes `http://<lan_ip>:8000/worker` (usable). This path was derived by reading the code; it was **not exercised** against a real coordinator in 02C.
- Dashboard opened at `http://<lan_ip>:5173` or another non-loopback name: join URL carries the dev-server host and port (`:5173`). The Vite config binds 127.0.0.1, so other devices cannot reach it.
- Dashboard bypassing the proxy (direct-origin mode): Host is the coordinator's own address.

The frontend therefore **never constructs or rewrites** an address. `assessJoinUrl` only judges what the coordinator returned: loopback (unusable), same port as the dashboard while proxied (attention), host differing from the coordinator-reported `lan_ip` (info). The QR image is the coordinator's PNG as returned; if it fails to load, the join URL text is still shown. No backend change was made or is required to display this honestly.

## Not telemetry
Topology lines mean "registered with the coordinator". Nothing is animated, so no task transfer is implied. Silence on the socket is not treated as staleness (the coordinator never pings and an idle cluster is quiet); staleness is only "have data, socket not live".
