/* AUZOLAN VISUAL LAB — hero artwork (Canvas 2D, seeded, conceptual). */
(function () {
  'use strict';
  var A = window.AUZ, $ = A.$;
  var STILL_T = 9.2;                       /* the frame shown when motion is paused */
  function T(t) { return A.motion.still ? STILL_T : t; }
  var C = { carbon: '#08090B', graphite: '#16181C', lime: '#C7FA75', blue: '#5C9EFF', ti: '#92969C', por: '#F4F4F0', rule: '#3A3F47', warn: '#F2B84B', fail: '#FF6B5E', rec: '#6FE3D2' };

  /* polyline helpers */
  function plen(p) { var L = 0, i; for (i = 1; i < p.length; i++) L += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return L; }
  function at(p, d) {
    var i, seg;
    for (i = 1; i < p.length; i++) { seg = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); if (d <= seg) { var k = seg ? d / seg : 0; return [A.lerp(p[i - 1][0], p[i][0], k), A.lerp(p[i - 1][1], p[i][1], k)]; } d -= seg; }
    return p[p.length - 1];
  }
  function stroke(ctx, p, col, w, dash) {
    ctx.beginPath(); ctx.moveTo(p[0][0], p[0][1]); for (var i = 1; i < p.length; i++) ctx.lineTo(p[i][0], p[i][1]);
    ctx.strokeStyle = col; ctx.lineWidth = w; ctx.setLineDash(dash || []); ctx.stroke(); ctx.setLineDash([]);
  }
  function sq(ctx, x, y, s, fill, line) { ctx.beginPath(); ctx.rect(x - s / 2, y - s / 2, s, s); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (line) { ctx.strokeStyle = line; ctx.lineWidth = 1.25; ctx.stroke(); } }

  /* ============ A — orthogonal bus ============ */
  (function () {
    var cv = $('.hA-art canvas'); if (!cv) return;
    var ctx = A.fitCanvas(cv), N = 7, CYC = 14;
    var rnd = A.rng(11), jit = []; for (var i = 0; i < N; i++) jit.push(rnd());
    function geo() {
      var w = cv._w, h = cv._h, cx = w * 0.1, cy = h * 0.5, sx = w * 0.3, ws = [];
      for (var i = 0; i < N; i++) {
        var y = h * (0.1 + 0.8 * i / (N - 1)), x = w * (0.62 + 0.3 * jit[i] * 0.7 + (i % 2 ? 0.0 : 0.04));
        ws.push({ x: x, y: y, path: [[cx, cy], [sx + (i - 3) * 0, cy], [sx + (i - 3) * 0, y], [x, y]], i: i });
      }
      return { w: w, h: h, cx: cx, cy: cy, sx: sx, ws: ws };
    }
    A.animate(cv, function (t) {
      var g = geo(), w = g.w, h = g.h, tt = T(t), p = tt % CYC;
      ctx.clearRect(0, 0, w, h);
      var DEAD = 4, ALT = 5;
      /* phases: <6 normal · 6-9 stall/warn · 9-13 reassigned · >13.3 recover */
      var dead = p > 6 && p < 13.3;
      /* tick marks along trunk */
      ctx.font = '500 9px ui-monospace,Consolas,monospace'; ctx.fillStyle = C.ti;
      g.ws.forEach(function (wk) { stroke(ctx, wk.path, dead && wk.i === DEAD ? C.rule : C.ti, 1, dead && wk.i === DEAD ? [3, 4] : []); });
      /* coordinator */
      sq(ctx, g.cx, g.cy, 22, C.carbon, C.por); sq(ctx, g.cx, g.cy, 8, C.por);
      ctx.fillStyle = C.ti; ctx.fillText('COORDINATOR', g.cx - 22, g.cy + 28);
      /* workers */
      g.ws.forEach(function (wk) {
        var isD = wk.i === DEAD, isA = wk.i === ALT;
        var col = C.ti, fill = null;
        if (isD && dead) { col = p < 9 ? C.warn : C.ti; }
        else if (isA && p > 9 && p < 13.3) { col = C.lime; }
        ctx.beginPath(); ctx.arc(wk.x, wk.y, 9, 0, 6.283); ctx.fillStyle = C.carbon; ctx.fill();
        ctx.strokeStyle = col; ctx.lineWidth = 1.5; ctx.setLineDash(isD && dead && p >= 9 ? [3, 3] : []); ctx.stroke(); ctx.setLineDash([]);
        if (!(isD && dead && p >= 9)) { ctx.beginPath(); ctx.arc(wk.x, wk.y, 3.4, 0, 6.283); ctx.fillStyle = col === C.ti ? C.por : col; ctx.fill(); }
        else { ctx.beginPath(); ctx.moveTo(wk.x - 5, wk.y + 5); ctx.lineTo(wk.x + 5, wk.y - 5); ctx.strokeStyle = C.ti; ctx.stroke(); }
        ctx.fillStyle = col === C.ti ? C.ti : col; ctx.fillText('W0' + (wk.i + 1), wk.x + 14, wk.y + 3);
      });
      /* pulses: one chunk per worker on staggered cycles */
      g.ws.forEach(function (wk) {
        var L = plen(wk.path), per = 3.2, off = wk.i * 0.46, ph = ((tt + off) % per) / per, d = ph * L;
        var isD = wk.i === DEAD;
        if (isD && dead) {                                   /* stall: chunk stops short and flashes */
          if (p < 9) { var xy = at(wk.path, L * 0.7); sq(ctx, xy[0], xy[1], 8, null, C.warn); if (Math.floor(p * 2) % 2 === 0) sq(ctx, xy[0], xy[1], 4, C.warn); }
          return;
        }
        var xy2 = at(wk.path, d); sq(ctx, xy2[0], xy2[1], 6, C.por);
      });
      /* reassignment: unfinished chunk re-routed to W06 along a lime path */
      if (p > 9 && p < 13.3) {
        var wa = g.ws[ALT], L2 = plen(wa.path), k = A.easeOut((p - 9) / 2.2), pp = at(wa.path, L2 * k);
        stroke(ctx, wa.path, C.lime, 1.5, [6, 4]);
        sq(ctx, pp[0], pp[1], 9, C.lime);
        ctx.fillStyle = C.lime; ctx.fillText('c014 · a2 → W06', wa.x - 100, wa.y - 16);
        var wd = g.ws[DEAD]; ctx.fillStyle = C.ti; ctx.fillText('a1 timed out', wd.x - 96, wd.y - 16);
      } else if (p > 6 && p <= 9) { var wd2 = g.ws[DEAD]; ctx.fillStyle = C.warn; ctx.fillText('heartbeat late', wd2.x - 96, wd2.y - 16); }
    });
  })();

  /* ============ B — editorial constellation ============ */
  (function () {
    var cv = $('.hB-right canvas'); if (!cv) return;
    var ctx = A.fitCanvas(cv), nodes = [], edges = [], route = [], rnd = A.rng(20260), N = 46;
    /* seeded blue-noise-ish layout in unit square */
    var tries = 0; while (nodes.length < N && tries++ < 4000) {
      var x = 0.08 + rnd() * 0.84, y = 0.12 + rnd() * 0.72, ok = true;
      for (var i = 0; i < nodes.length; i++) if (Math.hypot(nodes[i].x - x, nodes[i].y - y) < 0.085) { ok = false; break; }
      if (ok) nodes.push({ x: x, y: y, r: 1.5 + rnd() * 1.6, ph: rnd() * 6.28 });
    }
    nodes.forEach(function (a, i) {
      var d = nodes.map(function (b, j) { return [j, Math.hypot(a.x - b.x, a.y - b.y)]; }).filter(function (q) { return q[0] !== i; }).sort(function (p, q) { return p[1] - q[1]; }).slice(0, 2);
      d.forEach(function (q) { var k = i < q[0] ? i + '-' + q[0] : q[0] + '-' + i; if (!edges.some(function (e) { return e.k === k; })) edges.push({ k: k, a: i, b: q[0] }); });
    });
    /* coordinator = node nearest (0.22,0.5); target = node nearest (0.84,0.72); route by BFS */
    function near(px, py) { var b = 0, bd = 9; nodes.forEach(function (n, i) { var d = Math.hypot(n.x - px, n.y - py); if (d < bd) { bd = d; b = i; } }); return b; }
    var co = near(0.22, 0.5), tg = near(0.84, 0.72), prev = {}, q = [co]; prev[co] = -1;
    while (q.length) { var u = q.shift(); if (u === tg) break; edges.forEach(function (e) { var v = e.a === u ? e.b : e.b === u ? e.a : -1; if (v > -1 && prev[v] === undefined) { prev[v] = u; q.push(v); } }); }
    if (prev[tg] !== undefined) { var c = tg; while (c !== -1) { route.unshift(c); c = prev[c]; } } else route = [co, tg];
    A.animate(cv, function (t) {
      var w = cv._w, h = cv._h, tt = T(t); ctx.clearRect(0, 0, w, h);
      function P(i) { var n = nodes[i]; return [n.x * w + Math.sin(tt * 0.35 + n.ph) * 2.2, n.y * h + Math.cos(tt * 0.3 + n.ph) * 2.2]; }
      edges.forEach(function (e) { var a = P(e.a), b = P(e.b); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.strokeStyle = 'rgba(146,150,156,.28)'; ctx.lineWidth = 1; ctx.stroke(); });
      var rp = route.map(P); stroke(ctx, rp, C.por, 1.6);
      nodes.forEach(function (n, i) { var p = P(i); ctx.beginPath(); ctx.arc(p[0], p[1], n.r, 0, 6.283); ctx.fillStyle = route.indexOf(i) > -1 ? C.por : C.ti; ctx.fill(); });
      var cp = P(co); ctx.beginPath(); ctx.arc(cp[0], cp[1], 11, 0, 6.283); ctx.strokeStyle = C.por; ctx.lineWidth = 1.25; ctx.stroke(); ctx.beginPath(); ctx.arc(cp[0], cp[1], 4.5, 0, 6.283); ctx.fillStyle = C.por; ctx.fill();
      var tp = P(tg); sq(ctx, tp[0], tp[1], 9, null, C.por);
      var L = plen(rp), d = ((tt * 0.12) % 1) * L, xy = at(rp, d); sq(ctx, xy[0], xy[1], 7, C.lime);
      ctx.font = '500 10px ui-monospace,Consolas,monospace'; ctx.lineJoin = 'round'; ctx.lineWidth = 4; ctx.strokeStyle = C.carbon; [['coordinator', cp[0] + 16, cp[1] + 4], ['worker', tp[0] - 52, tp[1] - 12]].forEach(function (L) { ctx.strokeText(L[0], L[1], L[2]); ctx.fillStyle = C.ti; ctx.fillText(L[0], L[1], L[2]); });
    });
  })();

  /* ============ C — chunk map ============ */
  (function () {
    var cv = $('.hC-art canvas'); if (!cv) return;
    var ctx = A.fitCanvas(cv);
    function hash(x, y) { var n = (x * 374761393 + y * 668265263) | 0; n = (n ^ (n >>> 13)) * 1274126177; return ((n ^ (n >>> 16)) >>> 0) / 4294967296; }
    A.animate(cv, function (t) {
      var w = cv._w, h = cv._h, tt = T(t); ctx.clearRect(0, 0, w, h);
      var cell = Math.max(11, Math.min(22, Math.round(w / 14))), cols = Math.floor(w / cell), rows = Math.floor((h - 26) / cell), ox = (w - cols * cell) / 2, oy = 6;
      var front = ((tt * 0.9) % (cols + 8)) - 4;
      for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) {
        var x = ox + c * cell + cell / 2, y = oy + r * cell + cell / 2, hv = hash(c, r), edge = c + hv * 3 - front, s = cell * 0.56;
        if (edge < 0) {                                   /* behind the wave: accepted, a few retries/reassigned */
          if (hv > 0.93) { ctx.strokeStyle = C.por; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x - s / 2, y - s / 2); ctx.lineTo(x + s / 2, y + s / 2); ctx.moveTo(x + s / 2, y - s / 2); ctx.lineTo(x - s / 2, y + s / 2); ctx.stroke(); }
          else if (hv < 0.02 && edge < -2) sq(ctx, x, y, s + 1, C.lime);
          else sq(ctx, x, y, s, C.por);
        } else if (edge < 1.2) sq(ctx, x, y, s, null, C.por) , ctx.fillRect(x - 2, y - 2, 4, 4);
        else { ctx.strokeStyle = 'rgba(244,244,240,.38)'; ctx.lineWidth = 1; ctx.strokeRect(x - s / 2, y - s / 2, s, s); }
      }
    });
  })();
})();
