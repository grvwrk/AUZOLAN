const { chromium } = require('/opt/node22/lib/node_modules/playwright');
(async()=>{
 const b=await chromium.launch();
 for (const w of [390,320]) {
  const ctx=await b.newContext({viewport:{width:w,height:800},reducedMotion:'reduce'}); const pg=await ctx.newPage(); const errs=[];
  pg.on('pageerror',e=>errs.push(e.message));
  await pg.goto('file:///home/claude/preview/index.html'); await pg.waitForTimeout(600);
  const o=await pg.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,motion:document.documentElement.dataset.motion,
   wide:[...document.querySelectorAll('body *')].filter(e=>{const r=e.getBoundingClientRect();return r.right>innerWidth+1&&r.width>0&&!e.closest('.audit-grid,.scroll-x,pre,table')&&getComputedStyle(e).position!=='fixed'}).slice(0,6).map(e=>e.tagName+'.'+e.className)}));
  console.log(w,JSON.stringify(o),errs);
  if(w===390){ await pg.evaluate(()=>document.getElementById('review').scrollIntoView()); await pg.selectOption('#rv1','Keep'); await pg.fill('#rvNotes','x'); await pg.click('#rvCopy'); await pg.waitForTimeout(300); console.log('msg',await pg.textContent('#rvMsg')); await pg.screenshot({path:'/tmp/claude-0/shots/m_review.png',fullPage:false}); }
  await ctx.close();
 }
 await b.close();
})();
