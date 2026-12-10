/* The walk: one stage, one route. Each stop is a photograph with a "portal" rectangle in it; the photograph grows
   about that rectangle while the next one grows out of it. Two pictures on screen at a time, moved by transforms.
   Desktop: scroll drives it. Phones: the same route as stories. Reduced motion or no script: the stills in the page.

   Mount:  <section class="walk" data-walk="walk-route.json" data-base=""> ...stills... </section>  (class and attribute both)
   data-base is put in front of every path in the route (use "../" from a page one folder down).
   Link to a stop with #at-<stop id> or #at-<slide key>.                                                                        */
(function () {
  'use strict';
  if (!window.fetch || !window.matchMedia) return;

  var STORIES = window.matchMedia('(max-width: 700px), (pointer: coarse) and (max-height: 520px)');
  var STILL = window.matchMedia('(prefers-reduced-motion: reduce)');

  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  var smooth = function (a, b, v) { var t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  var el = function (tag, cls, parent) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (parent) parent.appendChild(n);
    return n;
  };
  var listen = function (query, fn) {
    if (query.addEventListener) query.addEventListener('change', fn); else query.addListener(fn);
  };
  var move = function (node, x, y, extra) {
    node.style.transform = 'translate(' + x + 'px,' + y + 'px)' + (extra || '');
  };

  /* Loaded in the head, without defer: the stills are hidden before they are laid out, so none of them downloads. */
  var page = document.documentElement;
  var settled = function () { page.classList.remove('walk-pending'); };
  if (!STILL.matches) page.classList.add('walk-pending');
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountAll); else mountAll();

  function mountAll() {
    Array.prototype.forEach.call(document.querySelectorAll('.walk[data-walk]'), mount);
  }

  function mount(root) {
    var built = null;
    var start = function () {
      if (STILL.matches) {
        settled(); root.classList.remove('is-live'); if (built) built.run.hidden = true;
        return;
      }
      if (built) {
        built.run.hidden = false; root.classList.add('is-live');
        if (lights) root.querySelector('.walk-head').appendChild(lights);
        built.layout(); return;
      }
      fetch(root.getAttribute('data-walk')).then(function (r) {
        if (!r.ok) throw new Error('route ' + r.status);
        return r.json();
      }).then(function (route) {
        if (!built && !STILL.matches) built = walk(root, route);
        settled();
      }).catch(function (err) {
        settled();
        root.classList.remove('is-live');
        if (root.querySelector('.walk-run')) root.querySelector('.walk-run').hidden = true;
        if (window.console) console.warn('The walk stays as stills:', err);
      });
    };
    listen(STILL, start);
    start();
  }

  function walk(root, route) {
    var base = root.getAttribute('data-base') || '';
    var stops = route.stops, N = stops.length;
    var W = 0, H = 0, stories = STORIES.matches;
    var cur = 0, shown = -1, layers = [], marks = [];

    /* ---------- furniture ---------- */
    var run = el('div', 'walk-run', root);
    var pin = el('div', 'walk-pin', run);
    var field = el('div', 'walk-field', pin);
    el('div', 'walk-shade', pin);
    var noteBox = el('div', 'walk-notes', pin);
    noteBox.setAttribute('aria-hidden', 'true');

    var ticks = el('ol', 'walk-ticks', pin);
    ticks.setAttribute('aria-hidden', 'true');
    var fills = stops.map(function (s, i) {
      var li = el('li', i && s.level !== stops[i - 1].level ? 'is-gap' : '', ticks);
      return el('i', '', li);
    });

    var head = el('div', 'walk-head', pin);
    var back = el('a', '', head);
    back.href = base + route.back;
    back.textContent = '← ' + route.title;
    var skip = el('a', 'walk-skip', head);
    skip.href = '#walk-end';
    skip.textContent = 'Skip the walk';
    skip.addEventListener('click', function (ev) {
      ev.preventDefault();
      window.scrollTo({ top: window.scrollY + run.getBoundingClientRect().bottom, behavior: 'auto' });
    });

    var place = el('div', 'walk-place', pin);
    var placeName = el('b', '', place), placeSub = el('span', '', place);

    var intro = el('div', 'walk-intro', pin);
    el('h2', '', intro).textContent = route.intro.heading;
    var cue = el('p', '', intro);

    var map = el('button', 'walk-map', pin);
    map.type = 'button';
    var sheetBox = el('span', 'walk-map-sheet', map);
    var arts = {};
    var maps = route.maps || {};
    Object.keys(maps).forEach(function (key) {
      var art = el('span', 'walk-map-art', sheetBox);
      var img = el('img', '', art);
      img.alt = '';
      img.setAttribute('data-src', base + maps[key].src);
      arts[key] = art;
    });
    var here = el('span', 'walk-map-here', sheetBox);
    var mapLabel = el('span', 'walk-map-label', map);
    var mapName = el('b', '', mapLabel), mapSub = el('span', '', mapLabel);

    var again = el('button', 'walk-again', pin);
    again.type = 'button';
    again.textContent = 'Walk it again';
    again.hidden = true;

    var live = el('p', 'walk-sr', pin);
    live.setAttribute('aria-live', 'polite');
    var prevBtn = el('button', 'walk-sr', pin), nextBtn = el('button', 'walk-sr', pin);
    prevBtn.type = nextBtn.type = 'button';
    prevBtn.textContent = 'Previous picture';
    nextBtn.textContent = 'Next picture';

    root.classList.add('is-live');

    /* ---------- pictures ---------- */
    function layer(i) {
      if (layers[i]) return layers[i];
      var s = stops[i], L = { i: i };
      L.root = el('div', 'walk-layer', field);
      L.clip = el('div', 'walk-clip', L.root);
      L.inner = el('div', 'walk-inner', L.clip);
      L.scene = el('div', 'walk-scene', L.inner);
      L.back = el('canvas', 'walk-back', L.scene);
      L.back.width = 24;
      L.back.height = Math.max(8, Math.round(24 * s.img.size[1] / s.img.size[0]));
      L.back.setAttribute('aria-hidden', 'true');
      L.photo = el('img', 'walk-photo', L.scene);
      L.photo.alt = s.alt;
      L.photo.draggable = false;
      L.photo.addEventListener('load', function () {
        if (L.photo.decode) L.photo.decode().catch(function () {});   /* ready before it is needed */
        /* a few pixels of the same picture, stretched, make the soft colour behind it without a filter */
        var mid = document.createElement('canvas');
        mid.width = L.back.width * 4; mid.height = L.back.height * 4;
        mid.getContext('2d').drawImage(L.photo, 0, 0, mid.width, mid.height);
        L.back.getContext('2d').drawImage(mid, 0, 0, L.back.width, L.back.height);
      });
      layers[i] = L;
      size(L);
      return L;
    }

    /* where a photograph rests on the stage */
    function rest(i) {
      var s = stops[i], iw = s.img.size[0], ih = s.img.size[1];
      var cover = Math.max(W / iw, H / ih), contain = Math.min(W / iw, H / ih), seen = contain / cover, k;
      var focus = s.focus || [0.5, 0.5], fx = focus[0], fy = focus[1];
      if (stories) {
        k = seen >= 0.6 ? cover : Math.min(cover, contain * 1.32);
        if (s.notes) {   /* never crop away the thing a note points at */
          var xs = s.notes.map(function (n) { return n.x; });
          var lo = Math.min.apply(null, xs), hi = Math.max.apply(null, xs);
          if (hi > lo) k = Math.max(contain, Math.min(k, (W - 40) / ((hi - lo) * iw)));
          fx = (lo + hi) / 2;
        }
      } else {
        k = s.fill || seen >= 0.68 ? cover : contain;   /* "fill": this one may be cropped to the screen */
      }
      var w = iw * k, h = ih * k;
      var x = w > W ? clamp(W / 2 - fx * w, W - w, 0) : (W - w) / 2;
      var y = h > H ? clamp(H / 2 - fy * h, H - h, 0) : (H - h) * (stories ? 0.44 : 0.5);
      return { x: x, y: y, w: w, h: h };
    }

    function size(L) {
      var s = stops[L.i], r = rest(L.i);
      L.r = r;
      L.photo.style.width = r.w + 'px';
      L.photo.style.height = r.h + 'px';
      var dense = stories ? Math.min(1, 2 / (window.devicePixelRatio || 1)) : 1;   /* 2x is enough on a phone */
      L.photo.sizes = Math.round(r.w * dense) + 'px';
      L.photo.srcset = s.img.widths.map(function (w) { return base + s.img.base + '-' + w + '.webp ' + w + 'w'; }).join(', ');
      if (!L.photo.getAttribute('src')) L.photo.src = base + s.img.base + '-' + s.img.widths[0] + '.webp';
      place_(L);
    }

    function place_(L) {
      L.clip.style.transform = L.inner.style.transform = L.scene.style.transform = 'none';
      move(L.photo, L.r.x, L.r.y);
      L.clip.classList.remove('is-arch');
      L.root.style.opacity = 1;
    }

    /* the portal of stop i, in stage pixels */
    function portal(i) {
      var r = layer(i).r, p = stops[i].portal || [0.35, 0.35, 0.3, 0.3];
      var x0 = clamp(r.x + p[0] * r.w, 0, W - 24), y0 = clamp(r.y + p[1] * r.h, 0, H - 24);
      var x1 = clamp(r.x + (p[0] + p[2]) * r.w, x0 + 24, W), y1 = clamp(r.y + (p[1] + p[3]) * r.h, y0 + 24, H);
      return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
    }

    function pass(i, p) {
      var A = layer(i), B = layer(i + 1), P = portal(i);
      var cx = P.x + P.w / 2, cy = P.y + P.h / 2;

      /* the picture you are in: a straight zoom that carries the portal towards the middle */
      var k = clamp(Math.max(W / P.w, H / P.h), 1.8, 5);
      var fx = clamp((k * cx - W / 2) / (k - 1), 0, W), fy = clamp((k * cy - H / 2) / (k - 1), 0, H);
      var z = Math.pow(k, p);
      A.clip.style.transform = A.inner.style.transform = 'none';
      A.clip.classList.remove('is-arch');
      move(A.photo, A.r.x, A.r.y);
      move(A.scene, fx * (1 - z), fy * (1 - z), ' scale(' + z + ')');
      A.root.style.opacity = 1;

      /* the window the next picture is seen through: it starts on the portal and ends as the whole stage */
      var arch = stops[i].shape === 'arch';
      B.clip.classList.toggle('is-arch', arch);
      var end = arch ? { x: -0.24 * W, y: -0.5 * H, w: 1.48 * W, h: 1.6 * H } : { x: -0.06 * W, y: -0.06 * H, w: 1.12 * W, h: 1.12 * H };
      var e = smooth(0.25, 1, p);
      var qx = lerp(fx + z * (P.x - fx), end.x, e), qy = lerp(fy + z * (P.y - fy), end.y, e);
      var qw = lerp(P.w * z, end.w, e), qh = lerp(P.h * z, end.h, e);
      move(B.clip, qx, qy, ' scale(' + qw / W + ',' + qh / H + ')');
      B.inner.style.transform = 'scale(' + W / qw + ',' + H / qh + ') translate(' + -qx + 'px,' + -qy + 'px)';
      B.scene.style.transform = 'none';

      /* and the next picture itself: small enough to sit in the portal, growing to its resting place */
      var R = B.r;
      var vx = Math.max(qx, 0), vy = Math.max(qy, 0);
      var vw = Math.min(qx + qw, W) - vx, vh = Math.min(qy + qh, H) - vy;
      var t0 = Math.max(P.w / R.w, P.h / R.h);
      var t = Math.max(Math.pow(t0, 1 - p), Math.min(1, Math.max(vw / R.w, vh / R.h)));
      var w = R.w * t, h = R.h * t;
      var x = lerp(qx + qw / 2, R.x + R.w / 2, p) - w / 2, y = lerp(qy + qh / 2, R.y + R.h / 2, p) - h / 2;
      x = w >= vw ? clamp(x, vx + vw - w, vx) : vx + (vw - w) / 2;
      y = h >= vh ? clamp(y, vy + vh - h, vy) : vy + (vh - h) / 2;
      if (p > 0.999) { x = R.x; y = R.y; t = 1; }
      move(B.photo, x, y, ' scale(' + t + ')');
      B.root.style.opacity = smooth(0, 0.2, p);
    }

    /* ---------- notes: a leader draws on, then the sheet's own words type in ---------- */
    var noteStop = -1, noteStart = 0, noteTimer = 0;

    function buildNotes(i) {
      noteBox.textContent = '';
      marks = [];
      noteStop = i;
      noteStart = 0;
      var list = stops[i].notes;
      if (!list) return;
      var r = layer(i).r;
      var stack = stories && r.h < H * 0.8;   /* picture leaves room below: put the words there */
      var order = list.map(function (n) { return n; });
      if (stack) order.sort(function (a, b) { return b.y - a.y; });
      var below = r.y + r.h + 8;

      order.forEach(function (n, k) {
        var m = { text: n.text };
        m.dot = el('span', 'walk-dot', noteBox);
        m.l1 = el('span', 'walk-line', noteBox);
        m.l2 = el('span', 'walk-line', noteBox);
        m.box = el('span', 'walk-text', noteBox);
        m.on = el('b', '', m.box);
        m.off = el('i', '', m.box);
        m.on.style.fontWeight = 'inherit';
        m.off.textContent = n.text;
        var bw = m.box.offsetWidth, bh = m.box.offsetHeight;
        var ax = r.x + n.x * r.w, ay = r.y + n.y * r.h, bx, by;
        if (stack) {
          bx = clamp(ax - bw / 2, 12, W - 12 - bw);
          var next = order[k + 1];
          if (next) {   /* keep this box clear of the leader that has to pass it on the way down */
            var nx = r.x + next.x * r.w, rightOf = nx < ax;
            var room = rightOf ? W - 12 - (nx + 16) : nx - 16 - 12;
            if (room >= 110) {
              m.box.style.maxWidth = room + 'px';
              bw = m.box.offsetWidth; bh = m.box.offsetHeight;
              bx = rightOf ? clamp(ax - 24, nx + 16, W - 12 - bw) : clamp(ax + 24 - bw, 12, nx - 16 - bw);
            }
          }
          by = below;
          below += bh + 12;
        } else if (stories) {
          bx = clamp(ax - bw * 0.25, 12, W - 12 - bw);
          by = clamp(ay + 58, 172, H - bh - 70);
        } else {
          var lx = r.x + n.tx * r.w, ly = r.y + n.ty * r.h;
          bx = clamp(lx < ax ? lx - bw : lx, 16, W - 16 - bw);
          by = clamp(ly - bh / 2, 78, H - bh - 20);
          marks.forEach(function (o) {   /* a narrow screen can bring two together: the later one steps down */
            if (bx < o.bx + o.bw + 8 && bx + bw + 8 > o.bx && by < o.by + o.bh + 8 && by + bh + 8 > o.by) by = o.by + o.bh + 12;
          });
        }
        move(m.box, bx, by);
        m.bx = bx; m.by = by; m.bw = bw; m.bh = bh;

        /* leader: from the thing to an elbow, then straight into the words */
        var ex, ey, tx, ty;
        if (ax > bx + bw + 26) { tx = bx + bw; ty = by + bh / 2; ex = tx + 22; ey = ty; }
        else if (ax < bx - 26) { tx = bx; ty = by + bh / 2; ex = tx - 22; ey = ty; }
        else { tx = clamp(ax, bx + 14, bx + bw - 14); ty = ay < by ? by : by + bh; ex = tx; ey = ay < by ? ty - 14 : ty + 14; }
        m.ax = ax; m.ay = ay;
        m.seg1 = seg(ax, ay, ex, ey);
        m.seg2 = seg(ex, ey, tx, ty);
        marks.push(m);
        drawNote(m, 0);
      });
    }

    function seg(x0, y0, x1, y1) {
      return { x: x0, y: y0, len: Math.hypot(x1 - x0, y1 - y0), a: Math.atan2(y1 - y0, x1 - x0) };
    }

    function line(node, s, f) {
      move(node, s.x, s.y, ' rotate(' + s.a + 'rad) scaleX(' + s.len * f / 100 + ')');
    }

    /* ms since this note began */
    function drawNote(m, ms) {
      m.dot.style.opacity = ms > 0 ? 1 : 0;
      move(m.dot, m.ax, m.ay, ' scale(' + smooth(0, 160, ms) + ')');
      var total = m.seg1.len + m.seg2.len, d = total * smooth(60, 440, ms);
      line(m.l1, m.seg1, clamp(d / (m.seg1.len || 1), 0, 1));
      line(m.l2, m.seg2, clamp((d - m.seg1.len) / (m.seg2.len || 1), 0, 1));
      var chars = clamp(Math.floor((ms - 420) / 17), 0, m.text.length);
      m.box.style.opacity = ms > 400 ? 1 : 0;
      m.on.textContent = m.text.slice(0, chars);
      m.off.textContent = m.text.slice(chars);
      return chars >= m.text.length;
    }

    function tickNotes(now) {
      noteTimer = 0;
      if (!marks.length || !noteStart) return;
      var done = true;
      marks.forEach(function (m, k) { if (!drawNote(m, now - noteStart - k * 520)) done = false; });
      if (!done) noteTimer = requestAnimationFrame(tickNotes);
    }

    function notes(i, p, onScreen) {
      var settled = p < 0.04 ? i : (p > 0.96 ? i + 1 : -1);
      if (settled >= 0 && settled !== noteStop) buildNotes(settled);
      if (settled < 0 && noteStop !== i && noteStop !== i + 1) buildNotes(i);
      var gone = noteStop === i ? smooth(0, 0.14, p) : 1 - smooth(0.88, 1, p);
      noteBox.style.opacity = 1 - gone;
      if (gone >= 1) {
        noteStart = 0;
        marks.forEach(function (m) { drawNote(m, 0); });
      } else if (settled >= 0 && onScreen && !noteStart && marks.length) {
        noteStart = performance.now() + 150;
        if (!noteTimer) noteTimer = requestAnimationFrame(tickNotes);
      }
    }

    /* ---------- map ---------- */
    function setMap(i) {
      var s = stops[i], m = maps[s.map];
      map.hidden = !m && stories;
      sheetBox.hidden = !m;
      mapName.textContent = s.place;
      mapSub.textContent = m ? m.title + ' · ' + s.level : s.level;
      map.setAttribute('aria-label', 'Map: ' + s.place + ', ' + s.level.toLowerCase() + (m ? ', ' + m.title.toLowerCase() : '') +
        (m && s.dot ? ', spot marked' : '') + (stories ? '. Tap to enlarge' : ''));
      if (!m) return;
      var disc = stories && !map.classList.contains('is-open');
      var bw = sheetBox.clientWidth, bh = sheetBox.clientHeight;
      Object.keys(maps).forEach(function (key) {
        var img = arts[key].firstChild;
        if (key === s.map && !img.getAttribute('src')) img.src = img.getAttribute('data-src');
        arts[key].style.opacity = key === s.map ? 1 : 0;
      });
      var mw = m.size[0], mh = m.size[1];
      var k = disc ? Math.max(bw / mw, bh / mh) : Math.min(bw / mw, bh / mh);
      var w = mw * k, h = mh * k, fx = s.dot ? s.dot[0] : 0.5, fy = s.dot ? s.dot[1] : 0.5;
      var x = w > bw ? clamp(bw / 2 - fx * w, bw - w, 0) : (bw - w) / 2;
      var y = h > bh ? clamp(bh / 2 - fy * h, bh - h, 0) : (bh - h) / 2;
      var art = arts[s.map];
      art.style.width = w + 'px';
      art.style.height = h + 'px';
      move(art, x, y);
      here.hidden = !s.dot;
      if (s.dot) move(here, x + s.dot[0] * w, y + s.dot[1] * h);
    }

    function setStop(i) {
      if (i === shown) return;
      shown = i;
      var s = stops[i];
      setMap(i);
      placeName.textContent = s.place;
      placeSub.textContent = s.level + ' · ' + (i + 1) + ' of ' + N;
      live.textContent = s.place + ', ' + s.level.toLowerCase() + ', picture ' + (i + 1) + ' of ' + N;
      for (var j = i - 1; j <= i + 2; j++) if (j >= 0 && j < N) layer(j);
    }

    /* ---------- one frame: u is the position along the route, 0 to N-1 ---------- */
    function inView() {
      var b = pin.getBoundingClientRect();
      return b.top < window.innerHeight * 0.5 && b.bottom > window.innerHeight * 0.5;
    }

    function render(u) {
      cur = u;
      var i = Math.min(Math.floor(u + 1e-4), N - 1), p = clamp(u - i, 0, 1);
      if (p < 0.002 || i === N - 1) p = 0;
      setStop(p > 0.5 ? i + 1 : i);
      layer(i);
      if (p) layer(i + 1);
      layers.forEach(function (L, j) {
        if (!L) return;
        L.root.classList.toggle('is-a', j === i);
        L.root.classList.toggle('is-b', !!p && j === i + 1);
      });
      if (p) pass(i, smooth(0, 1, p) * 0.6 + p * 0.4);
      else place_(layers[i]);
      notes(i, p, inView());
      fills.forEach(function (f, j) { f.style.transform = 'scaleX(' + clamp(u - j + 1, 0, 1) + ')'; });
      var o = 1 - smooth(0.02, 0.3, u);
      intro.style.opacity = o;
      intro.style.visibility = o ? 'visible' : 'hidden';
      again.hidden = u < N - 1.02;
    }

    /* ---------- desktop: scroll ---------- */
    var unit = 1, spans = [], total = 0, target = 0, raf = 0, last = 0;

    function timeline() {
      var at = 0;
      spans = stops.map(function (s, i) {
        var hold = i === N - 1 ? 1 : s.notes ? 0.9 : i ? 0.28 : 0.35;
        var span = { start: at, rest: at + hold };
        at += hold + (i === N - 1 ? 0 : 1);
        return span;
      });
      total = at;
      unit = H * 0.78;
    }

    function fromScroll() {
      var y = clamp(-run.getBoundingClientRect().top / unit, 0, total);
      for (var i = N - 1; i >= 0; i--) {
        if (y >= spans[i].start) return i === N - 1 ? i : i + clamp(y - spans[i].rest, 0, 1);
      }
      return 0;
    }

    function scrollToStop(i) {
      var mid = (spans[i].start + spans[i].rest) / 2;
      window.scrollTo({ top: window.scrollY + run.getBoundingClientRect().top + mid * unit, behavior: 'auto' });
    }

    /* the picture follows the scroll with a little give, so a mouse wheel does not step */
    function follow(now) {
      raf = 0;
      var dt = Math.min(64, now - (last || now - 16));
      last = now;
      var gap = target - cur;
      var next = Math.abs(gap) < 0.003 || Math.abs(gap) > 2 ? target : cur + gap * (1 - Math.exp(-dt / 70));
      render(next);
      if (next !== target) raf = requestAnimationFrame(follow); else last = 0;
    }

    function onScroll() {
      if (stories || run.hidden) return;
      target = fromScroll();
      if (!raf) raf = requestAnimationFrame(follow);
    }

    /* ---------- phones: stories ---------- */
    var dest = 0, tween = 0;

    function glide(to) {
      dest = clamp(to, 0, N - 1);
      cancelAnimationFrame(tween);
      var from = cur, d = dest - from, t0 = null;
      if (!d) { render(dest); return; }
      var ms = Math.min(1500, 820 * Math.sqrt(Math.abs(d)));
      var step = function (now) {
        if (t0 === null) t0 = now;
        var t = clamp((now - t0) / ms, 0, 1);
        render(t === 1 ? dest : from + d * (t * t * (3 - 2 * t)));
        if (t < 1) tween = requestAnimationFrame(step);
      };
      tween = requestAnimationFrame(step);
    }

    var finger = null, swallow = false;
    pin.addEventListener('pointerdown', function (ev) {
      swallow = false;
      if (!stories || !ev.isPrimary || ev.button || ev.target.closest('a,button')) return;
      cancelAnimationFrame(tween);
      finger = { x: ev.clientX, y: ev.clientY, u: cur, base: dest, drag: false };
    });
    pin.addEventListener('pointermove', function (ev) {
      if (!finger) return;
      var dx = ev.clientX - finger.x, dy = ev.clientY - finger.y;
      if (!finger.drag) {
        if (Math.abs(dx) < 12 || Math.abs(dx) < Math.abs(dy)) return;
        finger.drag = true;
        if (pin.setPointerCapture) pin.setPointerCapture(ev.pointerId);
      }
      render(clamp(finger.u - dx / (W * 0.8), 0, N - 1));
    });
    pin.addEventListener('pointerup', function (ev) {
      if (!finger) return;
      var f = finger;
      finger = null;
      if (f.drag) {
        var d = cur - f.base;
        glide(Math.abs(d) < 0.15 ? f.base : d > 0 ? Math.ceil(cur - 0.02) : Math.floor(cur + 0.02));
        return;
      }
      if (Math.abs(ev.clientY - f.y) > 12) { glide(f.base); return; }
      if (map.classList.contains('is-open')) { openMap(false); glide(f.base); return; }
      var x = ev.clientX - pin.getBoundingClientRect().left;
      glide(f.base + (x < W * 0.32 ? -1 : 1));
    });
    pin.addEventListener('pointercancel', function () {
      if (!finger) return;
      var f = finger;
      finger = null;
      glide(f.base);
    });

    function openMap(open) {
      map.classList.toggle('is-open', open);
      map.setAttribute('aria-expanded', String(open));
      setMap(shown);
    }
    map.addEventListener('click', function () { if (stories) openMap(!map.classList.contains('is-open')); });
    prevBtn.addEventListener('click', function () { step(-1); });
    nextBtn.addEventListener('click', function () { step(1); });
    again.addEventListener('click', function () { if (stories) glide(0); else scrollToStop(0); });
    function step(d) {
      if (stories) glide(dest + d);
      else scrollToStop(clamp(Math.round(cur) + d, 0, N - 1));
    }
    pin.addEventListener('keydown', function (ev) {
      if (ev.key === 'ArrowRight') { step(1); ev.preventDefault(); }
      if (ev.key === 'ArrowLeft') { step(-1); ev.preventDefault(); }
    });

    /* ---------- size ---------- */
    function layout() {
      if (run.hidden) return;
      var keep = clamp(Math.round(cur), 0, N - 1);
      var was = stories;
      stories = STORIES.matches;
      root.classList.toggle('is-stories', stories);
      if (!stories) map.classList.remove('is-open');
      map.tabIndex = stories ? 0 : -1;
      cue.textContent = stories ? route.intro.tap : route.intro.scroll;
      run.style.height = 'auto';
      W = pin.clientWidth;
      H = pin.clientHeight;
      timeline();
      run.style.height = stories ? H + 'px' : Math.round(H + total * unit) + 'px';
      layers.forEach(function (L) { if (L) size(L); });
      noteStop = -1;
      noteStart = 0;
      shown = -1;
      if (stories) {
        cancelAnimationFrame(tween);
        dest = keep;
        render(keep);
      } else {
        if (was && keep) scrollToStop(keep);
        target = fromScroll();
        render(target);
      }
    }

    var sizing = 0;
    window.addEventListener('resize', function () {
      cancelAnimationFrame(sizing);
      sizing = requestAnimationFrame(function () {
        if (pin.clientWidth !== W || pin.clientHeight !== H || stories !== STORIES.matches) layout();
      });
    });
    window.addEventListener('scroll', function () {
      if (!stories) onScroll();
      else if (marks.length && !noteStart && inView()) render(cur);
    }, { passive: true });
    listen(STORIES, layout);

    function fromHash() {
      var id = location.hash.indexOf('#at-') === 0 ? location.hash.slice(4) : '';
      for (var i = 0; i < N; i++) {
        if (stops[i].id !== id && stops[i].img.base.split('/').pop() !== id) continue;
        if (stories) { dest = i; render(i); run.scrollIntoView(); }
        else { scrollToStop(i); target = fromScroll(); render(target); }
      }
    }
    window.addEventListener('hashchange', fromHash);

    layout();
    fromHash();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () { noteStop = -1; render(cur); });
    }
    return { run: run, layout: layout };
  }
})();
