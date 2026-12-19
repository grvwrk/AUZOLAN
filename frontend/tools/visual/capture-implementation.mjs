// Captures Phase 02B screenshots from a static build served at BASE (offline surrogate of vite preview).
// env PLAYWRIGHT_PATH=/opt/node22/lib/node_modules/playwright ; usage: node capture-implementation.mjs <base> <outDir>
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright');
const [base, out] = [process.argv[2], process.argv[3]];
mkdirSync(out, { recursive: true });
const b = await chromium.launch();
const meta = { console: [], overflow: [], shots: {} };
async function page(w, h, path, name, opts = {}) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
  const p = await ctx.newPage();
  p.on('console', (m) => { if (['error', 'warning'].includes(m.type())) meta.console.push({ path, w, type: m.type(), text: m.text().slice(0, 200) }); });
  p.on('pageerror', (e) => meta.console.push({ path, w, type: 'pageerror', text: String(e).slice(0, 200) }));
  await p.goto(base + path, { waitUntil: 'networkidle' });
  if (opts.demo) { await p.getByRole('button', { name: 'Demo' }).click(); await p.waitForTimeout(200); }
  await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
  const ov = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
  if (ov.sw > ov.cw) meta.overflow.push({ path, w, ...ov });
  if (opts.sel) { const el = p.locator(opts.sel).first(); const bb = await el.boundingBox(); await el.screenshot({ path: `${out}/${name}.png` }); meta.shots[name] = { w, bb: bb && { w: Math.round(bb.width), h: Math.round(bb.height) } }; }
  else { await p.screenshot({ path: `${out}/${name}.png`, fullPage: true }); meta.shots[name] = { w }; }
  await ctx.close();
}
for (const w of [360, 768, 1024, 1440]) {
  await page(w, 900, '/', `landing-${w}`);
  await page(w, 900, '/command', `command-live-offline-${w}`);
  await page(w, 900, '/command', `command-demo-${w}`, { demo: true });
  await page(w, 900, '/design-system', `design-system-${w}`);
  await page(w, 900, '/settings', `settings-${w}`);
  await page(w, 900, '/models', `models-devstate-${w}`);
}
// Lab-equivalent viewport: lab content width was 1182 (hero) -> hero element at a 1182px viewport.
await page(1182, 900, '/', 'hero-b-desktop', { sel: '.hB' });
await page(390, 900, '/', 'hero-b-mobile390', { sel: '.hB' });
writeFileSync(`${out}/implementation-meta.json`, JSON.stringify(meta, null, 1));
await b.close();
console.log(JSON.stringify({ console: meta.console, overflow: meta.overflow }, null, 1));
