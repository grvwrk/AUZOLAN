const { chromium } = require('/opt/node22/lib/node_modules/playwright');
let pass=0, fail=0; const F=[];
function ok(c,m){ if(c){pass++;} else {fail++; F.push(m);} console.log((c?'PASS ':'FAIL ')+m); }
(async()=>{
 const b=await chromium.launch();
 const ctx=await b.newContext({viewport:{width:1440,height:900}}); const pg=await ctx.newPage(); const errs=[];
 pg.on('pageerror',e=>errs.push(e.message)); pg.on('console',m=>{ if(m.type()==='error'&&!/Failed to load resource/.test(m.text())) errs.push(m.text()); });
 await pg.goto('file:///home/claude/preview/index.html'); await pg.waitForTimeout(700);
 // palette
 await pg.keyboard.press('Control+k'); ok(await pg.evaluate(()=>document.getElementById('palBack').classList.contains('on')),'palette opens with Ctrl+K');
 await pg.keyboard.type('colour'); await pg.keyboard.press('Enter'); await pg.waitForTimeout(400);
 ok((await pg.evaluate(()=>location.hash))==='#colour','palette Enter navigates to #colour');
 ok(!(await pg.evaluate(()=>document.getElementById('palBack').classList.contains('on'))),'palette closes after run');
 await pg.keyboard.press('Control+k'); await pg.keyboard.press('Escape'); ok(!(await pg.evaluate(()=>document.getElementById('palBack').classList.contains('on'))),'palette closes with Esc');
 // motion toggle
 await pg.click('#motionBtn'); ok((await pg.getAttribute('html','data-motion'))==='paused','Pause motion sets data-motion=paused');
 ok(await pg.evaluate(()=>document.getElementById('swPlay').disabled),'swarm auto-play disabled while paused');
 await pg.click('#motionBtn'); ok((await pg.getAttribute('html','data-motion'))==='on','Resume motion restores');
 await pg.click('#motionBtn');
 // swarm
 await pg.evaluate(()=>document.getElementById('swarm').scrollIntoView());
 await pg.click('#swNext'); await pg.click('#swNext'); ok((await pg.textContent('#swarmCap h3')).startsWith('3.'),'swarm Next advances to state 3');
 await pg.focus('#swarmCanvas'); await pg.keyboard.press('ArrowRight'); ok((await pg.textContent('#swarmCap h3')).startsWith('4.'),'swarm ArrowRight on canvas advances');
 await pg.click('#swReset'); ok((await pg.textContent('#swarmCap h3')).startsWith('1.'),'swarm Restart');
 // typography tabs
 await pg.click('#typeTabs button[data-k="B"]'); ok(await pg.evaluate(()=>document.getElementById('typoBoard').classList.contains('dirB')),'type tab B applies dirB');
 ok((await pg.textContent('#typeStat')).includes('Fallbacks in use'),'type status discloses fallbacks');
 // wordmark
 await pg.click('#wordmarks [data-g="light"]'); ok(await pg.evaluate(()=>[...document.querySelectorAll('#wmGrid .wm')].every(e=>e.classList.contains('light'))),'wordmark Light applies to all');
 // contrast
 await pg.click('#bgSeg button[data-bg="#F4F4F0"]'); const row=await pg.evaluate(()=>{const r=[...document.querySelectorAll('#auditBody tr')].find(t=>t.cells[0].textContent==='Signal lime'); return r.cells[3].textContent+'|'+r.cells[4].textContent;});
 ok(row.startsWith('1.10')&&row.includes('fail'),'audit: lime on porcelain = 1.10:1 and fails ('+row+')');
 await pg.click('#bgSeg button[data-bg="#08090B"]'); const row2=await pg.evaluate(()=>{const r=[...document.querySelectorAll('#auditBody tr')].find(t=>t.cells[0].textContent==='Titanium'); return r.cells[3].textContent;}); ok(row2.startsWith('6.70'),'audit: titanium on carbon = 6.70:1 ('+row2+')');
 // colour-vision
 await pg.click('#cbSeg button[data-f="deutan"]'); ok((await pg.evaluate(()=>document.querySelector('.cb-wrap').style.filter)).includes('f-deutan'),'colour-vision filter applies');
 // components
 await pg.evaluate(()=>document.getElementById('components').scrollIntoView());
 await pg.click('#loadBtn'); ok(await pg.evaluate(()=>document.getElementById('loadBtn').classList.contains('is-loading')),'live button enters loading'); await pg.waitForTimeout(1500);
 ok(await pg.evaluate(()=>document.getElementById('loadBtn').classList.contains('is-error')),'live button then shows error');
 await pg.click('#loadBtn'); await pg.waitForTimeout(1500); ok(!(await pg.evaluate(()=>document.getElementById('loadBtn').classList.contains('is-error'))),'retry succeeds');
 await pg.focus('#tb1'); await pg.keyboard.press('ArrowRight'); ok((await pg.getAttribute('#tb2','aria-selected'))==='true','tabs ArrowRight selects next');
 await pg.keyboard.press('End'); ok((await pg.getAttribute('#tb3','aria-selected'))==='true','tabs End selects last');
 await pg.fill('#inpDemo','abc'); ok((await pg.getAttribute('#inpDemo','aria-invalid'))==='true'&&!(await pg.evaluate(()=>document.getElementById('inpErr').hidden)),'input error state shown');
 await pg.fill('#inpDemo','12'); ok((await pg.getAttribute('#inpDemo','aria-invalid'))==='false','input valid clears error');
 await pg.click('#tblDemo th button[data-c="5"]'); ok((await pg.getAttribute('#tblDemo th:nth-child(6)','aria-sort'))==='ascending','table sort sets aria-sort');
 await pg.click('#cgDemo .cell[data-i="9"]'); ok((await pg.textContent('#cgRead')).includes('c009'),'chunk cell inspect readout');
 await pg.click('#logAdd'); ok((await pg.evaluate(()=>document.querySelectorAll('#logDemo .row').length))===5,'log appends event');
 await pg.click('#logFilters [data-f="timeout"]'); ok((await pg.evaluate(()=>document.querySelectorAll('#logDemo .row').length))<=2,'log filter works');
 await pg.click('#pgStart'); await pg.waitForTimeout(600); ok(+(await pg.getAttribute('#pgBar','aria-valuenow'))>0,'progress advances'); await pg.click('#pgFail'); ok((await pg.textContent('#pgTxt')).includes('stalled'),'progress failure state');
 await pg.click('#metricStep'); ok((await pg.textContent('#metricsDemo')).includes('tick 1'),'metrics tick');
 // tooltip keyboard
 await pg.focus('.tip-host button'); await pg.waitForTimeout(100); ok(await pg.evaluate(()=>document.querySelector('.tip').classList.contains('on')),'tooltip shows on focus'); await pg.keyboard.press('Escape'); ok(!(await pg.evaluate(()=>document.querySelector('.tip').classList.contains('on'))),'tooltip Esc dismisses');
 // dashboard
 await pg.evaluate(()=>document.getElementById('dashboard').scrollIntoView());
 await pg.click('#dJump'); ok((await pg.textContent('#dClock'))==='t=19','dashboard jump to failure');
 await pg.click('#dRecOnly'); const rows=await pg.evaluate(()=>[...document.querySelectorAll('#dLog .ty')].map(e=>e.textContent)); ok(rows.length>0&&rows.every(t=>['timeout','requeue','discard','warn','disconnect','rejoin'].includes(t)),'recovery-only filter ('+[...new Set(rows)].join(',')+')');
 await pg.click('#dTopo .nd[data-w="2"]'); ok((await pg.textContent('#dWorker')).includes('W03'),'topology node select updates panel');
 const m=await pg.evaluate(()=>window.AUZ.dashModel); ok(m.fullDone>m.cleanDone-1 && m.singleDone/m.fullDone>5,'benchmark derived from model ('+JSON.stringify(m)+')');
 // dashboard mobile
 await pg.click('[data-for="dash"] [data-vp="mobile"]'); await pg.waitForTimeout(500); const dw=await pg.evaluate(()=>document.getElementById('dashVp').getBoundingClientRect().width); ok(dw<=392,'dashboard mobile viewport width '+Math.round(dw));
 // phones
 await pg.evaluate(()=>document.getElementById('worker').scrollIntoView());
 ok(await pg.evaluate(()=>document.getElementById('p1go').disabled),'consent Continue disabled until agreed'); await pg.check('#p1ck'); ok(!(await pg.evaluate(()=>document.getElementById('p1go').disabled)),'consent enables Continue');
 await pg.click('#p1go'); await pg.waitForTimeout(1300); ok((await pg.textContent('#phones')).includes('WebGPU available'),'capability result (gpu)');
 await pg.selectOption('#devSel','none'); await pg.check('#p1ck'); await pg.click('#p1go'); await pg.waitForTimeout(1300); ok((await pg.textContent('#phones')).includes('Not supported'),'capability blocked for unsupported');
 await pg.click('#p2st'); await pg.click('#p2go'); await pg.waitForTimeout(2600); ok((await pg.textContent('#phones')).includes('Download stalled'),'model download stall'); await pg.click('#p2retry'); ok(true,'retry control present');
 await pg.click('#p3stop'); ok((await pg.textContent('#phones')).includes('Stopped by you'),'worker Stop works'); ok((await pg.textContent('#phones')).includes('Thanks for contributing'),'summary phone reflects stop'); await pg.click('#p3resume'); ok((await pg.textContent('#phones')).includes('Working on chunk'),'Resume works');
 // motion lab
 await pg.evaluate(()=>document.getElementById('motion').scrollIntoView());
 await pg.click('#mlab .mo:nth-child(5) .ctl button:nth-child(6)'); ok((await pg.textContent('#gmName'))==='disconnected','worker status transition control');
 await pg.click('#mlab .mo:nth-child(8) .ctl button'); ok((await pg.textContent('#mn'))==='13','metric update control');
 console.log('PAGE ERRORS:',JSON.stringify(errs));
 ok(errs.length===0,'no uncaught page errors');
 await b.close(); console.log(`\n${pass} passed, ${fail} failed`); if(fail){console.log(F.join('\n'));}
})().catch(e=>{console.error('SCRIPT FAIL',e.message);process.exit(1);});
