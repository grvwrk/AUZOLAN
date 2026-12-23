import type { ReactElement } from 'react';
import type { JobSummary } from '../../types/contracts';
import type { SwarmView } from '../../types/swarm';
import { Glyph } from '../ui/Glyph';
import { EmptyState } from '../feedback/feedback';
import { jobProgress, jobThroughput } from '../../features/command/metrics';
import { jobGlyph } from '../../features/status';
import { NA, fmtNum, pct } from './format';

/** Scope E. Read-only: no submit, cancel or other mutation controls exist here (the backend has no cancel endpoint either). */
export function Workload({ jobs, mode }: { jobs: JobSummary[]; mode: SwarmView['mode'] }): ReactElement {
  if (jobs.length === 0) return <EmptyState title="No jobs listed">The coordinator reports no jobs. Jobs created elsewhere appear here automatically.</EmptyState>;
  return (
    <div className="tablewrap">
      <table className="tbl cc-jobs">
        <caption className="sr">Jobs reported by the coordinator</caption>
        <thead><tr><th scope="col"><span className="th">Job</span></th><th scope="col"><span className="th">Status</span></th><th scope="col"><span className="th">Progress</span></th><th scope="col"><span className="th">Done / total</span></th><th scope="col"><span className="th">Pending</span></th><th scope="col"><span className="th">In flight</span></th><th scope="col"><span className="th">Items/s</span></th><th scope="col"><span className="th">Retry</span></th></tr></thead>
        <tbody>
          {jobs.map((j) => {
            const p = jobProgress(j); const tp = jobThroughput(j);
            return (
              <tr key={j.job_id}>
                <td>{j.name || j.job_id}<span className="sub">{j.mode}{p.open ? ' · stream open' : ''}</span></td>
                <td><span className="stc"><Glyph state={jobGlyph(j.status)} size={14} />{j.status}</span></td>
                <td>
                  <div className={`bar${j.status === 'completed' ? ' done' : ''}`} role="progressbar" aria-label={`${j.name} progress`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={p.fraction === null ? undefined : Math.round(p.fraction * 100)} aria-valuetext={p.fraction === null ? 'No items yet' : pct(p.fraction)}>
                    <i style={{ ['--w' as string]: `${Math.round((p.fraction ?? 0) * 100)}%` }} />
                  </div>
                  <span className="sub">{pct(p.fraction)}{p.open ? ' of items received so far' : ''}</span>
                </td>
                <td className="m">{p.completed} / {p.total}</td>
                <td className="m">{p.pending}</td>
                <td className="m">{fmtNum(p.inFlightChunks)} chunk{p.inFlightChunks === 1 ? '' : 's'}</td>
                <td className="m">{tp === null ? NA : tp.toFixed(2)}</td>
                <td className="m">{j.requeued_chunks} requeued · {j.timed_out_attempts} timed out · {j.failed_attempts} failed{p.retryChunks ? ` · ${p.retryChunks} waiting` : ''}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="note">{mode === 'simulation' ? 'Simulated job; one tick is treated as one second.' : 'The coordinator persists jobs, so this list can include jobs from earlier runs.'} Progress is completed items over total items the coordinator holds for the job.</p>
    </div>
  );
}
