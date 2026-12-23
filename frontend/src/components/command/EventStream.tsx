import { useMemo, useState, type ReactElement } from 'react';
import { Glyph } from '../ui/Glyph';
import { EmptyState } from '../feedback/feedback';
import { CATEGORY_LABEL, EVENT_CATEGORIES, filterEvents, formatClock } from '../../features/command/events';
import type { EventCategory, EventEntry, SwarmView } from '../../types/swarm';

/** Scope F. Shows coordinator events only. History is bounded and lives in this browser session; it is not a persisted record. */
export function EventStream({ events, mode, hasData }: { events: EventEntry[]; mode: SwarmView['mode']; hasData: boolean }): ReactElement {
  const [cats, setCats] = useState<ReadonlySet<EventCategory>>(new Set());
  const shown = useMemo(() => filterEvents(events, cats), [events, cats]);
  const toggle = (c: EventCategory) => setCats((s) => { const n = new Set(s); if (n.has(c)) n.delete(c); else n.add(c); return n; });
  return (
    <div className="cc-events">
      <div className="filters" role="group" aria-label="Filter events by category">
        <button type="button" className="fchip" aria-pressed={cats.size === 0} onClick={() => setCats(new Set())}>All</button>
        {EVENT_CATEGORIES.map((c) => <button key={c} type="button" className="fchip" aria-pressed={cats.has(c)} onClick={() => toggle(c)}>{CATEGORY_LABEL[c]}</button>)}
      </div>
      {shown.length === 0
        ? <EmptyState title={!hasData ? 'No event data yet' : events.length === 0 ? 'No events reported' : 'No events match the filter'}>{!hasData ? 'Events appear once the coordinator connection is established.' : events.length === 0 ? 'The coordinator has not logged any events yet.' : 'Choose All to see every category.'}</EmptyState>
        : (
          <ol className="log" aria-label="Event stream, newest first">
            {shown.map((e) => (
              <li key={e.key} className="row">
                <span className="t">{mode === 'simulation' ? `t=${e.tick ?? 0}` : formatClock(e.at)}</span>
                <span className="q" title={e.origin === 'coordinator-buffer' ? 'From the coordinator\u2019s recent-events buffer when this page connected' : e.origin === 'session' ? 'Observed while this page was connected' : 'Simulated'}>{e.origin === 'coordinator-buffer' ? 'buffer' : e.origin === 'session' ? 'session' : 'sim'}</span>
                <span aria-hidden="true"><Glyph state={e.glyph} size={14} /></span>
                <span className="ty">{CATEGORY_LABEL[e.category]}</span>
                <span className="pl">{e.message}</span>
              </li>
            ))}
          </ol>
        )}
      <p className="note">
        {mode === 'simulation'
          ? 'Simulated events from the deterministic demonstration model. Not coordinator data.'
          : `Session-only history: newest ${events.length} of at most 200 events seen since this page connected. "buffer" rows were in the coordinator\u2019s in-memory log (last 40) at connection time; "session" rows arrived while connected. Events missed while disconnected, or older than that log, cannot be recovered, and the coordinator\u2019s log is not persisted across its restarts.`}
      </p>
    </div>
  );
}
