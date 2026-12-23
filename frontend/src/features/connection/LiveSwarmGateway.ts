import type { Snapshot } from '../../types/contracts';
import type { SwarmGateway, SwarmView, WorkerDetail } from '../../types/swarm';
import { emptyView } from '../../types/swarm';
import { addFrameEvent, frameEvent, mergeEvents } from '../command/events';
import { appendSample, seriesPoint } from '../command/metrics';
import { workerGlyph } from '../status';
import type { ReadApi } from '../../services/api/endpoints';
import { DashboardSocket, type SocketLike, type SocketState } from '../../services/websocket/dashboardSocket';

export interface LiveDeps {
  epoch: number;
  api: ReadApi;
  wsUrl: () => string;
  socketFactory?: (url: string) => SocketLike;
  now?: () => number;
  backoff?: { baseMs: number; maxMs: number; jitter: number };
  keepaliveMs?: number;
}

const ms = (iso: string): number | null => { const t = Date.parse(iso); return Number.isFinite(t) ? t : null; };

function workerDetail(w: Snapshot['workers'][number]): WorkerDetail {
  return {
    deviceLabel: w.device_label || null, cores: w.cores, memoryGb: w.memory_gb, modelLoadedId: w.model_loaded_id,
    modelProgress: w.model_progress, modelMessage: w.model_message || null, itemsCompleted: w.items_completed,
    chunksCompleted: w.chunks_completed, chunksFailed: w.chunks_failed,
    // 0.0 means "no completed chunk yet" in the backend (WorkerInfo.avg_items_per_sec default), which is unavailable rather than zero speed.
    itemsPerSec: w.avg_items_per_sec > 0 ? w.avg_items_per_sec : null,
    recommendedChunk: w.recommended_chunk_size, reconnectCount: w.reconnect_count, lastSeenAt: ms(w.last_seen_at), heartbeatAgeTicks: null,
  };
}

/** Applies one coordinator snapshot to a view: replaces coordinator state, merges session-only history (events, series). */
export function viewFromSnapshot(s: Snapshot, base: SwarmView, now: number, frameType?: string, payload: Record<string, unknown> = {}): SwarmView {
  let events = mergeEvents(base.events, s.events);
  if (frameType) events = addFrameEvent(events, frameEvent(frameType, payload, now));
  const next: SwarmView = {
    ...base,
    workers: s.workers.map((w) => ({
      id: w.worker_id, label: w.display_name, state: workerGlyph(w.status), rawStatus: w.status, backend: w.backend, chunk: w.active_chunk_id, detail: workerDetail(w),
    })),
    clusterName: s.cluster.name, joinUrl: s.cluster.join_url || null, modelId: s.cluster.model?.model_id ?? null,
    authRequired: s.auth_required, lastUpdateAt: now, note: null, registeredWorkers: s.stats.total_workers_seen,
    jobs: s.jobs, events, hasData: true,
    config: { heartbeatIntervalMs: s.cluster.heartbeat_interval_ms, heartbeatTimeoutS: s.cluster.heartbeat_timeout_s, targetChunkDurationS: s.cluster.target_chunk_duration_s, speculativeAfterS: s.cluster.speculative_after_s },
  };
  return { ...next, series: appendSample(base.series, seriesPoint(next, now)) };
}

/** Live mode: real coordinator data only. Never substitutes simulated values; an unreachable backend is shown as offline. */
export class LiveSwarmGateway implements SwarmGateway {
  readonly kind = 'live' as const;
  private view: SwarmView;
  private listeners = new Set<() => void>();
  private socket: DashboardSocket | null = null;
  private abort: AbortController | null = null;
  private stopped = false;

  constructor(private readonly d: LiveDeps) {
    this.view = emptyView('live', d.epoch);
  }
  getView(): SwarmView { return this.view; }
  subscribe(l: () => void): () => void { this.listeners.add(l); return () => { this.listeners.delete(l); }; }

  start(): void {
    if (this.socket || this.stopped) return; // duplicate-connection guard
    this.abort = new AbortController();
    this.patch({ connection: 'connecting' });
    void this.d.api.health(this.abort.signal).then((r) => {
      if (this.stopped) return;
      if (r.ok) this.patch({ authRequired: r.value.auth_required, lanIp: r.value.lan_ip || null });
    });
    this.socket = new DashboardSocket({
      url: this.d.wsUrl,
      factory: this.d.socketFactory,
      backoff: this.d.backoff,
      keepaliveMs: this.d.keepaliveMs,
      onState: (s) => this.onSocketState(s),
      onFrame: (f) => { if (!this.stopped) this.set(viewFromSnapshot(f.snapshot, this.view, (this.d.now ?? Date.now)(), f.type, f.payload)); },
      onMalformed: (reason) => { if (!this.stopped) this.patch({ note: `Ignored a malformed message (${reason}).` }); },
    });
    this.socket.connect();
  }

  stop(): void {
    this.stopped = true;
    this.abort?.abort();
    this.socket?.disconnect();
    this.socket = null;
    this.listeners.clear();
  }

  private onSocketState(s: SocketState): void {
    if (this.stopped) return;
    const map: Record<SocketState, SwarmView['connection']> = {
      idle: 'idle', connecting: 'connecting', open: 'live', reconnecting: this.view.lastUpdateAt ? 'reconnecting' : 'offline', closed: 'closed',
    };
    this.patch({ connection: map[s] });
  }
  private patch(p: Partial<SwarmView>): void { this.set({ ...this.view, ...p }); }
  private set(v: SwarmView): void { this.view = v; this.listeners.forEach((l) => l()); }
}
