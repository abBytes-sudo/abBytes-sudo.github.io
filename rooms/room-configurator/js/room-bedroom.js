/* The bedroom: an original design, 16 ft by 14 ft with an 8 ft 10 in ceiling border and a 9 ft 6 in
   tray. Built on js/kit.js and js/forms.js: sizes in inches, walls in their own axes (u along the
   wall as you face it, y up, d into the room). The room has seven styles, one for each look: the
   shell, the window, the door and the wardrobe's place stay; the headboard wall, the screen wall, the
   bed and the rest of the furniture are each style's own. After any change here run:
   node tools/bake.js bedroom      World: x west to east 0..192, z from the bed wall 0..168. */
(function (host) {
  'use strict';
  var PI = Math.PI;
  var W = 192, L = 168, H = 114, HC = 106;

  var WALLS = {
    A: { len: W, o: [0, 0, 0], U: [1, 0, 0], N: [0, 0, 1] },          // the bed wall
    B: { len: L, o: [W, 0, 0], U: [0, 0, 1], N: [-1, 0, 0] },         // the window
    C: { len: W, o: [W, 0, L], U: [-1, 0, 0], N: [0, 0, -1] },        // the screen wall and the door
    D: { len: L, o: [0, 0, L], U: [0, 0, -1], N: [1, 0, 0] }          // the wardrobe
  };
  var CX = 96;                                                         // the bed's middle
  var DOWN = [[40, 13], [96, 13], [152, 13], [40, 155], [96, 155], [152, 155], [13, 84], [179, 84]];
  var STYLES = ['marble-brass', 'walnut', 'ivory-classic', 'jaipur', 'japandi', 'monochrome', 'terracotta'];

  function make(K, style) {
    var M = K.M, box = K.box, rbox = K.rbox, lathe = K.lathe, tube = K.tube, plane = K.plane, surf = K.surf, range = K.range,
        lerp = K.lerp, within = K.within, facing = K.facing, piece = K.piece, group = K.group;
    var glows = [[186, 52, 84, 50, .07, 'B']];
    var glow = function (x, y, z, r, k, tag) { glows.push([x, y, z, r, k, tag || null]); };
    var shift = function (dy, dz) { return K.frameOf([0, dy || 0, dz || 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]); };
    var FR = [[0, 0], [0, .3], [.5, .5], [1.1, .5], [1.5, .15], [1.5, 0]];

    /* ---- the made bed: mattress, duvet, a folded throw, pillows. Drawn for a mattress whose underside is at 13.5 ---- */
    function bedding(o) {
      o = o || {};
      rbox(55.5, 13.5, 6.5, 136.5, 22.5, 91, 3, M.linen, 5);
      var cross = K.spline([[0, CX - 42.6, 12.5], [.08, CX - 42.2, 17], [.15, CX - 41.4, 21.4], [.22, CX - 37, 24.4], [.5, CX, 25], [.78, CX + 37, 24.4], [.85, CX + 41.4, 21.4], [.92, CX + 42.2, 17], [1, CX + 42.6, 12.5]]);
      function cover(S, z0, z1, lift, m, rumple) {
        surf(S, range(36), function (s, t) {
          var q = cross(s), x = q[0], y = q[1], z = lerp(z0, z1, t);
          var side = Math.max(0, Math.min(1, 1 - (y - 12) / 11));
          x += (s < .5 ? -1 : 1) * (side * (.8 + .6 * Math.sin(z * .29 + Math.sin(z * .12) * 2.4)) + lift * side);
          y += (1 - side) * rumple * K.wr(x, z) + lift * (1 - side * .6);
          var end = Math.max(0, (z - (z1 - 5)) / 5);
          if (end > 0) { var drop = end * end; y = lerp(y, Math.min(y, 13 + lift + .6 * Math.sin(x * .27)), Math.min(1, drop)); z += lift * end + .3 * end * Math.sin(x * .38); }
          return [x, y, z];
        }, m, { out: function (p) { return [(p[0] - CX) / 42, (p[1] - 12) / 12, Math.max(0, (p[2] - z1 + 8) / 8)]; } });
      }
      cover(range(60), 30, 94, 0, M.linen, .45);
      if (o.bands) o.bands.forEach(function (q, i) { cover(range(60), q[0], q[1], .9 + i * .25, q[2], .35); });
      else if (o.throwAt !== false) cover(range(60), o.throwAt ? o.throwAt[0] : 70, o.throwAt ? o.throwAt[1] : 90, .9, M.accent, .35);
      tube(function (s) { var q = cross(.18 + .64 * s); return [q[0], q[1] + .9 + .3 * K.wr(q[0], 30), 30.2]; }, 1.2, 40, 10, M.linen);
      [[60.5, 95], [97, 131.5]].forEach(function (q, k) {       // tall pillows against the headboard, sleeping pillows in front
        K.soft(q[0], 22.3, 9.6, q[1], 40.5, 15.2, 2.5, o.backM === undefined ? M.linen : o.backM, { crown: .9, belly: 1.5, shear: -.21, seed: 11 + k * 5, step: 3.2 });
        K.soft(q[0] + 2, 22.3, 15.6, q[1] - 2, 36.5, 21, 2.5, M.linen, { crown: .8, belly: 1.6, shear: -.3, seed: 23 + k * 5, step: 3.2 });
      });
      K.pillow(83, 31.4, 25.2, 9, 9, 3, .5, M.accent, .1);
      K.pillow(109, 31.4, 25.5, 9, 9, 3, .5, M.accent, -.12);
      if (o.bolster) K.rod([CX - 15, 26.6, 29.6], [CX + 15, 26.6, 29.6], 3.6, M.sofa, 20);
      else K.pillow(CX, 29.2, 28.4, 11, 5.4, 2.8, .56, M.sofa, 0);
      if (o.tray) { rbox(CX + 6, 26.2, 72, CX + 26, 27, 84, .4, M.wood, 4); K.reseed(5); K.bowl(CX + 11, 78, 27, 2.6, 1.5, M.ceramic); K.bookStack(CX + 19, 27, 78, 2, 7, 5, .3); }
    }
    function tvAt(d) { rbox(72.5, 43, d, 119.5, 70.5, d + 1, .18, M.black, 6); plane([72.82, 43.32, d + 1.03], [46.36, 0, 0], [0, 26.86, 0], M.screen, 8); }
    /* the unit under the screen, against the south wall: x 64..128 unless told otherwise; off: how far the wall's own lining stands out */
    function unit(o) {
      o = o || {};
      piece('console');
      var x0 = o.x0 || 64, x1 = o.x1 || 128, dp = o.depth || 15, z1 = L - (o.off || 0) - .2, z0 = z1 - dp, y0 = o.y0 === undefined ? 11 : o.y0, y1 = o.y1 || 24, bm = o.m === undefined ? M.wood : o.m;
      rbox(x0, y0, z0, x1, y1, z1, .6, bm, 5);
      var top = y1;
      if (o.topM !== undefined) { rbox(x0 - .6, y1 - .2, z0 - .6, x1 + .6, y1 + 1.3, z1 + .2, .4, o.topM, 5); top = y1 + 1.3; }
      var n = o.doors || 3, i;
      for (i = 1; i < n; i++) { var x = lerp(x0, x1, i / n); box(x - .15, y0 + .6, z0 - .08, x + .15, y1 - .6, z0, M.black, 8, 'Z'); }
      within(K.frameOf([x1, 0, z0], [-1, 0, 0], [0, 1, 0], [0, 0, -1]), function () {       // the front, in (u, y, d) with d towards the bed
        var w = x1 - x0;
        if (o.frames) for (i = 0; i < n; i++) K.run(K.rect(w * i / n + 2, y0 + 2, w * (i + 1) / n - 2, y1 - 2), FR, bm, 0, false, 6);
        if (o.cane) for (i = 0; i < n; i++) plane([w * i / n + 2.2, y0 + 2.2, .1], [w / n - 4.4, 0, 0], [0, y1 - y0 - 4.4, 0], M.linen, 5);
        if (o.flutes) K.flutes(.6, w - .6, y0 + .8, y1 - .8, 0, { pitch: 1.8, depth: .6, gap: .15, m: bm });
        if (o.inlay) for (i = 0; i < n; i++) K.run(K.rect(w * i / n + 2.6, y0 + 2.6, w * (i + 1) / n - 2.6, y1 - 2.6), [[0, 0], [0, .12], [.45, .12], [.45, 0]], M.metal, 0, false, 6);
      });
      if (o.pulls) for (i = 0; i < n; i++) { var c = lerp(x0, x1, (i + .5) / n); if (o.pulls === 'knob') K.ball(c, (y0 + y1) / 2 + 2.5, z0 - .7, .7, M.metal, 8); else tube(function (s) { return [c - 3 + 6 * s, y1 - 2.6, z0 - .5]; }, .3, 6, 6, M.metal); }
      if (o.lineM !== undefined) box(x0 - .1, y0 - .5, z0 - .15, x1 + .1, y0, z1, o.lineM, 8, 'y');
      if (o.legs) K.legs([[x0 + 3.4, z0 + 3], [x1 - 3.4, z0 + 3], [x0 + 3.4, z1 - 3], [x1 - 3.4, z1 - 3]], y0, o.legs, o.legM, o.legR);
      else if (y0 > 2 && o.glow !== false) plane([x0 + 2, y0 - .05, z0 + 2], [x1 - x0 - 4, 0, 0], [0, 0, dp - 4], M.cove, 6);
      var zc = (z0 + z1) / 2;
      K.reseed(71);
      K.vase(x0 + 4.6, zc, top, 12, 3, M.ceramic, 1); K.stems(x0 + 4.6, zc, top + 12, 13, 5);
      K.vase(x1 - 7, zc, K.bookStack(x1 - 7, top, zc, 3, 10, 7, -.2), 5, 1.7, M.ceramic, 2);
      K.bowl(x1 - 24, zc - .5, top, 4.2, 1.8, M.metal);
    }
    /* the two tables by the bed: build(x0, x1, k) draws one and gives back the height of its top */
    function bedsides(zb, build, lamp) {
      [[28, 50], [142, 164]].forEach(function (p, k) {
        piece('side');
        var c = (p[0] + p[1]) / 2, top;
        within(shift(0, zb), function () { top = build(p[0], p[1], k, c, zb); });
        if (lamp) lamp(c, 9.5 + zb, top, k);
        K.reseed(61 + k);
        if (k) K.candle(c + 5, 14 + zb, K.bookStack(c + 5, top, 14 + zb, 2, 7, 5.5, .3), 2.2, 1.2);
        else { K.bowl(c + 5.5, 14.5 + zb, top, 3, 1.5, M.metal); K.vase(c - 6, 15 + zb, top, 5.5, 1.7, M.ceramic, 1); }
      });
    }
    function urn(c, z, top) { K.tableLamp(c, z, top, .9); glow(c, top + 18, z, 11, .14); }
    function orb(c, z, top, o) { K.globeLamp(c, z, top, 15, 4.6, o || {}); glow(c, top + 10.5, z, 10, .14); }
    function corner(fn) {                                   // the reading chair by the window, turned towards the bed
      piece('chair');
      var front = K.norm([-.75, 0, -.66]), side = K.cross([0, 1, 0], front), c0 = [162, 0, 128];
      within(facing([c0[0] - side[0] * 15 - front[0] * 15, 0, c0[2] - side[2] * 15 - front[2] * 15], front), fn);
    }
    function sideTable(fn) { piece('side', 'round'); fn(176, 111); K.reseed(81); }
    function wardrobe(o) {
      o = o || {};
      rbox(0, 3.6, 24, 24, 100, 144, .5, M.joinery, 6);
      box(0, 0, 25, 22, 3.6, 143, M.black, 8, 'y');
      for (var j = 1; j < 6; j++) { var z = 24 + 20 * j; box(24.02, 4, z - .14, 24.1, 99.6, z + .14, M.black, 8, 'X'); }
      if (o.split !== false) box(24.02, 84, 24.4, 24.1, 84.3, 143.6, M.black, 8, 'X');
      [42, 46, 82, 86, 122, 126].forEach(function (z, k) {
        var zz = k % 2 ? z + .5 : z - .5;
        if (o.strip) box(24.1, 10, zz - .35, 24.9, 94, zz + .35, o.pullM === undefined ? M.metal : o.pullM, 8, 'x');
        else if (o.knobs) K.ball(25, 46, zz, .8, M.metal, 8); else tube(function (s) { return [24.9, lerp(o.pull ? o.pull[0] : 34, o.pull ? o.pull[1] : 60, s), zz]; }, .45, 8, 8, o.pullM === undefined ? M.metal : o.pullM);
      });
      within(K.wallFrame(WALLS.D), function () {
        for (var k = 0; k < 6; k++) {
          var u0 = 26 + 20 * k, u1 = 42 + 20 * k;
          if ((o.glass || []).indexOf(k) >= 0) {
            plane([u0 - 1.6, 9, 24.06], [u1 - u0 + 3.2, 0, 0], [0, 72, 0], M.screen, 6);
            K.panel(u0 - 1.6, 9, u1 + 1.6, 81, M.metal, 24.06, [[0, 0], [0, .25], [.35, .25], [.35, 0]]);
            continue;
          }
          if (o.frames === 'cane') { plane([u0 - .4, 9, 24.08], [u1 - u0 + .8, 0, 0], [0, 70, 0], M.linen, 5); K.panel(u0 - .4, 9, u1 + .4, 79, M.joinery, 24, FR); continue; }
          else if (o.frames === 'arch') K.archBand({ u0: u0, u1: u1, y0: 7, spring: 70, rise: 9 }, 24, M.joinery, { w: 1.4, th: .5 });
          else if (o.frames === 'flute') K.flutes(u0 - 1.4, u1 + 1.4, 5, 83, 24, { pitch: 1.9, depth: .45, gap: .2, m: M.joinery });
          else if (o.frames !== false) { K.panel(u0, 7, u1, 81, M.joinery, 24, FR); if (o.frames === 'double') K.panel(u0, 86.5, u1, 97, M.joinery, 24, FR); }
        }
      });
    }

    /* ================= the seven styles ================= */
    var ST = {};

    /* ---- warm marble and brass: a marble panel with brass inlay behind a channelled velvet bed ---- */
    ST['marble-brass'] = {
      skirt: { A: [[0, 30], [162, W]], B: [[0, 40], [128, L]], C: [[0, 62], [170, W]], D: [[0, 24], [144, L]] },
      rug: [36, 44, 156, 140], zb: 1.6,
      A: function () {
        box(30, 0, 0, 162, HC, 1.5, M.stone, 4, 'zy');
        [30, 63, 129, 162].forEach(function (u, i) { var e = i % 3 === 0; box(u - (e ? .45 : .26), 1.2, 0, u + (e ? .45 : .26), HC, e ? 2.1 : 1.72, M.metal, 8, 'zy'); });
        box(30, 0, 0, 162, 1.2, 2.1, M.metal, 8, 'zy');
        [[5, 25], [167, 187]].forEach(function (q) { K.panel(q[0], 12, q[1], 94); });
        within(shift(0, 1.5), function () { K.picture(70, 66, 122, 96, 0, M.metal, 0); });
      },
      C: function () {
        K.door(134, 170, 84); K.panel(8, 12, 54, 98);
        box(62, 0, 0, 130, 100, 1.5, M.stone, 4, 'zy');
        [62, 130].forEach(function (u) { box(u - .4, 0, 0, u + .4, 100.4, 2.1, M.metal, 8, 'zy'); });
        box(62, 100, 0, 130, 100.4, 2.1, M.metal, 8, 'zy');
        tvAt(1.5);
      },
      furnish: function (zb) {
        piece('bed');
        within(shift(0, zb), function () {
          rbox(58, 0, 9, 134, 4.2, 88, .4, M.metal, 6);
          rbox(53, 4, 5, 139, 14.5, 93, 2, M.sofa, 5);
          for (var i = 0; i < 8; i++) { var x = 52 + i * 11, e = i === 0 || i === 7 ? 3.4 : 0; K.soft(x + .12, 11, .9, x + 10.88, 56.5 - e, 4.9, 2.3, M.sofa, { belly: 1.1, seed: i * 3, step: 3.5 }); }
          rbox(51, 9, 0, 141, 11.2, 5.4, .6, M.sofa, 5);
          [50.6, 140.6].forEach(function (x) { rbox(x, 0, 0, x + .8, 55, 5.6, .3, M.metal, 6); });
          rbox(50.6, 57.4, 0, 141.4, 58.2, 5.6, .3, M.metal, 6);
          bedding({ tray: true, throwAt: [64, 90] });
        });
        bedsides(zb, function (x0, x1, k, c, dz) {
          [0, 1, 2, 3].forEach(function (j) { var a = PI / 4 + j * PI / 2, s = Math.sin(a), co = Math.cos(a); K.rod([c + 7.6 * co, 0, 10 + 7.6 * s], [c + 6.6 * co, 17.2, 10 + 6.6 * s], .5, M.metal, 8); });
          tube(function (s) { var a = s * 2 * PI; return [c + 7.3 * Math.cos(a), 5, 10 + 7.3 * Math.sin(a)]; }, .32, 40, 6, M.metal);
          within(shift(17, dz), function () { K.drum(c, 10, 9.6, 6, M.stone, { flutes: 24, footM: M.metal, topM: M.stone }); });
          return 23;
        }, function (c, z, top) { orb(c, z, top); });
        piece('bench');
        K.ottoman(64, 99 + zb, 128, 114 + zb, 18, M.sofa, { plain: true, feet: 'pin', lh: 9, legM: M.metal, legR: .55, apronM: M.metal });
        K.soft(100, 18.4, 101.2 + zb, 122, 20.8, 112 + zb, 1, M.accent, { crown: .35, seed: 8 });
        K.reseed(67); K.bookStack(76, 18.7, 106.5 + zb, 2, 10, 7.5, .2);
        unit({ off: 1.5, m: M.stone, y0: 18, y1: 22.5, lineM: M.metal, doors: 1, depth: 14, glow: true });
        corner(function () { K.chair(30, 30, M.sofa, { legM: M.metal, cushion: [7, .1] }); });
        piece('lamp', 'round'); K.coneLamp(181, 158, 58, { m: M.metal }); glow(181, 52, 158, 12, .12);
        sideTable(function (x, z) { K.pinTable(x, z, 6, 20, M.stone, M.metal); K.bowl(x + 1.5, z - 2, K.bookStack(x - .5, 20, z + .5, 2, 7.5, 5.5, .5), 1.9, 1.5, M.ceramic); });
      },
      wardrobe: { frames: false, glass: [2, 3], strip: true },
      light: 'drum'
    };

    /* ---- walnut modern: fluted walnut to the ceiling with two lit reveals, a low platform bed ---- */
    ST.walnut = {
      plant: function (x, z) { K.bush(x, z, 0, 7, 24, 42, 24, 5, M.pot); },
      skirt: { A: [], B: [[0, 40], [128, L]], C: [[0, 62], [170, W]], D: [[0, 24], [144, L]] },
      rug: [30, 50, 162, 142], zb: 4.4,
      A: function () {
        var D = 4.2, f = { pitch: 2.4, depth: 1.1, gap: .3, m: M.feature };
        [[0, 26], [52, 140], [166, W]].forEach(function (q) { K.flutes(q[0], q[1], 0, HC, D - 1.1, f); });
        [[26, 52], [140, 166]].forEach(function (q) {
          K.nicheWall(q[0], q[1], HC, D, M.feature, [{ u0: q[0] + 2, u1: q[1] - 2, y0: 30, spring: 96, flat: true, backM: M.wood, revealM: M.wood, lit: true }], { openEnds: true });
          plane([q[0] + 2.06, 31, 1], [0, 64, 0], [0, 0, .7], M.cove, 6); plane([q[1] - 2.06, 31, 1], [0, 0, .7], [0, 64, 0], M.cove, 6);
        });
        within(shift(0, D), function () { K.picture(72, 54, 120, 92, 0, M.wood, 2.2); });
      },
      C: function () {
        K.door(134, 170, 84);
        plane([62, 0, .3], [68, 0, 0], [0, HC, 0], M.feature, 5);
        K.slats(62, 130, 0, HC, .3, { w: 2.2, gap: .85, depth: 1.5, m: M.feature });
        rbox(70, 38, 1.8, 122, 76, 2.6, .2, M.wood, 6);
        tvAt(2.6);
      },
      furnish: function (zb) {
        piece('bed');
        within(shift(0, zb), function () {
          rbox(60, 0, 12, 132, 5.2, 86, .3, M.black, 8);
          rbox(44, 5, 1.5, 148, 9.6, 99, .5, M.wood, 6);
          rbox(38, 12, 0, 154, 40, 2.6, .5, M.wood, 6);
          box(38.4, 9.6, .4, 153.6, 12, 2.2, M.black, 8, 'yY');
        });
        within(shift(-4, zb), function () { bedding({ throwAt: [56, 90] }); });
        bedsides(zb, function (x0, x1) {
          rbox(x0 - 1, 11, 0, x1 + 1, 19.5, 16, .4, M.wood, 5); box(x0 - .4, 15.1, 16, x1 + .4, 15.35, 16.08, M.black, 8, 'z');
          plane([x0, 10.95, 1.5], [x1 - x0, 0, 0], [0, 0, 12], M.cove, 6);
          return 19.5;
        }, function (c, z, top, k) { K.globeLamp(c - 5 + k * 10, z + 1, top, 13, 4, { m: M.black }); glow(c - 5 + k * 10, top + 9, z + 1, 9, .14); });
        piece('bench');
        K.soft(66, 12.6, 104 + zb, 126, 17, 118 + zb, 1.6, M.accent, { crown: .5, seed: 4, step: 4 });
        [[66, 70], [122, 126]].forEach(function (q) { rbox(q[0], 0, 104.6 + zb, q[1], 12.8, 117.4 + zb, .4, M.wood, 6); });
        rbox(66, 10.6, 105 + zb, 126, 12.8, 117 + zb, .3, M.wood, 6);
        K.reseed(67); K.bookStack(78, 17.2, 111 + zb, 2, 10, 7.5, .2);
        unit({ off: 1.8, flutes: true, y0: 11, y1: 24, doors: 1 });
        corner(function () { K.slingChair(30, 30, { cushion: 1 }); });
        piece('lamp', 'round'); K.coneLamp(181, 158, 56); glow(181, 50, 158, 12, .12);
        sideTable(function (x, z) { rbox(x - 6, 0, z - 6, x + 6, 17, z + 6, .4, M.wood, 5); K.bowl(x + 1.5, z - 2, K.bookStack(x - .5, 17, z + .5, 2, 7.5, 5.5, .5), 1.9, 1.5, M.ceramic); });
      },
      wardrobe: { frames: false, strip: true, pullM: M.metal },
      light: 'drum'
    };

    /* ---- ivory classic: wainscoting and a crowned panel behind a buttoned bed with turned posts ---- */
    var DEEP = [[9, 0], [9, .5], [8.2, .7], [7.9, 1.3], [6.9, 1.5], [6.1, 1.2], [5.3, 1.9], [4.2, 2.3], [2.9, 3.2], [2, 4.4], [1.6, 5.6], [.8, 5.8], [.6, 6.5], [0, 6.6]];
    function wainscot(spans) {
      spans.forEach(function (q) {
        K.rail(q[0], q[1], 39, M.trim);
        K.panels(q[0] + 4, q[1] - 4, 10, 35, q[2], 4, M.paint);
        if (q[3]) K.panels(q[0] + 4, q[1] - 4, 46, 94, q[3], 4, M.paint);
      });
    }
    ST['ivory-classic'] = {
      plant: function (x, z) { K.tree(x, z, 8.5, 14, 60, 11); },
      cornice: DEEP,
      skirt: { A: [[0, W]], B: [[0, 40], [128, L]], C: [[0, 134], [170, W]], D: [[0, 24], [144, L]] },
      rug: [32, 44, 160, 142], zb: 1.4,
      A: function () {
        wainscot([[0, 44, 2, 2], [148, W, 2, 2], [44, 148, 4, 0]]);
        K.archBand({ u0: 50, u1: 142, y0: 46, spring: 80, rise: 13, tip: 2 }, 0, M.paint, { w: 2.2, th: .8 });      // the crowned panel over the bed
        K.archBand({ u0: 55, u1: 137, y0: 50, spring: 79, rise: 10, tip: 1.5 }, 0, M.paint, { w: 1.1, th: .5 });
        rbox(91, 92, 0, 101, 97.5, 1.5, 1.2, M.trim, 3); K.ball(96, 95, 1.9, 1.5, M.metal, 14, 1);
        K.picture(71, 65.5, 91, 85.5, 1, M.metal, 1.8); K.picture(101, 65.5, 121, 85.5, 2, M.metal, 1.8);
      },
      B: function () { wainscot([[0, 34, 1, 1], [134, L, 1, 1]]); },
      C: function () {
        K.door(134, 170, 84);
        wainscot([[0, 130, 5, 0]]);
        K.panel(8, 46, 54, 94); K.panel(62, 38.5, 130, 80);
        tvAt(.4);
      },
      furnish: function (zb) {
        piece('bed');
        within(shift(0, zb), function () {
          rbox(53, 6, 4, 139, 15.2, 94, 1.6, M.sofa, 5);
          [[51.5, 2.6, 64], [140.5, 2.6, 64], [51.5, 94.6, 30], [140.5, 94.6, 30]].forEach(function (p) { K.turned(p[0], p[1], 0, p[2], 2.2, M.wood); K.ball(p[0], p[2] + 1.6, p[1], 1.9, M.wood, 14, 1.1); });
          rbox(53.5, 9, .6, 138.5, 55, 5.2, 2, M.sofa, 2.6, function (p) {
            var u = (p[0] - CX) / 42.5, t = Math.max(0, (p[1] - 30) / 25), c = Math.cos(PI * Math.min(1, Math.abs(u)) / 2);
            return [p[0], p[1] + 7 * c * c * t * t, p[2] + (p[2] > 3 ? .7 * (1 - u * u) : 0)];
          });
          for (var i = 0; i < 8; i++) for (var j = 0; j < 3; j++) { var x = 59 + i * 10.6 + (j % 2 ? 5.3 : 0); if (x < 135) K.ball(x, 28 + j * 7.5, 5.75, .6, M.sofa, 8, 1); }
          rbox(53.5, 8, 93, 138.5, 26, 96, 1.2, M.sofa, 4); rbox(52.6, 26, 92.6, 139.4, 28, 96.4, .6, M.wood, 5);
        });
        within(shift(1.5, zb), function () { bedding({ bolster: true }); });
        bedsides(zb, function (x0, x1) {
          var c = (x0 + x1) / 2, wave = function (x) { return 1.5 * Math.cos((x - c) / (x1 - x0) * 2 * PI); };
          var front = function (p) { return [p[0], p[1], p[2] + (p[2] > 9 ? wave(p[0]) : 0)]; };
          rbox(x0, 5, 1, x1, 25, 16.4, .5, M.wood, 1.8, front); rbox(x0 - .7, 25, .4, x1 + .7, 26.4, 17.2, .4, M.wood, 1.8, front);
          K.legs([[x0 + 1.7, 2.6], [x1 - 1.7, 2.6], [x0 + 1.7, 14.6], [x1 - 1.7, 14.6]], 5, 'turned', M.wood, 1.3);
          [11.7, 18.3].forEach(function (y) { tube(function (s) { var x = lerp(x0 + .8, x1 - .8, s); return [x, y, 16.42 + wave(x)]; }, .13, 16, 4, M.black); });
          [8.4, 15, 21.6].forEach(function (y) { [c - 5.5, c + 5.5].forEach(function (x) { K.ball(x, y, 16.9 + wave(x), .62, M.metal, 8); }); });
          return 26.4;
        }, urn);
        piece('bench');
        K.ottoman(64, 100 + zb, 128, 116 + zb, 18.5, M.accent, { feet: 'turned', lh: 6, legR: 1.4, pitch: 6.4 });
        unit({ m: M.joinery, topM: M.stone, y0: 5, y1: 26, frames: true, pulls: 'knob', legs: 'bun', legM: M.joinery, legR: 1.8, depth: 15 });
        corner(function () { K.wingChair(30, 29, M.sofa, { cushion: 6 }); });
        piece('lamp', 'round'); K.floorLamp(181, 158, 58); glow(181, 62, 158, 12, .12);
        sideTable(function (x, z) { K.pedestal(x, z, 6.4, 21, M.wood, M.wood, { vase: true, foot: 4.4 }); K.bowl(x + 1.5, z - 2, K.bookStack(x - .5, 21, z + .5, 2, 7.5, 5.5, .5), 1.9, 1.5, M.ceramic); });
        piece('light', 'none'); K.chandelier(CX, 84, H, 17, 6, 11); glow(CX, 101, 84, 24, .08);
      },
      wardrobe: { frames: 'double', knobs: true },
      light: 'none'
    };

    /* ---- jaipur jewel: a great cusped arch behind a four-poster bed, lattice either side of the screen ---- */
    ST.jaipur = {
      plant: function (x, z) { K.bush(x, z, 0, 9.5, 14, 36, 36, 9, M.metal); },
      skirt: { A: [], B: [[0, 40], [128, L]], C: [[0, 134], [170, W]], D: [[0, 24], [144, L]] },
      rug: [32, 48, 160, 144], zb: 5.2, entry: [96, 137], look: [96, 36, 20],
      A: function () {
        var D = 5, n = function (u0, u1) { return { u0: u0, u1: u1, y0: 44, spring: 66, rise: 12, cusps: 5, cuspDepth: .12, tip: 2.6, backM: M.feature, edgeM: M.metal }; };
        K.nicheWall(0, W, HC, D, M.paint, [n(10, 34), n(158, 182), { u0: 42, u1: 150, y0: 0, spring: 64, rise: 30, cusps: 7, cuspDepth: .09, tip: 4, backM: M.feature, edgeM: M.metal, edge: .6 }], { openEnds: true });
        within(shift(0, .2), function () { K.reseed(13); K.vase(22, 2.6, 45.2, 9, 2.8, M.metal, 0); K.vase(170, 2.6, 45.2, 10, 2.6, M.ceramic, 1); });
        within(shift(0, .12), function () { K.picture(84, 69, 108, 91, 2, M.metal, 1.2); });
      },
      C: function () {
        K.door(134, 170, 84);
        [[8, 54], [62, 70.5], [121.5, 130]].forEach(function (q) {
          plane([q[0], 14, .15], [q[1] - q[0], 0, 0], [0, 82, 0], M.feature, 6);
          K.lattice(q[0], 14, q[1], 96, .15, { cell: 4.4, w: .8, m: M.wood, depth: 1.1 });
        });
        rbox(70.5, 36, 0, 121.5, 78, 1.2, .3, M.wood, 6);
        tvAt(1.2);
      },
      furnish: function (zb) {
        piece('bed');
        within(shift(0, zb), function () {
          rbox(52, 7, 3, 140, 15.6, 95, .6, M.wood, 6);
          [[51.5, 2.8], [140.5, 2.8], [51.5, 95.2], [140.5, 95.2]].forEach(function (p) { K.turned(p[0], p[1], 0, 44, 2.4, M.wood); K.turned(p[0], p[1], 44, 43, 1.9, M.wood); K.ball(p[0], 88.6, p[1], 1.8, M.metal, 12, 1.2); });
          [[51.5, 2.8, 140.5, 2.8], [51.5, 95.2, 140.5, 95.2], [51.5, 2.8, 51.5, 95.2], [140.5, 2.8, 140.5, 95.2]].forEach(function (q) { rbox(Math.min(q[0], q[2]) - 1, 85, Math.min(q[1], q[3]) - 1, Math.max(q[0], q[2]) + 1, 87, Math.max(q[1], q[3]) + 1, .3, M.wood, 6); });
          box(53.5, 14, 1.2, 138.5, 40, 3.2, M.wood, 6, 'z');
          K.archBand({ u0: 53.5, u1: 138.5, y0: 14, spring: 40, rise: 17, cusps: 5, cuspDepth: .1, tip: 3 }, 1.2, M.wood, { w: 3.4, th: 2.6, fillM: M.sofa });
        });
        within(shift(1.2, zb), function () { bedding({ bolster: true }); });
        bedsides(zb, function (x0, x1) {
          rbox(x0, 3.4, 1, x1, 23, 17, .5, M.wood, 4); rbox(x0 - .5, 23, .5, x1 + .5, 24.4, 17.5, .3, M.stone, 4);
          K.legs([[x0 + 1.8, 2.8], [x1 - 1.8, 2.8], [x0 + 1.8, 15.2], [x1 - 1.8, 15.2]], 3.4, 'bun', M.wood, 1.6);
          K.run(K.rect(x0 + 2.4, 6, x1 - 2.4, 20.4), [[0, 0], [0, .12], [.45, .12], [.45, 0]], M.metal, 17, false, 6);
          K.ball((x0 + x1) / 2, 13.2, 17.7, .8, M.metal, 8);
          return 24.4;
        }, urn);
        piece('bench');
        rbox(66, 3, 101 + zb, 126, 19, 117 + zb, .6, M.wood, 5); rbox(65.4, 19, 100.4 + zb, 126.6, 21, 117.6 + zb, .8, M.wood, 5);
        K.legs([[68, 103 + zb], [124, 103 + zb], [68, 115 + zb], [124, 115 + zb]], 3, 'bun', M.wood, 1.7);
        [[66, 101], [126, 101], [66, 117], [126, 117]].forEach(function (p) { box(p[0] - 1.4, 3, p[1] + zb - 1.4, p[0] + 1.4, 19.1, p[1] + zb + 1.4, M.metal, 8); });
        box(94.5, 10, 100.7 + zb, 97.5, 15, 101 + zb, M.metal, 8, 'Z');
        K.soft(80, 21, 102.6 + zb, 112, 23.6, 115.4 + zb, 1.1, M.accent, { crown: .4, seed: 8 });
        unit({ off: 1.2, topM: M.stone, y0: 6, y1: 24, inlay: true, pulls: 'knob', legs: 'turned', legR: 1.4, depth: 15 });
        corner(function () { K.frameChair(29, 28, M.sofa, { finials: true, arch: 2.2, seat: 16.5, backH: 31, armH: 23, bolster: true }); });
        piece('lamp', 'round'); K.lantern(181, 48, 158, 7.5, { stand: 0, squash: 1.25, m: M.metal }); glow(181, 48, 158, 12, .13);
        sideTable(function (x, z) { K.polyTable(x, z, 6.6, 20, 6, M.wood, { inlay: [5], legEvery: 2 }); K.vase(x, z, 20.05, 6, 2, M.metal, 2); });
        piece('light', 'none'); K.hexLantern(CX, 122, H, 12, 6, 11); glow(CX, 96, 122, 22, .08);
      },
      wardrobe: { frames: 'arch', knobs: true },
      light: 'none'
    };

    /* ---- soft japandi: plain plaster, a slatted oak panel for a headboard, a low oak platform ---- */
    ST.japandi = {
      plant: function (x, z) { K.tree(x, z, 7, 18, 74, 3); },
      skirt: { A: [[0, 52], [140, W]], B: [[0, 40], [128, L]], C: [[0, 134], [170, W]], D: [[0, 24], [144, L]] },
      rug: [34, 52, 158, 140], zb: 2.8,
      A: function () {
        plane([52, 0, .3], [88, 0, 0], [0, 76, 0], M.feature, 5);
        K.slats(52, 140, 0, 76, .3, { w: 1.3, gap: 1.25, depth: 2, m: M.feature });
        rbox(51, 76, 0, 141, 78, 3.4, .3, M.wood, 6);
        K.picture(150, 52, 172, 82, 0, M.wood, 2.6);
      },
      C: function () { K.door(134, 170, 84); rbox(66, 84, 0, 126, 85.6, 7, .3, M.wood, 5); tvAt(0); within(shift(0, 0), function () { K.reseed(17); K.vase(76, 3.6, 85.6, 8, 2.6, M.ceramic, 0); K.bowl(112, 3.6, 85.6, 3.4, 2, M.ceramic); }); },
      furnish: function (zb) {
        piece('bed');
        within(shift(0, zb), function () {
          rbox(54, 0, 10, 138, 3.4, 90, .3, M.black, 8);
          rbox(42, 3.2, 0, 150, 7.6, 101, .5, M.wood, 6);
        });
        within(shift(-6, zb), function () { bedding({ throwAt: [72, 90], backM: M.accent }); });
        bedsides(zb, function (x0, x1) {
          rbox(x0 + 1, 15.4, 1, x1 - 1, 17, 17, .3, M.wood, 5);
          K.legs([[x0 + 2.1, 2.1], [x1 - 2.1, 2.1], [x0 + 2.1, 15.9], [x1 - 2.1, 15.9]], 15.4, 'block', M.wood, .9);
          for (var i = 0; i < 6; i++) rbox(x0 + 1.6, 5, 2.2 + i * 2.4, x1 - 1.6, 5.8, 3.8 + i * 2.4, .15, M.wood, 6);
          [x0 + 1.7, x1 - 2.5].forEach(function (x) { for (var j = 0; j < 4; j++) rbox(x, 5.8, 4.2 + j * 3, x + .8, 15.4, 5.4 + j * 3, .15, M.wood, 6); });
          return 17;
        }, function (c, z, top) { K.lantern(c, top + 9.5, z, 5.4, { stand: top, squash: 1.45 }); glow(c, top + 9.5, z, 10, .14); });
        piece('bench');
        for (var i = 0; i < 6; i++) rbox(68, 14.4, 103.4 + zb + i * 2.2, 124, 15.8, 105 + zb + i * 2.2, .2, M.wood, 6);
        [[70, 73], [119, 122]].forEach(function (q) { rbox(q[0], 0, 103.6 + zb, q[1], 14.5, 116.2 + zb, .3, M.wood, 6); });
        K.reseed(67); K.bookStack(80, 15.9, 110 + zb, 2, 10, 7.5, .2); K.soft(100, 15.8, 104.4 + zb, 120, 18, 115.4 + zb, 1, M.linen, { crown: .3, seed: 8 });
        unit({ x0: 58, x1: 134, y0: 4, y1: 15, doors: 4, legs: 'block', legM: M.wood, legR: 1, depth: 15 });
        corner(function () { K.frameChair(29, 28, M.sofa, { slats: 5, seat: 14.5, backH: 28, armH: 21, cushion: 6 }); });
        piece('lamp', 'round'); K.lantern(181, 24, 158, 7, { stand: 0, squash: 1.6 }); glow(181, 26, 158, 12, .12);
        sideTable(function (x, z) { K.pedestal(x, z, 6, 17, M.wood, M.wood, { foot: 4 }); K.bowl(x + 1.5, z - 2, K.bookStack(x - .5, 17, z + .5, 2, 7.5, 5.5, .5), 1.9, 1.5, M.ceramic); });
        piece('light', 'none'); K.lantern(CX, 84, 112, 10.5, { hang: H, squash: .82 }); glow(CX, 84, 112, 24, .09);
      },
      wardrobe: { frames: 'cane', split: false, pull: [38, 62], pullM: M.black },
      light: 'none'
    };

    /* ---- monochrome luxe: a dark fluted panel with gold lines, a bed like one upholstered block ---- */
    ST.monochrome = {
      plant: function (x, z) { K.bush(x, z, 0, 6.5, 26, 40, 22, 13, M.black); },
      skirt: { A: [[0, 30], [162, W]], B: [[0, 40], [128, L]], C: [[0, 62], [170, W]], D: [[0, 24], [144, L]] },
      rug: [30, 46, 162, 144], zb: 2,
      A: function () {
        K.flutes(30, 162, 1.2, HC - 1, .4, { pitch: 2.75, depth: 1.2, gap: .45, m: M.feature });
        plane([30, 0, .4], [132, 0, 0], [0, 1.2, 0], M.metal, 8);
        [30, 162].forEach(function (u) { box(u - .22, 0, 0, u + .22, HC, 2, M.metal, 8, 'zy'); });
        box(30, HC - 1, 0, 162, HC - .5, 2, M.metal, 8, 'zy');
        within(shift(0, 1.6), function () { K.picture(74, 66, 118, 96, 0, M.black, 2.4, M.metal); });
        [[15, 64], [177, 64]].forEach(function (p) { rbox(p[0] - .8, p[1] - 16, 0, p[0] + .8, p[1] + 16, 1.5, .4, M.metal, 4); rbox(p[0] - .5, p[1] - 15, 1.5, p[0] + .5, p[1] + 15, 2.1, .3, M.glass, 4); glow(p[0], p[1], 2.4, 9, .12, 'A'); });
      },
      C: function () {
        K.door(134, 170, 84);
        box(62, 0, 0, 130, HC, 1.6, M.stone, 4, 'zy');
        [62, 130].forEach(function (u) { box(u - .22, 0, 0, u + .22, HC, 1.9, M.metal, 8, 'zy'); });
        [20, 44].forEach(function (u) { K.inlay(u - .2, 6.8, u + .2, HC - 6, 0); });
        tvAt(1.6);
      },
      furnish: function (zb) {
        piece('bed');
        within(shift(0, zb), function () {
          box(54.5, 0, 7, 137.5, 2, 92, M.metal, 8, 'yY');
          rbox(51, 2, 2, 141, 15.4, 95.4, 1.6, M.sofa, 5);
          rbox(45, 2, 0, 147, 56, 6.4, 2.4, M.sofa, 4);
          [79, 113].forEach(function (x) { box(x - .14, 5, 6.4, x + .14, 53, 6.46, M.black, 8, 'z'); });
          box(45.4, 0, .4, 146.6, 2, 6, M.metal, 8, 'yY');
        });
        bedsides(zb, function (x0, x1, k, c) { K.drum(c, 9.8, 9, 20, M.black, { footM: M.metal }); lathe(c, 9.8, [[9.06, 16.6], [9.06, 17]], 48, M.metal, { step: 99 }); return 20; },
          function (c, z, top) { orb(c, z, top, { footM: M.black }); });
        within(shift(0, zb), function () { bedding({ bands: [[66, 75, M.accent], [78, 80.5, M.metal], [83.5, 92, M.accent]] }); });
        piece('bench');
        box(66, 0, 101.5 + zb, 126, 2, 115.5 + zb, M.metal, 8, 'yY');
        K.soft(64, 2, 100 + zb, 128, 17.4, 117 + zb, 2.2, M.accent, { crown: .7, seed: 4, step: 4 });
        K.reseed(67); K.bookStack(78, 17.8, 108 + zb, 2, 10, 7.5, .2);
        unit({ off: 1.6, y0: 2.2, y1: 20, lineM: M.metal, doors: 3, depth: 15, glow: false });
        box(64.6, 0, L - 1.8 - 14.4, 127.4, 2.2, L - 1.8, M.metal, 8, 'yY');
        corner(function () { K.couch(31, 30, M.sofa, { seats: 1, arm: 5.5, armH: 21.5, backH: 27.5, seat: 16, back: 6.5, base: 'plinth', lh: 2.4, lineM: M.metal, cushions: [[15.5, 6.6, .06]] }); });
        piece('lamp', 'round'); K.sphereLamp(181, 158, 58, { spheres: [5.4, 4.2, 3.4, 2.7] }); glow(181, 52, 158, 12, .12);
        sideTable(function (x, z) { K.blockTable(x - 5.5, z - 5.5, x + 5.5, z + 5.5, 18, M.stone, {}); K.bowl(x + 1.5, z - 2, K.bookStack(x - .5, 18, z + .5, 2, 7.5, 5.5, .5), 1.9, 1.5, M.metal); });
        piece('light', 'none'); K.ringLight(CX, 84, H, 13, 15, 9.5); glow(CX, 99, 84, 24, .07);
      },
      wardrobe: { frames: 'flute', split: false, pull: [28, 72] },
      light: 'none'
    };

    /* ---- terracotta and sand: plaster with arched niches, a rounded bed with an arched headboard ---- */
    ST.terracotta = {
      plant: function (x, z) { K.tree(x, z, 9, 15, 64, 23); },
      skirt: { A: [], B: [[0, 40], [128, L]], C: [[0, 58], [170, W]], D: [[0, 24], [144, L]] },
      rug: [34, 50, 158, 142], zb: 6.2,
      A: function () {
        var D = 6, n = function (u0, u1) { return { u0: u0, u1: u1, y0: 36, spring: 60, rise: 12.5, backM: M.feature }; };
        K.nicheWall(0, W, HC, D, M.paint, [n(26.5, 51.5), n(140.5, 165.5), { u0: 58, u1: 134, y0: 0, spring: 58, rise: 38, backM: M.feature, depth: 2.4 }], { openEnds: true });
        within(shift(0, .2), function () { K.reseed(13); K.vase(39, 3, 37.2, 9, 3, M.pot, 0); K.vase(153, 3, 37.2, 7.5, 3.2, M.pot, 2); K.vase(160, 3.2, 37.2, 5, 1.8, M.ceramic, 1); });
        within(shift(0, 3.6), function () { K.picture(83, 70, 109, 90, 0, M.wood, 1.8); });
      },
      C: function () {
        K.door(134, 170, 84);
        K.nicheWall(58, 134, 98, 5, M.paint, [{ u0: 66, u1: 126, y0: 30, spring: 66, rise: 24, backM: M.feature }]);
        plane([58, 98, 0], [0, 0, 5], [76, 0, 0], M.paint, 5);
        tvAt(.2);
        K.archBand({ u0: 12, u1: 48, y0: 6.8, spring: 60, rise: 18 }, 0, M.paint, { w: 2.2, th: .9, fillM: M.feature });
      },
      furnish: function (zb) {
        piece('bed');
        within(shift(0, zb), function () {
          rbox(56, 0, 8, 136, 2.4, 90, .3, M.wood, 8);
          rbox(50.5, 2, 2, 141.5, 15.2, 96, 5, M.sofa, 4);
          rbox(52, 4, 0, 140, 58, 5.4, 2.4, M.sofa, 2.4, function (p) {
            var u = Math.min(1, Math.abs(p[0] - CX) / 44), k = Math.sqrt(Math.max(.02, 1 - u * u * .985));
            return [p[0], p[1] > 22 ? 22 + (p[1] - 22) * k : p[1], p[2]];
          });
        });
        within(shift(-1, zb), function () { bedding({ backM: M.sofa, bolster: true, throwAt: [62, 90] }); });
        bedsides(zb, function (x0, x1, k, c) { K.pedestal(c, 9.8, 9.4, 21, M.stone, M.stone, { th: 2.4, foot: 6.4 }); return 21; }, urn);
        piece('bench');
        K.ottoman(66, 102 + zb, 126, 116 + zb, 17, M.sofa, { plain: true, feet: 'block', lh: 2.6, legM: M.wood, legR: 1.6 });
        K.soft(98, 17.3, 103.4 + zb, 120, 19.6, 114.6 + zb, 1, M.accent, { crown: .35, seed: 8 });
        K.reseed(67); K.bookStack(78, 17.5, 109 + zb, 2, 10, 7.5, .2);
        unit({ x0: 68, x1: 124, off: 5, m: M.joinery, topM: M.stone, y0: 0, y1: 19, cane: true, doors: 3, depth: 13, glow: false });
        corner(function () { K.caneChair(28, 27, { cushion: 6 }); });
        piece('lamp', 'round'); K.globeLamp(181, 158, 0, 56, 6, { m: M.metal }); glow(181, 50, 158, 12, .13);
        sideTable(function (x, z) { K.drum(x, z, 6, 18, M.stone, { groove: 1.2 }); K.bowl(x + 1.5, z - 2, K.bookStack(x - .5, 18, z + .5, 2, 7.5, 5.5, .5), 1.9, 1.5, M.ceramic); });
        piece('light', 'none'); K.domeLight(CX, 112, H, 18, 12.5, M.shade); glow(CX, 98, 112, 24, .08);
      },
      wardrobe: { frames: 'arch', split: false },
      light: 'none'
    };

    var S = ST[style] || ST[STYLES[0]];

    /* ---------------- walls ---------------- */
    K.walls(spec, function (k) {
      piece('wall', 'none');
      if (k === 'B') K.windowAt(40, 128, 8, 96, 3);
      if (S[k]) S[k]();
    }, { skirt: S.skirt, cornice: S.cornice });
    K.floor(W, L, 2.2);

    /* ---------------- furniture ---------------- */
    group('furn');
    piece('rug', 'rug');
    K.rug(S.rug[0], S.rug[1], S.rug[2], S.rug[3]);
    S.furnish(S.zb || 0);
    piece('plant', 'round'); if (S.plant) S.plant(178, 17 + (S.zb > 4 ? 4 : 0)); else K.tree(178, 17 + (S.zb > 4 ? 4 : 0), 8, 15, 66, 19);

    /* the light in the tray: a wide, shallow drum (it goes with the ceiling) */
    group('ceil');
    piece('light', 'none');
    if (S.light === 'drum') {
      lathe(CX, 84, [[0, H - 6.4], [15, H - 6.4], [15.6, H - 6], [15.6, H - 3], [12, H - 2.2], [3, H - .4], [0, H]], 64, M.glass, { step: 1.5 });
      lathe(CX, 84, [[15.8, H - 6.6], [15.8, H - 5.6]], 64, M.metal);
      glow(CX, H - 6, 84, 22, .06, 'ceil');
    }

    /* ---------------- tall things that go with their wall ---------------- */
    group('tallD');
    piece('wardrobe');
    wardrobe(S.wardrobe);

    group('tallB');
    piece('curtain', 'none');
    within(K.wallFrame(WALLS.B), function () {
      K.pole(14, 154, 98.6, 6.4);
      K.drape(16, 48, .4, 97.8, 6, .7, 6.4); K.drape(120, 152, .4, 97.8, 6, 1.9, 6.4);
      group('seeB'); piece('curtain', 'none');
      surf(range(120), range(18), function (s, t) {
        var y = .6 + 97.6 * t;
        return [lerp(42, 126, s), y, 3.4 + .45 * Math.sin(s * 2 * PI * 21) + .15 * Math.sin(s * 2 * PI * 50)];
      }, M.sheer, { out: function () { return [0, 0, 1]; } });
    });

    /* ---------------- ceiling ---------------- */
    K.ceiling(W, L, H, HC, [30, 26, 162, 142], DOWN);
    DOWN.forEach(function (p) { glows.push([p[0], HC - .5, p[1], 5, .3, 'ceil']); });
    var out = { rug: S.rug, glows: glows };
    if (S.entry) { out.entry = S.entry; out.look = S.look; }
    return out;
  }

  var spec = {
    id: 'bedroom', name: 'Bedroom', WALLS: WALLS, size: [W, L], H: H, Hc: HC, make: make, styles: STYLES,
    openings: [{ wall: 'B', u: [40, 128], kind: 'window', cols: 3, y: [8, 96] }, { wall: 'C', u: [134, 170], kind: 'door' }],
    skirt: { A: [], B: [[0, 40], [128, L]], C: [[0, 62], [170, W]], D: [[0, 24], [144, L]] },
    tall: { tallB: 'B', tallD: 'D', seeB: 'B' },
    caps: { D: [[0, 24, 24, 144]] }, capTone: 5, keepCut: { tallD: 1 },
    softboxes: [
      [[.19, .195, .205], [36, H - 3, 30], [120, 0, 0], [0, 0, 108], [0, -1, 0]],
      [[.092, .095, .1], [3, 24, 20], [0, 0, 128], [0, 64, 0], [1, 0, 0]]
    ],
    view: {
      /* the kitchens' finish: shade from the room's corners and the view's depth, pools under the downlights,
         daylight washing in from the window, softer plaster, emitters with a knee */
      finish: { sun: .55, sunDir: [-1, -.85, .3], ao: .6, lamp: .42, soft: 260, vignette: .25, tray: [30, 26, 162, 142], contact: 9, boxes: [], casters: [], lines: [], blobs: [],
        spots: DOWN.map(function (d) { return [d[0], HC - .3, d[1], 1500, .6, .88, 0]; }) },
      exposure: 1.45, balance: [1.0, .985, .965],
      start: { yaw: -36, pitch: 38 }, centre: [96, 28, 84],
      entry: [46, 124], look: [104, 32, 22],
      env: [96, 52, 90], rug: [36, 44, 156, 140],
      glows: []
    }
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = spec;
  else (host.Rooms = host.Rooms || {}).bedroom = spec;
})(this);
