/*
 * vector-touches.js — Orthogonal North
 *
 * Two pieces of linear-algebra eye candy, added on top of the existing page:
 *   1. A north-seeking vector field behind the "Let's connect" section (#contact).
 *   2. Small touches:
 *      - About card icons become two vectors that swing to 90° on hover/focus/tap
 *        (on touch screens, also as each card scrolls through the middle of the
 *        screen), with a dot-product readout (a·b → 0).
 *      - The contact form's "Message sent" check draws itself as two perpendicular
 *        strokes, then a right-angle mark fades in.
 *
 * Install: add this line just before </body> in index.html:
 *   <script src="vector-touches.js" defer></script>
 *
 * It only looks for existing elements (#contact, .about-card .icon-wrap,
 * #formSuccess .check-circle) and quietly skips anything it can't find.
 * Colors come from the page's CSS tokens, so light and dark themes both work.
 * Honors prefers-reduced-motion.
 */
(function () {
  'use strict';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var NS = 'http://www.w3.org/2000/svg';
  var FIELD_SECTION = 'contact';   // id of the section the vector field sits behind

  /* ---------- styles ---------- */
  var css = [
    '.vt-field-host { position: relative; isolation: isolate; }',
    '.vt-field-host > .inner { position: relative; z-index: 1; }',
    '.vt-field { position: absolute; inset: 0; width: 100%; height: 100%; z-index: 0; pointer-events: none; display: block; }',
    '.vt-icon { width: 30px; height: 30px; overflow: visible; }',
    '.vt-dot { font-family: ui-monospace, "SF Mono", Menlo, Consolas, monospace; font-size: 0.74rem; color: var(--fg-muted); font-variant-numeric: tabular-nums; margin-top: -0.35rem; transition: color 0.2s; }',
    '.about-card.vt-perp .vt-dot { color: var(--accent); }',
    '.about-card.vt-card { cursor: default; transition: border-color 0.2s, box-shadow 0.2s; }',
    '.about-card.vt-card:hover, .about-card.vt-card:focus-visible, .about-card.vt-card.vt-on { border-color: var(--accent); box-shadow: 0 4px 18px color-mix(in srgb, var(--accent) 14%, transparent); outline: none; }'
  ].join('\n');
  var style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  var el = function (tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  };

  /* ---------- 1. north-seeking vector field ---------- */
  (function field() {
    var host = document.getElementById(FIELD_SECTION);
    if (!host) return;
    host.classList.add('vt-field-host');
    var cv = document.createElement('canvas');
    cv.className = 'vt-field';
    cv.setAttribute('aria-hidden', 'true');
    host.insertBefore(cv, host.firstChild);
    var ctx = cv.getContext('2d');
    var w = 0, h = 0, arrows = [], visible = false, accent = '#0097a7';
    var ptr = { x: 0, y: 0, last: -1e9 };
    var NORTH = -Math.PI / 2;

    function readColor() {
      accent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || accent;
    }
    readColor();
    try { window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', readColor); } catch (e) {}
    new MutationObserver(readColor).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class'] });

    function build() {
      var r = cv.getBoundingClientRect(), d = window.devicePixelRatio || 1;
      w = r.width; h = r.height;
      cv.width = Math.round(w * d); cv.height = Math.round(h * d);
      ctx.setTransform(d, 0, 0, d, 0, 0);
      var gap = Math.max(28, Math.min(40, w / 26));
      var cols = Math.max(1, Math.floor(w / gap)), rows = Math.max(1, Math.floor(h / gap));
      arrows = [];
      for (var j = 0; j < rows; j++) for (var i = 0; i < cols; i++) {
        arrows.push({ x: (i + 0.5) * w / cols, y: (j + 0.5) * h / rows, a: reduce ? NORTH : Math.random() * Math.PI * 2, gap: gap });
      }
      if (reduce) draw(0);
    }
    new ResizeObserver(build).observe(cv);

    function point(e) {
      var r = cv.getBoundingClientRect();
      ptr.x = e.clientX - r.left; ptr.y = e.clientY - r.top; ptr.last = performance.now();
    }
    host.addEventListener('pointermove', point, { passive: true });
    host.addEventListener('pointerdown', point, { passive: true });

    function arrow(x1, y1, x2, y2, alpha) {
      var dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy);
      if (L < 0.5) return;
      var ux = dx / L, uy = dy / L, hd = Math.min(6, L * 0.6);
      ctx.globalAlpha = alpha;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2 - ux * hd * 0.7, y2 - uy * hd * 0.7); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x2, y2);
      ctx.lineTo(x2 - ux * hd - uy * hd * 0.45, y2 - uy * hd + ux * hd * 0.45);
      ctx.lineTo(x2 - ux * hd + uy * hd * 0.45, y2 - uy * hd - ux * hd * 0.45);
      ctx.closePath(); ctx.fill();
    }

    function draw(now) {
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = ctx.fillStyle = accent; ctx.lineWidth = 1.5; ctx.lineCap = 'round';
      var active = !reduce && now - ptr.last < 1400;
      for (var n = 0; n < arrows.length; n++) {
        var f = arrows[n];
        var d = Math.hypot(ptr.x - f.x, ptr.y - f.y);
        if (!reduce) {
          var target = active ? Math.atan2(ptr.y - f.y, ptr.x - f.x) : NORTH;
          var diff = ((target - f.a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
          var rate = active ? 0.14 : 0.02 + 0.03 * Math.max(0, 1 - d / (w * 0.9));
          f.a += diff * rate;
        }
        var near = active ? Math.max(0, 1 - d / (Math.max(w, h) * 0.4)) : 0;
        var align = (Math.cos(f.a - NORTH) + 1) / 2;
        // Kept faint: this is texture behind copy, not the main event.
        var alpha = active ? 0.1 + 0.3 * near : 0.08 + 0.14 * align;
        var len = f.gap * (0.34 + 0.12 * near);
        var cx = Math.cos(f.a) * len / 2, cy = Math.sin(f.a) * len / 2;
        arrow(f.x - cx, f.y - cy, f.x + cx, f.y + cy, alpha);
      }
      ctx.globalAlpha = 1;
    }

    var raf = null;
    function loop(now) { draw(now); raf = visible ? requestAnimationFrame(loop) : null; }
    new IntersectionObserver(function (es) {
      visible = es[0].isIntersecting;
      if (visible && !raf && !reduce) raf = requestAnimationFrame(loop);
    }).observe(host);
  })();

  /* ---------- 2a. About cards: vectors that swing to 90° ---------- */
  (function cards() {
    var wraps = document.querySelectorAll('.about-card .icon-wrap');
    var rest = [55, 35, 70];
    var noHover = window.matchMedia && window.matchMedia('(hover: none)').matches;
    Array.prototype.forEach.call(wraps, function (wrap, idx) {
      var card = wrap.closest('.about-card');
      var start = rest[idx % rest.length];
      wrap.innerHTML = '';
      var svg = el('svg', { class: 'vt-icon', viewBox: '-6 -38 52 52', 'aria-hidden': 'true' }, wrap);
      el('line', { x1: 0, y1: 0, x2: 33, y2: 0, stroke: 'var(--fg-muted)', 'stroke-width': 3, 'stroke-linecap': 'round' }, svg);
      el('polygon', { points: '40,0 31,-5 31,5', fill: 'var(--fg-muted)' }, svg);
      var g = el('g', {}, svg);
      el('line', { x1: 0, y1: 0, x2: 29, y2: 0, stroke: 'var(--accent)', 'stroke-width': 3, 'stroke-linecap': 'round' }, g);
      el('polygon', { points: '36,0 27,-5 27,5', fill: 'var(--accent)' }, g);
      var mark = el('polyline', { points: '8,0 8,-8 0,-8', fill: 'none', stroke: 'var(--accent)', 'stroke-width': 1.6, opacity: 0 }, svg);

      var out = document.createElement('div');
      out.className = 'vt-dot';
      out.setAttribute('aria-hidden', 'true');
      var h3 = card.querySelector('h3');
      (h3 && h3.nextSibling) ? card.insertBefore(out, h3.nextSibling) : card.appendChild(out);

      card.classList.add('vt-card');
      if (!card.hasAttribute('tabindex')) card.setAttribute('tabindex', '0');

      var deg = start, goal = start, raf = null;
      function render() {
        g.setAttribute('transform', 'rotate(' + (-deg) + ')');
        var dot = Math.cos(deg * Math.PI / 180), perp = Math.abs(deg - 90) < 0.5;
        out.textContent = 'a·b = ' + (Math.abs(dot) < 0.005 ? '0.00' : dot.toFixed(2)) + '   θ = ' + deg.toFixed(0) + '°' + (perp ? '   ⟂' : '');
        card.classList.toggle('vt-perp', perp);
        mark.setAttribute('opacity', perp ? 0.9 : 0);
      }
      function tick() {
        deg += (goal - deg) * (reduce ? 1 : 0.14);
        if (Math.abs(goal - deg) < 0.2) deg = goal;
        render();
        raf = deg !== goal ? requestAnimationFrame(tick) : null;
      }
      function to(d) { goal = d; if (raf) cancelAnimationFrame(raf); raf = requestAnimationFrame(tick); }
      card.addEventListener('mouseenter', function () { to(90); });
      card.addEventListener('mouseleave', function () { if (!card.classList.contains('vt-on')) to(start); });
      card.addEventListener('focus', function () { to(90); });
      card.addEventListener('blur', function () { card.classList.remove('vt-on'); to(start); });
      card.addEventListener('click', function () { to(card.classList.toggle('vt-on') ? 90 : start); });
      // No hover on touch screens: swing to 90° while the card passes through the
      // middle of the screen, and back once it leaves (unless tapped on).
      if (noHover && 'IntersectionObserver' in window) {
        new IntersectionObserver(function (es) {
          if (es[0].isIntersecting) to(90);
          else if (!card.classList.contains('vt-on')) to(start);
        }, { rootMargin: '-35% 0px -35% 0px' }).observe(card);
      }
      render();
    });
  })();

  /* ---------- 2b. Perpendicular checkmark on "Message sent" ---------- */
  (function check() {
    var box = document.getElementById('formSuccess');
    if (!box) return;
    var old = box.querySelector('.check-circle') || box.querySelector('svg');
    var svg = el('svg', { class: 'check-circle', viewBox: '0 0 88 88', fill: 'none', 'aria-hidden': 'true' });
    el('circle', { cx: 44, cy: 44, r: 41, stroke: 'var(--success, var(--accent))', 'stroke-width': 2.5, opacity: 0.35 }, svg);
    // Two strokes at exactly 90°: (13,13) and (28,-28) have a zero dot product.
    var a = el('path', { d: 'M24 46 L37 59', stroke: 'var(--success, var(--accent))', 'stroke-width': 5, 'stroke-linecap': 'round' }, svg);
    var b = el('path', { d: 'M37 59 L65 31', stroke: 'var(--success, var(--accent))', 'stroke-width': 5, 'stroke-linecap': 'round' }, svg);
    var r = el('path', { d: 'M33.5 55.5 L37 52 L40.5 55.5', stroke: 'var(--fg-muted)', 'stroke-width': 1.3 }, svg);
    old ? old.replaceWith(svg) : box.insertBefore(svg, box.firstChild);

    function play() {
      [a, b].forEach(function (p) { var L = p.getTotalLength(); p.style.strokeDasharray = L; p.style.strokeDashoffset = L; });
      r.style.opacity = 0;
      if (reduce || !a.animate) { a.style.strokeDashoffset = b.style.strokeDashoffset = 0; r.style.opacity = 1; return; }
      a.animate([{ strokeDashoffset: a.getTotalLength() }, { strokeDashoffset: 0 }], { duration: 260, easing: 'ease-in', fill: 'forwards', delay: 150 });
      b.animate([{ strokeDashoffset: b.getTotalLength() }, { strokeDashoffset: 0 }], { duration: 420, easing: 'ease-out', fill: 'forwards', delay: 410 });
      r.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, fill: 'forwards', delay: 900 });
    }
    var shown = function () { return box.classList.contains('show') || getComputedStyle(box).display !== 'none'; };
    var was = shown();
    if (was) play();
    new MutationObserver(function () {
      var now = shown();
      if (now && !was) play();
      was = now;
    }).observe(box, { attributes: true, attributeFilter: ['class', 'style', 'hidden'] });
  })();
})();
