/* AUZOLAN VISUAL LAB — The Living Swarm. CONCEPTUAL visualization, not the simulation engine. */
(function () {
  'use strict';
  var A = window.AUZ, $ = A.$, $$ = A.$$, h = A.h;
  var cv = $('#swarmCanvas'); if (!cv) return;
  var C = { carbon: '#08090B', lime: '#C7FA75', blue: '#5C9EFF', ti: '#92969C', por: '#F4F4F0', rule: '#3A3F47', warn: '#F2B84B', fail: '#FF6B5E', rec: '#6FE3D2', dis: '#7D828A' };
  var NW = 12, DEAD = 4, ALT = 8, TOTAL = 24, DUR = 2.4;

  var S = [
    { t: 'Scattered devices', m: 'Join · Confirmed flow step 1', c: 'Independent browsers sit in a room. Nothing is coordinated yet; each is only a candidate worker.', a: 'Twelve unlinked nodes spread across the field.', L: { on: 0, q: 24, f: 0, d: 0, r: 0 } },
    { t: 'Connections form', m: 'Register · capabilities reported', c: 'Devices announce themselves (browser, backend, model-load status). Lines show who can see whom, not yet who works for whom.', a: 'Faint lines appear between nearby nodes.', L: { on: 0, q: 24, f: 0, d: 0, r: 0 } },
    { t: 'Coordinator–worker structure', m: 'Architecture · Confirmed', c: 'The graph reorganises: one coordinator at the centre owns the queue; workers attach to it. The coordinator schedules; it does not run the main inference workload.', a: 'Nodes move into two rings around a central coordinator with one spoke per worker.', L: { on: 12, q: 24, f: 0, d: 0, r: 0 } },
    { t: 'Chunks in motion', m: 'Assign · Infer', c: 'Chunks leave the queue and travel to workers. Each worker holds one chunk; accepted results fill the strip below.', a: 'Small squares travel along spokes. The chunk strip shows 2 accepted, 12 in flight, 10 queued.', L: { on: 12, q: 10, f: 12, d: 2, r: 0 } },
    { t: 'A worker goes silent', m: 'Heartbeat · timeout', c: 'W05 stops sending heartbeats. Its chunk stalls, then the coordinator declares the attempt timed out. The interface should show this as an event, not hide it.', a: 'Worker 5 turns dashed with a slash; its chunk is marked stalled.', L: { on: 11, q: 7, f: 11, d: 5, r: 0, s: 1 } },
    { t: 'Work is reassigned', m: 'Recover · requeue → new attempt', c: 'The unfinished chunk is requeued and given to W09 as a new attempt. If W05 ever answers late, that stale attempt ID is discarded.', a: 'A lime path routes chunk c014, attempt a2, from the coordinator to worker 9.', L: { on: 11, q: 5, f: 11, d: 8, r: 1 } },
    { t: 'Collective completion', m: 'Measure · dashboard', c: 'Every chunk is accepted exactly once. The dashboard can report time, throughput and accuracy for the whole batch, including the one recovery.', a: 'All 24 chunks accepted; spokes settle; one retry is recorded.', L: { on: 11, q: 0, f: 0, d: 24, r: 1 } }
  ];

  var rnd = A.rng(404), scat = [], str = [];
  for (var i = 0; i < NW + 1; i++) scat.push([0.07 + rnd() * 0.86, 0.12 + rnd() * 0.66]);
  /* de-overlap scatter */
  for (var it = 0; it < 80; it++) for (var a = 0; a < scat.length; a++) for (var b = a + 1; b < scat.length; b++) { var dx = scat[a][0] - scat[b][0], dy = scat[a][1] - scat[b][1], d = Math.hypot(dx, dy); if (d < 0.11 && d > 0.0001) { var k = (0.11 - d) / 2 / d; scat[a][0] += dx * k; scat[a][1] += dy * k; scat[b][0] -= dx * k; scat[b][1] -= dy * k; } }
  /* structured layout (unit coords relative to centre, scaled by min(w,h) at draw) */
  str.push([0, 0]);
  for (i = 0; i < 5; i++) { var ang = -1.5708 + i * 6.2832 / 5; str.push([Math.cos(ang) * 0.2, Math.sin(ang) * 0.2]); }
  for (i = 0; i < 7; i++) { var ang2 = -1.5708 + 0.45 + i * 6.2832 / 7; str.push([Math.cos(ang2) * 0.36, Math.sin(ang2) * 0.36]); }
  /* node index n: 0 = coordinator, 1..12 workers. DEAD worker = n DEAD+1, ALT = n ALT+1 */
  var near = scat.map(function (p, i) { return scat.map(function (q, j) { return [j, Math.hypot(p[0] - q[0], p[1] - q[1])]; }).filter(function (x) { return x[0] !== i; }).sort(function (x, y) { return x[1] - y[1]; }).slice(0, 2).map(function (x) { return x[0]; }); });
  var nedges = []; near.forEach(function (l, i) { l.forEach(function (j) { var k = i < j ? i + '-' + j : j + '-' + i; if (!nedges.some(function (e) { return e.k === k; })) nedges.push({ k: k, a: i, b: j }); }); });

  var state = 0, born = performance.now() / 1000, auto = null;
  var ctx = A.fitCanvas(cv);
  var wrap = $('#swarmCv');

  function pos(n, st, an, w, h) {
    var m = Math.min(w, h), cx = w / 2, cy = h * 0.46;
    var s = [scat[n][0] * w, scat[n][1] * h * 0.86 + h * 0.02];
    var t = [cx + str[n][0] * m * 1.02, cy + str[n][1] * m * 1.02];
    if (st < 2) return s; if (st === 2) { var e = A.ease(an); return [A.lerp(s[0], t[0], e), A.lerp(s[1], t[1], e)]; } return t;
  }
  function sq(x, y, s, fill, line, lw) { ctx.beginPath(); ctx.rect(x - s / 2, y - s / 2, s, s); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (line) { ctx.strokeStyle = line; ctx.lineWidth = lw || 1.25; ctx.stroke(); } }
  function line(p, q, col, w, dash) { ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.setLineDash(dash || []); ctx.stroke(); ctx.setLineDash([]); }

  function draw(tnow) {
    var w = cv._w, hh = cv._h, st = state, still = A.motion.still;
    var an = still ? 1 : A.clamp((tnow - born) / DUR, 0, 1), tt = still ? 6.3 : tnow;
    ctx.clearRect(0, 0, w, hh); ctx.font = '500 10px ui-monospace,Consolas,monospace';
    var P = []; for (var n = 0; n <= NW; n++) P.push(pos(n, st, an, w, hh));
    var isStr = st >= 2;

    /* edges */
    if (st === 1) { nedges.forEach(function (e, i) { var f = A.clamp(an * (nedges.length + 4) / 4 - i / 4, 0, 1); if (f <= 0) return; var p = P[e.a], q = P[e.b]; line(p, [A.lerp(p[0], q[0], f), A.lerp(p[1], q[1], f)], 'rgba(146,150,156,.55)', 1); }); }
    else if (st === 2) { var fo = 1 - A.ease(an); nedges.forEach(function (e) { if (fo > 0.02) line(P[e.a], P[e.b], 'rgba(146,150,156,' + (0.55 * fo).toFixed(2) + ')', 1); }); }
    if (isStr) {
      for (n = 1; n <= NW; n++) {
        var wi = n - 1, a0 = st === 2 ? A.ease(A.clamp(an * 1.6 - wi * 0.04, 0, 1)) : 1;
        var dead = wi === DEAD && st >= 4, col = dead ? C.rule : 'rgba(146,150,156,.7)';
        var q = [A.lerp(P[0][0], P[n][0], a0), A.lerp(P[0][1], P[n][1], a0)];
        line(P[0], q, col, 1, dead ? [3, 4] : []);
      }
    }

    /* reassignment path (state 5, 6 faint) */
    if (st === 5 || st === 6) { line(P[0], P[ALT + 1], C.lime, st === 5 ? 1.8 : 1, [6, 4]); }

    /* chunk pulses (3..5) */
    if (st >= 3 && st <= 5) {
      for (n = 1; n <= NW; n++) {
        wi = n - 1; if (wi === DEAD && st >= 4) { var stall = [A.lerp(P[0][0], P[n][0], 0.62), A.lerp(P[0][1], P[n][1], 0.62)]; sq(stall[0], stall[1], 8, null, st === 4 && Math.floor(tt * 2) % 2 ? C.warn : C.dis); continue; }
        var ph = ((tt + wi * 0.31) % DUR) / DUR, e2 = A.ease(ph);
        var x = A.lerp(P[0][0], P[n][0], e2), y = A.lerp(P[0][1], P[n][1], e2); sq(x, y, 5, C.por);
      }
    }
    if (st === 5) { var k = A.easeOut(an), rx = A.lerp(P[0][0], P[ALT + 1][0], k), ry = A.lerp(P[0][1], P[ALT + 1][1], k); sq(rx, ry, 9, C.lime); }

    /* nodes */
    for (n = 0; n <= NW; n++) {
      var p = P[n], isC = n === 0 && isStr, wi2 = n - 1, deadN = wi2 === DEAD && st >= 4, altN = wi2 === ALT && st >= 5, col2 = C.ti;
      var scale = st === 0 ? A.easeOut(A.clamp(an * 1.5 - n * 0.05, 0, 1)) : 1;
      if (isC) { ctx.beginPath(); ctx.arc(p[0], p[1], 15, 0, 6.283); ctx.fillStyle = C.carbon; ctx.fill(); ctx.strokeStyle = C.por; ctx.lineWidth = 1.5; ctx.stroke(); sq(p[0], p[1], 9, C.por); continue; }
      if (deadN) col2 = st === 4 ? C.warn : C.dis; else if (altN) col2 = C.lime; else if (isStr && st >= 3 && st <= 5) col2 = C.por; else if (st === 6) col2 = C.por;
      var r = 7 * scale; ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, 6.283); ctx.fillStyle = C.carbon; ctx.fill(); ctx.strokeStyle = col2; ctx.lineWidth = 1.5; ctx.setLineDash(deadN && st >= 5 ? [2.5, 2.5] : []); ctx.stroke(); ctx.setLineDash([]);
      if (deadN && st >= 4) { ctx.beginPath(); ctx.moveTo(p[0] - 5, p[1] + 5); ctx.lineTo(p[0] + 5, p[1] - 5); ctx.strokeStyle = col2; ctx.stroke(); }
      else { ctx.beginPath(); ctx.arc(p[0], p[1], 2.4 * scale, 0, 6.283); ctx.fillStyle = col2 === C.ti ? 'rgba(146,150,156,.9)' : col2; ctx.fill(); }
      if (isStr && (deadN || altN || n === 1)) { ctx.fillStyle = col2; var lbl = 'W' + ('0' + n).slice(-2); ctx.fillText(lbl + (deadN ? (st === 4 ? ' · silent' : ' · gone') : altN ? ' · a2' : ''), p[0] + 11, p[1] + 3); }
    }
    if (isStr) { ctx.fillStyle = C.ti; ctx.fillText('COORDINATOR', P[0][0] - 36, P[0][1] + 31); }
    if (st === 4) { ctx.fillStyle = C.warn; var dp = P[DEAD + 1]; ctx.fillText('c014 · a1 stalled → timeout', Math.min(dp[0] + 12, w - 190), dp[1] - 14); }
    if (st === 5) { ctx.fillStyle = C.lime; var ap = P[ALT + 1]; ctx.fillText('c014 · a2 → W09', Math.min(ap[0] + 12, w - 120), ap[1] - 14); }

    /* chunk strip */
    var L = S[st].L, cw = Math.min(22, (w - 48) / TOTAL), sx = 24, sy = hh - 30;
    ctx.fillStyle = C.ti; ctx.fillText('CHUNKS (24) — conceptual', sx, sy - 9);
    var idx = 0;
    function cell(kind) {
      var x = sx + idx * (cw + 2) + cw / 2;
      if (kind === 'd') sq(x, sy + 8, cw - 3, C.por);
      else if (kind === 'f') { sq(x, sy + 8, cw - 3, null, C.blue); ctx.fillStyle = C.blue; ctx.fillRect(x - (cw - 3) / 2, sy + 8 - (cw - 3) / 2, (cw - 3) / 2, (cw - 3) / 2); }
      else if (kind === 's') { sq(x, sy + 8, cw - 3, null, C.warn); ctx.beginPath(); ctx.moveTo(x - 4, sy + 4); ctx.lineTo(x + 4, sy + 12); ctx.moveTo(x + 4, sy + 4); ctx.lineTo(x - 4, sy + 12); ctx.strokeStyle = C.warn; ctx.stroke(); }
      else if (kind === 'r') sq(x, sy + 8, cw - 3, C.lime);
      else sq(x, sy + 8, cw - 3, null, 'rgba(146,150,156,.7)', 1);
      idx++;
    }
    var d = L.d, f = L.f, s = L.s || 0, q2 = L.q, rr = L.r;
    for (i = 0; i < d; i++) cell(i === d - 1 && rr && st >= 5 && st < 6 ? 'r' : (st === 6 && i === 13 && rr ? 'r' : 'd'));
    for (i = 0; i < f; i++) cell('f'); for (i = 0; i < s; i++) cell('s'); for (i = 0; i < q2; i++) cell('q');
  }
  var anim = A.animate(cv, function (t) { draw(t); });
  /* wrapper used by the generic animate scheduler: need fresh `born` per state */
  function setState(i, user) {
    state = A.clamp(i, 0, S.length - 1); born = performance.now() / 1000;
    $$('#steps button').forEach(function (b, k) { if (k === state) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
    var s = S[state];
    $('#swarmCap').innerHTML = '<h3>' + (state + 1) + '. ' + s.t + '</h3><p>' + s.c + '</p><p class="map">' + s.m + '</p>';
    var L = s.L; $('#ledger').innerHTML = '<span>online <b>' + L.on + '/12</b></span><span>queued <b>' + L.q + '</b></span><span>in flight <b>' + L.f + '</b></span><span>accepted <b>' + L.d + '</b></span><span>retries <b>' + L.r + '</b></span>';
    cv.setAttribute('aria-label', 'Living Swarm, state ' + (state + 1) + ' of 7: ' + s.t + '. ' + s.a);
    $('#swPrev').disabled = state === 0; $('#swNext').disabled = state === S.length - 1;
    if (user) A.announce('State ' + (state + 1) + ': ' + s.t);
    if (A.motion.still) draw(0); else A.kick();
    if (state === S.length - 1) stopAuto();
  }
  /* build steps + alt text */
  S.forEach(function (s, i) { var li = h('li'); var b = h('button', { type: 'button' }, '<span class="n">0' + (i + 1) + '</span><span>' + s.t + '</span>'); b.addEventListener('click', function () { stopAuto(); setState(i, true); }); li.appendChild(b); $('#steps').appendChild(li); $('#swarmAlt').appendChild(h('li', null, '<b>' + (i + 1) + '. ' + s.t + '.</b> ' + s.a)); });
  function stopAuto() { if (auto) { clearInterval(auto); auto = null; } var b = $('#swPlay'); b.setAttribute('aria-pressed', 'false'); b.textContent = 'Auto-play'; }
  function startAuto() {
    if (A.motion.still) { A.announce('Auto-play is unavailable while motion is paused or reduced'); return; }
    if (state === S.length - 1) setState(0, true);
    var b = $('#swPlay'); b.setAttribute('aria-pressed', 'true'); b.textContent = 'Pause auto-play';
    auto = setInterval(function () { if (state >= S.length - 1) stopAuto(); else setState(state + 1, true); }, 3600);
  }
  $('#swPlay').addEventListener('click', function () { auto ? stopAuto() : startAuto(); });
  $('#swPrev').addEventListener('click', function () { stopAuto(); setState(state - 1, true); });
  $('#swNext').addEventListener('click', function () { stopAuto(); setState(state + 1, true); });
  $('#swReset').addEventListener('click', function () { stopAuto(); setState(0, true); });
  cv.setAttribute('tabindex', '0');
  [cv, $('#steps')].forEach(function (el) { el.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') { e.preventDefault(); stopAuto(); setState(state + 1, true); } else if (e.key === 'ArrowLeft') { e.preventDefault(); stopAuto(); setState(state - 1, true); } else if (e.key === ' ' && el === cv) { e.preventDefault(); auto ? stopAuto() : startAuto(); } }); });
  A.motion.on(function (still) { if (still) { stopAuto(); } syncPlay(); if (still) draw(0); });
  function syncPlay() { var b = $('#swPlay'); b.disabled = A.motion.still; b.title = A.motion.still ? 'Unavailable while motion is paused or reduced; use Prev / Next' : ''; }
  syncPlay();
  window.AUZ.swarmReset = function () { stopAuto(); setState(0, true); };
  setState(0, false);
  /* one-time gentle auto-start when first scrolled into view, only if motion is allowed */
  if ('IntersectionObserver' in window) { var seen = false; new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting && !seen) { seen = true; if (!A.motion.still) setTimeout(function () { if (!auto && state === 0 && !A.motion.still) startAuto(); }, 600); } }); }, { threshold: 0.45 }).observe(wrap); }
})();
