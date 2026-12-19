// Captures the migrated topology (demo mode, tick 19, W05 selected as in the lab default) at the
// reference size and diffs against the Phase 01 capture. usage: node capture-topology.mjs base ref outDir
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { alignedDiff } from './aligned-diff.mjs';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright');
const [base, ref, out] = process.argv.slice(2);
mkdirSync(out + '/implementation', { recursive: true }); mkdirSync(out + '/diff', { recursive: true });
const b = await chromium.launch(); const c = await b.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' }); const p = await c.newPage();
await p.goto(base + '/command', { waitUntil: 'networkidle' });
await p.getByRole('button', { name: 'Demo' }).click(); await p.waitForTimeout(200);
await p.getByRole('button', { name: /^W05,/ }).click();
await p.evaluate(() => document.fonts.ready);
const svg = p.locator('svg.topo').first();
await svg.evaluate((e) => { e.style.width = '559px'; e.style.height = '377px'; });
const file = `${out}/implementation/topology-demo-t19.png`; await svg.screenshot({ path: file });
console.log(JSON.stringify(await alignedDiff(ref, file, `${out}/diff/topology-demo-t19.png`)));
await b.close();
