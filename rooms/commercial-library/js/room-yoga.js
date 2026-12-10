/* The yoga studio (24 ft by 40 ft, 12 ft ceiling, twenty mats): one finished design, "Sun disc".
   The practice hall (24 by 28 ft) at the north end faces a curved wall of lime plaster with one 8 ft disc of light
   set into it, white by day and amber at night, a line of floor candles and river stones at its foot and a brass
   singing bowl on a low stand before it; twenty mats in two arcs face the disc; open ash cubbies of bolsters,
   blocks and blankets on the east wall; high slot windows in both long walls, no view. Through an opening in the
   plaster wall to the south: the shoes-off entry with a bench over shoe cubbies, a tea counter with a water urn and
   cups on the west wall, and two changing rooms behind cotton curtains on the east side.
   Every piece here is this room's own: built in this file, not in the kit.
   After any change here run:  node tools/bake.js yoga 600 disc
   World: x west to east, z from the north wall (0) to the entry wall (L). */
(function (host) {
  'use strict';
  var PI = Math.PI;
  var W = 288, L = 480, H = 144;
  var STYLES = ['disc'];
  var WALLS = {
    A: { len: W, o: [0, 0, 0], U: [1, 0, 0], N: [0, 0, 1] },          // behind the curved wall
    B: { len: L, o: [W, 0, 0], U: [0, 0, 1], N: [-1, 0, 0] },         // the props wall and the changing rooms (u = z)
    C: { len: W, o: [W, 0, L], U: [-1, 0, 0], N: [0, 0, -1] },        // the entry door (u = W - x)
    D: { len: L, o: [0, 0, L], U: [0, 0, -1], N: [1, 0, 0] }          // the tea counter (u = L - z)
  };
  var HALL = 336, PT = 4, GATE = [112, 176], GATEH = 100;             // the plaster wall between the hall and the entry, its opening
  var RC = 360, XC = W / 2;                                            // the curved wall: an arc of radius RC touching the north wall at x = XC
  var zc = function (x) { var d = x - XC; return RC - Math.sqrt(RC * RC - d * d); };
  var DISC = { y: 70, r: 48 };                                         // the sun disc: its centre height, its radius
  var ARC = [XC, -40], ROWS = [[170, 10, 30], [262, 10, 28]];          // the mats: the arcs' centre; each row's radius, count, spacing
  var SLOT = { y: [108, 128], B: [[44, 150], [186, 292]], D: [[188, 294], [330, 436]] };   // the high slot windows (wall u)
  var PROPS = [232, 328];                                              // the open cubbies on the east wall, by z
  var DOOR = [132, 168];                                               // the entry door on wall C (u)
  var CHG = { x: 188, z: [352, 418, 480], open: [[366, 406], [430, 470]] };   // the changing rooms: their front wall, the walls between, the curtained openings
  var TEA = [372, 452], BENCH = [16, 104];
  var EWIN = [200, 262], EWY = [32, 96];                               // the window beside the entry door (wall C u)
  var DOWN = [[60, 448], [144, 446], [96, 384], [240, 385], [240, 449]];

  function make(K, style) {
    var M = K.M, box = K.box, rbox = K.rbox, tube = K.tube, lathe = K.lathe, plane = K.plane, piece = K.piece, group = K.group, put = K.put, inGroup = K.inGroup, lerp = K.lerp;
    var glows = [];
    var glow = function (x, y, z, r, k, tag) { glows.push([x, y, z, r, k, tag || null]); };
    var range = K.range;
    /* the normal of the curved wall at x, facing the room */
    var cn = function (x) { var d = x - XC, k = d / Math.sqrt(RC * RC - d * d), l = Math.hypot(k, 1); return [-k / l, 0, 1 / l]; };

    /* ================= this room's own pieces ================= */
    /* the curved wall: lime plaster, from the floor to the ceiling, across the hall */
    function curvedWall() {
      /* hand-run lime plaster in vertical reeds, 3 in apart, following the curve */
      var P = 3, A = .55, reed = function (x) { var f = ((x % P) + P) % P / P * 2 - 1; return A * Math.sqrt(Math.max(0, 1 - f * f)); };
      var slope = function (x) { var f = ((x % P) + P) % P / P * 2 - 1; return -A * f / Math.sqrt(Math.max(.04, 1 - f * f)) * 2 / P; };
      K.surf(range(Math.round(W / P) * 8), range(12), function (s, t) { var x = lerp(0, W, s), c = cn(x), d = reed(x); return [x + c[0] * d, t * H, zc(x) + c[2] * d]; }, M.paint,
        { n: function (s) { var x = lerp(0, W, s), c = cn(x), g = slope(x); return [c[0] - g * c[2], 0, c[2] + g * c[0]]; } });
      K.surf(range(72), [0, 1], function (s, t) { var x = lerp(0, W, s); return [x, t * 4.2, zc(x) + .9]; }, M.trim, { n: function (s) { return cn(lerp(0, W, s)); } });   // a plaster plinth along its foot
      K.surf(range(72), [0, 1], function (s, t) { var x = lerp(0, W, s); return [x, 4.2, zc(x) + .9 * t]; }, M.trim, { n: function () { return [0, 1, 0]; } });
    }
    /* a plaster cove where the curved wall meets the ceiling */
    function curvedCove() {
      var r = 9;
      K.surf(range(96), range(6), function (s, t) { var x = lerp(0, W, s), a = t * PI / 2, c = cn(x), o = r - r * Math.cos(a); return [x + c[0] * o, H - r + r * Math.sin(a), zc(x) + c[2] * o]; }, M.paint,
        { n: function (s, t) { var c = cn(lerp(0, W, s)), a = t * PI / 2; return [c[0] * Math.cos(a), -Math.sin(a), c[2] * Math.cos(a)]; } });
    }
    /* full-height linen at the slot windows (wall axes): a slim rod, a stacked panel at each end */
    function linens(list) {
      piece('curtains', 'none');
      list.forEach(function (q, i) {
        K.rodX(q[0] - 2, q[1] + 2, H - 5, 6.5, .45, M.brushed, 8);
        (q[2] || [[q[0] - 14, q[0] + 2], [q[1] - 2, q[1] + 14]]).forEach(function (p, j) { K.drape(p[0], p[1], 1, H - 6, 1.6, i * 1.3 + j * 2.1, 6.5, M.drape); });
      });
    }
    /* the sun disc: an 8 ft disc of light following the wall's curve, in a thin plaster lip */
    function sunDisc() {
      var at = function (r, a, d) { var x = XC + r * Math.cos(a); return [x, DISC.y + r * Math.sin(a), zc(x) + d]; };
      K.surf(range(48), range(8), function (s, t) { return at(DISC.r * t, 2 * PI * s, .7); }, M.led, { n: function (s, t) { return cn(XC + DISC.r * t * Math.cos(2 * PI * s)); } });
      K.surf(range(64), [0, 1], function (s, t) { return at(lerp(DISC.r, DISC.r + 2.6, t), 2 * PI * s, lerp(1.5, .1, t)); }, M.brushed, { n: function (s) { var c = cn(XC + DISC.r * Math.cos(2 * PI * s)); return [c[0] + .3 * Math.cos(2 * PI * s), .3 * Math.sin(2 * PI * s), c[2]]; } });
      K.surf(range(64), [0, 1], function (s, t) { return at(DISC.r, 2 * PI * s, lerp(.7, 1.5, t)); }, M.brushed, { n: function (s) { return [-Math.cos(2 * PI * s), -Math.sin(2 * PI * s), 0]; } });
      glow(XC, DISC.y, zc(XC) + 30, 110, .18, 'disc');
    }
    /* a line of floor candles in an arc at the foot of the wall, river stones between */
    function candles() {
      K.reseed(41);
      for (var x = 38; x <= W - 38; x += 17) {
        var z = zc(x) + 10 + K.rnd() * 3, h = 3.5 + K.rnd() * 8, r = 1.2 + K.rnd() * .9;
        piece('candle', 'none');
        lathe(x, z, [[0, 0], [r, 0], [r, h], [r * .88, h + .25], [0, h + .25]], 12, M.linen, { step: 99 });
        lathe(x, z, [[0, h + .2], [r * .8, h + .2], [r * .8, h + .3], [0, h + .3]], 12, M.bulb, { step: 99 });    // the wax pool, faintly lit
        K.rodY(x, z, h + .25, h + 1.1, .07, M.black, 3);                                                         // the wick, unlit
        glow(x, h + 3, z, 9, .05, 'candle');
        var sx = x + 8.5, sz = zc(sx) + 9 + K.rnd() * 5;
        K.orb(sx, .9, sz, 1.6 + K.rnd(), M.stone, 10, .5); K.orb(sx + 2.6, .7, sz + 1.6, 1.1 + K.rnd() * .6, M.stone, 10, .5);
      }
    }
    /* the singing bowl: brass, on a ring cushion, on a low round ash stand */
    function bowl(x, z) {
      piece('bowl-stand', 'round');
      [0, 1, 2].forEach(function (i) { var a = PI / 2 + i * 2 * PI / 3; K.rodY(x + 6.5 * Math.cos(a), z + 6.5 * Math.sin(a), 0, 5, .55, M.brushed, 8); });
      K.disc(x, z, 5, 9, 1.4, M.brushed, 32);
      lathe(x, z, [[0, 6.4], [3.4, 6.4], [4.9, 7.2], [5.2, 8], [4.6, 8.7], [2.8, 8.7], [0, 8.2]], 20, M.sofa, { step: 99 });
      lathe(x, z, [[0, 8.1], [3.2, 8.1], [5, 9.2], [5.7, 11.2], [5.35, 11.2], [4.8, 9.6], [3.1, 8.7], [0, 8.7]], 28, M.metal, { step: 99 });
      K.rodX(x - 2, x + 7, 6.9, z + 7.2, .4, M.wood, 6);                                                       // the striker
    }
    /* one mat (own frame: centred, its head towards +z), with what lies on it */
    function mat(k, m) {
      rbox(-12, 0, -34, 12, .25, 34, .12, m, 99);
      if (k % 2 === 0) { rbox(-8, .25, 22, -1.2, 4.25, 28, .5, M.joinery, 99); rbox(1.2, .25, 22, 8, 4.25, 28, .5, M.joinery, 99); }
      if (k % 3 === 1) rbox(-9, .25, -32, 9, 3.4, -21, .9, M.linen, 99);                                      // a folded blanket at the foot
      if (k % 4 === 3) rbox(-10, .25, -16, 10, 7, -9, 3.2, M.c3, 99);                                      // a bolster
    }
    function mats() {
      var n = 0;
      ROWS.forEach(function (row) {
        var R = row[0], c = row[1], da = row[2] / R;
        for (var i = 0; i < c; i++) {
          var a = (i - (c - 1) / 2) * da, x = ARC[0] + R * Math.sin(a), z = ARC[1] + R * Math.cos(a);
          piece('mat', 'none');
          put(x, z, -Math.sin(a), -Math.cos(a), (function (k) { return function () { mat(k, k % 2 ? M.fabric : M.accent); }; })(n++));
        }
      });
    }
    /* open ash cubbies on the east wall: bolsters below, blocks in the middle, rolled blankets on top */
    function props() {
      piece('props-cubbies');
      var x0 = W - 17, x1 = W - .5, ys = [0, 21, 42, 63], z;
      for (z = PROPS[0]; z <= PROPS[1]; z += 24) box(x0, 0, z - .5, x1, 64.2, z + .5, M.wood, 99);
      ys.forEach(function (y) { box(x0, y, PROPS[0], x1, y + 1.2, PROPS[1], M.wood, 99); });
      box(x1 - .4, 0, PROPS[0], x1, 64, PROPS[1], M.wood, 99);
      for (z = PROPS[0]; z <= PROPS[1]; z += 24) box(x0 - .25, 0, z - .55, x0, 64.2, z + .55, M.brushed, 99);       // a bronze edge on the fronts
      ys.forEach(function (y) { box(x0 - .25, y, PROPS[0], x0, y + 1.2, PROPS[1], M.brushed, 99); });
      piece('props', 'none');
      for (z = PROPS[0]; z < PROPS[1]; z += 24) {
        rbox(x0 + 2, 1.2, z + 2, x1 - 2, 8, z + 22, 3.3, M.linen, 99); rbox(x0 + 2, 8, z + 3, x1 - 2, 14.8, z + 21, 3.3, M.c3, 99);
        for (var j = 0; j < 3; j++) { rbox(x0 + 3, 22.2 + j * 4.1, z + 2.5, x1 - 4, 26.2 + j * 4.1, z + 10.5, .5, M.joinery, 99); rbox(x0 + 3, 22.2 + j * 4.1, z + 12.5, x1 - 4, 26.2 + j * 4.1, z + 20.5, .5, M.joinery, 99); }
        [z + 5.5, z + 12, z + 18.5].forEach(function (zz, q) { K.rodX(x0 + 2.5, x1 - 2.5, 46.9, zz, 2.9, q === 1 ? M.fabric : M.linen, 12); });
      }
    }
    /* the plaster wall between the hall and the entry, with a rounded opening, and rounded inside corners */
    function partition() {
      piece('wall', 'none');
      box(0, 0, HALL, GATE[0], H, HALL + PT, M.paint, 4); box(GATE[1], 0, HALL, W, H, HALL + PT, M.paint, 4);
      box(GATE[0], GATEH + 10, HALL, GATE[1], H, HALL + PT, M.paint, 4);
      var r = (GATE[1] - GATE[0]) / 2, cx = (GATE[0] + GATE[1]) / 2;                                        // the arch over the opening
      K.surf(range(16), [0, 1], function (s, t) { var a = PI * s; return [cx + r * Math.cos(a), GATEH - r + 10 + r * Math.sin(a), HALL + PT * t]; }, M.paint, { n: function (s) { var a = PI * s; return [-Math.cos(a), -Math.sin(a), 0]; } });
      [0, 1].forEach(function (side) {                                                                      // the spandrels either side of the arch
        var zf = side ? HALL + PT : HALL, nz = side ? 1 : -1;
        K.surf(range(8), [0, 1], function (s, t) { var a = PI / 2 * s; return [cx + r * Math.cos(a) * (1 - t) + r * t, lerp(GATEH - r + 10 + r * Math.sin(a), GATEH + 10, t), zf]; }, M.paint, { n: function () { return [0, 0, nz]; } });
        K.surf(range(8), [0, 1], function (s, t) { var a = PI / 2 + PI / 2 * s; return [cx + r * Math.cos(a) * (1 - t) - r * t, lerp(GATEH - r + 10 + r * Math.sin(a), GATEH + 10, t), zf]; }, M.paint, { n: function () { return [0, 0, nz]; } });
      });
      var fr = 14;
      [[fr, HALL - fr, PI / 2, PI], [W - fr, HALL - fr, 0, PI / 2]].forEach(function (c) {                  // the hall's south corners, rounded
        K.surf(range(8), range(12), function (s, t) { var a = lerp(c[2], c[3], s); return [c[0] + fr * Math.cos(a), t * H, c[1] + fr * Math.sin(a)]; }, M.paint, { n: function (s) { var a = lerp(c[2], c[3], s); return [-Math.cos(a), 0, -Math.sin(a)]; } });
      });
    }
    /* the shoes-off bench: an ash bench with a cotton pad over two rows of shoe cubbies, pegs above */
    function bench() {
      piece('bench');
      var z0 = HALL + PT + .5, z1 = z0 + 15, x;
      for (x = BENCH[0]; x <= BENCH[1] + .1; x += 22) box(x - .5, 0, z0, x + .5, 16.6, z1, M.wood, 99);
      box(BENCH[0] - .5, 0, z0, BENCH[1] + .5, 1, z1, M.wood, 99); box(BENCH[0] - .5, 8, z0, BENCH[1] + .5, 8.9, z1, M.wood, 99);
      box(BENCH[0] - 1, 16.6, z0 - .3, BENCH[1] + 1, 18, z1 + .5, M.wood, 99);
      rbox(BENCH[0], 18, z0 + .5, BENCH[1], 20.4, z1, 1, M.linen, 99);
      piece('shoes', 'none');
      K.reseed(9);
      for (x = BENCH[0] + 1; x < BENCH[1] - 5; x += 22) [1, 9].forEach(function (y) {
        if (K.rnd() < .35) return;
        var m = K.rnd() < .5 ? M.black : K.rnd() < .5 ? M.linen : M.accent;
        [x + 3, x + 11].forEach(function (sx) { rbox(sx, y, z0 + 2.5, sx + 3.6, y + 3.4, z0 + 13, 1.2, m, 99); });
      });
      for (x = BENCH[0] + 8; x < BENCH[1]; x += 13) { K.rodZ(x, 66, HALL + PT, HALL + PT + 3.6, .55, M.wood, 8); K.orb(x, 66, HALL + PT + 3.7, .75, M.wood, 8); }
      rbox(BENCH[0] + 33, 46, HALL + PT + 2.2, BENCH[0] + 45, 64, HALL + PT + 6, 1.2, M.fabric, 99);       // a cotton bag on a peg
    }
    /* the tea counter on the west wall: an ash cabinet with a slatted front, a stone top, a water urn and cups */
    function teaCounter() {
      piece('tea-counter');
      var x1 = 22, h = 35;
      box(0, 3, TEA[0], x1 - 1, h, TEA[1], M.wood, 99); box(0, 0, TEA[0] + 2, x1 - 3, 3, TEA[1] - 2, M.black, 99);
      for (var z = TEA[0] + 1.4; z < TEA[1] - 1; z += 2.8) K.rodY(x1 - 1.6, z + .7, 3.4, h - .4, 1.35, M.wood, 10);   // the fluted ash front
      rbox(0, h, TEA[0] - 1.5, x1 + 2, h + 1.8, TEA[1] + 1.5, .4, M.stone, 99);
      box(0, 58, TEA[0] + 6, 10, 59.4, TEA[1] - 6, M.wood, 99);                                              // a shelf above
      piece('tea-things', 'none');
      var y = h + 1.8, uz = TEA[0] + 16;
      lathe(10, uz, [[0, y], [4.2, y], [5.4, y + 1.5], [6, y + 8], [5.2, y + 13], [3.4, y + 14.5], [3.6, y + 15.4], [0, y + 15.4]], 32, M.brushed, { step: 99 });   // the bronze water urn
      K.disc(10, uz, y + 15.4, 3.2, .8, M.brushed, 24);
      K.rodX(15.2, 17.6, y + 3.4, uz, .45, M.metal, 8); K.rodY(17.6, uz, y + 2.2, y + 3.4, .35, M.metal, 6);
      rbox(5, y, uz + 9, 17, y + .6, uz + 31, .3, M.wood, 99);                                              // a tray of cups
      [[8, uz + 13], [13.5, uz + 13], [8, uz + 19.5], [13.5, uz + 19.5], [8, uz + 26], [13.5, uz + 26]].forEach(function (c) {
        lathe(c[0], c[1], [[0, y + .6], [1.4, y + .6], [1.9, y + 3.2], [1.75, y + 3.2], [1.25, y + .95], [0, y + .95]], 14, M.ceramic, { step: 99 });
      });
      var tz = TEA[1] - 18;                                                                                  // a teapot
      lathe(10, tz, [[0, y], [2.8, y], [4.4, y + 2.2], [4.2, y + 4.4], [2.2, y + 5.6], [0, y + 5.8]], 18, M.accent, { step: 99 });
      tube(function (s) { return [10 + 4 + 2.6 * s, y + 2.4 + 2.6 * s * s, tz]; }, .5, 4, 6, M.accent);
      K.disc(10, tz, y + 5.6, 1.1, .7, M.wood, 10);
      [TEA[0] + 14, TEA[0] + 24, TEA[0] + 34, TEA[1] - 30, TEA[1] - 20].forEach(function (z, i) {         // jars of tea on the shelf
        inGroup('clear', function () { lathe(5, z, [[0, 59.4], [2.6, 59.4], [2.6, 66 + (i % 2) * 2], [0, 66 + (i % 2) * 2]], 14, M.clear, { step: 99 }); });
        lathe(5, z, [[0, 59.5], [2.4, 59.5], [2.4, 63], [0, 63]], 14, i % 2 ? M.joinery : M.accent, { step: 99 });
        K.disc(5, z, 66 + (i % 2) * 2, 2.7, .7, M.wood, 14);
      });
    }
    /* the changing rooms: plaster walls 8 ft high, cotton curtains on a brass rod, a bench and pegs inside */
    function changing() {
      piece('wall', 'none');
      var x0 = CHG.x, h = 96, t = 3.5, o = CHG.open;
      box(x0, 0, CHG.z[0], W, h, CHG.z[0] + t, M.paint, 4);
      box(x0, 0, CHG.z[1] - t / 2, W, h, CHG.z[1] + t / 2, M.paint, 4);
      box(x0, 0, CHG.z[0], x0 + t, h, o[0][0], M.paint, 4); box(x0, 0, o[0][1], x0 + t, h, o[1][0], M.paint, 4);
      box(x0, 0, o[1][1], x0 + t, h, CHG.z[2], M.paint, 4);
      o.forEach(function (q) { box(x0, 84, q[0], x0 + t, h, q[1], M.paint, 4); });
      piece('curtain', 'none');
      o.forEach(function (q, i) {
        K.rodZ(x0 - 1.2, 82.5, q[0] - 1, q[1] + 1, .45, M.metal, 8);
        K.nest(K.frameOf([x0 - 1.4, 0, 0], [0, 0, 1], [0, 1, 0], [-1, 0, 0]), function () { K.drape(q[0], q[1], 2, 82, 3.2, 1.1 + i, 0, M.fabric); });
      });
      [[CHG.z[0] + t, CHG.z[1] - t / 2], [CHG.z[1] + t / 2, CHG.z[2]]].forEach(function (r) {
        piece('bench');
        box(W - 16, 17, r[0] + 8, W - .5, 18.6, r[1] - 8, M.wood, 99);
        [r[0] + 9, r[1] - 10].forEach(function (z) { box(W - 15, 0, z, W - 13.5, 17, z + 1.2, M.wood, 99); box(W - 3, 0, z, W - 1.5, 17, z + 1.2, M.wood, 99); });
        piece('pegs', 'none');
        [r[0] + 16, r[0] + 30, r[0] + 44].forEach(function (z) { K.rodX(W - 3.6, W, 64, z, .5, M.wood, 8); });
      });
    }
    /* a drum of undyed cotton on a cord, for the entry */
    function drum(x, z, len, r) {
      K.disc(x, z, H - .6, 2.2, .6, M.wood, 12); K.rodY(x, z, H - len, H - .6, .18, M.black, 4);
      lathe(x, z, [[r, H - len - 11], [r, H - len]], 36, M.shade, { step: 99 });
      tube(function (s) { var a = 2 * PI * s; return [x + r * Math.cos(a), H - len, z + r * Math.sin(a)]; }, .3, 30, 4, M.wood);
      glow(x, H - len - 6, z, r * 2.6, .12);
    }

    /* ---------------- walls ---------------- */
    K.walls(spec, function (k) {
      piece('wall', 'none');
      if (k === 'B') { SLOT.B.forEach(function (s) { K.windowAt(s[0], s[1], SLOT.y[0], SLOT.y[1], 3); }); linens([[44, 150, [[32, 46], [148, 167]]], [186, 292, [[167, 188]]]]); }
      if (k === 'D') { SLOT.D.forEach(function (s) { K.windowAt(s[0], s[1], SLOT.y[0], SLOT.y[1], 3); }); linens([[188, 294, [[174, 190], [292, 311]]], [330, 436, [[311, 332], [434, 448]]]]); }
      if (k === 'C') { K.door(DOOR[0], DOOR[1], 84); K.windowAt(EWIN[0], EWIN[1], EWY[0], EWY[1], 2); }
    }, { skirt: { A: [], B: [[30, HALL], [HALL + PT, CHG.z[0]]], C: [[4, DOOR[0] - 4], [DOOR[1] + 4, EWIN[0] - 2], [EWIN[1] + 2, W - 4]], D: [[4, L - TEA[1] - 2], [L - TEA[0] + 2, L - HALL - PT], [L - HALL, L - 30]] }, step: 4 });

    /* ---------------- floor and the room ---------------- */
    K.floor(W, L, 4);
    group('furn');
    curvedWall(); curvedCove(); sunDisc();
    candles();
    bowl(XC, 52);
    mats();
    props();
    partition();
    bench(); teaCounter(); changing();
    piece('plant', 'round'); K.bush(18, 318, 0, 8, 14, 46, 14, 57, M.ceramic);
    /* two tall alabaster lanterns either side of the disc, light at people height */
    [XC - 100, XC + 100].forEach(function (x) {
      var z = zc(x) + 26;
      piece('lantern', 'round');
      lathe(x, z, [[0, 0], [6.5, 0], [6.5, 1.2], [4.2, 2.4], [2.2, 3], [2.2, 14], [0, 14]], 32, M.brushed, { step: 99 });
      lathe(x, z, [[7, 14], [7, 52], [6.7, 52], [6.7, 14]], 40, M.shade, { step: 99 });
      lathe(x, z, [[0, 52], [7.4, 52], [7.4, 53.2], [0, 53.2]], 40, M.brushed, { step: 99 });
      lathe(x, z, [[7.3, 13.4], [7.3, 14.4], [0, 14.4]], 40, M.brushed, { step: 99 });
      glow(x, 34, z, 40, .12);
    });
    piece('urn', 'round');
    lathe(GATE[0] - 17, HALL - 15, [[0, 0], [6, 0], [7.5, 1.5], [11, 10], [11.6, 18], [10, 24], [8.4, 26.5], [9, 28], [0, 28]], 40, M.stone, { step: 99 });
    K.reseed(23); K.stems(GATE[0] - 17, HALL - 15, 27, 66, 7);
    piece('plant', 'round'); K.bush(174, 460, 0, 7, 13, 38, 12, 61, M.ceramic);

    /* ---------------- ceiling ---------------- */
    K.flatCeiling(W, L, H, DOWN, []);
    group('furn'); piece('light', 'none');
    drum(56, 412, 40, 12);
    DOWN.forEach(function (p) { glows.push([p[0], H - .5, p[1], 5, .3, 'ceil']); });
    return { rug: [W / 2, HALL / 2, W / 2, HALL / 2], glows: glows };
  }

  var spec = {
    id: 'yoga', name: 'Yoga studio', WALLS: WALLS, size: [W, L], H: H, Hc: H, make: make, styles: STYLES,
    openings: SLOT.B.map(function (s) { return { wall: 'B', u: s, kind: 'window', y: SLOT.y, cols: 3 }; }).concat(SLOT.D.map(function (s) { return { wall: 'D', u: s, kind: 'window', y: SLOT.y, cols: 3 }; }), [{ wall: 'C', u: DOOR, kind: 'door' }, { wall: 'C', u: EWIN, kind: 'window' }]),
    skirt: {},
    through: ['sheer', 'daylight', 'frost'],
    emit: { daylight: [2.1, 2.2, 2.4], shade: [3.4, 2.9, 2.1] },
    softboxes: [
      [[.1, .1, .1], [40, H - 3, 40], [W - 80, 0, 0], [0, 0, L - 80], [0, -1, 0]],
      [[.3, .3, .3], [CHG.x + 6, H - 3, CHG.z[0] + 6], [W - CHG.x - 12, 0, 0], [0, 0, CHG.z[2] - CHG.z[0] - 12], [0, -1, 0]]
    ].concat(SLOT.B.map(function (s) { return [[1.1, 1.08, 1.02], [W - 7, SLOT.y[0] + .5, s[0] + .5], [0, 0, s[1] - s[0] - 1], [0, SLOT.y[1] - SLOT.y[0] - 1, 0], [-.55, -.8, .2], 80]; }),
      SLOT.D.map(function (s) { return [[1.1, 1.08, 1.02], [7, SLOT.y[0] + .5, L - s[1] + .5], [0, 0, s[1] - s[0] - 1], [0, SLOT.y[1] - SLOT.y[0] - 1, 0], [.55, -.8, -.2], 80]; }),
      [[[1.2, 1.1, .95], [W - EWIN[1] + .5, EWY[0] + .5, L - 7], [EWIN[1] - EWIN[0] - 1, 0, 0], [0, EWY[1] - EWY[0] - 1, 0], [.2, -.6, -.75], 80], [[.22, .22, .23], [W - EWIN[1] - 20, 20, L - 8], [EWIN[1] - EWIN[0] + 40, 0, 0], [0, 90, 0], [0, 0, -1]]]),
    view: {
      finish: { auto: true, sun: .55, sunDir: [-1, -.7, .25] },
      exposure: 1.4, balance: [1.0, .99, .97],
      start: { yaw: 30, pitch: 40, mode: 'in' }, eye: 52, centre: [W / 2, 30, L / 2],
      entry: [XC, 300], look: [XC, 66, 10],
      env: [W / 2, 60, HALL / 2], rug: [W / 2, HALL / 2, W / 2, HALL / 2],
      glows: []
    }
  };

  /* the page's controls (js/configurator.js). One design: `single` hides the theme and part-by-part lists */
  spec.ui = {
    tab: 'Yoga studio', title: 'Yoga studio', single: true,
    blurb: 'A 24 by 40 ft yoga studio for twenty, finished as one design: a curved lime plaster wall with an 8 ft disc of light, white by day and amber at night, twenty mats in two arcs facing it, wide oak boards, open ash cubbies of props, a tea counter, a shoes-off bench and two changing rooms.',
    strip: [['paint', 1.2], ['floor', 1.2], ['wood', 1], ['accent', .8]],
    parts: [
      { id: 'paint', name: 'Walls', note: 'Hand-finished lime plaster', opts: [['lime', 'Lime plaster', '#f1e9da', { paint: '#f1e9da' }]] },
      { id: 'floor', name: 'Floor', note: 'Wide oak boards', opts: [['cork', 'Wide oak boards', ['#b89a74', '#a5865f'], { floor: '#b89a74', floorB: '#a5865f', floorKind: 1 }]] },
      { id: 'wood', name: 'Timber', note: 'Pale ash: the cubbies, the bench, the tea counter', opts: [['ash', 'Pale ash', '#e0cba6', { wood: '#e0cba6', woodGrain: .5 }]] },
      { id: 'accent', name: 'Clay', note: 'Half the mats and the teapot', opts: [['ochre', 'Deep clay', '#7a4a36', { accent: '#7a4a36' }]] },
      { id: 'seats', name: 'Cushion', note: 'Under the singing bowl', opts: [['ochre', 'Deep ochre', '#9a5530', { sofa: '#9a5530', sheen: .4, gloss: 0 }]] },
      { id: 'stone', name: 'Stone', note: 'River stones, the tea counter top', opts: [['river', 'River stone', ['#a6a197', '#8c877d'], { stone: '#a6a197', vein: '#8c877d' }]] },
      { id: 'fittings', name: 'Brass', note: 'The singing bowl, the urn tap, the curtain rods', opts: [['brass', 'Brass', '#b48c45', { metal: [.54, .43, .21], rough: 1.1 }]] },
      { id: 'light', name: 'Disc light', note: 'White by day, amber at night', opts: [['sun', 'Sun white', '#fff8ec', { light: 'sun' }]] }
    ],
    looks: [
      { id: 'disc', name: 'Sun disc', line: 'A curved lime plaster wall with an 8 ft disc of light, white by day and amber at night, mats in two arcs on wide oak boards, reeded lime plaster, pale ash and undyed cotton',
        set: { paint: 'lime', floor: 'cork', wood: 'ash', accent: 'ochre', seats: 'ochre', stone: 'river', fittings: 'brass', light: 'sun' },
        extra: { trim: '#f4eee2', linen: '#efe6d3', fabric: '#e4d6bb', joinery: '#b08a5e', joineryGrain: 0, c3: '#ebe3d5', c4: '#cbbca4', brushed: '#8a6a48', drape: '#ebe3d4', emit: { led: [3.3, 2.85, 2.2], shade: [3.4, 2.9, 2.1] }, ceramic: '#ece3d2', art: ['#e7dcc8', '#c9a77a', '#b46a3c'], mix: [1.2, .5], night: { day: .01, lamps: 1, exposure: .94, light: 'amber' }, exposure: 1 } }
    ]
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = spec;
  else { host.Rooms = host.Rooms || {}; host.Rooms.yoga = spec; }
})(this);
