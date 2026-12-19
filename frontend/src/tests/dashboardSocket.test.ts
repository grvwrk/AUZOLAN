import { beforeEach, describe, expect, it } from 'vitest';
import { DashboardSocket, backoffDelay, type SocketState } from '../services/websocket/dashboardSocket';
import { FakeSocket, resetSockets, snapshot } from './fixtures';

const B = { baseMs: 100, maxMs: 800, jitter: 0 };
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
function make(extra: { keepaliveMs?: number } = {}) {
  const states: SocketState[] = []; const frames: string[] = []; const bad: string[] = [];
  const s = new DashboardSocket({ url: () => 'ws://x/ws/dashboard', factory: (u) => new FakeSocket(u), backoff: B, random: () => 0.5, keepaliveMs: extra.keepaliveMs ?? 0,
    onState: (st) => states.push(st), onFrame: (f) => frames.push(f.type), onMalformed: (r) => bad.push(r) });
  return { s, states, frames, bad };
}

describe('services/websocket/DashboardSocket', () => {
  beforeEach(resetSockets);
  it('computes bounded exponential backoff', () => {
    const d = [1, 2, 3, 4, 5, 9].map((a) => backoffDelay(a, B, () => 0));
    expect(d).toEqual([100, 200, 400, 800, 800, 800]);
    expect(backoffDelay(1, { baseMs: 100, maxMs: 800, jitter: 0.5 }, () => 0)).toBe(50);
  });
  it('connect() is idempotent (StrictMode double invocation opens one socket)', () => {
    const { s } = make(); s.connect(); s.connect(); s.connect();
    expect(FakeSocket.all.length).toBe(1); s.disconnect();
  });
  it('delivers valid frames and counts malformed ones without crashing', () => {
    const { s, frames, bad } = make(); s.connect(); const ws = FakeSocket.all[0]!; ws.open();
    ws.message(JSON.stringify({ type: 'snapshot', snapshot: snapshot() })); ws.message('garbage'); ws.message(new ArrayBuffer(2)); ws.message(JSON.stringify({ type: 'x', snapshot: 1 }));
    expect(frames).toEqual(['snapshot']); expect(bad.length).toBe(3); s.disconnect();
  });
  it('reconnects with backoff after a drop and resets the attempt counter once open', async () => {
    const { s, states } = make(); s.connect(); FakeSocket.all[0]!.open(); FakeSocket.all[0]!.drop();
    expect(states[states.length - 1]).toBe('reconnecting');
    await wait(150); expect(FakeSocket.all.length).toBe(2); FakeSocket.all[1]!.open(); expect(states[states.length - 1]).toBe('open');
    FakeSocket.all[1]!.drop(); await wait(150); expect(FakeSocket.all.length).toBe(3); // delay back at base, not doubled
    s.disconnect();
  });
  it('disconnect() closes the socket, cancels retries and ignores stale callbacks', async () => {
    const { s, frames, states } = make(); s.connect(); const ws = FakeSocket.all[0]!; ws.open(); ws.drop();
    s.disconnect(); await wait(250);
    expect(FakeSocket.all.length).toBe(1); expect(states[states.length - 1]).toBe('closed');
    ws.message(JSON.stringify({ type: 'snapshot', snapshot: snapshot() })); expect(frames.length).toBe(0);
  });
  it('closes the live socket on disconnect and detaches handlers', () => {
    const { s } = make(); s.connect(); const ws = FakeSocket.all[0]!; ws.open(); s.disconnect();
    expect(ws.closed).toBe(true); expect(ws.onmessage).toBe(null);
  });
  it('sends the application keepalive only while open', async () => {
    const { s } = make({ keepaliveMs: 20 }); s.connect(); const ws = FakeSocket.all[0]!; ws.open(); await wait(70);
    expect(ws.sent.length >= 2).toBe(true); s.disconnect(); const n = ws.sent.length; await wait(60); expect(ws.sent.length).toBe(n);
  });
});
