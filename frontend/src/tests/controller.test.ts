import { beforeEach, describe, expect, it } from 'vitest';
import { SwarmController } from '../features/connection/swarmController';
import { LiveSwarmGateway } from '../features/connection/LiveSwarmGateway';
import { SimulationSwarmGateway } from '../features/simulation/SimulationSwarmGateway';
import { readApi } from '../services/api/endpoints';
import { createHttpClient } from '../services/api/http';
import { FakeSocket, resetSockets, snapshot } from './fixtures';

let fetched: string[] = [];
const fakeFetch = (async (u: string) => { fetched.push(String(u)); throw new TypeError('down'); }) as unknown as typeof fetch;
const api = () => readApi(createHttpClient({ origin: () => 'http://coord', pin: () => '', fetchImpl: fakeFetch }));
const mk = () => new SwarmController((mode, epoch) => mode === 'live'
  ? new LiveSwarmGateway({ epoch, api: api(), wsUrl: () => 'ws://coord/ws/dashboard', socketFactory: (u) => new FakeSocket(u), backoff: { baseMs: 50, maxMs: 100, jitter: 0 }, keepaliveMs: 0 })
  : new SimulationSwarmGateway({ epoch }));
const frame = (n = 2) => JSON.stringify({ type: 'snapshot', snapshot: snapshot(Array.from({ length: n }, (_, i) => ({ ...snapshot().workers[0] as object, worker_id: `w${i}`, display_name: `W${i}` }))) });

describe('live / simulation isolation', () => {
  beforeEach(() => { resetSockets(); fetched = []; });
  it('live mode shows real frames and reports offline (never simulated data) when the backend is down', async () => {
    const c = mk(); c.setMode('live'); await new Promise((r) => setTimeout(r, 10));
    const v = c.store.getState().view!;
    expect(v.mode).toBe('live'); expect(v.workers.length).toBe(0); expect(v.provenance).toBe('live');
    FakeSocket.all[0]!.drop(); expect(c.store.getState().view!.connection).toBe('offline');
    expect(c.store.getState().view!.workers.length).toBe(0); c.dispose();
  });
  it('live frames update the view', () => {
    const c = mk(); c.setMode('live'); FakeSocket.all[0]!.open(); FakeSocket.all[0]!.message(frame(3));
    const v = c.store.getState().view!; expect(v.connection).toBe('live'); expect(v.workers.length).toBe(3); expect(v.joinUrl).toContain('/worker/'); c.dispose();
  });
  it('switching to simulation closes the live socket and ignores late live frames', () => {
    const c = mk(); c.setMode('live'); const ws = FakeSocket.all[0]!; ws.open();
    c.setMode('simulation');
    expect(ws.closed).toBe(true);
    ws.message(frame(1)); // late event from the replaced session
    const v = c.store.getState().view!; expect(v.mode).toBe('simulation'); expect(v.workers.length).toBe(10); c.dispose();
  });
  it('bumps the epoch on every switch and discards stale gateway notifications', () => {
    const c = mk(); c.setMode('live'); const e1 = c.store.getState().epoch; const old = c.gateway()!; c.setMode('simulation');
    expect(c.store.getState().epoch).toBe(e1 + 1);
    const before = c.store.getState().view; (old as unknown as { listeners: Set<() => void> }).listeners?.forEach((l) => l());
    expect(c.store.getState().view).toBe(before); c.dispose();
  });
  it('simulation makes no network requests and opens no sockets', () => {
    const c = mk(); c.setMode('simulation'); expect(fetched.length).toBe(0); expect(FakeSocket.all.length).toBe(0); c.dispose();
  });
  it('returning to live opens exactly one new socket and never reuses simulation state', () => {
    const c = mk(); c.setMode('live'); c.setMode('simulation'); c.setMode('live');
    expect(FakeSocket.all.length).toBe(2); expect(FakeSocket.all[0]!.closed).toBe(true);
    expect(c.store.getState().view!.workers.length).toBe(0); c.dispose();
  });
  it('dispose() closes everything', () => {
    const c = mk(); c.setMode('live'); FakeSocket.all[0]!.open(); c.dispose(); expect(FakeSocket.all[0]!.closed).toBe(true); expect(c.gateway()).toBe(null);
  });
});
