import type { JobSummary } from '../../types/contracts';
import type { EventCategory, EventEntry, SwarmGateway, SwarmView, WorkerView } from '../../types/swarm';
import { emptyView } from '../../types/swarm';
import { seriesPoint } from '../command/metrics';
import { BE, ITEMS, NCH, NW, cid, simulate, wid, workerStateAt, type SimEvent } from './model';

const EV_CAT: Record<string, EventCategory> = { disconnect: 'worker', rejoin: 'worker', warn: 'worker', discard: 'recovery', timeout: 'recovery', requeue: 'recovery', assign: 'job', result: 'job', job: 'job' };
const EV_KIND: Record<string, string> = { disconnect: 'worker_disconnected', rejoin: 'worker_reconnected', warn: 'heartbeat_late', discard: 'stale_attempt_rejected', timeout: 'attempts_timed_out', requeue: 'chunk_requeued', assign: 'chunk_assigned', result: 'chunk_completed', job: 'job_completed' };
const simEvent = (e: SimEvent): EventEntry => ({
  key: `sim|${e.q}`, kind: EV_KIND[e.type] ?? e.type, category: EV_CAT[e.type] ?? 'cluster', glyph: e.st as EventEntry['glyph'], message: e.msg, at: null, tick: e.t, origin: 'simulated', meta: {},
});

export const DEFAULT_TICK = 19; // the Phase 01 dashboard's default timeline position

export interface SimOptions {
  epoch: number;
  /** Injectable timer for tests. Playback is opt-in and never starts automatically. */
  setInterval?: (fn: () => void, ms: number) => unknown;
  clearInterval?: (h: unknown) => void;
  tickMs?: number;
}

/** Isolated, deterministic demonstration. It issues no network requests and imports nothing from the live path. */
export class SimulationSwarmGateway implements SwarmGateway {
  readonly kind = 'simulation' as const;
  private tick = DEFAULT_TICK;
  private view: SwarmView;
  private listeners = new Set<() => void>();
  private timer: unknown = null;
  private running = false;

  constructor(private readonly o: SimOptions) { this.view = this.build(); }

  start(): void { this.running = true; this.emit(); }
  stop(): void { this.running = false; this.pause(); this.listeners.clear(); }
  getView(): SwarmView { return this.view; }
  getTick(): number { return this.tick; }
  subscribe(l: () => void): () => void { this.listeners.add(l); return () => { this.listeners.delete(l); }; }

  setTick(t: number): void { this.tick = Math.max(0, Math.min(60, Math.round(t))); this.emit(); }
  /** Predictable reset: returns to the default timeline position. */
  reset(): void { this.pause(); this.tick = DEFAULT_TICK; this.emit(); }
  isPlaying(): boolean { return this.timer !== null; }
  play(): void {
    if (this.timer !== null || !this.running) return;
    const si = this.o.setInterval ?? ((fn, ms) => setInterval(fn, ms));
    this.timer = si(() => { if (this.tick >= 60) { this.pause(); return; } this.setTick(this.tick + 1); }, this.o.tickMs ?? 650);
    this.emit();
  }
  pause(): void {
    if (this.timer === null) return;
    (this.o.clearInterval ?? ((h) => clearInterval(h as ReturnType<typeof setInterval>)))(this.timer);
    this.timer = null; this.emit();
  }

  /** Pure function of the tick: no clock, no randomness, no network. */
  private frame(tick: number): SwarmView {
    const r = simulate(tick, NW, true);
    const workers: WorkerView[] = r.ws.map((w, i) => {
      const s = workerStateAt(w, tick, r.doneTick);
      return {
        id: wid(i), label: wid(i), state: s, rawStatus: s, backend: BE[i] ?? 'unknown', chunk: w.busy !== null ? cid(w.busy) : null,
        detail: {
          deviceLabel: null, cores: null, memoryGb: null, modelLoadedId: null, modelProgress: null, modelMessage: null,
          itemsCompleted: w.done * ITEMS, chunksCompleted: w.done, chunksFailed: null,
          itemsPerSec: tick > 0 && w.done > 0 ? Math.round((w.done * ITEMS * 100) / tick) / 100 : null,
          recommendedChunk: null, reconnectCount: null, lastSeenAt: null, heartbeatAgeTicks: tick - w.lastHB,
        },
      };
    });
    const completed = r.ch.filter((c) => c.s === 'completed').length;
    const inFlight = r.ch.filter((c) => c.s === 'processing').length;
    const queued = r.ch.filter((c) => c.s === 'queued');
    const done = r.doneTick !== null && r.doneTick <= tick;
    const job: JobSummary = {
      job_id: 'sim-job', name: 'Illustrative classification job', mode: 'batch', status: done ? 'completed' : tick === 0 ? 'pending' : 'running', stream_closed: false,
      total_items: NCH * ITEMS, completed_items: completed * ITEMS, failed_attempts: 0,
      timed_out_attempts: r.ev.filter((e) => e.type === 'timeout').length, requeued_chunks: r.ev.filter((e) => e.type === 'requeue').length,
      accuracy: null, elapsed_seconds: tick, throughput_items_per_sec: tick > 0 ? Math.round(((completed * ITEMS) / tick) * 1000) / 1000 : 0,
      estimated_cloud_cost_usd: 0, pending_items: queued.length * ITEMS, retry_chunks: queued.filter((c) => c.att > 0).length, in_flight_chunks: inFlight,
    };
    return {
      ...emptyView('simulation', this.o.epoch), workers, hasData: true, registeredWorkers: NW, jobs: [job],
      clusterName: 'Demonstration cluster (simulated)', note: `Illustrative tick ${tick}. Deterministic model, not measured.`,
      events: r.ev.slice().reverse().slice(0, 200).map(simEvent),
    };
  }
  private build(): SwarmView {
    const cur = this.frame(this.tick);
    const series = [];
    for (let t = 0; t <= this.tick; t++) series.push(seriesPoint(t === this.tick ? cur : this.frame(t), t));
    return { ...cur, series };
  }
  private emit(): void { this.view = this.build(); this.listeners.forEach((l) => l()); }
}
