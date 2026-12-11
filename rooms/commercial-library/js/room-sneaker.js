/* The sneaker store (18 ft by 34 ft, 12 ft to an exposed soffit): one finished design, "Scaffold rig".
   The shopfront and its door on the south wall. On the west wall a wall of 48 lit ivory lacquer boxes, one shoe in
   each; on the east wall one rig of brushed bronze tube and clamps carrying hanging rails and oak shelves; a
   leather try-on bench island with low foot mirrors in the middle; a fluted stone cash desk by the door; at the back a
   stock cage of black mesh with a ladder rack of shoe boxes behind it, beside the stock door. Dark terrazzo
   underfoot. The light: slim bare battens on chains under the dark soffit, a spiral duct, two alabaster drums on
   bronze low over the try-on bench; at night the cubby wall is the light.
   Every piece here is this room's own: built in this file, not in the kit.
   After any change here run:  node tools/bake.js sneaker 600 rig
   World: x west to east, z from the back wall (0) to the shopfront (L). */
(function (host) {
  'use strict';
  var PI = Math.PI;
  var W = 216, L = 408, H = 144;
  var STYLES = ['rig'];
  var WALLS = {
    A: { len: W, o: [0, 0, 0], U: [1, 0, 0], N: [0, 0, 1] },          // the back: the stock cage and the stock door
    B: { len: L, o: [W, 0, 0], U: [0, 0, 1], N: [-1, 0, 0] },         // the scaffold rig (u = z)
    C: { len: W, o: [W, 0, L], U: [-1, 0, 0], N: [0, 0, -1] },        // the shopfront (u = W - x)
    D: { len: L, o: [0, 0, L], U: [0, 0, -1], N: [1, 0, 0] }          // the cubby wall (u = L - z)
  };
  var CUB = { z0: 64, n: 12, p: 22, y0: 24, rows: 4, ph: 19, d: 15 };   // the cubbies: first z, columns, pitch; first shelf, rows, row pitch; depth
  var RIG = { x: [W - 34, W - 8], z: [56, 128, 200, 272, 344], y: [7, 46, 98, 124], top: 130 };   // the scaffold: its two rows, uprights, ledgers
  var ISL = [84, 112, 160, 256];                                       // the try-on island: x0, x1, z0, z1
  var DESK = [124, 166, 300, 324];                                     // the cash desk
  var CAGE = { x: [0, 136], z: 32 }, SDOOR = [156, 192];                // the stock cage; the stock door on wall A
  var SHOP = [12, 204], DOOR = [96, 140];                              // the shopfront and its door (wall C u)
  var BATT = { x: [46, 104, 150], z: [72, 150, 228, 306] };            // the battens

  function make(K, style) {
    var M = K.M, box = K.box, rbox = K.rbox, tube = K.tube, lathe = K.lathe, plane = K.plane, piece = K.piece, group = K.group, inGroup = K.inGroup, lerp = K.lerp;
    var glows = [];
    var glow = function (x, y, z, r, k, tag) { glows.push([x, y, z, r, k, tag || null]); };
    var at = function (o, fn, flip) { K.nest(K.frameOf(o, flip ? [-1, 0, 0] : [1, 0, 0], [0, 1, 0], flip ? [0, 0, -1] : [0, 0, 1]), fn); };
    var UPPERS = [M.linen, M.black, M.sofa, M.fabric, M.feature, M.pot, M.ceramic, M.accent];

    /* ================= this room's own pieces ================= */
    /* a sneaker (own frame: centred, sole on y = 0, toe towards +z); high: a high top; m, m2: the upper and its panel */
    function sneaker(m, m2, high, solM) {
      var k = 1.25, rbox = function (a, b, c, d, e, f, r, mm, st) { K.rbox(a * k, b * k, c * k, d * k, e * k, f * k, r * k, mm, st); };   // drawn a quarter larger than life, to read in its box
      rbox(-2.1, 0, -6.2, 2.1, 1.05, 6.5, .3, M.c4, 99);                                      // a long pale sole, a clean flat line
      rbox(-1.95, 1.05, -5.9, 1.95, high ? 5.8 : 3.9, 1, .9, m, 99);
      K.rbox(-1.9 * k, 1.05 * k, .4 * k, 1.9 * k, 3 * k, 6.1 * k, .8 * k, m, 99, function (p) {         // the toe, long and low, easing down to the front
        var t = Math.max(0, Math.min(1, (p[2] / k - .4) / 5.7)); return [p[0], 1.05 * k + (p[1] - 1.05 * k) * (1 - .3 * t * t), p[2]];
      });
      rbox(-2, 1.9, -3.4, 2, 3.1, 1.8, .45, m2, 99);                                         // a plain side panel, two-tone
      rbox(-1.35, high ? 5.6 : 3.7, -4.6, 1.35, high ? 5.95 : 4.05, -1, .4, M.black, 99);         // the collar
      rbox(-1.5, 2.6, .6, 1.5, 3.4, 3.2, .35, m === M.linen ? M.fabric : M.linen, 99);           // the laces
    }
    /* the cubby wall: birch ply boxes on a plinth, a black back, a light strip in every box, one shoe in each */
    function cubbies() {
      piece('cubby-wall');
      var z0 = CUB.z0, z1 = z0 + CUB.n * CUB.p, d = CUB.d, yt = CUB.y0 + CUB.rows * CUB.ph, i, r;
      box(0, 0, z0 - 1, d + .5, CUB.y0 - .5, z1 + 1, M.c3, 99);                                 // the plinth
      box(0, yt + .5, z0 - 1, d + .5, yt + 6, z1 + 1, M.c3, 99);                                // the head
      plane([.6, CUB.y0, z1], [0, 0, z0 - z1], [0, yt - CUB.y0, 0], M.c3, 4);                   // the back: ivory lacquer, like the boxes
      for (i = 0; i <= CUB.n; i++) box(.6, CUB.y0 - .5, z0 + i * CUB.p - .4, d, yt + .5, z0 + i * CUB.p + .4, M.c3, 99);
      for (r = 0; r <= CUB.rows; r++) box(.6, CUB.y0 + r * CUB.ph - .5, z0 - .4, d, CUB.y0 + r * CUB.ph + .5, z1 + .4, M.c3, 99);
      piece('cubby-lights', 'none');
      for (i = 0; i < CUB.n; i++) for (r = 0; r < CUB.rows; r++) plane([d - 2.2, CUB.y0 + (r + 1) * CUB.ph - .55, z0 + i * CUB.p + 1.2], [-1.4, 0, 0], [0, 0, CUB.p - 2.4], M.led, 99);
      for (i = 0; i < CUB.n; i += 2) glow(d + 6, CUB.y0 + CUB.rows * CUB.ph / 2, z0 + (i + 1) * CUB.p, 40, .05, 'cubby');
      piece('shoes', 'none');
      K.reseed(23);
      for (i = 0; i < CUB.n; i++) for (r = 0; r < CUB.rows; r++) (function (i, r) {
        var m = UPPERS[Math.floor(K.rnd() * UPPERS.length)], m2 = UPPERS[Math.floor(K.rnd() * UPPERS.length)];
        if (m2 === m) m2 = m === M.linen ? M.black : M.linen;
        var high = K.rnd() < .3, flip = (i + r) % 2 === 1;
        at([d / 2 + .6, CUB.y0 + r * CUB.ph + .55, z0 + (i + .5) * CUB.p], function () { sneaker(m, m2, high); K.rnd(); }, flip);
      })(i, r);
    }
    /* one length of scaffold tube between two points */
    function tubeAB(a, b, m) { tube(function (s) { return [lerp(a[0], b[0], s), lerp(a[1], b[1], s), lerp(a[2], b[2], s)]; }, .95, Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 48)), 10, m || M.brushed); }
    function clamp(x, y, z) { rbox(x - 1.6, y - 1.6, z - 1.6, x + 1.6, y + 1.6, z + 1.6, .5, M.brushed, 99); }
    /* the scaffold rig: two rows of uprights, ledgers along, transoms across, braces, base plates and clamps,
       with hanging rails in the middle bays and ply shelves in the end bays */
    function rig() {
      piece('scaffold-rig');
      var X = RIG.x, Z = RIG.z, Y = RIG.y;
      X.forEach(function (x) {
        Z.forEach(function (z) { tubeAB([x, 0, z], [x, RIG.top, z]); box(x - 3, 0, z - 3, x + 3, .5, z + 3, M.metal, 99); });
        Y.forEach(function (y) { tubeAB([x, y, Z[0] - 4], [x, y, Z[Z.length - 1] + 4]); Z.forEach(function (z) { clamp(x, y, z); }); });
      });
      Z.forEach(function (z) { [Y[0], Y[1], Y[2], Y[3]].forEach(function (y) { tubeAB([X[0] - 4, y + 2.1, z], [X[1] + 4, y + 2.1, z]); }); });
      tubeAB([X[0], Y[0], Z[0]], [X[0], Y[2], Z[1]]); tubeAB([X[0], Y[0], Z[4]], [X[0], Y[2], Z[3]]);      // braces in the end bays
      clamp(X[0], Y[0] + 3, Z[0] + 3); clamp(X[0], Y[2] - 3, Z[1] - 3); clamp(X[0], Y[0] + 3, Z[4] - 3); clamp(X[0], Y[2] - 3, Z[3] + 3);
      piece('rig-shelves', 'none');
      [[Z[0], Z[1]], [Z[3], Z[4]]].forEach(function (b) {                                              // ply shelves on the transoms
        [Y[1] + 3.1, Y[2] + 3.1].forEach(function (y) { box(X[0] - 3, y, b[0] + 3, X[1] + 3, y + .75, b[1] - 3, M.wood, 99); });
      });
      piece('rails', 'none');
      [[Z[1], Z[2]], [Z[2], Z[3]]].forEach(function (b, k) {                                           // hanging rails, garments on hangers
        var xr = (X[0] + X[1]) / 2, yr = Y[2] - 6;
        tubeAB([xr, yr, b[0] + 2], [xr, yr, b[1] - 2], M.metal);
        [b[0] + 2, b[1] - 2].forEach(function (z) { tubeAB([xr, yr, z], [xr, Y[2] + 2.1, z], M.metal); });
        K.reseed(60 + k * 7);
        for (var z = b[0] + 9; z < b[1] - 7; z += 4.2 + K.rnd() * 1.6) {
          var m = [M.black, M.fabric, M.linen, M.feature, M.sofa, M.black, M.fabric][Math.floor(K.rnd() * 7)], len = k ? 30 + K.rnd() * 6 : 24 + K.rnd() * 4;
          tube(function (s) { var a = PI * s; return [xr + 7.5 * Math.cos(a), yr - 3.4 - 2.6 * Math.sin(a), z]; }, .14, 8, 3, M.metal);   // the hanger
          K.rodY(xr, z, yr - 3.4, yr + 1, .12, M.metal, 3);
          rbox(xr - 9, yr - 4 - len, z - .7, xr + 9, yr - 3.2, z + .7, .5, m, 99);
          rbox(xr - 12, yr - 12.5, z - .6, xr + 12, yr - 4.2, z + .6, .5, m, 99);                      // the sleeves' shoulders
        }
      });
      piece('rig-things', 'none');
      K.reseed(77);
      [[Z[0], Z[1]], [Z[3], Z[4]]].forEach(function (b) {
        [Y[1] + 3.85, Y[2] + 3.85].forEach(function (y, q) {
          for (var z = b[0] + 10; z < b[1] - 8; z += 13) (function (z) {
            if (q === 1 && K.rnd() < .4) { rbox(X[0] + 4, y, z - 6, X[0] + 13, y + 5.2, z + 6, .25, K.rnd() < .5 ? M.pot : M.black, 99); return; }   // a shoe box
            var m = UPPERS[Math.floor(K.rnd() * UPPERS.length)];
            at([X[0] + 6, y, z], function () { sneaker(m, m === M.linen ? M.black : M.linen, K.rnd() < .3); }, K.rnd() < .5);
          })(z);
        });
      });
    }
    /* the try-on island: a birch ply bench with a grey rubber pad, a low foot mirror at each end */
    function island() {
      piece('try-on-bench');
      var x0 = ISL[0], x1 = ISL[1], z0 = ISL[2], z1 = ISL[3];
      box(x0 + 1, 0, z0 + 1, x1 - 1, 15.5, z1 - 1, M.wood, 99);
      [[x0, z0, x1, z0 + 1.2], [x0, z1 - 1.2, x1, z1], [x0, z0, x0 + 1.2, z1], [x1 - 1.2, z0, x1, z1]].forEach(function (q) { box(q[0], 0, q[1], q[2], 15.5, q[3], M.wood, 99); });
      box(x0 + 2, 0, z0 + 2, x1 - 2, 2.5, z1 - 2, M.black, 99);
      rbox(x0 - .5, 15.5, z0 - .5, x1 + .5, 18.6, z1 + .5, 1, M.c2, 99);                                // the leather pad
      piece('foot-mirror', 'none');
      [[z0 - 14, 1], [z1 + 14, -1]].forEach(function (q) {
        var zm = q[0], s = q[1], xm = (x0 + x1) / 2;
        box(xm - 10, 0, zm - 2.5, xm + 10, 1.2, zm + 2.5, M.wood, 99);
        K.nest(K.frameOf([xm, 1.2, zm], [1, 0, 0], [0, Math.cos(.32), -s * Math.sin(.32)], [0, s * Math.sin(.32), s * Math.cos(.32)]), function () {
          box(-9, 0, -1.1, 9, 19, -.2, M.wood, 99); plane([-8.2, .8, .05], [16.4, 0, 0], [0, 17.4, 0], M.metal, 99);
        });
      });
      piece('bench-things', 'none');
      rbox(x0 + 6, 18.6, z0 + 20, x0 + 20, 23.2, z0 + 29, .25, M.pot, 99); rbox(x0 + 6.4, 23.8, z0 + 19.6, x0 + 20.4, 25, z0 + 29.4, .25, M.pot, 99);   // a shoe box and its lid
      at([x0 + 13, 18.6, z1 - 22], function () { sneaker(M.linen, M.feature, true); });
      K.disc(x0 + 13, z1 - 36, 18.6, 2.6, 4, M.linen, 12);                                       // a horn of tissue paper, rolled
    }
    /* the cash desk: birch ply on four castors, a tablet till, paper bags */
    function desk() {
      piece('cash-desk');
      var x0 = DESK[0], x1 = DESK[1], z0 = DESK[2], z1 = DESK[3], h = 38;
      box(x0 + .8, 0, z0 + .8, x1 - .8, h - 1.4, z1 - .8, M.stone, 99);
      for (var x = x0 + 1.6; x < x1 - 1; x += 2.6) K.rodY(x, z1 - .9, 0, h - 1.4, 1.2, M.stone, 10);          // the flutes, on the front
      for (var z = z0 + 1.6; z < z1 - 1; z += 2.6) { K.rodY(x0 + .9, z, 0, h - 1.4, 1.2, M.stone, 10); K.rodY(x1 - .9, z, 0, h - 1.4, 1.2, M.stone, 10); }
      rbox(x0 - 1, h - 1.4, z0 - 1, x1 + 1, h, z1 + 1, .3, M.stone, 99);
      piece('desk-things', 'none');
      rbox(x0 + 16, h, z0 + 4, x0 + 26, h + 1, z0 + 12, .3, M.black, 99);
      K.nest(K.frameOf([x0 + 21, h + 1, z0 + 9], [1, 0, 0], [0, Math.cos(.5), Math.sin(.5)], [0, -Math.sin(.5), Math.cos(.5)]), function () { rbox(-4.6, 0, -.35, 4.6, 6.8, .35, .3, M.black, 99); plane([4.1, .4, .37], [-8.2, 0, 0], [0, 6, 0], M.screen, 99); });
      [[x1 - 12, z0 + 5, M.linen], [x1 - 6, z0 + 8, M.pot]].forEach(function (b) { rbox(b[0] - 4, h, b[1] - 2.5, b[0] + 4, h + 11, b[1] + 2.5, .2, b[2], 99); tube(function (s) { var a = PI * s; return [b[0] - 2.4 * Math.cos(a), h + 11 + 2.2 * Math.sin(a), b[1]]; }, .18, 8, 3, M.black); });
    }
    /* the stock cage: black mesh on a frame with a gate, a ladder rack of shoe boxes behind it */
    function cage() {
      piece('stock-cage');
      var x0 = CAGE.x[0] + 2, x1 = CAGE.x[1], z = CAGE.z, top = 112, x, y;
      [x0, x1].forEach(function (xx) { box(xx - 1, 0, z - 1, xx + 1, top, z + 1, M.black, 99); });
      box(x0, top - 1, z - 1, x1, top + 1, z + 1, M.black, 99); box(x0, 0, z - 1, x1, 2, z + 1, M.black, 99);
      box(x1 - 1, 0, 0, x1 + 1, top, z, M.black, 99);
      for (x = x0 + 3; x < x1 - 1; x += 3) K.rodY(x, z, 2, top - 1, .1, M.black, 3);
      for (y = 5; y < top - 1; y += 3) K.rodX(x0, x1, y, z, .1, M.black, 3);
      for (y = 5; y < top - 1; y += 6) K.rodZ(x1, y, 0, z, .1, M.black, 3);
      piece('ladder-rack', 'none');
      var LV = [4, 26, 48, 70, 92];
      [8, 64, 120].forEach(function (lx) {
        [3, 24].forEach(function (lz) { box(lx - .7, 0, lz - .7, lx + .7, 104, lz + .7, M.metal, 99); });
        LV.forEach(function (y) { box(lx - .5, y - .5, 3, lx + .5, y + .5, 24, M.metal, 99); });
      });
      K.reseed(5);
      [[10, 62], [66, 118]].forEach(function (b) {
        LV.forEach(function (y) {
          box(b[0] - 2, y + .5, 2, b[1] + 2, y + 1.1, 25, M.wood, 99);
          for (var bx = b[0]; bx < b[1] - 12; bx += 13.4) {
            var n = 1 + Math.floor(K.rnd() * 3);
            for (var k = 0; k < n; k++) { var q = K.rnd(); rbox(bx, y + 1.1 + k * 5.2, 5 + K.rnd(), bx + 13, y + 6.2 + k * 5.2, 13.5 + K.rnd(), .2, q < .45 ? M.pot : q < .75 ? M.black : q < .9 ? M.linen : M.accent, 99); }
          }
        });
      });
    }
    /* a bare batten on two chains: a steel body and a diffuser underneath */
    function batten(x, z) {
      var y = H - 26;
      [-18, 18].forEach(function (dz) { K.rodY(x, z + dz, y + 2, H, .2, M.metal, 3); });
      rbox(x - .9, y, z - 24, x + .9, y + 1.6, z + 24, .3, M.trim, 99);
      plane([x - .6, y - .05, z - 23.4], [1.2, 0, 0], [0, 0, 46.8], M.cove, 99);
      glow(x, y - 4, z, 26, .08);
    }

    /* ---------------- walls ---------------- */
    K.walls(spec, function (k) {
      piece('wall', 'none');
      if (k === 'A') {
        rbox(SDOOR[0] - 1.2, 0, 0, SDOOR[1] + 1.2, 85.2, .6, .2, M.trim, 99);
        rbox(SDOOR[0], 0, .6, SDOOR[1], 84, 2, .15, M.c1, 99);                                        // the flat bronze leaf
        K.rodY(SDOOR[1] - 5, 3.6, 30, 54, .45, M.brushed, 10); [32, 52].forEach(function (y) { tube(function (s) { return [SDOOR[1] - 5, y, 2 + 1.6 * s]; }, .3, 1, 6, M.brushed); });
      }
      if (k === 'C') K.shopfront(SHOP[0], SHOP[1], H - 30, { door: DOOR, transom: 90, m: M.trim, riser: 10, riserM: M.trim, pane: 44 });
    }, { skirt: { A: [[CAGE.x[1] + 2, SDOOR[0] - 4], [SDOOR[1] + 4, W]], B: [], C: [], D: [[4, L - CUB.z0 - CUB.n * CUB.p - 2], [L - CUB.z0 + 2, L - CAGE.z - 2]] }, cornice: false, step: 4 });

    /* ---------------- floor and the room ---------------- */
    K.floor(W, L, 4);
    group('furn');
    cubbies();
    rig();
    island();
    desk();
    cage();
    piece('plant', 'round'); K.bush(186, 384, 0, 8, 16, 50, 14, 81, M.black);

    /* ---------------- the exposed soffit ---------------- */
    group('ceil'); piece('soffit', 'none');
    plane([0, H, 0], [W, 0, 0], [0, 0, L], M.trim, 6);
    group('furn'); piece('services', 'none');
    tube(function (s) { return [70, H - 13, lerp(-2, L + 2, s)]; }, 8, 20, 18, M.trim);                // a spiral duct
    for (var dz = 20; dz < L; dz += 8) tube(function (s) { var a = 2 * PI * s; return [70 + 8.1 * Math.cos(a), H - 13 + 8.1 * Math.sin(a), dz]; }, .22, 16, 3, M.trim);
    tube(function (s) { return [W - 20, H - 6, lerp(0, L, s)]; }, 1.1, 12, 6, M.black);                // a conduit
    piece('light', 'none');
    /* two alabaster drums on bronze over the try-on bench, light at people height */
    [ISL[2] + 28, ISL[3] - 28].forEach(function (z) {
      var x = (ISL[0] + ISL[1]) / 2, y = 62;
      K.disc(x, z, H - .6, 2.6, .6, M.brushed, 16); K.rodY(x, z, y + 16, H - .6, .15, M.black, 4);
      K.lathe(x, z, [[0, y + 16], [6.6, y + 16], [6.6, y + 14.8], [0, y + 14.8]], 40, M.brushed, { step: 99 });
      K.lathe(x, z, [[6.3, y + 14.8], [6.3, y], [6, y], [6, y + 14.8]], 40, M.shade, { step: 99 });
      K.lathe(x, z, [[6.6, y + .9], [6.6, y - .3], [5.7, y - .3], [5.7, y + .9]], 40, M.brushed, { step: 99 });
      glow(x, y - 6, z, 30, .14);
    });
    BATT.x.forEach(function (x) { BATT.z.forEach(function (z) { batten(x, z); }); });
    return { rug: [W / 2, L / 2, W / 2, L / 2], glows: glows };
  }

  var DOORX = W - (DOOR[0] + DOOR[1]) / 2;
  var spec = {
    id: 'sneaker', name: 'Sneaker store', WALLS: WALLS, size: [W, L], H: H, Hc: H, make: make, styles: STYLES,
    openings: [{ wall: 'C', u: [SHOP[0], DOOR[0]], kind: 'window' }, { wall: 'C', u: [DOOR[1], SHOP[1]], kind: 'window' }, { wall: 'C', u: DOOR, kind: 'door' }, { wall: 'A', u: SDOOR, kind: 'door' }],
    skirt: {},
    through: ['sheer', 'daylight', 'frost'],
    emit: { daylight: [2.1, 2.2, 2.4], led: [30, 30, 29], cove: [3.2, 3.2, 3.1], shade: [3.2, 2.7, 2 ] },   // the cubby strips are the strong light; the battens gentle
    softboxes: [
      [[.36, .37, .4], [W - SHOP[1], 12, L - 6], [SHOP[1] - SHOP[0], 0, 0], [0, H - 46, 0], [0, 0, -1]],
      [[.14, .14, .15], [30, H - 3, 30], [W - 60, 0, 0], [0, 0, L - 60], [0, -1, 0]]
    ],
    view: {
      exposure: 1.35, balance: [.98, .99, 1.02],
      start: { yaw: -32, pitch: 40, mode: 'in' }, eye: 52, centre: [W / 2, 30, L / 2],
      entry: [DOORX + 10, L - 50], look: [10, 58, 196],
      env: [W / 2, 60, L / 2], rug: [W / 2, L / 2, W / 2, L / 2],
      glows: []
    }
  };

  /* the page's controls (js/configurator.js). One design: `single` hides the theme and part-by-part lists */
  spec.ui = {
    tab: 'Sneaker store', title: 'Sneaker store', single: true,
    blurb: 'An 18 by 34 ft sneaker store finished as one design: a wall of 48 lit ivory lacquer boxes with one shoe in each, a rig of brushed bronze tube carrying rails and shelves, a leather try-on bench with foot mirrors, a fluted stone cash desk and a stock cage at the back, on dark terrazzo under a dark ceiling with slim lines of light and two alabaster drums over the bench.',
    strip: [['accent', 1.2], ['wood', 1], ['floor', 1.2], ['paint', .8]],
    parts: [
      { id: 'paint', name: 'Walls', note: 'Dark warm plaster', opts: [['greige', 'Dark warm plaster', '#3e3833', { paint: '#3e3833' }]] },
      { id: 'floor', name: 'Floor', note: 'Dark terrazzo', opts: [['plaster', 'Dark terrazzo', ['#36312d', '#4a433d'], { floor: '#36312d', floorB: '#4a433d', floorKind: 4 }]] },
      { id: 'accent', name: 'Rig', note: 'Brushed bronze tube and clamps', opts: [['bronze', 'Brushed bronze', '#8a6a48', { brushed: '#8a6a48' }]] },
      { id: 'wood', name: 'Timber', note: 'Smoked oak: the rig shelves, the bench, the stock rack', opts: [['oak', 'Smoked oak', '#5a4636', { wood: '#5a4636', woodGrain: .7 }]] },
      { id: 'seats', name: 'Red', note: 'A colour among the shoes and the clothes', opts: [['red', 'Oxblood', '#6e2622', { sofa: '#6e2622', sheen: .3, gloss: .25 }]] },
      { id: 'fittings', name: 'Steel', note: 'Clamps, rails, the duct, the foot mirrors', opts: [['galv', 'Galvanised', '#b9bcbf', { metal: [.56, .58, .6], rough: 1.1 }]] },
      { id: 'light', name: 'Light', note: 'Cool white', opts: [['cool', 'Cool white', '#f4f8ff', { light: 'sun' }]] }
    ],
    looks: [
      { id: 'rig', name: 'Scaffold rig', line: 'A wall of 48 lit ivory lacquer boxes with one shoe in each, a rig of brushed bronze tube, a fluted stone cash desk, a leather try-on bench, dark terrazzo underfoot, slim lines of light on a dark ceiling',
        set: { paint: 'greige', floor: 'plaster', accent: 'bronze', wood: 'oak', seats: 'red', fittings: 'galv', light: 'cool' },
        extra: { trim: '#24211f', linen: '#f1ede6', fabric: '#8a8580', feature: '#2f4a3c', pot: '#a77b52', ceramic: '#2c3a5c', accent: '#c9b28a', cane: '#cbb68c', tile: '#3a3b3e', emit: { shade: [3.2, 2.7, 2] }, c1: '#4e3c2b', c2: '#5e3520', c3: '#ece6da', c4: '#f3efe7', brushed: '#8a6a48', stone: '#d8d0c3', vein: '#b8ad9c', mix: [1.25, .7], night: { day: .015, lamps: 3.4, exposure: 1.2 }, exposure: 1 } }
    ]
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = spec;
  else { host.Rooms = host.Rooms || {}; host.Rooms.sneaker = spec; }
})(this);
