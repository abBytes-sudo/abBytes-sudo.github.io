/* Atlas theme.
   What this file does, in the order it appears:
     1. the menu on phones and the clock in the top bar
     2. small tools: rolling digits, type that thickens under the cursor
     3. the sheet: the measured grid behind the index, bending under the cursor
     4. the index: rows, the picture that changes tile by tile, readouts, turning its own pages
        (each row's plan draws itself in CSS when the row is showing, hovered or focused)
     5. the project page: the lead picture as a floating sheet, the glass over photographs,
        the drawing set that unfolds one sheet at a time, and the plan that draws itself
     6. things that arrive on scroll, the reading line, the scroll rail, cards that lean
     7. the 3D room: one frame from the room library, loaded only when asked for
   No libraries. Everything heavy waits until it is needed. With reduced motion
   (or ?still in the address) the page is drawn once and stays put. */

/* Where the 3D room library lives. The room and its look are set in the page,
   on the element with data-room (see the 3D ROOM SLOT in index.html). */
var LIBRARY_BASE = '/rooms/';

(function () {
  'use strict';

  var doc = document, win = window, root = doc.documentElement;
  function all(sel, ctx) { return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel)); }
  function one(sel, ctx) { return (ctx || doc).querySelector(sel); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function mq(q) { return !!(win.matchMedia && win.matchMedia(q).matches); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function cssVar(name, fallback) { return (getComputedStyle(root).getPropertyValue(name) || '').trim() || fallback; }
  function rgb(hex) {
    var m = /^#?([0-9a-f]{6})$/i.exec(hex);
    if (!m) return '36,56,255';
    var n = parseInt(m[1], 16);
    return (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255);
  }

  var calm = mq('(prefers-reduced-motion: reduce)') || /[?&]still\b/.test(location.search);
  var fine = mq('(hover: hover) and (pointer: fine)');
  var raf = win.requestAnimationFrame ? win.requestAnimationFrame.bind(win) : function (f) { return setTimeout(function () { f(Date.now()); }, 16); };
  var now = function () { return win.performance && performance.now ? performance.now() : Date.now(); };
  var BRAND = cssVar('--brand', '#2438ff');
  var BRAND_RGB = rgb(BRAND);
  var TINT = cssVar('--tint', '#e9ebf0');

  root.classList.add('ready');
  if (calm) root.classList.add('calm');

  /* One scroll / resize listener for everything that follows the page */
  var onFrame = [], framePending = false;
  function runFrame() { framePending = false; for (var i = 0; i < onFrame.length; i++) onFrame[i](); }
  function askFrame() { if (!framePending) { framePending = true; raf(runFrame); } }
  win.addEventListener('scroll', askFrame, { passive: true });
  win.addEventListener('resize', askFrame);
  win.addEventListener('load', askFrame);
  function canScroll() { return root.scrollHeight > win.innerHeight + 4; }

  /* ---- 1. Menu (phones) and clock -------------------------------------- */
  var btn = one('.bar__menu');
  var nav = doc.getElementById('nav');
  if (btn && nav) {
    var setMenu = function (open) {
      if (open) { nav.setAttribute('data-open', ''); } else { nav.removeAttribute('data-open'); }
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.textContent = open ? 'Close' : 'Menu';
      root.style.overflow = open ? 'hidden' : '';
    };
    btn.addEventListener('click', function () { setMenu(!nav.hasAttribute('data-open')); });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    doc.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });
  }

  /* The studio's local time: data-clock holds the time zone, data-clock-label what to call it */
  var clock = one('[data-clock]');
  if (clock && win.Intl && Intl.DateTimeFormat) {
    try {
      var fmt = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: clock.getAttribute('data-clock') || 'UTC' });
      var label = clock.getAttribute('data-clock-label') || '';
      var tickClock = function () { clock.textContent = fmt.format(new Date()) + (label ? ' ' + label : ''); };
      tickClock();
      clock.hidden = false;
      setInterval(tickClock, 15000);
    } catch (err) { /* an unknown time zone: leave the clock out */ }
  }

  /* ---- 2. Small tools --------------------------------------------------- */

  /* Rolling digits. Returns a function that sets a new value of the same length. */
  function makeOdo(el) {
    if (!el) return function () {};
    var val = el.textContent.trim();
    if (calm || !/^\d+$/.test(val)) return function (v) { el.textContent = v; };
    var sr = doc.createElement('span'); sr.className = 'vh'; sr.textContent = val;
    var box = doc.createElement('span'); box.className = 'odo'; box.setAttribute('aria-hidden', 'true');
    var cols = [];
    for (var i = 0; i < val.length; i++) {
      var col = doc.createElement('span'); col.className = 'odo__d';
      for (var d = 0; d < 10; d++) { var s = doc.createElement('span'); s.textContent = d; col.appendChild(s); }
      box.appendChild(col); cols.push(col);
    }
    el.textContent = ''; el.appendChild(sr); el.appendChild(box);
    function set(v) {
      sr.textContent = v;
      for (var j = 0; j < cols.length; j++) cols[j].style.transform = 'translateY(' + (-(+v.charAt(j) || 0) * 10) + '%)';
    }
    set(val.replace(/\d/g, '0'));
    raf(function () { raf(function () { set(val); }); });
    return set;
  }

  /* Digits that spin for a moment before they settle (used when a block arrives) */
  function spin(el) {
    var final = el.textContent;
    if (!/\d/.test(final)) return;
    var t0 = now(), dur = 750, n = final.length;
    el.style.fontVariantNumeric = 'tabular-nums';
    (function step() {
      var p = clamp((now() - t0) / dur, 0, 1);
      if (p >= 1) { el.textContent = final; el.style.fontVariantNumeric = ''; return; }
      el.textContent = final.replace(/\d/g, function (ch, idx) { return p > 0.35 + 0.6 * (idx / n) ? ch : String(Math.floor(Math.random() * 10)); });
      raf(step);
    })();
  }

  /* Type under the lens: split a line into letters, then thicken the ones near the cursor.
     Screen readers get the plain line; the letters are hidden from them. */
  var lensResets = [];
  function splitLetters(el) {
    var nodes = [], n, tw = doc.createTreeWalker(el, NodeFilter.SHOW_TEXT, null), letters = [], k = 0;
    while ((n = tw.nextNode())) if (/\S/.test(n.nodeValue)) nodes.push(n);
    nodes.forEach(function (tn) {
      var wrap = doc.createElement('span'); wrap.className = 'lens'; wrap.setAttribute('aria-hidden', 'true');
      var sr = doc.createElement('span'); sr.className = 'vh'; sr.textContent = tn.nodeValue;
      Array.from(tn.nodeValue).forEach(function (ch) {
        if (/\s/.test(ch)) { wrap.appendChild(doc.createTextNode(' ')); return; }
        var i = doc.createElement('i'); i.textContent = ch; i.style.setProperty('--i', k++);
        wrap.appendChild(i); letters.push(i);
      });
      var frag = doc.createDocumentFragment(); frag.appendChild(sr); frag.appendChild(wrap);
      tn.parentNode.replaceChild(frag, tn);
    });
    return letters;
  }
  function lens(el) {
    var letters = splitLetters(el);
    if (!fine || !letters.length) return;
    var host = el.closest('a') || el, pts = null, R = 120, base = 500, pending = false, mx = 0, my = 0;
    function measure() {
      var cs = getComputedStyle(el);
      base = parseFloat(cs.fontWeight) || 500;
      R = clamp(parseFloat(cs.fontSize) * 1.7, 70, 240);
      pts = letters.map(function (l) { var b = l.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; });
    }
    function paint() {
      pending = false;
      if (!pts) return;
      for (var i = 0; i < letters.length; i++) {
        var dx = pts[i][0] - mx, dy = pts[i][1] - my, f = Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy) / R);
        letters[i].style.fontWeight = f > 0.03 ? Math.round(base + (880 - base) * f * f) : '';
      }
    }
    function clear() { pts = null; for (var i = 0; i < letters.length; i++) letters[i].style.fontWeight = ''; }
    host.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      if (!pts) measure();
      mx = e.clientX; my = e.clientY;
      if (!pending) { pending = true; raf(paint); }
    });
    host.addEventListener('pointerleave', clear);
    lensResets.push(clear);
  }
  if (!calm) {
    all('[data-lens]').forEach(lens);
    win.addEventListener('scroll', function () { for (var i = 0; i < lensResets.length; i++) lensResets[i](); }, { passive: true });
  }

  all('[data-odo]').forEach(function (el) { if (!el.hasAttribute('data-plate-n') && !el.hasAttribute('data-plate-big')) makeOdo(el); });

  /* ---- 3. The sheet ------------------------------------------------------ */
  /* A drawing grid on a canvas behind the text. A lens follows the cursor and bends
     the lines; a cross-hair reads its position in millimetres. With no mouse the
     lens drifts slowly on its own. Drawn only while it is on screen. */
  all('[data-sheet]').forEach(function (cv) {
    var host = cv.parentNode, ctx = cv.getContext && cv.getContext('2d');
    if (!ctx) return;
    var W = 0, H = 0, lim = 0, dpr = 1, S = 44, R = 190;
    var px = 0, py = 0, has = false, lx = 0, ly = 0, k = 0, t0 = now(), seen = true, running = false, last = 0;
    var mono = cssVar('--font-mono', 'monospace');

    function size() {
      var b = host.getBoundingClientRect();
      dpr = Math.min(win.devicePixelRatio || 1, 2);
      W = b.width; H = b.height;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      var plate = one('.hero__plate', host);
      lim = plate && plate.offsetLeft > 40 ? plate.offsetLeft : W;   /* beside the picture, not under it */
      S = W < 640 ? 32 : 44; R = W < 640 ? 120 : 190;
      if (!lx) { lx = lim * 0.5; ly = H * 0.5; }
    }
    function warp(x, y, B) {
      var dx = x - lx, dy = y - ly, r = Math.sqrt(dx * dx + dy * dy);
      if (r >= R) return [x, y];
      var f = 1 + B * (1 - r / R) * (1 - r / R);
      return [lx + dx * f, ly + dy * f];
    }
    function draw(t) {
      var intro = calm ? 1 : ease(clamp((t - t0) / 1200, 0, 1)), B = 0.36 * k, n, g, q, p;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.lineWidth = 1;
      /* verticals */
      for (n = 0, g = 0.5; g <= lim; g += S, n++) {
        ctx.strokeStyle = 'rgba(11,11,12,' + (n % 4 === 0 ? 0.1 : 0.05) + ')';
        ctx.beginPath(); ctx.moveTo(g, 0);
        if (B > 0.004 && Math.abs(g - lx) < R) {
          for (q = Math.max(0, ly - R); q <= Math.min(H, ly + R); q += 8) { p = warp(g, q, B); ctx.lineTo(p[0], p[1]); }
        }
        ctx.lineTo(g, H * intro); ctx.stroke();
      }
      /* horizontals */
      for (n = 0, g = 0.5; g <= H; g += S, n++) {
        ctx.strokeStyle = 'rgba(11,11,12,' + (n % 4 === 0 ? 0.1 : 0.05) + ')';
        ctx.beginPath(); ctx.moveTo(0, g);
        if (B > 0.004 && Math.abs(g - ly) < R) {
          for (q = Math.max(0, lx - R); q <= Math.min(lim, lx + R); q += 8) { p = warp(q, g, B); ctx.lineTo(p[0], p[1]); }
        }
        ctx.lineTo(lim * intro, g); ctx.stroke();
      }
      /* registration crosses where the heavier lines meet */
      ctx.strokeStyle = 'rgba(11,11,12,' + (0.34 * intro) + ')';
      ctx.beginPath();
      for (g = 0.5; g <= lim; g += S * 4) for (q = 0.5; q <= H; q += S * 4) {
        p = B > 0.004 ? warp(g, q, B) : [g, q];
        ctx.moveTo(p[0] - 4, p[1]); ctx.lineTo(p[0] + 4, p[1]); ctx.moveTo(p[0], p[1] - 4); ctx.lineTo(p[0], p[1] + 4);
      }
      ctx.stroke();
      /* the cross-hair and its reading */
      if (has && fine && !calm && px < lim) {
        ctx.strokeStyle = 'rgba(' + BRAND_RGB + ',0.55)';
        ctx.setLineDash([2, 5]);
        ctx.beginPath(); ctx.moveTo(0, py + 0.5); ctx.lineTo(lim, py + 0.5); ctx.moveTo(px + 0.5, 0); ctx.lineTo(px + 0.5, H); ctx.stroke();
        ctx.setLineDash([]);
        ctx.strokeStyle = 'rgba(' + BRAND_RGB + ',0.9)';
        ctx.beginPath(); ctx.arc(px, py, 22, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = 'rgba(' + BRAND_RGB + ',1)';
        ctx.font = '500 10px ' + mono;
        var txt = 'X ' + ('0000' + Math.round(px * 4)).slice(-4) + '  Y ' + ('0000' + Math.round(py * 4)).slice(-4) + ' MM';
        var tw = ctx.measureText(txt).width, tx = px + 30 + tw > lim ? px - 30 - tw : px + 30;
        ctx.fillText(txt, tx, py - 10 < 14 ? py + 20 : py - 10);
      }
    }
    function loop(t) {
      if (!running) return;
      if (!seen || doc.hidden) { running = false; return; }
      if (fine || t - last > 30) {
        last = t;
        var tx, ty, kt;
        if (has && fine) { tx = px; ty = py; kt = 1; }
        else { tx = lim * (0.5 + 0.36 * Math.sin(t * 0.00027)); ty = H * (0.5 + 0.34 * Math.sin(t * 0.00037 + 1.3)); kt = 0.6; }
        lx += (tx - lx) * (has ? 0.2 : 0.05); ly += (ty - ly) * (has ? 0.2 : 0.05); k += (kt - k) * 0.06;
        draw(t);
      }
      raf(loop);
    }
    function start() { if (calm) { draw(now()); return; } if (!running) { running = true; raf(loop); } }

    size(); start();
    onFrame.push(function () {
      var b = host.getBoundingClientRect();
      if (Math.abs(b.width - W) > 1 || Math.abs(b.height - H) > 1) { size(); if (calm) draw(now()); }
    });
    if (fine) {
      host.addEventListener('pointermove', function (e) {
        if (e.pointerType !== 'mouse') return;
        var b = host.getBoundingClientRect(); px = e.clientX - b.left; py = e.clientY - b.top; has = true;
      });
      host.addEventListener('pointerleave', function () { has = false; });
    }
    if ('IntersectionObserver' in win) {
      new IntersectionObserver(function (es) { seen = es[es.length - 1].isIntersecting; if (seen) start(); }).observe(host);
    }
    doc.addEventListener('visibilitychange', function () { if (!doc.hidden) start(); });
  });

  /* ---- 4. The index ------------------------------------------------------ */
  var hero = one('[data-index]');
  if (hero) (function () {
    var rows = all('.index__row', hero);
    var imgs = all('.plate__stack img', hero);
    var plate = one('.plate', hero), stack = one('.plate__stack', hero), plateLink = one('.plate__link', hero);
    var textEl = one('[data-plate-text]', hero), tagEl = one('[data-plate-tag]', hero), coordEl = one('[data-plate-coord]', hero);
    var countsEl = one('[data-plate-counts]', hero);
    var links = all('[data-plate-link]', hero), pauseBtn = one('[data-plate-pause]', hero);
    var setN = makeOdo(one('[data-plate-n]', hero)), setBig = makeOdo(one('[data-plate-big]', hero));
    var total = rows.length, current = 0, z = 1;
    if (!total || !stack) return;

    function load(img) {
      if (!img || !img.dataset.src) return;
      if (img.dataset.srcset) { img.srcset = img.dataset.srcset; delete img.dataset.srcset; }
      img.src = img.dataset.src;
      delete img.dataset.src;
    }
    function ready(img) { return img && img.complete && img.naturalWidth > 0; }

    /* -- the picture: a canvas that lays the next photograph down tile by tile -- */
    var cv = null, ctx = null, snap = null, sctx = null, W = 0, H = 0, dpr = 1, trans = null, drawn = -1, looping = false;
    function size() {
      var b = stack.getBoundingClientRect();
      dpr = Math.min(win.devicePixelRatio || 1, 2);
      var w = Math.round(b.width * dpr), h = Math.round(b.height * dpr);
      if (!w || !h || (w === W && h === H)) return false;
      W = cv.width = snap.width = w; H = cv.height = snap.height = h;
      return true;
    }
    function cover(c, img) {
      var iw = img.naturalWidth, ih = img.naturalHeight, s = Math.max(W / iw, H / ih), dw = iw * s, dh = ih * s;
      c.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);
    }
    function paint(p) {
      var img = imgs[trans.to], cols = W / dpr < 520 ? 5 : 8, tw = W / cols, rws = Math.max(1, Math.round(H / tw)), th = H / rws;
      var asp = H / W, L = 1.2, K = 1 + L * trans.far, x, y, cx, cy, d, t, hw, hh, zf;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(snap, 0, 0);
      ctx.lineWidth = dpr;
      ctx.strokeStyle = BRAND;
      for (y = 0; y < rws; y++) for (x = 0; x < cols; x++) {
        cx = (x + 0.5) * tw; cy = (y + 0.5) * th;
        d = Math.sqrt(Math.pow(cx / W - trans.ox, 2) + Math.pow((cy / H - trans.oy) * asp, 2));
        t = clamp(p * K - d * L, 0, 1);
        if (t <= 0) continue;
        t = ease(t);
        hw = tw * 0.5 * t + (t >= 1 ? 1 : 0); hh = th * 0.5 * t + (t >= 1 ? 1 : 0);
        zf = 1 + (1 - t) * 0.5;
        ctx.save();
        ctx.beginPath(); ctx.rect(cx - hw, cy - hh, hw * 2, hh * 2); ctx.clip();
        ctx.translate(cx, cy); ctx.scale(zf, zf); ctx.translate(-cx, -cy);
        cover(ctx, img);
        ctx.restore();
        if (t < 1) { ctx.globalAlpha = Math.sin(Math.PI * t); ctx.strokeRect(cx - hw, cy - hh, hw * 2, hh * 2); ctx.globalAlpha = 1; }
      }
    }
    function frame() {
      if (!trans) { looping = false; return; }
      var p = clamp((now() - trans.t0) / trans.dur, 0, 1);
      if (p < 1) { paint(p); raf(frame); return; }
      ctx.setTransform(1, 0, 0, 1, 0, 0); cover(ctx, imgs[trans.to]);
      drawn = trans.to; trans = null; looping = false;
    }
    function go(i, origin) {
      var img = imgs[i];
      if (!cv) return;
      if (!ready(img)) {
        var again = function () { img.removeEventListener('load', again); if (current === i) go(i, origin); };
        img.addEventListener('load', again);
        return;
      }
      size();
      sctx.setTransform(1, 0, 0, 1, 0, 0);
      if (drawn >= 0 || trans) { sctx.drawImage(cv, 0, 0); } else { sctx.fillStyle = TINT; sctx.fillRect(0, 0, W, H); }
      var asp = H / W;
      trans = {
        to: i, t0: now(), dur: 1150, ox: origin[0], oy: origin[1],
        far: Math.sqrt(Math.pow(Math.max(origin[0], 1 - origin[0]), 2) + Math.pow(Math.max(origin[1], 1 - origin[1]) * asp, 2))
      };
      if (!looping) { looping = true; raf(frame); }
    }
    /* where the change starts: on wide screens at the height of the row that asked for it */
    function originFor(row, via) {
      if (via === 'left') return [0, 0.5];
      if (via === 'right') return [1, 0.5];
      var s = stack.getBoundingClientRect(), r = row.getBoundingClientRect();
      if (r.right <= s.left + 8) return [0, clamp((r.top + r.height / 2 - s.top) / s.height, 0, 1)];
      return [0.5, 1];
    }
    if (!calm) {
      cv = doc.createElement('canvas');
      ctx = cv.getContext && cv.getContext('2d');
      if (ctx) {
        cv.className = 'plate__cv'; cv.setAttribute('aria-hidden', 'true');
        snap = doc.createElement('canvas'); sctx = snap.getContext('2d');
        stack.appendChild(cv);
        size();
        plate.classList.add('has-cv');
        go(0, originFor(rows[0]));
        onFrame.push(function () {
          if (!size()) return;
          trans = null;
          if (ready(imgs[current])) { ctx.setTransform(1, 0, 0, 1, 0, 0); cover(ctx, imgs[current]); drawn = current; }
        });
        if (fine) {
          hero.addEventListener('pointermove', function (e) {
            if (e.pointerType !== 'mouse') return;
            var b = hero.getBoundingClientRect();
            stack.style.setProperty('--mx', ((e.clientX - b.left) / b.width * 2 - 1).toFixed(3));
            stack.style.setProperty('--my', ((e.clientY - b.top) / b.height * 2 - 1).toFixed(3));
          });
          hero.addEventListener('pointerleave', function () { stack.style.setProperty('--mx', 0); stack.style.setProperty('--my', 0); });
        }
      } else { cv = null; }
    }

    /* -- readouts -- */
    function coordText(lat, lon) {
      return Math.abs(lat).toFixed(2) + '° ' + (lat < 0 ? 'S' : 'N') + ' · ' + Math.abs(lon).toFixed(2) + '° ' + (lon < 0 ? 'W' : 'E');
    }
    var at = null, coordRun = 0;
    function setCoord(row) {
      if (!coordEl) return;
      var to = row.dataset.lat && row.dataset.lon ? [+row.dataset.lat, +row.dataset.lon] : null, run = ++coordRun;
      if (!to) { coordEl.textContent = '--.--° N · --.--° E'; at = null; return; }
      if (calm || !at) { coordEl.textContent = coordText(to[0], to[1]); at = to; return; }
      var from = at, t0 = now();
      at = to;
      (function step() {
        if (run !== coordRun) return;
        var p = clamp((now() - t0) / 700, 0, 1), e = ease(p);
        coordEl.textContent = coordText(from[0] + (to[0] - from[0]) * e, from[1] + (to[1] - from[1]) * e);
        if (p < 1) raf(step);
      })();
    }
    function setTag(row, i) {
      if (!tagEl) return;
      var k = one('.index__k', row), p = one('.index__p', row);
      tagEl.textContent = 'Plate ' + pad(i + 1) + (k && k.textContent ? ' · ' + k.textContent : '');
      if (p && p.textContent) { var extra = doc.createElement('i'); extra.textContent = '· ' + p.textContent; tagEl.appendChild(extra); }
    }
    at = rows[0].dataset.lat ? [+rows[0].dataset.lat, +rows[0].dataset.lon] : null;
    setTag(rows[0], 0);

    function show(i, via) {
      if (i === current || !rows[i] || !imgs[i]) return;
      var row = rows[i], img = imgs[i];
      load(img);
      rows[current].classList.remove('is-active', 'is-timing');
      row.classList.add('is-active');
      current = i;
      img.style.zIndex = ++z;
      img.classList.add('is-on');
      if (cv) go(i, originFor(row, via));
      setN(pad(i + 1)); setBig(pad(i + 1));
      if (textEl) { textEl.setAttribute('aria-live', via === 'auto' ? 'off' : 'polite'); textEl.textContent = row.dataset.cap || ''; }
      setTag(row, i); setCoord(row);
      if (countsEl) countsEl.textContent = row.dataset.counts || '';
      links.forEach(function (a) { a.href = row.href; });
    }

    /* -- turning its own pages: on until someone takes over, and it can be paused -- */
    var AUTO = 3600, timer = 0, resume = 0, userPaused = false, hold = false, seen = true;
    function arm() {
      clearTimeout(timer);
      rows.forEach(function (r) { r.classList.remove('is-timing'); });
      if (calm || userPaused || hold || !seen || doc.hidden || total < 2) return;
      hero.style.setProperty('--auto', AUTO + 'ms');
      void rows[current].offsetWidth;
      rows[current].classList.add('is-timing');
      timer = setTimeout(function () { show((current + 1) % total, 'auto'); arm(); }, AUTO);
    }
    function take(ms) {                     /* someone is using the index: stop, and start again later */
      hold = true; arm(); clearTimeout(resume);
      if (ms) resume = setTimeout(function () { hold = false; arm(); }, ms);
    }
    if (!calm && total > 1) {
      if (pauseBtn) {
        pauseBtn.hidden = false;
        pauseBtn.addEventListener('click', function () {
          userPaused = !userPaused;
          pauseBtn.setAttribute('aria-pressed', userPaused ? 'true' : 'false');
          one('.vh', pauseBtn).textContent = userPaused ? 'Play the slideshow' : 'Pause the slideshow';
          arm();
        });
      }
      hero.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') take(0); });
      hero.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') take(2200); });
      hero.addEventListener('focusin', function (e) { if (e.target !== pauseBtn) take(0); });
      hero.addEventListener('focusout', function () { take(2600); });
      if ('IntersectionObserver' in win) {
        new IntersectionObserver(function (es) { seen = es[es.length - 1].isIntersecting; arm(); }, { threshold: 0.25 }).observe(hero);
      }
      doc.addEventListener('visibilitychange', arm);
      setTimeout(arm, 1900);
    }

    /* Mouse: hover shows it, click opens it. Keyboard: focus shows it, Enter opens it.
       Touch: the first tap shows the project, a second tap on the same row opens it;
       a sideways swipe on the picture goes to the next or the one before. */
    var down = null;
    rows.forEach(function (row, i) {
      row.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') show(i); });
      row.addEventListener('pointerdown', function (e) { down = { type: e.pointerType, wasCurrent: i === current }; });
      row.addEventListener('focus', function () { if (row.matches(':focus-visible')) show(i); });
      row.addEventListener('click', function (e) {
        var d = down; down = null;
        if (d && d.type !== 'mouse') {
          take(9000);
          if (!d.wasCurrent) { e.preventDefault(); show(i); }
        }
      });
    });
    if (plateLink) {
      var sw = null;
      plateLink.addEventListener('pointerdown', function (e) { sw = e.pointerType === 'mouse' ? null : { x: e.clientX, y: e.clientY, done: false }; });
      plateLink.addEventListener('pointerup', function (e) {
        if (!sw) return;
        var dx = e.clientX - sw.x, dy = e.clientY - sw.y;
        if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy) * 1.3) {
          sw.done = true;
          show((current + (dx < 0 ? 1 : -1) + total) % total, dx < 0 ? 'right' : 'left');
          take(9000);
        }
      });
      plateLink.addEventListener('pointercancel', function () { sw = null; });
      plateLink.addEventListener('click', function (e) { if (sw && sw.done) e.preventDefault(); sw = null; });
    }

    /* Fetch the other pictures once the page has settled, so changes are instant */
    function warm() { imgs.forEach(load); }
    if (doc.readyState === 'complete') { setTimeout(warm, 200); }
    else { win.addEventListener('load', function () { setTimeout(warm, 200); }); }
  })();

  /* ---- 5. Project page --------------------------------------------------- */

  /* Lead picture: a sheet over a soft copy of itself. --in runs 1 to 0 as it reaches the top. */
  var lead = one('[data-lead]');
  if (lead && !calm) (function () {
    var img = one('img', lead);
    if (!img) return;
    var bg = doc.createElement('div'); bg.className = 'lead__bg'; bg.setAttribute('aria-hidden', 'true');
    var setBg = function () { var src = img.currentSrc || img.src; if (src) bg.style.backgroundImage = 'url("' + src + '")'; };
    if (img.complete) setBg();
    img.addEventListener('load', setBg);
    lead.insertBefore(bg, img);
    lead.classList.add('lead--depth');
    function place() {
      var r = lead.getBoundingClientRect(), vh = win.innerHeight, home = r.top + win.pageYOffset;
      var bar = parseFloat(getComputedStyle(root).scrollPaddingTop) || 64;
      var start = Math.min(home, vh * 0.85), p = start > bar ? clamp((start - r.top) / (start - bar), 0, 1) : 1;
      lead.style.setProperty('--in', (1 - ease(p)).toFixed(3));
    }
    place();
    onFrame.push(place);
    if (fine) {
      lead.addEventListener('pointermove', function (e) {
        if (e.pointerType !== 'mouse') return;
        var b = lead.getBoundingClientRect();
        lead.style.setProperty('--mx', ((e.clientX - b.left) / b.width * 2 - 1).toFixed(3));
        lead.style.setProperty('--my', ((e.clientY - b.top) / b.height * 2 - 1).toFixed(3));
      });
      lead.addEventListener('pointerleave', function () { lead.style.setProperty('--mx', 0); lead.style.setProperty('--my', 0); });
    }
  })();

  /* A glass over photographs that have more detail than the page is showing (mouse only) */
  if (fine) (function () {
    var glass = null, cur = null, zoom = 2;
    function place(e) {
      if (!cur || !glass) return;
      var b = cur.getBoundingClientRect(), nw = cur.naturalWidth, nh = cur.naturalHeight;
      var s = Math.max(b.width / nw, b.height / nh), dw = nw * s, dh = nh * s;
      var x = e.clientX - b.left - (b.width - dw) / 2, y = e.clientY - b.top - (b.height - dh) / 2, half = glass.offsetWidth / 2;
      glass.style.transform = 'translate3d(' + e.clientX + 'px,' + e.clientY + 'px,0)';
      glass.style.backgroundSize = (dw * zoom) + 'px ' + (dh * zoom) + 'px';
      glass.style.backgroundPosition = (half - x * zoom) + 'px ' + (half - y * zoom) + 'px';
    }
    function off() { cur = null; if (glass) glass.classList.remove('is-on'); }
    all('.shot img, .pair__fig--room img').forEach(function (img) {
      img.addEventListener('pointerenter', function (e) {
        if (e.pointerType !== 'mouse' || !img.naturalWidth) return;
        var b = img.getBoundingClientRect(), spare = 1 / Math.max(b.width / img.naturalWidth, b.height / img.naturalHeight);
        if (spare < 1.5) return;                       /* nothing more to see: leave the picture alone */
        zoom = Math.min(2.2, spare);
        if (!glass) { glass = doc.createElement('div'); glass.className = 'loupe'; glass.setAttribute('aria-hidden', 'true'); doc.body.appendChild(glass); }
        cur = img;
        img.style.cursor = 'zoom-in';
        glass.style.backgroundImage = 'url("' + (img.currentSrc || img.src) + '")';
        place(e);
        glass.classList.add('is-on');
      });
      img.addEventListener('pointermove', place);
      img.addEventListener('pointerleave', off);
    });
    win.addEventListener('scroll', off, { passive: true });
  })();

  /* The drawing set. Every sheet is an A3 sheet in four quarters, folded twice down to A5: the left half over the
     right (rotateY on the left quarters), then the top over the bottom (rotateX on the top half). They lie in a pile;
     as the section scrolls past, each one in turn comes off the pile, opens its top, then its left, and lies open
     on the sheets before it. Backs and shading are set here from the fold angles; nothing runs off screen.
     With reduced motion (or no script) the sheets lie open in a grid, and the plan is already drawn. */
  var set = one('[data-set]');
  if (set) (function () {
    var plates = all('[data-pl]', set), lis = all('[data-set-li]', set), nEl = one('[data-set-n]', set);
    var track = one('.set__track', set), pin = one('.set__pin', set), box = one('.set__box', set), pile = one('.set__pile', set);
    var N = plates.length;
    if (!N || !track || !box) return;
    var live = !calm && getComputedStyle(pin).position === 'sticky';
    if (!live) return;                                   /* the grid: nothing to do */
    set.classList.add('set--live');
    var JIT = [-0.5, 0.35, -0.2, 0.45, -0.35, 0.25, -0.3, 0.4];
    var P = plates.map(function (el, k) {
      function q(n) { var e = one('.pl__q--' + n, el); return { el: e, f: one('.pl__f', e), b: one('.pl__b', e) }; }
      return { el: el, t: one('.pl__h--t', el), tl: q('tl'), tr: q('tr'), bl: q('bl'), br: q('br'), art: one('[data-plan]', el), s: -1, z: -1, k: k };
    });
    /* each sheet takes one step of the scroll to open; the plan plate stays open longer, so it can draw itself */
    var HOLD = 1.2, starts = [], total = 0;
    P.forEach(function (o) { starts.push(total); total += 1 + (o.art ? HOLD : 0); });
    total += 0.3;
    var G = { w: 0, h: 0, px: 0, py: 0, pk: 0.5, pp: 2000 }, near = false, cur = -1;

    function measure() {
      var b = box.getBoundingClientRect(), p = pile && pile.getBoundingClientRect();
      G.w = b.width; G.h = b.height; G.pp = Math.round(b.width * 2.2);
      if (p && p.width) { G.px = p.left - b.left; G.py = p.top - b.top; G.pk = p.width / (b.width / 2); }
      else { G.px = b.width / 2; G.py = b.height / 2; G.pk = 1; }
      P.forEach(function (o) { o.s = -1; });
    }
    function face(q, back, hide) {
      q.f.style.visibility = hide || back ? 'hidden' : 'visible';
      q.b.style.visibility = hide || !back ? 'hidden' : 'visible';
    }
    function seg(s, a, b) { return ease(clamp((s - a) / (b - a), 0, 1)); }
    function draw(o, s, depth) {
      var m = seg(s, 0, 0.3), t1 = seg(s, 0.22, 0.56), t2 = seg(s, 0.52, 0.9);
      var aT = 180 * (1 - t1), aL = 180 * (1 - t2), rad = Math.PI / 180;
      var off = (1 - m) * depth, k = G.pk + (1 - G.pk) * m;
      var rot = (JIT[o.k % JIT.length] * 1.6 * (1 - m)).toFixed(3);   /* askew on the pile, square once on the desk */
      var tx = (G.px - G.w / 2) * (1 - m) + off * 1.5, ty = (G.py - G.h / 2) * (1 - m) + off * 2.5;
      o.el.style.transform = 'translate3d(' + tx.toFixed(1) + 'px,' + ty.toFixed(1) + 'px,0) scale(' + k.toFixed(4) + ') rotate(' + rot + 'deg)';
      o.t.style.transform = 'perspective(' + G.pp + 'px) rotateX(' + (-aT).toFixed(2) + 'deg)';
      o.tl.el.style.transform = o.bl.el.style.transform = 'perspective(' + G.pp + 'px) rotateY(' + aL.toFixed(2) + 'deg)';
      face(o.tr, aT > 90, false);
      face(o.tl, aL > 90, aT > 90);
      face(o.bl, aL > 90, false);
      var sT = Math.sin(aT * rad) * 0.42, sL = Math.sin(aL * rad) * 0.42;
      o.tr.el.style.setProperty('--sT', sT.toFixed(3)); o.tl.el.style.setProperty('--sT', sT.toFixed(3));
      o.tl.el.style.setProperty('--sL', sL.toFixed(3)); o.bl.el.style.setProperty('--sL', sL.toFixed(3));
      o.br.el.style.setProperty('--sT', (aT < 178 ? Math.sin(aT * rad) * 0.3 : 0).toFixed(3));
      o.el.style.setProperty('--cr', t2.toFixed(3));
      var open = t2 >= 1;
      o.el.classList.toggle('is-open', open);
      if (open && o.art && !o.art.classList.contains('is-drawn')) o.art.classList.add('is-drawn');
    }
    function place() {
      if (!near || !G.w) return;
      var r = track.getBoundingClientRect(), D = r.height - pin.offsetHeight;
      var bar = parseFloat(getComputedStyle(root).scrollPaddingTop) || 64;
      var p = D > 0 ? clamp((bar - r.top) / D, 0, 1) * total : total, c = 0, top = N;
      for (var i = 0; i < N; i++) { if (p >= starts[i]) c = i; if (top === N && p <= starts[i]) top = i; }
      P.forEach(function (o, k) {
        var s = clamp(p - starts[k], 0, 1), depth = Math.max(0, k - top);
        var z = s > 0 ? 200 + k : 100 - k;
        if (z !== o.z) { o.z = z; o.el.style.zIndex = z; }
        if (s === o.s && s > 0) return;
        o.s = s;
        draw(o, s, depth);
      });
      if (c !== cur) {
        cur = c;
        lis.forEach(function (li, i) { li.classList.toggle('is-on', i === c); });
        if (nEl) nEl.textContent = pad(c + 1);
      }
    }
    measure(); place();
    onFrame.push(function () {
      var b = box.getBoundingClientRect();
      if (Math.abs(b.width - G.w) > 1 || Math.abs(b.height - G.h) > 1) measure();
      place();
    });
    if ('IntersectionObserver' in win) {
      new IntersectionObserver(function (es) {
        near = es[es.length - 1].isIntersecting;
        if (near) { measure(); place(); }
      }, { rootMargin: '200px 0px' }).observe(set);
    } else { near = true; }
  })();

  /* ---- 6. Arriving on scroll, reading line, rail, leaning cards ---------- */
  if (!calm && 'IntersectionObserver' in win) (function () {
    var kinds = [
      ['up', '.sec .label, .svc__intro, .d2:not([data-read]), .trio__item, .svc__item, .space, .studio__more, .studio__portrait, .studio__mobile-portrait, .spaces__head .link, .contact__h, .contact__p, .contact__row, .stage__text > *, .stage__ctl, .ptext__small, .pair__text, .shot figcaption, .next__label, .next__body, .next__meta'],
      ['clip', '.shot img, .next__img, .stage__view'],
      ['scan', '.pair__fig']
    ];
    var seenParents = [], counts = [], watched = [], lists = [];
    function arrive(el) {
      el.classList.add('is-in');
      var wait = parseFloat(el.style.getPropertyValue('--d')) * 1000 || 0;
      all('.svc__n, .trio__k, .space__c, b.num', el).forEach(function (d) { setTimeout(function () { spin(d); }, wait); });
      setTimeout(function () { el.removeAttribute('data-rv'); el.style.removeProperty('--d'); }, 2400);
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        io.unobserve(en.target);
        var at = watched.indexOf(en.target);
        if (at >= 0) lists[at].forEach(arrive);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    kinds.forEach(function (kind) {
      all(kind[1]).forEach(function (el) {
        if (el.hasAttribute('data-rv')) return;
        var par = el.parentNode, idx = seenParents.indexOf(par);
        if (idx < 0) { idx = seenParents.push(par) - 1; counts[idx] = 0; }
        el.setAttribute('data-rv', kind[0]);
        el.style.setProperty('--d', (Math.min(counts[idx]++, 6) * 0.07).toFixed(2) + 's');
        /* A block that is wiped in is fully clipped until it arrives, so it cannot be watched itself: watch its parent */
        var watch = kind[0] === 'up' ? el : par, at = watched.indexOf(watch);
        if (at < 0) { at = watched.push(watch) - 1; lists[at] = []; io.observe(watch); }
        lists[at].push(el);
      });
    });
  })();

  /* Reading line: words darken as the statement moves up the screen */
  if (!calm) all('[data-read]').forEach(function (el) {
    var words = [], parts = el.textContent.split(/(\s+)/);
    el.textContent = '';
    parts.forEach(function (part) {
      if (!part) return;
      if (/^\s+$/.test(part)) { el.appendChild(doc.createTextNode(' ')); return; }
      var i = doc.createElement('i'); i.textContent = part; el.appendChild(i); words.push(i);
    });
    el.classList.add('read');
    var lit = -1;
    function place() {
      var r = el.getBoundingClientRect(), vh = win.innerHeight, p = 1;
      if (canScroll()) p = clamp((vh * 0.9 - r.top) / (vh * 0.5 + r.height * 0.5), 0, 1);
      var n = Math.round(p * words.length);
      if (n === lit) return;
      lit = n;
      for (var i = 0; i < words.length; i++) words[i].classList.toggle('on', i < n);
    }
    place();
    onFrame.push(place);
  });

  /* Scroll rail (wide screens): a marker, a tick per section and a count from 000 to 100 */
  if (!calm) (function () {
    var marks = all('main section, main article > header, main article > figure, main .next');
    if (marks.length < 3) return;
    var rail = doc.createElement('div'); rail.className = 'rail'; rail.setAttribute('aria-hidden', 'true');
    var bar = doc.createElement('span'); bar.className = 'rail__bar';
    var dot = doc.createElement('b'); bar.appendChild(dot);
    var pct = doc.createElement('span'); pct.className = 'rail__pct mono'; pct.textContent = '000';
    var ticks = marks.map(function () { var t = doc.createElement('i'); bar.appendChild(t); return t; });
    rail.appendChild(bar); rail.appendChild(pct); doc.body.appendChild(rail);
    var lastH = 0, lastP = -1;
    function place() {
      var max = root.scrollHeight - win.innerHeight;
      rail.classList.toggle('is-on', max > 200);
      if (max <= 200) return;
      if (root.scrollHeight !== lastH) {
        lastH = root.scrollHeight;
        marks.forEach(function (m, i) { ticks[i].style.top = (clamp((m.getBoundingClientRect().top + win.pageYOffset) / max, 0, 1) * 100).toFixed(2) + '%'; });
      }
      var p = clamp(win.pageYOffset / max, 0, 1), n = Math.round(p * 100);
      bar.style.setProperty('--p', p.toFixed(4));
      if (n !== lastP) { lastP = n; pct.textContent = ('00' + n).slice(-3); }
    }
    place();
    onFrame.push(place);
  })();

  /* Cards and the room still lean toward the cursor; service cells get a light that follows it */
  if (fine && !calm) {
    all('.space, .stage__view').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        if (e.pointerType !== 'mouse' || el.classList.contains('is-open')) return;
        var b = el.getBoundingClientRect();
        el.style.setProperty('--rx', ((e.clientX - b.left) / b.width * 2 - 1).toFixed(3));
        el.style.setProperty('--ry', ((e.clientY - b.top) / b.height * 2 - 1).toFixed(3));
        el.style.setProperty('--on', 1);
      });
      el.addEventListener('pointerleave', function () { el.style.setProperty('--rx', 0); el.style.setProperty('--ry', 0); el.style.setProperty('--on', 0); });
    });
    all('.svc__item').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        var b = el.getBoundingClientRect();
        el.style.setProperty('--sx', (e.clientX - b.left).toFixed(0) + 'px');
        el.style.setProperty('--sy', (e.clientY - b.top).toFixed(0) + 'px');
      });
    });
  }

  /* ---- 7. The 3D room ---------------------------------------------------- */
  /* The still stays until the button is pressed. Then ONE frame is made, pointing at the
     room library; pressing again (or Escape) takes it away and puts the still back.
       data-room   which room            (living, bedroom, kitchen ...)
       data-look   which look it opens in (see the library's list of looks)
       data-looks  "1" to show the room's look switcher over the view */
  all('[data-room]').forEach(function (view) {
    var sec = view.closest('section') || doc, start = one('[data-room-start]', sec);
    if (!start) return;
    var labelEl = one('[data-room-label]', start) || start, hint = one('[data-room-hint]', sec);
    var openLabel = labelEl.textContent, hintIdle = hint ? hint.textContent : '';
    var frame = null;
    var state = doc.createElement('span'); state.className = 'stage__state mono'; state.setAttribute('aria-hidden', 'true'); state.textContent = 'Still';
    view.appendChild(state);
    function clean(v) { return String(v || '').replace(/[^a-z0-9,_-]/gi, ''); }
    function address() {
      var room = clean(view.getAttribute('data-room')) || 'living', look = clean(view.getAttribute('data-look')), looks = clean(view.getAttribute('data-looks'));
      return LIBRARY_BASE + 'room-configurator/#room=' + room + (look ? '&look=' + look : '') + '&embed=1' + (looks ? '&looks=' + looks : '');
    }
    function open() {
      if (frame) return;
      frame = doc.createElement('iframe');
      frame.className = 'stage__frame';
      frame.title = 'Live 3D room';
      frame.setAttribute('allow', 'fullscreen');
      frame.setAttribute('allowfullscreen', '');
      frame.addEventListener('load', function () {
        if (!frame) return;
        view.classList.remove('is-loading'); view.classList.add('is-live');
        if (hint) hint.textContent = 'Drag to turn, pinch or scroll to zoom';
      });
      view.style.removeProperty('--rx'); view.style.removeProperty('--ry'); view.style.removeProperty('--on');
      view.classList.add('is-open', 'is-loading');
      state.textContent = 'Loading the room';
      frame.src = address();
      view.appendChild(frame);
      start.setAttribute('aria-expanded', 'true');
      labelEl.textContent = 'Close the 3D room';
      if (hint) hint.textContent = 'Loading the room…';
    }
    function close() {
      if (!frame) return;
      frame.remove(); frame = null;
      view.classList.remove('is-open', 'is-loading', 'is-live');
      state.textContent = 'Still';
      start.setAttribute('aria-expanded', 'false');
      labelEl.textContent = openLabel;
      if (hint) hint.textContent = hintIdle;
    }
    start.addEventListener('click', function () { if (frame) close(); else open(); });
    sec.addEventListener('keydown', function (e) { if (e.key === 'Escape' && frame) { close(); start.focus(); } });
  });
})();
