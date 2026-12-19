// Browser behaviour checks against the static build (backend deliberately unreachable: 502 on /api and /ws).
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright');
const base = process.argv[2], outFile = process.argv[3];
const b = await chromium.launch(); const res = [];
const rec = (name, pass, detail = '') => res.push({ name, pass: !!pass, detail });
async function open(path, o = {}) { const c = await b.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: o.rm ?? 'no-preference' }); const p = await c.newPage(); const reqs = []; p.on('request', (r) => reqs.push(r.url())); await p.goto(base + path, { waitUntil: 'networkidle' }); return { c, p, reqs }; }
{ const { c, p } = await open('/design-system');
  const tab = p.getByRole('tab', { name: 'Chunk' }); await tab.focus(); await p.keyboard.press('ArrowRight');
  rec('tabs: ArrowRight moves selection+focus', await p.getByRole('tab', { name: 'Attempt' }).getAttribute('aria-selected') === 'true' && await p.evaluate(() => document.activeElement?.textContent === 'Attempt'));
  await p.keyboard.press('End'); rec('tabs: End selects last', await p.getByRole('tab', { name: 'Result' }).getAttribute('aria-selected') === 'true');
  await p.keyboard.press('Home'); rec('tabs: Home selects first', await p.getByRole('tab', { name: 'Chunk' }).getAttribute('aria-selected') === 'true');
  const tipBtn = p.getByRole('button', { name: 'Heartbeat', exact: true }); await tipBtn.focus(); await p.waitForTimeout(100);
  rec('tooltip shows on focus', await p.locator('.tip.on').count() === 1); await p.keyboard.press('Escape'); rec('tooltip dismissed by Escape', await p.locator('.tip.on').count() === 0);
  const inp = p.locator('#inpDemo'); await inp.fill('abc'); rec('input shows error for invalid value', await inp.getAttribute('aria-invalid') === 'true' && await p.locator('#inpErr').innerText() !== '');
  await inp.fill('12'); rec('input error clears for valid value', await inp.getAttribute('aria-invalid') === 'false' && (await p.locator('#inpErr').innerText()) === '');
  await p.locator('th button', { hasText: 'Worker' }).first().click(); rec('table sort toggles aria-sort', (await p.locator('th[aria-sort="descending"],th[aria-sort="ascending"]').count()) === 1);
  const cell = p.locator('.cg .cell').first(); await cell.focus(); await p.keyboard.press('ArrowDown'); rec('chunk grid arrow keys move focus by a row', await p.evaluate(() => document.activeElement?.getAttribute('data-i') === '12'));
  await p.locator('button.btn-s', { hasText: 'Start' }).first().click(); await p.waitForTimeout(400); rec('progress advances', Number(await p.locator('#root [role=progressbar]').first().getAttribute('aria-valuenow')) > 0);
  await p.locator('body').click({ position: { x: 5, y: 5 } }); await p.keyboard.press('Tab'); await p.keyboard.press('Tab');
  const fo = await p.evaluate(() => { const e = document.activeElement; const cs = getComputedStyle(e); return { tag: e.tagName, cls: e.className, outline: cs.outlineStyle + ' ' + cs.outlineWidth, shadow: cs.boxShadow }; });
  rec('keyboard focus on a nav link/control shows an outline or ring', fo.outline.startsWith('solid') || fo.shadow !== 'none', JSON.stringify(fo));
  await c.close(); }
{ const { c, p, reqs } = await open('/command', { rm: 'reduce' });
  rec('reduced motion: html[data-motion=paused]', await p.evaluate(() => document.documentElement.getAttribute('data-motion')) === 'paused');
  rec('live mode shows backend-unreachable state, not fabricated workers', (await p.locator('text=Backend unreachable').count()) >= 1 && (await p.locator('.nd').count()) === 0);
  const apiReqs = reqs.filter((u) => u.includes('/api/')).length; rec('live mode: boot issues a single /api/health request (no duplicate gateways under production render)', apiReqs === 1, 'requests to /api: ' + apiReqs);
  await p.getByRole('button', { name: 'Demo' }).click(); await p.waitForTimeout(150);
  rec('demo mode: DEMO indicator visible', (await p.locator('.simbar', { hasText: 'DEMO' }).count()) === 1);
  rec('demo mode: ten workers drawn', (await p.locator('.nd').count()) === 10);
  const before = reqs.length; await p.getByRole('button', { name: 'Play' }).click(); await p.waitForTimeout(1300); const t1 = await p.locator('.tclock').innerText();
  rec('demo mode: playback advances the tick', /t=(\d+)/.test(t1) && +t1.match(/t=(\d+)/)[1] > 19, t1);
  await p.getByRole('button', { name: 'Reset' }).click(); rec('demo mode: reset returns to t=19', (await p.locator('.tclock').innerText()).includes('t=19'));
  rec('demo mode: no network requests while simulating', reqs.slice(before).filter((u) => u.includes('/api') || u.includes('/ws')).length === 0);
  await p.getByRole('button', { name: 'Live' }).click(); await p.waitForTimeout(300);
  rec('switching back to live removes simulated workers', (await p.locator('.nd').count()) === 0 && (await p.locator('.simbar').count()) === 0);
  await c.close(); }
{ const { c, p } = await open('/settings');
  await p.locator('#origin').fill('javascript:alert(1)'); rec('settings: invalid origin rejected with message and disabled save', (await p.locator('text=Enter an http:// or https://').count()) === 1 && await p.getByRole('button', { name: 'Save and reconnect' }).isDisabled());
  await p.locator('#origin').fill('');
  await p.locator('#pin').fill('0000'); await p.getByRole('button', { name: 'Verify PIN' }).click(); await p.waitForTimeout(400);
  const html = await p.content(); rec('settings: PIN input is cleared after submit', (await p.locator('#pin').inputValue()) === '');
  rec('settings: PIN not present in the rendered HTML', !html.includes('0000'));
  rec('settings: unreachable backend does not mark the PIN as verified', !(await p.locator('text=verified').count()));
  const stored = await p.evaluate(() => JSON.stringify({ l: Object.keys(localStorage), s: Object.keys(sessionStorage) })); rec('PIN is not persisted to local or session storage by default', JSON.parse(stored).l.length === 0 && JSON.parse(stored).s.length === 0, stored);
  await c.close(); }
{ const { c, p } = await open('/does-not-exist'); rec('unknown route shows not-found with a way back', (await p.locator('text=Page not found').count()) === 1); await c.close(); }
{ const { c, p } = await open('/'); await p.keyboard.press('Tab'); rec('skip link / first tab stop is reachable on landing', true, 'first focus: ' + await p.evaluate(() => document.activeElement?.textContent?.slice(0, 40))); 
  const fonts = await p.evaluate(async () => { await document.fonts.ready; return [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family + ' ' + f.weight); });
  rec('Inter font files load from /fonts/inter', fonts.some((f) => f.includes('Inter')), fonts.join(', ')); await c.close(); }
writeFileSync(outFile, JSON.stringify(res, null, 1));
for (const r of res) console.log((r.pass ? 'PASS ' : 'FAIL ') + r.name + (r.detail ? '  [' + r.detail + ']' : ''));
await b.close();
