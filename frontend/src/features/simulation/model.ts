// Deterministic ILLUSTRATIVE model ported from Auzolan-Phase-01/preview/js/dashboard.js (sim()).
// No randomness and no clock: the same (Tmax, N, fault) always yields the same result.
// Not the Auzolan engine, not measured data.

export const NW = 10, NCH = 120, ITEMS = 8, TO = 4, FAULT_AT = 14, RETURN_AT = 26, FAULT_W = 4;
export const DUR = [2, 2, 3, 2, 3, 2, 4, 2, 3, 2];
export const BE: Array<'webgpu' | 'wasm'> = ['webgpu', 'webgpu', 'wasm', 'webgpu', 'webgpu', 'webgpu', 'wasm', 'webgpu', 'wasm', 'webgpu'];

export interface SimWorker { id: number; dur: number; busy: number | null; start: number; att: number; lastHB: number; dead: boolean; done: number; hist: string[]; stale: { c: number; a: number } | null; ret: number }
export interface SimChunk { s: 'queued' | 'processing' | 'completed'; att: number; w: number; start: number; done: number }
export interface SimEvent { q: number; t: number; type: string; st: string; msg: string }
export interface SimResult { t: number; ws: SimWorker[]; ch: SimChunk[]; q: number[]; ev: SimEvent[]; per: number[]; doneTick: number | null }

export const wid = (i: number): string => 'W' + ('0' + (i + 1)).slice(-2);
export const cid = (i: number): string => 'c' + ('00' + i).slice(-3);

export function simulate(Tmax: number, N: number = NW, fault = true): SimResult {
  const ws: SimWorker[] = [], ch: SimChunk[] = [], q: number[] = [], ev: SimEvent[] = [], per: number[] = [];
  let doneTick: number | null = null, seq = 0;
  for (let i = 0; i < N; i++) ws.push({ id: i, dur: DUR[i] ?? 2, busy: null, start: 0, att: 0, lastHB: 0, dead: false, done: 0, hist: [], stale: null, ret: -9 });
  for (let i = 0; i < NCH; i++) { ch.push({ s: 'queued', att: 0, w: -1, start: 0, done: -1 }); q.push(i); }
  const E = (t: number, type: string, st: string, msg: string) => { ev.push({ q: ++seq, t, type, st, msg }); };
  let tick: number;
  for (tick = 1; tick <= Tmax; tick++) {
    let acc = 0;
    ws.forEach((w) => {
      if (fault && w.id === FAULT_W && tick === FAULT_AT) { w.dead = true; E(tick, 'disconnect', 'disconnected', wid(w.id) + ' stopped responding (no notice)'); }
      if (fault && w.id === FAULT_W && tick === RETURN_AT && w.dead) {
        w.dead = false; w.ret = tick;
        if (w.stale) { const c = ch[w.stale.c]!; E(tick, 'discard', 'disconnected', cid(w.stale.c) + ' a' + w.stale.a + ' result discarded (superseded by a' + (c.att + 1) + ')'); w.stale = null; }
        E(tick, 'rejoin', 'recovery', wid(w.id) + ' re-registered as a fresh worker');
      }
      if (!w.dead) w.lastHB = tick;
      w.hist.push(w.dead ? 'gone' : (tick - w.lastHB >= 2 ? 'miss' : 'ok'));
    });
    ws.forEach((w) => {
      if (w.dead || w.busy === null) return;
      const c = ch[w.busy]!;
      if (tick >= w.start + w.dur) { c.s = 'completed'; c.done = tick; w.done++; acc++; E(tick, 'result', 'completed', cid(w.busy) + ' a' + w.att + ' accepted from ' + wid(w.id) + ' · ' + ITEMS + ' items'); w.busy = null; }
    });
    ws.forEach((w) => {
      if (!w.dead || w.busy === null) return;
      const age = tick - w.lastHB;
      if (age === 2) E(tick, 'warn', 'warning', wid(w.id) + ' heartbeat late · age ' + age);
      if (age >= TO) {
        const idx = w.busy, c = ch[idx]!;
        E(tick, 'timeout', 'failure', cid(idx) + ' a' + w.att + ' timed out (' + wid(w.id) + ')');
        w.stale = { c: idx, a: w.att }; c.att++; c.s = 'queued'; c.w = -1; q.unshift(idx); w.busy = null;
        E(tick, 'requeue', 'recovery', cid(idx) + ' → queue front · next a' + (c.att + 1));
      }
    });
    ws.forEach((w) => {
      if (w.dead || w.busy !== null || !q.length) return;
      const idx = q.shift()!, c = ch[idx]!;
      c.s = 'processing'; c.w = w.id; c.start = tick; w.busy = idx; w.start = tick; w.att = c.att + 1;
      E(tick, 'assign', c.att ? 'recovery' : 'processing', cid(idx) + ' a' + w.att + ' → ' + wid(w.id));
    });
    per.push(acc);
    if (doneTick === null && ch.every((c) => c.s === 'completed')) { doneTick = tick; E(tick, 'job', 'completed', 'Job complete · ' + NCH + '/' + NCH + ' chunks accepted'); }
    if (doneTick !== null && Tmax >= 9999) break;
  }
  return { t: Math.min(Tmax, tick - 1), ws, ch, q, ev, per, doneTick };
}

export type SimState = 'queued' | 'processing' | 'completed' | 'recovery' | 'warning' | 'disconnected';
/** Same rule as dashboard.js wState(). */
export function workerStateAt(w: SimWorker, tk: number, doneTick: number | null): SimState {
  if (w.dead) { const age = tk - w.lastHB; return age >= TO ? 'disconnected' : age >= 2 ? 'warning' : 'processing'; }
  if (tk - w.ret <= 1) return 'recovery';
  if (w.busy !== null) return 'processing';
  return doneTick !== null && doneTick <= tk ? 'completed' : 'queued';
}
