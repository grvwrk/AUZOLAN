import type { ClusterEvent } from '../../types/contracts';
import type { EventCategory, EventEntry, EventOrigin, GlyphState } from '../../types/swarm';

export const EVENT_CAP = 200;
export const EVENT_CATEGORIES: readonly EventCategory[] = ['worker', 'model', 'job', 'recovery', 'cluster'];
export const CATEGORY_LABEL: Record<EventCategory, string> = { worker: 'Worker', model: 'Model', job: 'Job', recovery: 'Recovery', cluster: 'Cluster' };

/** Maps coordinator event `kind` values (docs/WEBSOCKET_EVENT_CONTRACT.md §3) to a filter category. Unknown kinds fall back to `cluster`. */
export function categorize(kind: string): EventCategory {
  switch (kind) {
    case 'worker_joined': case 'worker_reconnected': case 'worker_standby': case 'worker_active': case 'worker_disconnected': return 'worker';
    case 'model_configured': case 'worker_ready': case 'worker_model_error': case 'model_mirror_progress': return 'model';
    case 'job_created': case 'stream_items_appended': case 'stream_closed': case 'job_completed': return 'job';
    case 'speculative_assigned': case 'chunk_requeued': return 'recovery';
    default: return 'cluster';
  }
}

export function kindGlyph(kind: string): GlyphState {
  switch (kind) {
    case 'worker_disconnected': return 'disconnected';
    case 'worker_model_error': case 'benchmark_failed': return 'failure';
    case 'chunk_requeued': case 'speculative_assigned': case 'worker_reconnected': return 'recovery';
    case 'job_completed': case 'benchmark_completed': return 'completed';
    case 'worker_ready': case 'worker_active': return 'ready';
    case 'worker_standby': return 'standby';
    default: return 'queued';
  }
}

export const eventKey = (e: Pick<ClusterEvent, 'ts' | 'kind' | 'message'>): string => `${e.ts}|${e.kind}|${e.message}`;
const parseTs = (ts: string): number | null => { const t = Date.parse(ts); return Number.isFinite(t) ? t : null; };

export function entryFrom(e: ClusterEvent, origin: EventOrigin): EventEntry {
  return { key: eventKey(e), kind: e.kind, category: categorize(e.kind), glyph: kindGlyph(e.kind), message: e.message, at: parseTs(e.ts), tick: null, origin, meta: e.meta };
}

/**
 * Merges a snapshot's event window (newest first, capped at 40 by the coordinator) into the session history (newest first).
 * Only events not already seen are added. The first merge of a session is tagged `coordinator-buffer`; later arrivals are `session`.
 * Nothing is invented: events that happened while disconnected and already left the 40-item window cannot be recovered.
 */
export function mergeEvents(history: EventEntry[], incoming: ClusterEvent[], cap = EVENT_CAP): EventEntry[] {
  const origin: EventOrigin = history.length === 0 ? 'coordinator-buffer' : 'session';
  const seen = new Set(history.map((h) => h.key));
  const fresh: EventEntry[] = [];
  for (const e of incoming) {
    const k = eventKey(e);
    if (seen.has(k)) continue;
    seen.add(k);
    fresh.push(entryFrom(e, origin));
  }
  if (fresh.length === 0) return history;
  const out = [...fresh, ...history];
  return out.length > cap ? out.slice(0, cap) : out;
}

/** The one frame type whose payload carries data not present in the snapshot (docs/WEBSOCKET_EVENT_CONTRACT.md). */
export function frameEvent(type: string, payload: Record<string, unknown>, now: number): EventEntry | null {
  if (type !== 'model_mirror_progress') return null;
  const id = typeof payload.model_id === 'string' ? payload.model_id : 'model';
  const i = typeof payload.file_index === 'number' ? payload.file_index : null;
  const n = typeof payload.total_files === 'number' ? payload.total_files : null;
  const f = typeof payload.file === 'string' ? payload.file : '';
  const bytes = typeof payload.downloaded_bytes === 'number' ? payload.downloaded_bytes : 0;
  const prog = i !== null && n !== null ? ` · file ${i}/${n}` : '';
  return { key: `mirror|${id}|${f}|${bytes}`, kind: 'model_mirror_progress', category: 'model', glyph: 'processing', message: `Mirroring ${id}${prog}${f ? ' · ' + f : ''}`, at: now, tick: null, origin: 'session', meta: payload };
}

export function addFrameEvent(history: EventEntry[], e: EventEntry | null, cap = EVENT_CAP): EventEntry[] {
  if (!e || history.some((h) => h.key === e.key)) return history;
  const out = [e, ...history];
  return out.length > cap ? out.slice(0, cap) : out;
}

export function filterEvents(events: EventEntry[], cats: ReadonlySet<EventCategory>, query = ''): EventEntry[] {
  const q = query.trim().toLowerCase();
  return events.filter((e) => (cats.size === 0 || cats.has(e.category)) && (!q || e.message.toLowerCase().includes(q) || e.kind.includes(q)));
}

export function formatClock(at: number | null): string {
  if (at === null) return '—';
  const d = new Date(at);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}
export function formatAge(from: number | null, now: number): string {
  if (from === null) return '—';
  const s = Math.max(0, Math.round((now - from) / 1000));
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  return `${Math.floor(s / 3600)}h ago`;
}
