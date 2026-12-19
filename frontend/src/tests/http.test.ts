import { describe, expect, it } from 'vitest';
import { createHttpClient, normaliseDetail } from '../services/api/http';
import { readApi } from '../services/api/endpoints';
import { snapshot } from './fixtures';

const resp = (status: number, body: unknown) => new Response(typeof body === 'string' ? body : JSON.stringify(body), { status });
function client(fetchImpl: typeof fetch, pin = '', opts: { onUnauthorized?: () => void; timeout?: number } = {}) {
  return createHttpClient({ origin: () => 'http://coord:8000', pin: () => pin, fetchImpl, onUnauthorized: opts.onUnauthorized, defaultTimeoutMs: opts.timeout });
}

describe('services/api/http', () => {
  it('returns parsed data on success and builds URLs from the configured origin', async () => {
    let seen = '';
    const c = client((async (u: string) => { seen = String(u); return resp(200, snapshot()); }) as unknown as typeof fetch);
    const r = await readApi(c).cluster();
    expect(r.ok).toBe(true); expect(seen).toBe('http://coord:8000/api/cluster');
  });
  it('sends the PIN header only when auth is requested and never in the URL', async () => {
    const calls: Array<{ url: string; headers: Record<string, string> }> = [];
    const f = (async (u: string, init: RequestInit) => { calls.push({ url: String(u), headers: init.headers as Record<string, string> }); return resp(200, { ok: true }); }) as unknown as typeof fetch;
    const c = client(f, '1234');
    await readApi(c).health(); await readApi(c).verifyAuth();
    expect(calls[0]!.headers['X-Auzolan-Pin']).toBeUndefined();
    expect(calls[1]!.headers['X-Auzolan-Pin']).toBe('1234');
    expect(calls.every((x) => !x.url.includes('1234'))).toBe(true);
  });
  it('maps 401 to an auth error and notifies once', async () => {
    let n = 0;
    const c = client((async () => resp(401, { detail: 'Invalid PIN' })) as unknown as typeof fetch, 'x', { onUnauthorized: () => { n++; } });
    const r = await readApi(c).verifyAuth();
    expect(!r.ok && r.error.kind).toBe('auth'); expect(n).toBe(1);
  });
  it('maps other HTTP errors, using FastAPI detail strings and validation arrays', async () => {
    const c = client((async () => resp(422, { detail: [{ msg: 'field required' }, { msg: 'bad' }] })) as unknown as typeof fetch);
    const r = await readApi(c).cluster();
    expect(!r.ok && r.error.kind === 'http' && r.error.message).toBe('field required; bad');
    expect(normaliseDetail({ detail: 'nope' }, 'f')).toBe('nope'); expect(normaliseDetail(null, 'fb')).toBe('fb');
  });
  it('reports malformed JSON and malformed shapes without throwing', async () => {
    expect((await readApi(client((async () => resp(200, '<html>')) as unknown as typeof fetch)).cluster()).ok).toBe(false);
    const r = await readApi(client((async () => resp(200, { nope: 1 })) as unknown as typeof fetch)).cluster();
    expect(!r.ok && r.error.kind).toBe('malformed');
  });
  it('reports an unavailable backend as a network error', async () => {
    const r = await readApi(client((async () => { throw new TypeError('Failed to fetch'); }) as unknown as typeof fetch)).health();
    expect(!r.ok && r.error.kind).toBe('network');
  });
  it('times out and supports caller cancellation', async () => {
    const hang = ((_u: string, init: RequestInit) => new Promise((_res, rej) => { init.signal?.addEventListener('abort', () => rej(new Error('aborted'))); })) as unknown as typeof fetch;
    const t = await readApi(client(hang, '', { timeout: 20 })).health();
    expect(!t.ok && t.error.kind).toBe('timeout');
    const ac = new AbortController(); const p = readApi(client(hang, '', { timeout: 5000 })).health(ac.signal); ac.abort();
    const a = await p; expect(!a.ok && a.error.kind).toBe('aborted');
  });
  it('exposes no mutating endpoint wrappers in Phase 02B', () => {
    const api = readApi(client((async () => resp(200, {})) as unknown as typeof fetch));
    expect(Object.keys(api).sort()).toEqual(['cluster', 'health', 'qrUrl', 'verifyAuth']);
  });
});
