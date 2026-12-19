import type { Health, Result, Snapshot } from '../../types/contracts';
import { parseHealth, parseSnapshot } from '../adapters/validate';
import type { HttpClient } from './http';

// Only read-only endpoints are implemented in Phase 02B (docs/BACKEND_API_CONTRACT.md §2).
// Mutating calls (cluster reset, model, jobs, benchmarks) are deliberately NOT wrapped yet.
export const readApi = (http: HttpClient) => ({
  health: (signal?: AbortSignal): Promise<Result<Health>> => http.request('/api/health', parseHealth, { signal }),
  /** Verifies the organizer PIN: 200 {"ok":true} or 401. */
  verifyAuth: (signal?: AbortSignal): Promise<Result<boolean>> =>
    http.request('/api/auth/verify', (v) => ({ ok: true, value: !!v && typeof v === 'object' && (v as { ok?: unknown }).ok === true }), { signal, auth: true }),
  cluster: (signal?: AbortSignal): Promise<Result<Snapshot>> => http.request('/api/cluster', parseSnapshot, { signal }),
  /** The QR PNG; used as an <img src>. */
  qrUrl: (): string => http.url('/api/cluster/qr'),
});
export type ReadApi = ReturnType<typeof readApi>;
