/* BLOCK theme. Plain JavaScript, no dependencies, nothing loaded from anywhere else.

   ┌─ SETTINGS: the only lines a build changes ───────────────────────────────┐ */

/* 1. Where the 3D room library is served. Nothing is fetched from it until a
      visitor presses "Turn it in 3D"; then ONE frame is loaded from here. */
var LIBRARY_BASE = '/rooms/';

/* 2. The enquiry form's Web3Forms access key.
      EMPTY (this demo) = the form makes NO network call and shows the sent
      state as a demonstration. Paste the studio's own key between the quotes
      to make it send. */
var FORM_KEY = '';

var FORM_ENDPOINT = 'https://api.web3forms.com/submit';
var FORM_SUBJECT = 'New enquiry from the website';

/* └──────────────────────────────────────────────────────────────────────────┘

   What is in here:
   1 colourways   2 phone menu   3 things that appear on scroll, parallax, progress
   4 hero switcher   5 the hero's line model   6 pointer: light, tilt, label
   7 drawing tabs   8 the 3D room slot   9 the enquiry form
   10 the band of names   11 the numbers                                       */

(function () {
  'use strict';
  var doc = document;
  var root = doc.documentElement;
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  function all(sel, el) { return Array.prototype.slice.call((el || doc).querySelectorAll(sel)); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  var onPalette = [];

  /* 1. Colourways ---------------------------------------------------------- */
  /* data-palette on <html> picks the token set in theme.css. ?palette=b in the
     address picks one too, and is remembered while the visitor moves between pages. */
  var PALETTES = ['a', 'b', 'c'];
  function setPalette(p, keep) {
    if (PALETTES.indexOf(p) < 0) return;
    root.setAttribute('data-palette', p);
    if (keep) { try { sessionStorage.setItem('block-palette', p); } catch (e) { /* private mode */ } }
    all('[data-set-palette]').forEach(function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-set-palette') === p ? 'true' : 'false');
    });
    onPalette.forEach(function (fn) { fn(); });
  }
  var asked = /[?&]palette=([abc])(&|$)/.exec(window.location.search);
  var saved = null;
  try { saved = sessionStorage.getItem('block-palette'); } catch (e) { /* private mode */ }
  setPalette(asked ? asked[1] : (saved || root.getAttribute('data-palette') || 'a'), !!asked);
  all('[data-set-palette]').forEach(function (b) {
    b.addEventListener('click', function () { setPalette(b.getAttribute('data-set-palette'), true); });
  });
  if (asked) {
    /* carry the choice to the other page even where storage is blocked (a sandboxed frame) */
    all('a[href^="index.html"], a[href^="project.html"]').forEach(function (a) {
      var h = a.getAttribute('href').split('#');
      a.setAttribute('href', h[0] + '?palette=' + asked[1] + (h[1] ? '#' + h[1] : ''));
    });
  }

  /* 2. Phone menu ---------------------------------------------------------- */
  var toggle = doc.querySelector('.bar__toggle');
  var nav = doc.getElementById('nav');
  if (toggle && nav) {
    var setMenu = function (open) {
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      nav.classList.toggle('is-open', open);
      root.style.overflow = open ? 'hidden' : '';
    };
    toggle.addEventListener('click', function () {
      setMenu(toggle.getAttribute('aria-expanded') !== 'true');
    });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    doc.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });
    window.matchMedia('(min-width: 900px)').addEventListener('change', function () { setMenu(false); });
  }

  /* 3. On scroll: things appear, photographs drift, the bar fills ---------- */
  var hasIO = 'IntersectionObserver' in window;
  var rv = all('[data-rv]');
  if (!calm && hasIO && rv.length) {
    /* .rv-on is what hides the waiting elements, so it is only set once the watcher exists */
    var seen = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.add('in');
        seen.unobserve(en.target);
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });
    root.classList.add('rv-on');
    rv.forEach(function (el) { seen.observe(el); });
    window.addEventListener('beforeprint', function () { rv.forEach(function (el) { el.classList.add('in'); }); });
  }

  var prog = doc.querySelector('.bar__prog');
  var drifting = [];
  if (!calm && hasIO) {
    var near = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var i = drifting.indexOf(en.target);
        if (en.isIntersecting && i < 0) drifting.push(en.target);
        if (!en.isIntersecting && i >= 0) drifting.splice(i, 1);
      });
      queue();
    }, { rootMargin: '10% 0px 10% 0px' });
    all('[data-par]').forEach(function (el) { near.observe(el); });
  }
  var queued = false;
  function frame() {
    queued = false;
    var vh = window.innerHeight;
    var max = root.scrollHeight - vh;
    if (prog) prog.style.setProperty('--p', max > 0 ? clamp(window.scrollY / max, 0, 1).toFixed(4) : 0);
    drifting.forEach(function (el) {
      var r = el.getBoundingClientRect();
      var c = (r.top + r.height / 2 - vh / 2) / (vh / 2 + r.height / 2);
      el.style.setProperty('--par', clamp(c, -1, 1).toFixed(3));
    });
  }
  function queue() { if (!queued) { queued = true; window.requestAnimationFrame(frame); } }
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue);
  queue();

  /* services light up as they pass the middle of a touch screen (a mouse lights them on hover) */
  if (!fine && hasIO) {
    var lit = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { en.target.classList.toggle('is-lit', en.isIntersecting); });
    }, { rootMargin: '-44% 0px -44% 0px' });
    all('.svc li').forEach(function (li) { lit.observe(li); });
  }

  /* 4. Hero switcher ------------------------------------------------------- */
  var hero = doc.querySelector('[data-hero]');
  var heroModel = null;
  if (hero) {
    var slides = all('.slide', hero);
    var nums = all('.switch__nums button', hero);
    var caps = all('.switch__cap', hero);
    var words = all('.say', hero);
    var at = 0, timer = null, stopped = calm, held = false;

    var hydrate = function (slide) {
      all('[data-srcset]', slide).forEach(function (el) { el.srcset = el.getAttribute('data-srcset'); el.removeAttribute('data-srcset'); });
      all('[data-src]', slide).forEach(function (el) { el.src = el.getAttribute('data-src'); el.removeAttribute('data-src'); });
    };
    var show = function (i) {
      if (i === at) return;
      var prev = slides[at], next = slides[i];
      hydrate(next);
      slides.forEach(function (s) { s.classList.remove('is-out', 'is-in'); });
      prev.classList.remove('is-on');
      prev.classList.add('is-out');
      next.classList.add('is-on');
      if (!calm) {
        next.classList.add('is-in');
        next.addEventListener('animationend', function done(e) {
          if (e.target !== next) return;
          next.removeEventListener('animationend', done);
          next.classList.remove('is-in');
          prev.classList.remove('is-out');
        });
      } else {
        prev.classList.remove('is-out');
      }
      nums.forEach(function (b, n) { b.setAttribute('aria-pressed', n === i ? 'true' : 'false'); });
      caps.forEach(function (c, n) { c.hidden = n !== i; });
      /* the headline: the word going out is crushed while the next one lands (theme.css, "letter mass") */
      words.forEach(function (w, n) { w.classList.toggle('is-on', n === i); w.classList.toggle('is-out', n === at && !calm); });
      at = i;
      if (heroModel) heroModel.to(i);
    };
    var pause = function () { clearInterval(timer); timer = null; hero.classList.remove('is-playing'); };
    var play = function () {
      pause();
      if (stopped || held || doc.hidden) return;
      void hero.offsetWidth;                       /* restart the timer line */
      hero.classList.add('is-playing');
      timer = setInterval(function () { show((at + 1) % slides.length); }, 6500);
    };
    var pick = function (i) { stopped = true; pause(); show(i); };

    nums.forEach(function (b, i) { b.addEventListener('click', function () { pick(i); }); });
    var sw = hero.querySelector('.switch');
    if (sw) {
      sw.addEventListener('pointerenter', function () { held = true; pause(); });
      sw.addEventListener('pointerleave', function () { held = false; play(); });
    }
    hero.addEventListener('focusin', function () { held = true; pause(); });
    hero.addEventListener('focusout', function () { held = false; play(); });
    doc.addEventListener('visibilitychange', function () { if (doc.hidden) pause(); else play(); });

    /* the other photographs load once the first screen is done */
    var warm = function () { slides.forEach(hydrate); play(); };
    if (doc.readyState === 'complete') setTimeout(warm, 600);
    else window.addEventListener('load', function () { setTimeout(warm, 600); });
  }

  /* 5. The hero's line model ---------------------------------------------- */
  /* Boxes on a slab, drawn as lines on one canvas. Each word of the headline carries
     its room in data-room: the room of that word's slide, from the room's own floor plan
     (written by the build): [slab, back wall, side wall, rug, then the largest pieces].
     Every room has the same number of boxes, so one slides into the next, walls and all,
     in time with the word. A box is [centre x, centre z, width, depth, height, lift];
     a room fits 10 by 8. Without data-room, the arrangements below are used. */
  var LAYOUTS = [
    /* living: a sofa and its return, a table on a rug, an armchair, a lamp */
    [[-1, -2.3, 4.4, 1.3, .9, 0], [-3.5, -.5, 1.3, 2.4, .9, 0], [-.6, .3, 2, 1.2, .45, 0], [-.8, .1, 5.6, 3.8, .05, 0], [2.7, .7, 1.3, 1.3, .9, 0], [3.9, -2.9, .6, .6, 2.3, 0], [.6, 3.1, 3.2, .5, .6, 0]],
    /* kitchens: a counter along the wall, wall units, a tall unit, an island, stools, a hood, a line of pendants */
    [[-.4, -3.2, 7.6, 1.2, .9, 0], [-1.6, -3.45, 5.2, .7, .75, 1.6], [-4.2, -1.2, 1.2, 2.2, 2.3, 0], [.4, .4, 4.2, 1.6, .92, 0], [.4, 1.75, 3.6, .5, .65, 0], [2.6, -3.3, 1.2, .9, .9, 1.9], [.4, .4, 3.4, .2, .1, 2.3]],
    /* bedrooms: a bed and its headboard, two bedside tables, a rug, a wardrobe, an armchair */
    [[-.6, -1.6, 3.2, 4.2, .55, 0], [-.6, -3.6, 3.6, .3, 1.3, 0], [-2.8, -3.2, .8, .7, .55, 0], [1.6, -3.2, .8, .7, .55, 0], [-.6, .3, 5.4, 3.6, .05, 0], [-4.2, .8, 1.1, 4.4, 2.4, 0], [3.2, 1.8, 1.3, 1.3, .8, 0]],
    /* offices: a long table, a screen, a credenza, a desk, a line of light */
    [[-.9, 0, 6, 1.8, .76, 0], [-.9, -3.55, 3.4, .16, 1.7, .9], [3.9, -.6, .8, 4, .8, 0], [-.9, 0, 7.4, 3.8, .05, 0], [2.6, 3, 2.3, 1, .76, 0], [-.9, 0, 5, .22, .1, 2.3], [-3.9, 3, 1.4, 1.4, .45, 0]]
  ];
  var SHELL = [[0, 0, 10, 8, .2, -.2], [0, -3.9, 10, .2, 3, 0], [-4.9, 0, .2, 8, 3, 0]];   /* slab, back wall, side wall */
  /* the rooms of the headline's words, or the built-in arrangements in the same shape */
  var ROOMS = all('.say[data-room]').map(function (w) {
    try { return JSON.parse(w.getAttribute('data-room')); } catch (e) { return null; }
  });
  if (!ROOMS.length || ROOMS.some(function (r) { return !r || r.length !== ROOMS[0].length; })) {
    ROOMS = LAYOUTS.map(function (l) { return SHELL.concat(l); });
  }

  function lineModel(canvas) {
    var ctx = canvas.getContext && canvas.getContext('2d');
    if (!ctx) return null;
    var host = canvas.parentNode;
    var W = 0, H = 0, dpr = 1, ink = '#000';
    var from = ROOMS[0], goal = ROOMS[0], t0 = -1e9, DUR = 1250;
    var px = 0, py = 0, tx = 0, ty = 0, running = false, visible = true, skip = false;

    function size() {
      var r = host.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = r.width; H = r.height;
      canvas.width = Math.max(1, Math.round(W * dpr));
      canvas.height = Math.max(1, Math.round(H * dpr));
    }
    function colour() { ink = window.getComputedStyle(host).color || '#000'; }

    function draw(now) {
      var k = clamp((now - t0) / DUR, 0, 1);
      k = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      px += (tx - px) * .06; py += (ty - py) * .06;
      var small = W < 560;
      var yaw = -.74 + (calm ? 0 : Math.sin(now / 5200) * .17) + px * .55;
      var pitch = .6 - py * .14;
      var s = small ? W * .05 : Math.min(W * .043, H * .041);
      var ox = W * (small ? .72 : .7), oy = H * (small ? .5 : .32);
      var cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
      function P(x, y, z) {
        var rx = x * cy - z * sy, rz = x * sy + z * cy;
        return [(ox + rx * s) * dpr, (oy + (rz * sp - y * cp) * s) * dpr];
      }
      function box(b, a, fill) {
        var x0 = b[0] - b[2] / 2, x1 = b[0] + b[2] / 2, z0 = b[1] - b[3] / 2, z1 = b[1] + b[3] / 2, y0 = b[5], y1 = b[5] + b[4];
        var c = [P(x0, y0, z0), P(x1, y0, z0), P(x1, y0, z1), P(x0, y0, z1), P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1)];
        if (fill) {
          ctx.globalAlpha = fill;
          ctx.beginPath(); ctx.moveTo(c[4][0], c[4][1]); ctx.lineTo(c[5][0], c[5][1]); ctx.lineTo(c[6][0], c[6][1]); ctx.lineTo(c[7][0], c[7][1]); ctx.closePath(); ctx.fill();
        }
        ctx.globalAlpha = a;
        ctx.beginPath();
        for (var i = 0; i < 4; i++) {
          var j = (i + 1) % 4;
          ctx.moveTo(c[i][0], c[i][1]); ctx.lineTo(c[j][0], c[j][1]);
          ctx.moveTo(c[i + 4][0], c[i + 4][1]); ctx.lineTo(c[j + 4][0], c[j + 4][1]);
          ctx.moveTo(c[i][0], c[i][1]); ctx.lineTo(c[i + 4][0], c[i + 4][1]);
        }
        ctx.stroke();
      }
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.strokeStyle = ink; ctx.fillStyle = ink; ctx.lineJoin = 'round';
      var soft = small ? .34 : 1;
      /* every box part-way between two rooms */
      var now3 = [];
      for (var n = 0; n < goal.length; n++) {
        var f = from[n], g = goal[n], b = [];
        for (var q = 0; q < 6; q++) b[q] = f[q] + (g[q] - f[q]) * k;
        now3.push(b);
      }

      /* the slab, ruled like a floor plan: ten by eight squares, whatever its size */
      var sw2 = now3[0][2] / 2, sd2 = now3[0][3] / 2;
      ctx.lineWidth = 1 * dpr; ctx.globalAlpha = .16 * soft;
      ctx.beginPath();
      for (var gx = 0; gx <= 10; gx++) { var xx = -sw2 + gx * sw2 / 5, a1 = P(xx, 0, -sd2), a2 = P(xx, 0, sd2); ctx.moveTo(a1[0], a1[1]); ctx.lineTo(a2[0], a2[1]); }
      for (var gz = 0; gz <= 8; gz++) { var zz = -sd2 + gz * sd2 / 4, b1 = P(-sw2, 0, zz), b2 = P(sw2, 0, zz); ctx.moveTo(b1[0], b1[1]); ctx.lineTo(b2[0], b2[1]); }
      ctx.stroke();
      ctx.lineWidth = 1.2 * dpr;
      box(now3[0], .5 * soft, 0);
      box(now3[1], .3 * soft, .035 * soft);
      box(now3[2], .3 * soft, .035 * soft);

      /* the rug and the pieces */
      ctx.lineWidth = 1.5 * dpr;
      for (var m = 3; m < now3.length; m++) box(now3[m], (m === 3 ? .5 : .92) * soft, (m === 3 ? .05 : .1) * soft);
      ctx.globalAlpha = 1;
      return k < 1;
    }

    function loop(now) {
      if (!running) return;
      skip = !skip;
      if (fine || !skip) draw(now);                /* half the frames on a phone */
      window.requestAnimationFrame(loop);
    }
    function start() {
      if (calm) { draw(1e9); return; }
      if (running || !visible || doc.hidden) return;
      running = true; window.requestAnimationFrame(loop);
    }
    function stop() { running = false; }

    size(); colour(); draw(0);
    if (hasIO) {
      new IntersectionObserver(function (en) { visible = en[0].isIntersecting; if (visible) start(); else stop(); }).observe(canvas);
    } else { start(); }
    doc.addEventListener('visibilitychange', function () { if (doc.hidden) stop(); else start(); });
    var again;
    window.addEventListener('resize', function () { clearTimeout(again); again = setTimeout(function () { size(); if (calm || !running) draw(1e9); }, 120); });
    onPalette.push(function () { colour(); if (calm || !running) draw(1e9); });
    if (fine && !calm) {
      host.addEventListener('pointermove', function (e) {
        var r = host.getBoundingClientRect();
        tx = (e.clientX - r.left) / r.width - .5; ty = (e.clientY - r.top) / r.height - .5;
      });
      host.addEventListener('pointerleave', function () { tx = 0; ty = 0; });
    }
    return {
      to: function (i) {
        var now = window.performance.now();
        var k = clamp((now - t0) / DUR, 0, 1);
        /* start from wherever the boxes are now */
        from = goal.map(function (g, n) { return g.map(function (v, q) { return from[n][q] + (v - from[n][q]) * k; }); });
        goal = ROOMS[i % ROOMS.length];
        t0 = calm ? -1e9 : now;
        if (calm) { from = goal; draw(1e9); }
      }
    };
  }
  var modelCanvas = doc.querySelector('[data-model]');
  if (modelCanvas) heroModel = lineModel(modelCanvas);

  /* 6. Pointer: a light on the colour blocks, a lean on photographs, a label - */
  if (fine && !calm) {
    /* the drawing grid shows where the pointer is */
    all('[data-spot]').forEach(function (el) {
      var raf = 0, x = 0, y = 0;
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        x = e.clientX - r.left; y = e.clientY - r.top;
        if (!raf) raf = window.requestAnimationFrame(function () {
          raf = 0; el.style.setProperty('--sx', x + 'px'); el.style.setProperty('--sy', y + 'px');
        });
      });
    });

    /* the big photographs lean away from the pointer */
    all('[data-drift]').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        el.style.setProperty('--dx', (((e.clientX - r.left) / r.width - .5) * -14).toFixed(1) + 'px');
        el.style.setProperty('--dy', (((e.clientY - r.top) / r.height - .5) * -10).toFixed(1) + 'px');
      });
      el.addEventListener('pointerleave', function () { el.style.setProperty('--dx', '0px'); el.style.setProperty('--dy', '0px'); });
    });

    /* project photographs tilt in 3D, with a light under the pointer */
    all('[data-tilt]').forEach(function (el) {
      var rx = 0, ry = 0, gx = 0, gy = 0, on = false, raf = 0;
      function step() {
        raf = 0;
        rx += (gx - rx) * .12; ry += (gy - ry) * .12;
        el.style.setProperty('--rx', rx.toFixed(2) + 'deg');
        el.style.setProperty('--ry', ry.toFixed(2) + 'deg');
        if (on || Math.abs(rx) > .02 || Math.abs(ry) > .02) raf = window.requestAnimationFrame(step);
      }
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        var nx = (e.clientX - r.left) / r.width, ny = (e.clientY - r.top) / r.height;
        gx = (ny - .5) * -5; gy = (nx - .5) * 6.5;
        el.style.setProperty('--gx', (nx * 100).toFixed(1) + '%');
        el.style.setProperty('--gy', (ny * 100).toFixed(1) + '%');
        if (!on) { on = true; el.classList.add('is-tilt'); }
        if (!raf) raf = window.requestAnimationFrame(step);
      });
      el.addEventListener('pointerleave', function () {
        on = false; gx = 0; gy = 0; el.classList.remove('is-tilt');
        if (!raf) raf = window.requestAnimationFrame(step);
      });
    });

    /* a block that follows the pointer over anything marked data-cur="View" */
    var marked = all('[data-cur]');
    if (marked.length) {
      var cur = doc.createElement('div');
      cur.className = 'cur'; cur.setAttribute('aria-hidden', 'true');
      doc.body.appendChild(cur);
      var cx = 0, cy = 0, craf = 0;
      doc.addEventListener('pointermove', function (e) {
        cx = e.clientX; cy = e.clientY;
        if (!craf) craf = window.requestAnimationFrame(function () {
          craf = 0; cur.style.setProperty('--cx', cx + 'px'); cur.style.setProperty('--cy', cy + 'px');
        });
      }, { passive: true });
      marked.forEach(function (el) {
        el.addEventListener('pointerenter', function () { cur.textContent = el.getAttribute('data-cur'); cur.classList.add('is-on'); });
        el.addEventListener('pointerleave', function () { cur.classList.remove('is-on'); });
      });
      window.addEventListener('scroll', function () { cur.classList.remove('is-on'); }, { passive: true });
    }
  }

  /* 7. Drawing beside room: tabs ------------------------------------------ */
  all('[data-pairs]').forEach(function (box) {
    var tabs = all('.tabs button', box);
    var pairs = all('.pair', box);
    if (!tabs.length) return;
    var choose = function (i, move) {
      tabs.forEach(function (t, n) {
        t.setAttribute('aria-selected', n === i ? 'true' : 'false');
        t.tabIndex = n === i ? 0 : -1;
      });
      pairs.forEach(function (p, n) {
        p.hidden = n !== i;
        p.classList.toggle('is-in', n === i && !!move);
      });
      if (move) tabs[i].focus();
    };
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { choose(i, true); });
      t.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight') { e.preventDefault(); choose((i + 1) % tabs.length, true); }
        if (e.key === 'ArrowLeft') { e.preventDefault(); choose((i + tabs.length - 1) % tabs.length, true); }
      });
    });
    choose(0, false);
  });

  /* 8. The 3D room slot ---------------------------------------------------- */
  /* The still shows until "Turn it in 3D" is pressed. Then ONE frame is loaded from
     the room library: LIBRARY_BASE + room-configurator/#room=…&look=…&embed=1
     (&looks=1 adds the library's own look switcher). Closing it removes the frame.
     On the stage element: data-room="bedroom"  data-look="jaipur"  data-looks="1". */
  all('[data-room]').forEach(function (stage) {
    var turn = stage.querySelector('.turn');
    var shut = stage.querySelector('.room__close');
    var live = stage.querySelector('.room__live');
    var state = stage.querySelector('.room__state');
    if (!turn || !shut || !live) return;
    var view = null, wait = 0;

    function address() {
      var h = 'room=' + encodeURIComponent(stage.getAttribute('data-room') || 'bedroom');
      var look = stage.getAttribute('data-look');
      if (look) h += '&look=' + encodeURIComponent(look);
      h += '&embed=1';
      if (stage.getAttribute('data-looks') === '1') h += '&looks=1';
      return LIBRARY_BASE + 'room-configurator/#' + h;
    }
    function say(t) { if (state) state.textContent = t; }
    function open() {
      if (view) return;
      stage.classList.add('is-live', 'is-loading');
      say('Loading the 3D room');
      view = doc.createElement('iframe');
      view.title = stage.getAttribute('data-title') || 'Live 3D room';
      view.setAttribute('allow', 'fullscreen');
      view.setAttribute('allowfullscreen', '');
      view.addEventListener('load', function () {
        clearTimeout(wait);
        stage.classList.remove('is-loading');
        stage.classList.add('is-ready');
        say('');
      });
      live.hidden = false;
      live.appendChild(view);
      view.src = address();
      shut.hidden = false;
      shut.focus();
      wait = setTimeout(function () {
        stage.classList.remove('is-loading');
        say('The 3D room is taking a while. Close it and try again.');
      }, 15000);
    }
    function close() {
      clearTimeout(wait);
      if (view) { view.remove(); view = null; }
      live.hidden = true;
      shut.hidden = true;
      stage.classList.remove('is-live', 'is-loading', 'is-ready');
      say('');
      turn.focus();
    }
    turn.addEventListener('click', open);
    shut.addEventListener('click', close);
    stage.addEventListener('keydown', function (e) { if (e.key === 'Escape' && view) close(); });
  });

  /* 9. The enquiry form ---------------------------------------------------- */
  /* Four short steps. Each answer fills a gap in the sentence beside the form.
     With FORM_KEY empty it never touches the network. */
  all('[data-enquiry]').forEach(function (form) {
    var steps = all('[data-step]', form);
    var cells = all('.enq__steps button', form);
    var back = form.querySelector('.enq__back');
    var next = form.querySelector('.enq__next');
    var nextT = next.querySelector('.btn__t');
    var fail = form.querySelector('.enq__fail');
    var done = form.querySelector('[data-done]');
    var brief = doc.querySelector('[data-brief]');
    var mail = brief && brief.querySelector('a[href^="mailto:"]');
    var slots = {};
    if (brief) all('[data-slot]', brief).forEach(function (s) { slots[s.getAttribute('data-slot')] = s; });
    var at = 0, reached = 0, busy = false, hop = 0;
    var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    var rules = {
      name: function (v) { return v.length >= 2 ? '' : 'Add your name, so I know who is writing.'; },
      email: function (v) {
        if (!v) return 'Add an email address, so I can reply.';
        return EMAIL.test(v) ? '' : 'That address looks incomplete. Check the part after the @.';
      },
      phone: function (v) { return !v || v.replace(/\D/g, '').length >= 7 ? '' : 'That number looks too short. Leave it empty if you prefer email.'; }
    };
    function val(name) { var el = form.elements[name]; return el && typeof el.value === 'string' ? el.value.trim() : ''; }

    /* the sentence */
    function fill(name) {
      var slot = slots[name];
      if (!slot) return;
      var c = form.querySelector('input[name="' + name + '"]:checked');
      var text = c ? c.getAttribute('data-say') : slot.getAttribute('data-empty');
      if (slot.textContent === text) return;
      slot.textContent = text;
      slot.classList.toggle('is-set', !!c);
      slot.classList.remove('is-new');
      if (c && !calm) { void slot.offsetWidth; slot.classList.add('is-new'); }
    }

    /* checks */
    function checkField(input, show) {
      var box = input.closest('[data-field]');
      if (!box || !rules[input.name]) return true;
      var msg = rules[input.name](input.value.trim());
      var err = box.querySelector('.err');
      if (msg && show) {
        err.textContent = msg; err.hidden = false;
        input.setAttribute('aria-invalid', 'true');
        box.classList.add('is-bad'); box.classList.remove('is-ok');
      } else if (!msg) {
        err.hidden = true; err.textContent = '';
        input.removeAttribute('aria-invalid');
        box.classList.remove('is-bad');
        box.classList.toggle('is-ok', !!input.value.trim());
      } else {
        box.classList.remove('is-ok');
      }
      return !msg;
    }
    function checkGroup(group, show) {
      var need = group.getAttribute('data-need');
      if (!need) return true;
      var name = group.getAttribute('data-group');
      var ok = !!form.querySelector('input[name="' + name + '"]:checked');
      var err = doc.getElementById('err-' + name);
      if (ok) { err.hidden = true; err.textContent = ''; group.classList.remove('is-bad'); }
      else if (show) { err.textContent = need; err.hidden = false; group.classList.add('is-bad'); }
      return ok;
    }
    function checkStep(i) {
      var first = null;
      all('[data-group]', steps[i]).forEach(function (g) { if (!checkGroup(g, true) && !first) first = g.querySelector('input'); });
      all('[data-field] input', steps[i]).forEach(function (inp) { if (!checkField(inp, true) && !first) first = inp; });
      return first;
    }

    /* moving between steps */
    function go(i, focus) {
      clearTimeout(hop);
      at = i; reached = Math.max(reached, i);
      steps.forEach(function (s, n) {
        s.classList.toggle('is-on', n === i);
        s.classList.toggle('is-past', n < i);
        s.classList.remove('is-shake');
      });
      cells.forEach(function (c, n) {
        if (n === i) c.setAttribute('aria-current', 'step'); else c.removeAttribute('aria-current');
        c.disabled = n > reached;
        c.classList.toggle('is-done', n !== i && n <= reached);
      });
      form.style.setProperty('--prog', ((i + 1) / steps.length).toFixed(3));
      back.hidden = i === 0;
      nextT.textContent = i === steps.length - 1 ? 'Send the brief' : 'Next';
      fail.hidden = true;
      if (focus) {
        var q = steps[i].querySelector('.step__q');
        if (q) q.focus({ preventScroll: true });
        var top = form.getBoundingClientRect().top;
        var bar = doc.querySelector('.bar');
        var under = bar ? bar.offsetHeight : 0;
        if (top < under) window.scrollTo({ top: window.scrollY + top - under, behavior: calm ? 'auto' : 'smooth' });
      }
    }

    /* sending */
    function finish(demo) {
      busy = false;
      next.removeAttribute('aria-busy');
      var who = val('name').split(/\s+/)[0];
      form.querySelector('[data-done-text]').textContent = 'Thank you' + (who ? ', ' + who : '') + '. I’ll read it and reply to ' + (val('email') || 'you') + '.';
      form.querySelector('[data-done-demo]').hidden = !demo;
      all('.enq__steps, .enq__body, .enq__nav', form).forEach(function (el) { el.setAttribute('inert', ''); });
      form.style.setProperty('--prog', 1);
      done.hidden = false;
      form.classList.add('is-sent');
      if (brief) {
        var by = brief.querySelector('[data-by]');
        if (by && val('name')) { by.textContent = '— ' + val('name'); by.hidden = false; }
      }
      done.querySelector('.done__h').focus({ preventScroll: true });
    }
    function send() {
      /* the honeypot: only a bot ticks it. Say thanks, send nothing. */
      if (form.elements.botcheck && form.elements.botcheck.checked) { finish(!FORM_KEY); return; }
      busy = true;
      next.setAttribute('aria-busy', 'true');
      nextT.textContent = 'Sending';
      if (!FORM_KEY) {
        /* DEMO: no key, so no network call at all. Show the sent state after a beat. */
        setTimeout(function () { finish(true); }, calm ? 0 : 900);
        return;
      }
      var body = {
        access_key: FORM_KEY, subject: FORM_SUBJECT, from_name: val('name'),
        name: val('name'), email: val('email'), phone: val('phone'),
        space: val('space'), work: val('kind'), help: val('help'), start: val('start'),
        size: val('size'), message: val('message'),
        brief: brief ? brief.querySelector('.brief__say').textContent.replace(/\s+/g, ' ').trim() : ''
      };
      window.fetch(FORM_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(body)
      }).then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (j) {
          if (!res.ok || j.success === false) throw new Error('not sent');
          finish(false);
        });
      }).catch(function () {
        busy = false;
        next.removeAttribute('aria-busy');
        nextT.textContent = 'Send the brief';
        fail.textContent = 'That did not send. Please try again in a moment';
        if (mail) {
          fail.appendChild(doc.createTextNode(', or write to '));
          var a = doc.createElement('a'); a.href = mail.getAttribute('href'); a.textContent = mail.textContent;
          fail.appendChild(a);
        }
        fail.appendChild(doc.createTextNode('.'));
        fail.hidden = false;
      });
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (busy) return;
      var bad = checkStep(at);
      if (bad) {
        if (!calm) { steps[at].classList.remove('is-shake'); void steps[at].offsetWidth; steps[at].classList.add('is-shake'); }
        bad.focus();
        return;
      }
      if (at < steps.length - 1) go(at + 1, true); else send();
    });
    back.addEventListener('click', function () { if (!busy && at > 0) go(at - 1, true); });
    cells.forEach(function (c, i) { c.addEventListener('click', function () { if (!busy && i <= reached && i !== at) go(i, true); }); });

    form.addEventListener('change', function (e) {
      var t = e.target;
      if (t.type !== 'radio') return;
      fill(t.name);
      var g = t.closest('[data-group]');
      if (g) checkGroup(g, false);
    });
    /* a tap or click on the first question carries straight on; arrow keys do not */
    form.addEventListener('click', function (e) {
      var t = e.target;
      if (t.type === 'radio' && t.name === 'space' && at === 0 && e.detail > 0) {
        clearTimeout(hop);
        hop = setTimeout(function () { if (at === 0 && !busy) go(1, true); }, 520);
      }
    });
    all('[data-field] input', form).forEach(function (inp) {
      inp.addEventListener('blur', function () { if (inp.value.trim() || inp.getAttribute('aria-invalid')) checkField(inp, true); });
      inp.addEventListener('input', function () { checkField(inp, inp.getAttribute('aria-invalid') === 'true'); });
    });

    form.querySelector('.enq__again').addEventListener('click', function () {
      form.reset();
      Object.keys(slots).forEach(fill);
      all('[data-field]', form).forEach(function (b) { b.classList.remove('is-ok', 'is-bad'); });
      all('.enq__steps, .enq__body, .enq__nav', form).forEach(function (el) { el.removeAttribute('inert'); });
      if (brief) { var by = brief.querySelector('[data-by]'); if (by) { by.hidden = true; by.textContent = ''; } }
      done.hidden = true;
      form.classList.remove('is-sent');
      reached = 0;
      go(0, true);
    });

    go(0, false);
  });

  /* Nothing below the hero moves before the visitor has scrolled once. */
  var scrolled = window.scrollY > 0, onScrolled = [];
  if (!scrolled) {
    window.addEventListener('scroll', function first() {
      window.removeEventListener('scroll', first);
      scrolled = true;
      onScrolled.forEach(function (fn) { fn(); });
    }, { passive: true });
  }

  /* 10. The band of names ------------------------------------------------- */
  /* theme.css runs it (and holds it on hover or focus); this only says when: after
     the first scroll, and while it is on screen. Its speed is set from its length. */
  all('[data-tick]').forEach(function (band) {
    if (calm || !hasIO) return;
    var run = band.querySelector('.tick__run'), set = band.querySelector('.tick__set');
    var seen = false;
    if (set) band.style.setProperty('--dur', Math.max(40, Math.round(set.offsetWidth / 95)) + 's');
    var go = function () { band.classList.toggle('is-run', seen && scrolled); };
    new IntersectionObserver(function (en) { seen = en[0].isIntersecting; go(); }).observe(band);
    onScrolled.push(go);
    doc.addEventListener('visibilitychange', function () { if (run) run.style.animationPlayState = doc.hidden ? 'paused' : ''; });
  });

  /* 11. The numbers ------------------------------------------------------- */
  /* True counts, written in the page by the build. They count up from 00 once, the
     first time the row is on screen after a scroll; with reduced motion they just stand. */
  all('[data-stats]').forEach(function (row) {
    if (calm || !hasIO) return;
    var cells = all('[data-count]', row);
    var pad = function (v) { return (v < 10 ? '0' : '') + v; };
    cells.forEach(function (c) { c.textContent = '00'; });
    var done = false, seen = false;
    var count = function () {
      if (done || !seen || !scrolled) return;
      done = true; watch.disconnect();
      var t0 = window.performance.now();
      cells.forEach(function (c, i) {
        var to = +c.getAttribute('data-count'), delay = i * 110, dur = 1100 + to * 6;
        (function tick(now) {
          var k = clamp((now - t0 - delay) / dur, 0, 1);
          c.textContent = pad(Math.round(to * (1 - Math.pow(1 - k, 4))));
          if (k < 1) window.requestAnimationFrame(tick);
          else c.parentNode.classList.add('is-landed');
        })(t0);
      });
    };
    var watch = new IntersectionObserver(function (en) { seen = en[0].isIntersecting; count(); }, { threshold: .35 });
    watch.observe(row);
    onScrolled.push(count);
  });
})();
