import type { ReactElement } from 'react';
import type { ClusterMetrics, Metric } from '../../features/command/metrics';
import { fmtMetric, srcLabel } from './format';

interface Cell { label: string; m: Metric; digits?: number; unit?: string; of?: Metric }

/** Scope A. Missing data renders as "—" with the reason in the accessible name; it is never rendered as 0. */
export function Overview({ metrics: m }: { metrics: ClusterMetrics }): ReactElement {
  const cells: Cell[] = [
    { label: 'Registered workers', m: m.registered },
    { label: 'Connected now', m: m.connected },
    { label: 'Ready', m: m.ready },
    { label: 'Busy', m: m.busy },
    { label: 'Standby', m: m.standby },
    { label: 'Disconnected', m: m.disconnected },
    { label: 'Active jobs', m: m.activeJobs },
    { label: 'Items completed', m: m.completedItems },
    { label: 'Queue depth (items)', m: m.queueDepth },
    { label: 'Throughput', m: m.throughput, digits: 2, unit: 'items/s' },
    { label: 'Model ready', m: m.modelReady, of: m.modelOf },
    { label: 'Requeued chunks', m: m.requeuedChunks },
    { label: 'Timed-out attempts', m: m.timedOutAttempts },
    { label: 'Failed attempts', m: m.failedAttempts },
  ];
  return (
    <div className="ovr cc-ovr" role="list" aria-label="Cluster overview">
      {cells.map((c) => {
        const na = c.m.value === null;
        const value = c.of ? (na ? '—' : `${fmtMetric(c.m)}/${fmtMetric(c.of)}`) : fmtMetric(c.m, c.digits);
        const name = `${c.label}: ${na ? 'unavailable' + (c.m.note ? ` (${c.m.note})` : '') : value + (c.unit ? ' ' + c.unit : '')}`;
        return (
          <div key={c.label} role="listitem" aria-label={name} title={c.m.note} className={na ? 'na' : undefined}>
            <b>{value}{c.unit && !na && <small>{c.unit}</small>}</b>
            <span>{c.label}</span>
            <em className={`src src-${c.m.source}`}>{srcLabel(c.m.source)}</em>
          </div>
        );
      })}
    </div>
  );
}
