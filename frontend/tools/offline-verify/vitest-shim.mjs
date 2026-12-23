// WEAK SUBSTITUTE for Vitest (not installable offline). Implements only the subset of the Vitest API
// used by src/tests (describe/it/expect/beforeEach/afterEach) on top of node:test + node:assert.
// A pass here is NOT a Vitest pass; see docs/TEST_REPORT.md.
import { describe as nd, it as ni, beforeEach as nb, afterEach as na } from 'node:test';
import assert from 'node:assert/strict';
export const describe = nd, it = ni, test = ni, beforeEach = nb, afterEach = na;
function mk(v, neg) {
  const chk = (ok, msg) => { if (neg ? ok : !ok) assert.fail((neg ? 'expected NOT: ' : 'expected: ') + msg); };
  const str = (x) => { try { return JSON.stringify(x); } catch { return String(x); } };
  return {
    toBe: (e) => chk(Object.is(v, e), `${str(v)} to be ${str(e)}`),
    toEqual: (e) => { let ok = true; try { assert.deepStrictEqual(v, e); } catch { ok = false; } chk(ok, `${str(v)} to equal ${str(e)}`); },
    toContain: (e) => chk(typeof v === 'string' ? v.includes(e) : Array.isArray(v) && v.includes(e), `${typeof v === 'string' ? v.slice(0, 200) : str(v)} to contain ${str(e)}`),
    toBeGreaterThan: (e) => chk(v > e, `${str(v)} to be > ${str(e)}`),
    toBeUndefined: () => chk(v === undefined, `${str(v)} to be undefined`),
    toMatch: (re) => chk(re.test(v), `${String(v).slice(0, 200)} to match ${re}`),
    toThrow: () => { let t = false; try { v(); } catch { t = true; } chk(t, 'function to throw'); },
  };
}
export function expect(v) { const o = mk(v, false); o.not = mk(v, true); return o; }
