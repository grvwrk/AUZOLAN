import { describe, expect, it } from 'vitest';
import { simulate, workerStateAt, FAULT_W, NW, NCH } from '../features/simulation/model';
import { DEFAULT_TICK, SimulationSwarmGateway } from '../features/simulation/SimulationSwarmGateway';

describe('simulation determinism', () => {
  it('produces identical results for identical inputs', () => {
    expect(JSON.stringify(simulate(19, NW, true))).toBe(JSON.stringify(simulate(19, NW, true)));
  });
  it('matches the Phase 01 lab anchors: W05 silent and disconnected at the default tick', () => {
    const r = simulate(DEFAULT_TICK, NW, true);
    expect(r.ws.length).toBe(NW); expect(r.ch.length).toBe(NCH);
    expect(workerStateAt(r.ws[FAULT_W]!, DEFAULT_TICK, r.doneTick)).toBe('disconnected');
  });
  it('never mutates module state between runs (no hidden randomness)', () => {
    const a = simulate(30, NW, true); simulate(5, 1, false); const b = simulate(30, NW, true);
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  });
  it('gateway views are reproducible and reset is predictable', () => {
    const g1 = new SimulationSwarmGateway({ epoch: 1 }), g2 = new SimulationSwarmGateway({ epoch: 2 });
    g1.start(); g2.start();
    expect(JSON.stringify(g1.getView().workers)).toBe(JSON.stringify(g2.getView().workers));
    g1.setTick(40); expect(g1.getTick()).toBe(40); g1.reset(); expect(g1.getTick()).toBe(DEFAULT_TICK);
    expect(JSON.stringify(g1.getView().workers)).toBe(JSON.stringify(g2.getView().workers));
    g1.stop(); g2.stop();
  });
  it('is labelled simulated and offers no live join data', () => {
    const g = new SimulationSwarmGateway({ epoch: 1 }); const v = g.getView();
    expect(v.mode).toBe('simulation'); expect(v.provenance).toBe('simulated'); expect(v.joinUrl).toBe(null);
  });
  it('playback uses the injected timer and stops cleanly', () => {
    let fn: (() => void) | null = null; let cleared = 0;
    const g = new SimulationSwarmGateway({ epoch: 1, setInterval: (f) => { fn = f; return 1; }, clearInterval: () => { cleared++; } });
    g.start(); g.play(); expect(g.isPlaying()).toBe(true); fn!(); expect(g.getTick()).toBe(DEFAULT_TICK + 1);
    g.stop(); expect(g.isPlaying()).toBe(false); expect(cleared).toBe(1);
  });
});
