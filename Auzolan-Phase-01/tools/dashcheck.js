const { chromium } = require('/opt/node22/lib/node_modules/playwright');
(async()=>{ const b=await chromium.launch(); const pg=await (await b.newContext({viewport:{width:1440,height:900}})).newPage(); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
 await pg.goto('file:///home/claude/preview/index.html'); await pg.waitForTimeout(500); await pg.click('#motionBtn');
 console.log('model', JSON.stringify(await pg.evaluate(()=>window.AUZ.dashModel)));
 for (const t of [10,16,19,30]) { await pg.evaluate(v=>{const s=document.getElementById('dScrub'); s.value=v; s.dispatchEvent(new Event('input'));}, t);
   console.log('t',t, await pg.evaluate(()=>[...document.querySelectorAll('#dOvr div')].map(d=>d.querySelector('span').textContent.trim()+'='+d.querySelector('b').textContent).join(' | '))); }
 await pg.evaluate(()=>{const s=document.getElementById('dScrub'); s.value=19; s.dispatchEvent(new Event('input'));});
 await pg.evaluate(()=>document.getElementById('dashboard').scrollIntoView()); await pg.evaluate(()=>window.scrollBy(0,330)); await pg.waitForTimeout(300);
 await pg.screenshot({path:'/tmp/claude-0/shots/dash_a.png'}); await pg.evaluate(()=>window.scrollBy(0,620)); await pg.waitForTimeout(300); await pg.screenshot({path:'/tmp/claude-0/shots/dash_b.png'});
 console.log('errors',errs); await b.close(); })();
