const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const path = require('path');
(async () => {
  const url = 'file://' + path.resolve('/home/claude/preview/index.html');
  const out = process.argv[2] || '/tmp/claude-0/shots';
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const pg = await ctx.newPage();
  const errs = [], warns = [];
  pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); if (m.type()==='warning') warns.push(m.text()); });
  pg.on('pageerror', e => errs.push('PAGEERROR ' + e.message + '\n' + (e.stack||'').split('\n').slice(0,3).join('\n')));
  await pg.goto(url); await pg.waitForTimeout(1200);
  console.log('ERRORS:', JSON.stringify(errs.filter(e=>!/Failed to load resource/.test(e)), null, 1));
  console.log('resource failures:', errs.filter(e=>/Failed to load resource/.test(e)).length);
  const ids = ['brief','chapters','boardA','boardB','boardC','wordmarks','swarm','type','colour','components','dashboard','worker','motion'];
  for (const id of ids) {
    await pg.evaluate(i => document.getElementById(i).scrollIntoView({block:'start'}), id);
    await pg.waitForTimeout(700);
    await pg.screenshot({ path: `${out}/d_${id}.png` });
  }
  const sw = await pg.evaluate(()=>document.documentElement.scrollWidth - document.documentElement.clientWidth);
  console.log('horizontal overflow px (desktop):', sw);
  await b.close();
})().catch(e => { console.error('FAIL', e); process.exit(1); });
