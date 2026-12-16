/* AUZOLAN VISUAL LAB — core utilities. Classic script (works from file://). */
(function () {
  'use strict';
  var AUZ = (window.AUZ = window.AUZ || {});

  /* ---------- seeded PRNG (mulberry32). Never Math.random in procedural art. ---------- */
  AUZ.rng = function (seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  AUZ.$ = function (s, r) { return (r || document).querySelector(s); };
  AUZ.$$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  AUZ.clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  AUZ.lerp = function (a, b, t) { return a + (b - a) * t; };
  AUZ.ease = function (t) { t = AUZ.clamp(t, 0, 1); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  AUZ.easeOut = function (t) { t = AUZ.clamp(t, 0, 1); return 1 - Math.pow(1 - t, 3); };

  /* ---------- motion state: OS reduced-motion OR in-lab pause ---------- */
  var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var listeners = [];
  var M = (AUZ.motion = {
    paused: false,
    get reduced() { return !!mq.matches; },
    get still() { return M.paused || !!mq.matches; },   /* true => render static frames, no loops */
    on: function (fn) { listeners.push(fn); },
    set: function (p) {
      M.paused = !!p;
      document.documentElement.setAttribute('data-motion', M.still ? 'paused' : 'on');
      listeners.forEach(function (f) { try { f(M.still); } catch (e) { console.error(e); } });
    }
  });
  if (mq.addEventListener) mq.addEventListener('change', function () { M.set(M.paused); });
  document.documentElement.setAttribute('data-motion', M.still ? 'paused' : 'on');

  /* ---------- shared rAF scheduler: draws only visible canvases, pauses when hidden ---------- */
  var anims = [];
  var running = false;
  function frame(ts) {
    if (document.hidden || M.still) { running = false; return; }
    anims.forEach(function (a) { if (a.visible) a.draw(ts / 1000); });
    requestAnimationFrame(frame);
  }
  AUZ.kick = function () { if (!running && !M.still && !document.hidden) { running = true; requestAnimationFrame(frame); } };
  AUZ.animate = function (el, draw) {
    var a = { el: el, draw: draw, visible: false };
    anims.push(a);
    el._redraw = function () { draw(performance.now() / 1000); };
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { es.forEach(function (e) { a.visible = e.isIntersecting; if (a.visible) { draw(performance.now() / 1000); AUZ.kick(); } }); }, { rootMargin: '80px' }).observe(el);
    } else { a.visible = true; }
    return a;
  };
  M.on(function (still) { if (!still) AUZ.kick(); else anims.forEach(function (a) { if (a.visible) a.draw(performance.now() / 1000); }); });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) AUZ.kick(); });

  /* ---------- hi-dpi canvas helper ---------- */
  AUZ.fitCanvas = function (cv, onResize) {
    var ctx = cv.getContext('2d');
    function fit() {
      var r = cv.getBoundingClientRect();
      var dpr = Math.min(window.devicePixelRatio || 1, 2);   /* cap DPR at 2 */
      var w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cv._w = w; cv._h = h;
      if (onResize) onResize(w, h);
      if (cv._redraw) cv._redraw();          /* resizing clears the canvas: always repaint */
    }
    if ('ResizeObserver' in window) new ResizeObserver(fit).observe(cv); else window.addEventListener('resize', fit);
    fit();
    return ctx;
  };
  AUZ.cssVar = function (el, name) { return getComputedStyle(el).getPropertyValue(name).trim(); };

  /* ---------- contrast maths (WCAG 2.x relative luminance) ---------- */
  function lin(c) { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
  function hex(h) { h = h.replace('#', ''); return [0, 2, 4].map(function (i) { return parseInt(h.substr(i, 2), 16); }); }
  AUZ.lum = function (h) { var c = hex(h); return 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]); };
  AUZ.contrast = function (a, b) { var x = AUZ.lum(a), y = AUZ.lum(b); if (x < y) { var t = x; x = y; y = t; } return (x + 0.05) / (y + 0.05); };

  /* ---------- letter geometry for original wordmarks (no font dependency) ----------
     Each glyph lives in a 10 x 14 box. Strokes only, so weight is a single parameter. */
  var G = {
    A: 'M0 14L5 0L10 14M2.2 9.4H7.8',
    U: 'M0 0V9.5C0 12.5 2.2 14 5 14C7.8 14 10 12.5 10 9.5V0',
    Z: 'M0 0H10L0 14H10',
    O: 'M5 0C8.6 0 10 3 10 7C10 11 8.6 14 5 14C1.4 14 0 11 0 7C0 3 1.4 0 5 0Z',
    L: 'M0 0V14H10',
    N: 'M0 14V0L10 14V0'
  };
  var WORD = 'AUZOLAN'.split('');
  var ADV = 13;
  /* Node anchor points per glyph (for the node-ligature variant) */
  var NODES = { A: [[0, 14], [5, 0], [10, 14]], U: [[0, 0], [10, 0], [5, 14]], Z: [[0, 0], [10, 0], [0, 14], [10, 14]], O: [[5, 0], [10, 7], [5, 14], [0, 7]], L: [[0, 0], [0, 14], [10, 14]], N: [[0, 14], [0, 0], [10, 14], [10, 0]] };

  /* 5x7 chunk bitmaps for the cell-built variant */
  var BM = {
    A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
    U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
    Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
    O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
    L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
    N: ['10001', '11001', '10101', '10101', '10011', '10001', '10001']
  };

  /* kind: 'mono' | 'node' | 'chunk' | 'pulse' | 'orbit' | 'heavy'
     o: {fg, accent, sw}  returns an SVG string with viewBox (no fixed size; set width in CSS) */
  AUZ.wordmark = function (kind, o) {
    o = o || {};
    var fg = o.fg || 'currentColor', ac = o.accent || fg, sw = o.sw || (kind === 'heavy' ? 3.4 : 1.4);
    var W = 6 * ADV + 10, parts = '', vb, i, g, x;
    if (kind === 'chunk') {
      var cs = 2.4, gap = 0.5, step = cs + gap, lw = 5 * step, lg = 2.2;
      for (i = 0; i < 7; i++) {
        var bm = BM[WORD[i]], ox = i * (lw + lg);
        for (var r = 0; r < 7; r++) for (var c = 0; c < 5; c++) if (bm[r][c] === '1') {
          /* a single displaced cell on the second A = "reassigned chunk" ghost + new position */
          var isRe = (i === 5 && r === 0 && c === 2);
          var fill = isRe ? ac : fg;
          var dx = isRe ? 0 : 0;
          parts += '<rect x="' + (ox + c * step + dx).toFixed(2) + '" y="' + (r * step).toFixed(2) + '" width="' + cs + '" height="' + cs + '" fill="' + fill + '"/>';
          if (isRe) parts += '<rect x="' + (ox + c * step - 0.3).toFixed(2) + '" y="' + (-step - 1.6).toFixed(2) + '" width="' + (cs + 0.6) + '" height="' + (cs + 0.6) + '" fill="none" stroke="' + ac + '" stroke-width=".35" stroke-dasharray="1 .8"/>';
        }
      }
      var tw = 7 * lw + 6 * lg;
      return '<svg viewBox="-1 -6 ' + (tw + 2) + ' ' + (7 * step + 6) + '" role="img" aria-label="Auzolan wordmark, chunk-cell study" xmlns="http://www.w3.org/2000/svg">' + parts + '</svg>';
    }
    vb = '-3 -4 ' + (W + 6) + ' 22';
    for (i = 0; i < 7; i++) {
      g = WORD[i]; x = i * ADV;
      var stroke = fg, extra = '';
      var p = G[g];
      if (kind === 'pulse' && g === 'A' && i === 0) { p = 'M0 14L5 0L10 14M1.6 10.2H3.6L4.6 8.2L6.2 12.4L7 10.2H8.4'; }
      parts += '<path d="' + p + '" transform="translate(' + x + ' 0)" fill="none" stroke="' + stroke + '" stroke-width="' + sw + '" stroke-linecap="' + (kind === 'heavy' ? 'butt' : 'square') + '" stroke-linejoin="miter"/>';
      if (kind === 'node') {
        NODES[g].forEach(function (n, k) { parts += '<circle cx="' + (x + n[0]) + '" cy="' + n[1] + '" r="1.25" fill="' + (g === 'O' && k === 0 ? ac : fg) + '"/>'; });
        if (i < 6) parts += '<path d="M' + (x + 10) + ' ' + (i % 2 ? 14 : 0) + 'L' + (x + ADV) + ' ' + (i % 2 ? 14 : 0) + '" stroke="' + fg + '" stroke-width=".5" stroke-dasharray="1 1"/>';
      }
      if (g === 'O' && (kind === 'mono' || kind === 'orbit' || kind === 'pulse' || kind === 'heavy' || kind === 'node')) {
        if (kind !== 'heavy') parts += '<circle cx="' + (x + 5) + '" cy="7" r="' + (kind === 'orbit' ? 1.9 : 1.5) + '" fill="' + ac + '"/>';
        if (kind === 'orbit') {
          parts += '<circle cx="' + (x + 5) + '" cy="7" r="8.2" fill="none" stroke="' + fg + '" stroke-width=".4" stroke-dasharray="1.2 1.4"/>';
          parts += '<circle cx="' + (x + 5 + 8.2 * Math.cos(-0.6)) + '" cy="' + (7 + 8.2 * Math.sin(-0.6)) + '" r=".9" fill="' + ac + '"/>';
        }
        if (kind === 'heavy') parts += '<rect x="' + (x + 3) + '" y="5" width="4" height="4" fill="' + ac + '"/>';
      }
    }
    return '<svg viewBox="' + vb + '" role="img" aria-label="Auzolan wordmark, ' + kind + ' study" xmlns="http://www.w3.org/2000/svg">' + parts + '</svg>';
  };
  /* Monogram: three-node triangle (coordinator apex, two workers) */
  AUZ.mark = function (o) {
    o = o || {}; var fg = o.fg || 'currentColor', ac = o.accent || fg;
    return '<svg viewBox="-2 -2 24 24" role="img" aria-label="Auzolan mark" xmlns="http://www.w3.org/2000/svg"><path d="M2 19L10 2L18 19M5 13H15" fill="none" stroke="' + fg + '" stroke-width="1.6" stroke-linecap="square"/><circle cx="10" cy="2" r="2.2" fill="' + ac + '"/><circle cx="2" cy="19" r="1.8" fill="' + fg + '"/><circle cx="18" cy="19" r="1.8" fill="' + fg + '"/></svg>';
  };

  /* ---------- font availability by measurement (never assumes) ---------- */
  AUZ.fontLoaded = function (family) {
    var c = document.createElement('canvas').getContext('2d'), s = 'mmmmmmlliWWQ@#1234567890 sphinx', res = [];
    ['monospace', 'serif', 'sans-serif'].forEach(function (b) {
      c.font = '40px ' + b; var w0 = c.measureText(s).width;
      c.font = '40px "' + family + '",' + b; var w1 = c.measureText(s).width;
      res.push(Math.abs(w0 - w1) > 0.01);
    });
    return res.some(Boolean);
  };

  /* ---------- tiny DOM helpers ---------- */
  AUZ.h = function (tag, attrs, html) {
    var e = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { if (k === 'class') e.className = attrs[k]; else e.setAttribute(k, attrs[k]); });
    if (html != null) e.innerHTML = html;
    return e;
  };
  AUZ.announce = function (msg) { var r = document.getElementById('live'); if (r) { r.textContent = ''; setTimeout(function () { r.textContent = msg; }, 30); } };

  /* ---------- semantic state glyphs (shape + colour; never colour alone) ---------- */
  AUZ.STATES = [
    { id: 'queued', label: 'Queued', note: 'Waiting for a free worker', glyph: '<rect x="3" y="3" width="10" height="10" fill="none" stroke="currentColor" stroke-width="1.5"/>' },
    { id: 'processing', label: 'Processing', note: 'Chunk in flight on a worker', glyph: '<circle cx="8" cy="8" r="5.5" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M8 2.5A5.5 5.5 0 0 1 13.5 8H8Z" fill="currentColor"/>' },
    { id: 'completed', label: 'Completed', note: 'Result accepted exactly once', glyph: '<rect x="2.5" y="2.5" width="11" height="11" fill="currentColor"/><path d="M5 8.2L7.2 10.4L11 5.8" fill="none" stroke="var(--glyph-ink,#08090B)" stroke-width="1.6"/>' },
    { id: 'recovery', label: 'Recovery', note: 'Requeued, new attempt assigned', glyph: '<path d="M13 8A5 5 0 1 1 10.6 3.7" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M13.4 2.4V6H9.8Z" fill="currentColor"/>' },
    { id: 'warning', label: 'Warning', note: 'Heartbeat late, not yet timed out', glyph: '<path d="M8 2L14.5 13.5H1.5Z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="miter"/><path d="M8 6.5V9.6M8 11V12" stroke="currentColor" stroke-width="1.5"/>' },
    { id: 'failure', label: 'Failure', note: 'Attempts exhausted or rejected', glyph: '<path d="M8 1.8L14.2 8L8 14.2L1.8 8Z" fill="currentColor"/><path d="M5.8 5.8L10.2 10.2M10.2 5.8L5.8 10.2" stroke="var(--glyph-ink,#08090B)" stroke-width="1.5"/>' },
    { id: 'disconnected', label: 'Disconnected', note: 'Silent; presumed gone', glyph: '<circle cx="8" cy="8" r="5.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-dasharray="2.2 1.6"/><path d="M3.5 12.5L12.5 3.5" stroke="currentColor" stroke-width="1.5"/>' }
  ];
  AUZ.glyph = function (id, size) {
    var s = AUZ.STATES.filter(function (x) { return x.id === id; })[0];
    return '<svg class="gl st-' + id + '" viewBox="0 0 16 16" width="' + (size || 16) + '" height="' + (size || 16) + '" aria-hidden="true" focusable="false">' + (s ? s.glyph : '') + '</svg>';
  };
})();
