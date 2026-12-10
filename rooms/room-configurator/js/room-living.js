/* The living room: an original design, 20 ft by 16 ft with a 9 ft 4 in ceiling border and a
   10 ft tray. Built on js/kit.js and js/forms.js: sizes in inches, walls in their own axes (u along
   the wall as you face it, y up, d into the room). The room has seven styles, one for each look:
   the shell, the window, the door and the mirror's place stay; the wall treatments and the furniture
   are each style's own. After any change here run:  node tools/bake.js living
   World: x west to east 0..240, z from the media wall 0..192. */
(function (host) {
  'use strict';
  var PI = Math.PI;
  var W = 240, L = 192, H = 120, HC = 112;

  var WALLS = {
    A: { len: W, o: [0, 0, 0], U: [1, 0, 0], N: [0, 0, 1] },          // the media wall
    B: { len: L, o: [W, 0, 0], U: [0, 0, 1], N: [-1, 0, 0] },         // the window
    C: { len: W, o: [W, 0, L], U: [-1, 0, 0], N: [0, 0, -1] },        // behind the sofa
    D: { len: L, o: [0, 0, L], U: [0, 0, -1], N: [1, 0, 0] }          // the door, the console and its mirror
  };
  var MIRROR = { c: [1.5, 61, 54], r: 16.5 };
  var DOWN = [[44, 12], [120, 12], [196, 12], [60, 180], [180, 180], [14, 60], [14, 132], [226, 60], [226, 132]];
  var STYLES = ['marble-brass', 'walnut', 'ivory-classic', 'jaipur', 'japandi', 'monochrome', 'terracotta'];

  function make(K, style) {
    var M = K.M, box = K.box, rbox = K.rbox, lathe = K.lathe, tube = K.tube, plane = K.plane, surf = K.surf, range = K.range,
        lerp = K.lerp, within = K.within, facing = K.facing, piece = K.piece, group = K.group;
    var glows = [[226, 54, 88, 64, .07, 'B']];
    var glow = function (x, y, z, r, k, tag) { glows.push([x, y, z, r, k, tag || null]); };
    var south = function (x, z) { return facing([x, 0, z], [0, 0, -1]); };      // a seat with its back to the south wall
    var east = function (x, z) { return facing([x, 0, z], [1, 0, 0]); }, west = function (x, z) { return facing([x, 0, z], [-1, 0, 0]); };

    /* ---- things every style has, in its own place ---- */
    function tv(d) { rbox(87, 41, d, 153, 78.5, d + 1.1, .18, M.black, 6); plane([87.32, 41.32, d + 1.13], [65.36, 0, 0], [0, 36.86, 0], M.screen, 8); }
    function sconces(us, y, d) { us.forEach(function (u) { within(K.frameOf([0, 0, d || 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]), function () { K.sconce(u, y); }); glow(W - u, y - 4, L - 5.2 - (d || 0), 6, .16, 'C'); }); }
    function westConsole(o) {                               // the console under the mirror, against the west wall
      o = o || {};
      piece('console');
      var top = o.topM === undefined ? M.wood : o.topM, lm = o.legM === undefined ? M.metal : o.legM, h = 30;
      if (o.kind === 'chest') {
        rbox(.5, 4, 28, 16, h - 1.4, 80, .5, M.wood, 5); rbox(.3, h - 1.4, 27.4, 16.6, h, 80.6, .3, top, 5);
        K.legs([[2.2, 30], [14.4, 30], [2.2, 78], [14.4, 78]], 4, o.legs || 'bun', M.wood, 1.6);
        [41, 54, 67].forEach(function (z, i) { if (i !== 1) box(16.02, 6, z - .12, 16.1, h - 3, z + .12, M.black, 8, 'X'); });
        [34.5, 47.5, 60.5, 73.5].forEach(function (z) { K.ball(16.6, 18, z, .7, M.metal, 8); });
        if (o.inlay) [[30, 39], [43, 52], [56, 65], [69, 78]].forEach(function (q) {
          [[8, 8.4], [25.6, 26]].forEach(function (y) { box(16.02, y[0], q[0], 16.12, y[1], q[1], M.metal, 8, 'x'); });
          [[q[0], q[0] + .4], [q[1] - .4, q[1]]].forEach(function (z) { box(16.02, 8, z[0], 16.12, 26, z[1], M.metal, 8, 'x'); });
        });
      } else if (o.kind === 'block') {
        rbox(.5, 0, 30, 15, h, 78, .4, top, 5); box(.4, 0, 29.6, 15.4, .8, 78.4, M.metal, 8, 'y');
      } else if (o.kind === 'shelf') {
        rbox(.4, h - 2.2, 26, 15, h, 82, .3, top, 5);
        [[.4, 26], [.4, 79.6]].forEach(function (p) { rbox(p[0], 0, p[1], p[0] + 14.6, h - 2.2, p[1] + 2.4, .3, top, 6); });
        rbox(.4, 9, 28.4, 15, 10.6, 79.6, .2, top, 6);
      } else {
        rbox(.5, h - 1.6, 26, 15.5, h, 82, .4, top, 4);
        [[2, 28], [14, 28], [2, 80], [14, 80]].forEach(function (p) { box(p[0] - .6, 0, p[1] - .6, p[0] + .6, h - 1.6, p[1] + .6, lm, 8, 'Y'); });
        box(1.4, 8, 27.4, 14.6, 9, 80.6, lm, 6);
      }
      K.reseed(51);
      K.bush(8, 38, h, 4, 6.5, 20, 16, 5, M.ceramic);
      K.bookStack(8, h, 64, 3, 10, 7, 1.5); K.bowl(8, 73, h, 5, 2.2, M.metal);
      K.vase(8, 64, h + 3.6, 6.5, 2.4, M.ceramic, 0);
      if (!o.kind || o.kind === 'shelf') { rbox(2.4, o.kind ? 10.6 : 9, 42, 13.6, o.kind ? 17 : 15.5, 64, 1.2, M.linen, 4); K.bookStack(8, o.kind ? 10.6 : 9, 72, 4, 11, 8, 1.62); }
    }
    function mediaConsole(o) {                              // under the screen: u 62..178 unless told otherwise
      o = o || {};
      piece('console');
      var x0 = o.x0 || 62, x1 = o.x1 || 178, z0 = o.z0 || .2, dp = o.depth || 17, y0 = o.y0 === undefined ? 9 : o.y0, y1 = o.y1 || 24.6, bm = o.m === undefined ? M.wood : o.m;
      rbox(x0, y0, z0, x1, y1, z0 + dp, .6, bm, 5);
      if (o.topM !== undefined) rbox(x0 - 1, y1 - .2, z0 - .2, x1 + 1, y1 + 1.4, z0 + dp + .8, .4, o.topM, 5);
      var n = o.doors || 4, top = y1 + (o.topM !== undefined ? 1.4 : 0);
      for (var i = 1; i < n; i++) { var x = lerp(x0, x1, i / n); box(x - .15, y0 + .6, z0 + dp, x + .15, y1 - .6, z0 + dp + .08, M.black, 8, 'z'); }
      if (o.frames) for (i = 0; i < n; i++) K.run(K.rect(lerp(x0, x1, i / n) + 2.2, y0 + 2.2, lerp(x0, x1, (i + 1) / n) - 2.2, y1 - 2.2), [[0, 0], [0, .3], [.5, .5], [1.1, .5], [1.5, .15], [1.5, 0]], bm, z0 + dp, false, 6);
      if (o.cane) for (i = 0; i < n; i++) plane([lerp(x0, x1, i / n) + 2.4, y0 + 2.4, z0 + dp + .1], [(x1 - x0) / n - 4.8, 0, 0], [0, y1 - y0 - 4.8, 0], M.linen, 5);
      if (o.flutes) K.flutes(x0 + .6, x1 - .6, y0 + .8, y1 - .8, z0 + dp, { pitch: 1.8, depth: .6, gap: .15, m: bm });
      if (o.pulls) for (i = 0; i < n; i++) { var c = lerp(x0, x1, (i + .5) / n); if (o.pulls === 'knob') K.ball(c, (y0 + y1) / 2 + 3, z0 + dp + .7, .7, M.metal, 8); else tube(function (s) { return [c - 3 + 6 * s, y1 - 3.2, z0 + dp + .55]; }, .3, 6, 6, M.metal); }
      if (o.lineM !== undefined) box(x0 - .1, y0 - .5, z0, x1 + .1, y0, z0 + dp + .15, o.lineM, 8, 'y');
      if (o.legs) K.legs([[x0 + 4, z0 + 3], [x1 - 4, z0 + 3], [x0 + 4, z0 + dp - 3], [x1 - 4, z0 + dp - 3], [(x0 + x1) / 2, z0 + dp - 3]], y0, o.legs, o.legM, o.legR);
      else if (y0 > 2 && o.glow !== false) plane([x0 + 2, y0 - .05, z0 + 1.8], [x1 - x0 - 4, 0, 0], [0, 0, dp - 4], M.cove, 6);
      K.reseed(21);
      K.vase(x1 - 26, z0 + 9, K.bookStack(x1 - 26, top, z0 + 9, 3, 11, 8, .2), 7, 2.2, M.ceramic, 2);
      K.bowl(x0 + 16, z0 + 9, top, 7, 3, M.ceramic);
      K.vase(x1 - 10, z0 + 9, top, 15, 3.4, M.ceramic, 1); K.stems(x1 - 10, z0 + 9, top + 15, 22, 5);
      return top;
    }
    function tableTop(x, z, y, o) {                         // what lies on a coffee table: books and a bowl, a tray with a bottle and candles
      o = o || {};
      K.reseed(31);
      var top = K.bookStack(x - 12, y, z - 4, 3, 12, 9, .25);
      K.bowl(x - 12, z - 4, top, 3.4, 1.5, M.metal);
      if (o.tray !== false) K.tray(x + 3, z - 9, x + 23, z + 6, y, o.trayM === undefined ? M.wood : o.trayM);
      var ty = y + (o.tray !== false ? .35 : 0);
      K.vase(x + 8.5, z - 4.5, ty, 7.5, 2.3, M.ceramic, 1); K.stems(x + 8.5, z - 4.5, ty + 7.5, 11, 4);
      K.candle(x + 17, z - 5, ty, 4.2, 1.5); K.candle(x + 18.4, z + .6, ty, 2.8, 1.5);
      K.bowl(x + 10, z + 2, ty, 3.2, 1.4, M.ceramic);
    }
    function shelfThings(u0, u1, ys, d, flip) {             // books and pots on three shelves between u0 and u1 (wall axes)
      within(K.frameOf([0, 0, d || 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]), function () {
        var a = function (k) { return lerp(u0, u1, flip ? 1 - k : k); }, lo = function (p, q) { return [Math.min(a(p), a(q)), Math.max(a(p), a(q))]; };
        K.reseed(flip ? 17 : 11);
        var r = lo(.08, .52); K.bookRow(r[0], r[1], ys[0], 2.2, 9); K.vase(a(.72), 6, ys[0], 10, 2.8, M.ceramic); K.bowl(a(.9), 6, ys[0], 3.2, 2, M.metal);
        if (ys[1] !== undefined) { K.vase(a(.2), 6, ys[1], 8, 3.2, M.ceramic, 2); r = lo(.48, .9); K.bookRow(r[0], r[1], ys[1], 2.2, 9); }
        if (ys[2] !== undefined) { K.bowl(a(.3), 6, ys[2], 4.4, 2.6, M.ceramic); K.vase(a(.7), 6, ys[2], 9, 2.6, M.metal, 1); }
      });
    }
    function pouf(x, z, r, h, m) { lathe(x, z, [[0, 0], [r * .8, 0], [r * .94, h * .11], [r, h * .4], [r * .98, h * .74], [r * .85, h * .92], [r * .43, h * .985], [0, h]], 40, m, { step: 1.6 }); }

    /* ================= the seven styles ================= */
    var ST = {};

    /* ---- warm marble and brass: a book-matched marble wall with brass inlay, picture-frame mouldings,
            a curved sofa, a fluted marble drum, brass-legged tables ---- */
    ST['marble-brass'] = {
      plant: function () { K.tree(220, 174, 9.5, 17, 80, 7); },
      skirt: { A: [[0, 40], [200, W]], B: [[0, 30], [146, L]], C: [[0, W]], D: [[0, 10], [46, L]] },
      rug: [56, 72, 184, 176],
      A: function () {
        box(40, 0, 0, 200, HC, 1.5, M.stone, 4, 'zy');
        [40, 80, 120, 160, 200].forEach(function (u, i) { box(u - (i % 4 ? .28 : .5), 1.2, 0, u + (i % 4 ? .28 : .5), HC, i % 4 ? 1.72 : 2.1, M.metal, 8, 'zy'); });
        box(40, 0, 0, 200, 1.2, 2.1, M.metal, 8, 'zy');
        [[6, 34], [206, 234]].forEach(function (q) { K.panel(q[0], 12, q[1], 98); K.panel(q[0] + 6, 20, q[1] - 6, 90); });
        [20, 220].forEach(function (u) { K.sconce(u, 64); glow(u, 60, 5.2, 6, .16, 'A'); });
        tv(1.5);
      },
      C: function () {
        [[12, 66], [72, 168], [174, 228]].forEach(function (q) { K.panel(q[0], 12, q[1], 98); });
        K.picture(84, 43, 156, 89, 0, M.metal, 0);
        sconces([39, 201], 64);
      },
      D: function () { K.door(10, 46, 84); K.panel(56, 12, 102, 98); K.panel(110, 36, 166, 98); K.panel(110, 12, 166, 30); },
      furnish: function () {
        mediaConsole({ topM: M.stone, lineM: M.metal, pulls: 'bar' });
        piece('sofa');
        within(south(178, 186), function () {
          K.bent(K.arc(116, 150), function () {
            K.couch(116, 37, M.sofa, { seatKind: 'bench', backKind: 'tight', arms: 'round', arm: 7, armH: 23, backH: 30, seat: 16.5, back: 7, base: 'plinth', lh: 2.6, baseM: M.metal,
              cushions: [[17, 8.6, .1], [30, 7, -.14, .8, M.linen], [98, 8.6, -.1]] });
          });
        });
        piece('chair'); within(east(34, 124), function () { K.chair(33, 32, M.sofa, { legM: M.metal, cushion: [7.4, .08] }); });
        piece('chair'); within(west(206, 92), function () { K.chair(33, 32, M.sofa, { legM: M.metal, cushion: [7.4, -.08] }); });
        piece('table', 'round'); K.drum(116, 114, 19, 15, M.stone, { flutes: 26, footM: M.metal, topM: M.stone });
        tableTop(118, 115, 15, { trayM: M.metal });
        piece('table', 'round'); K.drum(142, 124, 8.5, 11.5, M.metal, { topM: M.metal }); K.candle(142, 124, 11.5, 3.4, 1.5);
        piece('side', 'round'); K.pinTable(50, 170, 9, 22, M.stone, M.metal, { shelf: 8 });
        K.reseed(41); K.candle(47.5, 168, K.bookStack(48, 22, 168, 2, 9, 7, .4), 3, 1.4); K.vase(53, 173, 22, 9, 2.6, M.ceramic, 2);
        piece('side', 'round'); K.pinTable(190, 170, 9, 22, M.stone, M.metal, { shelf: 8 });
        K.tableLamp(190, 170, 22, .95); glow(190, 42, 170, 12, .14);
        piece('pouf', 'round'); pouf(200, 138, 9.2, 14.8, M.accent);
        piece('lamp', 'round'); K.coneLamp(24, 88, 60, { m: M.metal }); glow(24, 54, 88, 12, .12);
        westConsole({ topM: M.stone });
        piece('light', 'none'); K.ringLight(120, 115, H, 26, 21, 13.5); glow(120, 92, 115, 30, .07);
      },
      mirror: function () { tube(function (s) { var th = s * 2 * PI; return [MIRROR.c[0] + .4, MIRROR.c[1] + (MIRROR.r + .9) * Math.sin(th), MIRROR.c[2] + (MIRROR.r + .9) * Math.cos(th)]; }, 1.1, 96, 10, M.metal); }
    };

    /* ---- walnut modern: a fluted walnut wall with lit niches, a low track-arm sofa, a walnut slab
            table, leather slung chairs ---- */
    ST.walnut = {
      plant: function () { K.bush(220, 176, 0, 7.5, 24, 46, 26, 5, M.pot); },
      skirt: { A: [], B: [[0, 30], [146, L]], C: [], D: [[0, 10], [46, L]] },
      rug: [58, 80, 182, 170],
      A: function () {
        var D = 5, f = { pitch: 3, depth: 1.45, gap: .55, m: M.feature };
        [[0, 13], [39, 60], [180, 201], [227, W]].forEach(function (q) { K.flutes(q[0], q[1], 0, HC, D - 1.45, f); });
        [[13, 39], [201, 227]].forEach(function (q, k) {
          var a = q[0] + 2, b = q[1] - 2;
          K.nicheWall(q[0], q[1], HC, D, M.feature, [{ u0: a, u1: b, y0: 26, spring: 98, flat: true, backM: M.stone, revealM: M.wood, lit: true, shelves: [49, 73], shelfM: M.wood }], { openEnds: true });
          plane([a + .06, 27, 1.2], [0, 70, 0], [0, 0, .7], M.cove, 6); plane([b - .06, 27, 1.2], [0, 0, .7], [0, 70, 0], M.cove, 6);       // a strip of light up each side
          [49, 73].forEach(function (y) { plane([a + 1.5, y - .06, 1], [b - a - 3, 0, 0], [0, 0, 1.6], M.cove, 5); });                       // and under each shelf
          shelfThings(q[0] + 3, q[1] - 3, [27, 50.2, 74.2], .2, !!k);
          glow((q[0] + q[1]) / 2, 62, 4, 16, .1, 'A');
        });
        box(60, 0, 0, 180, HC, D, M.wood, 5, 'zy');
        [100, 140].forEach(function (u) { box(u - .16, 0, D, u + .16, HC, D + .06, M.black, 8, 'z'); });
        [60, 180].forEach(function (u) { box(u - .3, 0, 0, u + .3, HC, D + .5, M.metal, 8, 'zy'); });
        tv(D);
      },
      C: function () {
        box(0, 0, 0, W, 32, 1.2, M.wood, 6, 'zy'); box(0, 32, 0, W, 32.5, 1.6, M.metal, 8, 'zy');
        K.picture(88, 44, 152, 90, 0, M.wood, 2.4);
        [[58, 62], [178, 62]].forEach(function (p) { rbox(p[0] - .9, p[1] - 14, 0, p[0] + .9, p[1] + 14, 1.6, .5, M.metal, 4); rbox(p[0] - .55, p[1] - 13, 1.6, p[0] + .55, p[1] + 13, 2.3, .3, M.glass, 4); glow(W - p[0], p[1], L - 2.4, 9, .12, 'C'); });
      },
      D: function () { K.door(10, 46, 84); },
      furnish: function () {
        mediaConsole({ x0: 72, x1: 168, z0: 5, depth: 15, y0: 12, y1: 26, doors: 3 });
        piece('sofa');
        within(south(170, 184), function () {
          K.couch(100, 38, M.sofa, { seat: 15.5, backH: 28, armH: 20.5, arm: 5, lh: 5, legKind: 'peg', legM: M.wood, legR: 1.2,
            cushions: [[13, 8.6, .1], [26, 6.4, -.12, 1.6, M.linen], [87, 8.6, -.08]] });
        });
        piece('chair'); within(east(34, 126), function () { K.slingChair(30, 31, { cushion: 1 }); });
        piece('chair'); within(west(206, 96), function () { K.slingChair(30, 31, {}); });
        piece('table'); K.slabTable(93, 101, 147, 131, 14.5, 2.4, M.wood, { shelf: 5 });
        tableTop(120, 116, 14.5, { trayM: M.black });
        piece('side'); rbox(46, 0, 163, 62, 18, 179, .4, M.wood, 5); box(45.8, 12, 162.8, 62.2, 12.3, 179.2, M.black, 8);
        K.reseed(41); K.vase(57, 174, 18, 9, 2.6, M.ceramic, 2); K.bookStack(51, 18, 168, 2, 9, 7, .4);
        piece('side'); rbox(178, 0, 163, 194, 18, 179, .4, M.wood, 5); box(177.8, 12, 162.8, 194.2, 12.3, 179.2, M.black, 8);
        K.globeLamp(186, 171, 18, 17, 4.6, { m: M.black }); glow(186, 30, 171, 11, .14);
        piece('lamp', 'round'); K.coneLamp(24, 90, 58); glow(24, 52, 90, 12, .12);
        westConsole({ kind: 'shelf' });
        piece('light', 'none'); K.barLight(84, 156, 116, H, 30, M.black); glow(120, 89, 116, 28, .07);
      },
      mirror: function () { tube(function (s) { var th = s * 2 * PI; return [MIRROR.c[0] + .3, MIRROR.c[1] + (MIRROR.r + .5) * Math.sin(th), MIRROR.c[2] + (MIRROR.r + .5) * Math.cos(th)]; }, .6, 96, 8, M.black); }
    };

    /* ---- ivory classic: wainscoting, a dado rail and a deeper cornice, a camelback sofa with rolled
            arms, a tufted ottoman, wing chairs, a chandelier ---- */
    var DEEP = [[9.5, 0], [9.5, .5], [8.6, .7], [8.3, 1.3], [7.2, 1.5], [6.4, 1.2], [5.6, 1.9], [4.4, 2.3], [3, 3.3], [2.1, 4.6], [1.7, 5.9], [.8, 6.1], [.6, 6.9], [0, 7]];
    function wainscot(spans, tall) {                       // spans: [u0, u1, panels below, panels above]
      spans.forEach(function (q) {
        K.rail(q[0], q[1], 35, M.trim);
        K.panels(q[0] + 4, q[1] - 4, 10, 31, q[2], 4, M.paint);
        if (q[3]) K.panels(q[0] + 4, q[1] - 4, 42, tall || 97, q[3], 4, M.paint);
      });
    }
    ST['ivory-classic'] = {
      plant: function () { K.tree(220, 174, 10, 15, 72, 11); },
      cornice: DEEP,
      skirt: { A: [[0, 66], [174, W]], B: [[0, 30], [146, L]], C: [[0, W]], D: [[0, 10], [46, L]] },
      rug: [52, 72, 188, 176],
      A: function () {
        wainscot([[0, 62, 2, 2], [178, W, 2, 2]]);
        box(62, 0, 0, 178, HC - 9.5, 2.2, M.stone, 4, 'zy');                                   // the chimney breast: stone between two pilasters
        [[62, 70], [170, 178]].forEach(function (q) {
          box(q[0], 0, 0, q[1], 7, 3.6, M.trim, 6, 'zy'); box(q[0] + .6, 7, 0, q[1] - .6, 92, 3, M.trim, 6, 'zy');
          K.flutes(q[0] + 1.4, q[1] - 1.4, 9, 88, 3, { pitch: 1.3, depth: .32, gap: .2, concave: true, m: M.trim });
          box(q[0] - .4, 92, 0, q[1] + .4, 96, 4, M.trim, 6, 'zy');
        });
        K.rail(60, 180, 96, M.trim, [[0, 0], [0, 3.6], [.8, 4], [2, 4.2], [2.6, 5], [4.4, 5.2], [5, 4.4], [6, 4.4], [6, 0]]);
        tv(2.2);
      },
      B: function () { wainscot([[0, 24, 1, 1], [152, L, 1, 1]]); },
      C: function () {
        wainscot([[0, W, 7, 0]]);
        [[12, 66], [72, 168], [174, 228]].forEach(function (q) { K.panel(q[0], 42, q[1], 97); });
        K.picture(97, 51, 143, 87, 0, M.metal, 0); K.picture(76.5, 54, 93.5, 84, 1, M.metal, 2); K.picture(146.5, 54, 163.5, 84, 2, M.metal, 2);
        sconces([39, 201], 68);
      },
      D: function () { K.door(10, 46, 84); wainscot([[52, L, 4, 0]]); K.panel(56, 42, 102, 97); K.panel(110, 42, 166, 97); },
      furnish: function () {
        mediaConsole({ x0: 74, x1: 166, z0: 2.2, depth: 16, y0: 5, y1: 27, m: M.joinery, topM: M.stone, frames: true, pulls: 'knob', legs: 'bun', legM: M.joinery, legR: 2, doors: 4 });
        piece('sofa');
        within(south(166, 184), function () {
          K.couch(92, 37, M.sofa, { seats: 2, seat: 18, backH: 33, armH: 25.5, arm: 7.5, back: 6.5, arms: 'roll', backKind: 'camel', hump: 5, lh: 6, legKind: 'turned', legR: 1.6,
            cushions: [[16, 8.6, .1, 0, M.linen], [76, 8.6, -.1, 0, M.linen], [46, 6.6, .03, .8]] });
        });
        piece('chair'); within(east(30, 126), function () { K.wingChair(32, 31, M.sofa, { cushion: 6.6 }); });
        piece('chair'); within(west(210, 94), function () { K.wingChair(32, 31, M.sofa, { cushion: 6.6 }); });
        piece('table'); K.ottoman(98, 101, 142, 129, 16.5, M.accent, { feet: 'turned', lh: 5, legR: 1.5, pitch: 7 });
        K.tray(111, 107, 133, 123, 16.9, M.wood);
        K.reseed(31); K.vase(118, 112, 17.25, 7.5, 2.3, M.ceramic, 1); K.stems(118, 112, 24.7, 11, 4); K.candle(127, 111, 17.25, 4.2, 1.5); K.bookStack(124, 17.25, 118, 2, 10, 7, .2);
        piece('side', 'round'); K.pedestal(52, 172, 10, 24, M.wood, M.wood, { vase: true });
        K.tableLamp(52, 172, 24, .9); glow(52, 43, 172, 12, .14);
        piece('side', 'round'); K.pedestal(188, 172, 10, 24, M.wood, M.wood, { vase: true });
        K.tableLamp(188, 172, 24, .9); glow(188, 43, 172, 12, .14);
        piece('lamp', 'round'); K.floorLamp(22, 90, 58); glow(22, 62, 90, 12, .12);
        westConsole({ kind: 'chest', legs: 'turned', topM: M.stone });
        piece('light', 'none'); K.chandelier(120, 115, H, 24, 8, 15); glow(120, 100, 115, 30, .08);
      },
      mirror: function () {
        var c = MIRROR.c, r = MIRROR.r;
        tube(function (s) { var th = s * 2 * PI; return [c[0] + .5, c[1] + (r + 1.3) * Math.sin(th), c[2] + (r + 1.3) * Math.cos(th)]; }, 1.5, 96, 10, M.metal);
        tube(function (s) { var th = s * 2 * PI; return [c[0] + .3, c[1] + (r + 3.4) * Math.sin(th) * (1 + .03 * Math.cos(th * 16)), c[2] + (r + 3.4) * Math.cos(th) * (1 + .03 * Math.cos(th * 16))]; }, .7, 128, 8, M.metal);
      }
    };

    /* ---- jaipur jewel: cusped niches and a great cusped arch round the screen, lattice screens,
            a carved timber sofa with bolsters, an eight-sided inlaid table ---- */
    ST.jaipur = {
      plant: function () { K.bush(219, 175, 0, 10.5, 15, 40, 38, 9, M.metal); },
      skirt: { A: [], B: [[0, 30], [146, L]], C: [[0, W]], D: [[0, 10], [46, L]] },
      rug: [56, 74, 184, 174],
      A: function () {
        var D = 5, n = function (u0, u1) { return { u0: u0, u1: u1, y0: 34, spring: 74, rise: 16, cusps: 5, cuspDepth: .12, tip: 3, backM: M.feature, edgeM: M.metal, shelves: [54], shelfM: M.stone }; };
        K.nicheWall(0, W, HC, D, M.paint, [n(8, 32), n(38, 62), n(178, 202), n(208, 232),
          { u0: 70, u1: 170, y0: 0, spring: 72, rise: 27, cusps: 7, cuspDepth: .09, tip: 4, backM: M.feature, edgeM: M.metal, edge: .6 }], { openEnds: true });
        box(0, 0, D, 70, 5.4, D + .7, M.trim, 6, 'zy'); box(170, 0, D, W, 5.4, D + .7, M.trim, 6, 'zy');
        within(K.frameOf([0, 0, .2], [1, 0, 0], [0, 1, 0], [0, 0, 1]), function () {
          K.reseed(13);
          K.vase(20, 2.6, 35.2, 11, 3, M.ceramic, 2); K.vase(50, 2.6, 35.2, 8, 3.4, M.metal, 0); K.bowl(20, 2.8, 55.2, 3.6, 2.2, M.metal); K.vase(50, 2.6, 55.2, 7, 2.2, M.ceramic, 1);
          K.vase(190, 2.6, 35.2, 9, 3.4, M.metal, 0); K.vase(220, 2.6, 35.2, 12, 3, M.ceramic, 1); K.vase(190, 2.6, 55.2, 7, 2.4, M.ceramic, 2); K.bowl(220, 2.8, 55.2, 3.6, 2.2, M.metal);
        });
        tv(.2);
      },
      C: function () {
        [[12, 58], [182, 228]].forEach(function (q) {
          plane([q[0], 16, .15], [q[1] - q[0], 0, 0], [0, 80, 0], M.feature, 6);
          K.lattice(q[0], 16, q[1], 96, .15, { cell: 4.6, w: .8, m: M.wood, depth: 1.1 });
        });
        var a = { u0: 72, u1: 168, y0: 14, spring: 66, rise: 30, cusps: 7, cuspDepth: .09, tip: 4 };
        K.archBand(a, 0, M.wood, { w: 3, th: 1.2, fillM: M.feature });
        K.picture(105, 38, 135, 78, 2, M.metal, 1.4); K.picture(84, 42, 100, 72, 0, M.metal, 1.2); K.picture(140, 42, 156, 72, 1, M.metal, 1.2);
      },
      D: function () {
        K.door(10, 46, 84);
        var a = { u0: 111, u1: 165, y0: 34, spring: 62, rise: 27, cusps: 5, cuspDepth: .1, tip: 4 };       // a jharokha round the mirror
        K.archBand(a, 0, M.wood, { w: 3.4, th: 2.2, fillM: M.feature });
        rbox(106, 29.5, 0, 170, 33.5, 5.5, .5, M.wood, 5); rbox(109, 25.5, 0, 167, 29.6, 3.4, .5, M.wood, 5);
        [112.7, 163.3].forEach(function (u) { K.turned(u, 3.6, 33.5, 29, 1.7, M.wood); });
        rbox(106, 93, 0, 170, 96, 6.5, .5, M.wood, 5); rbox(110, 96, 0, 166, 99, 4, .8, M.wood, 5);
        [[60, 100]].forEach(function (q) { plane([q[0], 30, .15], [q[1] - q[0], 0, 0], [0, 56, 0], M.feature, 6); K.lattice(q[0], 30, q[1], 86, .15, { cell: 4.6, w: .8, m: M.wood, depth: 1.1 }); });
      },
      furnish: function () {
        mediaConsole({ x0: 76, x1: 164, z0: .6, depth: 15, y0: 6, y1: 24, topM: M.stone, frames: true, pulls: 'knob', legs: 'turned', legR: 1.5, doors: 4 });
        piece('sofa');
        within(south(166, 184), function () {
          K.couch(92, 36, M.sofa, { seatKind: 'bench', backKind: 'tight', arms: 'slab', arm: 2.4, armH: 26, backH: 31, seat: 18, back: 5, base: 'frame', lh: 5.4, legKind: 'turned', legR: 1.7,
            bolsters: [7.4, 84.6], cushions: [[24, 8.2, .1], [46, 6.8, -.05, 0, M.linen], [68, 8.2, -.1]] });
          rbox(-1.2, 30.4, -.6, 93.2, 34.4, 2.6, .8, M.wood, 2.5, function (p) { var u = (p[0] - 46) / 47; return [p[0], p[1] + (p[1] > 32 ? 3.2 * Math.pow(Math.max(0, 1 - u * u), 2) : 0), p[2]]; });
          [-1.2, 90.8].forEach(function (x) { K.turned(x + 1.2, 1, 26, 9.5, 1.7, M.wood); });
        });
        piece('chair'); within(east(32, 124), function () { K.frameChair(30, 29, M.sofa, { finials: true, arch: 2.4, seat: 16.5, backH: 32, armH: 23.5, bolster: true }); });
        piece('chair'); within(west(208, 95), function () { K.frameChair(30, 29, M.sofa, { finials: true, arch: 2.4, seat: 16.5, backH: 32, armH: 23.5, bolster: true }); });
        piece('table', 'round'); K.polyTable(120, 115, 19.5, 17, 8, M.wood, { shelf: 5 });
        K.reseed(31); K.tray(111, 107, 129, 121, 17.05, M.metal); K.vase(116, 112, 17.4, 8, 2.4, M.metal, 2); K.candle(124, 111, 17.4, 4.2, 1.5); K.candle(125, 117, 17.4, 2.8, 1.5); K.bowl(117, 118, 17.4, 3, 1.4, M.ceramic);
        piece('side', 'round'); K.polyTable(52, 172, 9.5, 22, 6, M.wood, { inlay: [7.4], legEvery: 2 });
        K.reseed(41); K.vase(52, 172, 22.05, 10, 3, M.metal, 0);
        piece('side', 'round'); K.polyTable(188, 172, 9.5, 22, 6, M.wood, { inlay: [7.4], legEvery: 2 });
        K.tableLamp(188, 172, 22.05, .95); glow(188, 42, 172, 12, .14);
        piece('pouf', 'round'); pouf(200, 140, 11, 9, M.accent); pouf(200, 140, 8.6, 15, M.sofa);
        piece('lamp', 'round'); K.lantern(22, 50, 88, 8, { stand: 0, squash: 1.25, m: M.metal }); glow(22, 50, 88, 13, .13);
        westConsole({ kind: 'chest', legs: 'turned', inlay: true });
        piece('light', 'none'); K.hexLantern(120, 115, H, 22, 7.5, 13); glow(120, 91, 115, 30, .08);
      },
      mirror: function () { tube(function (s) { var th = s * 2 * PI; return [MIRROR.c[0] + .4, MIRROR.c[1] + (MIRROR.r + .9) * Math.sin(th), MIRROR.c[2] + (MIRROR.r + .9) * Math.cos(th)]; }, 1.1, 96, 10, M.metal); }
    };

    /* ---- soft japandi: quiet plaster, a slatted oak screen, a low linen sofa on a timber base,
            a round oak table, paper lanterns ---- */
    ST.japandi = {
      plant: function () { K.tree(221, 176, 8, 19, 90, 3); },
      skirt: { A: [], B: [[0, 30], [146, L]], C: [[0, W]], D: [[0, 10], [46, L]] },
      rug: [62, 80, 178, 168],
      /* the media wall: pale oak slats wall to wall, the screen on them, a lit shelf let into them */
      A: function () {
        var N0 = 168, N1 = 232, Y0 = 60, Y1 = 82;
        plane([0, 0, .3], [W, 0, 0], [0, HC, 0], M.feature, 5);
        K.slats(0, N0 - 1.4, 0, HC, .3, { w: 1.3, gap: 1.25, depth: 2.1, m: M.feature });
        K.slats(N0 - 1.4, N1 + 1.4, 0, Y0 - 1, .3, { w: 1.3, gap: 1.25, depth: 2.1, m: M.feature });
        K.slats(N0 - 1.4, N1 + 1.4, Y1 + 1.4, HC, .3, { w: 1.3, gap: 1.25, depth: 2.1, m: M.feature });
        K.slats(N1 + 1.4, W, 0, HC, .3, { w: 1.3, gap: 1.25, depth: 2.1, m: M.feature });
        rbox(N0 - 1.4, Y0 - 1.6, .3, N1 + 1.4, Y0, 7.5, .3, M.wood, 5);
        box(N0 - 1.4, Y1, .3, N1 + 1.4, Y1 + 1.4, 2.6, M.wood, 6);
        box(N0 - 1.4, Y0, .3, N0, Y1, 2.6, M.wood, 6, 'z'); box(N1, Y0, .3, N1 + 1.4, Y1, 2.6, M.wood, 6, 'z');
        plane([N0 + .5, Y1 - .05, 1.9], [N1 - N0 - 1, 0, 0], [0, 0, -1.2], M.cove, 8);
        within(K.frameOf([0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]), function () {
          K.reseed(15); K.vase(184, 4.4, Y0, 11, 3, M.ceramic, 0); K.stems(184, 4.4, Y0 + 11, 9, 3);
          K.bookStack(200, Y0, 4.2, 2, 9, 6, .2); K.bowl(219, 4.4, Y0, 4.4, 2.4, M.ceramic);
        });
        tv(2.5);
      },
      C: function () {
        rbox(60, 43, 0, 180, 44.6, 5, .3, M.wood, 5);
        within(K.frameOf([0, 0, .9], [1, 0, 0], [0, 1, 0], [0, 0, 1]), function () {
          K.picture(76, 44.6, 108, 84.6, 0, M.wood, 3); K.picture(114, 44.6, 140, 76.6, 1, M.wood, 3);
          K.reseed(19); K.vase(158, 1.6, 44.6, 9, 2.6, M.ceramic, 1); K.bowl(170, 1.8, 44.6, 2.6, 1.6, M.ceramic);
        });
      },
      D: function () { K.door(10, 46, 84); },
      furnish: function () {
        mediaConsole({ x0: 76, x1: 212, z0: .2, depth: 16, y0: 4, y1: 15, doors: 5, legs: 'block', legM: M.wood, legR: 1 });
        piece('sofa');
        within(south(166, 184), function () {
          K.couch(92, 38, M.sofa, { seat: 14.5, backH: 26.5, armH: 18.5, arm: 5.5, back: 7, base: 'frame', lh: 3.6, legKind: 'block', legR: 1.1,
            cushions: [[13, 8.4, .1], [80, 8.4, -.1, 0, M.linen]] });
        });
        piece('chair'); within(east(34, 124), function () { K.frameChair(29, 29, M.sofa, { slats: 5, seat: 14.5, backH: 28, armH: 21, cushion: 6.6 }); });
        piece('pouf', 'round');
        lathe(196, 112, [[0, 0], [9, 0], [10.4, 1.6], [10.9, 5], [10.4, 8.4], [10.9, 11], [9.6, 13.4], [0, 14]], 40, M.linen, { wave: function (th) { return 1 + .012 * Math.cos(th * 30); }, step: 1.4 });
        piece('table', 'round'); K.pedestal(120, 116, 18, 14, M.wood, M.wood, { th: 2, foot: 9 });
        K.reseed(31); K.vase(114, 112, 14, 8, 2.6, M.ceramic, 0); K.stems(114, 112, 22, 12, 3); K.bookStack(126, 14, 119, 2, 10, 7, .3); K.bowl(126, 119, 15.7, 2.6, 1.4, M.ceramic);
        piece('side'); rbox(46, 0, 162, 62, 15, 178, .4, M.wood, 5); box(46.2, 2, 163, 61.8, 12.6, 177.9, M.black, 8, 'ZxXyY');
        K.reseed(41); K.bookStack(54, 15, 170, 3, 9, 7, .3);
        piece('lamp', 'round'); K.lantern(190, 26, 172, 9, { stand: 0, squash: 1.35 }); glow(190, 28, 172, 14, .14);
        piece('lamp', 'round'); K.lantern(24, 20, 92, 7.5, { stand: 0, squash: 1.5 }); glow(24, 22, 92, 12, .12);
        westConsole({ kind: 'shelf' });
        piece('light', 'none'); K.lantern(120, 84, 116, 12.5, { hang: H, squash: .82 }); glow(120, 84, 116, 30, .09);
      },
      mirror: function () { tube(function (s) { var th = s * 2 * PI; return [MIRROR.c[0] + .4, MIRROR.c[1] + (MIRROR.r + .8) * Math.sin(th), MIRROR.c[2] + (MIRROR.r + .8) * Math.cos(th)]; }, 1, 96, 8, M.wood); }
    };

    /* ---- monochrome luxe: dark fluted panels, a black marble slab, slim gold lines, a low modular
            sofa with a chaise, a marble block of a table ---- */
    ST.monochrome = {
      plant: function () { K.bush(220, 176, 0, 7, 28, 42, 22, 13, M.black); },
      skirt: { A: [], B: [[0, 30], [146, L]], C: [], D: [[0, 10], [46, L]] },
      rug: [50, 74, 190, 176],
      A: function () {
        [[0, 66], [174, W]].forEach(function (q) { K.flutes(q[0], q[1], 1.2, HC, .4, { pitch: 2.75, depth: 1.2, gap: .45, m: M.feature }); plane([q[0], 0, .4], [q[1] - q[0], 0, 0], [0, 1.2, 0], M.metal, 8); });
        box(66, 0, 0, 174, HC, 2, M.stone, 4, 'zy');
        [66, 174].forEach(function (u) { box(u - .22, 0, 0, u + .22, HC, 2.3, M.metal, 8, 'zy'); });
        [12, 228].forEach(function (u) { box(u - .2, 1.2, 0, u + .2, HC, 1.9, M.metal, 8, 'zy'); });
        box(66, 0, 0, 174, .9, 2.3, M.metal, 8, 'zy');
        tv(2);
      },
      C: function () {
        plane([0, 0, .25], [W, 0, 0], [0, HC, 0], M.feature, 6);
        [48, 96, 144, 192].forEach(function (u) { K.inlay(u - .2, 0, u + .2, HC, .25); });
        K.inlay(0, 36, W, 36.4, .25);
        K.picture(98, 44, 142, 94, 0, M.black, 2.6, M.metal);
        [[72, 66], [168, 66]].forEach(function (p) { rbox(p[0] - .8, p[1] - 18, .25, p[0] + .8, p[1] + 18, 1.7, .4, M.metal, 4); rbox(p[0] - .5, p[1] - 17, 1.7, p[0] + .5, p[1] + 17, 2.3, .3, M.glass, 4); glow(W - p[0], p[1], L - 2.5, 10, .12, 'C'); });
      },
      D: function () { K.door(10, 46, 84); [56, 104, 172].forEach(function (u) { K.inlay(u - .2, 6.8, u + .2, HC - 6, 0); }); },
      furnish: function () {
        mediaConsole({ x0: 70, x1: 170, z0: 2, depth: 16, y0: 10, y1: 25, lineM: M.metal, doors: 3 });
        piece('sofa');
        within(south(178, 184), function () {
          K.couch(120, 38, M.sofa, { seatKind: 'loose', seats: 3, backKind: 'loose', arm: 9, armH: 22, backH: 28.5, seat: 16, back: 8, base: 'plinth', lh: 2.4, lineM: M.metal,
            armL: false, chaise: 66, cushions: [[104, 8.6, -.1], [90, 6.6, .12, 1.2, M.metal], [22, 8.6, .08]] });
        });
        piece('chair'); within(east(30, 128), function () { K.couch(36, 34, M.sofa, { seats: 1, arm: 6.5, armH: 22, backH: 28, seat: 16, back: 7, base: 'plinth', lh: 2.4, lineM: M.metal, cushions: [[18, 7, .06]] }); });
        piece('table'); K.blockTable(108, 96, 148, 132, 13.5, M.stone, {});
        tableTop(126, 114, 13.5, { trayM: M.metal });
        piece('side'); K.blockTable(184, 162, 200, 178, 20, M.stone, {});
        K.globeLamp(192, 170, 20, 16, 5, { footM: M.black }); glow(192, 31, 170, 12, .14);
        piece('lamp', 'round'); K.sphereLamp(22, 92, 62); glow(22, 56, 92, 12, .12);
        westConsole({ kind: 'block', topM: M.stone });
        piece('light', 'none'); K.ringLight(120, 112, H, 26, 21, 13.5); glow(120, 92, 112, 30, .07);
      },
      mirror: function () { tube(function (s) { var th = s * 2 * PI; return [MIRROR.c[0] + .3, MIRROR.c[1] + (MIRROR.r + .5) * Math.sin(th), MIRROR.c[2] + (MIRROR.r + .5) * Math.cos(th)]; }, .6, 96, 8, M.metal); }
    };

    /* ---- terracotta and sand: plaster with soft arches and arched niches, a rounded sofa, a
            travertine drum, cane chairs ---- */
    ST.terracotta = {
      plant: function () { K.tree(220, 174, 10.5, 16, 76, 23); },
      skirt: { A: [], B: [[0, 30], [146, L]], C: [], D: [[0, 10], [46, L]] },
      rug: [58, 76, 182, 172],
      A: function () {
        var D = 6, n = function (u0, u1) { return { u0: u0, u1: u1, y0: 30, spring: 70, rise: 15, backM: M.feature, shelves: [50], shelfM: M.paint }; };
        K.nicheWall(0, W, HC, D, M.paint, [n(14, 44), n(196, 226), { u0: 62, u1: 178, y0: 0, spring: 54, rise: 50, backM: M.feature }], { openEnds: true });
        within(K.frameOf([0, 0, .2], [1, 0, 0], [0, 1, 0], [0, 0, 1]), function () {
          K.reseed(13);
          K.vase(24, 3, 31.2, 13, 3.6, M.pot, 0); K.vase(36, 3, 31.2, 7, 2.8, M.ceramic, 2); K.bowl(29, 3, 51.2, 4.4, 2.6, M.ceramic);
          K.vase(216, 3, 31.2, 12, 3.4, M.ceramic, 1); K.vase(205, 3, 31.2, 6, 3, M.pot, 2); K.vase(211, 3, 51.2, 8, 2.6, M.pot, 0);
        });
        K.archBand({ u0: 69, u1: 171, y0: 0, spring: 54, rise: 44 }, .12, M.paint, { w: 3.4, th: 2.8 });
        tv(.2);
      },
      C: function () {
        var n = function (u0, u1) { return { u0: u0, u1: u1, y0: 0, spring: 62, rise: 32, backM: M.feature }; };
        K.nicheWall(0, W, HC, 4, M.paint, [n(22, 86), n(154, 218)], { openEnds: true });
        within(K.frameOf([0, 0, 4], [1, 0, 0], [0, 1, 0], [0, 0, 1]), function () { K.picture(98, 44, 142, 86, 0, M.wood, 2.4); });
        sconces([54, 186], 60, .12);
      },
      D: function () {
        K.door(10, 46, 84);
        K.archBand({ u0: 108, u1: 168, y0: 6.8, spring: 62, rise: 30 }, 0, M.paint, { w: 3, th: 1.8, fillM: M.feature });
      },
      furnish: function () {
        mediaConsole({ x0: 70, x1: 170, z0: .4, depth: 16, y0: 0, y1: 18, m: M.joinery, topM: M.stone, cane: true, doors: 4, glow: false });
        piece('sofa');
        within(south(168, 184), function () {
          K.couch(96, 39, M.sofa, { seatKind: 'bench', backKind: 'tight', arms: 'round', arm: 10, armH: 23.5, backH: 29, seat: 16.5, back: 8, base: 'plinth', lh: 2.6, baseM: M.wood,
            cushions: [[19, 8.6, .1], [32, 6.6, -.14, 1, M.linen], [77, 8.6, -.1]] });
        });
        piece('chair'); within(east(34, 124), function () { K.caneChair(28, 27, { cushion: 6.4 }); });
        piece('chair'); within(west(206, 96), function () { K.caneChair(28, 27, { cushion: 6.4 }); });
        piece('table', 'round'); K.drum(120, 115, 18.5, 15, M.stone, { groove: 1.2 });
        tableTop(121, 115, 15, {});
        piece('side', 'round'); K.drum(54, 172, 8.5, 20, M.stone, { groove: 1.2 });
        K.reseed(41); K.vase(54, 172, 20, 11, 3.4, M.pot, 0); K.stems(54, 172, 31, 14, 4);
        piece('side', 'round'); K.drum(186, 172, 8.5, 20, M.stone, { groove: 1.2 });
        K.tableLamp(186, 172, 20, .95); glow(186, 40, 172, 12, .14);
        piece('pouf', 'round'); pouf(198, 138, 9.2, 14.8, M.accent);
        piece('lamp', 'round'); K.globeLamp(24, 90, 0, 58, 6.2, { m: M.metal }); glow(24, 52, 90, 12, .13);
        westConsole({ kind: 'shelf', topM: M.joinery });
        piece('light', 'none'); K.domeLight(120, 115, H, 30, 15, M.shade); glow(120, 90, 115, 30, .08);
      },
      mirror: function () { tube(function (s) { var th = s * 2 * PI; return [MIRROR.c[0] + .4, MIRROR.c[1] + (MIRROR.r + .9) * Math.sin(th), MIRROR.c[2] + (MIRROR.r + .9) * Math.cos(th)]; }, 1.1, 96, 10, M.wood); }
    };

    var S = ST[style] || ST[STYLES[0]];

    /* ---------------- walls ---------------- */
    K.walls(spec, function (k) {
      piece('wall', 'none');
      if (k === 'B') K.windowAt(30, 146, 6, 102, 4);
      if (S[k]) S[k]();
    }, { skirt: S.skirt, cornice: S.cornice });

    /* ---------------- floor, rug, furniture ---------------- */
    K.floor(W, L, 2.2);
    group('furn');
    piece('rug', 'rug');
    K.rug(S.rug[0], S.rug[1], S.rug[2], S.rug[3]);
    S.furnish();
    piece('plant', 'round');
    if (S.plant) S.plant(); else K.tree(220, 174, 9.5, 17, 80, 7);

    /* ---------------- curtains: they go with the window wall when it folds ---------------- */
    group('tallB');
    piece('curtain', 'none');
    within(K.wallFrame(WALLS.B), function () {
      K.pole(8, 168, 104.4, 6.4);
      K.drape(10, 44, .4, 103.6, 6.5, .4, 6.4); K.drape(132, 166, .4, 103.6, 6.5, 1.3, 6.4);
      group('seeB'); piece('curtain', 'none');
      surf(range(150), range(20), function (s, t) {
        var y = .6 + 103 * t;
        return [lerp(34, 142, s), y, 3.4 + .45 * Math.sin(s * 2 * PI * 26) + .15 * Math.sin(s * 2 * PI * 61)];
      }, M.sheer, { out: function () { return [0, 0, 1]; } });
    });

    /* the mirror's frame goes with the west wall when it folds */
    group('tallD');
    piece('mirror', 'none');
    S.mirror();

    /* ---------------- the mirror (its own group: the viewer reflects the room in it) ---------------- */
    group('mirror');
    surf(range(48), range(5), function (s, t) {
      var th = s * 2 * PI, r = MIRROR.r * t;
      return [MIRROR.c[0], MIRROR.c[1] + r * Math.sin(th), MIRROR.c[2] + r * Math.cos(th)];
    }, M.mirror, { n: function () { return [1, 0, 0]; } });

    /* ---------------- ceiling ---------------- */
    K.ceiling(W, L, H, HC, [34, 30, 206, 162], DOWN);
    DOWN.forEach(function (p) { glows.push([p[0], HC - .5, p[1], 5, .3, 'ceil']); });
    return { rug: S.rug, glows: glows };
  }

  var spec = {
    id: 'living', name: 'Living room', WALLS: WALLS, size: [W, L], H: H, Hc: HC, make: make, styles: STYLES,
    openings: [{ wall: 'B', u: [30, 146], kind: 'window', cols: 4, y: [6, 102] }, { wall: 'D', u: [10, 46], kind: 'door' }],
    skirt: { A: [[0, W]], B: [[0, 30], [146, L]], C: [[0, W]], D: [[0, 10], [46, L]] },
    tall: { tallB: 'B', tallD: 'D', seeB: 'B' },
    /* the photographer's lights: they light, but nobody sees them */
    softboxes: [
      [[.2, .205, .215], [40, H - 3, 34], [160, 0, 0], [0, 0, 124], [0, -1, 0]],
      [[.1, .103, .108], [3, 24, 20], [0, 0, 150], [0, 70, 0], [1, 0, 0]]
    ],
    view: {
      hdr: { marble: false, layered: [.5, 2.2] },
      /* the kitchens' finish: shade from the room's corners and the view's depth, pools under the downlights,
         daylight washing in from the window, softer plaster, emitters with a knee */
      finish: { sun: .55, sunDir: [-1, -.85, .3], ao: .6, lamp: .42, soft: 260, vignette: .25, tray: [34, 30, 206, 162], contact: 9, boxes: [], casters: [], lines: [], blobs: [],
        spots: DOWN.map(function (d) { return [d[0], HC - .3, d[1], 1500, .6, .88, 0]; }) },
      exposure: 1.45, balance: [1.0, .985, .965],
      start: { yaw: -36, pitch: 38 }, centre: [120, 30, 96],
      entry: [212, 142], look: [70, 46, 30],
      env: [120, 56, 100], rug: [60, 76, 180, 172], slab: 121.4,
      mirror: { p: [MIRROR.c[0], MIRROR.c[1], MIRROR.c[2]], n: [1, 0, 0], gap: 6, wall: 'D',
        pts: [[1.5, 44, 38], [1.5, 44, 70], [1.5, 78, 38], [1.5, 78, 70], [1.5, 61, 54]] },
      glows: []
    }
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = spec;
  else (host.Rooms = host.Rooms || {}).living = spec;
})(this);
