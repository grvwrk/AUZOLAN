import { parseDashboardFrame, type DashboardFrame } from '../adapters/validate';

// Client for /ws/dashboard (backend/app/main.py:ws_dashboard). Verified contract:
//  - server sends {type:"snapshot",snapshot} on connect, then {type,payload,snapshot} per event;
//  - server ignores client frames and sends no pings, so SILENCE IS NOT STALENESS on an idle cluster;
//  - there is no subscription or command protocol.
export type SocketState = 'idle' | 'connecting' | 'open' | 'reconnecting' | 'closed';

export interface SocketLike {
  readyState: number;
  onopen: ((ev: unknown) => void) | null;
  onmessage: ((ev: { data: unknown }) => void) | null;
  onclose: ((ev: { code?: number }) => void) | null;
  onerror: ((ev: unknown) => void) | null;
  send(data: string): void;
  close(code?: number): void;
}

export interface DashboardSocketOptions {
  url: () => string;
  factory?: (url: string) => SocketLike;
  onState: (s: SocketState, info?: { attempt: number; delayMs: number }) => void;
  onFrame: (f: DashboardFrame) => void;
  onMalformed?: (reason: string) => void;
  /** Application keepalive text frame (ignored by the server; surfaces dead TCP links). 0 disables. */
  keepaliveMs?: number;
  backoff?: { baseMs: number; maxMs: number; jitter: number };
  random?: () => number;
}

const OPEN = 1;

export function backoffDelay(attempt: number, b: { baseMs: number; maxMs: number; jitter: number }, rnd: () => number): number {
  const raw = Math.min(b.maxMs, b.baseMs * 2 ** Math.max(0, attempt - 1));
  return Math.round(raw * (1 - b.jitter + rnd() * b.jitter));
}

export class DashboardSocket {
  private ws: SocketLike | null = null;
  private generation = 0;
  private attempt = 0;
  private retryTimer: ReturnType<typeof setTimeout> | null = null;
  private keepTimer: ReturnType<typeof setInterval> | null = null;
  private wanted = false;
  private readonly b: { baseMs: number; maxMs: number; jitter: number };

  constructor(private readonly o: DashboardSocketOptions) {
    this.b = o.backoff ?? { baseMs: 1000, maxMs: 15_000, jitter: 0.3 };
  }

  /** Idempotent: calling connect() while connected or connecting does nothing (React StrictMode safe). */
  connect(): void {
    this.wanted = true;
    if (this.ws || this.retryTimer) return;
    this.open();
  }

  /** Cleans up the socket and any pending retry. Stale callbacks are ignored via the generation counter. */
  disconnect(): void {
    this.wanted = false;
    this.generation++;
    if (this.retryTimer) { clearTimeout(this.retryTimer); this.retryTimer = null; }
    this.stopKeepalive();
    const ws = this.ws;
    this.ws = null;
    if (ws) { ws.onopen = ws.onmessage = ws.onclose = ws.onerror = null; try { ws.close(1000); } catch { /* already closed */ } }
    this.o.onState('closed');
  }

  private open(): void {
    const gen = ++this.generation;
    this.o.onState(this.attempt === 0 ? 'connecting' : 'reconnecting', { attempt: this.attempt, delayMs: 0 });
    let ws: SocketLike;
    try {
      const url = this.o.url();
      ws = this.o.factory ? this.o.factory(url) : (new WebSocket(url) as unknown as SocketLike);
    } catch {
      this.scheduleRetry(gen);
      return;
    }
    this.ws = ws;
    ws.onopen = () => { if (gen !== this.generation) return; this.attempt = 0; this.o.onState('open'); this.startKeepalive(gen); };
    ws.onmessage = (ev) => {
      if (gen !== this.generation) return;
      if (typeof ev.data !== 'string') { this.o.onMalformed?.('non-text frame'); return; }
      const r = parseDashboardFrame(ev.data);
      if (r.ok) this.o.onFrame(r.value); else this.o.onMalformed?.(r.error.message);
    };
    ws.onclose = () => { if (gen !== this.generation) return; this.ws = null; this.stopKeepalive(); this.scheduleRetry(gen); };
    ws.onerror = () => { /* onclose follows; nothing to do */ };
  }

  private scheduleRetry(gen: number): void {
    if (!this.wanted || gen !== this.generation) return;
    this.attempt++;
    const delayMs = backoffDelay(this.attempt, this.b, this.o.random ?? Math.random);
    this.o.onState('reconnecting', { attempt: this.attempt, delayMs });
    this.retryTimer = setTimeout(() => { this.retryTimer = null; if (this.wanted) this.open(); }, delayMs);
  }

  private startKeepalive(gen: number): void {
    const ms = this.o.keepaliveMs ?? 20_000;
    if (!ms) return;
    this.keepTimer = setInterval(() => {
      if (gen !== this.generation || !this.ws || this.ws.readyState !== OPEN) return;
      try { this.ws.send('keepalive'); } catch { /* close handler will follow */ }
    }, ms);
  }
  private stopKeepalive(): void { if (this.keepTimer) { clearInterval(this.keepTimer); this.keepTimer = null; } }
}
