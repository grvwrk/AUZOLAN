import type { ReactElement } from 'react';
import { Glyph } from '../ui/Glyph';
import { EmptyState } from '../feedback/feedback';
import { CLASS_LABEL, classifyWorker } from '../../features/command/metrics';
import { formatAge, formatClock } from '../../features/command/events';
import type { SwarmView, WorkerView } from '../../types/swarm';
import { NA, backendLabel, fmtNum } from './format';

/** Scope C. Only fields present in backend WorkerInfo (or the labelled demo model). Absent => "—". */
export function Inspector({ worker, mode, now, heartbeatTimeoutS, onClose }: { worker: WorkerView | null; mode: SwarmView['mode']; now: number; heartbeatTimeoutS: number | null; onClose: () => void }): ReactElement {
  if (!worker) return <EmptyState title="No worker selected">Select a worker in the topology or the table to inspect it.</EmptyState>;
  const d = worker.detail;
  const cls = classifyWorker(worker, mode);
  const sim = mode === 'simulation';
  const loading = cls === 'loading' && d?.modelProgress != null;
  return (
    <div className="wpanel" aria-live="polite">
      <div className="big"><Glyph state={worker.state} size={18} /> <span>{worker.label}</span></div>
      <dl>
        <dt>Status</dt><dd>{CLASS_LABEL[cls]}{!sim && <> <span className="raw">({worker.rawStatus})</span></>}</dd>
        <dt>Worker ID</dt><dd>{worker.id}</dd>
        <dt>Device</dt><dd>{d?.deviceLabel ?? NA}</dd>
        <dt>Inference backend</dt><dd>{backendLabel(worker.backend)}</dd>
        <dt>CPU cores</dt><dd>{fmtNum(d?.cores ?? null)}</dd>
        <dt>Memory</dt><dd>{d?.memoryGb == null ? NA : `${d.memoryGb} GB`}</dd>
        <dt>Model</dt><dd>{sim ? NA : d?.modelLoadedId ?? 'none loaded'}{loading && d ? ` · ${Math.round((d.modelProgress ?? 0) * 100)}%` : ''}</dd>
        {d?.modelMessage && <><dt>Model note</dt><dd>{d.modelMessage}</dd></>}
        <dt>Current chunk</dt><dd>{worker.chunk ?? 'idle'}</dd>
        <dt>Speed</dt><dd>{d?.itemsPerSec == null ? NA : `${d.itemsPerSec.toFixed(2)} items/s`}{sim && d?.itemsPerSec != null ? ' (simulated)' : ''}</dd>
        <dt>Adaptive chunk size</dt><dd>{fmtNum(d?.recommendedChunk ?? null)}</dd>
        <dt>Items completed</dt><dd>{fmtNum(d?.itemsCompleted ?? null)}</dd>
        <dt>Chunks done / failed</dt><dd>{fmtNum(d?.chunksCompleted ?? null)} / {fmtNum(d?.chunksFailed ?? null)}</dd>
        <dt>Reconnects</dt><dd>{fmtNum(d?.reconnectCount ?? null)}</dd>
        {sim
          ? <><dt>Heartbeat age</dt><dd>{d?.heartbeatAgeTicks == null ? NA : `${d.heartbeatAgeTicks} ticks (simulated; timeout 4)`}</dd></>
          : <><dt>Last contact</dt><dd>{d?.lastSeenAt == null ? NA : `${formatClock(d.lastSeenAt)} (${formatAge(d.lastSeenAt, now)})`}</dd></>}
      </dl>
      {!sim && <p className="note">Last contact is the coordinator&rsquo;s <code>last_seen_at</code> as of the most recent snapshot. Heartbeats are not broadcast, so this does not tick live{heartbeatTimeoutS ? `; the coordinator disconnects a silent worker after ${heartbeatTimeoutS}s` : ''}.</p>}
      <div><button type="button" className="btn btn-s" onClick={onClose}>Clear selection</button></div>
    </div>
  );
}
