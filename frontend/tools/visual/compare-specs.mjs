// Captures each design-system specimen and diffs it against the Phase 01 reference capture.
// Reports raw facts only (dimensions, count of differing pixels); no similarity percentages.
import { createRequire } from 'node:module';
import { alignedDiff } from './aligned-diff.mjs';
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright');
const sharp = require(process.env.SHARP_PATH || 'sharp');
const [base, refDir, outDir] = process.argv.slice(2);
mkdirSync(outDir + '/implementation', { recursive: true }); mkdirSync(outDir + '/diff', { recursive: true });
const NAMES = ['buttons-states', 'buttons-light', 'navigation', 'tabs', 'tooltips', 'select-slider-toggle', 'input-error', 'status-markers', 'worker-node-glyphs', 'metric-readouts', 'progress', 'data-table', 'chunk-grid', 'event-log', null, null, 'provenance'];
const b = await chromium.launch();
const target = +(process.env.GRID_TARGET || 1184); let vw = 1440;
const mk = async (w) => { const c = await b.newContext({ viewport: { width: w, height: 1000 }, deviceScaleFactor: 1, reducedMotion: 'reduce' }); const p = await c.newPage(); await p.goto(base + '/design-system', { waitUntil: 'networkidle' }); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300); return [c, p]; };
let [ctx, p] = await mk(vw);
const gw = await p.evaluate(() => document.querySelector('.spec-grid').getBoundingClientRect().width);
await ctx.close(); vw = Math.round(vw + (target - gw)); [ctx, p] = await mk(vw);
const gw2 = await p.evaluate(() => document.querySelector('.spec-grid').getBoundingClientRect().width);
const specs = p.locator('.spec'); const n = await specs.count(); const rows = [];
for (let i = 0; i < n; i++) {
  const name = NAMES[i] ?? `extra-${i + 1}`; if (!NAMES[i]) continue;
  const idx = String(i + 1).padStart(2, '0'); const refName = readdirSync(refDir).find((f) => f.startsWith(`spec-${idx}-`)); const ref = refName ? `${refDir}/${refName}` : null;
  const file = `${outDir}/implementation/spec-${idx}-${name}.png`;
  await specs.nth(i).screenshot({ path: file });
  const a = await sharp(file).metadata(); const row = { spec: name, impl: `${a.width}x${a.height}` };
  if (ref) {
    const r = await sharp(ref).metadata(); row.ref = `${r.width}x${r.height}`;
    Object.assign(row, await alignedDiff(ref, file, `${outDir}/diff/spec-${idx}-${name}.png`));
    row.sizeMatch = r.width === a.width && r.height === a.height;
  } else row.note = 'no reference file';
  rows.push(row);
}
writeFileSync(`${outDir}/spec-comparison.json`, JSON.stringify({ viewportWidth: vw, gridWidthTarget: target, gridWidthActual: gw2, rows }, null, 1));
console.log(JSON.stringify({ vw, gw2, rows }, null, 1));
await b.close();
