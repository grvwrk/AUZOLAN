import type { ApiError, Result } from '../../types/contracts';
import { err, ok } from '../../types/contracts';

export interface HttpConfig {
  /** Backend origin. Empty string = same origin (the Vite dev proxy). */
  origin: () => string;
  /** Organizer PIN or '' when none. Sent as X-Auzolan-Pin (backend/app/main.py:require_organizer_pin). */
  pin: () => string;
  onUnauthorized?: () => void;
  fetchImpl?: typeof fetch;
  defaultTimeoutMs?: number;
}

export interface RequestOptions {
  method?: 'GET' | 'POST';
  body?: unknown;
  signal?: AbortSignal;
  timeoutMs?: number;
  /** Mutating organizer endpoints need the PIN header; reads are public on this backend. */
  auth?: boolean;
}

/** FastAPI `detail` may be a string or a validation array (docs/BACKEND_API_CONTRACT.md §8). */
export function normaliseDetail(body: unknown, fallback: string): string {
  if (body && typeof body === 'object' && 'detail' in body) {
    const d = (body as { detail: unknown }).detail;
    if (typeof d === 'string') return d;
    if (Array.isArray(d)) {
      return d.map((x) => (x && typeof x === 'object' && 'msg' in x ? String((x as { msg: unknown }).msg) : String(x))).join('; ');
    }
  }
  return fallback;
}

export function createHttpClient(cfg: HttpConfig) {
  const f = cfg.fetchImpl ?? ((...a: Parameters<typeof fetch>) => fetch(...a));
  return {
    url(path: string): string { return cfg.origin().replace(/\/$/, '') + path; },
    async request<T>(path: string, parse: (v: unknown) => Result<T>, opts: RequestOptions = {}): Promise<Result<T>> {
      const ctrl = new AbortController();
      let timedOut = false;
      const timer = setTimeout(() => { timedOut = true; ctrl.abort(); }, opts.timeoutMs ?? cfg.defaultTimeoutMs ?? 10_000);
      const onAbort = () => ctrl.abort();
      opts.signal?.addEventListener('abort', onAbort);
      try {
        const headers: Record<string, string> = { Accept: 'application/json' };
        if (opts.body !== undefined) headers['Content-Type'] = 'application/json';
        const pin = cfg.pin();
        if (opts.auth && pin) headers['X-Auzolan-Pin'] = pin;
        const res = await f(this.url(path), {
          method: opts.method ?? 'GET',
          headers,
          body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
          signal: ctrl.signal,
        });
        let json: unknown = null;
        const text = await res.text();
        if (text) { try { json = JSON.parse(text); } catch { json = undefined; } }
        if (res.status === 401) {
          cfg.onUnauthorized?.();
          return err<ApiError>({ kind: 'auth', status: 401, message: normaliseDetail(json, 'Invalid or missing organizer PIN') });
        }
        if (!res.ok) return err<ApiError>({ kind: 'http', status: res.status, message: normaliseDetail(json, `HTTP ${res.status}`) });
        if (json === undefined || json === null) return err<ApiError>({ kind: 'malformed', status: res.status, message: 'Response was not valid JSON' });
        return parse(json);
      } catch (e) {
        if (timedOut) return err<ApiError>({ kind: 'timeout', message: 'The coordinator did not respond in time' });
        if (opts.signal?.aborted) return err<ApiError>({ kind: 'aborted', message: 'Request cancelled' });
        return err<ApiError>({ kind: 'network', message: e instanceof Error ? e.message : 'Network error' });
      } finally {
        clearTimeout(timer);
        opts.signal?.removeEventListener('abort', onAbort);
      }
    },
  };
}
export type HttpClient = ReturnType<typeof createHttpClient>;
export { ok };
