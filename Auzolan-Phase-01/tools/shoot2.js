const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const out='/tmp/claude-0/shots';
(async()=>{
  const b=await chromium.launch(); const pg=await (await b.newContext({viewport:{width:1440,height:900}})).newPage();
  const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
  await pg.goto('file:///home/claude/preview/index.html'); await pg.waitForTimeout(600);
  await pg.click('#motionBtn'); // still frames for deterministic shots
  await pg.evaluate(()=>document.getElementById('swarm').scrollIntoView());
  for (const i of [1,2,3,4,5,6]) { await pg.click(`#steps li:nth-child(${i+1}) button`); await pg.waitForTimeout(250); const el=await pg.$('.swarm'); await el.screenshot({path:`${out}/sw_${i+1}.png`}); }
  console.log('errors',errs);
  await b.close();
})();
