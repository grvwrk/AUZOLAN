from __future__ import annotations

import asyncio
import logging
import socket
from collections import deque
from typing import Any

from fastapi import WebSocket

from .models import (
    Attempt,
    AttemptStatus,
    BackendKind,
    BenchmarkEntry,
    BenchmarkReport,
    Chunk,
    ChunkStatus,
    ClusterInfo,
    CostAssumptions,
    CreateClusterRequest,
    CreateJobRequest,
    ItemPrediction,
    Job,
    JobMode,
    JobStatus,
    ModelSpec,
    WorkItem,
    WorkItemInput,
    WorkerInfo,
    WorkerStatus,
    new_id,
    utc_now,
)

logger = logging.getLogger("auzolan.coordinator")


def detect_lan_ip() -> str:
    """Detect the primary LAN IPv4 address without sending network traffic."""
    sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        sock.connect(("10.255.255.255", 1))
        ip = sock.getsockname()[0]
        if ip and not ip.startswith("127."):
            return ip
    except OSError:
        pass
    finally:
        sock.close()
    return "127.0.0.1"


def _clamp(val: int, low: int, high: int) -> int:
    return max(low, min(high, val))


def _normalize_label(value: str | None) -> str:
    return (value or "").strip().lower()


class Coordinator:
    """Central Auzolan coordinator managing cluster, workers, dynamic chunks, heartbeats, and benchmarks."""

    def __init__(self, scheme: str = "http", port: int = 8000) -> None:
        self.scheme = scheme
        self.port = port
        self.lan_ip = detect_lan_ip()
        self.cluster = self._make_cluster(CreateClusterRequest())

        self.workers: dict[str, WorkerInfo] = {}
        self.worker_sockets: dict[str, WebSocket] = {}
        self.dashboard_sockets: set[WebSocket] = set()

        self.jobs: dict[str, Job] = {}
        self.job_order: list[str] = []
        self.job_items: dict[str, dict[str, WorkItem]] = {}
        self.job_pending_queues: dict[str, deque[str]] = {}
        self.job_retry_queues: dict[str, deque[str]] = {}
        self.chunks: dict[str, Chunk] = {}
        self.attempts: dict[str, Attempt] = {}
        self.job_results: dict[str, dict[str, ItemPrediction]] = {}
        self.job_completion_events: dict[str, asyncio.Event] = {}

        self.benchmarks: dict[str, BenchmarkReport] = {}
        self.events_log: deque[dict[str, Any]] = deque(maxlen=200)
        self._lock = asyncio.Lock()

    def _make_cluster(self, req: CreateClusterRequest) -> ClusterInfo:
        self.lan_ip = detect_lan_ip()
        return ClusterInfo(
            cluster_id=new_id("cls"),
            name=req.name,
            join_url=f"{self.scheme}://{self.lan_ip}:{self.port}/worker",
            heartbeat_interval_ms=req.heartbeat_interval_ms,
            heartbeat_timeout_s=req.heartbeat_timeout_s,
            target_chunk_duration_s=req.target_chunk_duration_s,
        )

    def update_network_origin(self, scheme: str, host_header: str | None = None) -> None:
        self.scheme = scheme
        if host_header:
            host_only = host_header.split(":")[0]
            if host_only in ("127.0.0.1", "localhost"):
                self.cluster.join_url = f"{scheme}://{self.lan_ip}:{self.port}/worker"
            else:
                self.cluster.join_url = f"{scheme}://{host_header}/worker"

    def _record_event(self, kind: str, message: str, meta: dict[str, Any] | None = None) -> dict[str, Any]:
        entry = {
            "ts": utc_now().isoformat(),
            "kind": kind,
            "message": message,
            "meta": meta or {},
        }
        self.events_log.appendleft(entry)
        return entry

    async def broadcast_dashboard(self, event_type: str, payload: dict[str, Any] | None = None) -> None:
        if not self.dashboard_sockets:
            return
        msg = {"type": event_type, "payload": payload or {}, "snapshot": self.get_snapshot()}
        dead: list[WebSocket] = []
        for ws in list(self.dashboard_sockets):
            try:
                await ws.send_json(msg)
            except Exception:
                dead.append(ws)
        for ws in dead:
            self.dashboard_sockets.discard(ws)

    async def _send_worker(self, worker_id: str, msg: dict[str, Any]) -> bool:
        ws = self.worker_sockets.get(worker_id)
        if not ws:
            return False
        try:
            await ws.send_json(msg)
            return True
        except Exception:
            self.worker_sockets.pop(worker_id, None)
            return False

    def _serialize_job(self, job: Job) -> dict[str, Any]:
        pending_items = len(self.job_pending_queues.get(job.job_id, ()))
        retry_chunks = len(self.job_retry_queues.get(job.job_id, ()))
        in_flight_chunks = sum(
            1
            for c in self.chunks.values()
            if c.job_id == job.job_id and c.status == ChunkStatus.IN_FLIGHT
        )
        data = job.model_dump(mode="json")
        data.update(
            {
                "accuracy": job.accuracy,
                "elapsed_seconds": round(job.elapsed_seconds, 2),
                "throughput_items_per_sec": job.throughput_items_per_sec,
                "estimated_cloud_cost_usd": job.estimated_cloud_cost_usd,
                "pending_items": pending_items,
                "retry_chunks": retry_chunks,
                "in_flight_chunks": in_flight_chunks,
            }
        )
        return data

    def get_snapshot(self) -> dict[str, Any]:
        workers = [w.model_dump(mode="json") for w in self.workers.values()]
        jobs = [self._serialize_job(self.jobs[jid]) for jid in reversed(self.job_order)]
        benchmarks = [b.model_dump(mode="json") for b in reversed(list(self.benchmarks.values()))]
        ready_workers = sum(1 for w in self.workers.values() if w.status == WorkerStatus.READY)
        inferring_workers = sum(1 for w in self.workers.values() if w.status == WorkerStatus.INFERRING)
        online_workers = sum(1 for w in self.workers.values() if w.status != WorkerStatus.DISCONNECTED)
        return {
            "cluster": self.cluster.model_dump(mode="json"),
            "stats": {
                "online_workers": online_workers,
                "ready_workers": ready_workers,
                "inferring_workers": inferring_workers,
                "total_workers_seen": len(self.workers),
            },
            "workers": workers,
            "jobs": jobs,
            "benchmarks": benchmarks,
            "events": list(self.events_log)[:40],
        }

    # --- Cluster & Model ---

    async def create_cluster(self, req: CreateClusterRequest) -> ClusterInfo:
        async with self._lock:
            old_sockets = list(self.worker_sockets.values())
            self.cluster = self._make_cluster(req)
            self.workers.clear()
            self.worker_sockets.clear()
            self.jobs.clear()
            self.job_order.clear()
            self.job_items.clear()
            self.job_pending_queues.clear()
            self.job_retry_queues.clear()
            self.chunks.clear()
            self.attempts.clear()
            self.job_results.clear()
            self.job_completion_events.clear()
            self.events_log.clear()
            self._record_event("cluster_created", f"Created cluster '{self.cluster.name}' ({self.cluster.cluster_id})")

        for ws in old_sockets:
            try:
                await ws.close(code=1000, reason="Cluster reset")
            except Exception:
                pass
        await self.broadcast_dashboard("cluster_created")
        return self.cluster

    async def set_model(self, spec: ModelSpec) -> ClusterInfo:
        async with self._lock:
            self.cluster.model = spec
            self._record_event(
                "model_configured",
                f"Configured model '{spec.model_id}' ({spec.source}/{spec.task.value})",
            )
            to_notify: list[str] = []
            for wid, worker in self.workers.items():
                if worker.status == WorkerStatus.DISCONNECTED:
                    continue
                if worker.model_loaded_id != spec.model_id:
                    worker.status = WorkerStatus.LOADING_MODEL
                    worker.model_progress = 0.0
                    worker.model_message = f"Loading {spec.model_id}"
                    to_notify.append(wid)

        for wid in to_notify:
            await self._send_worker(wid, {"type": "load_model", "model": spec.model_dump(mode="json")})
        await self.broadcast_dashboard("model_configured")
        return self.cluster

    # --- Worker Lifecycle ---

    async def register_worker(self, ws: WebSocket, payload: dict[str, Any]) -> WorkerInfo:
        worker_id = str(payload.get("workerId") or "").strip() or new_id("wrk")
        session_id = payload.get("sessionId")
        caps = payload.get("capabilities") or {}
        raw_backend = str(caps.get("backend") or "unknown").lower()
        backend = (
            BackendKind.WEBGPU
            if raw_backend == "webgpu"
            else BackendKind.WASM
            if raw_backend == "wasm"
            else BackendKind.UNKNOWN
        )
        model_loaded_id = payload.get("modelLoadedId")
        active_attempt_id = payload.get("activeAttemptId")

        async with self._lock:
            self.worker_sockets[worker_id] = ws
            now = utc_now()
            existing = self.workers.get(worker_id)
            if existing:
                existing.reconnect_count += 1
                existing.session_id = session_id
                existing.backend = backend
                existing.cores = caps.get("cores")
                existing.memory_gb = caps.get("memoryGB")
                existing.device_label = str(caps.get("deviceLabel") or existing.device_label)
                existing.last_seen_at = now
                worker = existing
                self._record_event(
                    "worker_reconnected",
                    f"Worker {worker.display_name} ({worker_id[:8]}) reconnected (#{worker.reconnect_count})",
                )
            else:
                display_name = str(payload.get("displayName") or f"Node-{len(self.workers) + 1:02d}")
                initial_chunk = 8 if backend == BackendKind.WEBGPU else 3
                worker = WorkerInfo(
                    worker_id=worker_id,
                    session_id=session_id,
                    display_name=display_name,
                    device_label=str(caps.get("deviceLabel") or "Browser"),
                    backend=backend,
                    cores=caps.get("cores"),
                    memory_gb=caps.get("memoryGB"),
                    recommended_chunk_size=initial_chunk,
                    connected_at=now,
                    last_seen_at=now,
                )
                self.workers[worker_id] = worker
                self._record_event(
                    "worker_joined",
                    f"Worker {worker.display_name} joined ({backend.value})",
                    {"worker_id": worker_id},
                )

            # Check whether an in-flight attempt from before disconnect is still active
            resumed_attempt: Attempt | None = None
            if active_attempt_id and active_attempt_id in self.attempts:
                att = self.attempts[active_attempt_id]
                if att.worker_id == worker_id and att.status == AttemptStatus.IN_FLIGHT:
                    att.last_heartbeat_at = now
                    resumed_attempt = att
                    worker.active_attempt_id = att.attempt_id
                    worker.active_chunk_id = att.chunk_id
                    worker.status = WorkerStatus.INFERRING

            if not resumed_attempt:
                worker.active_attempt_id = None
                worker.active_chunk_id = None
                if self.cluster.model and model_loaded_id == self.cluster.model.model_id:
                    worker.model_loaded_id = model_loaded_id
                    worker.model_progress = 100.0
                    worker.model_message = "Ready"
                    worker.status = WorkerStatus.READY
                elif self.cluster.model:
                    worker.status = WorkerStatus.LOADING_MODEL
                    worker.model_progress = 0.0
                    worker.model_message = f"Queued load for {self.cluster.model.model_id}"
                else:
                    worker.status = WorkerStatus.CONNECTED
                    worker.model_message = "Waiting for cluster model"

            cluster_model_payload = self.cluster.model.model_dump(mode="json") if self.cluster.model else None

        await self._send_worker(
            worker_id,
            {
                "type": "registered",
                "workerId": worker_id,
                "displayName": worker.display_name,
                "clusterId": self.cluster.cluster_id,
                "heartbeatIntervalMs": self.cluster.heartbeat_interval_ms,
                "model": cluster_model_payload,
                "resumeAttemptId": resumed_attempt.attempt_id if resumed_attempt else None,
            },
        )
        if cluster_model_payload and worker.status == WorkerStatus.LOADING_MODEL:
            await self._send_worker(worker_id, {"type": "load_model", "model": cluster_model_payload})

        await self.broadcast_dashboard("worker_registered")
        if worker.status == WorkerStatus.READY:
            await self.assign_next_chunk(worker_id)
        return worker

    async def handle_model_progress(self, worker_id: str, payload: dict[str, Any]) -> None:
        model_id = payload.get("modelId")
        status_str = str(payload.get("status") or "loading")
        pct = float(payload.get("pct") or 0.0)
        message = str(payload.get("message") or status_str)
        became_ready = False

        async with self._lock:
            worker = self.workers.get(worker_id)
            if not worker:
                return
            worker.last_seen_at = utc_now()
            worker.model_progress = round(max(0.0, min(100.0, pct)), 1)
            worker.model_message = message

            if status_str == "ready":
                worker.model_loaded_id = model_id
                worker.model_progress = 100.0
                worker.status = WorkerStatus.READY
                became_ready = True
                self._record_event("worker_ready", f"{worker.display_name} model ready ({model_id})")
            elif status_str == "error":
                worker.status = WorkerStatus.ERROR
                self._record_event("worker_model_error", f"{worker.display_name} model error: {message}")
            else:
                worker.status = WorkerStatus.LOADING_MODEL

        await self.broadcast_dashboard("worker_model_progress")
        if became_ready:
            await self.assign_next_chunk(worker_id)

    async def handle_disconnect(self, worker_id: str) -> None:
        requeued = False
        async with self._lock:
            self.worker_sockets.pop(worker_id, None)
            worker = self.workers.get(worker_id)
            if not worker:
                return
            worker.status = WorkerStatus.DISCONNECTED
            worker.last_seen_at = utc_now()
            if worker.active_attempt_id:
                requeued = self._fail_attempt_locked(
                    worker.active_attempt_id,
                    AttemptStatus.FAILED,
                    "Worker disconnected",
                )
            self._record_event("worker_disconnected", f"{worker.display_name} disconnected")

        await self.broadcast_dashboard("worker_disconnected")
        if requeued:
            await self.wake_idle_workers()

    async def handle_heartbeat(self, worker_id: str, payload: dict[str, Any]) -> None:
        attempt_id = payload.get("attemptId")
        completed_in_chunk = int(payload.get("completedInChunk") or 0)
        async with self._lock:
            now = utc_now()
            worker = self.workers.get(worker_id)
            if worker:
                worker.last_seen_at = now
            if attempt_id and attempt_id in self.attempts:
                att = self.attempts[attempt_id]
                if att.worker_id == worker_id and att.status == AttemptStatus.IN_FLIGHT:
                    att.last_heartbeat_at = now
                    att.completed_in_chunk = completed_in_chunk

    # --- Jobs (Batch & Streaming) ---

    def _to_work_items(self, raw_items: list[WorkItemInput], prefix_idx: int = 0) -> list[WorkItem]:
        out: list[WorkItem] = []
        for idx, item in enumerate(raw_items):
            item_id = (item.id or "").strip() or new_id(f"itm{prefix_idx + idx}")
            out.append(WorkItem(id=item_id, text=item.text, label=item.label, metadata=item.metadata))
        return out

    async def create_job(self, req: CreateJobRequest) -> dict[str, Any]:
        job_id = new_id("job")
        work_items = self._to_work_items(req.items)

        async with self._lock:
            status = JobStatus.STREAMING if req.mode == JobMode.STREAM else JobStatus.PENDING
            if req.mode == JobMode.BATCH and work_items:
                status = JobStatus.RUNNING

            job = Job(
                job_id=job_id,
                name=req.name,
                mode=req.mode,
                status=status,
                stream_closed=(req.mode == JobMode.BATCH),
                started_at=utc_now() if work_items else None,
                total_items=len(work_items),
                min_chunk_size=req.min_chunk_size,
                max_chunk_size=req.max_chunk_size,
                cost_assumptions=CostAssumptions(cloud_cost_per_1k_items_usd=req.cloud_cost_per_1k_items_usd),
            )
            self.jobs[job_id] = job
            self.job_order.append(job_id)
            self.job_items[job_id] = {it.id: it for it in work_items}
            self.job_pending_queues[job_id] = deque(it.id for it in work_items)
            self.job_retry_queues[job_id] = deque()
            self.job_results[job_id] = {}
            self.job_completion_events[job_id] = asyncio.Event()
            if req.mode == JobMode.BATCH and not work_items:
                job.status = JobStatus.COMPLETED
                job.completed_at = utc_now()
                self.job_completion_events[job_id].set()

            self._record_event(
                "job_created",
                f"Job '{job.name}' created ({job.mode.value}, {len(work_items)} items)",
                {"job_id": job_id},
            )
            serialized = self._serialize_job(job)

        await self.broadcast_dashboard("job_created")
        if work_items:
            await self.wake_idle_workers()
        return serialized

    async def append_job_items(self, job_id: str, items_in: list[WorkItemInput]) -> dict[str, Any]:
        async with self._lock:
            job = self.jobs.get(job_id)
            if not job:
                raise KeyError(f"Job '{job_id}' not found")
            if job.stream_closed:
                raise ValueError(f"Job '{job_id}' stream is already closed")

            new_items = self._to_work_items(items_in, prefix_idx=job.total_items)
            item_map = self.job_items[job_id]
            pending_q = self.job_pending_queues[job_id]
            added = 0
            for it in new_items:
                if it.id in item_map:
                    it.id = new_id("itm")
                item_map[it.id] = it
                pending_q.append(it.id)
                added += 1

            job.total_items += added
            if not job.started_at and added > 0:
                job.started_at = utc_now()
            if job.status in (JobStatus.PENDING, JobStatus.COMPLETED):
                job.status = JobStatus.STREAMING if job.mode == JobMode.STREAM else JobStatus.RUNNING
                job.completed_at = None
                self.job_completion_events[job_id].clear()

            self._record_event(
                "stream_items_appended",
                f"Streamed +{added} items into '{job.name}' (total {job.total_items})",
                {"job_id": job_id},
            )
            serialized = self._serialize_job(job)

        await self.broadcast_dashboard("job_updated")
        if added > 0:
            await self.wake_idle_workers()
        return serialized

    async def close_job_stream(self, job_id: str) -> dict[str, Any]:
        async with self._lock:
            job = self.jobs.get(job_id)
            if not job:
                raise KeyError(f"Job '{job_id}' not found")
            job.stream_closed = True
            self._check_job_completed_locked(job_id)
            self._record_event("stream_closed", f"Closed input stream for '{job.name}'")
            serialized = self._serialize_job(job)

        await self.broadcast_dashboard("job_updated")
        return serialized

    # --- Dynamic Chunk Pooling & Results ---

    def _active_worker_count_locked(self) -> int:
        return sum(1 for w in self.workers.values() if w.active_attempt_id is not None)

    def _pick_assignable_job_locked(self) -> Job | None:
        for jid in self.job_order:
            job = self.jobs[jid]
            if job.status not in (JobStatus.RUNNING, JobStatus.STREAMING):
                continue
            if self.job_retry_queues[jid] or self.job_pending_queues[jid]:
                return job
        return None

    async def wake_idle_workers(self) -> None:
        async with self._lock:
            ready_ids = [
                wid
                for wid, w in self.workers.items()
                if w.status == WorkerStatus.READY and w.active_attempt_id is None
            ]
        for wid in ready_ids:
            await self.assign_next_chunk(wid)

    async def assign_next_chunk(self, worker_id: str) -> bool:
        assignment_msg: dict[str, Any] | None = None
        no_work_msg: dict[str, Any] | None = None

        async with self._lock:
            worker = self.workers.get(worker_id)
            if not worker or worker.status != WorkerStatus.READY or worker.active_attempt_id is not None:
                return False
            if not self.cluster.model or worker.model_loaded_id != self.cluster.model.model_id:
                return False

            # Respect single-worker benchmark throttle if active
            if (
                self.cluster.max_active_workers is not None
                and self._active_worker_count_locked() >= self.cluster.max_active_workers
            ):
                no_work_msg = {"type": "no_work", "retryAfterMs": 1000, "reason": "worker_limit"}
            else:
                job = self._pick_assignable_job_locked()
                if not job:
                    no_work_msg = {"type": "no_work", "retryAfterMs": 1500}
                else:
                    retry_q = self.job_retry_queues[job.job_id]
                    pending_q = self.job_pending_queues[job.job_id]

                    chunk: Chunk | None = None
                    if retry_q:
                        cid = retry_q.popleft()
                        chunk = self.chunks[cid]
                    elif pending_q:
                        take = _clamp(worker.recommended_chunk_size, job.min_chunk_size, job.max_chunk_size)
                        item_ids: list[str] = []
                        while pending_q and len(item_ids) < take:
                            item_ids.append(pending_q.popleft())
                        chunk = Chunk(chunk_id=new_id("chk"), job_id=job.job_id, item_ids=item_ids)
                        self.chunks[chunk.chunk_id] = chunk

                    if chunk:
                        attempt = Attempt(
                            attempt_id=new_id("att"),
                            chunk_id=chunk.chunk_id,
                            job_id=job.job_id,
                            worker_id=worker_id,
                        )
                        self.attempts[attempt.attempt_id] = attempt
                        chunk.status = ChunkStatus.IN_FLIGHT
                        chunk.active_attempt_id = attempt.attempt_id
                        worker.status = WorkerStatus.INFERRING
                        worker.active_chunk_id = chunk.chunk_id
                        worker.active_attempt_id = attempt.attempt_id
                        worker.last_seen_at = utc_now()

                        items_payload = [
                            {"id": iid, "text": self.job_items[job.job_id][iid].text}
                            for iid in chunk.item_ids
                        ]
                        assignment_msg = {
                            "type": "assign_chunk",
                            "jobId": job.job_id,
                            "chunkId": chunk.chunk_id,
                            "attemptId": attempt.attempt_id,
                            "retryCount": chunk.retry_count,
                            "items": items_payload,
                        }

        if assignment_msg:
            sent = await self._send_worker(worker_id, assignment_msg)
            if not sent:
                # Immediately requeue if socket died right before send
                async with self._lock:
                    self._fail_attempt_locked(
                        assignment_msg["attemptId"],
                        AttemptStatus.FAILED,
                        "Failed sending assignment over WebSocket",
                    )
                return False
            await self.broadcast_dashboard("chunk_assigned")
            return True

        if no_work_msg:
            await self._send_worker(worker_id, no_work_msg)
        return False

    async def handle_chunk_result(self, worker_id: str, payload: dict[str, Any]) -> None:
        job_id = str(payload.get("jobId") or "")
        chunk_id = str(payload.get("chunkId") or "")
        attempt_id = str(payload.get("attemptId") or "")
        predictions = payload.get("predictions") or []
        duration_ms = float(payload.get("durationMs") or 0.0)

        accepted = False
        reason: str | None = None

        async with self._lock:
            now = utc_now()
            worker = self.workers.get(worker_id)
            job = self.jobs.get(job_id)
            chunk = self.chunks.get(chunk_id)
            attempt = self.attempts.get(attempt_id)

            if not job or not chunk or not attempt:
                reason = "unknown_ids"
            elif attempt.worker_id != worker_id:
                reason = "worker_mismatch"
            elif attempt.status != AttemptStatus.IN_FLIGHT or chunk.active_attempt_id != attempt_id:
                reason = "stale_attempt"
            else:
                accepted = True
                attempt.status = AttemptStatus.COMPLETED
                attempt.finished_at = now
                chunk.status = ChunkStatus.COMPLETED
                chunk.completed_at = now

                results_map = self.job_results[job_id]
                items_map = self.job_items[job_id]

                pred_by_id = {str(p.get("itemId")): p for p in predictions if p.get("itemId")}
                newly_completed = 0
                for iid in chunk.item_ids:
                    if iid in results_map:
                        continue
                    raw_p = pred_by_id.get(iid, {})
                    predicted_label = str(raw_p.get("label") or "").strip()
                    src_item = items_map[iid]
                    is_correct: bool | None = None
                    if src_item.label is not None:
                        job.labelled_items += 1
                        is_correct = _normalize_label(predicted_label) == _normalize_label(src_item.label)
                        if is_correct:
                            job.correct_items += 1

                    results_map[iid] = ItemPrediction(
                        item_id=iid,
                        predicted_label=predicted_label,
                        raw_output=raw_p.get("raw"),
                        confidence=raw_p.get("confidence"),
                        latency_ms=raw_p.get("latencyMs"),
                        ground_truth=src_item.label,
                        is_correct=is_correct,
                        worker_id=worker_id,
                        chunk_id=chunk_id,
                        attempt_id=attempt_id,
                    )
                    newly_completed += 1

                job.completed_items += newly_completed
                self._check_job_completed_locked(job_id)

                if worker:
                    worker.active_attempt_id = None
                    worker.active_chunk_id = None
                    worker.status = WorkerStatus.READY
                    worker.last_seen_at = now
                    worker.items_completed += newly_completed
                    worker.chunks_completed += 1
                    if duration_ms > 0 and len(chunk.item_ids) > 0:
                        instant_ips = len(chunk.item_ids) / (duration_ms / 1000.0)
                        worker.avg_items_per_sec = (
                            round(0.45 * instant_ips + 0.55 * worker.avg_items_per_sec, 3)
                            if worker.avg_items_per_sec > 0
                            else round(instant_ips, 3)
                        )
                        target = round(worker.avg_items_per_sec * self.cluster.target_chunk_duration_s)
                        worker.recommended_chunk_size = _clamp(target, job.min_chunk_size, job.max_chunk_size)

        await self._send_worker(
            worker_id,
            {
                "type": "ack_result",
                "jobId": job_id,
                "chunkId": chunk_id,
                "attemptId": attempt_id,
                "accepted": accepted,
                "reason": reason,
            },
        )
        await self.broadcast_dashboard("chunk_completed" if accepted else "stale_attempt_rejected")
        if accepted:
            await self.assign_next_chunk(worker_id)

    async def handle_chunk_error(self, worker_id: str, payload: dict[str, Any]) -> None:
        attempt_id = str(payload.get("attemptId") or "")
        err_msg = str(payload.get("error") or "Worker execution error")
        requeued = False
        async with self._lock:
            requeued = self._fail_attempt_locked(attempt_id, AttemptStatus.FAILED, err_msg)
            worker = self.workers.get(worker_id)
            if worker and worker.status == WorkerStatus.INFERRING:
                worker.status = WorkerStatus.READY
        await self.broadcast_dashboard("chunk_failed")
        if requeued:
            await self.wake_idle_workers()

    def _fail_attempt_locked(self, attempt_id: str, new_status: AttemptStatus, reason: str) -> bool:
        att = self.attempts.get(attempt_id)
        if not att or att.status != AttemptStatus.IN_FLIGHT:
            return False
        now = utc_now()
        att.status = new_status
        att.finished_at = now
        att.error = reason

        worker = self.workers.get(att.worker_id)
        if worker and worker.active_attempt_id == attempt_id:
            worker.active_attempt_id = None
            worker.active_chunk_id = None
            worker.chunks_failed += 1
            if worker.status == WorkerStatus.INFERRING:
                worker.status = WorkerStatus.READY

        job = self.jobs.get(att.job_id)
        if job:
            if new_status == AttemptStatus.TIMED_OUT:
                job.timed_out_attempts += 1
            else:
                job.failed_attempts += 1

        chunk = self.chunks.get(att.chunk_id)
        if chunk and chunk.active_attempt_id == attempt_id and chunk.status == ChunkStatus.IN_FLIGHT:
            chunk.status = ChunkStatus.PENDING
            chunk.active_attempt_id = None
            chunk.retry_count += 1
            self.job_retry_queues[chunk.job_id].append(chunk.chunk_id)
            if job:
                job.requeued_chunks += 1
            self._record_event(
                "chunk_requeued",
                f"Requeued chunk {chunk.chunk_id} (retry #{chunk.retry_count}): {reason}",
                {"job_id": chunk.job_id, "chunk_id": chunk.chunk_id},
            )
            return True
        return False

    def _check_job_completed_locked(self, job_id: str) -> None:
        job = self.jobs.get(job_id)
        if not job or job.status == JobStatus.COMPLETED:
            return
        if not job.stream_closed:
            return
        if self.job_pending_queues[job_id] or self.job_retry_queues[job_id]:
            return
        in_flight = any(
            c.job_id == job_id and c.status == ChunkStatus.IN_FLIGHT
            for c in self.chunks.values()
        )
        if not in_flight:
            job.status = JobStatus.COMPLETED
            job.completed_at = utc_now()
            self._record_event(
                "job_completed",
                f"Job '{job.name}' completed ({job.completed_items} items in {job.elapsed_seconds:.2f}s)",
                {"job_id": job_id},
            )
            ev = self.job_completion_events.get(job_id)
            if ev:
                ev.set()

    async def reap_stale_attempts_once(self) -> int:
        requeued_count = 0
        now = utc_now()
        timeout_s = self.cluster.heartbeat_timeout_s

        async with self._lock:
            stale_ids = [
                att.attempt_id
                for att in self.attempts.values()
                if att.status == AttemptStatus.IN_FLIGHT
                and (now - att.last_heartbeat_at).total_seconds() > timeout_s
            ]
            for aid in stale_ids:
                att = self.attempts[aid]
                worker = self.workers.get(att.worker_id)
                if worker and worker.status == WorkerStatus.INFERRING:
                    worker.status = WorkerStatus.DISCONNECTED
                if self._fail_attempt_locked(aid, AttemptStatus.TIMED_OUT, f"Heartbeat timeout > {timeout_s}s"):
                    requeued_count += 1

        if requeued_count > 0:
            await self.broadcast_dashboard("attempts_timed_out")
            await self.wake_idle_workers()
        return requeued_count

    async def reaper_loop(self, interval_s: float = 1.0) -> None:
        while True:
            try:
                await asyncio.sleep(interval_s)
                await self.reap_stale_attempts_once()
            except asyncio.CancelledError:
                raise
            except Exception as exc:
                logger.exception("Error in heartbeat reaper loop: %s", exc)

    # --- Benchmark Runner (1 worker vs N workers) ---

    async def run_benchmark(
        self,
        name: str,
        items: list[WorkItemInput],
        min_chunk_size: int = 2,
        max_chunk_size: int = 16,
        timeout_s: float = 300.0,
    ) -> BenchmarkReport:
        ready_count = sum(
            1
            for w in self.workers.values()
            if w.status in (WorkerStatus.READY, WorkerStatus.INFERRING)
        )
        if ready_count < 1:
            raise ValueError("At least 1 ready worker with a loaded model is required to run a benchmark")

        report = BenchmarkReport(
            benchmark_id=new_id("bmk"),
            name=name,
            model_id=self.cluster.model.model_id if self.cluster.model else None,
            status="running",
        )
        self.benchmarks[report.benchmark_id] = report
        await self.broadcast_dashboard("benchmark_started")

        try:
            # Phase 1: Single worker baseline
            async with self._lock:
                self.cluster.max_active_workers = 1
            j1 = await self.create_job(
                CreateJobRequest(
                    name=f"{name} [1-worker]",
                    mode=JobMode.BATCH,
                    items=items,
                    min_chunk_size=min_chunk_size,
                    max_chunk_size=max_chunk_size,
                )
            )
            await asyncio.wait_for(self.job_completion_events[j1["job_id"]].wait(), timeout=timeout_s)
            job1 = self.jobs[j1["job_id"]]
            w1_used = len({r.worker_id for r in self.job_results[job1.job_id].values()})
            report.single = BenchmarkEntry(
                mode="single_worker",
                worker_limit=1,
                workers_used=w1_used,
                job_id=job1.job_id,
                items_completed=job1.completed_items,
                elapsed_seconds=round(job1.elapsed_seconds, 3),
                throughput_items_per_sec=job1.throughput_items_per_sec,
                accuracy=job1.accuracy,
                estimated_cloud_cost_usd=job1.estimated_cloud_cost_usd,
            )

            # Phase 2: Full swarm (N workers)
            async with self._lock:
                self.cluster.max_active_workers = None
            j2 = await self.create_job(
                CreateJobRequest(
                    name=f"{name} [N-worker swarm]",
                    mode=JobMode.BATCH,
                    items=items,
                    min_chunk_size=min_chunk_size,
                    max_chunk_size=max_chunk_size,
                )
            )
            await asyncio.wait_for(self.job_completion_events[j2["job_id"]].wait(), timeout=timeout_s)
            job2 = self.jobs[j2["job_id"]]
            w2_used = len({r.worker_id for r in self.job_results[job2.job_id].values()})
            report.multi = BenchmarkEntry(
                mode="multi_worker",
                worker_limit=None,
                workers_used=w2_used,
                job_id=job2.job_id,
                items_completed=job2.completed_items,
                elapsed_seconds=round(job2.elapsed_seconds, 3),
                throughput_items_per_sec=job2.throughput_items_per_sec,
                accuracy=job2.accuracy,
                estimated_cloud_cost_usd=job2.estimated_cloud_cost_usd,
            )

            if report.single.throughput_items_per_sec > 0:
                report.speedup_factor = round(
                    report.multi.throughput_items_per_sec / report.single.throughput_items_per_sec,
                    3,
                )
            report.status = "completed"
            self._record_event(
                "benchmark_completed",
                f"Benchmark '{name}' completed: {report.speedup_factor}x speedup ({w1_used} vs {w2_used} workers)",
            )
        except Exception as exc:
            report.status = "failed"
            report.error = str(exc)
            self._record_event("benchmark_failed", f"Benchmark '{name}' failed: {exc}")
        finally:
            async with self._lock:
                self.cluster.max_active_workers = None

        await self.broadcast_dashboard("benchmark_finished")
        return report
