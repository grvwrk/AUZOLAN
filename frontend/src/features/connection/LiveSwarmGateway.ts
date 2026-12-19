import type { Snapshot } from '../../types/contracts';
import type { SwarmGateway, SwarmView } from '../../types/swarm';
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

export function viewFromSnapshot(s: Snapshot, base: SwarmView, now: number): SwarmView {
  return {
    ...base,
    workers: s.workers.map((w) => ({
      id: w.worker_id, label: w.display_name, state: workerGlyph(w.status), rawStatus: w.status, backend: w.backend, chunk: w.active_chunk_id,
    })),
    clusterName: s.cluster.name, joinUrl: s.cluster.join_url || null, modelId: s.cluster.model?.model_id ?? null,
    authRequired: s.auth_required, lastUpdateAt: now, note: null,
  };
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
    this.view = {
      mode: 'live', provenance: 'live', connection: 'idle', epoch: d.epoch, workers: [], clusterName: null, joinUrl: null,
      modelId: null, authRequired: null, lastUpdateAt: null, note: null,
    };
  }
  getView(): SwarmView { return this.view; }
  subscribe(l: () => void): () => void { this.listeners.add(l); return () => { this.listeners.delete(l); }; }

  start(): void {
    if (this.socket || this.stopped) return; // duplicate-connection guard
    this.abort = new AbortController();
    this.patch({ connection: 'connecting' });
    void this.d.api.health(this.abort.signal).then((r) => {
      if (this.stopped) return;
      if (r.ok) this.patch({ authRequired: r.value.auth_required });
    });
    this.socket = new DashboardSocket({
      url: this.d.wsUrl,
      factory: this.d.socketFactory,
      backoff: this.d.backoff,
      keepaliveMs: this.d.keepaliveMs,
      onState: (s) => this.onSocketState(s),
      onFrame: (f) => { if (!this.stopped) this.set(viewFromSnapshot(f.snapshot, this.view, (this.d.now ?? Date.now)())); },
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
