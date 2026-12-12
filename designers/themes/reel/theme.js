/* Reel theme. No dependencies.
   The home page is cut like a film: one number, the playhead, says which picture is on screen, how far the next
   one has wiped in and where the slow camera move is. The timeline under the picture shows that number and can
   be dragged. The project list is a film strip that is dragged and keeps moving when let go.
   Reduced motion, or ?still=1 on the address: nothing advances or moves on its own. */

/* Where the 3D room library lives. Change this one line when it moves. */
var LIBRARY_BASE = '/rooms/';

(function () {
  'use strict';
  var d = document, root = d.documentElement, W = window;
  W.reelReady = true;                  /* the page waits for this before it trusts the script (see the small script in the head) */
  var raf = W.requestAnimationFrame.bind(W);
  var reduceQ = W.matchMedia('(prefers-reduced-motion: reduce)');
  var fineQ = W.matchMedia('(hover: hover) and (pointer: fine)');
  var still = root.classList.contains('still');
  var SLANT = 7;                       /* how far the edge of a wipe leans, in % of the width */

  function calm() { return still || reduceQ.matches; }
  function all(sel, r) { return Array.prototype.slice.call((r || d).querySelectorAll(sel)); }
  function two(n) { return (n < 10 ? '0' : '') + n; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function mod(a, n) { return ((a % n) + n) % n; }
  function easeIO(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function easeOut(t) { return 1 - Math.pow(1 - t, 3); }
  function timecode(sec) {             /* hours:minutes:seconds:frames at 24 frames a second */
    var f = Math.max(0, Math.floor(sec * 24)), s = Math.floor(f / 24);
    return two(Math.floor(s / 3600)) + ':' + two(Math.floor(s / 60) % 60) + ':' + two(s % 60) + ':' + two(f % 24);
  }
  function clip(el, v) { el.style.webkitClipPath = v; el.style.clipPath = v; }
  /* a slanted wipe. r 0..1 is how much of the element shows; dir 1 comes in from the right, -1 from the left */
  function wipeShape(r, dir) {
    var e = dir > 0 ? 100 + SLANT - r * (100 + 2 * SLANT) : -SLANT + r * (100 + 2 * SLANT);
    var a = (e + SLANT).toFixed(2), b = (e - SLANT).toFixed(2);
    return {
      area: dir > 0 ? 'polygon(' + a + '% 0,101% 0,101% 100%,' + b + '% 100%)' : 'polygon(-1% 0,' + a + '% 0,' + b + '% 100%,-1% 100%)',
      edge: 'polygon(calc(' + a + '% - 1px) 0,calc(' + a + '% + 1px) 0,calc(' + b + '% + 1px) 100%,calc(' + b + '% - 1px) 100%)'
    };
  }

  /* ---- one animation loop for the page. It sleeps when nothing moves and wakes on scroll, pointer or a timer. ---- */
  var subs = [], running = false, last = 0;
  function loop(now) {
    var dt = clamp(now - last, 0, 50), busy = false, k;
    last = now;
    for (k = 0; k < subs.length; k++) if (subs[k](dt, now)) busy = true;
    if (busy && !d.hidden) raf(loop); else running = false;
  }
  function wake() { if (!running) { running = true; last = performance.now(); raf(loop); } }
  W.addEventListener('scroll', wake, { passive: true });
  W.addEventListener('resize', wake);
  d.addEventListener('visibilitychange', function () { if (!d.hidden) wake(); });

  /* ---- the pointer, smoothed: -1..1 across the window. Mouse only; touch screens get the scroll and camera moves instead. ---- */
  var ptr = { x: 0, y: 0, sx: 0, sy: 0 };
  W.addEventListener('pointermove', function (e) {
    if (e.pointerType !== 'mouse' || !fineQ.matches) return;
    ptr.x = clamp(e.clientX / W.innerWidth * 2 - 1, -1, 1);
    ptr.y = clamp(e.clientY / W.innerHeight * 2 - 1, -1, 1);
    wake();
  }, { passive: true });
  d.addEventListener('mouseleave', function () { ptr.x = ptr.y = 0; wake(); });
  subs.push(function (dt) {
    if (calm()) { ptr.sx = ptr.sy = 0; return false; }
    var k = 1 - Math.exp(-dt / 170);
    ptr.sx += (ptr.x - ptr.sx) * k; ptr.sy += (ptr.y - ptr.sy) * k;
    return Math.abs(ptr.x - ptr.sx) + Math.abs(ptr.y - ptr.sy) > .003;
  });

  /* ---- words: a heading is cut into words so they can rise (data-sp) or light up as the page scrolls (data-lit) ---- */
  function split(el) {
    var words = [], i = 0, nodes = [], n, tw = d.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
    while ((n = tw.nextNode())) if (/\S/.test(n.nodeValue)) nodes.push(n);
    nodes.forEach(function (tn) {
      var frag = d.createDocumentFragment();
      tn.nodeValue.split(/(\s+)/).forEach(function (part) {
        if (!part) return;
        if (/^\s+$/.test(part)) { frag.appendChild(d.createTextNode(' ')); return; }
        var w = d.createElement('span'), inn = d.createElement('span');
        w.className = 'w'; inn.textContent = part; inn.style.setProperty('--i', i++);
        w.appendChild(inn); frag.appendChild(w); words.push(w);
      });
      tn.parentNode.replaceChild(frag, tn);
    });
    return words;
  }

  /* ---- things arrive when they come into view ---- */
  all('[data-sp]').forEach(split);
  (function () {
    var els = all('[data-rv], [data-sp], [data-wipe]');
    function show(el) {
      el.classList.add('in');
      if (el.hasAttribute('data-wipe')) W.setTimeout(function () { el.classList.add("done"); }, 1400);
    }
    if (calm() || !('IntersectionObserver' in W)) { els.forEach(show); return; }
    /* a picture that is wiped in starts fully clipped, and a fully clipped box never counts as "in view",
       so for those the box around the picture is watched instead */
    var watched = [];
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (x) {
        if (!x.isIntersecting) return;
        io.unobserve(x.target);
        watched.forEach(function (o) { if (o.node === x.target) o.els.forEach(show); });
      });
    }, { rootMargin: '0px 0px -7% 0px', threshold: .1 });
    els.forEach(function (el) {
      if (el.getAttribute('data-sp') === 'now') { raf(function () { raf(function () { show(el); }); }); return; }
      var node = el.hasAttribute('data-wipe') ? el.parentNode : el, k;
      for (k = 0; k < watched.length; k++) if (watched[k].node === node) { watched[k].els.push(el); return; }
      watched.push({ node: node, els: [el] });
      io.observe(node);
    });
  })();

  var lits = all('[data-lit]').map(function (el) { return { el: el, w: split(el), n: -1 }; });
  if (lits.length) subs.push(function () {
    var vh = W.innerHeight;
    lits.forEach(function (L) {
      var r = L.el.getBoundingClientRect(), n, k;
      if (r.bottom < -200 || r.top > vh + 200) return;
      n = calm() ? L.w.length : Math.round(clamp((vh * .9 - r.top) / (r.height + vh * .36), 0, 1) * L.w.length * 1.04);
      if (n === L.n) return;
      for (k = 0; k < L.w.length; k++) L.w[k].classList.toggle('on', k < n);
      L.n = n;
    });
    return false;
  });

  /* ---- top bar turns solid once the first photograph has scrolled away ---- */
  var bar = d.querySelector('[data-bar]');
  var first = d.querySelector('.hero, .lead');
  function onScroll() {
    if (!bar) return;
    var h = first ? first.offsetHeight : 0;
    bar.classList.toggle('is-solid', W.scrollY > Math.max(40, h - 90));
  }
  W.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---- phone menu ---- */
  var menuBtn = d.querySelector('[data-menu-btn]');
  var menu = d.getElementById('menu');
  if (menuBtn && menu) {
    var setMenu = function (open) {
      menu.classList.toggle('is-open', open);
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      menuBtn.textContent = open ? 'Close' : 'Menu';
      root.style.overflow = open ? 'hidden' : '';
    };
    menuBtn.addEventListener('click', function () { setMenu(!menu.classList.contains('is-open')); });
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    d.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menu.classList.contains('is-open')) { setMenu(false); menuBtn.focus(); }
    });
  }

  /* ==================================================================== home: the hero, a film on a timeline */
  var hero = d.querySelector('[data-hero]');
  if (hero) (function () {
    var slides = all('[data-slide]', hero), N = slides.length;
    var pics = slides.map(function (s) { return s.querySelector('.slide-pic'); });
    var imgs = slides.map(function (s) { return s.querySelector('.slide-img'); });
    var says = slides.map(function (s) { return s.querySelector('.slide-say'); });
    var note = hero.querySelector('.hero-note'), cut = hero.querySelector('[data-cut]');
    var tl = hero.querySelector('[data-tl]'), ticks = all('[data-go]', hero);
    var fill = hero.querySelector('[data-fill]'), head = hero.querySelector('[data-head]'), flag = hero.querySelector('[data-flag]');
    var peek = hero.querySelector('[data-peek]'), peekImg = peek && peek.querySelector('img'), peekSay = hero.querySelector('[data-peek-say]');
    var tcEl = hero.querySelector('[data-tc]'), count = hero.querySelector('[data-count]'), pauseBtn = hero.querySelector('[data-pause]');
    var DUR = (parseFloat(getComputedStyle(root).getPropertyValue('--dur')) || 7) * 1000;   /* one shot, in ms */
    var WIPE = .2;                     /* the last fifth of a shot is the next one wiping in */
    /* the camera move of each shot: zoom from/to, then where it drifts from and to (in % of the picture) */
    var CAM = [[1.08, 1.17, 0, .7, 0, -.7], [1.18, 1.09, 1.3, 0, -1.3, 0], [1.09, 1.15, -1.4, .3, 1.4, -.3], [1.17, 1.08, .4, 1.1, -.4, -1.1]];

    var p = 0;                         /* the playhead: 0..N, one unit per shot */
    var jump = null;                   /* a cut straight to another shot: { u, k, dir, t, dur, from, to, cu } */
    var glide = null;                  /* the playhead sliding a short way: { from, to, t, dur } */
    var scrub = false, visible = true, holds = {}, held = false;
    var topK = 0, underK = -1, shown = 0, tlW = 0, camC = slides.map(function () { return 0; });
    var tcText = '', loadedAll = false;

    function load(k) {
      var im = imgs[mod(k, N)];
      if (!im || !im.hasAttribute('data-srcset')) return;
      im.sizes = im.getAttribute('data-sizes') || '100vw';
      im.srcset = im.getAttribute('data-srcset');
      im.removeAttribute('data-srcset');
    }
    function loadAll() { if (loadedAll) return; loadedAll = true; for (var k = 0; k < N; k++) load(k); }
    function hold(why, on) {
      if (!!holds[why] === on) return;
      holds[why] = on;
      held = Object.keys(holds).some(function (k) { return holds[k]; });
      hero.classList.toggle('is-paused', held);
      if (!held) wake();
    }
    function setCam(k, c) {
      camC[k] = c;
      var m = CAM[k % CAM.length], t = clamp(c / (1 + WIPE), 0, 1.12);
      imgs[k].style.transform = 'translate3d(calc(' + lerp(m[2], m[4], t).toFixed(3) + '% + ' + (-ptr.sx * 12).toFixed(2) + 'px),calc(' +
        lerp(m[3], m[5], t).toFixed(3) + '% + ' + (-ptr.sy * 9).toFixed(2) + 'px),0) scale(' + lerp(m[0], m[1], t).toFixed(4) + ')';
    }
    function mark(i) {                 /* the counter and the timeline labels follow the shot on screen */
      if (i === shown) return;
      shown = i;
      ticks.forEach(function (t, k) {
        t.classList.toggle('is-on', k === i);
        if (k === i) t.setAttribute('aria-current', 'true'); else t.removeAttribute('aria-current');
      });
      if (count) {
        count.textContent = two(i + 1);
        count.classList.remove('roll'); void count.offsetWidth; count.classList.add('roll');
      }
      W.setTimeout(function () { load(shown + 1); }, 1200);
    }

    function frame(dt) {
      if (!visible) return false;
      var top, under = -1, r = 1, dir = 1, pm, i, f, e, k, sy = W.scrollY, quiet = calm();

      /* 1. move the playhead */
      if (jump) {
        jump.t = Math.min(1, jump.t + dt / jump.dur);
        e = easeIO(jump.t);
        top = jump.k; under = jump.u; dir = jump.dir; r = e;
        pm = mod(lerp(jump.from, jump.to, e), N);
        setCam(top, WIPE * e);
        setCam(under, jump.cu + jump.t * jump.dur / DUR);
        if (jump.t >= 1) { p = mod(jump.to, N); jump = null; under = -1; }
      } else {
        if (glide) {
          glide.t = Math.min(1, glide.t + dt / glide.dur);
          p = lerp(glide.from, glide.to, easeOut(glide.t));
          if (glide.t >= 1) { p = mod(glide.to, N); glide = null; }
        } else if (!quiet && playing() && !scrub) {
          p = mod(p + dt / DUR, N);
        }
        pm = mod(p, N); i = Math.floor(pm); f = pm - i;
        if (quiet) { top = i; imgs[top].style.transform = ''; }
        else if (f > 1 - WIPE) {
          top = (i + 1) % N; under = i; r = easeIO((f - (1 - WIPE)) / WIPE);
          setCam(top, f - (1 - WIPE)); setCam(under, WIPE + f);
        } else { top = i; setCam(top, WIPE + f); }
      }

      /* 2. which pictures are on screen */
      if (top !== topK || under !== underK) {
        for (k = 0; k < N; k++) {
          slides[k].classList.toggle('is-on', k === top);
          slides[k].classList.toggle('is-under', k === under);
          if (k !== top) clip(slides[k], '');
          if (k !== under) slides[k].style.opacity = '';
          if (k !== top && k !== under) { pics[k].style.transform = ''; says[k].style.transform = ''; }
        }
        load(top); if (under >= 0) load(under);
        topK = top; underK = under;
      }

      /* 3. the wipe, its lit edge, and the push between the two pictures */
      var park = Math.min(sy, hero.offsetHeight) * .28, lift = -Math.min(sy, hero.offsetHeight) * .1;
      var mx = ptr.sx * 14, my = ptr.sy * 8 + lift;
      if (under >= 0 && r < 1) {
        var sh = wipeShape(r, dir);
        clip(slides[top], sh.area);
        clip(cut, sh.edge); cut.style.opacity = Math.min(1, Math.sin(Math.PI * r) * 1.8).toFixed(3);
        pics[top].style.transform = 'translate3d(' + ((1 - r) * dir * 4.5).toFixed(3) + '%,' + park.toFixed(1) + 'px,0)';
        pics[under].style.transform = 'translate3d(' + (-r * dir * 4.5).toFixed(3) + '%,' + park.toFixed(1) + 'px,0)';
        slides[under].style.opacity = (1 - r * .5).toFixed(3);
        says[top].style.transform = 'translate3d(' + (mx + (1 - r) * dir * 56).toFixed(2) + 'px,' + my.toFixed(2) + 'px,0)';
        says[under].style.transform = 'translate3d(' + (mx - r * dir * 30).toFixed(2) + 'px,' + my.toFixed(2) + 'px,0)';
      } else {
        clip(slides[top], ''); cut.style.opacity = '0';
        pics[top].style.transform = quiet ? '' : 'translate3d(0,' + park.toFixed(1) + 'px,0)';
        says[top].style.transform = quiet ? '' : 'translate3d(' + mx.toFixed(2) + 'px,' + my.toFixed(2) + 'px,0)';
      }
      if (note) note.style.transform = quiet ? '' : 'translate3d(' + (ptr.sx * 7).toFixed(2) + 'px,' + (ptr.sy * 4 + lift).toFixed(2) + 'px,0)';
      mark(under >= 0 && r < .5 ? under : top);

      /* 4. the timeline: playhead, the part already played, the running timecode */
      var x = pm / N * tlW, tc = timecode(pm * DUR / 1000);
      head.style.transform = 'translate3d(' + x.toFixed(2) + 'px,0,0)';
      fill.style.transform = 'scaleX(' + (pm / N).toFixed(5) + ')';
      if (tc !== tcText) {
        tcText = tc; if (tcEl) tcEl.textContent = tc; flag.textContent = tc;
        flag.style.setProperty('--fl', (clamp(x, 34, Math.max(34, tlW - 34)) - x).toFixed(1) + 'px');
      }
      return !!(jump || glide || scrub || (!quiet && playing()));
    }
    function playing() { return !held && visible; }

    /* cut straight to shot k; dir 1 wipes in from the right, -1 from the left */
    function go(k, dir) {
      k = mod(k, N);
      var cur = jump ? (jump.t > .5 ? jump.k : jump.u) : shown;
      var from = jump ? lerp(jump.from, jump.to, easeIO(jump.t)) : mod(p, N), to = k;
      if (calm()) { jump = glide = null; p = k; wake(); return; }
      if (!jump && underK >= 0 && k === topK) { glide = { from: p, to: Math.floor(p) + 1, t: 0, dur: 520 }; wake(); return; }   /* already wiping in: finish it */
      if (k === cur) { if (!jump) { glide = { from: p, to: Math.floor(p), t: 0, dur: 600 }; wake(); } return; }             /* the shot on screen: back to its start */
      if (dir > 0 && to < from) to += N;
      if (dir < 0 && to > from) to -= N;
      load(k);
      jump = { u: cur, k: k, dir: dir, t: 0, dur: 1050, from: from, to: to, cu: camC[cur] };
      glide = null; p = mod(from, N);
      wake();
    }
    ticks.forEach(function (t, k) { t.addEventListener('click', function () { go(k, k >= shown ? 1 : -1); }); });

    /* drag the timeline: the picture follows the playhead, wipes and camera included */
    var sc = null, swallow = false;
    tl.addEventListener('pointerdown', function (e) {
      if (e.button) return;
      sc = { id: e.pointerId, x: e.clientX, y: e.clientY, on: false };
      loadAll();
    });
    W.addEventListener('pointermove', function (e) {
      if (!sc || e.pointerId !== sc.id) return;
      var dx = e.clientX - sc.x, dy = e.clientY - sc.y, b;
      if (!sc.on) {
        if (Math.abs(dx) < 5 || Math.abs(dx) < Math.abs(dy)) return;
        sc.on = true; scrub = true; jump = glide = null;
        hero.classList.add('is-scrub');
        try { tl.setPointerCapture(sc.id); } catch (err) { /* older browsers */ }
      }
      b = tl.getBoundingClientRect();
      p = clamp((e.clientX - b.left) / b.width * N, 0, N - WIPE - .002);
      wake();
    });
    function endScrub(e) {
      if (!sc || e.pointerId !== sc.id) return;
      if (sc.on) {
        scrub = false; hero.classList.remove('is-scrub');
        swallow = true; W.setTimeout(function () { swallow = false; }, 0);
        if (calm()) p = Math.floor(p);
      }
      sc = null; wake();
    }
    W.addEventListener('pointerup', endScrub);
    W.addEventListener('pointercancel', endScrub);
    tl.addEventListener('click', function (e) { if (swallow) { e.preventDefault(); e.stopPropagation(); } }, true);

    /* with a mouse: a small preview and its timecode above the timeline */
    if (peek) {
      var peekK = -1;
      tl.addEventListener('pointermove', function (e) {
        if (e.pointerType !== 'mouse' || scrub) return;
        var b = tl.getBoundingClientRect(), fr = clamp((e.clientX - b.left) / b.width, 0, .9999), k = Math.floor(fr * N);
        if (k !== peekK) { peekK = k; peekImg.src = ticks[k].getAttribute('data-thumb'); }
        peekSay.textContent = two(k + 1) + ' · ' + timecode(fr * N * DUR / 1000);
        peek.style.setProperty('--x', clamp(e.clientX - b.left, 84, Math.max(84, b.width - 84)).toFixed(1) + 'px');
        tl.classList.add('is-peek');
      });
      tl.addEventListener('pointerleave', function () { tl.classList.remove('is-peek'); });
    }

    /* pause while the pointer or keyboard focus is on the words or the controls */
    hero.addEventListener('mousemove', function (e) { hold('hover', !!e.target.closest('.slide-say, .hero-ctl')); });
    hero.addEventListener('mouseleave', function () { hold('hover', false); });
    hero.addEventListener('focusin', function (e) {
      var kb = false;
      try { kb = e.target.matches(':focus-visible'); } catch (err) { kb = true; }
      hold('focus', kb);
    });
    hero.addEventListener('focusout', function () { hold('focus', false); });
    d.addEventListener('visibilitychange', function () { hold('hidden', d.hidden); });
    if ('IntersectionObserver' in W) {
      new IntersectionObserver(function (en) { visible = en[0].isIntersecting; if (visible) wake(); }, { threshold: .12 }).observe(hero);
    }
    if (pauseBtn) {
      if (calm()) pauseBtn.hidden = true;
      pauseBtn.addEventListener('click', function () {
        var on = pauseBtn.getAttribute('aria-pressed') !== 'true';
        pauseBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
        pauseBtn.setAttribute('aria-label', on ? 'Play the reel' : 'Pause the reel');
        hold('user', on);
      });
    }

    /* arrow keys, and a sideways swipe or drag on the picture */
    hero.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') go(shown + 1, 1); else if (e.key === 'ArrowLeft') go(shown - 1, -1);
    });
    var sw = null;
    hero.addEventListener('pointerdown', function (e) {
      if (e.button || e.target.closest('a, button, .hero-ctl')) return;
      sw = { id: e.pointerId, x: e.clientX, y: e.clientY };
    });
    hero.addEventListener('pointerup', function (e) {
      if (!sw || sw.id !== e.pointerId) return;
      var dx = e.clientX - sw.x, dy = e.clientY - sw.y;
      sw = null;
      if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.4) go(shown + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
    });
    hero.addEventListener('pointercancel', function () { sw = null; });
    hero.addEventListener('dragstart', function (e) { e.preventDefault(); });

    function size() { tlW = tl.clientWidth; tcText = ''; wake(); }
    W.addEventListener('resize', size);
    W.addEventListener('load', function () { size(); load(1); });
    subs.push(frame);
    size();
  })();

  /* ==================================================================== home: the film strip of projects */
  var strip = d.querySelector('[data-strip]'), track = d.querySelector('[data-reel]');
  if (strip && track) (function () {
    var cards = all('.card', track), cimgs = cards.map(function (c) { return c.querySelector('img'); });
    var line = d.querySelector('[data-reel-bar]'), countEl = d.querySelector('[data-reel-count]');
    var prev = d.querySelector('[data-reel-prev]'), next = d.querySelector('[data-reel-next]');
    var x = 0, v = 0, min = 0, vw = 1, tw = 1, cw = 1, lefts = [], skew = 0, target = null, drag = null, swallow = false, at = -1;

    function measure() {
      vw = strip.clientWidth || 1; tw = track.offsetWidth || 1; min = Math.min(0, vw - tw);
      lefts = cards.map(function (c) { return c.offsetLeft; }); cw = cards[0] ? cards[0].offsetWidth : 1;
      x = clamp(x, min, 0);
    }
    function snap(k) { return clamp(-(lefts[clamp(k, 0, cards.length - 1)] - lefts[0]), min, 0); }
    function nearest() {
      var best = 0, bd = 1e9, k, dd;
      for (k = 0; k < cards.length; k++) { dd = Math.abs(lefts[k] - lefts[0] + x); if (dd < bd) { bd = dd; best = k; } }
      return best;
    }
    function draw() {
      var quiet = calm(), k, c, n;
      track.style.transform = 'translate3d(' + x.toFixed(2) + 'px,0,0)' + (Math.abs(skew) > .01 ? ' skewX(' + (-skew).toFixed(3) + 'deg)' : '');
      for (k = 0; k < cards.length; k++) {           /* each picture slides a little inside its frame as the strip moves */
        c = clamp((lefts[k] + x + cw / 2 - vw / 2) / vw, -1.1, 1.1);
        cimgs[k].style.transform = quiet ? '' : 'translate3d(' + (-c * 4.4).toFixed(3) + '%,0,0)';
      }
      if (line) { line.style.setProperty('--w', Math.min(1, vw / tw).toFixed(4)); line.style.setProperty('--p', ((min < 0 ? clamp(x / min, 0, 1) : 0) * (1 - Math.min(1, vw / tw))).toFixed(4)); }
      n = x <= min + 4 ? cards.length - 1 : nearest();
      if (n !== at && countEl) { at = n; countEl.textContent = two(n + 1); }
      if (prev) prev.disabled = x > -4;
      if (next) next.disabled = x < min + 4;
    }
    function tick(dt) {
      var busy = false, k, want;
      if (drag && drag.on) busy = true;
      else if (target !== null) {
        k = 1 - Math.exp(-dt / 150); want = (target - x) * k; x += want; v = dt ? want / dt : 0;
        if (Math.abs(target - x) < .4) { x = target; target = null; v = 0; }
        busy = true;
      } else if (Math.abs(v) > .012 || x > 0 || x < min) {     /* let go: it keeps moving, slows, and springs back from the ends */
        x += v * dt; v *= Math.exp(-dt / 360);
        if (x > 0) { x += (0 - x) * (1 - Math.exp(-dt / 80)); v *= .7; if (x < .5) { x = 0; v = 0; } }
        else if (x < min) { x += (min - x) * (1 - Math.exp(-dt / 80)); v *= .7; if (min - x < .5) { x = min; v = 0; } }
        busy = Math.abs(v) > .012 || x > 0 || x < min;
        if (!busy) v = 0;
      }
      want = calm() ? 0 : clamp(v * 2.6, -4.5, 4.5);          /* the strip leans with its speed */
      skew += (want - skew) * (1 - Math.exp(-dt / 120));
      if (Math.abs(skew - want) > .01 || Math.abs(skew) > .01) busy = true; else skew = 0;
      draw();
      return busy;
    }

    strip.addEventListener('pointerdown', function (e) {
      if (e.button) return;
      drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, sx: x, on: false, lx: e.clientX, lt: e.timeStamp };
      target = null; v = 0;
    });
    W.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var dx = e.clientX - drag.x0, dy = e.clientY - drag.y0, nx, dtm;
      if (!drag.on) {
        if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(dy)) return;
        drag.on = true; drag.x0 = e.clientX; dx = 0; strip.classList.add('is-drag');
        try { strip.setPointerCapture(drag.id); } catch (err) { /* older browsers */ }
      }
      nx = drag.sx + dx;
      if (nx > 0) nx *= .35; else if (nx < min) nx = min + (nx - min) * .35;
      dtm = Math.max(1, e.timeStamp - drag.lt);
      v = lerp(v, (e.clientX - drag.lx) / dtm, .55);
      drag.lx = e.clientX; drag.lt = e.timeStamp; x = nx;
      wake();
    });
    function up(e) {
      if (!drag || e.pointerId !== drag.id) return;
      if (drag.on) {
        strip.classList.remove('is-drag');
        if (e.timeStamp - drag.lt > 90 || calm()) v = 0;
        v = clamp(v, -4, 4);
        swallow = true; W.setTimeout(function () { swallow = false; }, 0);
      }
      drag = null; wake();
    }
    W.addEventListener('pointerup', up);
    W.addEventListener('pointercancel', up);
    strip.addEventListener('click', function (e) { if (swallow) { e.preventDefault(); e.stopPropagation(); } }, true);
    strip.addEventListener('dragstart', function (e) { e.preventDefault(); });
    strip.addEventListener('wheel', function (e) {               /* a sideways swipe on a trackpad */
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault(); target = null; v = 0; x = clamp(x - e.deltaX, min, 0); wake();
    }, { passive: false });
    function step(dir) {
      var k = (target !== null ? cards.reduce(function (b, c, i) { return Math.abs(snap(i) - target) < Math.abs(snap(b) - target) ? i : b; }, 0) : nearest()) + dir;
      if (calm()) { x = snap(k); target = null; } else target = snap(k);
      v = 0; wake();
    }
    if (prev) prev.addEventListener('click', function () { step(-1); });
    if (next) next.addEventListener('click', function () { step(1); });
    track.addEventListener('focusin', function (e) {             /* tabbing through the cards brings each into view */
      var c = e.target.closest('.card'), kb = true;
      try { kb = e.target.matches(':focus-visible'); } catch (err) { kb = true; }
      if (!c || !kb) return;
      if (calm()) x = snap(cards.indexOf(c)); else target = snap(cards.indexOf(c));
      wake();
    });
    W.addEventListener('resize', function () { measure(); wake(); });
    W.addEventListener('load', function () { measure(); wake(); });
    subs.push(tick);
    measure(); draw();
  })();

  /* ==================================================================== the 3D room: one frame, made only when asked for */
  var liveStage = null;
  all('[data-stage]').forEach(function (st) {
    var btn = st.querySelector('[data-turn]'), live = st.querySelector('[data-live]'), box = st.querySelector('[data-live-box]');
    var closeBtn = st.querySelector('[data-close]'), wait = st.querySelector('[data-load]'), frame = null;
    if (!btn || !live || !box) return;
    function address() {
      return LIBRARY_BASE + 'room-configurator/#room=' + encodeURIComponent(st.getAttribute('data-room') || 'bedroom') +
        (st.getAttribute('data-look') ? '&look=' + encodeURIComponent(st.getAttribute('data-look')) : '') + '&embed=1' + (st.hasAttribute('data-looks') ? '&looks=1' : '');
    }
    function shut(quiet) {
      if (!frame) return;
      frame.parentNode.removeChild(frame); frame = null;
      live.hidden = true; st.classList.remove('is-live'); btn.setAttribute('aria-expanded', 'false');
      if (liveStage === shut) liveStage = null;
      if (!quiet) btn.focus({ preventScroll: true });
    }
    function open() {
      if (frame) return;
      if (liveStage) liveStage(true);                           /* never more than one room at a time */
      frame = d.createElement('iframe');
      frame.title = '3D room. Drag to turn it.';
      frame.setAttribute('allow', 'fullscreen');
      frame.setAttribute('referrerpolicy', 'no-referrer');
      frame.addEventListener('load', function () { if (frame) frame.classList.add('is-in'); if (wait) wait.hidden = true; });
      if (wait) wait.hidden = false;
      live.hidden = false; st.classList.add('is-live'); btn.setAttribute('aria-expanded', 'true');
      frame.src = address();
      box.appendChild(frame);
      liveStage = shut;
      if (closeBtn) closeBtn.focus({ preventScroll: true });
    }
    btn.addEventListener('click', open);
    if (closeBtn) closeBtn.addEventListener('click', function () { shut(false); });
    st.addEventListener('keydown', function (e) { if (e.key === 'Escape' && frame) shut(false); });
  });

  /* the still leans a little toward the pointer, a hint that it turns */
  all('[data-tilt]').forEach(function (fig) {
    var im = fig.querySelector('img'), seen = false;
    if (!im || !('IntersectionObserver' in W)) return;
    new IntersectionObserver(function (en) { seen = en[0].isIntersecting; }, { threshold: .05 }).observe(fig);
    subs.push(function () {
      if (!seen || calm() || !fineQ.matches) return false;
      im.style.transform = 'rotateY(' + (ptr.sx * 6).toFixed(2) + 'deg) rotateX(' + (-ptr.sy * 4).toFixed(2) + 'deg) translate3d(' + (-ptr.sx * 12).toFixed(1) + 'px,0,0)';
      return false;
    });
  });

  /* ==================================================================== project page */
  /* the opening picture: a slow camera move, depth under the pointer, and it lags behind the scroll */
  var lead = d.querySelector('[data-lead]');
  if (lead) (function () {
    var pic = lead.querySelector('.lead-pic'), im = lead.querySelector('.lead-img'), say = lead.querySelector('.lead-in'), t0 = performance.now();
    subs.push(function (dt, now) {
      var sy = W.scrollY, h = lead.offsetHeight, c, z;
      if (calm() || sy > h + 100) return false;
      c = (now - t0) / 1000;
      z = 1.085 + .075 * Math.exp(-c / .9) + .03 * (1 - Math.cos(c / 6));
      im.style.transform = 'translate3d(calc(' + (Math.sin(c / 9) * 1.1).toFixed(3) + '% + ' + (-ptr.sx * 12).toFixed(2) + 'px),' + (-ptr.sy * 9).toFixed(2) + 'px,0) scale(' + z.toFixed(4) + ')';
      pic.style.transform = 'translate3d(0,' + (sy * .28).toFixed(1) + 'px,0)';
      say.style.transform = 'translate3d(' + (ptr.sx * 14).toFixed(2) + 'px,' + (ptr.sy * 8 - sy * .1).toFixed(2) + 'px,0)';
      return true;
    });
  })();

  /* photographs drift inside their frames as they pass */
  (function () {
    var list = all('[data-plx]').map(function (el) { return { el: el, im: el.querySelector('img'), on: false }; });
    if (!list.length || !('IntersectionObserver' in W)) return;
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (x) { list.forEach(function (o) { if (o.el === x.target) o.on = x.isIntersecting; }); });
      wake();
    }, { rootMargin: '10% 0px 10% 0px' });
    list.forEach(function (o) { io.observe(o.el); });
    subs.push(function () {
      if (calm()) return false;
      var vh = W.innerHeight;
      list.forEach(function (o) {
        if (!o.on) return;
        var r = o.el.getBoundingClientRect(), c = clamp((r.top + r.height / 2) / vh - .5, -1, 1);
        o.im.style.transform = 'translate3d(0,' + (c * -5).toFixed(3) + '%,0) scale(1.12)';
      });
      return false;
    });
  })();

  /* the next project is wiped in by the scroll itself */
  var nx = d.querySelector('[data-next]');
  if (nx) (function () {
    var pic = nx.querySelector('.next-pic'), edge = nx.querySelector('.next-cut'), say = nx.querySelector('.next-in'), lastQ = -1;
    subs.push(function () {
      if (calm()) return false;
      var r = nx.getBoundingClientRect(), vh = W.innerHeight, q, sh;
      if (r.top > vh + 50 || r.bottom < -50) return false;
      q = clamp((vh - r.top) / (Math.min(r.height, vh) * .82), 0, 1);
      if (q === lastQ) return false;
      lastQ = q;
      if (q >= 1) { clip(pic, ''); edge.style.opacity = '0'; say.style.transform = ''; say.style.opacity = ''; return false; }
      sh = wipeShape(q * q * (3 - 2 * q), 1);
      clip(pic, sh.area); clip(edge, sh.edge); edge.style.opacity = Math.min(1, Math.sin(Math.PI * q) * 1.8).toFixed(3);
      say.style.transform = 'translate3d(' + ((1 - q) * 70).toFixed(1) + 'px,0,0)';
      say.style.opacity = clamp(q * 1.7 - .35, 0, 1).toFixed(3);
      return false;
    });
  })();

  /* a timeline of the page: it counts the photographs as they pass, runs a timecode, and can be dragged to move the page */
  var hud = d.querySelector('[data-scrub]');
  if (hud && !still) (function () {
    var frames = all('[data-frame]'), art = d.querySelector('main article') || d.body;
    var tr = hud.querySelector('[data-scrub-track]'), fillEl = hud.querySelector('[data-scrub-fill]'), headEl = hud.querySelector('[data-scrub-head]');
    var frEl = hud.querySelector('[data-scrub-fr]'), tcEl2 = hud.querySelector('[data-scrub-tc]');
    var RUN = Math.max(1, frames.length) * 6, max = 1, w = 1, tops = [], marks = [], seenN = -1, tcT = '', on = false, dragId = null;
    frames.forEach(function () { var m = d.createElement('i'); m.className = 'scrub-mark'; tr.insertBefore(m, fillEl); marks.push(m); });
    function measure() {
      max = Math.max(1, root.scrollHeight - W.innerHeight); w = tr.clientWidth || 1;
      tops = frames.map(function (f) { return f.getBoundingClientRect().top + W.scrollY - W.innerHeight * .55; });
      marks.forEach(function (m, k) { m.style.left = (clamp(tops[k] / max, 0, 1) * 100).toFixed(3) + '%'; });
    }
    subs.push(function () {
      var sy = W.scrollY, vh = W.innerHeight, q = clamp(sy / max, 0, 1), n = 0, k, tc, show;
      show = sy > vh * .4 && art.getBoundingClientRect().bottom > vh * .7;
      if (show !== on) { on = show; hud.classList.toggle('is-on', on); }
      fillEl.style.transform = 'scaleX(' + q.toFixed(5) + ')';
      headEl.style.transform = 'translate3d(' + (q * w).toFixed(1) + 'px,0,0)';
      for (k = 0; k < tops.length; k++) if (sy >= tops[k]) n = k + 1;
      if (n !== seenN) { seenN = n; frEl.textContent = two(n); marks.forEach(function (m, i) { m.classList.toggle('is-past', i < n); }); }
      tc = timecode(q * RUN);
      if (tc !== tcT) { tcT = tc; tcEl2.textContent = tc; }
      return false;
    });
    function seek(e) {
      var b = tr.getBoundingClientRect();
      W.scrollTo(0, clamp((e.clientX - b.left) / b.width, 0, 1) * max);
    }
    tr.addEventListener('pointerdown', function (e) {
      if (e.button) return;
      dragId = e.pointerId; root.style.scrollBehavior = 'auto';
      try { tr.setPointerCapture(dragId); } catch (err) { /* older browsers */ }
      seek(e); e.preventDefault();
    });
    tr.addEventListener('pointermove', function (e) { if (e.pointerId === dragId) seek(e); });
    function end(e) { if (e.pointerId !== dragId) return; dragId = null; root.style.scrollBehavior = ''; }
    tr.addEventListener('pointerup', end);
    tr.addEventListener('pointercancel', end);
    W.addEventListener('resize', measure);
    W.addEventListener('load', function () { measure(); wake(); });
    measure();
  })();


  /* ==================================================================== camera-orbit films
     (made by portfolio-themes/_tools/reel-orbits/capture.js; the pages say where they are)
     Nothing is fetched before the visitor first scrolls, taps or presses a key. Reduced motion or ?still=1: stills only. */
  var armed = false, onArm = [];
  function arm() { if (armed) return; armed = true; onArm.forEach(function (f) { f(); }); }
  ['scroll', 'pointerdown', 'keydown', 'touchstart'].forEach(function (t) { W.addEventListener(t, arm, { once: true, passive: true }); });

  /* the film strip: a card's loop plays on hover or focus (mouse), or while most of it is in view (touch screens);
     its sources are added the first time it is wanted, and it pauses as soon as it is not */
  (function () {
    var vids = all('video[data-film]');
    if (!vids.length || !('IntersectionObserver' in W)) return;
    function load(v) {
      if (v.getAttribute('data-on')) return;
      v.setAttribute('data-on', '');
      [['mp4', 'video/mp4']].forEach(function (t) {
        var s = d.createElement('source'); s.src = v.getAttribute('data-film') + '.' + t[0]; s.type = t[1]; v.appendChild(s);
      });
      v.load();
    }
    function play(v) {
      if (calm() || !armed || d.hidden) return;
      load(v); v.muted = true;
      var p = v.play(); if (p && p.catch) p.catch(function () {});
    }
    function stop(v) { if (!v.paused) v.pause(); v.classList.remove('is-on'); }
    function want(v) { return fineQ.matches ? v.__hover : v.__seen; }
    vids.forEach(function (v) {
      var a = v.closest('a');
      v.addEventListener('playing', function () { if (want(v)) v.classList.add('is-on'); else stop(v); });
      function on() { v.__hover = true; arm(); if (fineQ.matches && v.__seen) play(v); }
      function off() { v.__hover = false; if (fineQ.matches) stop(v); }
      a.addEventListener('mouseenter', on); a.addEventListener('mouseleave', off);
      a.addEventListener('focus', on); a.addEventListener('blur', off);
    });
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (e) {
        var v = e.target.querySelector('video[data-film]');
        v.__seen = e.isIntersecting && e.intersectionRatio >= .55;
        if (!v.__seen) stop(v); else if (want(v)) play(v);
      });
    }, { threshold: [0, .55, .8] });
    vids.forEach(function (v) { io.observe(v.closest('.card')); });
    onArm.push(function () { vids.forEach(function (v) { if (want(v)) play(v); }); });
    d.addEventListener('visibilitychange', function () { vids.forEach(function (v) { if (d.hidden) stop(v); else if (want(v)) play(v); }); });
    function quiet() { if (calm()) vids.forEach(stop); }
    if (reduceQ.addEventListener) reduceQ.addEventListener('change', quiet);
  })();

  /* the project page: the room turns as the page scrolls past it (frames drawn on a canvas over the still) */
  (function () {
    var sec = d.querySelector('[data-orbit]');
    if (!sec || calm() || !('IntersectionObserver' in W)) return;
    var cv = sec.querySelector('.orbit-cv'), frEl = sec.querySelector('[data-orbit-fr]');
    var n = +sec.getAttribute('data-frames'), base = sec.getAttribute('data-orbit');
    var ctx = cv.getContext('2d'), pics = [], got = [], cur = -1, near = false, started = false, queued = false;
    function start() {
      if (started || !near || !armed) return;
      started = true;
      var order = [], step, i;                         /* a rough sweep first, then the frames between */
      [12, 6, 3, 1].forEach(function (s) { for (i = 0; i < n; i += s) if (order.indexOf(i) < 0) order.push(i); });
      if (order.indexOf(n - 1) < 0) order.splice(1, 0, n - 1);
      var next = 0;
      function one() {
        if (next >= order.length) return;
        var k = order[next++], im = new Image();
        im.decoding = 'async';
        im.onload = function () { pics[k] = im; got[k] = true; ask(); one(); };
        im.onerror = one;
        im.src = base + two(k) + '.webp';
      }
      for (step = 0; step < 4; step++) one();
    }
    function at() {
      var r = sec.getBoundingClientRect(), vh = W.innerHeight;
      return Math.round(clamp(-r.top / Math.max(1, r.height - vh), 0, 1) * (n - 1));
    }
    function nearest(k) { for (var o = 0; o < n; o++) { if (got[k - o]) return k - o; if (got[k + o]) return k + o; } return -1; }
    function size() {
      var w = Math.min(1280, Math.round(cv.clientWidth * Math.min(W.devicePixelRatio || 1, 2)));
      if (w && cv.width !== w) { cv.width = w; cv.height = Math.round(w * 9 / 16); cur = -1; }
    }
    function draw() {
      queued = false; size();
      var k = nearest(at());
      if (k < 0 || k === cur) return;
      cur = k; ctx.drawImage(pics[k], 0, 0, cv.width, cv.height);
      cv.classList.add('is-on'); frEl.textContent = two(k + 1);
    }
    function ask() { if (near && !queued) { queued = true; raf(draw); } }
    new IntersectionObserver(function (en) { near = en[en.length - 1].isIntersecting; start(); ask(); }, { rootMargin: '100% 0px' }).observe(sec);
    onArm.push(start);
    W.addEventListener('scroll', ask, { passive: true });
    W.addEventListener('resize', ask);
  })();

  wake();
})();
