/* The jewellery store (20 ft by 36 ft, 11 ft ceiling): one finished design, "Velvet vitrines".
   The shopfront and its door on the south wall, a screen of fine gold rods behind the glass, then a guard's lobby
   and a second, inner glass door. Inside: a round diamond island just past the lobby; two seated counters down
   each long wall, glass vitrines lined in bottle-green velvet with a kneehole and two low velvet stools each;
   behind the west counters a run of tall velvet-lined wall cases, behind the east counters a wall of twelve
   arched niches, each with a neck form and a necklace; at the back a curtained bridal viewing room (an ivory sofa,
   a full-height mirror, a small chandelier) and the cash desk, with the safe door standing half open behind it.
   Deep aubergine lacquer, champagne carpet, satin gold in thin lines. Every vitrine has its own pin spot. The walls are a soft champagne and the ceiling ivory, so the room is light by day.
   All the furniture and fittings are this room's own; only the shell and small helpers come from the kit.
   After any change here run:  node tools/overlap.js jewellery  then  node tools/bake.js jewellery 600 velvet
   World: x west to east, z from the back wall (0) to the shopfront (L). */
(function (host) {
  'use strict';
  var PI = Math.PI;
  var W = 240, L = 432, H = 132;
  var STYLES = ['velvet'];
  var WALLS = {
    A: { len: W, o: [0, 0, 0], U: [1, 0, 0], N: [0, 0, 1] },          // the back wall: the safe door
    B: { len: L, o: [W, 0, 0], U: [0, 0, 1], N: [-1, 0, 0] },         // east: the wall of niches (u = z)
    C: { len: W, o: [W, 0, L], U: [-1, 0, 0], N: [0, 0, -1] },        // the shopfront (u = W - x)
    D: { len: L, o: [0, 0, L], U: [0, 0, -1], N: [1, 0, 0] }          // west: the wall cases (u = L - z)
  };
  var SHOP = [16, 224], DOOR = [96, 144];                              // the shopfront and its door, by x
  var LOB = 386, IN = [98, 142];                                       // the inner glass front (z) and its door, by x
  var CH = 30, CD = 24, KNEE = 11;                                     // the seated counters: height, depth, the kneehole
  var CW = 46, CE = W - 46;                                            // the counters' staff edges, by x (west, east)
  var RUNS = [[148, 222], [238, 312]];                                 // the two counters down each wall, by z
  var ISLE = [120, 326, 22];                                           // the diamond island: x, z, radius
  var VR = { x: 108, z: 120, gap: [34, 76] };                          // the viewing room: its east wall, its front, the curtained opening
  var CASH = [150, 222, 44];                                           // the cash desk: x0, x1, its staff edge
  var SAFE = [184, 220];                                               // the safe door on the back wall, by x
  var CASES = [128, 290];                                              // the wall cases on wall D, by u (= L - z)
  var NICHE = [146, 314];                                              // the wall of niches on wall B, by u (= z)
  var DOWN = [[20, 168], [20, 208], [20, 252], [20, 292], [58, 185], [58, 275], [182, 185], [182, 275],
              [ISLE[0], ISLE[1]], [120, 230], [120, 140], [186, 54], [54, 44], [54, 92], [120, 408], [222, 230]];

  function make(K, style) {
    var M = K.M, box = K.box, rbox = K.rbox, tube = K.tube, lathe = K.lathe, plane = K.plane, surf = K.surf, piece = K.piece, group = K.group, put = K.put, inGroup = K.inGroup, lerp = K.lerp;
    var glows = [];
    var glow = function (x, y, z, r, k, tag) { glows.push([x, y, z, r, k, tag || null]); };

    /* ================= small pieces of jewellery ================= */
    /* a chain lying in a loose curve on a flat bed, from (x0, z0) to (x1, z1), sagging by `sag` */
    function chain(x0, z0, x1, z1, y, sag, m) {
      tube(function (s) { return [lerp(x0, x1, s) + sag * Math.sin(PI * s) * .3, y + .25, lerp(z0, z1, s) + sag * Math.sin(PI * s)]; }, .22, 12, 4, m || M.metal);
    }
    function bangle(x, z, y, r) { tube(function (s) { var a = 2 * PI * s; return [x + r * Math.cos(a), y + .3, z + r * Math.sin(a)]; }, .3, 16, 4, M.metal); }
    /* a ring tray: a velvet pad with two rows of rings, one with a stone */
    function ringTray(x, z, y, w, d) {
      rbox(x - w / 2, y, z - d / 2, x + w / 2, y + .9, z + d / 2, .3, M.sofa, 30);
      for (var i = 0; i < 4; i++) for (var j = 0; j < 2; j++) {
        var rx = x - w / 2 + (i + .5) * w / 4, rz = z + (j - .5) * d / 2;
        tube(function (s) { var a = 2 * PI * s; return [rx + .7 * Math.cos(a), y + 1.5 + .7 * Math.sin(a), rz]; }, .14, 8, 3, M.metal);
        if ((i + j) % 2 === 0) K.orb(rx, y + 2.3, rz, .3, j ? M.accent : M.clear, 6);
      }
    }
    /* a neck form in velvet with a necklace on it (own frame: centred, facing +z); s scales it */
    function bust(s, heavy) {
      K.nest(K.frameOf([0, 0, 0], [s, 0, 0], [0, s, 0], [0, 0, s * .55]), function () {
        lathe(0, 0, [[0, 0], [3, 0], [3, .6], [1, 1.5], [1, 6], [3.4, 7.5], [5.6, 9.4], [5.8, 10.4], [4.8, 11.4], [1.6, 12], [1.4, 15.5], [0, 15.8]], 18, M.linen, { step: 99 });   // the form in ivory, so the piece on it reads
        var lace = function (r, y, drop, rad) { tube(function (t) { var a = PI * t; return [r * Math.cos(a), y - drop * Math.sin(a), (r + .9) * Math.sin(a)]; }, rad, 16, 4, M.metal); };
        lace(4.2, 11.4, 1.4, .26); if (heavy) { lace(4.8, 11, 2.6, .3); lace(5.4, 10.6, 3.8, .34); }
        K.orb(0, 11.4 - (heavy ? 4.4 : 1.9), heavy ? 6.6 : 5.6, heavy ? .9 : .6, M.accent, 8);
      });
    }
    function bustAt(x, y, z, s, fx, fz, heavy) { K.nest(K.facing([x, y, z], [fx, 0, fz]), function () { bust(s, heavy); }); }
    /* the goods on a velvet bed (in whatever frame it is called in), across x0..x1 and z0..z1 */
    function goods(x0, x1, z0, z1, y, seed) {
      K.reseed(seed);
      var n = Math.max(3, Math.round((x1 - x0) / 10)), dx = (x1 - x0) / n;            // full cases: a piece every 10 in
      for (var i = 0; i < n; i++) {
        var cx = x0 + (i + .5) * dx, cz = (z0 + z1) / 2, q = (i + seed) % 4;
        if (q === 0) ringTray(cx, cz, y, 9, 5);
        else if (q === 1) { bangle(cx - 2.5, cz - 1, y, 2); bangle(cx + 2, cz + 1.5, y, 2); bangle(cx + 2.4, cz - 2.4, y, 1.8); }
        else if (q === 2) { rbox(cx - 5, y, cz - 3.5, cx + 5, y + 1.6, cz + 3.5, .6, M.sofa, 30); chain(cx - 3.6, cz - 1, cx + 3.6, cz - 1, y + 1.4, 2.6); K.orb(cx, y + 1.9, cz + 1.6, .5, M.accent, 6); }
        else { K.nest(K.facing([cx, y, cz], [0, 0, 1]), function () { bust(.42, false); }); }
      }
    }

    /* ================= this room's own furniture ================= */
    /* a low stool in velvet on a gold column, with a low wrapped back (own frame: centred, facing +z) */
    function stool() {
      var A = 1.25, R0 = 8.1, R1 = 9.6, S = K.range(20);
      lathe(0, 0, [[0, 0], [7.2, 0], [7.2, .5], [6.6, 1], [1.3, 1.6], [1.1, 16.5], [2.6, 17], [0, 17.2]], 22, M.metal, { step: 99 });
      lathe(0, 0, [[0, 16.8], [9, 16.8], [9.8, 18], [9.6, 19.6], [8.6, 20.5], [0, 20.8]], 24, M.sofa, { step: 99 });
      var at = function (R, s, y) { var a = lerp(-A, A, s); return [R * Math.sin(a), y, -R * Math.cos(a)]; };
      var top = function (s) { return 28.5 - 1.6 * Math.pow(Math.abs(2 * s - 1), 2); };
      surf(S, [0, 1], function (s, t) { return at(R1, s, lerp(18, top(s), t)); }, M.sofa, { out: function (p) { return [p[0], 0, p[2]]; } });
      surf(S, [0, 1], function (s, t) { return at(R0, s, lerp(20.4, top(s), t)); }, M.sofa, { out: function (p) { return [-p[0], 0, -p[2]]; } });
      surf(S, [0, 1], function (s, t) { return at(lerp(R0, R1, t), s, top(s)); }, M.sofa, { out: function () { return [0, 1, 0]; } });
      [0, 1].forEach(function (e) {
        var a = lerp(-A, A, e), sg = e ? 1 : -1;
        surf([0, 1], [0, 1], function (s, t) { return at(lerp(R0, R1, s), e, lerp(18, top(e), t)); }, M.sofa, { out: function () { return [sg * Math.cos(a), 0, sg * Math.sin(a)]; } });
      });
      tube(function (s) { return at(R1 + .15, s, 23.4); }, .16, 18, 4, M.metal);                    // a gold line round the back
    }
    function stoolAt(x, z, fx, fz) { piece('stool', 'round'); put(x, z, fx, fz, stool); }

    /* a seated counter (own frame: along x from 0 to len, the staff at z = 0, the customers at z = CD): a lacquer
       body with a kneehole under the customers' side, a glass vitrine on top lined in velvet, lit from inside, a gold
       line round its edge */
    function counter(len, seed) {
      var d = CD, k = d - KNEE, top = CH - 2, gy = 36.5;
      box(1.4, 0, 1.4, len - 1.4, 3, k - 1.4, M.black, 30, 'y');                                      // the toe
      rbox(0, 3, 0, len, top, k, .4, M.feature, 8);                                                  // the body
      [0, len - 1.8].forEach(function (x) { rbox(x, 0, 0, x + 1.8, top, d, .3, M.feature, 8); });     // the two ends, down to the floor
      rbox(-.4, top, -.4, len + .4, top + 1.4, d + .4, .4, M.feature, 8);                            // the top
      box(-.5, top + .5, d + .38, len + .5, top + .9, d + .5, M.metal, 30, 'z');                        // a gold line along the customers' edge
      box(1.6, top + 1.4, 1.6, len - 1.6, top + 2, d - 1.6, M.sofa, 12);                                // the velvet bed
      inGroup('clear', function () {                                                                  // the glass
        plane([1.6, top + 1.4, d - 1.6], [len - 3.2, 0, 0], [0, gy - top - 1.4, 0], M.clear, 30);
        plane([len - 1.6, top + 1.4, 1.6], [3.2 - len, 0, 0], [0, gy - top - 1.4, 0], M.clear, 30);
        [1.6, len - 1.6].forEach(function (x) { plane([x, top + 1.4, 1.6], [0, 0, d - 3.2], [0, gy - top - 1.4, 0], M.clear, 30); });
        plane([1.6, gy, 1.6], [0, 0, d - 3.2], [len - 3.2, 0, 0], M.clear, 30);
      });
      [[1.6, 1.6], [len - 1.6, 1.6], [1.6, d - 1.6], [len - 1.6, d - 1.6]].forEach(function (q) { K.rodY(q[0], q[1], top + 1.4, gy, .3, M.metal, 4); });
      K.rodX(1.6, len - 1.6, gy, 1.6, .3, M.metal, 4); K.rodX(1.6, len - 1.6, gy, d - 1.6, .3, M.metal, 4);
      K.rodZ(1.6, gy, 1.6, d - 1.6, .3, M.metal, 4); K.rodZ(len - 1.6, gy, 1.6, d - 1.6, .3, M.metal, 4);
      plane([3, gy - .3, 3], [len - 6, 0, 0], [0, 0, 1.2], M.led, 30);                                 // a strip of light under the glass lid
      goods(4, len - 4, 4, d - 5, top + 2, seed);
      /* on the glass: a velvet tray with a set taken out, a small round mirror on a stand */
      rbox(len * .36 - 8, gy + .1, d - 10, len * .36 + 8, gy + 1, d - 1.5, .4, M.sofa, 30);
      chain(len * .36 - 5, d - 7.5, len * .36 + 5, d - 7.5, gy + 1, 3); K.orb(len * .36, gy + 1.5, d - 4, .7, M.accent, 8);
      lathe(len * .7, d - 6, [[0, gy], [2.6, gy], [2.6, gy + .4], [.4, gy + .9], [.4, gy + 6], [0, gy + 6]], 14, M.metal, { step: 99 });
      K.nest(K.frameOf([len * .7, gy + 10, d - 6], [1, 0, 0], [0, 0, 1], [0, -1, 0]), function () {     // the glass stands upright, facing the customer
        tube(function (s) { var a = 2 * PI * s; return [4.4 * Math.cos(a), 0, 4.4 * Math.sin(a)]; }, .35, 24, 5, M.metal);
        lathe(0, 0, [[0, -.05], [4.2, -.05], [4.2, .05], [0, .05]], 24, M.black, { step: 99 });
      });
    }
    /* one counter with its two stools: (sx, z0, z1) the staff edge and its run; dir +1 for the west wall */
    function counterAt(sx, z0, z1, dir, seed) {
      var len = z1 - z0;
      piece('counter');
      if (dir > 0) put(sx, z1, 1, 0, function () { counter(len, seed); });
      else put(sx, z0, -1, 0, function () { counter(len, seed); });
      var cx = sx + dir * (CD + 13);
      [z0 + len * .28, z0 + len * .72].forEach(function (z) { stoolAt(cx, z, -dir, 0); });
    }

    /* the diamond island: a round lacquer drum with a gold band, a glass drum on it lined in velvet, a bridal set on
       a neck form in the middle and rings round it */
    function island() {
      var x = ISLE[0], z = ISLE[1], r = ISLE[2], top = 31, gy = 45;
      piece('island', 'round');
      lathe(x, z, [[0, 0], [r - 2.5, 0], [r - 2.5, 3], [r - 3, 3.4], [r - 3, top - 2.5], [r, top - 2], [r, top], [0, top]], 40, M.feature, { step: 99 });
      tube(function (s) { var a = 2 * PI * s; return [x + (r + .1) * Math.cos(a), top - 1, z + (r + .1) * Math.sin(a)]; }, .3, 48, 4, M.metal);
      lathe(x, z, [[0, top], [r - 1.5, top], [r - 1.5, top + .7], [0, top + .7]], 36, M.sofa, { step: 99 });
      inGroup('clear', function () {
        surf(K.range(36), [0, 1], function (s, t) { var a = 2 * PI * s; return [x + (r - 1.5) * Math.cos(a), lerp(top + .7, gy, t), z + (r - 1.5) * Math.sin(a)]; }, M.clear, { out: function (p) { return [p[0] - x, 0, p[2] - z]; } });
        lathe(x, z, [[0, gy - .1], [r - 1.5, gy - .1], [r - 1.5, gy], [0, gy]], 36, M.clear, { step: 99 });
      });
      tube(function (s) { var a = 2 * PI * s; return [x + (r - 1.4) * Math.cos(a), gy, z + (r - 1.4) * Math.sin(a)]; }, .45, 48, 5, M.metal);
      K.disc(x, z, gy - .7, 7, .3, M.led, 20);                                                      // the light in the lid
      piece('island-things', 'none');
      lathe(x, z, [[0, top + .7], [5, top + .7], [5.4, top + 2.4], [0, top + 2.6]], 20, M.feature, { step: 99 });
      bustAt(x, top + 2.6, z, .62, 0, 1, true);
      for (var k = 0; k < 6; k++) (function (a) {
        var px = x + 13 * Math.cos(a), pz = z + 13 * Math.sin(a);
        lathe(px, pz, [[0, top + .7], [1.4, top + .7], [.5, top + 3.6], [0, top + 3.8]], 10, M.sofa, { step: 99 });
        tube(function (s) { var b = 2 * PI * s; return [px + .7 * Math.cos(b) * Math.cos(a + PI / 2), top + 4.4 + .7 * Math.sin(b), pz + .7 * Math.cos(b) * Math.sin(a + PI / 2)]; }, .14, 8, 3, M.metal);
        K.orb(px, top + 5.3, pz, .35, k % 2 ? M.accent : M.clear, 6);
      })(k / 6 * 2 * PI + .3);
      glow(x, gy - 2, z, 18, .12);
    }

    /* the wall cases on wall D (wall axes): a lacquer base, four tall bays lined in velvet behind glass, neck forms
       and sets on two glass shelves, a lit cornice */
    function wallCases() {
      var u0 = CASES[0], u1 = CASES[1], dep = 13, base = 30, top = 106, bays = 4, bw = (u1 - u0) / bays;
      rbox(u0, 0, 0, u1, base, dep, .4, M.feature, 8);
      box(u0 + 1, 0, dep - 1.4, u1 - 1, 3, dep - .6, M.black, 30, 'y');
      for (var b = 0; b < bays; b++) [10, 20].forEach(function (y) { box(u0 + b * bw + 3, y, dep - .1, u0 + (b + 1) * bw - 3, y + .3, dep + .05, M.metal, 30, 'z'); });   // gold lines: the drawers
      rbox(u0 - 1, top, 0, u1 + 1, top + 7, dep + 1.5, .4, M.feature, 8);
      plane([u0 + 2, top - .05, 2], [u1 - u0 - 4, 0, 0], [0, 0, dep - 4], M.led, 30);
      plane([u0, base, .25], [u1 - u0, 0, 0], [0, top - base, 0], M.sofa, 8);                         // velvet behind
      for (b = 0; b <= bays; b++) { var u = u0 + b * bw; rbox(u - 1.4, base, 0, u + 1.4, top, dep, .3, M.feature, 8); }
      [58, 82].forEach(function (y) {
        inGroup('clear', function () { plane([u0, y + .5, 1], [u1 - u0, 0, 0], [0, 0, dep - 2], M.clear, 30); });
        box(u0, y, dep - 1.4, u1, y + .5, dep - .9, M.metal, 30);
      });
      inGroup('clear', function () { plane([u0, base, dep], [u1 - u0, 0, 0], [0, top - base, 0], M.clear, 30); });
      box(u0, base - .1, dep - .2, u1, base + .4, dep + .3, M.metal, 30);
      K.reseed(5);
      for (b = 0; b < bays; b++) {
        var cu = u0 + (b + .5) * bw;
        K.nest(K.facing([cu, base, dep * .45], [0, 0, 1]), function () { bust(.9, b % 2 === 0); });
        [[58.5, 18], [82.5, 22]].forEach(function (q, r) { goods(cu - bw / 2 + 5, cu + bw / 2 - 5, 2, dep - 2, q[0] + .5, 11 + b * 3 + r); });
      }
    }

    /* the wall of twelve arched niches on wall B (wall axes): a lacquer face 5 in proud, each niche lined in velvet
       with a neck form and a necklace, lit from a small lamp in the head of its arch */
    function niches() {
      var u0 = NICHE[0], u1 = NICHE[1], D = 5, n = 6, nw = 20, pitch = (u1 - u0) / n, rows = [[36, 58], [78, 100]], y0 = 28, y1 = 114, rr = nw / 2;
      var cols = []; for (var i = 0; i < n; i++) cols.push(u0 + (i + .5) * pitch);
      /* the face: piers between the niches, rails above and below each row, spandrels round each arch */
      for (i = 0; i <= n; i++) {
        var a = i ? cols[i - 1] + rr : u0, b = i < n ? cols[i] - rr : u1;
        rbox(a, y0, 0, b, y1, D, .3, M.feature, 8);
      }
      [[y0, rows[0][0]], [rows[0][1] + rr, rows[1][0]], [rows[1][1] + rr, y1]].forEach(function (q) {
        cols.forEach(function (c) { box(c - rr, q[0], 0, c + rr, q[1], D, M.feature, 6); });
      });
      rows.forEach(function (row) {
        cols.forEach(function (c, k) {
          var ys = row[1], AA = K.range(12);
          surf(AA, [0, 1], function (s, t) {                         // the spandrel: from the arch out to the square
            var an = PI * s, ca = Math.cos(an), sa = Math.sin(an), out = rr / Math.max(Math.abs(ca), Math.abs(sa));
            var r = lerp(rr, out, t); return [c + r * ca, ys + r * sa, D];
          }, M.feature, { n: function () { return [0, 0, 1]; } });
          surf(AA, [0, 1], function (s, t) { var an = PI * s; return [c + rr * Math.cos(an), ys + rr * Math.sin(an), lerp(D, 0, t)]; }, M.feature, { out: function (p) { return [c - p[0], ys - p[1], 0]; } });
          plane([c - rr, row[0], .2], [nw, 0, 0], [0, ys - row[0] + rr, 0], M.sofa, 6);                  // velvet behind
          box(c - rr, row[0] - .6, .2, c + rr, row[0], D - .2, M.metal, 12, 'Y');                           // a gold sill
          K.orb(c, ys + rr - 2.2, D * .5, .55, M.led, 8);                                                  // the lamp in the head
          plane([c - rr + 2.5, ys + rr - 1.4, .6], [nw - 5, 0, 0], [0, 0, D - 1], M.led, 30);              // and a strip of light along it, facing down
          glow(W - 2.5, ys + rr - 2, c, 7, .05, 'B');
          K.nest(K.frameOf([c, row[0], 2.4], [1, 0, 0], [0, 1, 0], [0, 0, 1]), function () { bust(.95, k % 3 === 1); });
        });
      });
      box(u0 - 2, y1, 0, u1 + 2, y1 + 1.2, D + 1, M.metal, 30);
    }

    /* the bridal viewing room: two lacquer partitions, a silk curtain drawn back on a gold rod with tasselled
       tie-backs, an ivory sofa, a small table, a full-height mirror in a gold frame, a ring of crystal drops */
    function viewingRoom() {
      var X = VR.x, Z = VR.z, g0 = VR.gap[0], g1 = VR.gap[1], t = 2.2;
      piece('partition');
      rbox(X - t, 0, 0, X + t, H, Z + t, .3, M.feature, 8);
      rbox(0, 0, Z - t, g0, H, Z + t, .3, M.feature, 8);
      rbox(g1, 0, Z - t, X - t, H, Z + t, .3, M.feature, 8);
      rbox(g0, 100, Z - t, g1, H, Z + t, .3, M.feature, 8);
      box(g0 - .6, 99.4, Z + t, g1 + .6, 100, Z + t + .4, M.metal, 20, 'z');
      piece('curtain', 'none');
      K.within(K.frameOf([0, 0, Z + t], [1, 0, 0], [0, 1, 0], [0, 0, 1]), function () {
        K.drape(g0 - 8, g0 + 8, 0, 98, 3.5, .4, 2.2, M.drape);
        K.drape(g1 - 8, g1 + 8, 0, 98, 3.5, 2.1, 2.2, M.drape);
        K.rodX(g0 - 12, g1 + 12, 99, 4.4, .55, M.metal, 8);
        [g0 - 12, g1 + 12].forEach(function (u) { K.orb(u, 99, 4.4, 1.3, M.metal, 10); });
        [g0, g1].forEach(function (u, k) {                         // the tie-backs and their tassels
          var sg = k ? 1 : -1;
          tube(function (s) { var a = PI * s; return [u + sg * 3 + 7 * Math.cos(a) * -sg, 42 - 2.5 * Math.sin(a), 2.6 + 3.6 * Math.sin(a)]; }, .45, 12, 5, M.metal);
          var tu = u - sg * 4.5;
          K.orb(tu, 40.5, 6.4, 1.2, M.metal, 10);
          lathe(tu, 6.4, [[0, 30], [2.2, 30], [1.6, 36], [.8, 39.4], [0, 39.6]], 12, M.metal, { step: 99 });
        });
      });
      /* inside */
      piece('sofa');
      K.soft(3, 0, 26, 31, 17.5, 94, 2.4, M.fabric, {});
      K.soft(1, 15, 24, 11, 36, 96, 3, M.fabric, {});
      [[24, 31], [89, 96]].forEach(function (q) { K.soft(3, 15, q[0], 27, 26, q[1], 2.4, M.fabric, {}); });
      [[16, 44], [16, 60], [16, 76]].forEach(function (q, k) { K.pillow(q[0] - 2, 24.5, q[1], 6, 5.5, 2, -.3, k === 1 ? M.sofa : M.linen, PI / 2); });
      [[6, 27], [6, 93]].forEach(function (q) { lathe(q[0] + 4, q[1], [[0, 0], [1.2, 0], [.8, 3], [0, 3]], 8, M.metal, { step: 99 }); });
      piece('table', 'round');
      lathe(56, 60, [[0, 0], [8, 0], [8, .6], [2, 1.2], [1.4, 16], [11.5, 16.4], [11.5, 18], [0, 18]], 28, M.feature, { step: 99 });
      tube(function (s) { var a = 2 * PI * s; return [56 + 11.6 * Math.cos(a), 17.2, 60 + 11.6 * Math.sin(a)]; }, .25, 36, 4, M.metal);
      piece('table-things', 'none');
      rbox(49, 18, 54, 63, 19, 66, .5, M.sofa, 30); bustAt(56, 19, 60, .5, -1, 0, true);
      /* the mirror on the partition, inside, in a thin gold frame */
      var mz = [26, 94], my = [6, 102];
      inGroup('mirror', function () { plane([X - t - .15, my[0], mz[0]], [0, 0, mz[1] - mz[0]], [0, my[1] - my[0], 0], M.mirror, 6); });
      [[mz[0] - 1.2, mz[0]], [mz[1], mz[1] + 1.2]].forEach(function (q) { box(X - t - .9, my[0] - 1.2, q[0], X - t, my[1] + 1.2, q[1], M.metal, 20); });
      [[my[0] - 1.2, my[0]], [my[1], my[1] + 1.2]].forEach(function (q) { box(X - t - .9, q[0], mz[0], X - t, q[1], mz[1], M.metal, 20); });
      piece('plant', 'round');
      K.vase(96, 10, 0, 22, 4.2, M.ceramic, 0); K.stems(96, 10, 22, 26, 7);
    }
    /* a ring of crystal drops on gold rods, for the viewing room */
    function crystalRing(x, z, y, r) {
      tube(function (s) { var a = 2 * PI * s; return [x + r * Math.cos(a), y, z + r * Math.sin(a)]; }, .45, 40, 5, M.metal);
      [0, 1, 2].forEach(function (k) { var a = k * 2 * PI / 3; K.rodY(x + r * Math.cos(a) * .98, z + r * Math.sin(a) * .98, y, H - .5, .18, M.metal, 4); });
      for (var k = 0; k < 16; k++) (function (a, low) {
        var px = x + r * Math.cos(a), pz = z + r * Math.sin(a), yy = y - (low ? 7 : 4.5);
        K.rodY(px, pz, yy + 1, y, .08, M.metal, 3);
        K.orb(px, yy, pz, low ? 1.1 : .9, M.glass, 10, 1.5);
      })(k / 16 * 2 * PI, k % 2 === 0);
      glow(x, y - 5, z, r * 1.6, .12);
    }

    /* the cash desk: a lacquer counter with a green stone top, a slim screen, a card reader, a small dish of cards */
    function cashDesk() {
      var x0 = CASH[0], x1 = CASH[1], z = CASH[2], len = x1 - x0;
      piece('cash-desk');
      put(x0, z, 0, 1, function () {
        K.counter(len, { h: 38, d: 24, m: M.feature, topM: M.stone, front: 'panel', over: 2, toe: true });
        box(-.2, 36.5, 24.1, len + .2, 37, 24.5, M.metal, 30, 'z');
        piece('desk-things', 'none');
        rbox(len - 26, 38, 5, len - 12, 38.5, 13, .2, M.black, 30); rbox(len - 19.8, 38.5, 7.4, len - 18.2, 43, 8.6, .3, M.black, 30);
        rbox(len - 27, 42.2, 7, len - 11, 52, 7.8, .25, M.black, 30); plane([len - 11.5, 42.7, 7.82], [-15, 0, 0], [0, 8.8, 0], M.mirror, 30);   // the till asleep: a dark glass face
        rbox(16, 38, 12, 20, 38.9, 18, .3, M.black, 30);
        K.vase(9, 13, 38, 8, 2.4, M.ceramic, 0); K.stems(9, 13, 46, 12, 4);
      });
    }
    /* the safe door, standing half open (wall axes): a steel frame, a dark opening, the door swung out with a gold
       wheel on its face */
    function safe() {
      var u0 = SAFE[0], u1 = SAFE[1], h = 80, th = 6, ang = 1.05;
      rbox(u0 - 4, 0, 0, u1 + 4, h + 4, 3.2, .4, M.sanitary, 8);
      rbox(u0 - 8, h + 4, 0, u1 + 8, h + 7, 6, .3, M.feature, 8);                             // a lacquer hood with a line of light under it
      plane([u0 - 6, h + 3.95, 1], [u1 - u0 + 12, 0, 0], [0, 0, 4], M.led, 30);
      plane([u0, 0, 3.25], [u1 - u0, 0, 0], [0, h, 0], M.black, 8);
      K.nest(K.frameOf([u0, 0, 3.2], [Math.cos(ang), 0, Math.sin(ang)], [0, 1, 0], [-Math.sin(ang), 0, Math.cos(ang)]), function () {
        rbox(0, 1, -th, u1 - u0, h - 1, 0, .8, M.sanitary, 8);
        var cx = (u1 - u0) / 2, cy = 44;
        K.nest(K.frameOf([cx, cy, 0], [1, 0, 0], [0, 0, 1], [0, -1, 0]), function () {                    // the wheel, on the door's face
          lathe(0, 0, [[0, 0], [2.2, 0], [2.2, 2.4], [0, 2.6]], 16, M.metal, { step: 99 });
          tube(function (s) { var a = 2 * PI * s; return [9 * Math.cos(a), 3, 9 * Math.sin(a)]; }, .5, 32, 6, M.metal);
          for (var k = 0; k < 3; k++) (function (a) { tube(function (s) { return [9 * s * Math.cos(a), 3, 9 * s * Math.sin(a)]; }, .4, 2, 5, M.metal); })(k * 2 * PI / 3);
        });
        [16, h - 16].forEach(function (y) { box(-1, y - 3, -th + .5, .2, y + 3, -.5, M.sanitary, 8); });
      });
    }
    /* the screen of fine gold rods behind the shop windows (it holds the daylight back) and the guard's lobby */
    function rods() {
      piece('rod-screen', 'none');
      var z = L - 7;
      [[SHOP[0] + 2, DOOR[0] - 4], [DOOR[1] + 4, SHOP[1] - 2]].forEach(function (q) {
        for (var x = q[0]; x <= q[1] + .01; x += 2.6) K.rodY(x, z, 16, 106, .26, M.metal, 4);
        K.rodX(q[0] - 1, q[1] + 1, 106.5, z, .6, M.metal, 6); K.rodX(q[0] - 1, q[1] + 1, 15.5, z, .6, M.metal, 6);
      });
    }
    function lobby() {
      piece('inner-front');
      K.glassFront(0, W, LOB, 100, { kind: 'steel', door: IN, m: M.metal, H: H });
      piece('guard-stool', 'round');
      lathe(24, 412, [[0, 0], [6, 0], [6, .5], [1, 1.2], [1, 25], [7.5, 25.4], [7.5, 27.4], [0, 27.4]], 18, M.feature, { step: 99 });
      piece('sign-in-desk');
      rbox(198, 0, 396, 222, 38, 412, .4, M.feature, 8); box(197.8, 37, 395.8, 222.2, 37.5, 412.2, M.metal, 20);
      piece('desk-things', 'none'); rbox(204, 38, 400, 214, 38.8, 407, .3, M.linen, 30);
    }

    /* ================= walls ================= */
    var T = {
      A: function () {
        K.picture(28, 46, 80, 92, 0, M.metal, 4);                                // in the viewing room
        box(VR.x + 3, 30, 0, W, 30.4, .4, M.metal, 30, 'z');
      },
      B: function () {
        box(0, 30, 0, NICHE[0] - 2, 30.4, .4, M.metal, 30, 'z'); box(NICHE[1] + 2, 30, 0, LOB, 30.4, .4, M.metal, 30, 'z');
      },
      C: function () { K.shopfront(W - SHOP[1], W - SHOP[0], H - 26, { door: [W - DOOR[1], W - DOOR[0]], transom: 92, m: M.metal, riser: 16, riserM: M.feature, pane: 52 }); },
      D: function () {
        box(CASES[1] + 2, 30, 0, L - VR.z - 3, 30.4, .4, M.metal, 30, 'z'); box(L - LOB, 30, 0, CASES[0] - 2, 30.4, .4, M.metal, 30, 'z');
      }
    };
    K.walls(spec, function (k) { piece('wall', 'none'); T[k](); }, { skirt: {}, step: 4 });

    /* ================= floor and furniture ================= */
    K.floor(W, L, 4);
    group('furn');
    /* the fittings on the walls are built as furniture standing against them, so a wall cut away for the overview leaves them whole */
    piece('safe'); K.within(K.wallFrame(WALLS.A), safe);
    piece('niches'); K.within(K.wallFrame(WALLS.B), niches);
    piece('wall-cases'); K.within(K.wallFrame(WALLS.D), wallCases);
    RUNS.forEach(function (r, i) { counterAt(CW, r[0], r[1], 1, 3 + i); counterAt(CE, r[0], r[1], -1, 7 + i); });
    island();
    /* behind the island, one large arrangement: a green stone urn on an aubergine lacquer column, a spray of branches */
    piece('urn', 'round');
    (function (x, z) {
      lathe(x, z, [[0, 0], [8, 0], [8, 1.2], [6.4, 2], [6, 30], [7.6, 31], [7.6, 32.4], [0, 32.4]], 32, M.feature, { step: 99 });
      tube(function (s) { var a = 2 * PI * s; return [x + 7.7, 31.7, z].map(function (v, i) { return i === 0 ? x + 7.7 * Math.cos(a) : i === 2 ? z + 7.7 * Math.sin(a) : v; }); }, .22, 40, 4, M.metal);
      lathe(x, z, [[0, 32.4], [3.4, 32.4], [3.8, 33.4], [2.6, 34.6], [5.4, 38], [8.6, 44], [9, 47.6], [8.2, 48.4], [7.4, 47.8], [0, 46.4]], 36, M.stone, { step: 99 });
      K.reseed(17); K.stems(x, z, 46.6, 34, 13);
    })(ISLE[0], ISLE[1] - ISLE[2] - 16);
    viewingRoom();
    cashDesk();
    rods();
    lobby();

    /* ================= ceiling ================= */
    K.flatCeiling(W, L, H, DOWN, []);
    group('furn'); piece('light', 'none');
    crystalRing(56, 60, 108, 12);
    DOWN.forEach(function (p) { glows.push([p[0], H - .5, p[1], 5, .3, 'ceil']); });
    return { rug: [W / 2, L / 2, W / 2, L / 2], glows: glows, mirror: MIRROR };
  }

  var MX = VR.x - 2.35;
  var MIRROR = { p: [MX, 54, 60], n: [-1, 0, 0], gap: 6, pts: [[MX, 6, 26], [MX, 6, 94], [MX, 102, 26], [MX, 102, 94], [MX, 54, 60]] };
  var DOORX = (IN[0] + IN[1]) / 2;
  var spec = {
    id: 'jewellery', name: 'Jewellery store', WALLS: WALLS, size: [W, L], H: H, Hc: H, make: make, styles: STYLES,
    openings: [
      { wall: 'C', u: [W - SHOP[1], W - DOOR[1]], kind: 'window' }, { wall: 'C', u: [W - DOOR[0], W - SHOP[0]], kind: 'window' },
      { wall: 'C', u: [W - DOOR[1], W - DOOR[0]], kind: 'door' }],
    skirt: {},
    through: ['sheer', 'daylight', 'frost'],
    emit: { daylight: [1.9, 2.0, 2.2] },
    softboxes: [
      [[.36, .36, .37], [SHOP[0], 14, L - 10], [SHOP[1] - SHOP[0], 0, 0], [0, H - 44, 0], [0, 0, -1]],
      [[.16, .155, .15], [30, H - 3, 30], [W - 60, 0, 0], [0, 0, L - 60], [0, -1, 0]]
    ],
    view: {
      exposure: 1.55, balance: [1.0, .985, .965],
      start: { yaw: 214, pitch: 40, mode: 'in' }, centre: [W / 2, 30, L / 2],
      entry: [178, LOB - 18], look: [96, 46, 118],
      env: [W / 2, 60, L / 2], rug: [W / 2, L / 2, W / 2, L / 2],
      mirror: MIRROR, pool: 1.5,
      glows: []
    }
  };

  /* the page's controls (js/configurator.js). One design: `single` hides the theme and part-by-part lists; the
     parts below hold its finishes, one option each */
  spec.ui = {
    tab: 'Jewellery store', title: 'Jewellery store', single: true,
    blurb: 'A 20 by 36 ft jewellery store, finished as one design: glass vitrines lined in bottle-green velvet, each under its own pin spot, seated counters with low velvet stools, a wall of twelve lit arched niches, a round diamond island, and a curtained bridal viewing room with a full-height mirror, its fittings in aubergine lacquer with satin gold lines in a light champagne room.',
    strip: [['paint', 1], ['seats', 1], ['fittings', .8], ['floor', 1.2], ['curtain', .8]],
    parts: [
      { id: 'paint', name: 'Walls', note: 'Soft champagne, with the aubergine lacquer in the fittings', opts: [['champagne', 'Champagne', '#cdbca6', { paint: '#cdbca6' }]] },
      { id: 'feature', name: 'Lacquer', note: 'The counters, the cases, the niches and the partitions', opts: [['aubergine', 'Aubergine lacquer', '#35202f', { feature: '#35202f', featureGrain: 0 }]] },
      { id: 'seats', name: 'Velvet', note: 'The vitrine linings, the niches, the stools and the neck forms', opts: [['green', 'Bottle green', '#1f3a2e', { sofa: '#1a3127', sheen: .8, gloss: 0 }]] },
      { id: 'floor', name: 'Carpet', note: 'Pale champagne', opts: [['champagne', 'Champagne', ['#d8c4a2', '#cdb795'], { floor: '#d8c4a2', floorB: '#cdb795', floorKind: 8 }]] },
      { id: 'fittings', name: 'Gold', note: 'The lines, the rods, the frames and the jewellery', opts: [['gold', 'Satin gold', '#c9a45c', { metal: [.62, .46, .21], rough: 1.5 }]] },
      { id: 'stone', name: 'Desk top', note: 'Dark green stone', opts: [['green', 'Green stone', ['#26392f', '#6f8a78'], { stone: '#26392f', vein: '#6f8a78' }]] },
      { id: 'curtain', name: 'Curtain', note: 'The silk curtain to the viewing room', opts: [['silk', 'Champagne silk', '#d6c09c', { drape: '#d6c09c' }]] },
      { id: 'sofa', name: 'Sofa', note: 'The sofa in the viewing room', opts: [['ivory', 'Ivory velvet', '#e9dfcc', { fabric: '#e9dfcc' }]] },
      { id: 'light', name: 'Lamp light', note: 'The colour of the lamps', opts: [['warm', 'Warm', '#ffe7c2', { light: 'warm' }]] }
    ],
    looks: [
      { id: 'velvet', name: 'Velvet vitrines', line: 'Glass vitrines lined in bottle-green velvet under pin spots, a wall of arched niches, a diamond island and a curtained bridal room, in aubergine lacquer and satin gold',
        set: { paint: 'champagne', feature: 'aubergine', seats: 'green', floor: 'champagne', fittings: 'gold', stone: 'green', curtain: 'silk', sofa: 'ivory', light: 'warm' },
        extra: { trim: '#efe5d2', frost: '#efe2c8', linen: '#ece0c8', screen: '#141012', ceramic: '#f1ece2', accent: '#8e1f2c', sanitary: '#3a2e26', mirror: '#7a7068', black: '#120d10', art: ['#2b1826', '#1f3a2e', '#c9a45c'], mix: [1.5, 1], night: { day: .01, lamps: 3.1, exposure: 1.2 }, exposure: 1 } }
    ]
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = spec;
  else { host.Rooms = host.Rooms || {}; host.Rooms.jewellery = spec; }
})(this);
