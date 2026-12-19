import { describe, expect, it } from 'vitest';
import { authStore, clearPin, getPin, markAuth, setPin } from '../features/authentication/auth';
import { jobGlyph, workerGlyph } from '../features/status';
import { WORKER_STATUSES } from '../types/contracts';
import { isValidOrigin, wsUrl } from '../features/connection/backendConfig';

describe('authentication state', () => {
  it('keeps the PIN in memory, flags presence, and clears completely', () => {
    clearPin(); setPin(' 4321 ', false);
    expect(getPin()).toBe('4321'); expect(authStore.getState().pinPresent).toBe(true);
    markAuth('verified'); expect(authStore.getState().status).toBe('verified');
    clearPin(); expect(getPin()).toBe(''); expect(authStore.getState().pinPresent).toBe(false); expect(authStore.getState().status).toBe('required');
  });
  it('never writes the PIN to the auth store state', () => {
    setPin('9999', false); expect(JSON.stringify(authStore.getState())).not.toContain('9999'); clearPin();
  });
  it('does not persist by default (remember is opt-in)', () => {
    const store: Record<string, string> = {}; Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, value: { getItem: (k: string) => store[k] ?? null, setItem: (k: string, v: string) => { store[k] = v; }, removeItem: (k: string) => { delete store[k]; } } });
    setPin('5555'); expect(Object.keys(store).length).toBe(0); setPin('5555', true); expect(store.auzolan_pin).toBe('5555'); clearPin(); expect(Object.keys(store).length).toBe(0);
    Reflect.deleteProperty(globalThis, 'sessionStorage');
  });
  it('works when sessionStorage is unavailable (memory only)', () => { expect(() => { setPin('1', true); clearPin(); }).not.toThrow(); });
});
describe('status mapping', () => {
  it('maps every backend worker status to a glyph state', () => {
    for (const s of WORKER_STATUSES) expect(typeof workerGlyph(s)).toBe('string');
    expect(workerGlyph('disconnected')).toBe('disconnected'); expect(workerGlyph('error')).toBe('failure'); expect(workerGlyph('standby')).toBe('standby');
    expect(jobGlyph('completed')).toBe('completed');
  });
});
describe('backend config', () => {
  it('validates origins and derives ws URLs matching the page scheme', () => {
    expect(isValidOrigin('')).toBe(true); expect(isValidOrigin('http://192.168.1.5:8000')).toBe(true);
    expect(isValidOrigin('javascript:alert(1)')).toBe(false); expect(isValidOrigin('http://u:p@host')).toBe(false); expect(isValidOrigin('nope')).toBe(false);
    expect(wsUrl('/ws/dashboard', '', { protocol: 'https:', host: 'localhost:5173' })).toBe('wss://localhost:5173/ws/dashboard');
    expect(wsUrl('/ws/dashboard', 'https://c:8443', { protocol: 'http:', host: 'x' })).toBe('wss://c:8443/ws/dashboard');
  });
});
