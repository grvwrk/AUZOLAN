/* AUZOLAN VISUAL LAB — mobile worker study. Four live mini-states. Illustrative: nothing here runs a model. */
(function () {
  'use strict';
  var A = window.AUZ, $ = A.$, $$ = A.$$, h = A.h, host = $('#phones'); if (!host) return;
  var dev = 'gpu', screens = [], run = { acc: 0, tick: 0, chunk: 14, state: 'processing', sessionTicks: 0 }, tm = null;
  var DEVS = { gpu: { be: 'WebGPU available', note: 'Full speed expected. Simulated detection.', cls: 'completed', ok: true }, cpu: { be: 'WebGPU not found · WASM/CPU fallback', note: 'Works, but slower. The coordinator should weight this device accordingly.', cls: 'warning', ok: true }, none: { be: 'No supported backend', note: 'This browser cannot run the model. Try a current Chrome, Edge, Safari or Firefox, or check that the page is opened in a secure context.', cls: 'failure', ok: false } };
  var mk = A.mark({ fg: '#F4F4F0', accent: '#C7FA75' });

  function frame(label) { return '<div class="sb"><span style="display:inline-flex;gap:8px;align-items:center"><span style="width:18px;height:18px;display:inline-flex">' + mk + '</span>auzolan</span><span>' + label + '</span></div><div class="sim">Simulated worker · visual study</div>'; }
  function mkPhone(title, cap) { var wrap = h('div'); wrap.style.cssText = 'display:grid;gap:10px;justify-items:center;width:100%;align-content:start'; wrap.innerHTML = '<p class="lbl">' + title + '</p>'; var p = h('div', { class: 'phone' }); var s = h('div', { class: 'scr', role: 'group', 'aria-label': title }); p.appendChild(s); wrap.appendChild(p); wrap.appendChild(h('p', { class: 'dim', style: 'font-size:.8125rem;max-width:300px;text-align:center' }, cap)); host.appendChild(wrap); return s; }

  /* ---- Phone 1: onboarding + consent + capability ---- */
  var P1 = mkPhone('1 · Onboarding and consent', 'Explicit consent first. Capability detection is simulated per the device profile above.'), p1 = { step: 'intro', agreed: false };
  function r1() {
    var d = DEVS[dev], b = '';
    if (p1.step === 'intro') b = '<h4>Join this swarm</h4><p>Your host is running a batch of text through a small model, split across the devices in the room.</p><div class="note" style="font-size:.8125rem;background:#16181C"><b>Design placeholder.</b> If this were live, this screen would state in plain words what the page downloads, what it runs, what data it receives, and how to stop. The wording is for the Auzolan team to define.</div><label class="ck"><input type="checkbox" id="p1ck"' + (p1.agreed ? ' checked' : '') + '><span>I understand what joining would involve and I want to take part. I can stop at any time.</span></label><button class="btn btn-p" id="p1go" type="button"' + (p1.agreed ? '' : ' disabled aria-describedby="p1hint"') + '>Continue <span class="ar" aria-hidden="true">→</span></button><p id="p1hint" class="lbl" style="color:var(--c-titanium)">' + (p1.agreed ? '&nbsp;' : 'Tick the box to continue') + '</p>';
    else if (p1.step === 'detect') b = '<h4>Checking this device</h4><div class="state st-processing">' + A.glyph('processing', 18) + 'Detecting capabilities</div><div class="rows"><div><span>Browser</span><span>detecting…</span></div><div><span>Backend</span><span>detecting…</span></div><div><span>Secure context</span><span>detecting…</span></div></div>';
    else b = '<h4>' + (d.ok ? 'Device check' : 'This device can’t join') + '</h4><div class="state st-' + d.cls + '">' + A.glyph(d.cls, 18) + d.be + '</div><div class="rows"><div><span>Backend</span><span>' + (dev === 'gpu' ? 'WebGPU' : dev === 'cpu' ? 'WASM/CPU' : '—') + '</span></div><div><span>Secure context</span><span>' + (d.ok ? 'yes (simulated)' : 'unknown') + '</span></div><div><span>Expected speed</span><span>' + (dev === 'gpu' ? 'full' : dev === 'cpu' ? 'reduced' : '—') + '</span></div></div>' + (d.ok ? '<p>' + d.note + '</p><button class="btn btn-p" id="p1dl" type="button">Download model <span class="ar" aria-hidden="true">→</span></button>' : '<div class="blocked" role="alert"><b>' + A.glyph('failure', 14) + ' Not supported</b><span>' + d.note + '</span></div>') + '<button class="btn btn-s" id="p1back" type="button">Back</button><p class="lbl" style="color:var(--c-titanium)">Real detection and secure-context rules need validation at integration.</p>';
    P1.innerHTML = frame('step 1/4') + '<div class="body">' + b + '</div>';
    var ck = $('#p1ck', P1); if (ck) ck.addEventListener('change', function () { p1.agreed = ck.checked; r1(); var n = $('#p1ck', P1); if (n) n.focus(); });
    var go = $('#p1go', P1); if (go) go.addEventListener('click', function () { p1.step = 'detect'; r1(); setTimeout(function () { p1.step = 'result'; r1(); var f = $('#p1dl', P1) || $('#p1back', P1); if (f) f.focus(); A.announce(DEVS[dev].be); }, A.motion.still ? 0 : 900); });
    var back = $('#p1back', P1); if (back) back.addEventListener('click', function () { p1 = { step: 'intro', agreed: false }; r1(); });
    var dl = $('#p1dl', P1); if (dl) dl.addEventListener('click', function () { P2.scrollIntoView({ block: 'center', behavior: A.motion.still ? 'auto' : 'smooth' }); startDl(); });
  }

  /* ---- Phone 2: model loading ---- */
  var P2 = mkPhone('2 · Model loading', 'Progress is simulated. “Simulate stall” shows the failure and retry path.'), p2 = { v: 0, st: 'idle', stall: false }, dltm = null;
  var SIZE = 42;
  function r2() {
    var s = p2.st, pct = Math.round(p2.v), cls = s === 'error' ? 'failure' : s === 'done' ? 'completed' : s === 'loading' ? 'processing' : 'queued';
    var b = '<h4>' + (s === 'done' ? 'Model ready' : s === 'error' ? 'Download stalled' : 'Getting the model') + '</h4><p>The model comes from the host’s local network, not the internet.</p><div class="state st-' + cls + '">' + A.glyph(cls, 18) + (s === 'idle' ? 'Waiting to start' : s === 'loading' ? 'Downloading' : s === 'error' ? 'Stalled' : 'Loaded') + '</div><div><div class="prog-row" style="color:var(--c-porcelain)"><span>' + (SIZE * p2.v / 100).toFixed(1) + ' / ' + SIZE + ' MB (illustrative)</span><span>' + pct + '%</span></div><div class="bar ' + (s === 'done' ? 'done' : s === 'error' ? 'err' : '') + '" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '" aria-label="Model download"><i style="width:' + p2.v + '%"></i></div></div>';
    if (s === 'idle') b += '<label class="sw-row" style="font-size:.8125rem"><button class="switch" role="switch" id="p2st" aria-checked="' + p2.stall + '" type="button"></button><span>Simulate a stall at 62%</span></label><button class="btn btn-p" id="p2go" type="button">Start download</button>';
    if (s === 'loading') b += '<button class="btn btn-s" id="p2cancel" type="button">Cancel</button>';
    if (s === 'error') b += '<div class="blocked" role="alert"><b>' + A.glyph('failure', 14) + ' Connection to the model host was lost</b><span>Check that you are on the same network as the host, then retry. Retrying resumes from the start in this study.</span></div><button class="btn btn-p" id="p2retry" type="button">Retry</button><button class="btn btn-s" id="p2cancel" type="button">Cancel</button>';
    if (s === 'done') b += '<button class="btn btn-p" id="p2join" type="button">Join the queue <span class="ar" aria-hidden="true">→</span></button><div class="rows"><div><span>Warm-up</span><span>~ illustrative</span></div></div>';
    P2.innerHTML = frame('step 2/4') + '<div class="body">' + b + '</div>';
    var st = $('#p2st', P2); if (st) st.addEventListener('click', function () { p2.stall = !p2.stall; r2(); $('#p2st', P2).focus(); });
    [['p2go', startDl], ['p2retry', function () { p2.v = 0; startDl(); }], ['p2cancel', function () { clearInterval(dltm); p2 = { v: 0, st: 'idle', stall: p2.stall }; r2(); }], ['p2join', function () { P3.scrollIntoView({ block: 'center', behavior: A.motion.still ? 'auto' : 'smooth' }); run.state = 'processing'; r3(); r4(); startRun(); }]].forEach(function (x) { var e = $('#' + x[0], P2); if (e) e.addEventListener('click', x[1]); });
  }
  function startDl() {
    clearInterval(dltm); p2.v = 0; p2.st = 'loading'; r2();
    dltm = setInterval(function () {
      p2.v += A.motion.still ? 10 : 3.2;
      if (p2.stall && p2.v >= 62) { p2.v = 62; p2.st = 'error'; clearInterval(dltm); r2(); var f = $('#p2retry', P2); if (f) f.focus(); A.announce('Download stalled at 62 percent'); return; }
      if (p2.v >= 100) { p2.v = 100; p2.st = 'done'; clearInterval(dltm); r2(); var j = $('#p2join', P2); if (j) j.focus(); A.announce('Model ready'); return; }
      r2Update();
    }, 90);
  }
  function r2Update() { var pb = $('.bar>i', P2), bar = $('.bar', P2); if (!pb) return r2(); pb.style.width = p2.v + '%'; bar.setAttribute('aria-valuenow', Math.round(p2.v)); var pr = $('.prog-row', P2); pr.innerHTML = '<span>' + (SIZE * p2.v / 100).toFixed(1) + ' / ' + SIZE + ' MB (illustrative)</span><span>' + Math.round(p2.v) + '%</span>'; }

  /* ---- Phone 3: processing / stop ---- */
  var P3 = mkPhone('3 · Processing', 'Contribution metrics tick from one small state. Stop is functional within the study.');
  function r3() {
    var s = run.state, cells = '';
    for (var i = 0; i < 24; i++) cells += '<i class="' + (i < run.acc % 25 ? 'd' : i === run.acc % 25 && s === 'processing' ? 'c' : '') + '"></i>';
    var b;
    if (s === 'processing') b = '<div class="state st-processing">' + A.glyph('processing', 18) + '<span id="p3chunk">Working on chunk c' + ('00' + run.chunk).slice(-3) + '</span></div><div><span class="lbl">items classified (simulated)</span><div class="big" id="p3big">' + run.acc * 8 + '</div></div><div class="mini" aria-hidden="true">' + cells + '</div><div class="rows"><div><span>Connection</span><span class="st-completed">' + A.glyph('completed', 12) + ' heartbeat ok</span></div><div><span>Attempt</span><span>a1</span></div><div><span>Chunks accepted</span><span id="p3acc">' + run.acc + '</span></div><div><span>Session</span><span id="p3sess">' + run.sessionTicks + ' ticks</span></div></div><div class="stopbar"><button class="btn btn-s" id="p3step" type="button">Advance one tick</button> <button class="btn btn-p" id="p3stop" type="button" style="margin-top:8px">Stop contributing</button></div>';
    else b = '<div class="state st-disconnected">' + A.glyph('disconnected', 18) + 'Stopped by you</div><p>Your unfinished chunk is returned to the queue so another device can take it (simulated). You can start again whenever you like.</p><div class="rows"><div><span>Chunks accepted</span><span>' + run.acc + '</span></div><div><span>Returned to queue</span><span>c' + ('00' + run.chunk).slice(-3) + '</span></div></div><div class="stopbar"><button class="btn btn-p" id="p3resume" type="button">Resume</button></div>';
    P3.innerHTML = frame('step 3/4') + '<div class="body"><h4>' + (s === 'processing' ? 'You’re part of the swarm' : 'You’ve stopped') + '</h4>' + b + '</div>';
    var st = $('#p3stop', P3); if (st) st.addEventListener('click', function () { stopRun(); run.state = 'stopped'; r3(); r4(); $('#p3resume', P3).focus(); A.announce('Stopped. Your chunk was returned to the queue.'); });
    var rs = $('#p3resume', P3); if (rs) rs.addEventListener('click', function () { run.state = 'processing'; run.chunk++; r3(); r4(); startRun(); $('#p3stop', P3).focus(); A.announce('Resumed'); });
    var sp = $('#p3step', P3); if (sp) sp.addEventListener('click', function () { tickRun(); $('#p3step', P3).focus(); });
  }
  /* in-place updates only: re-rendering every tick would steal keyboard focus */
  function tickRun() {
    run.tick++; run.sessionTicks++; if (run.tick % 2 === 0) { run.acc++; run.chunk++; }
    var big = $('#p3big', P3); if (!big) { r3(); r4(); return; }
    big.textContent = run.acc * 8; $('#p3acc', P3).textContent = run.acc; $('#p3sess', P3).textContent = run.sessionTicks + ' ticks'; $('#p3chunk', P3).textContent = 'Working on chunk c' + ('00' + run.chunk).slice(-3);
    $$('.mini i', P3).forEach(function (c, i) { c.className = i < run.acc % 25 ? 'd' : i === run.acc % 25 ? 'c' : ''; });
    var a = $('#p4acc', P4); if (a) { a.textContent = run.acc; $('#p4items', P4).textContent = run.acc * 8; $('#p4time', P4).textContent = run.sessionTicks + ' ticks'; }
  }
  function startRun() { stopRun(); if (A.motion.still) return; tm = setInterval(function () { if (run.state === 'processing') tickRun(); }, 1100); }
  function stopRun() { if (tm) { clearInterval(tm); tm = null; } }
  A.motion.on(function (still) { if (still) stopRun(); else if (run.state === 'processing') startRun(); });

  /* ---- Phone 4: stopped summary ---- */
  var P4 = mkPhone('4 · Session summary', 'Reads the same session as phone 3. Shows what a participant sees after stopping.');
  function r4() {
    var s = run.state;
    P4.innerHTML = frame('step 4/4') + '<div class="body"><h4>' + (s === 'stopped' ? 'Thanks for contributing' : 'Session in progress') + '</h4><div class="state st-' + (s === 'stopped' ? 'disconnected' : 'processing') + '">' + A.glyph(s === 'stopped' ? 'disconnected' : 'processing', 18) + (s === 'stopped' ? 'Stopped' : 'Running') + '</div><div class="rows"><div><span>Chunks accepted</span><span id="p4acc">' + run.acc + '</span></div><div><span>Items classified (sim.)</span><span id="p4items">' + run.acc * 8 + '</span></div><div><span>Time contributed</span><span id="p4time">' + run.sessionTicks + ' ticks</span></div><div><span>Interrupted chunk</span><span>' + (s === 'stopped' ? 'requeued' : '—') + '</span></div></div><p>' + (s === 'stopped' ? 'Nothing keeps running in the background once you stop. The summary above is simulated.' : 'Stop on the previous screen to see the end-of-session summary.') + '</p><div class="stopbar">' + (s === 'stopped' ? '<button class="btn btn-p" id="p4re" type="button">Rejoin</button> ' : '') + '<button class="btn btn-s" id="p4clear" type="button" style="margin-top:8px">Reset all four screens</button></div></div>';
    var re = $('#p4re', P4); if (re) re.addEventListener('click', function () { run.state = 'processing'; run.chunk++; r3(); r4(); startRun(); P3.scrollIntoView({ block: 'center', behavior: A.motion.still ? 'auto' : 'smooth' }); });
    $('#p4clear', P4).addEventListener('click', resetAll);
  }
  function resetAll() { clearInterval(dltm); stopRun(); p1 = { step: 'intro', agreed: false }; p2 = { v: 0, st: 'idle', stall: false }; run = { acc: 0, tick: 0, chunk: 14, state: 'processing', sessionTicks: 0 }; r1(); r2(); r3(); r4(); startRun(); A.announce('All screens reset'); }
  $('#devSel').addEventListener('change', function () { dev = this.value; p1 = { step: 'intro', agreed: false }; r1(); A.announce('Device profile: ' + DEVS[dev].be); });
  r1(); r2(); r3(); r4(); startRun();
  /* pause ticking when the section is off-screen */
  if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { if (run.state === 'processing' && !tm) startRun(); } else stopRun(); }); }).observe(host);
})();
