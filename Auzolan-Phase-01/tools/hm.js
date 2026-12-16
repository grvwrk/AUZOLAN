const { chromium } = require('/opt/node22/lib/node_modules/playwright');
(async()=>{const b=await chromium.launch();const pg=await (await b.newContext({viewport:{width:1440,height:1000}})).newPage();
await pg.goto('file:///home/claude/preview/index.html');await pg.waitForTimeout(600);
for(const k of ['A','B','C']){const sec=pg.locator('[aria-label="Direction '+k+' viewport"]');await sec.locator('button[data-vp=mobile]').click();await pg.waitForTimeout(400);
 const st=sec.locator('xpath=ancestor::*[contains(@class,"in") or self::section][1]');
 await sec.scrollIntoViewIfNeeded();await pg.waitForTimeout(300);
 const el=await pg.locator('.vp[data-vp=mobile]').nth(['A','B','C'].indexOf(k));
 await el.screenshot({path:'/tmp/claude-0/shots/hm_'+k+'.png'});}
await b.close()})();
