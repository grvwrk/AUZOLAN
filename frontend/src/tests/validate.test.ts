import { describe, expect, it } from 'vitest';
import { parseDashboardFrame, parseHealth, parseSnapshot } from '../services/adapters/validate';
import { snapshot, worker } from './fixtures';

describe('adapters/validate', () => {
  it('parses a well-formed snapshot', () => {
    const r = parseSnapshot(snapshot());
    expect(r.ok).toBe(true);
    if (r.ok) { expect(r.value.workers.length).toBe(2); expect(r.value.cluster.join_url).toContain('/worker/'); }
  });
  it('drops workers with an unknown status instead of guessing a state', () => {
    const r = parseSnapshot(snapshot([worker('w1', 'ready'), worker('w2', 'teleporting')]));
    expect(r.ok && r.value.workers.map((w) => w.worker_id)).toEqual(['w1']);
  });
  it('tolerates unknown extra keys and missing optional fields', () => {
    const s = snapshot() as Record<string, unknown>; s.surprise = 1; delete s.jobs; delete s.events;
    const r = parseSnapshot(s);
    expect(r.ok && r.value.jobs).toEqual([]);
  });
  it('rejects non-objects and snapshots without a cluster', () => {
    expect(parseSnapshot(null).ok).toBe(false);
    expect(parseSnapshot([]).ok).toBe(false);
    expect(parseSnapshot({ workers: [] }).ok).toBe(false);
  });
  it('parses health and rejects malformed health', () => {
    expect(parseHealth({ ok: true, cluster_id: 'x', lan_ip: '10.0.0.2', auth_required: true }).ok).toBe(true);
    expect(parseHealth({ ok: 'yes' }).ok).toBe(false);
  });
  it('parses dashboard frames and rejects malformed ones', () => {
    expect(parseDashboardFrame(JSON.stringify({ type: 'snapshot', snapshot: snapshot() })).ok).toBe(true);
    expect(parseDashboardFrame('not json').ok).toBe(false);
    expect(parseDashboardFrame(JSON.stringify({ snapshot: snapshot() })).ok).toBe(false);
    expect(parseDashboardFrame(JSON.stringify({ type: 'x', snapshot: 5 })).ok).toBe(false);
  });
});
