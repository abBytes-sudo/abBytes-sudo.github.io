/* The pooja room: an original design, 8 ft by 7 ft under a 9 ft 6 in ceiling with a tray, the prayer
   room of a builder floor. The mandir on the far wall: a raised step, drawers for the things of the
   puja, a stone ledge, a back-lit screen or halo in an arch, a canopy over it. Small lamp shelves
   either side, a high ventilator on the right, lit niches on the left, a pair of jaali doors open
   into the room behind you, a brass bell from the ceiling. No figures are drawn: the ledge holds a
   kalash, lamps, flowers and a bell. Four styles, one for each look.
   Built on js/kit.js, js/forms.js, js/fixtures.js and js/furniture.js. After any change here run:
   node tools/bake.js pooja        World: x west to east 0..96, z from the mandir wall 0..84. */
(function (host) {
  'use strict';
  var PI = Math.PI;
  var W = 96, L = 84, H = 114, HC = 104;

  var WALLS = {
    A: { len: W, o: [0, 0, 0], U: [1, 0, 0], N: [0, 0, 1] },          // the mandir
    B: { len: L, o: [W, 0, 0], U: [0, 0, 1], N: [-1, 0, 0] },         // the ventilator
    C: { len: W, o: [W, 0, L], U: [-1, 0, 0], N: [0, 0, -1] },        // the jaali doors
    D: { len: L, o: [0, 0, L], U: [0, 0, -1], N: [1, 0, 0] }          // the lit niches
  };
  var STYLES = ['marble', 'teak', 'sandstone', 'oak'];
  var TRAY = [18, 16, 78, 66];
  var DOWN = [[30, 8], [66, 8], [8, 42], [88, 42], [48, 76]];
  var SKIRT = { A: [[0, 16], [80, W]], B: [[0, L]], C: [[0, 26.4], [69.6, W]], D: [[0, L]] };
  var ARCH = { u0: 33, u1: 63, spring: 70 };

  function make(K, style) {
    var M = K.M, box = K.box, rbox = K.rbox, lathe = K.lathe, tube = K.tube, plane = K.plane, surf = K.surf, range = K.range,
        lerp = K.lerp, within = K.within, piece = K.piece, group = K.group;
    var glows = [];
    var glow = function (x, y, z, r, k, tag) { glows.push([x, y, z, r, k, tag || null]); };
    var archY = function (k) { var r = (ARCH.u1 - ARCH.u0) / 2; return ARCH.spring + r * Math.sqrt(Math.max(0, 1 - (2 * k - 1) * (2 * k - 1))); };

    /* ---------------- the jaali: a cut screen, its pattern per look ----------------
       in the current frame, from u0..u1 and y0..y1 at depth d, top(k) an arched top (k 0..1 across):
       'rings'   overlapping circles, a quatrefoil lattice (marble)
       'floral'  a square grid with a ring and a bud in each square (teak)
       'arches'  a fine grid of tall cells, each with a little arch (sandstone)
       'rods'    slim vertical rods (oak) */
    function jaali(kind, u0, y0, u1, y1, d, m, c, top) {
      var yt = function (u) { return top ? Math.min(y1, top(Math.min(1, Math.max(0, (u - u0) / (u1 - u0))))) : y1; };
      var bar = function (a, b, ya, yb, w) { rbox(a, ya, d, b, yb, d + .7, .12, m, 6); };
      var vbar = function (u, w) { var t = yt(u); if (t - y0 > .6) bar(u - w / 2, u + w / 2, y0, t, w); };
      var hbar = function (y, w) {                                  // across, as far as the arch allows
        var a = null, b = null;
        for (var i = 0; i <= 80; i++) { var u = lerp(u0, u1, i / 80); if (yt(u) >= y + w) { if (a === null) a = u; b = u; } }
        if (a !== null && b - a > .6) bar(a, b, y - w / 2, y + w / 2, w);
      };
      var ring = function (cx, cy, r, full) {
        if (cx - r < u0 - .01 || cx + r > u1 + .01 || cy - r < y0 - .01) return;
        if (cy + r > Math.min(yt(cx - r * .7), yt(cx + r * .7), yt(cx)) - .2) return;
        tube(function (s) { var a = s * 2 * PI; return [cx + r * Math.cos(a), cy + r * Math.sin(a), d + .35]; }, .26, full || 20, 4, m);
      };
      vbar(u0 + .4, .8); vbar(u1 - .4, .8); bar(u0, u1, y0, y0 + .8, .8);
      if (kind === 'rods') {
        for (var u = u0 + 2.2; u < u1 - 1.4; u += 2.2) tube(function (s) { return [u, lerp(y0 + .8, yt(u), s), d + .35]; }, .32, 2, 8, m);
        for (var y = y0 + 16; y < y1; y += 16) hbar(y, .6);
      } else if (kind === 'rings') {
        var r = c / 2;
        for (var i = 0; u0 + i * c <= u1 + .01; i++) for (var j = 0; y0 + j * c <= y1; j++) { ring(u0 + r + i * c, y0 + r + j * c, r); ring(u0 + i * c, y0 + j * c, r); }
      } else if (kind === 'floral') {
        for (var i = 1; u0 + i * c < u1 - .5; i++) vbar(u0 + i * c, .5);
        for (var j = 1; y0 + j * c < y1; j++) hbar(y0 + j * c, .5);
        for (var i = 0; u0 + i * c < u1 - .5; i++) for (var j = 0; y0 + j * c < y1; j++) {
          var cx = u0 + (i + .5) * c, cy = y0 + (j + .5) * c;
          if (cy + c / 2 > yt(cx) || cx + c / 2 > u1 + .01) continue;
          ring(cx, cy, c * .34, 16); K.ball(cx, cy, d + .5, c * .11, m, 8, .6);
        }
      } else {                                                      // arches
        var ch = c * 2;
        for (var i = 1; u0 + i * c < u1 - .5; i++) vbar(u0 + i * c, .45);
        for (var j = 1; y0 + j * ch < y1; j++) hbar(y0 + j * ch, .45);
        for (var i = 0; u0 + i * c < u1 - .5; i++) for (var j = 0; y0 + j * ch < y1; j++) (function (cx, cy) {
          var r = c / 2 - .3;
          if (cy + r > yt(cx) - .3 || cx + c / 2 > u1 + .01) return;
          tube(function (s) { var a = s * PI; return [cx + r * Math.cos(a), cy + r * Math.sin(a), d + .35]; }, .22, 12, 4, m);
        })(u0 + (i + .5) * c, y0 + (j + 1) * ch - c / 2 - .4);
      }
    }

    /* ---------------- the things of the puja ---------------- */
    /* a brass kalash: a round pot, mango leaves round its mouth, a coconut on top */
    function kalash(cx, cz, y, s) {
      lathe(cx, cz, [[0, y], [1.5 * s, y], [2.5 * s, y + .7 * s], [3.2 * s, y + 2.4 * s], [3 * s, y + 4.1 * s], [1.7 * s, y + 5.3 * s], [1.4 * s, y + 5.9 * s], [2.1 * s, y + 6.3 * s], [2, y + 6.7 * s], [0, y + 6.7 * s]], 36, M.metal, { step: 99 });
      for (var i = 0; i < 7; i++) (function (a) {
        var c = Math.cos(a), sn = Math.sin(a);
        surf(range(6), [0, 1], function (u, t) {
          var r = lerp(1.6, 4.4, u) * s, w = Math.sin(PI * u) * .9 * s * (t - .5) * 2;
          return [cx + r * c - w * sn, y + 6.6 * s + (1.4 - 1.9 * u * u) * s, cz + r * sn + w * c];
        }, M.leaf, { out: function () { return [0, 1, 0]; } });
      })(i * 2 * PI / 7 + .2);
      K.ball(cx, y + 8.1 * s, cz, 1.7 * s, M.bark, 14, 1.2);
    }
    /* a brass lamp on a stand, its flame lit */
    function diya(cx, cz, y, h) {
      lathe(cx, cz, [[0, y], [2.2, y], [2.2, y + .5], [1, y + 1.2], [.45, y + 2], [.4, y + h - 2.2], [.9, y + h - 1.6], [2.4, y + h - .8], [2.5, y + h], [.6, y + h - .5], [0, y + h - .4]], 28, M.metal, { step: 99 });
      lathe(cx + 1.4, cz, [[0, y + h - .1], [.3, y + h + .5], [.22, y + h + 1.2], [0, y + h + 2]], 10, M.bulb, { step: 99 });
      glow(cx + 1.4, y + h + 1, cz, 5, .22);
    }
    /* a small hand bell */
    function handBell(cx, cz, y) {
      lathe(cx, cz, [[0, y + .3], [2, y + .3], [1.9, y + 1], [1.3, y + 2.6], [1, y + 3.6], [.4, y + 4], [.35, y + 6.5], [.7, y + 7], [0, y + 7.6]], 24, M.metal, { step: 99 });
    }
    /* a temple bell hung from the ceiling on a chain */
    function hangingBell(cx, cz, ceil, y) {
      tube(function (s) { return [cx, lerp(y + 5, ceil, s), cz]; }, .18, 12, 5, M.metal);
      lathe(cx, cz, [[0, y + 5.6], [1, y + 5.3], [1.4, y + 4.4], [2.2, y + 2.2], [3.4, y + .4], [3.5, y], [3.2, y - .2], [2, y + 2], [0, y + 2.4]], 32, M.metal, { step: 99 });
      K.ball(cx, y - .8, cz, .7, M.metal, 10);
    }
    /* a string of marigolds sagging between two points */
    function garland(a, b, sag, n) {
      for (var i = 0; i <= n; i++) {
        var t = i / n, x = lerp(a[0], b[0], t), y = lerp(a[1], b[1], t) - sag * Math.sin(PI * t), z = lerp(a[2], b[2], t);
        K.ball(x, y, z, .95, i % 6 === 3 ? M.leaf : M.accent, 8);
      }
    }
    /* things on the ledge (top at y) */
    var halo = false;
    function ledgeThings(y) {
      piece('puja', 'none');
      K.reseed(5);
      kalash(48, 9, y, 1.15);
      diya(36, 11, y, 9); diya(60, 11, y, 9);
      K.dish(48, 15.5, y, 4.4, M.metal);
      [[46.6, 16], [49.2, 15], [48, 17.2]].forEach(function (p) { K.ball(p[0], y + 1.3, p[1], .9, M.accent, 8); });
      handBell(26, 13, y);
      K.bowl(70, 12, y, 2.6, 1.6, M.metal);
      K.reseed(61);
      for (var i = 0; i < 9; i++) { var a = K.rnd() * 2 * PI, r = 5 + K.rnd() * 4; K.ball(48 + r * Math.cos(a) * 1.6, y + .15, 16 + r * Math.sin(a) * .5, .55 + K.rnd() * .25, M.accent, 8, .3); }   // loose petals
      if (!halo) toran();
    }
    /* marigolds strung along the arch, with a drop either side */
    function toran() {
      var R = (ARCH.u1 - ARCH.u0) / 2 + 3.4, cx = (ARCH.u0 + ARCH.u1) / 2;
      for (var i = 0; i <= 34; i++) { var a = PI * i / 34; K.ball(cx + R * Math.cos(a), ARCH.spring + R * Math.sin(a), 3.6, 1.15, i % 5 === 2 ? M.leaf : M.accent, 9, .85); }
      [ARCH.u0 - 3.4, ARCH.u1 + 3.4].forEach(function (u) {
        for (var k = 1; k <= 8; k++) K.ball(u, ARCH.spring - k * 2.1, 3.6, k === 8 ? 1.5 : 1.1, k % 4 === 2 ? M.leaf : M.accent, 9, .85);
      });
    }

    /* ---------------- the mandir (world = wall A axes) ---------------- */
    function mandir(o) {
      piece('mandir');
      rbox(16, 0, 0, 80, 6, 24, .5, M.stone, 3);                                         // the step
      rbox(19, 6, 0, 77, 29.6, 18, .4, M.joinery, 4);
      K.fronts(19.5, 76.5, 6.6, 29.2, 18, 3, o.front || 'panel', M.joinery, { handleM: M.metal, knob: true });
      rbox(18, 29.6, -.2, 78, 31.6, 20, .4, M.stone, 2.5);                                // the ledge
      var top = 31.6, back = o.backM === undefined ? M.stone : o.backM;
      halo = !!o.halo;
      if (o.halo) {
        box(18, top, 0, 78, 100, 1.2, back, 3, 'z');
        K.flutes(18, 78, top, 100, 1.2, { pitch: 1.8, depth: .5, gap: .14, m: back });            // the fluted oak behind
        surf(range(64), [0, 1], function (s, t) { var a = s * 2 * PI, r = lerp(14.2, 15.6, t); return [48 + r * Math.cos(a), 64 + r * Math.sin(a), 1.9]; }, M.led, { n: function () { return [0, 0, 1]; } });
        surf(range(64), range(6), function (s, t) { var a = s * 2 * PI, r = 14 * t; return [48 + r * Math.cos(a), 64 + r * Math.sin(a), 2.6]; }, o.discM === undefined ? M.metal : o.discM, { n: function () { return [0, 0, 1]; } });
        tube(function (s) { var a = s * 2 * PI; return [48 + 14 * Math.cos(a), 64 + 14 * Math.sin(a), 2.6]; }, .35, 64, 6, M.metal);
        glow(48, 64, 3, 26, .05);
      } else {
        /* the back, with an arched opening glowing behind a screen */
        var U = range(30);
        box(18, top, 0, ARCH.u0, 100, 1.2, back, 3, 'z'); box(ARCH.u1, top, 0, 78, 100, 1.2, back, 3, 'z');
        surf(U, range(8), function (s, t) { var u = lerp(ARCH.u0, ARCH.u1, s); return [u, lerp(archY(s), 100, t), 1.2]; }, back, { n: function () { return [0, 0, 1]; } });
        surf(U, range(10), function (s, t) { var u = lerp(ARCH.u0, ARCH.u1, s); return [u, lerp(top, archY(s), t), .1]; }, M.onyx, { n: function () { return [0, 0, 1]; } });
        surf(U, [0, 1], function (s, t) { var u = lerp(ARCH.u0, ARCH.u1, s); return [u, archY(s), lerp(.1, 1.2, t)]; }, back, { out: function () { return [0, -1, 0]; } });
        [ARCH.u0, ARCH.u1].forEach(function (u, i) { plane([u, top, i ? 1.2 : .1], [0, ARCH.spring - top, 0], [0, 0, i ? -1.1 : 1.1], back, 3); });
        jaali(o.pattern || 'rings', ARCH.u0, top, ARCH.u1, 100, .3, o.screenM === undefined ? M.trim : o.screenM, o.cell || 4, archY);
        K.archBand({ u0: ARCH.u0 - 2.4, u1: ARCH.u1 + 2.4, spring: ARCH.spring, cusps: o.cusps || 0, cuspDepth: .08 }, 1.2, o.frameM === undefined ? M.metal : o.frameM, { w: 2.4, th: o.bandTh || 1 });
        if (o.bead) {                                                   // a round gold bead along the arch's inner edge
          var Rb = (ARCH.u1 - ARCH.u0) / 2 + .2, cb = (ARCH.u0 + ARCH.u1) / 2;
          tube(function (s) { var a = PI * s; return [cb + Rb * Math.cos(a), ARCH.spring + Rb * Math.sin(a), 2.3]; }, .45, 48, 8, M.metal);
          [ARCH.u0 - .2, ARCH.u1 + .2].forEach(function (u) { tube(function (s) { return [u, lerp(top, ARCH.spring, s), 2.3]; }, .45, 4, 8, M.metal); });
        }
        /* the focus: a lotus in brass on a stepped pedestal, behind the kalash */
        piece('pedestal');
        rbox(40, top, 1.3, 56, top + 6, 5.8, .3, o.pedM === undefined ? M.stone : o.pedM, 3);
        rbox(43, top + 6, 1.3, 53, top + 12, 5.2, .3, o.pedM === undefined ? M.stone : o.pedM, 3);
        lathe(48, 3.3, [[0, top + 12], [1.4, top + 12], [3.6, top + 13.6], [4.1, top + 15.4], [3, top + 15], [2, top + 16.6], [.9, top + 17.4], [0, top + 17.6]], 48, M.metal,
          { wave: function (th) { return 1 + .16 * Math.abs(Math.cos(th * 4)); }, step: 99 });
        glow(48, 62, 3, 24, .05);
      }
      [18, 74].forEach(function (u) { rbox(u, top, 0, u + 4, 100, 3.2, .3, o.pilasterM === undefined ? M.joinery : o.pilasterM, 4); });
      rbox(16, 100, -.2, 80, 104.5, 21, .6, M.joinery, 3);                                // the canopy
      box(17, 99.8, 1, 79, 100, 20, o.soffitM === undefined ? M.joinery : o.soffitM, 8, 'Y');
      lathe(48, 12, [[0, 99.75], [4.2, 99.75], [3.6, 99.3], [2.2, 98.9], [1, 98.4], [0, 98.2]], 32, M.metal, { wave: function (th) { return 1 + .12 * Math.abs(Math.cos(th * 4)); }, step: 99 });   // a lotus rose
      if (o.carved) for (var cx = 22; cx <= 74; cx += 6.5) within(K.frameOf([cx, 102.2, 21], [1, 0, 0], [0, 0, 1], [0, -1, 0]), function () {   // carved rosettes along the canopy
        lathe(0, 0, [[0, 0], [1.6, 0], [1.5, .45], [.9, .8], [0, .95]], 16, M.wood, { wave: function (th) { return 1 + .28 * Math.abs(Math.cos(th * 4)); }, step: 99 });
      });
      plane([20, 99.75, 3], [56, 0, 0], [0, 0, 1.2], M.led, 6);                           // a strip under it lights the ledge
      if (o.domes) [[30, 4.6], [48, 7.2], [66, 4.6]].forEach(function (q) {
        var x = q[0], r = q[1], y = 104.5;
        lathe(x, 10, [[0, y], [r + 1, y], [r + 1, y + .8], [r, y + 1.2], [r * .98, y + r * .45], [r * .74, y + r * .9], [r * .4, y + r * 1.2], [.6, y + r * 1.35], [0, y + r * 1.38]], 40, M.joinery,
          { wave: function (th) { return 1 + .04 * Math.abs(Math.cos(th * 8)); }, step: 99 });
        lathe(x, 10, [[0, y + r * 1.3], [.6, y + r * 1.35], [.9, y + r * 1.5], [.3, y + r * 1.75], [0, y + r * 1.9]], 16, M.metal, { step: 99 });
      });
      ledgeThings(top);
    }
    /* small lamp shelves either side of the mandir (wall A) */
    function sideShelves(m) {
      piece('shelves', 'none');
      [[3, 15], [81, 93]].forEach(function (q) {
        [44, 64].forEach(function (y, k) {
          rbox(q[0], y - 1.2, 0, q[1], y, 6, .3, m, 3);
          if (k === 1) diya((q[0] + q[1]) / 2, 3.2, y, 5);
          else K.bowl((q[0] + q[1]) / 2, 3.2, y, 2.4, 1.4, M.metal);
        });
      });
    }
    /* a jaali door leaf hinged at h (world), w wide, opened by angle a into the room; dir 1 runs east, -1 west */
    function leaf(h, w, a, dir, o) {
      var X = [dir * Math.cos(a), 0, -Math.sin(a)], Z = [-X[2], 0, X[0]];                // X cross up: the frame stays right-handed
      within(K.frameOf(h, X, [0, 1, 0], Z), function () {
        var m = o.m, t = 1.6;
        rbox(0, 0, -t / 2, 2, 84, t / 2, .25, m, 5); rbox(w - 2, 0, -t / 2, w, 84, t / 2, .25, m, 5);
        rbox(2, 0, -t / 2, w - 2, 3, t / 2, .25, m, 5); rbox(2, 81, -t / 2, w - 2, 84, t / 2, .25, m, 5);
        rbox(2, 28, -t / 2, w - 2, 30, t / 2, .25, m, 5);
        rbox(2, 3, -.4, w - 2, 28, .4, .2, m, 5);
        K.panel(3.4, 5, w - 3.4, 26, m, .4, [[0, 0], [0, .2], [.4, .35], [.8, .35], [1.1, .1], [1.1, 0]]);
        jaali(o.pattern || 'rings', 2, 30, w - 2, 81, -.35, o.screenM === undefined ? m : o.screenM, o.cell || 3.5);
        rbox(w - 3.6, 40, t / 2, w - 2.6, 50, t / 2 + .6, .3, M.metal, 3);
      });
    }
    function doors(o) {
      piece('doors');
      var a = PI - .05;                                             // folded back flat against the wall
      leaf([30, 0, L - 2], 18, a, 1, o);
      leaf([66, 0, L - 2], 18, a, -1, o);
    }
    function urli(cx, cz) {
      piece('urli', 'round');
      lathe(cx, cz, [[0, 0], [3.4, 0], [3.6, .6], [2.4, 1.2], [6, 2], [9.4, 4.4], [10.4, 6.6], [10.6, 7], [10, 7.1], [9.6, 6.6], [8.6, 4.6], [5, 3], [0, 2.8]], 48, M.metal, { step: 99 });
      plane([cx - 8.6, 5.2, cz + 8.6], [17.2, 0, 0], [0, 0, -17.2], M.screen, 4);
      K.reseed(77);
      for (var i = 0; i < 9; i++) { var a = K.rnd() * 2 * PI, r = 2 + K.rnd() * 5.6; K.ball(cx + r * Math.cos(a), 5.5, cz + r * Math.sin(a), 1 + K.rnd() * .4, i % 3 ? M.accent : M.linen, 10, .55); }
    }
    /* a low bench with a cushion under the window (wall B) */
    function bench(m) {
      piece('bench');
      within(K.wallFrame(WALLS.B), function () {
        rbox(24, 3, 0, 60, 15, 13, .5, m, 4); box(25, 0, 1, 59, 3, 11, M.black, 8, 'zY');
        K.soft(24.6, 15, .6, 59.4, 18.6, 12.4, 1.4, M.linen, { crown: 1, seed: 4 });
        K.pillow(52, 19, 3, 7, 6, 2.4, 1, M.accent, -.2);
      });
    }
    /* a lamp in one niche and a bell in the other (wall D), and marigolds over the door (wall C) */
    function nicheThings() {
      piece('niche-things', 'none');
      within(K.wallFrame(WALLS.D), function () { diya(26.6, 2.2, 36, 7); handBell(56, 2.2, 36); K.bowl(60, 2.4, 36, 1.8, 1, M.metal); });
      within(K.wallFrame(WALLS.C), function () { garland([29, 90, 1.6], [67, 90, 1.6], 4, 26); });
    }
    function niches(m, o) {
      K.nicheWall(14, 70, H - 10, 4, m, [
        { u0: 20, u1: 36, y0: 36, spring: 64, cusps: o.cusps || 0, cuspDepth: .1, lit: true, shelves: [], backM: o.backM, edgeM: o.edgeM },
        { u0: 48, u1: 64, y0: 36, spring: 64, cusps: o.cusps || 0, cuspDepth: .1, lit: true, shelves: [], backM: o.backM, edgeM: o.edgeM }
      ], {});
    }

    /* ================= the four styles ================= */
    var ST = {};
    /* ---- white marble and gold: marble slabs all round, a white jaali glowing in a gold arch ---- */
    ST.marble = {
      bands: function () { return [[0, HC, M.tile]]; },
      cornice: false,
      D: function () { niches(M.tile, { edgeM: M.metal }); },
      furnish: function () {
        mandir({ front: 'panel', backM: M.tile, screenM: M.trim, frameM: M.metal, pilasterM: M.joinery, pattern: 'rings', cell: 4, bead: true, soffitM: M.joinery });
        sideShelves(M.stone);
        doors({ m: M.joinery, pattern: 'rings', cell: 3.6 });
        bench(M.joinery); nicheThings();
        /* a gold line inlaid in the marble floor */
        piece('inlay', 'none');
        [[6, 6, 90, 6.7], [6, 77.3, 90, 78], [6, 6, 6.7, 78], [89.3, 6, 90, 78]].forEach(function (q) { plane([q[0], .03, q[1]], [0, 0, q[3] - q[1]], [q[2] - q[0], 0, 0], M.metal, 6); });
        urli(62, 64);
        piece('rug', 'rug'); K.rug(32, 30, 64, 52, false);
      },
      niche: true
    };
    /* ---- carved teak: teak panelling, a teak mandir with three domes, a teak jaali ---- */
    ST.teak = {
      bands: function () { return [[0, HC, M.paint]]; },
      cornice: K.CORNICE,
      A: function () { K.panels(2, 14, 8, 96, 1, 0, M.feature); K.panels(82, 94, 8, 96, 1, 0, M.feature); },
      B: function () { K.panels(6, 78, 8, 40, 3, 4, M.feature); },
      D: function () { niches(M.paint, { cusps: 0, backM: M.feature, edgeM: M.wood }); },
      furnish: function () {
        mandir({ front: 'panel', backM: M.feature, screenM: M.wood, frameM: M.wood, pilasterM: M.wood, domes: true, pattern: 'floral', cell: 6, carved: true, pedM: M.wood, soffitM: M.wood });
        sideShelves(M.wood);
        doors({ m: M.wood, pattern: 'floral', cell: 4.6 });
        bench(M.wood); nicheThings();
        urli(62, 64);
        piece('rug', 'rug'); K.rug(32, 30, 64, 52, false);
      }
    };
    /* ---- sandstone jaali: honed sandstone, a cusped arch with a stone screen, brass ---- */
    ST.sandstone = {
      bands: function () { return [[0, HC, M.tile]]; },
      cornice: false,
      D: function () { niches(M.tile, { cusps: 7, backM: M.tile2 }); },
      furnish: function () {
        mandir({ front: 'flute', backM: M.tile, screenM: M.stone, frameM: M.stone, pilasterM: M.stone, cusps: 7, pattern: 'arches', cell: 3, bandTh: 2.6, soffitM: M.stone });
        sideShelves(M.stone);
        doors({ m: M.wood, pattern: 'arches', cell: 3.2 });
        bench(M.wood); nicheThings();
        urli(62, 64);
        piece('rug', 'rug'); K.rug(32, 30, 64, 52, false);
      }
    };
    /* ---- fluted oak and brass: a fluted oak wall, a floating oak mandir, a brass disc on a halo ---- */
    ST.oak = {
      bands: function () { return [[0, HC, M.paint]]; },
      cornice: false,
      A: function () { K.flutes(16, 80, 0, HC, 0, { pitch: 1.8, depth: .5, gap: .14, m: M.feature }); },
      B: function () { K.flutes(0, L, 0, 56, 0, { pitch: 1.8, depth: .45, gap: .14, m: M.feature }); K.rail(0, L, 56, M.feature); },
      C: function () { [[0, 26.4], [69.6, W]].forEach(function (q) { K.flutes(q[0], q[1], 0, 56, 0, { pitch: 1.8, depth: .45, gap: .14, m: M.feature }); K.rail(q[0], q[1], 56, M.feature); }); },
      D: function () { niches(M.paint, { backM: M.feature }); },
      furnish: function () {
        mandir({ front: 'flute', backM: M.feature, halo: true, discM: M.stone, pilasterM: M.joinery, soffitM: M.joinery });
        sideShelves(M.joinery);
        doors({ m: M.joinery, pattern: 'rods', screenM: M.metal });
        bench(M.joinery); nicheThings();
        urli(62, 64);
        piece('rug', 'rug'); K.rug(32, 30, 64, 52, false);
      }
    };

    var S = ST[style] || ST[STYLES[0]];

    K.walls(spec, function (k) {
      piece('wall', 'none');
      if (k === 'B') {
        K.windowAt(30, 54, 66, 92, 1);
        jaali({ marble: 'rings', teak: 'floral', sandstone: 'arches', oak: 'rods' }[style] || 'rings', 30, 66, 54, 92, 1.8, style === 'oak' ? M.metal : M.trim, { marble: 3.4, teak: 4.4, sandstone: 3, oak: 0 }[style] || 3.4);
      }
      if (S[k]) S[k]();
    }, { skirt: SKIRT, cornice: S.cornice, bands: S.bands });

    K.floor(W, L, 2);
    group('furn');
    S.furnish();

    /* ---------------- ceiling ---------------- */
    K.ceiling(W, L, H, HC, TRAY, DOWN);
    /* each look's own tray: a gold frame and rose round the bell, teak beams, a sandstone panel, oak slats */
    var bellCut = [[48, 44, 1.2]];
    ({ marble: function () { K.ceilingDetail('frame', W, L, H, { rect: [23, 21, 73, 61], m: M.metal, at: [48, 44], r: 7 }); },
       teak: function () { K.ceilingDetail('beams', W, L, H, { n: 2, along: 'z', rect: [TRAY[0], TRAY[1] + .3, TRAY[2], TRAY[3] - .3], w: 4.5, d: 4.5, m: M.wood }); },
       sandstone: function () { K.ceilingDetail('panel', W, L, H, { rect: [24, 22, 72, 60], m: M.tile2, frameM: M.stone, downs: bellCut }); },
       oak: function () { K.ceilingDetail('slats', W, L, H, { area: [22, 20, 74, 62], w: 2, gap: 1.6, m: M.feature, downs: bellCut }); } }[style] || function () {})();
    group('furn');
    piece('light', 'none');
    hangingBell(48, 44, H, 78);
    DOWN.forEach(function (p) { glows.push([p[0], HC - .5, p[1], 4.5, .3, 'ceil']); });
    return { rug: [32, 30, 64, 52], glows: glows };
  }

  var spec = {
    id: 'pooja', name: 'Pooja room', WALLS: WALLS, size: [W, L], H: H, Hc: HC, make: make, styles: STYLES,
    openings: [{ wall: 'B', u: [30, 54], kind: 'window' }, { wall: 'C', u: [30, 66], kind: 'door' }],
    skirt: SKIRT,
    through: ['daylight'],                                   // the sky comes in through the jaali
    emit: { onyx: [.5, .38, .2], daylight: [2.1, 2.2, 2.4] },
    softboxes: [
      [[.20, .205, .215], [16, HC - 3, 14], [64, 0, 0], [0, 0, 56], [0, -1, 0]],
      [[.12, .123, .128], [W / 2 - 20, 30, L - 2], [40, 0, 0], [0, 54, 0], [0, 0, -1]],
      /* the sun: in the jaali window, a narrow beam falling across the floor towards the mandir */
      [[1.3, 1.2, 1.0], [W - 1.5, 66.5, 30.5], [0, 0, 23], [0, 25, 0], [-.55, -.835, 0], 80]
    ],
    view: {
      exposure: 1.4, balance: [1.0, .985, .965],
      start: { yaw: -26, pitch: 38 }, centre: [48, 34, 42],
      entry: [48, 74], look: [48, 52, 0],
      env: [48, 54, 42], rug: [32, 30, 64, 52],
      glows: []
    }
  };

  spec.ui = {
    tab: 'Pooja', title: 'Pooja room',
    blurb: 'An 8 by 7 ft prayer room: a mandir with a back-lit screen and drawers, lamp shelves, lit niches, a pair of jaali doors and a bell.',
    strip: [['walls', 1.4], ['joinery', 1], ['stone', 1], ['fittings', .6], ['flowers', .5]],
    parts: [
      { id: 'walls', name: 'Walls', note: 'Stone, marble or paint on the walls', opts: [
        ['statuario', 'White marble', ['#eeede9', '#9a978f'], { tile: '#eeede9', tileA: [0, [24, 48, .08, 0], '#9a978f'], paint: '#efebe3' }],
        ['sandstone', 'Sandstone', ['#d8b99a', '#c09b78'], { tile: '#d8b99a', tileA: [1, [36, 18, .08, 0], '#c09b78'], paint: '#e6d2bd' }],
        ['ivory', 'Ivory paint', '#efe8da', { paint: '#efe8da', tile: '#efe8da', tileA: [1, [48, 24, .05, 0], '#e2d9c7'] }],
        ['saffron', 'Soft saffron', '#ecd3a8', { paint: '#ecd3a8', tile: '#ecd3a8', tileA: [1, [48, 24, .05, 0], '#dcc194'] }],
        ['white', 'Soft white', '#efede8', { paint: '#efede8', tile: '#efede8', tileA: [1, [48, 24, .05, 0], '#e4e1da'] }]
      ] },
      { id: 'feature', name: 'Panelling', note: 'The wood behind the mandir and in the niches', opts: [
        ['teak', 'Teak', '#8a6440', { feature: '#8a6440', featureGrain: 1 }],
        ['oak', 'Oak', '#b48d5f', { feature: '#b48d5f', featureGrain: 1 }],
        ['walnut', 'Walnut', '#5e402c', { feature: '#5e402c', featureGrain: 1 }],
        ['ivory', 'Ivory', '#ece5d6', { feature: '#ece5d6', featureGrain: 0 }]
      ] },
      { id: 'joinery', name: 'Mandir and doors', note: 'The drawers, the canopy and the doors', opts: [
        ['ivory', 'Ivory lacquer', '#ece6d9', { joinery: '#ece6d9', joineryGrain: 0 }],
        ['teak', 'Teak', '#8a6440', { joinery: '#8a6440', joineryGrain: 1, wood: '#8a6440' }],
        ['oak', 'Oak', '#b08a5c', { joinery: '#b08a5c', joineryGrain: 1, wood: '#b08a5c' }],
        ['walnut', 'Walnut', '#5c3d29', { joinery: '#5c3d29', joineryGrain: 1, wood: '#5c3d29' }],
        ['sandal', 'Sandal', '#c9a77f', { joinery: '#c9a77f', joineryGrain: .6, wood: '#c9a77f' }]
      ] },
      { id: 'stone', name: 'Ledge and step', note: 'The ledge, the step and the stone screen', opts: [
        ['statuario', 'White marble', ['#ecebe6', '#8e8b86'], { stone: '#ecebe6', vein: '#8e8b86' }],
        ['sandstone', 'Sandstone', ['#d1ae8d', '#b38f6c'], { stone: '#d1ae8d', vein: '#b38f6c' }],
        ['botticino', 'Beige marble', ['#dccbb0', '#a8916f'], { stone: '#dccbb0', vein: '#a8916f' }],
        ['verde', 'Green marble', ['#25392f', '#b8c3b2'], { stone: '#25392f', vein: '#b8c3b2' }],
        ['nero', 'Black marble', ['#232221', '#d6d2ca'], { stone: '#232221', vein: '#d6d2ca' }]
      ] },
      { id: 'floor', name: 'Floor', note: 'Marble or stone', opts: [
        ['statuario', 'White marble', ['#e8e6e1', '#98948d'], { floor: '#e8e6e1', floorB: '#98948d', floorKind: 0 }],
        ['botticino', 'Beige marble', ['#ddd0ba', '#ad9878'], { floor: '#ddd0ba', floorB: '#ad9878', floorKind: 0 }],
        ['sandstone', 'Sandstone tiles', ['#cfae8e', '#b8946f'], { floor: '#cfae8e', floorB: '#b8946f', floorKind: 2 }],
        ['terrazzo', 'Terrazzo', ['#e2dcd1', '#a8927a'], { floor: '#e2dcd1', floorB: '#a8927a', floorKind: 4 }]
      ] },
      { id: 'fittings', name: 'Brass', note: 'The lamps, the kalash, the bell, the frame', opts: [
        ['gold', 'Bright brass', '#c39a52', { metal: [.56, .40, .17], rough: 1.2 }],
        ['antique', 'Antique brass', '#8f7445', { metal: [.34, .24, .11], rough: 1.8 }],
        ['copper', 'Copper', '#a8643e', { metal: [.45, .21, .11], rough: 1.6 }],
        ['silver', 'Silver', '#c9cacc', { metal: [.62, .62, .64], rough: .8 }]
      ] },
      { id: 'flowers', name: 'Flowers', note: 'The marigolds, the urli and the mat', opts: [
        ['marigold', 'Marigold', '#e08a2a', { accent: '#e08a2a', rug: ['#b5482f', '#7a2a22', '#e2b35c', 1] }],
        ['rose', 'Rose', '#c4475a', { accent: '#c4475a', rug: ['#8e2f3c', '#5a1e27', '#d9a35b', 1] }],
        ['jasmine', 'Jasmine', '#f1ece0', { accent: '#f1ece0', rug: ['#d9cfbe', '#a49379', '#f1ece0', 0] }],
        ['yellow', 'Yellow', '#e6b93a', { accent: '#e6b93a', rug: ['#c99a3a', '#7d5a22', '#efd9a0', 2] }]
      ] },
      { id: 'light', name: 'Lamp light', note: 'The colour of the glow, the downlights and the cove', opts: [
        ['warm', 'Warm', '#f2c98c', { light: 'warm' }],
        ['neutral', 'Neutral', '#f4dcb6', { light: 'neutral' }]
      ] }
    ],
    looks: [
      { id: 'marble', name: 'White marble & gold', line: 'Marble all round, a white jaali in a gold arch',
        set: { walls: 'statuario', feature: 'ivory', joinery: 'ivory', stone: 'statuario', floor: 'statuario', fittings: 'gold', flowers: 'marigold', light: 'warm' },
        extra: { trim: '#f4f1ea', linen: '#f2eee6', ceramic: '#ebe5d9', pot: '#c98a55', wood: '#8a6440', tile: '#f1ece2', tile2: '#e9e5dc', onyx: '#f6eedd', mix: [1.45, .45], night: { day: .012, lamps: 2.7, exposure: 1.12 }, exposure: 1.04 } },
      { id: 'teak', name: 'Carved teak', line: 'Teak panels, three domes, a teak jaali',
        set: { walls: 'ivory', feature: 'teak', joinery: 'teak', stone: 'botticino', floor: 'botticino', fittings: 'antique', flowers: 'yellow', light: 'warm' },
        extra: { trim: '#f0e9dc', linen: '#efe7d9', ceramic: '#e6dccb', pot: '#a8674a', onyx: '#f3dfb8', mix: [1.45, .45], night: { day: .012, lamps: 2.7, exposure: 1.12 }, exposure: 1.08 } },
      { id: 'sandstone', name: 'Sandstone jaali', line: 'Honed sandstone, a cusped arch, a stone screen',
        set: { walls: 'sandstone', feature: 'teak', joinery: 'sandal', stone: 'sandstone', floor: 'sandstone', fittings: 'antique', flowers: 'rose', light: 'warm' },
        extra: { trim: '#efe3d3', linen: '#efe5d6', ceramic: '#e7d8c4', pot: '#a8674a', tile2: '#b8916c', stone: '#e7d4bd', vein: '#c7a887', onyx: '#f3dcb5', mix: [1.45, .45], night: { day: .012, lamps: 2.7, exposure: 1.12 }, exposure: 1.06 } },
      { id: 'oak', name: 'Fluted oak & brass', line: 'A fluted oak wall, a brass disc on a halo, terrazzo',
        set: { walls: 'white', feature: 'oak', joinery: 'oak', stone: 'botticino', floor: 'terrazzo', fittings: 'gold', flowers: 'jasmine', light: 'warm' },
        extra: { trim: '#f0eee9', linen: '#efebe3', ceramic: '#ebe6dd', pot: '#c98a55', onyx: '#f4e6cc', mix: [1.45, .45], night: { day: .012, lamps: 2.7, exposure: 1.12 }, exposure: 1.04 } }
    ]
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = spec;
  else (host.Rooms = host.Rooms || {}).pooja = spec;
})(this);
