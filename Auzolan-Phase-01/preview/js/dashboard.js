/* AUZOLAN VISUAL LAB — coordinator dashboard study.
   A tiny deterministic ILLUSTRATIVE model so that every panel agrees. Not the simulation engine. */
(function () {
  'use strict';
  var A = window.AUZ, $ = A.$, $$ = A.$$, h = A.h, root = $('#dash'); if (!root) return;
  var NW = 10, NCH = 120, ITEMS = 8, TO = 4, FAULT_AT = 14, RETURN_AT = 26, FAULT_W = 4;
  var DUR = [2, 2, 3, 2, 3, 2, 4, 2, 3, 2], BE = ['WebGPU', 'WebGPU', 'WASM/CPU', 'WebGPU', 'WebGPU', 'WebGPU', 'WASM/CPU', 'WebGPU', 'WASM/CPU', 'WebGPU'];
  var TOK = 120, PRICE = 1.0;   /* placeholder assumptions, NOT a vendor quote */
  function wid(i) { return 'W' + ('0' + (i + 1)).slice(-2); }
  function cid(i) { return 'c' + ('00' + i).slice(-3); }
  function hsh(n) { n = (n * 2654435761) >>> 0; n ^= n >>> 15; n = Math.imul(n, 2246822519) >>> 0; return (n >>> 0) / 4294967296; }

  function sim(Tmax, N, fault) {
    var ws = [], ch = [], q = [], ev = [], per = [], i, doneTick = null, seq = 0;
    for (i = 0; i < N; i++) ws.push({ id: i, dur: DUR[i], busy: null, start: 0, att: 0, lastHB: 0, dead: false, done: 0, hist: [], stale: null, ret: -9 });
    for (i = 0; i < NCH; i++) { ch.push({ s: 'queued', att: 0, w: -1, start: 0, done: -1 }); q.push(i); }
    function E(t, type, st, msg) { ev.push({ q: ++seq, t: t, type: type, st: st, msg: msg }); }
    var tick;
    for (tick = 1; tick <= Tmax; tick++) {
      var acc = 0;
      ws.forEach(function (w) {
        if (fault && w.id === FAULT_W && tick === FAULT_AT) { w.dead = true; E(tick, 'disconnect', 'disconnected', wid(w.id) + ' stopped responding (no notice)'); }
        if (fault && w.id === FAULT_W && tick === RETURN_AT && w.dead) {
          w.dead = false; w.ret = tick;
          if (w.stale) { E(tick, 'discard', 'disconnected', cid(w.stale.c) + ' a' + w.stale.a + ' result discarded (superseded by a' + (ch[w.stale.c].att + 1) + ')'); w.stale = null; }
          E(tick, 'rejoin', 'recovery', wid(w.id) + ' re-registered as a fresh worker');
        }
        if (!w.dead) w.lastHB = tick;
        w.hist.push(w.dead ? 'gone' : (tick - w.lastHB >= 2 ? 'miss' : 'ok'));
      });
      ws.forEach(function (w) {
        if (w.dead || w.busy === null) return;
        var c = ch[w.busy];
        if (tick >= w.start + w.dur) { c.s = 'completed'; c.done = tick; w.done++; acc++; E(tick, 'result', 'completed', cid(w.busy) + ' a' + w.att + ' accepted from ' + wid(w.id) + ' · ' + ITEMS + ' items'); w.busy = null; }
      });
      ws.forEach(function (w) {
        if (!w.dead || w.busy === null) return;
        var age = tick - w.lastHB;
        if (age === 2) E(tick, 'warn', 'warning', wid(w.id) + ' heartbeat late · age ' + age);
        if (age >= TO) {
          var idx = w.busy, c = ch[idx];
          E(tick, 'timeout', 'failure', cid(idx) + ' a' + w.att + ' timed out (' + wid(w.id) + ')');
          w.stale = { c: idx, a: w.att }; c.att++; c.s = 'queued'; c.w = -1; q.unshift(idx); w.busy = null;
          E(tick, 'requeue', 'recovery', cid(idx) + ' → queue front · next a' + (c.att + 1));
        }
      });
      ws.forEach(function (w) {
        if (w.dead || w.busy !== null || !q.length) return;
        var idx = q.shift(), c = ch[idx]; c.s = 'processing'; c.w = w.id; c.start = tick; w.busy = idx; w.start = tick; w.att = c.att + 1;
        E(tick, 'assign', c.att ? 'recovery' : 'processing', cid(idx) + ' a' + w.att + ' → ' + wid(w.id));
      });
      per.push(acc);
      if (doneTick === null && ch.every(function (c) { return c.s === 'completed'; })) { doneTick = tick; E(tick, 'job', 'completed', 'Job complete · ' + NCH + '/' + NCH + ' chunks accepted'); if (Tmax < 9999 && tick > 0) { /* keep running only to Tmax */ } }
      if (doneTick !== null && Tmax >= 9999) break;
    }
    return { t: Math.min(Tmax, tick - 1), ws: ws, ch: ch, q: q, ev: ev, per: per, doneTick: doneTick };
  }
  var FULL = sim(9999, NW, true), CLEAN = sim(9999, NW, false), SINGLE = sim(9999, 1, false);
  var TEND = FULL.doneTick + 2;

  /* ------------ build static shell ------------ */
  var nav = ['Overview', 'Workers', 'Jobs', 'Benchmarks', 'Events'], navId = ['dp-ovr', 'dp-topo', 'dp-grid', 'dp-bench', 'dp-ev'];
  root.innerHTML =
    '<nav class="dash-nav" aria-label="Dashboard specimen sections"><div class="logo"><span style="display:inline-flex;width:20px;height:20px" id="dMark"></span><span>auzolan</span></div><ul>' +
    nav.map(function (n, i) { return '<li><a href="#' + navId[i] + '"' + (i === 0 ? ' aria-current="page"' : '') + '>' + n + '<span>' + (i + 1) + '</span></a></li>'; }).join('') +
    '</ul><div class="foot">Provisional identity<br>Illustrative data</div></nav>' +
    '<div class="dash-main"><div class="dash-top"><div class="job"><b>Job j-demo · intent classification</b><span class="lbl">120 chunks × 8 items · timeout 4 ticks · illustrative</span></div><span class="sp"></span>' +
    '<button class="btn btn-s" id="dPlay" type="button" style="min-height:36px;padding:0 14px" aria-pressed="false">Play</button>' +
    '<label class="rng"><span class="sr">Timeline tick</span><input type="range" id="dScrub" min="0" max="' + TEND + '" value="19" style="width:180px"></label><span class="tclock" id="dClock">t=19</span>' +
    '<button class="btn btn-s" id="dJump" type="button" style="min-height:36px;padding:0 14px">Jump to failure</button></div>' +
    '<div class="simbar"><span aria-hidden="true">■</span> SIMULATED · illustrative data from a small deterministic model · not measured · not the Auzolan engine</div>' +
    '<div class="dgrid">' +
    '<section class="dc w12" id="dp-ovr" aria-label="Overview"><h4><span>Overview</span><span class="pv pv-sim">illustrative</span></h4><div class="ovr" id="dOvr"></div></section>' +
    '<section class="dc w7" id="dp-topo" aria-label="Swarm topology"><h4><span>Swarm topology</span><span id="dTopoHint">select a worker</span></h4><svg class="topo" id="dTopo" viewBox="0 0 400 270" role="group" aria-label="Topology: coordinator with ten workers"></svg></section>' +
    '<section class="dc w5" aria-label="Worker information"><h4><span>Worker information</span></h4><div class="wpanel" id="dWorker" aria-live="polite"></div></section>' +
    '<section class="dc w5" aria-label="Throughput"><h4><span>Throughput</span><span>items / tick · 4-tick avg</span></h4><svg id="dThru" viewBox="0 0 300 120" class="topo" role="img" aria-label="Throughput over time"></svg><p class="lbl" id="dThruRead"></p></section>' +
    '<section class="dc w7" id="dp-grid" aria-label="Chunk progress"><h4><span>Chunk progress</span><span id="dGridTxt"></span></h4><div class="cg" id="dCg" style="--cols:24"></div><div class="legend"><span><i></i>queued</span><span><i data-s="processing"></i>in flight</span><span><i data-s="completed"></i>accepted</span><span><i data-s="recovery"></i>retry attempt</span></div></section>' +
    '<section class="dc w7" id="dp-ev" aria-label="Recovery event stream"><h4><span>Event stream</span><span class="sw-row" style="gap:8px"><button class="switch" role="switch" aria-checked="false" id="dRecOnly" type="button" aria-labelledby="dRecL"></button><span id="dRecL" class="lbl">Recovery only</span></span></h4><div class="log" id="dLog" tabindex="0" role="log" aria-label="Illustrative events"></div></section>' +
    '<section class="dc w5" id="dp-bench" aria-label="Benchmark preview"><h4><span>Benchmark preview</span><span class="pv pv-sim">model output</span></h4><div class="bench" id="dBench"></div></section>' +
    '</div></div>';
  $('#dMark').innerHTML = A.mark({ fg: '#F4F4F0', accent: '#C7FA75' });

  var t = 19, selW = FAULT_W, recOnly = false, cur;
  /* chunk cells */
  var cg = $('#dCg'); for (var i = 0; i < NCH; i++) { cg.appendChild(h('button', { class: 'cell', type: 'button', 'data-i': i, 'aria-pressed': 'false' })); }
  cg.addEventListener('click', function (e) { var b = e.target.closest('.cell'); if (!b) return; var c = cur.ch[+b.dataset.i]; $$('.cell', cg).forEach(function (x) { x.setAttribute('aria-pressed', 'false'); }); b.setAttribute('aria-pressed', 'true'); if (c.w > -1) { selW = c.w; render(); } A.announce(cid(+b.dataset.i) + ', ' + cellState(c) + ', attempt a' + (c.att + 1)); });
  cg.addEventListener('keydown', function (e) { var b = e.target.closest('.cell'); if (!b) return; var d = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 24, ArrowUp: -24 }[e.key]; if (d) { e.preventDefault(); var n = $$('.cell', cg)[A.clamp(+b.dataset.i + d, 0, NCH - 1)]; n.focus(); } });
  function cellState(c) { return c.s === 'completed' ? 'completed' : c.s === 'processing' ? (c.att ? 'recovery' : 'processing') : (c.att ? 'recovery' : 'queued'); }
  function wState(w, tk) {
    if (w.dead) { var age = tk - w.lastHB; return age >= TO ? 'disconnected' : age >= 2 ? 'warning' : 'processing'; }
    if (tk - w.ret <= 1) return 'recovery';
    if (w.busy !== null) return 'processing';
    return cur.doneTick !== null && cur.doneTick <= tk ? 'completed' : 'queued';
  }
  var P = [], CX = 200, CY = 128;
  for (i = 0; i < NW; i++) { var ring = i < 4 ? 0 : 1, k = ring ? i - 4 : i, n = ring ? 6 : 4, ang = (ring ? -1.5708 + 0.3 : -0.78) + k * 6.2832 / n, r = ring ? 112 : 66; P.push([CX + Math.cos(ang) * r * 1.35, CY + Math.sin(ang) * r * 0.98]); }
  var COL = { queued: '#92969C', processing: '#5C9EFF', completed: '#C7FA75', recovery: '#6FE3D2', warning: '#F2B84B', failure: '#FF6B5E', disconnected: '#7D828A' };

  function render() {
    cur = sim(t, NW, true); var w = cur.ws, doneC = cur.ch.filter(function (c) { return c.s === 'completed'; }).length;
    var online = w.filter(function (x) { return !x.dead; }).length, inflight = cur.ch.filter(function (c) { return c.s === 'processing'; }).length;
    var last = cur.per.slice(-4), thr = last.length ? Math.round(last.reduce(function (a, b) { return a + b; }, 0) * ITEMS / last.length * 10) / 10 : 0;
    var items = doneC * ITEMS, correct = 0; cur.ch.forEach(function (c, ci) { if (c.s === 'completed') for (var k = 0; k < ITEMS; k++) if (hsh(ci * 8 + k + 7) < 0.915) correct++; });
    var acc = items ? Math.round(1000 * correct / items) / 10 : 0, cost = items * TOK / 1e6 * PRICE;
    var retried = cur.ch.filter(function (c) { return c.att > 0; }).length, fails = cur.ev.filter(function (e) { return e.type === 'timeout'; }).length;
    $('#dClock').textContent = 't=' + t; $('#dScrub').value = t;
    $('#dOvr').innerHTML = [['online', online + '/' + NW, 'completed'], ['queue', cur.q.length, 'queued'], ['in flight', inflight, 'processing'], ['accepted', doneC + '/' + NCH, 'completed'], ['items/tick', thr.toFixed(1), 'processing'], ['timeouts', fails, fails ? 'failure' : 'queued'], ['retried', retried, 'recovery'], ['accuracy', items ? acc.toFixed(1) + '%' : '—', 'completed'], ['est. cloud cost', items ? '$' + cost.toFixed(3) : '—', 'queued']].map(function (m) { return '<div><b>' + m[1] + '</b><span class="st-' + m[2] + '">' + A.glyph(m[2], 11) + '<span style="color:var(--c-titanium)">' + m[0] + '</span></span></div>'; }).join('');
    /* topology */
    var svg = '';
    for (i = 0; i < NW; i++) { var s = wState(w[i], t), p = P[i], dead = s === 'disconnected'; svg += '<line x1="' + CX + '" y1="' + CY + '" x2="' + p[0] + '" y2="' + p[1] + '" stroke="' + (dead ? '#3A3F47' : '#6B7077') + '" stroke-width="1" ' + (dead ? 'stroke-dasharray="3 4"' : '') + '/>'; }
    if (cur.ev.some(function (e) { return e.type === 'requeue'; })) { /* show recovery route to whoever holds a retried chunk */ cur.ch.forEach(function (c) { if (c.att > 0 && c.s === 'processing') svg += '<line x1="' + CX + '" y1="' + CY + '" x2="' + P[c.w][0] + '" y2="' + P[c.w][1] + '" stroke="#6FE3D2" stroke-width="1.8" stroke-dasharray="5 3"/>'; }); }
    for (i = 0; i < NW; i++) { var wk = w[i]; if (wk.busy !== null && !wk.dead) { var f = A.clamp((t - wk.start) / wk.dur, 0, 1), p2 = P[i]; svg += '<rect x="' + (CX + (p2[0] - CX) * f - 3) + '" y="' + (CY + (p2[1] - CY) * f - 3) + '" width="6" height="6" fill="#F4F4F0"/>'; } }
    svg += '<circle cx="' + CX + '" cy="' + CY + '" r="16" fill="#08090B" stroke="#F4F4F0" stroke-width="1.5"/><rect x="' + (CX - 5) + '" y="' + (CY - 5) + '" width="10" height="10" fill="#F4F4F0"/><text x="' + (CX - 30) + '" y="' + (CY + 32) + '">COORDINATOR</text>';
    for (i = 0; i < NW; i++) {
      s = wState(w[i], t); p = P[i]; var col = COL[s], sel = i === selW;
      svg += '<g class="nd" tabindex="0" role="button" aria-pressed="' + sel + '" aria-label="' + wid(i) + ', ' + s + (w[i].busy !== null ? ', chunk ' + cid(w[i].busy) : '') + '" data-w="' + i + '"><circle class="ring" cx="' + p[0] + '" cy="' + p[1] + '" r="' + (sel ? 12 : 10) + '" fill="#08090B" stroke="' + col + '" stroke-width="1.6" ' + (s === 'disconnected' ? 'stroke-dasharray="3 3"' : '') + '/>' + (sel ? '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="16" fill="none" stroke="#F4F4F0" stroke-width="1"/>' : '') + (s === 'disconnected' ? '<path d="M' + (p[0] - 5) + ' ' + (p[1] + 5) + 'L' + (p[0] + 5) + ' ' + (p[1] - 5) + '" stroke="' + col + '" stroke-width="1.6"/>' : '<rect x="' + (p[0] - 3) + '" y="' + (p[1] - 3) + '" width="6" height="6" fill="' + (BE[i] === 'WebGPU' ? col : 'none') + '" stroke="' + col + '" stroke-width="1.2"/>') + '<text x="' + (p[0] + 15) + '" y="' + (p[1] + 3) + '">' + wid(i) + '</text></g>';
    }
    $('#dTopo').innerHTML = svg;
    $$('.nd', $('#dTopo')).forEach(function (g) { function pick() { selW = +g.dataset.w; render(); var n = $('.nd[data-w="' + selW + '"]'); if (n) n.focus(); } g.addEventListener('click', pick); g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } }); });
    /* worker panel */
    var sw = w[selW], ss = wState(sw, t);
    $('#dWorker').innerHTML = '<div class="big st-' + ss + '">' + A.glyph(ss, 22) + '<span style="color:var(--c-porcelain)">' + wid(selW) + '</span><span class="lbl" style="margin-left:auto">' + ss + '</span></div><dl><dt>Backend</dt><dd>' + BE[selW] + ' <span class="pv pv-sim" style="margin-left:6px">simulated</span></dd><dt>Current</dt><dd>' + (sw.busy !== null ? cid(sw.busy) + ' · attempt a' + sw.att : '—') + '</dd><dt>Heartbeat</dt><dd>' + (sw.dead ? 'silent · age ' + (t - sw.lastHB) : 'ok · age ' + (t - sw.lastHB)) + '</dd><dt>Accepted</dt><dd>' + sw.done + ' chunks</dd><dt>Speed</dt><dd>' + (ITEMS / sw.dur).toFixed(1) + ' items/tick</dd></dl><div><p class="lbl" style="margin-bottom:6px">Heartbeat · last 20 ticks</p><div class="hbtrack" aria-hidden="true">' + sw.hist.slice(-20).map(function (x) { return '<i class="' + (x === 'miss' ? 'miss' : x === 'gone' ? 'gone' : '') + '" style="height:' + (x === 'gone' ? 2 : x === 'miss' ? 10 : 16) + 'px"></i>'; }).join('') + '</div></div>' + (sw.stale ? '<p style="color:var(--st-warning);font-size:.8125rem">If this worker answers late, its a' + sw.stale.a + ' result for ' + cid(sw.stale.c) + ' will be discarded.</p>' : '');
    $('#dTopoHint').textContent = 'selected ' + wid(selW);
    /* throughput */
    var per = cur.per, mx = 24, tw = 300, th = 120, L = 22, B = 16, avg = per.map(function (v, k) { var a = per.slice(Math.max(0, k - 3), k + 1); return a.reduce(function (x, y) { return x + y; }, 0) * ITEMS / a.length; }), pts = avg.map(function (v, k) { return (L + k * (tw - L - 6) / Math.max(1, TEND - 1)) + ',' + (6 + (th - 6 - B) * (1 - Math.min(v, mx * 2) / (mx * 2))); }).join(' ');
    var fx = L + (FAULT_AT - 1) * (tw - L - 6) / Math.max(1, TEND - 1);
    var tsvg = [0, 24, 48].map(function (v) { var y = 6 + (th - 6 - B) * (1 - v / 48); return '<line x1="' + L + '" x2="' + (tw - 6) + '" y1="' + y + '" y2="' + y + '" stroke="#2A2E35"/><text x="' + (L - 4) + '" y="' + (y + 3) + '" text-anchor="end">' + v + '</text>'; }).join('');
    tsvg += (t >= FAULT_AT ? '<line x1="' + fx + '" x2="' + fx + '" y1="6" y2="' + (th - B) + '" stroke="#F2B84B" stroke-dasharray="3 3"/><text x="' + (fx + 4) + '" y="16" style="fill:#F2B84B">W05 silent</text>' : '') + (per.length > 1 ? '<polyline points="' + pts + '" fill="none" stroke="#5C9EFF" stroke-width="1.6"/>' : '') + '<text x="' + (tw / 2) + '" y="' + (th - 2) + '" text-anchor="middle">ticks (illustrative)</text>';
    $('#dThru').innerHTML = tsvg; $('#dThruRead').textContent = 'now ' + thr.toFixed(1) + ' items/tick (4-tick avg) · source: illustrative model';
    /* chunk grid */
    $$('.cell', cg).forEach(function (b, ci) { var c = cur.ch[ci], s2 = cellState(c); b.dataset.s = s2; b.setAttribute('aria-label', cid(ci) + ', ' + s2 + (c.att ? ', attempt a' + (c.att + 1) : '')); });
    $('#dGridTxt').textContent = doneC + ' / ' + NCH + ' accepted';
    /* log */
    var evs = cur.ev.filter(function (e) { return !recOnly || ['timeout', 'requeue', 'discard', 'warn', 'disconnect', 'rejoin'].indexOf(e.type) > -1; }).slice(-40);
    var log = $('#dLog'), atBottom = true; log.innerHTML = evs.map(function (e) { return '<div class="row"><span class="q">' + ('000' + e.q).slice(-4) + '</span><span class="t">t=' + e.t + '</span><span class="st-' + e.st + '">' + A.glyph(e.st, 13) + '</span><span class="ty st-' + e.st + '">' + e.type + '</span><span class="pl">' + e.msg + '</span></div>'; }).join('') || '<div class="row"><span class="pl" style="grid-column:1/-1;color:var(--c-titanium)">No events yet at t=' + t + '.</span></div>'; log.scrollTop = log.scrollHeight;
    /* benchmark (computed from the same model) */
    var s1 = SINGLE.doneTick, mf = FULL.doneTick, mc = CLEAN.doneTick;
    $('#dBench').innerHTML = [['1 worker', s1, ''], ['10 · no fault', mc, 'multi'], ['10 · 1 recovery', mf, 'done']].map(function (b) { return '<div class="brow"><span>' + b[0] + '</span><div class="tr"><i class="' + b[2] + '" style="width:' + (100 * b[1] / s1) + '%"></i></div><span class="tnum">' + b[1] + ' ticks</span></div>'; }).join('') + '<div><span class="sp-up">' + (s1 / mf).toFixed(1) + '×</span> <span class="lbl">modelled speedup incl. recovery</span></div><p class="lbl" style="line-height:1.6">Same 120 chunks · same model · illustrative ticks, not seconds. Cost estimate assumes ' + TOK + ' tokens/item × $' + PRICE.toFixed(2) + ' per 1M tokens: <b>placeholder, not a quote</b>.</p>';
  }
  /* controls */
  $('#dScrub').addEventListener('input', function () { stop(); t = +this.value; render(); });
  $('#dJump').addEventListener('click', function () { stop(); t = FAULT_AT + 5; render(); A.announce('Jumped to tick ' + t + ', after timeout and requeue'); });
  $('#dRecOnly').addEventListener('click', function () { recOnly = this.getAttribute('aria-checked') !== 'true'; this.setAttribute('aria-checked', recOnly); render(); });
  var tm = null;
  function stop() { if (tm) { clearInterval(tm); tm = null; } var b = $('#dPlay'); b.setAttribute('aria-pressed', 'false'); b.textContent = 'Play'; }
  $('#dPlay').addEventListener('click', function () {
    if (tm) { stop(); return; } if (A.motion.still) { A.announce('Playback disabled while motion is paused. Use the timeline slider.'); return; }
    if (t >= TEND) t = 0; this.setAttribute('aria-pressed', 'true'); this.textContent = 'Pause';
    tm = setInterval(function () { if (t >= TEND) { stop(); return; } t++; render(); }, 650);
  });
  A.motion.on(function (still) { if (still) stop(); $('#dPlay').disabled = still; $('#dPlay').title = still ? 'Disabled while motion is paused or reduced. Use the slider.' : ''; });
  $('#dPlay').disabled = A.motion.still;
  $$('.dash-nav a', root).forEach(function (a) { a.addEventListener('click', function (e) { e.preventDefault(); $$('.dash-nav a', root).forEach(function (x) { x.removeAttribute('aria-current'); }); a.setAttribute('aria-current', 'page'); var tgt = document.querySelector(a.getAttribute('href')); if (tgt) { tgt.scrollIntoView({ block: 'nearest', behavior: A.motion.still ? 'auto' : 'smooth' }); tgt.setAttribute('tabindex', '-1'); tgt.focus({ preventScroll: true }); } }); });
  render();
  window.AUZ.dashModel = { fullDone: FULL.doneTick, cleanDone: CLEAN.doneTick, singleDone: SINGLE.doneTick };
})();
