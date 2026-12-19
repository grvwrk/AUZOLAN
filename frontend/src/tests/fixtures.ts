import type { SocketLike } from '../services/websocket/dashboardSocket';

export const worker = (id: string, status: string, extra: Record<string, unknown> = {}) => ({
  worker_id: id, display_name: id.toUpperCase(), device_label: 'Browser', backend: 'webgpu', cores: 8, memory_gb: 8, status,
  model_loaded_id: null, model_progress: 0, model_message: '', active_chunk_id: null, items_completed: 0, chunks_completed: 0,
  chunks_failed: 0, avg_items_per_sec: 0, reconnect_count: 0, last_seen_at: '2026-01-01T00:00:00Z', ...extra,
});

export const snapshot = (workers: unknown[] = [worker('w1', 'ready'), worker('w2', 'inferring', { active_chunk_id: 'c001' })]) => ({
  cluster: { cluster_id: 'abc', name: 'Test room', join_url: 'http://192.168.1.20:8000/worker/', heartbeat_interval_ms: 2500, heartbeat_timeout_s: 20, target_chunk_duration_s: 5, speculative_after_s: 3, max_active_workers: null, model: null },
  auth_required: true,
  stats: { online_workers: workers.length, ready_workers: 1, inferring_workers: 1, standby_workers: 0, total_workers_seen: workers.length },
  workers, jobs: [], events: [], benchmarks: [],
});

export class FakeSocket implements SocketLike {
  static all: FakeSocket[] = [];
  readyState = 0;
  onopen: SocketLike['onopen'] = null; onmessage: SocketLike['onmessage'] = null; onclose: SocketLike['onclose'] = null; onerror: SocketLike['onerror'] = null;
  sent: string[] = []; closed = false;
  constructor(public url: string) { FakeSocket.all.push(this); }
  send(d: string) { this.sent.push(d); }
  close() { this.closed = true; this.readyState = 3; }
  open() { this.readyState = 1; this.onopen?.({}); }
  message(data: unknown) { this.onmessage?.({ data }); }
  drop() { this.readyState = 3; this.onclose?.({}); }
}
export const resetSockets = () => { FakeSocket.all = []; };
