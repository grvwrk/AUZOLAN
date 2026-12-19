import type { SwarmGateway, SwarmView, WorkerView } from '../../types/swarm';
import { BE, NW, cid, simulate, wid, workerStateAt } from './model';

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

  private build(): SwarmView {
    const r = simulate(this.tick, NW, true);
    const workers: WorkerView[] = r.ws.map((w, i) => {
      const s = workerStateAt(w, this.tick, r.doneTick);
      return { id: wid(i), label: wid(i), state: s, rawStatus: s, backend: BE[i] ?? 'unknown', chunk: w.busy !== null ? cid(w.busy) : null };
    });
    return {
      mode: 'simulation', provenance: 'simulated', connection: 'idle', epoch: this.o.epoch, workers,
      clusterName: 'Demonstration cluster (simulated)', joinUrl: null, modelId: null, authRequired: null,
      lastUpdateAt: null, note: `Illustrative tick ${this.tick}. Deterministic model, not measured.`,
    };
  }
  private emit(): void { this.view = this.build(); this.listeners.forEach((l) => l()); }
}
