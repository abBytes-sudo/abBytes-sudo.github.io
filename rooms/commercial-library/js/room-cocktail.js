/* The cocktail bar (22 ft by 38 ft, 12 ft ceiling): one finished design, "Glass canopy".
   The shopfront on the south wall, its timber blinds half down, the host stand inside the door. In the middle an
   island bar of black-stained oak with a dark green marble top, an oxblood leather bolster and a brass foot rail,
   fourteen stools round it; in its centre a back-lit spirit tower, and over it a canopy of three hundred coupes
   hanging upside down from an oak and brass rack. Down the west wall four oxblood leather booths, a pleated lamp on
   every table; down the east wall a row of high two-tops under a long smoked mirror; in the north-east corner a small
   round stage for one musician. All the furniture and fittings are this room's own; only the shell and small helpers
   come from the kit.
   After any change here run:  node tools/overlap.js cocktail  then  node tools/bake.js cocktail 600 canopy
   World: x west to east, z from the back wall (0) to the shopfront (L). */
(function (host) {
  'use strict';
  var PI = Math.PI;
  var W = 264, L = 456, H = 144;
  var STYLES = ['canopy'];
  var WALLS = {
    A: { len: W, o: [0, 0, 0], U: [1, 0, 0], N: [0, 0, 1] },          // the back wall
    B: { len: L, o: [W, 0, 0], U: [0, 0, 1], N: [-1, 0, 0] },         // east: the smoked mirror (u = z)
    C: { len: W, o: [W, 0, L], U: [-1, 0, 0], N: [0, 0, -1] },        // the shopfront (u = W - x)
    D: { len: L, o: [0, 0, L], U: [0, 0, -1], N: [1, 0, 0] }          // west: the booths (u = L - z)
  };
  var SHOP = [18, 246], DOOR = [108, 156];                             // the shopfront and its door, by x
  var ISL = [88, 184, 150, 342], TOP = 42, RING = 20;                  // the island: x0, x1, z0, z1; its height; the depth of its top
  var TOWER = [130, 142, 224, 268];                                    // the spirit tower in the island's middle
  var RACK = 104;                                                      // the underside of the glass rack
  var BOOTHS = [52, 136, 220, 304], BP = 84, BX = 44;                  // the booths: where each starts (z), its length, its depth from the wall
  var TWOS = [104, 170, 236, 302, 368], TX = 236;                      // the high two-tops: z, and x
  var STAGE = [180, 0, 72];                                            // the stage: x0, z0, its radius-ish depth
  var MIR = [86, 404, 48, 100];                                        // the smoked mirror on wall B: z0, z1, y0, y1
  var DOWN = [[23, 94], [23, 178], [23, 262], [23, 346], [TX, 137], [TX, 269], [TX, 401], [224, 34], [137, 410], [137, 120], [137, 372]];

  function make(K, style) {
    var M = K.M, box = K.box, rbox = K.rbox, tube = K.tube, lathe = K.lathe, plane = K.plane, surf = K.surf, piece = K.piece, group = K.group, put = K.put, inGroup = K.inGroup, lerp = K.lerp;
    var glows = [];
    var glow = function (x, y, z, r, k, tag) { glows.push([x, y, z, r, k, tag || null]); };

    /* ================= small things ================= */
    /* a coupe hanging upside down: its foot at y (in a rail), the bowl below. The bowl and foot are clear glass; the
       stem and a fine band at the rim are a paler glass, so each one reads as a glass, not a smudge */
    function coupeDown(x, z, y) {
      lathe(x, z, [[2.1, y - 6.4], [2, y - 5.7], [1.5, y - 4.7], [.7, y - 4.3], [.18, y - 4.1]], 8, M.clear, { step: 99 });
      lathe(x, z, [[.18, y - 4.1], [.16, y - .9]], 8, M.frost, { step: 99 });
      lathe(x, z, [[.16, y - .9], [1.5, y - .3], [1.55, y], [0, y + .05]], 8, M.clear, { step: 99 });
      lathe(x, z, [[2.12, y - 6.42], [2.12, y - 6.24]], 16, M.frost, { step: 99 });
    }
    /* a coupe standing on a bar or table */
    function coupeUp(x, z, y) {
      lathe(x, z, [[0, y], [1.5, y], [1.45, y + .3], [.16, y + .9]], 8, M.clear, { step: 99 });
      lathe(x, z, [[.16, y + .9], [.18, y + 4.1]], 8, M.frost, { step: 99 });
      lathe(x, z, [[.18, y + 4.1], [.7, y + 4.3], [1.5, y + 4.7], [2, y + 5.7], [2.1, y + 6.4]], 8, M.clear, { step: 99 });
      lathe(x, z, [[2.12, y + 6.24], [2.12, y + 6.42]], 16, M.frost, { step: 99 });
    }
    function tumbler(x, z, y) { lathe(x, z, [[0, y], [1.5, y], [1.6, y + 3.4], [1.45, y + 3.4], [1.35, y + .5], [0, y + .5]], 10, M.clear, { step: 99 }); }
    /* a cut-glass ice bucket with a brass rim and tongs */
    function iceBucket(x, z, y) {
      inGroup('clear', function () { lathe(x, z, [[0, y], [3, y], [3.6, y + 6.5], [3.3, y + 6.5], [2.7, y + .6], [0, y + .6]], 16, M.clear, { step: 99 }); });
      tube(function (s) { var a = 2 * PI * s; return [x + 3.55 * Math.cos(a), y + 6.5, z + 3.55 * Math.sin(a)]; }, .2, 20, 4, M.metal);
      for (var k = 0; k < 7; k++) K.orb(x - 1.6 + (k % 3) * 1.6, y + 5.2 + (k > 4 ? .9 : 0), z - .9 + Math.floor(k / 3) * 1, .75, M.linen, 6);
      tube(function (s) { return [x + 2 + 2.6 * s, y + 7 - 4 * s * s, z + .5]; }, .12, 4, 3, M.metal);
    }
    /* a shaker: a steel tin, its cap */
    function shaker(x, z, y) {
      lathe(x, z, [[0, y], [1.3, y], [1.6, y + 5], [1.45, y + 5.2], [.9, y + 6.8], [.5, y + 7.4], [0, y + 7.5]], 12, M.sanitary, { step: 99 });
    }

    /* ================= the island bar ================= */
    function island() {
      var x0 = ISL[0], x1 = ISL[1], z0 = ISL[2], z1 = ISL[3], r = RING, i0 = x0 + r, i1 = x1 - r, j0 = z0 + r, j1 = z1 - r;
      piece('island');
      /* the body: four sides of black-stained oak, reeded on the guests' faces, a toe in black */
      var sides = [[x0, z0, x1, z0 + 16], [x0, z1 - 16, x1, z1], [x0, z0 + 16, x0 + 16, z1 - 16], [x1 - 16, z0 + 16, x1, z1 - 16]];
      sides.forEach(function (q) { box(q[0] + 2, 0, q[1] + 2, q[2] - 2, 4, q[3] - 2, M.black, 30); rbox(q[0] + 1, 4, q[1] + 1, q[2] - 1, TOP - 2, q[3] - 1, .4, M.wood, 8); });
      for (var x = x0 + 4; x < x1 - 2; x += 3.2) { box(x, 5, z0 + .5, x + 1.8, TOP - 3, z0 + 1.2, M.wood, 40); box(x, 5, z1 - 1.2, x + 1.8, TOP - 3, z1 - .5, M.wood, 40); }
      for (var z = z0 + 4; z < z1 - 2; z += 3.2) { box(x0 + .5, 5, z, x0 + 1.2, TOP - 3, z + 1.8, M.wood, 40); box(x1 - 1.2, 5, z, x1 - .5, TOP - 3, z + 1.8, M.wood, 40); }
      /* the top: dark green marble round the ring, a leather bolster on its outer edge */
      [[x0, z0, x1, j0], [x0, j1, x1, z1], [x0, j0, i0, j1], [i1, j0, x1, j1]].forEach(function (q) { box(q[0], TOP - 2, q[1], q[2], TOP, q[3], M.stone, 8); });
      var bol = function (xa, za, xb, zb) { rbox(xa, TOP, za, xb, TOP + 2.6, zb, 1.2, M.sofa, 8); };
      bol(x0 - 1, z0 - 1, x1 + 1, z0 + 4); bol(x0 - 1, z1 - 4, x1 + 1, z1 + 1); bol(x0 - 1, z0 + 4, x0 + 4, z1 - 4); bol(x1 - 4, z0 + 4, x1 + 1, z1 - 4);
      /* the brass foot rail on its posts */
      var fr = 7, fy = 8;
      K.rodX(x0 - fr, x1 + fr, fy, z0 - fr, .75, M.metal, 8); K.rodX(x0 - fr, x1 + fr, fy, z1 + fr, .75, M.metal, 8);
      K.rodZ(x0 - fr, fy, z0 - fr, z1 + fr, .75, M.metal, 8); K.rodZ(x1 + fr, fy, z0 - fr, z1 + fr, .75, M.metal, 8);
      [[x0, z0], [x1, z0], [x0, z1], [x1, z1]].forEach(function (q) { var sx = q[0] === x0 ? -1 : 1, sz = q[1] === z0 ? -1 : 1; K.orb(q[0] + sx * fr, fy, q[1] + sz * fr, 1.1, M.metal, 8); });
      for (x = x0 + 20; x < x1 - 10; x += 44) [z0, z1].forEach(function (zz) { var sz = zz === z0 ? -1 : 1; K.rodZ(x, fy, zz, zz + sz * fr, .5, M.metal, 6); });
      for (z = z0 + 24; z < z1 - 10; z += 48) [x0, x1].forEach(function (xx) { var sx = xx === x0 ? -1 : 1; K.rodX(Math.min(xx, xx + sx * fr), Math.max(xx, xx + sx * fr), fy, z, .5, M.metal, 6); });
      /* the working side: a lower steel back counter all round inside, the well's floor in black */
      [[i0, j0, i1, j0 + 6], [i0, j1 - 6, i1, j1], [i0, j0 + 6, i0 + 6, j1 - 6], [i1 - 6, j0 + 6, i1, j1 - 6]].forEach(function (q) { box(q[0], 0, q[1], q[2], 34, q[3], M.sanitary, 12); });
      /* on the bar: coupes set out, a tray of glasses, the ice bucket and shakers */
      piece('bar-things', 'none');
      [[x0 + 10, z0 + 8], [x0 + 46, z0 + 9], [x1 - 12, z0 + 9]].forEach(function (q) { inGroup('clear', function () { coupeUp(q[0], q[1], TOP); }); });
      [[x0 + 9, z1 - 8], [x1 - 30, z1 - 9]].forEach(function (q) { inGroup('clear', function () { coupeUp(q[0], q[1], TOP); tumbler(q[0] + 6, q[1] + 1, TOP); }); });
      iceBucket(x0 + 9, z0 + 70, TOP); shaker(x0 + 10, z0 + 82, TOP); shaker(x0 + 14, z0 + 85, TOP);
      iceBucket(x1 - 9, z1 - 64, TOP); shaker(x1 - 9, z1 - 76, TOP);
      rbox(x1 - 14, TOP, z0 + 40, x1 - 4, TOP + .5, z0 + 56, .4, M.metal, 30);
      inGroup('clear', function () { for (var k = 0; k < 6; k++) tumbler(x1 - 11.5 + (k % 2) * 5, z0 + 43 + Math.floor(k / 2) * 5, TOP + .5); });
    }

    /* a bottle of spirits, cheap: kind 0 a tall round bottle, 1 a squat decanter, 2 a long neck */
    function spirit(x, z, y, h, kind, m) {
      var r = kind === 1 ? 1.6 : 1.35, P = kind === 1 ? [[0, 0], [1, 0], [1, .62], [.45, .72], [.4, .8], [.75, .9], [0, .95]] : kind === 2 ? [[0, 0], [1, 0], [1, .5], [.3, .66], [.28, 1], [0, 1]] : [[0, 0], [1, 0], [1, .66], [.38, .78], [.38, 1], [0, 1]];
      lathe(x, z, P.map(function (q) { return [q[0] * r, y + q[1] * (kind === 1 ? h * .7 : h)]; }), 7, m, { step: 99 });
    }
    /* the spirit tower: an onyx-lit core on a black plinth, four faces of glass shelves with bottles, up to the rack */
    function tower() {
      var x0 = TOWER[0], x1 = TOWER[1], z0 = TOWER[2], z1 = TOWER[3], cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      piece('tower');
      box(x0, 0, z0, x1, 36, z1, M.black, 12);
      box(x0 + 3, 36, z0 + 3, x1 - 3, RACK, z1 - 3, M.onyx, 6);
      [[x0, z0], [x1 - 1.2, z0], [x0, z1 - 1.2], [x1 - 1.2, z1 - 1.2]].forEach(function (q) { box(q[0], 36, q[1], q[0] + 1.2, RACK, q[1] + 1.2, M.metal, 8); });
      piece('tower-things', 'none');
      var shelves = [40, 54, 68, 82];
      shelves.forEach(function (y, r) {
        inGroup('clear', function () { box(x0 + .2, y - .4, z0 + .2, x1 - .2, y, z1 - .2, M.clear, 30); });
        box(x0, y - .6, z0, x1, y - .4, z0 + .6, M.metal, 30); box(x0, y - .6, z1 - .6, x1, y - .4, z1, M.metal, 30);
        K.reseed(31 + r);
        var put4 = function (px, pz) {
          var k = Math.floor(K.rnd() * 5), h = 10 + K.rnd() * 3.5, m = [M.wood, M.clear, M.accent, M.black, M.wood][k];
          if (m === M.clear) inGroup('clear', function () { spirit(px, pz, y, h, k % 3, m); }); else spirit(px, pz, y, h, k % 3, m);
        };
        for (var x = x0 + 3.5; x < x1 - 2; x += 5) { put4(x, z0 + 1.7); put4(x, z1 - 1.7); }
        for (var z = z0 + 5; z < z1 - 3; z += 3.6) { put4(x0 + 1.7, z); put4(x1 - 1.7, z); }
      });
      glow(cx, 70, cz, 30, .1);
    }

    /* the glass rack: an oak frame bound in brass, hung on brass rods, fifteen rails of coupes each side of the tower */
    function rack() {
      var x0 = ISL[0] + 4, x1 = ISL[1] - 4, z0 = ISL[2] + 4, z1 = ISL[3] - 4, y = RACK, t = 3.4;
      piece('rack', 'none');
      var frame = function (za, zb) {
        rbox(x0, y, za, x1, y + t, za + 2.4, .3, M.wood, 8); rbox(x0, y, zb - 2.4, x1, y + t, zb, .3, M.wood, 8);
        rbox(x0, y, za, x0 + 2.4, y + t, zb, .3, M.wood, 8); rbox(x1 - 2.4, y, za, x1, y + t, zb, .3, M.wood, 8);
        [[x0 - .2, za - .2, x1 + .2, za + 2.6], [x0 - .2, zb - 2.6, x1 + .2, zb + .2], [x0 - .2, za + 2.6, x0 + 2.6, zb - 2.6], [x1 - 2.6, za + 2.6, x1 + .2, zb - 2.6]].forEach(function (q) { box(q[0], y + t, q[1], q[2], y + t + .3, q[3], M.metal, 40); });   // brass binding the frame
      };
      var halves = [[z0, TOWER[2] - 2], [TOWER[3] + 2, z1]];
      halves.forEach(function (q) { frame(q[0], q[1]); });
      var n = 15, dx = (x1 - x0 - 6) / (n - 1), cnt = 0;
      for (var i = 0; i < n; i++) {
        var x = x0 + 3 + i * dx;
        halves.forEach(function (q) {
          box(x - .9, y + .2, q[0] + 2.4, x + .9, y + .6, q[1] - 2.4, M.metal, 40);
          var len = q[1] - q[0] - 6, per = 10, dz = len / per;
          inGroup('clear', function () { for (var j = 0; j < per; j++) { coupeDown(x, q[0] + 3 + (j + .5) * dz, y + .2); cnt++; } });
        });
      }
      [[x0 + 2, z0 + 2], [x1 - 2, z0 + 2], [x0 + 2, z1 - 2], [x1 - 2, z1 - 2], [x0 + 2, TOWER[2] - 3], [x1 - 2, TOWER[2] - 3], [x0 + 2, TOWER[3] + 3], [x1 - 2, TOWER[3] + 3]].forEach(function (q) { K.rodY(q[0], q[1], y + t, H, .35, M.metal, 6); });
      return cnt;
    }

    /* ================= seats ================= */
    /* a bar stool: a round oxblood seat with a low wrapped back on four black oak legs and a brass ring (own frame, facing +z) */
    function stool(S) {
      S = S || 30;
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) { K.legTo(q[0] * 8.6, q[1] * 8.6, S - 1.5, -q[0] * 2.6, -q[1] * 2.6, .7, M.wood); });
      tube(function (s) { var a = 2 * PI * s; return [7.3 * Math.cos(a), 11, 7.3 * Math.sin(a)]; }, .42, 24, 6, M.metal);
      lathe(0, 0, [[0, S - 1.6], [7.5, S - 1.6], [7.5, S - .6], [0, S - .6]], 20, M.wood, { step: 99 });
      lathe(0, 0, [[0, S - .6], [8, S - .6], [8.5, S + .6], [8.2, S + 2.2], [7, S + 2.8], [0, S + 3]], 24, M.sofa, { step: 99 });
      var A = 1.15, R0 = 7, R1 = 8.4, top = S + 10;
      surf(K.range(16), [0, 1], function (s, t) { var a = lerp(-A, A, s); return [R1 * Math.sin(a), lerp(S + 2, top - 1.2 * Math.pow(2 * s - 1, 2), t), -R1 * Math.cos(a)]; }, M.sofa, { out: function (p) { return [p[0], 0, p[2]]; } });
      surf(K.range(16), [0, 1], function (s, t) { var a = lerp(-A, A, s); return [R0 * Math.sin(a), lerp(S + 2.6, top - 1.2 * Math.pow(2 * s - 1, 2), t), -R0 * Math.cos(a)]; }, M.sofa, { out: function (p) { return [-p[0], 0, -p[2]]; } });
      surf(K.range(16), [0, 1], function (s, t) { var a = lerp(-A, A, s), r = lerp(R0, R1, t); return [r * Math.sin(a), top - 1.2 * Math.pow(2 * s - 1, 2), -r * Math.cos(a)]; }, M.sofa, { out: function () { return [0, 1, 0]; } });
      tube(function (s) { var a = lerp(-A, A, s); return [(R1 + .1) * Math.sin(a), S + 5, -(R1 + .1) * Math.cos(a)]; }, .14, 14, 4, M.metal);
    }
    function stoolAt(x, z, fx, fz, S) { piece('stool', 'round'); put(x, z, fx, fz, function () { stool(S); }); }

    /* a booth bench along x (own frame: the seat's front at z = 0, its back towards -z; from x 0 to len), channel-tufted */
    function bench(len) {
      var sd = 18, bk = 5, sh = 18, bh = 50;
      box(1, 0, -sd + 1, len - 1, 4, -1, M.black, 30);
      rbox(0, 4, -sd, len, sh - 4, 0, .5, M.wood, 8);
      K.soft(0, sh - 4, -sd, len, sh, .5, 1.5, M.sofa, {});
      rbox(0, 4, -sd - bk, len, bh, -sd, .5, M.wood, 8);
      var n = Math.round(len / 8.5), cw = len / n;
      for (var i = 0; i < n; i++) K.soft(i * cw + .25, sh + 1, -sd - .2, (i + 1) * cw - .25, bh - 4, -sd + 3.2, 1.4, M.sofa, { crown: .4 });
      rbox(-.5, bh - 1.5, -sd - bk - .5, len + .5, bh + .5, -sd + .4, .4, M.wood, 8);
    }
    /* a table lamp with a small pleated shade */
    function pleatLamp(x, z, y) {
      lathe(x, z, [[0, y], [2.6, y], [2.6, y + .5], [.5, y + 1.1], [.45, y + 11], [0, y + 11]], 14, M.metal, { step: 99 });
      var y0 = y + 9.6, y1 = y + 15, P = 24;
      surf(K.range(P * 2), [0, 1], function (s, t) {
        var a = 2 * PI * s, pl = (Math.floor(s * P * 2) % 2 ? 1 : 0), r = lerp(4.4, 2.6, t) + (s * P * 2 % 1) * 0 + (pl ? .22 : -.22);
        return [x + r * Math.cos(a), lerp(y0, y1, t), z + r * Math.sin(a)];
      }, M.shade, { out: function (p) { return [p[0] - x, 0, p[2] - z]; } });
      K.orb(x, y + 11.6, z, .9, M.bulb, 8);
      glow(x, y + 12, z, 9, .18);
    }
    /* one booth: two benches facing over a black oak table, the lamp on it by the wall; from z = zb for BP inches */
    function booth(zb) {
      var bl = BX, tz0 = zb + 25, tz1 = zb + BP - 25;
      piece('bench'); K.nest(K.frameOf([0, 0, zb + 23.6], [1, 0, 0], [0, 1, 0], [0, 0, 1]), function () { bench(bl); });
      piece('bench'); K.nest(K.frameOf([bl, 0, zb + BP - 23.6], [-1, 0, 0], [0, 1, 0], [0, 0, -1]), function () { bench(bl); });
      piece('booth-table');
      var tx0 = 2, tx1 = bl - 10;
      rbox(tx0, 28.5, tz0 + 1, tx1, 30, tz1 - 1, .5, M.wood, 8);
      box(tx0 + 1, 29.2, tz1 - 1.7, tx1 - 1, 29.6, tz1 - 1, M.metal, 30);
      lathe((tx0 + tx1) / 2 + 4, (tz0 + tz1) / 2, [[0, 0], [9, 0], [9, 1], [1.8, 1.8], [1.6, 28.5], [0, 28.5]], 18, M.black, { step: 99 });
      piece('booth-things', 'none');
      pleatLamp(tx0 + 6, (tz0 + tz1) / 2, 30);
      inGroup('clear', function () { coupeUp(tx1 - 8, tz0 + 6, 30); tumbler(tx1 - 7, tz1 - 6, 30); });
      lathe(tx1 - 16, (tz0 + tz1) / 2 + 4, [[0, 30], [2.4, 30], [2.4, 30.5], [0, 30.6]], 12, M.metal, { step: 99 });
    }
    /* a high two-top: a round green marble top with a brass edge on a black column */
    function twoTop(x, z) {
      piece('two-top', 'round');
      lathe(x, z, [[0, 0], [9, 0], [9, 1], [2, 2], [1.6, 39], [3, 40], [0, 40]], 20, M.black, { step: 99 });
      lathe(x, z, [[0, 40], [12.5, 40], [12.5, 41.6], [0, 41.6]], 28, M.stone, { step: 99 });
      tube(function (s) { var a = 2 * PI * s; return [x + 12.6 * Math.cos(a), 40.8, z + 12.6 * Math.sin(a)]; }, .45, 32, 6, M.metal);
      piece('two-things', 'none');
      lathe(x - 3, z + 2, [[0, 41.6], [2, 41.6], [2, 42], [.35, 42.6], [.35, 49], [0, 49]], 14, M.metal, { step: 99 });   // a small brass lamp
      lathe(x - 3, z + 2, [[3.4, 47.4], [2, 51.4]], 24, M.shade, { step: 99 });
      glow(x - 3, 49.5, z + 2, 7, .14);
      inGroup('clear', function () { coupeUp(x + 5, z - 3, 41.6); });
      [-1, 1].forEach(function (sg) { stoolAt(x, z + sg * 22, 0, -sg, 28); });
    }

    /* ================= the stage and the host stand ================= */
    function stage() {
      var x0 = STAGE[0], R = STAGE[2];
      piece('stage');
      surf(K.range(16), [0, 1], function (s, t) { var a = PI / 2 * s; return [W - (W - x0) * Math.cos(a) * 1, t * 8, R * Math.sin(a)]; }, M.wood, { out: function (p) { return [p[0] - W, 0, p[2]]; } });
      surf(K.range(16), [0, 1], function (s, t) { var a = PI / 2 * s; return [W - (W - x0) * Math.cos(a) * t, 8, R * Math.sin(a) * t]; }, M.wood, { out: function () { return [0, 1, 0]; } });
      tube(function (s) { var a = PI / 2 * s; return [W - (W - x0 + .2) * Math.cos(a), 7.6, (R + .2) * Math.sin(a)]; }, .3, 16, 4, M.metal);
      piece('stage-things', 'none');
      /* a stool, a guitar on its stand, a microphone, a small amplifier */
      K.nest(K.facing([228, 8, 28], [-.5, 0, 1]), function () { stool(26); });
      K.nest(K.facing([206, 8, 18], [-.3, 0, 1]), function () {
        [[-3, -3], [3, -3], [0, 4]].forEach(function (q) { tube(function (s) { return [q[0] * (1 - s * .7), 14 * s, q[1] * (1 - s * .7)]; }, .25, 2, 4, M.black); });
        K.nest(K.frameOf([0, 14, 0], [1, 0, 0], [0, Math.cos(.2), -Math.sin(.2)], [0, Math.sin(.2), Math.cos(.2)]), function () {
          K.nest(K.frameOf([0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, .24]), function () { K.orb(0, 7, 0, 7.4, M.wood, 18); K.orb(0, 16, 0, 5.6, M.wood, 16); });   // the body: two lobes
          box(-.9, 19, -.5, .9, 37, .7, M.black, 8);                                                     // the neck
          box(-1.3, 37, -.5, 1.3, 42, .9, M.black, 8);                                                   // the head
        });
      });
      K.rodY(240, 50, 8, 62, .3, M.black, 6); lathe(240, 50, [[0, 8], [5, 8], [5, 8.6], [0, 8.8]], 14, M.black, { step: 99 });
      K.nest(K.frameOf([240, 62, 50], [1, 0, 0], [0, .8, .6], [0, -.6, .8]), function () { lathe(0, 0, [[0, 0], [.6, 0], [.8, 3], [1, 4.4], [.7, 5.4], [0, 5.6]], 10, M.sanitary, { step: 99 }); });
      rbox(248, 8, 10, 262, 24, 20, .6, M.black, 8); plane([249, 10, 20.05], [12, 0, 0], [0, 12, 0], M.fabric, 12);
      glow(226, 40, 30, 20, .06);
      /* a pinspot over the stage: a small brass can in the ceiling */
      lathe(226, 30, [[3.2, H], [3.2, H - 3], [2.6, H - 3.2]], 20, M.metal, { step: 99 }); K.disc(226, 30, H - 3.1, 2.6, .1, M.downlight, 20);
    }
    function hostStand() {
      piece('host-stand');
      put(196, 418, -.4, 1, function () {
        rbox(-10, 0, -7, 10, 3, 7, .4, M.black, 8);
        rbox(-8.5, 3, -5.5, 8.5, 42, 5.5, .6, M.wood, 8);
        for (var x = -7.6; x < 7.8; x += 2.4) box(x, 5, 5.4, x + 1.3, 40, 6, M.wood, 40);
        K.nest(K.frameOf([0, 42, 0], [1, 0, 0], [0, Math.cos(.25), Math.sin(.25)], [0, -Math.sin(.25), Math.cos(.25)]), function () {
          rbox(-10.5, 0, -7.5, 10.5, 1.6, 7.5, .5, M.wood, 8); box(-10.6, .6, 7.4, 10.6, 1.1, 7.7, M.metal, 30);
          rbox(-6, 1.6, -4, 4, 1.9, 4, .2, M.linen, 30);
        });
        K.rodY(8, -5, 44, 56, .3, M.metal, 6);
        K.nest(K.frameOf([8, 56, -5], [1, 0, 0], [0, 1, 0], [0, 0, 1]), function () { lathe(0, 0, [[0, -2.6], [3.4, -2.4], [2.4, 0], [.6, .6], [0, .6]], 14, M.metal, { step: 99 }); });
        glow(8, 54, -5, 6, .08);
      });
    }

    /* ================= walls ================= */
    /* black-stained oak boards to the picture rail, a brass line on it */
    function panelling(u0, u1, top) {
      for (var u = u0; u < u1 - .5; u += 7) box(u + .15, 0, 0, Math.min(u + 6.85, u1), top, 1.2, M.wood, 24);
      box(u0, top, 0, u1, top + 2.2, 2.2, M.wood, 30, 'z'); box(u0, top + 2.2, 0, u1, top + 2.6, 2.4, M.metal, 30, 'z');
      for (var w = u0 + 24; w < u1 - 16; w += 56) plane([w - 8, top - .05, 1.4], [16, 0, 0], [0, 0, .7], M.led, 20);   // a soft wash down every second bay
    }
    var T = {
      A: function () { panelling(0, W, 96); },
      B: function () {
        panelling(0, MIR[0] - 3, 96); panelling(MIR[1] + 3, L, 96);
        box(MIR[0] - 3, 0, 0, MIR[1] + 3, MIR[2] - 3, 1.2, M.wood, 12);
        box(MIR[0] - 3, MIR[3] + 3, 0, MIR[1] + 3, 96, 1.2, M.wood, 12);
        /* a change of group drops the wall's own axes, so the glass is stood on the wall again */
        inGroup('mirror', function () { K.within(K.wallFrame(WALLS.B), function () { plane([MIR[0], MIR[2], .8], [MIR[1] - MIR[0], 0, 0], [0, MIR[3] - MIR[2], 0], M.mirror, 6); }); });
        [[MIR[0] - 3, MIR[0]], [MIR[1], MIR[1] + 3]].forEach(function (q) { box(q[0], MIR[2] - 3, 0, q[1], MIR[3] + 3, 1.8, M.metal, 20); });
        [[MIR[2] - 3, MIR[2]], [MIR[3], MIR[3] + 3]].forEach(function (q) { box(MIR[0], q[0], 0, MIR[1], q[1], 1.8, M.metal, 20); });
        box(MIR[0] - 3, 96, 0, MIR[1] + 3, 98.2, 2.2, M.wood, 30, 'z'); box(MIR[0] - 3, 98.2, 0, MIR[1] + 3, 98.6, 2.4, M.metal, 30, 'z');
      },
      C: function () {
        K.shopfront(W - SHOP[1], W - SHOP[0], H - 34, { door: [W - DOOR[1], W - DOOR[0]], transom: 92, m: M.black, riser: 18, riserM: M.wood, pane: 56 });
        [[W - SHOP[1], W - DOOR[1] - 3], [W - DOOR[0] + 3, W - SHOP[0]]].forEach(function (q) { K.blind(q[0], q[1], H - 36, 62, 'slat', { m: M.wood }); });
      },
      D: function () { panelling(0, L, 96); }
    };
    K.walls(spec, function (k) { piece('wall', 'none'); T[k](); }, { skirt: {}, step: 4 });

    /* ================= floor and furniture ================= */
    K.floor(W, L, 4);
    group('furn');
    island(); tower(); rack();
    var x0 = ISL[0], x1 = ISL[1], z0 = ISL[2], z1 = ISL[3];
    for (var i = 0; i < 5; i++) { var z = z0 + (z1 - z0) * (i + .5) / 5; stoolAt(x0 - 17, z, 1, 0); stoolAt(x1 + 17, z, -1, 0); }
    [x0 + 27, x1 - 27].forEach(function (x) { stoolAt(x, z0 - 17, 0, 1); stoolAt(x, z1 + 17, 0, -1); });
    BOOTHS.forEach(booth);
    TWOS.forEach(function (z) { twoTop(TX, z); });
    stage();
    hostStand();

    /* ================= ceiling ================= */
    piece('ceiling', 'none');
    K.flatCeiling(W, L, H, DOWN, []);
    DOWN.forEach(function (p) { glows.push([p[0], H - .5, p[1], 5, .3, 'ceil']); });
    return { rug: [W / 2, L / 2, W / 2, L / 2], glows: glows, mirror: MIRROR };
  }

  var MX = W - .8;
  var MIRROR = { p: [MX, 74, 245], n: [-1, 0, 0], gap: 6, wall: 'B', pts: [[MX, MIR[2], MIR[0]], [MX, MIR[2], MIR[1]], [MX, MIR[3], MIR[0]], [MX, MIR[3], MIR[1]], [MX, 74, 245]] };
  var spec = {
    id: 'cocktail', name: 'Cocktail bar', WALLS: WALLS, size: [W, L], H: H, Hc: H, make: make, styles: STYLES,
    openings: [
      { wall: 'C', u: [W - SHOP[1], W - DOOR[1]], kind: 'window' }, { wall: 'C', u: [W - DOOR[0], W - SHOP[0]], kind: 'window' },
      { wall: 'C', u: [W - DOOR[1], W - DOOR[0]], kind: 'door' }],
    skirt: {},
    through: ['sheer', 'daylight', 'frost'],
    emit: { daylight: [1.9, 2.0, 2.2] },
    softboxes: [
      [[.34, .35, .38], [SHOP[0], 14, L - 10], [SHOP[1] - SHOP[0], 0, 0], [0, H - 50, 0], [0, 0, -1]],
      [[.07, .07, .072], [30, H - 3, 30], [W - 60, 0, 0], [0, 0, L - 60], [0, -1, 0]]
    ],
    view: {
      exposure: 1.5, balance: [1.0, .98, .955],
      start: { yaw: 214, pitch: 40, mode: 'in' }, eye: 52, centre: [W / 2, 30, L / 2],
      entry: [222, 412], look: [160, 66, 222],
      env: [W / 2, 60, L / 2], rug: [W / 2, L / 2, W / 2, L / 2],
      mirror: MIRROR, pool: 1.3,
      glows: []
    }
  };

  spec.ui = {
    tab: 'Cocktail bar', title: 'Cocktail bar', single: true,
    blurb: 'A 22 by 38 ft cocktail bar, finished as one design: an island bar in black-stained oak and dark green marble with fourteen stools, a back-lit spirit tower in its middle under a canopy of three hundred hanging coupes, four oxblood leather booths with pleated table lamps, high two-tops under a long smoked mirror, and a small stage for one musician.',
    strip: [['seats', 1.2], ['wood', 1], ['stone', .8], ['fittings', .6], ['floor', 1]],
    parts: [
      { id: 'paint', name: 'Walls', note: 'Above the panelling, and the ceiling', opts: [['charcoal', 'Charcoal', '#26221f', { paint: '#26221f' }]] },
      { id: 'wood', name: 'Oak', note: 'Black-stained oak: the panelling, the island, the booths, the rack', opts: [['black', 'Black-stained oak', '#2a201b', { wood: '#2a201b', woodGrain: .5 }]] },
      { id: 'seats', name: 'Leather', note: 'Oxblood: the booths, the stools, the bolster', opts: [['oxblood', 'Oxblood', '#5e1f1f', { sofa: '#5e1f1f', sheen: .25, gloss: .45 }]] },
      { id: 'stone', name: 'Marble', note: 'The bar top and the two-tops', opts: [['green', 'Dark green marble', ['#1e3a32', '#8fa89b'], { stone: '#1e3a32', vein: '#8fa89b' }]] },
      { id: 'fittings', name: 'Brass', note: 'Antique brass: the rails, the rack, the lamps', opts: [['brass', 'Antique brass', '#b08a4a', { metal: [.5, .36, .17], rough: 1.6 }]] },
      { id: 'floor', name: 'Floor', note: 'Dark oak boards', opts: [['oak', 'Dark oak', ['#3a2b22', '#1b1a19'], { floor: '#3a2b22', floorB: '#1b1a19', floorKind: 1 }]] },
      { id: 'light', name: 'Lamp light', note: 'The colour of the lamps', opts: [['warm', 'Warm amber', '#ffb668', { light: 'warm' }]] }
    ],
    looks: [
      { id: 'canopy', name: 'Glass canopy', line: 'An island bar under a canopy of three hundred hanging coupes, a back-lit spirit tower, oxblood booths with pleated lamps and high two-tops under a smoked mirror, in black-stained oak, green marble and antique brass',
        set: { paint: 'charcoal', wood: 'black', seats: 'oxblood', stone: 'green', fittings: 'brass', floor: 'oak', light: 'warm' },
        extra: { trim: '#2a2522', linen: '#e9e0d0', black: '#100e0d', sanitary: '#9a9c9e', accent: '#2f5a3a', rug: '#3a1416', fabric: '#2a2a2a', shade: '#f2d9b0', onyx: '#eaa452', emit: { onyx: [1.5, 1.02, .5] }, mirror: '#968c7e', frost: '#a89f90', art: ['#5e1f1f', '#1e3a32', '#b08a4a'], mix: [1.45, .55], night: { day: .03, lamps: 4, exposure: 1.5 }, exposure: 1 } }
    ]
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = spec;
  else { host.Rooms = host.Rooms || {}; host.Rooms.cocktail = spec; }
})(this);
