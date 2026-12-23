import { useMemo, type ReactElement } from 'react';
import { Glyph } from '../ui/Glyph';
import { EmptyState } from '../feedback/feedback';
import { CLASS_LABEL, WORKER_CLASSES, classifyWorker } from '../../features/command/metrics';
import { visibleWorkers, type SortKey, type StatusFilter, type TableQuery } from '../../features/command/workerTable';
import { formatAge } from '../../features/command/events';
import type { SwarmView, WorkerView } from '../../types/swarm';
import { NA, backendLabel, fmtNum } from './format';

const COLS: Array<{ key: SortKey; label: string }> = [
  { key: 'name', label: 'Worker' }, { key: 'status', label: 'Status' }, { key: 'backend', label: 'Backend' },
  { key: 'speed', label: 'Items/s' }, { key: 'items', label: 'Items done' }, { key: 'lastSeen', label: 'Last contact' },
];

/** Scope D. Filtering/sorting is pure (features/command/workerTable.ts); selection state is shared with the topology. */
export function WorkerTable({ workers, mode, query, onQuery, selectedId, onSelect, now }: {
  workers: WorkerView[]; mode: SwarmView['mode']; query: TableQuery; onQuery: (q: TableQuery) => void; selectedId: string | null; onSelect: (id: string) => void; now: number;
}): ReactElement {
  const rows = useMemo(() => visibleWorkers(workers, mode, query), [workers, mode, query]);
  const present = useMemo(() => new Set(workers.map((w) => classifyWorker(w, mode))), [workers, mode]);
  const sortBy = (key: SortKey) => onQuery({ ...query, sort: key, dir: query.sort === key && query.dir === 'asc' ? 'desc' : 'asc' });
  const status = (s: StatusFilter) => onQuery({ ...query, status: s });
  return (
    <div className="cc-table">
      <div className="cc-tools">
        <div className="fld">
          <label htmlFor="worker-search">Search workers</label>
          <input id="worker-search" className="input" type="search" value={query.query} placeholder="Name, id, backend, chunk" onChange={(e) => onQuery({ ...query, query: e.target.value })} />
        </div>
        <div className="filters" role="group" aria-label="Filter by status">
          {(['all', ...WORKER_CLASSES] as StatusFilter[]).filter((s) => s === 'all' || present.has(s) || query.status === s).map((s) => (
            <button key={s} type="button" className="fchip" aria-pressed={query.status === s} onClick={() => status(s)}>{s === 'all' ? 'All' : CLASS_LABEL[s]}</button>
          ))}
        </div>
      </div>
      <p className="lbl" role="status" aria-live="polite">{rows.length} of {workers.length} workers shown</p>
      {rows.length === 0
        ? <EmptyState title={workers.length === 0 ? 'No workers registered' : 'No workers match'}>{workers.length === 0 ? 'Workers appear here once browsers join the coordinator.' : 'Clear the search or status filter to see all workers.'}</EmptyState>
        : (
          <div className="tablewrap">
            <table className="tbl">
              <caption className="sr">Workers, sortable by column</caption>
              <thead>
                <tr>
                  {COLS.map((c) => (
                    <th key={c.key} scope="col" aria-sort={query.sort === c.key ? (query.dir === 'asc' ? 'ascending' : 'descending') : 'none'}>
                      <button type="button" onClick={() => sortBy(c.key)}>{c.label}<span aria-hidden="true">{query.sort === c.key ? (query.dir === 'asc' ? '▲' : '▼') : ''}</span></button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((w) => {
                  const sel = w.id === selectedId; const d = w.detail;
                  return (
                    <tr key={w.id} className={sel ? 'sel-row' : undefined} aria-selected={sel} onClick={() => onSelect(w.id)}>
                      <td><button type="button" className="rowbtn" aria-pressed={sel} onClick={(e) => { e.stopPropagation(); onSelect(w.id); }}>{w.label}</button></td>
                      <td><span className="stc"><Glyph state={w.state} size={14} />{CLASS_LABEL[classifyWorker(w, mode)]}</span></td>
                      <td className="m">{backendLabel(w.backend)}</td>
                      <td className="m">{fmtNum(d?.itemsPerSec ?? null, 2)}</td>
                      <td className="m">{fmtNum(d?.itemsCompleted ?? null)}</td>
                      <td className="m">{mode === 'simulation' ? (d?.heartbeatAgeTicks == null ? NA : `${d.heartbeatAgeTicks} ticks`) : formatAge(d?.lastSeenAt ?? null, now)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
    </div>
  );
}
