import type { SwarmView, WorkerView } from '../../types/swarm';
import { classifyWorker, type WorkerClass } from './metrics';

export type StatusFilter = 'all' | WorkerClass;
export type SortKey = 'name' | 'status' | 'backend' | 'speed' | 'items' | 'lastSeen';
export type SortDir = 'asc' | 'desc';
export interface TableQuery { query: string; status: StatusFilter; sort: SortKey; dir: SortDir }
export const DEFAULT_QUERY: TableQuery = { query: '', status: 'all', sort: 'name', dir: 'asc' };

const RANK: Record<WorkerClass, number> = { busy: 0, ready: 1, loading: 2, connected: 3, standby: 4, error: 5, disconnected: 6 };

export function matchesQuery(w: WorkerView, q: string): boolean {
  const n = q.trim().toLowerCase();
  if (!n) return true;
  const hay = [w.label, w.id, w.rawStatus, w.backend, w.chunk, w.detail?.deviceLabel, w.detail?.modelLoadedId].filter((x): x is string => typeof x === 'string').join(' ').toLowerCase();
  return n.split(/\s+/).every((t) => hay.includes(t));
}

export function filterWorkers(ws: WorkerView[], mode: SwarmView['mode'], q: Pick<TableQuery, 'query' | 'status'>): WorkerView[] {
  return ws.filter((w) => (q.status === 'all' || classifyWorker(w, mode) === q.status) && matchesQuery(w, q.query));
}

/** Stable, deterministic sort. Missing values (null) always sort last, in both directions; ties break on id. */
export function sortWorkers(ws: WorkerView[], mode: SwarmView['mode'], key: SortKey, dir: SortDir): WorkerView[] {
  const sign = dir === 'asc' ? 1 : -1;
  const val = (w: WorkerView): string | number | null => {
    switch (key) {
      case 'name': return w.label.toLowerCase();
      case 'status': return RANK[classifyWorker(w, mode)];
      case 'backend': return w.backend;
      case 'speed': return w.detail?.itemsPerSec ?? null;
      case 'items': return w.detail?.itemsCompleted ?? null;
      case 'lastSeen': return w.detail?.lastSeenAt ?? null;
    }
  };
  return [...ws].sort((a, b) => {
    const x = val(a), y = val(b);
    if (x === null && y === null) return a.id.localeCompare(b.id);
    if (x === null) return 1;
    if (y === null) return -1;
    const c = typeof x === 'string' && typeof y === 'string' ? x.localeCompare(y) : (x as number) - (y as number);
    return c !== 0 ? c * sign : a.id.localeCompare(b.id);
  });
}

export function visibleWorkers(ws: WorkerView[], mode: SwarmView['mode'], q: TableQuery): WorkerView[] {
  return sortWorkers(filterWorkers(ws, mode, q), mode, q.sort, q.dir);
}
