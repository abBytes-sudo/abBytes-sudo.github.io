/* The balcony: an original design, a 15 by 8 ft sit-out off the living room of a builder floor, under
   the slab of the floor above. The house wall behind you (a glazed door and a window), solid side
   walls, and at the front a parapet with a railing over it, open to the sky and the trees. Four
   styles, one for each look: a teak swing, a garden, a lounge, a baithak.
   Built on js/kit.js, js/forms.js, js/fixtures.js and js/furniture.js. After any change here run:
   node tools/bake.js balcony       World: x west to east 0..180, z from the house wall 0..96. */
(function (host) {
  'use strict';
  var PI = Math.PI;
  var W = 180, L = 96, H = 114, PAR = 34;

  var WALLS = {
    A: { len: W, o: [0, 0, 0], U: [1, 0, 0], N: [0, 0, 1] },          // the house: a glazed door and a window
    B: { len: L, o: [W, 0, 0], U: [0, 0, 1], N: [-1, 0, 0] },         // a side wall
    C: { len: W, o: [W, 0, L], U: [-1, 0, 0], N: [0, 0, -1] },        // the parapet, open above
    D: { len: L, o: [0, 0, L], U: [0, 0, -1], N: [1, 0, 0] }          // a side wall: the feature
  };
  var STYLES = ['swing', 'garden', 'lounge', 'baithak'];
  var DOWN = [[44, 40], [136, 40], [90, 40]];
  var SKIRT = { A: [[0, 16], [76, W]], B: [[0, L]], C: [[0, W]], D: [[0, L]] };

  function make(K, style) {
    var M = K.M, box = K.box, rbox = K.rbox, lathe = K.lathe, tube = K.tube, plane = K.plane, surf = K.surf, range = K.range,
        lerp = K.lerp, within = K.within, piece = K.piece, group = K.group;
    var glows = [];
    var glow = function (x, y, z, r, k, tag) { glows.push([x, y, z, r, k, tag || null]); };
    /* draw fn in a frame centred on (cx, cz) facing dir, for something w wide and d deep built from its back-left corner */
    function place(cx, cz, w, d, dir, fn) {
      var l = Math.hypot(dir[0], dir[2]), Z = [dir[0] / l, 0, dir[2] / l], X = [Z[2], 0, -Z[0]];
      within(K.facing([cx - X[0] * w / 2 - Z[0] * d / 2, 0, cz - X[2] * w / 2 - Z[2] * d / 2], Z), fn);
    }
    /* the same for something built centred on x = 0 with its back at z = 0 */
    function placeC(cx, cz, d, dir, fn) {
      var l = Math.hypot(dir[0], dir[2]), Z = [dir[0] / l, 0, dir[2] / l];
      within(K.facing([cx - Z[0] * d / 2, 0, cz - Z[2] * d / 2], Z), fn);
    }

    /* ---------------- the house wall (wall A axes) ---------------- */
    function glazed(u0, u1, y0, y1, cols, fm) {
      var f = 2;
      K.drape(u0 + 2, u1 - 2, y0 + 1, y1 - 1, Math.round((u1 - u0) / 5), 1.6, .25, M.drape);
      var was = K.groupNow(); group('clear');
      plane([u0, y0, 1.1], [u1 - u0, 0, 0], [0, y1 - y0, 0], M.clear, 12);
      group(was);
      box(u0 - f, y0 - (y0 > 1 ? f : 0), 0, u1 + f, y0, 2.6, fm, 6, 'z'); box(u0 - f, y1, 0, u1 + f, y1 + f, 2.6, fm, 6, 'z');
      box(u0 - f, y0, 0, u0, y1, 2.6, fm, 6, 'z'); box(u1, y0, 0, u1 + f, y1, 2.6, fm, 6, 'z');
      var w = (u1 - u0) / cols;
      for (var i = 1; i < cols; i++) box(u0 + w * i - 1, y0, .6, u0 + w * i + 1, y1, 2.2, fm, 6, 'z');
      if (y0 < 1) [u0 + w - 3.2, u0 + w + 3.2].forEach(function (u) { rbox(u - .4, 38, 2.2, u + .4, 48, 3, .2, M.metal, 3); });
      if (y0 > 1) rbox(u0 - 4, y0 - 2.6, 0, u1 + 4, y0 - .6, 4, .3, M.stone, 3);
    }

    /* ---------------- the parapet: coping and railing (world; in 'rail', cut with wall C) ---------------- */
    function railing(o) {
      group('rail');
      piece('railing', 'none');
      rbox(-.5, PAR, L - 1.6, W + .5, PAR + 1.8, L + 6.5, .3, M.stone, 6);
      var top = PAR + 1.8, y1 = 44;
      if (o.kind === 'glass') {
        box(0, top, L + .6, W, top + 1.2, L + 2.4, M.metal, 20);                        // the channel
        group('railGlass'); box(.5, top + 1.2, L + 1.25, W - .5, y1 - .8, L + 1.75, M.clear, 24); group('rail');
        rbox(0, y1 - .8, L + .5, W, y1 + .6, L + 2.5, .5, o.railM, 4);
      } else if (o.kind === 'bars') {
        for (var x = 3; x < W - 1; x += 4.2) box(x - .3, top, L + 1.2, x + .3, y1 - 1, L + 1.8, o.barM, 20);
        box(0, top + 2, L + 1, W, top + 3, L + 2, o.barM, 20);
        rbox(-.4, y1 - 1.2, L - .2, W + .4, y1 + .4, L + 3.4, .6, o.railM, 4);
      } else {
        K.reseed(4);
        for (var x2 = 0; x2 < W; x2 += 24) {
          box(x2, top, L + .8, x2 + 1.4, y1 - 1, L + 2.2, o.barM, 8);
          within(K.frameOf([x2 + 1.4, 0, L + 1.5], [1, 0, 0], [0, 1, 0], [0, 0, -1]), function () {
            K.lattice(0, top + .4, 22.6, y1 - 1.4, -.3, { cell: 3.4, w: .5, depth: .6, m: o.barM, frame: false });
          });
        }
        rbox(-.4, y1 - 1.2, L - .2, W + .4, y1 + .4, L + 3.4, .6, o.railM, 4);
      }
      group('furn');
    }

    /* ---------------- outside: the sky, the trees and the roofs beyond (in 'sky', seen only from inside) ----------------
       Everything lies within the camera's reach, so the far things are small and stand close to the sky: a bay of sky
       (a back and two wings folded in to the ends of the side walls, so no gap shows along the railing), a ground,
       a skyline of flat roofs with windows that light up at night, and trees in three depths. */
    function outside() {
      group('sky');
      piece('sky', 'none');
      var Z1 = L + 300, G0 = -118;
      plane([-240, -300, Z1], [0, 900, 0], [W + 480, 0, 0], M.daylight, 165);
      plane([-330, -300, L - 4], [0, 900, 0], [90, 0, Z1 - L + 4], M.daylight, 165);
      plane([W + 240, -300, Z1], [0, 900, 0], [90, 0, -(Z1 - L + 4)], M.daylight, 165);
      plane([-330, G0, L + 8], [0, 0, 300], [W + 660, 0, 0], M.leaf, 60);               // the ground below
      K.reseed(31);
      /* the skyline: flat-roofed blocks just in front of the sky, a parapet lip, a tank or a stair head on some */
      var x = -236, k = 0;
      while (x < W + 236) {
        var w = 26 + K.rnd() * 34, top = 50 + K.rnd() * 44, d = 6 + K.rnd() * 8, z1 = Z1 - 2, z0 = z1 - d, m = [M.trim, M.linen, M.ceramic][k % 3];
        if (x + w > W + 236) w = W + 236 - x;
        box(x, G0, z0, x + w, top, z1, m, 30);
        box(x - .6, top, z0 - .6, x + w + .6, top + 1.6, z1, M.trim, 30);
        if (k % 2 === 0) box(x + w * .55, top + 1.6, z0 + 1, x + w * .55 + 7, top + 8, z0 + 6, M.linen, 30);
        if (k % 3 === 1) lathe(x + w * .3, z0 + 3.5, [[0, top + 2], [2.6, top + 2], [2.6, top + 7.5], [0, top + 8.2]], 10, M.black, { step: 99 });
        /* windows: some lit, most dark */
        for (var wy = top - 7; wy > 34; wy -= 7.5) for (var wx = x + 3.2; wx < x + w - 4.4; wx += 6.4) {
          var lit = K.rnd() < .34;
          plane([wx, wy, z0 - .12], [0, 3.6, 0], [2.6, 0, 0], lit ? M.shade : M.screen, 9);
        }
        x += w + (K.rnd() < .3 ? 5 + K.rnd() * 9 : 0); k++;
      }
      /* trees: a crown is one deep body of leaf with smaller heaps all over the side that faces the balcony, so its
         edge is broken and the trunk stays out of sight below it */
      function tree(cx, dz, top, rx, ry, n, seg, fine) {
        var cz = L + dz, cy = top - ry * .92, bs = fine || 1;
        tube(function (s) { return [cx + 3 * Math.sin(s * 3 + cx), lerp(G0, cy, s), cz]; }, function (s) { return rx * .06 * (1.5 - .8 * s); }, 6, 6, M.bark);
        K.ball(cx, cy, cz, rx * .84, M.leaf, seg || 16, ry / rx);
        for (var i = 0; i < n; i++) {
          var a = PI * (1.02 + .96 * K.rnd()), v = K.rnd() * 1.75 - .5, r = rx * (.2 + .13 * K.rnd()) * bs;
          if (i % 5 === 4) a -= PI;                                                       // a few round the back, for the outline
          K.ball(cx + rx * .86 * Math.cos(a) * Math.cos(v), cy + ry * .9 * Math.sin(v), cz + rx * .7 * Math.sin(a) * Math.cos(v), r, M.leaf, 9, .86);
        }
      }
      /* far: a band of low crowns that run into one another, under the roofs */
      for (var fx = -232; fx < W + 236; fx += 30 + K.rnd() * 12) tree(fx, 246 + K.rnd() * 18, 14 + K.rnd() * 30, 27, 38, 4, 12);
      /* middle: the tops that stand over the parapet */
      [[-150, 176, 56, 46, 50], [-64, 205, 76, 50, 56], [16, 158, 40, 40, 46], [92, 214, 68, 46, 52], [152, 168, 34, 38, 44],
       [232, 196, 72, 48, 54], [322, 178, 52, 42, 48]].forEach(function (t) { tree(t[0], t[1], t[2], t[3], t[4], 18, 16, .85); });
      /* near: two tall trees past the ends of the balcony, their heads in the corners of the view */
      tree(-70, 66, 162, 56, 70, 36, 18, .68);
      tree(W + 104, 96, 138, 50, 62, 32, 18, .68);
      group('furn');
    }

    /* ---------------- furniture ---------------- */
    /* a swing on four chains from the ceiling, its seat facing east */
    function swing(o) {
      piece('swing');
      var w = 50, d = 21;
      place(26, 46, w, d, [1, 0, 0], function () {
        var m = o.m;
        rbox(0, 16, 0, w, 18.4, d, .5, m, 4);
        rbox(0, 18.4, 0, 2.4, 38, 2.4, .4, m, 4); rbox(w - 2.4, 18.4, 0, w, 38, 2.4, .4, m, 4);
        rbox(0, 36.2, -.2, w, 38.8, 2.6, .6, m, 4);
        for (var x = 5; x < w - 3; x += 3.6) rbox(x - .6, 18.4, .5, x + .6, 36.2, 1.7, .25, m, 6);
        [0, w - 2.2].forEach(function (x) {
          rbox(x, 26, 0, x + 2.2, 28, d, .5, m, 4);
          rbox(x + .3, 18.4, d - 2.4, x + 1.9, 26, d - .4, .3, m, 4);
        });
        [[1.2, 1.2], [1.2, d - 1.2], [w - 1.2, 1.2], [w - 1.2, d - 1.2]].forEach(function (p) {
          var top = p[1] < d / 2 ? 38.8 : 28;
          for (var y = top; y < H - 1; y += 2.4) lathe(p[0], p[1], [[.55, y], [.75, y + .4], [.75, y + 2], [.55, y + 2.4]], 8, M.metal, { step: 99 });
        });
        K.soft(2.6, 18.4, 2.4, w - 2.6, 22.4, d - .6, 1.4, M.fabric, { crown: .5 });
        K.pillow(13, 29, 5.6, 7.4, 7, 2.4, .25, M.accent, .08);
        K.pillow(w - 13, 29, 5.6, 7.4, 7, 2.4, .25, M.linen, -.06);
        [[4.8, 1], [w - 4.8, -1]].forEach(function (b) {
          tube(function (s) { return [b[0], 26.2, lerp(3.4, d - 3, s)]; }, function (s) { var e = Math.min(s, 1 - s) * 12; return 3.4 * Math.sqrt(Math.min(1, e)); }, 16, 18, M.accent);
        });
      });
    }
    /* a cane pod hanging from the ceiling, open towards dir */
    function pod(cx, cz, dir) {
      piece('pod', 'round');
      place(cx, cz, 0, 0, dir, function () {
        var R = 19, c = 34, a0 = -2.1, a1 = 2.1;
        surf(range(36), range(22), function (s, t) {
          var th = lerp(a0, a1, s), ph = lerp(-1.25, 1.2, t), r = R * (1 + .06 * Math.sin(ph * 3));
          return [r * Math.sin(th) * Math.cos(ph), c + R * 1.2 * Math.sin(ph), -r * Math.cos(th) * Math.cos(ph)];
        }, M.cane, {});
        tube(function (s) { var th = lerp(a0, a1, s) + (s < .5 ? 0 : 0), ph = lerp(-1.25, 1.2, Math.abs(Math.sin(PI * s))), r = R; return [r * Math.sin(th) * Math.cos(ph), c + R * 1.2 * Math.sin(ph), -r * Math.cos(th) * Math.cos(ph)]; }, .9, 48, 8, M.cane);
        K.soft(-11, c - 20, -12, 11, c - 15, 6, 3, M.fabric, { crown: .6 });
        K.pillow(0, c - 6, -11, 8, 7, 2.6, .5, M.accent, 0);
        tube(function (s) { return [0, lerp(c + R * 1.2, H, s), -2]; }, .5, 6, 8, M.metal);
        lathe(0, -2, [[0, H - .6], [3, H - .6], [3, H], [0, H]], 20, M.metal, { step: 99 });
      });
    }
    function caneTable(cx, cz) { piece('table', 'round'); K.pinTable(cx, cz, 11, 22, M.wood, M.wood, { n: 3 }); K.vase(cx + 2, cz, 22, 5, 2, M.ceramic, 1); K.stems(cx + 2, cz, 27, 8, 4); }
    function pots(list, potM) {
      list.forEach(function (p, i) {
        piece('pot', 'round');
        if (p[3] === 'tree') K.tree(p[0], p[1], p[2], p[2] * 1.5, 70, 7 + i);
        else K.bush(p[0], p[1], 0, p[2], p[2] * 1.6, p[2] * 3.2, 16, 11 + i, potM);
      });
    }
    function stringLights(z, x0, x1, sag) {
      piece('lights', 'none');
      tube(function (s) { return [lerp(x0, x1, s), H - 3 - sag * Math.sin(PI * s), z]; }, .12, 40, 4, M.black);
      for (var i = 1; i < 16; i++) { var s = i / 16, x = lerp(x0, x1, s), y = H - 3 - sag * Math.sin(PI * s); K.ball(x, y - 1.2, z, .8, M.bulb, 8); glow(x, y - 1.2, z, 4, .14); }
    }
    /* a green wall in a timber frame (wall axes) */
    function greenWall(u0, u1, y0, y1, fm) {
      box(u0, y0, 0, u1, y1, 1.2, M.bark, 12, 'z');
      rbox(u0 - 1.6, y0 - 1.6, 0, u1 + 1.6, y0, 2.6, .3, fm, 4); rbox(u0 - 1.6, y1, 0, u1 + 1.6, y1 + 1.6, 2.6, .3, fm, 4);
      rbox(u0 - 1.6, y0, 0, u0, y1, 2.6, .3, fm, 4); rbox(u1, y0, 0, u1 + 1.6, y1, 2.6, .3, fm, 4);
      K.reseed(61);
      for (var u = u0 + 2.5; u < u1 - 1; u += 4.6) for (var y = y0 + 3; y < y1 - 1; y += 4.4) {
        for (var k = 0; k < 3; k++) {
          var a = K.rnd() * 2 * PI;
          K.leafAt([u + K.rnd() * 2 - 1, y + K.rnd() * 2 - 1, 1.4], [Math.cos(a) * .7, Math.sin(a) * .5 - .2, .7], 4.6 + K.rnd() * 2, 1.6 + K.rnd() * .6);
        }
      }
    }

    /* ================= the four styles ================= */
    var ST = {};
    /* ---- teak swing: a teak jhoola on brass chains, cane chairs, a brick wall, a teak deck ---- */
    ST.swing = {
      bands: function (k) { return k === 'D' ? [[0, H, M.tile2]] : k === 'C' ? [[0, PAR, M.paint]] : [[0, H, M.paint]]; },
      B: function () { K.sconce(30, 72); K.sconce(70, 72); },
      furnish: function () {
        swing({ m: M.wood });
        piece('chair', 'box'); place(132, 30, 27, 27, [-.2, 0, 1], function () { K.caneChair(27, 27, { m: M.accent, cushion: 6 }); });
        piece('chair', 'box'); place(158, 54, 27, 27, [-1, 0, -.2], function () { K.caneChair(27, 27, { m: M.accent, cushion: 6 }); });
        caneTable(134, 56);
        pots([[88, 86, 6], [104, 86, 4.6], [172, 86, 7, 'tree'], [10, 86, 5]], M.pot);
        piece('light', 'none'); [[64, 60], [116, 60]].forEach(function (p) { K.lantern(p[0], H - 18, p[1], 7, { hang: H, m: M.wood }); glow(p[0], H - 18, p[1], 14, .1); });
        piece('rug', 'rug'); K.rug(108, 22, 172, 76, true);
      },
      rail: { kind: 'bars', barM: M.black, railM: M.wood }
    };
    /* ---- garden: a green wall, a cane pod, a bistro table, string lights, grey stone ---- */
    ST.garden = {
      bands: function (k) { return k === 'C' ? [[0, PAR, M.paint]] : [[0, H, M.paint]]; },
      D: function () { greenWall(8, 88, 10, 100, M.wood); },
      furnish: function () {
        pod(40, 48, [1, 0, .25]);
        piece('table', 'round'); K.pinTable(130, 46, 12, 29, M.stone, M.black);
        piece('chair', 'box'); placeC(130, 27.5, 19, [0, 0, 1], function () { K.diningChair(18, 19, { kind: 'shell', m: M.accent, frameM: M.black }); });
        piece('chair', 'box'); placeC(148.5, 52.5, 19, [-1, 0, -.3], function () { K.diningChair(18, 19, { kind: 'shell', m: M.accent, frameM: M.black }); });
        piece('planter', 'box'); rbox(96, 0, 82, 178, 18, 94, .5, M.pot, 4);
        K.reseed(5); for (var x = 102; x < 176; x += 9) K.bush(x, 88, 12, 3.6, 6, 16, 12, x, M.pot);
        pots([[10, 86, 6], [24, 88, 4.6]], M.pot);
        stringLights(30, 4, 176, 7); stringLights(66, 4, 176, 9);
        piece('rug', 'rug'); K.rug(108, 24, 168, 72, false);
      },
      rail: { kind: 'glass', railM: M.wood }
    };
    /* ---- lounge: an outdoor sofa and a lounge chair round a stone table, wood slats, glass ---- */
    ST.lounge = {
      bands: function (k) { return k === 'C' ? [[0, PAR, M.tile]] : [[0, H, M.paint]]; },
      D: function () { K.slats(6, 90, 0, H, 0, { w: 1.6, gap: 1.4, depth: 1.4, m: M.feature }); },
      B: function () { K.sconce(24, 74); K.sconce(72, 74); },
      furnish: function () {
        /* a strip of light along the foot of the slats, washing up them */
        piece('light', 'none'); rbox(1.5, 0, 6, 4.6, 1.3, 90, .2, M.black, 8); plane([2.2, 1.36, 8], [0, 0, 80], [1.6, 0, 0], M.led, 8); glow(4, 10, 48, 20, .05);
        /* lanterns on the floor */
        [[134, 78, 7], [122, 85.5, 5], [18, 24, 6.4]].forEach(function (q) { piece('lantern', 'round'); K.lantern(q[0], q[2] * .86 + .4, q[1], q[2], { m: M.wood }); glow(q[0], q[2], q[1], q[2] * 2.2, .1); });
        piece('sofa', 'box'); place(158, 48, 80, 33, [-1, 0, 0], function () { K.couch(80, 33, M.sofa, { seats: 2, base: 'frame', arms: 'slab', frameM: M.wood, seat: 15, backH: 28, armH: 22, lh: 5, cushions: [[16, 8, .1, 0, M.accent], [64, 8, -.1, 0, M.linen]] }); });
        piece('chair', 'box'); place(52, 50, 29, 29, [1, 0, .3], function () { K.frameChair(29, 29, M.sofa, { slats: 5, seat: 14.5, backH: 28, armH: 21, cushion: 6.6 }); });
        piece('table', 'box'); K.blockTable(96, 34, 126, 62, 14, M.stone, {});
        K.bowl(104, 46, 14, 4, 2, M.ceramic); K.bookStack(116, 14, 44, 2, 9, 7, .2);
        K.tray(100, 52, 114, 59, 14, M.wood); K.candle(104, 55.5, 14.4, 4.4, 1); K.candle(109, 55.5, 14.4, 3, 1);
        piece('planter', 'round'); [[14, 84], [36, 86], [100, 86]].forEach(function (p, i) { K.drum(p[0], p[1], 6.5, 22, M.pot, { flutes: true }); K.bush(p[0], p[1], 20, 4, 4, 22, 16, 21 + i, M.pot); });
        piece('rug', 'rug'); K.rug(84, 20, 140, 76, false);
      },
      rail: { kind: 'glass', railM: M.metal }
    };
    /* ---- baithak: a built-in seat with a mattress and bolsters, a jaali, terracotta, brass lanterns ---- */
    ST.baithak = {
      bands: function (k) { return k === 'C' ? [[0, PAR, M.paint]] : [[0, H, M.paint]]; },
      B: function () { K.lattice(14, 8, 82, 100, 1, { cell: 5, w: .9, depth: 1.2, m: M.feature }); },
      furnish: function () {
        piece('seat');
        rbox(0, 0, 6, 28, 14, 90, .6, M.tile, 4);
        box(1, 0, 7, 27, 3, 89, M.black, 8, 'Y');
        K.soft(1, 14, 8, 27, 18.5, 88, 1.8, M.fabric, { crown: .4 });
        [[6, 30, M.accent], [6, 54, M.linen], [6, 76, M.accent]].forEach(function (p, i) { K.pillow(p[0], 27, p[1], 9, 8, 2.8, .28, p[2], (i - 1) * .06); });
        [12, 84].forEach(function (z) { tube(function (s) { return [lerp(3, 25, s), 23, z]; }, function (s) { var e = Math.min(s, 1 - s) * 10; return 4.2 * Math.sqrt(Math.min(1, e)); }, 16, 18, M.accent); });
        piece('table', 'round'); K.polyTable(62, 50, 13, 12, 8, M.wood, {});
        K.tray(54, 44, 70, 56, 12, M.metal); K.bowl(62, 50, 12.4, 3, 1.6, M.metal); K.candle(58, 47, 12.4, 3, .8); K.candle(66, 53, 12.4, 4, .8);
        piece('cushion', 'box'); [[112, 40], [132, 58]].forEach(function (p, i) { K.soft(p[0] - 11, 0, p[1] - 11, p[0] + 11, 6, p[1] + 11, 2.4, i ? M.linen : M.accent, { crown: .6, seed: i }); });
        pots([[160, 86, 7, 'tree'], [140, 87, 5], [126, 88, 4], [44, 87, 5]], M.pot);
        piece('light', 'none'); [[60, 52], [130, 52]].forEach(function (p) { K.hexLantern(p[0], p[1], H, 16, 5, 11); glow(p[0], H - 22, p[1], 14, .1); });
        piece('rug', 'rug'); K.rug(36, 22, 150, 78, true);
      },
      rail: { kind: 'jaali', barM: M.feature, railM: M.feature }
    };

    var S = ST[style] || ST[STYLES[0]];

    K.walls(spec, function (k) {
      piece('wall', 'none');
      if (k === 'A') { glazed(20, 72, 0, 86, 2, M.black); glazed(102, 162, 36, 90, 3, M.black); }
      if (S[k]) S[k]();
    }, { skirt: SKIRT, cornice: false, bands: S.bands });

    K.floor(W, L, 2.4);
    group('furn');
    S.furnish();
    railing(S.rail);
    outside();

    K.flatCeiling(W, L, H, DOWN, [], { gap: 0 });
    box(0, H - 9, L - 7, W, H, L + 6, M.trim, 6);                                        // the edge of the slab
    DOWN.forEach(function (p) { glows.push([p[0], H - .5, p[1], 4.5, .3, 'ceil']); });
    var rr = { swing: [108, 22, 172, 76], garden: [108, 24, 168, 72], lounge: [84, 20, 140, 76], baithak: [36, 22, 150, 78] }[style] || [108, 22, 172, 76];
    var stand = { swing: [[96, 18], [24, 40, 52]], garden: [[96, 18], [30, 42, 52]], lounge: [[80, 16], [154, 34, 50]], baithak: [[96, 16], [16, 32, 52]] }[style];
    return { rug: rr, glows: glows, entry: stand ? stand[0] : undefined, look: stand ? stand[1] : undefined };
  }

  var spec = {
    id: 'balcony', name: 'Balcony', WALLS: WALLS, size: [W, L], H: H, Hc: H, make: make, styles: STYLES,
    openings: [{ wall: 'A', u: [20, 72], kind: 'door' }, { wall: 'C', u: [0, W], kind: 'open' }],
    skirt: SKIRT,
    wallTop: { C: PAR },
    tall: { rail: 'C' }, keepCut: { rail: true }, glassCut: { railGlass: 'C' }, inside: ['sky'],
    through: ['daylight'],                               // the sun stands beyond the sky
    emit: { daylight: [1.5, 1.55, 1.65], downlight: [90, 70, 43] }, beam: { downlight: 7 },
    softboxes: [
      [[.10, .102, .106], [20, H - 3, 10], [140, 0, 0], [0, 0, 70], [0, -1, 0]],
      /* the sun: a small bright patch far off to the south-east, beyond the sky (which lets its light through), so the
         parapet, the rail, the east wall and the plants throw sharp shadows across the floor and up the feature wall */
      [[1650, 1500, 1250], [547.6, 612.8, 523], [-37.3, 0, 33.3], [22, -37.5, 24.6], [-.5, -.66, -.56]],
      /* sky on the faces that look back at the balcony */
      [[.75, .78, .82], [-300, 10, L + 12], [W + 600, 0, 0], [0, 260, 0], [0, -.25, .97]]
    ],
    view: {
      exposure: 1.2, balance: [1.0, .985, .965],
      start: { yaw: 34, pitch: 40 }, centre: [90, 28, 48],
      entry: [96, 18], look: [24, 40, 52],
      env: [90, 50, 48], rug: [108, 22, 172, 76],
      glows: []
    }
  };

  spec.ui = {
    tab: 'Balcony', title: 'Balcony',
    blurb: 'A 15 by 8 ft sit-out under the slab above: a glazed door from the house, a feature wall, seats, plants and a railing over the parapet.',
    strip: [['floor', 1.4], ['wood', 1], ['paint', 1], ['cushions', .8], ['fittings', .5]],
    parts: [
      { id: 'paint', name: 'Walls', note: 'The paint, and the bricks or slats of the side wall', opts: [
        ['white', 'Soft white', '#efede8', { paint: '#efede8', tile2: '#a8573a', tileB: [2, [9, 2.75, .45, .5], '#7e3c27'] }],
        ['sand', 'Sand', '#e2d3bd', { paint: '#e2d3bd', tile2: '#b8694a', tileB: [2, [9, 2.75, .45, .5], '#86472e'] }],
        ['terracotta', 'Terracotta', '#c98c69', { paint: '#c98c69', tile2: '#a8573a', tileB: [2, [9, 2.75, .45, .5], '#7e3c27'] }],
        ['sage', 'Sage', '#b9bfa8', { paint: '#b9bfa8', tile2: '#9d6650', tileB: [2, [9, 2.75, .45, .5], '#6e4637'] }],
        ['grey', 'Warm grey', '#c9c4bb', { paint: '#c9c4bb', tile2: '#8e8880', tileB: [2, [9, 2.75, .45, .5], '#6b665f'] }]
      ] },
      { id: 'wood', name: 'Wood', note: 'The swing, the slats, the rails and the tables', opts: [
        ['teak', 'Teak', '#8a6440', { wood: '#8a6440', woodGrain: 1, feature: '#8a6440', featureGrain: 1 }],
        ['iroko', 'Iroko', '#9c7148', { wood: '#9c7148', woodGrain: 1, feature: '#9c7148', featureGrain: 1 }],
        ['walnut', 'Walnut', '#5e402c', { wood: '#5e402c', woodGrain: 1, feature: '#5e402c', featureGrain: 1 }],
        ['ash', 'Weathered ash', '#a99b86', { wood: '#a99b86', woodGrain: .8, feature: '#a99b86', featureGrain: .8 }],
        ['black', 'Black', '#2a2827', { wood: '#2a2827', woodGrain: .2, feature: '#2a2827', featureGrain: .2 }]
      ] },
      { id: 'floor', name: 'Floor', note: 'Deck, stone or tiles', opts: [
        ['teak', 'Teak deck', ['#94693f', '#7b5634'], { floor: '#94693f', floorB: '#7b5634', floorKind: 5 }],
        ['stone', 'Grey stone', ['#9a968f', '#827e77'], { floor: '#9a968f', floorB: '#827e77', floorKind: 2 }],
        ['kota', 'Kota stone', ['#8e8f7d', '#a3a493'], { floor: '#8e8f7d', floorB: '#a3a493', floorKind: 3 }],
        ['terracotta', 'Terracotta tiles', ['#b0623f', '#94502f'], { floor: '#b0623f', floorB: '#94502f', floorKind: 2 }],
        ['terrazzo', 'Terrazzo', ['#d9d2c5', '#8d7a66'], { floor: '#d9d2c5', floorB: '#8d7a66', floorKind: 4 }]
      ] },
      { id: 'cushions', name: 'Cushions', note: 'The seats, the mattress and the cushions', opts: [
        ['ivory', 'Ivory and rust', '#e6dfd2', { fabric: '#e6dfd2', accent: '#b5603a', sofa: '#d9d1c3', linen: '#efe9de', sheen: .2, gloss: 0 }],
        ['indigo', 'Indigo', '#3a4a6b', { fabric: '#3a4a6b', accent: '#d8c9a7', sofa: '#4a5874', linen: '#ece6da', sheen: .3, gloss: 0 }],
        ['mustard', 'Mustard', '#c9973a', { fabric: '#c9973a', accent: '#8e3b2d', sofa: '#d2b27a', linen: '#efe7d6', sheen: .3, gloss: 0 }],
        ['olive', 'Olive', '#6f7650', { fabric: '#6f7650', accent: '#d9b98a', sofa: '#8b8d6d', linen: '#ece6da', sheen: .3, gloss: 0 }]
      ] },
      { id: 'rug', name: 'Rug', note: 'The outdoor rug', opts: [
        ['jute', 'Jute', ['#c4a87c', '#9b8058'], { rug: ['#c4a87c', '#9b8058', '#e0cfae', 0] }],
        ['stripe', 'Stripes', ['#e3dccd', '#3a4a6b'], { rug: ['#e3dccd', '#3a4a6b', '#b5603a', 4] }],
        ['dhurrie', 'Dhurrie', ['#b5482f', '#e2b35c'], { rug: ['#b5482f', '#7a2a22', '#e2b35c', 2] }],
        ['grey', 'Grey', ['#8e8a83', '#5b5955'], { rug: ['#8e8a83', '#5b5955', '#c9c4bb', 3] }]
      ] },
      { id: 'fittings', name: 'Metal', note: 'Chains, lanterns and lamps', opts: [
        ['brass', 'Brass', '#c39a52', { metal: [.56, .40, .17], rough: 1.6 }],
        ['antique', 'Antique brass', '#8f7445', { metal: [.34, .24, .11], rough: 2 }],
        ['black', 'Matt black', '#262626', { metal: [.035, .035, .035], rough: 3.6 }],
        ['steel', 'Brushed steel', '#b8b6b0', { metal: [.50, .50, .48], rough: 2.2 }]
      ] },
      { id: 'light', name: 'Lamp light', note: 'The colour of the lanterns and downlights', opts: [
        ['warm', 'Warm', '#f2c98c', { light: 'warm' }],
        ['neutral', 'Neutral', '#f4dcb6', { light: 'neutral' }]
      ] }
    ],
    looks: [
      { id: 'swing', name: 'Teak swing', line: 'A teak swing on brass chains, cane chairs, a brick wall',
        set: { paint: 'white', wood: 'teak', floor: 'teak', cushions: 'ivory', rug: 'jute', fittings: 'brass', light: 'warm' },
        extra: { trim: '#f0eee9', ceramic: '#e9e2d6', pot: '#b56a45', drape: '#ebe4d8', cane: '#b7925f', mix: [1.45, .45], night: { day: .05, lamps: 3.4, exposure: 1.3 }, exposure: 1.04 } },
      { id: 'garden', name: 'Garden', line: 'A green wall, a cane pod, a bistro table, string lights',
        set: { paint: 'sage', wood: 'iroko', floor: 'stone', cushions: 'olive', rug: 'stripe', fittings: 'black', light: 'warm' },
        extra: { trim: '#efede8', ceramic: '#ebe6dd', pot: '#8e8880', drape: '#ece6da', cane: '#c09a66', stone: '#e8e5df', vein: '#9c978f', mix: [1.45, .45], night: { day: .05, lamps: 3.4, exposure: 1.3 }, exposure: 1.04 } },
      { id: 'lounge', name: 'Lounge', line: 'An outdoor sofa, slatted wall, stone table, glass railing',
        set: { paint: 'sand', wood: 'walnut', floor: 'terrazzo', cushions: 'indigo', rug: 'stripe', fittings: 'steel', light: 'warm' },
        extra: { trim: '#ecebe7', ceramic: '#e9e6e0', pot: '#5b5955', drape: '#e4e0d8', tile: '#d6cbb8', tileA: [1, [24, 12, .05, 0], '#b8b2a8'], stone: '#cfc9bf', vein: '#9b958b', mix: [1.45, .45], night: { day: .05, lamps: 3.4, exposure: 1.3 }, exposure: 1.06 } },
      { id: 'baithak', name: 'Baithak', line: 'A built-in seat with bolsters, a jaali, terracotta, brass lanterns',
        set: { paint: 'terracotta', wood: 'teak', floor: 'terracotta', cushions: 'mustard', rug: 'dhurrie', fittings: 'antique', light: 'warm' },
        extra: { trim: '#efe6da', ceramic: '#e7d8c4', pot: '#a8573a', drape: '#efe4d4', tile: '#e6d6c0', tileA: [1, [36, 18, .06, 0], '#d4bfa2'], mix: [1.45, .45], night: { day: .05, lamps: 3.4, exposure: 1.3 }, exposure: 1.06 } }
    ]
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = spec;
  else (host.Rooms = host.Rooms || {}).balcony = spec;
})(this);
