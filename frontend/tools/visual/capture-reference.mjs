// Captures reference screenshots of the approved Phase 01 Visual Lab (read-only: file:// load).
// Usage: node capture-reference.mjs <path-to-Auzolan-Phase-01/preview/index.html> <out-dir>
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import fs from 'node:fs';
import path from 'node:path';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright');
const [,, labIndex, outDir] = process.argv;
fs.mkdirSync(outDir, { recursive: true });
const slug = (s) => s.toLowerCase().replace(/<[^>]+>/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
const page = await ctx.newPage();
await page.goto(pathToFileURL(path.resolve(labIndex)).href);
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(800);
const meta = { viewport: '1440x900', dpr: 1, reducedMotion: 'reduce', items: {} };
async function shot(name, locator) {
  await locator.scrollIntoViewIfNeeded();
  await page.waitForTimeout(250);
  const box = await locator.boundingBox();
  await locator.screenshot({ path: path.join(outDir, name + '.png') });
  meta.items[name] = { width: Math.round(box.width), height: Math.round(box.height) };
}
await shot('hero-b-desktop', page.locator('#boardB .vp[data-vp=desktop]'));
await shot('dash-desktop', page.locator('#dashVp'));
await shot('topology-dash-default', page.locator('#dTopo'));
const specs = page.locator('#components .spec');
const n = await specs.count();
for (let i = 0; i < n; i++) {
  const h = await specs.nth(i).locator('h3').first().innerText();
  await shot('spec-' + String(i + 1).padStart(2, '0') + '-' + slug(h.split('\n')[0]), specs.nth(i));
}
// mobile toggles (the lab's own 390px viewport emulation)
await page.locator('#boardB [data-vp=mobile]').first().click(); await page.waitForTimeout(300);
await shot('hero-b-mobile390', page.locator('#boardB .vp[data-vp=mobile]'));
await page.locator('[data-for=dash] [data-vp=mobile]').click(); await page.waitForTimeout(400);
await shot('dash-mobile390', page.locator('#dashVp'));
fs.writeFileSync(path.join(outDir, 'reference-meta.json'), JSON.stringify(meta, null, 2));
console.log(JSON.stringify(meta, null, 2));
await browser.close();
