# METRIC_CAPABILITY_MATRIX (Phase 02C)

Basis: the **actual backend source** (`backend/app/coordinator.py` `get_snapshot`, `_serialize_job`, `update_network_origin`, `_record_event`; `backend/app/models.py`; `backend/app/main.py`) read in Phase 02C and reconciled with the 02A contract documents. Reconciliation result: the 02A contract matches the code for every field the frontend uses. Two refinements were found and are recorded in `LIVE_TELEMETRY_MAPPING.md` (the join-URL derivation, and `WorkerInfo.recommended_chunk_size`, which is serialised and is now parsed).

Legend: **Direct** = a field the coordinator sends. **Derived** = a count/sum/ratio computed in the browser from direct fields. **Session** = accumulated in this browser tab only. **Simulated** = deterministic demonstration model, Demo mode only. **Unsupported** = the backend does not expose it; the UI says so or omits it.

| Metric / field | Class | Source and rule | If missing |
|---|---|---|---|
| Connection status | Direct (client) | WebSocket state of `/ws/dashboard` | Shown as Not connected / Backend unreachable |
| Registered workers | Direct | `snapshot.stats.total_workers_seen` (all workers registered since start or last cluster reset) | `—` |
| Connected workers | Derived | Workers in `snapshot.workers` whose status is not `disconnected` (equals `stats.online_workers`) | `—` before first snapshot |
| Ready / Busy / Standby / Loading / Disconnected | Derived | Count of `workers[].status` = ready / inferring / standby / loading_model / disconnected | `—` before first snapshot |
| Worker identity, device label, backend, cores, memory | Direct | `display_name`, `worker_id`, `device_label`, `backend`, `cores`, `memory_gb` | `—` when null |
| Model readiness (per worker) | Direct | `model_loaded_id`, `model_progress`, `model_message`, status | `—` |
| Model readiness (cluster) | Derived | Connected workers in ready/inferring/standby whose `model_loaded_id` equals `cluster.model.model_id`, of connected workers | `—` (unavailable) when no model is configured |
| Active jobs | Derived | Jobs with status running or streaming | `—` before first snapshot; a real 0 once data exists |
| Items completed | Derived | Sum of `jobs[].completed_items` (includes persisted jobs of earlier runs) | as above |
| Queue depth | Derived | Sum of `jobs[].pending_items` over non-completed jobs (excludes in-flight items) | as above |
| Job progress | Derived | `completed_items / total_items`; stream jobs flagged open (`mode=stream`, `stream_closed=false`) | no fraction when total is 0 |
| Job throughput | Direct | `jobs[].throughput_items_per_sec`, shown only once `elapsed_seconds > 0` and items completed | `—` |
| Worker speed | Direct | `avg_items_per_sec` (coordinator EMA). 0.0 means "no completed chunk yet", shown as unavailable | `—` |
| Cluster throughput | Derived | Sum of speeds of connected workers that report one; an estimate, not a wall-clock measurement | `—` until a worker reports a speed |
| Retry indicators | Direct / derived | `requeued_chunks`, `timed_out_attempts`, `failed_attempts`, `retry_chunks` per job, summed | as above |
| Adaptive chunk size | Direct | `workers[].recommended_chunk_size` | `—` |
| Worker items / chunks completed / failed / reconnects | Direct | `items_completed`, `chunks_completed`, `chunks_failed`, `reconnect_count` | `—` |
| Last contact | Direct, **not live** | `last_seen_at` as of the last snapshot. Heartbeats do not broadcast, so this does not tick | `—` |
| Event stream | Direct + Session | `snapshot.events` (newest 40, coordinator memory only) merged into a bounded (200) session history; plus `model_mirror_progress` frames | empty states |
| Session charts | Session | One sample per received snapshot; no back-fill | "Collecting session samples" until 2 samples |
| Join URL / QR | Direct | `cluster.join_url`, `GET /api/cluster/qr`, `lan_ip` from `/api/health` | "No join URL" |
| Demo worker states, job, events, charts, heartbeat age | Simulated | `features/simulation/model.ts` (Phase 01 lab model); 1 tick = 1 simulated second | labelled SIMULATED |
| Per-worker CPU/GPU/memory utilisation, temperature, battery | **Unsupported** | Not in `WorkerInfo` (cores and memory size only) | not shown |
| Network latency, bandwidth, task transfer between nodes | **Unsupported** | No telemetry; topology lines mean registration only | not shown or implied |
| Historical metrics before the page connected | **Unsupported** | Coordinator keeps none (jobs are persisted; metrics/events history is not) | not shown |
| Job cancel / pause, retry control | **Unsupported** | No such endpoints; Phase 02C is read-only anyway | not offered |
| Cost estimate, accuracy | Direct, deferred | Present in `JobSummary`; not part of Command Center scope | not shown |
