/* Co-working lounge: 30 ft by 50 ft with a 12 ft ceiling, one finished design, "Colour steps". Across the west end,
   21 ft wide, an amphitheatre of five deep velvet steps in one deep run of oxblood velvet, a shade deeper at the foot,
   strewn with cushions, a line of light under every nosing and power in every riser; under its high back, open at
   both ends, an alcove of eight walnut desks that glows from within. Facing it, the east wall is a row of tall
   arches in clay plaster lined in oxblood: the screen in the wide middle arch, lockers, shelves and the printer in the
   others. Along the north wall three glass meeting booths for two, four and six and the members' pigeonholes; in the
   middle a shared table for twelve under a raft of birch fins; a café bar by the south windows, which run the full
   length of the room. Warm honed stone floor, clay linen curtains, walnut, bronze.
   Every piece of furniture here is built in this file.
   Built on js/kit.js, js/forms.js, js/fixtures.js, js/furniture.js and js/kit-commercial.js. After any change
   here run:  node tools/overlap.js coworking, then  node tools/bake.js coworking <samples> steps
   World: x west to east 0..600, z from the north wall 0..360 (the windows). */
(function (host) {
  'use strict';
  var PI = Math.PI;
  var W = 600, L = 360, H = 144;
  var STYLES = ['steps'];
  var WALLS = {
    A: { len: W, o: [0, 0, 0], U: [1, 0, 0], N: [0, 0, 1] },          // the pigeonholes, the booths, the way in (u = x)
    B: { len: L, o: [W, 0, 0], U: [0, 0, 1], N: [-1, 0, 0] },         // the arches (u = z)
    C: { len: W, o: [W, 0, L], U: [-1, 0, 0], N: [0, 0, -1] },        // the windows (u = W - x)
    D: { len: L, o: [0, 0, L], U: [0, 0, -1], N: [1, 0, 0] }          // behind the amphitheatre (u = L - z)
  };
  var WIN = [[8, 116], [124, 236], [244, 356], [364, 476], [484, 592]], SILL = 30, WT = 120;
  var NS = 5, RISE = 18, RUN = 34, SX1 = NS * RUN, SZ0 = 60, SZ1 = 312;  // the amphitheatre: steps, rise, run, its foot (x), its run in z
  var DOOR = [524, 572];                                                  // the way in on the north wall (x)
  var BOOTHS = [[196, 268], [274, 370], [376, 500]], BD = 96;             // the booths on the north wall (x) and their depth
  var TABLE = [300, 480, 168, 210];                                       // the shared table: x0, x1, z0, z1
  var BAR = [440, 560, 300, 326];                                         // the café bar: x0, x1, its front z, its back z
  var ARCH = [[20, 60, 96], [74, 114, 96], [128, 232, 86], [246, 286, 96], [300, 340, 96]], AD = 12;   // arches on wall B: u0, u1, spring; the false wall's depth
  var SUN = [-.3, -.65, -.7];

  function make(K, style) {
    var M = K.M, box = K.box, rbox = K.rbox, tube = K.tube, lathe = K.lathe, plane = K.plane, surf = K.surf, piece = K.piece, group = K.group,
      put = K.put, inGroup = K.inGroup, lerp = K.lerp, range = K.range, nest = K.nest, frameOf = K.frameOf;
    var glows = [];
    var glow = function (x, y, z, r, k, tag) { glows.push([x, y, z, r, k, tag || null]); };
    K.reseed(31);
    K.finer();
    var SP = [], LN = [], BL = [], BX = [];
    var spot = function (x, y, z, k, co, ci) { SP.push([x, y, z, k, co === undefined ? .6 : co, ci === undefined ? .88 : ci, 0]); };
    var line = function (a, b, k) { LN.push(a.concat(b, [k])); };
    var foot = function (x, z, r, k) { BL.push([x, z, r, k || .35]); };
    var STEP = [M.sofa, M.feature, M.drape, M.fabric, M.linen];          // oxblood, a shade deeper at the foot
    var SEAT = [M.sofa, M.c3, M.sofa, M.c3];                            // the chairs' upholstery: oxblood velvet and cognac leather

    /* a chair for the table and the booths: an upholstered seat and curved back on four slim bronze legs, facing +z */
    function chair(m) {
      [[-7.5, -7], [7.5, -7], [-7.5, 7], [7.5, 7]].forEach(function (q) { tube(function (s) { return [q[0] * (1 + .12 * (1 - s)), 16 * s, q[1] * (1 + .12 * (1 - s))]; }, .5, 1, 8, M.brushed); });
      rbox(-9.4, 16, -8.6, 9.4, 19.4, 9.4, 1.6, m, 30);
      surf(range(10), [0, 1], function (s, t) { var a = (s - .5) * 1.5; return [10.4 * Math.sin(a), lerp(19, 33, t), -8 - 8 * (1 - Math.cos(a)) - 1.6 * t]; }, m, { out: function () { return [0, 0, -1]; } });
      surf(range(10), [0, 1], function (s, t) { var a = (s - .5) * 1.5; return [10 * Math.sin(a), lerp(19.4, 32.6, t), -6.6 - 8 * (1 - Math.cos(a)) - 1.6 * t]; }, m, { out: function () { return [0, 0, 1]; } });
      surf(range(10), [0, 1], function (s, t) { var a = (s - .5) * 1.5, r = lerp(10.4, 10, t); return [r * Math.sin(a), 33, -8 - 8 * (1 - Math.cos(a)) - 1.6 + t * 1.4]; }, m, { n: function () { return [0, 1, 0]; } });
    }
    function stool(m, hgt) {
      var h = hgt || 29;
      [0, 1, 2].forEach(function (i) { var a = i * 2 * PI / 3; tube(function (s) { return [8 * (1 - s) * Math.cos(a) + 2 * s * Math.cos(a), h * s, 8 * (1 - s) * Math.sin(a) + 2 * s * Math.sin(a)]; }, .5, 1, 4, M.brushed); });
      tube(function (s) { var a = s * 2 * PI; return [6.6 * Math.cos(a), h * .38, 6.6 * Math.sin(a)]; }, .4, 12, 4, M.metal);
      lathe(0, 0, [[0, h], [7.4, h], [7.6, h + 1.4], [0, h + 1.6]], 14, M.brushed, { step: 99 });
      lathe(0, 0, [[0, h + 1.4], [6.6, h + 1.4], [6.4, h + 2.4], [0, h + 2.6]], 14, m, { step: 99 });
    }
    function laptop(x, z, y, turn) {
      put(x, z, Math.sin(turn), Math.cos(turn), function () {
        box(-6.4, y, -4.4, 6.4, y + .45, 4.4, M.metal, 60);
        nest(frameOf([0, y + .4, -4.4], [1, 0, 0], [0, .96, -.28], [0, .28, .96]), function () { box(-6.4, 0, -.35, 6.4, 8.6, 0, M.metal, 60); plane([5.8, .5, .02], [-11.6, 0, 0], [0, 7.6, 0], M.screen, 60); });
      });
    }
    function cup(x, z, y) { lathe(x, z, [[0, y], [1.5, y], [1.7, y + 3.4], [1.5, y + 3.4], [1.3, y + .3], [0, y + .3]], 12, M.ceramic, { step: 99 }); }
    /* a cushion 18 in square with a soft dent, at (x, z) on a surface at y, turned by a */
    function cushion(x, z, y, a, m) {
      put(x, z, Math.sin(a), Math.cos(a), function () {
        rbox(-9, y, -9, 9, y + 4.4, 9, 2.1, m, 6, function (p) { var k = (1 - Math.pow(p[0] / 9, 2)) * (1 - Math.pow(p[2] / 9, 2)); return [p[0], p[1] - (p[1] > y + 3 ? 1.1 * k : 0), p[2]]; });
      });
    }
    /* a clip-on lamp on a desk edge at (x, z), its head reaching towards +x */
    function clipLamp(x, z, y, m) {
      box(x - 1, y - 2, z - 1.2, x + 1.4, y + 1.6, z + 1.2, m, 60);
      tube(function (s) { return [x + 6 * s, y + 1.6 + 14 * Math.sin(s * PI * .6), z]; }, .3, 4, 4, m);
      lathe(x + 6, z, [[.8, y + 15.4], [3.2, y + 11], [3, y + 10.8], [.4, y + 15]], 12, m, { step: 99 });
      lathe(x + 6, z, [[0, y + 11.4], [2.8, y + 11], [0, y + 10.9]], 10, M.glass, { step: 99 });
      glow(x + 6, y + 6, z, 18, .08);
      spot(x + 6, y + 10, z, 120, .4, .75);
    }

    /* ---------------- the walls ---------------- */
    K.walls(spec, function (k) {
      piece('wall', 'none');
      if (k === 'C') { piece('windows', 'none'); WIN.forEach(function (w) { K.windowAt(w[0], w[1], SILL, WT, 2); });
        /* full-height clay linen curtains, stacked on the piers between the windows, on one bronze-ended pole */
        piece('curtains', 'none'); K.pole(2, W - 2, H - 6, 6);
        var CU = [[2, 20]].concat(WIN.slice(0, -1).map(function (w, i) { return [w[1] - 12, WIN[i + 1][0] + 12]; })).concat([[W - 20, W - 2]]);
        CU.forEach(function (q, i) { K.drape(q[0], q[1], .5, H - 7, 3.2, .3 + i * .7, 4.2, M.c2); }); }
      if (k === 'D') {
        /* above the amphitheatre: fluted walnut panelling up to the ceiling, a large artwork in a bronze frame */
        piece('panelling', 'none');
        box(L - SZ1 - 2, NS * RISE, 0, L - SZ0 + 2, NS * RISE + 2, 2.4, M.brushed, 30);
        for (var pu = L - SZ1; pu < L - SZ0 - 1; pu += 3) rbox(pu, NS * RISE + 2, 0, pu + 2.4, H - 2, 1.8, .9, M.c1, 12);
        piece('art', 'none'); K.picture(L - 252, 100, L - 120, 140, 2, M.brushed, 2);
      }
      if (k === 'A') {
        box(DOOR[0] - 2.4, 0, 0, DOOR[0], 86.4, 2.6, M.joinery, 30); box(DOOR[1], 0, 0, DOOR[1] + 2.4, 86.4, 2.6, M.joinery, 30); box(DOOR[0] - 2.4, 84, 0, DOOR[1] + 2.4, 86.4, 2.6, M.joinery, 30);
        box(DOOR[0] + .2, 0, .4, DOOR[1] - .2, 84, 2, M.wood, 12); box(DOOR[1] - 5, 36, 2, DOOR[1] - 4, 48, 3.4, M.metal, 60);
      }
      piece('wall', 'none');
    }, { skirt: {}, cornice: false, step: 6 });

    K.floor(W, L, 6);

    /* ---------------- the amphitheatre ---------------- */
    group('furn');
    piece('steps', 'box');
    for (var i = 0; i < NS; i++) {
      var x0 = SX1 - (i + 1) * RUN, x1 = SX1 - i * RUN, y = (i + 1) * RISE, m = STEP[i];
      box(x0, y - 1.6, SZ0, x1 + 1.4, y, SZ1, m, 12);                                           // the tread, its nosing proud
      box(x1 - 1.6, y - RISE, SZ0, x1, y - 1.6, SZ1, m, 12);                                     // the riser
      plane([x1 + .1, y - 1.7, SZ0 + 2], [1.2, 0, 0], [0, 0, SZ1 - SZ0 - 4], M.led, 12);          // a line of light under the nosing
      line([x1 + 5, y - 6, SZ0 + 6], [x1 + 5, y - 6, SZ1 - 6], 12);
      glow(x1 + 6, y - 6, (SZ0 + SZ1) / 2, 44, .05);
      for (var z = SZ0 + 36; z < SZ1; z += 72) { box(x1, y - 11, z - 3, x1 + .4, y - 6, z + 3, M.brushed, 60); box(x1 + .4, y - 9.6, z - 1.6, x1 + .5, y - 7.6, z - .6, M.black, 60); box(x1 + .4, y - 9.6, z + .6, x1 + .5, y - 7.6, z + 1.6, M.black, 60); }
      plane([x0, y - 1.62, SZ0], [RUN + 1.4, 0, 0], [0, 0, SZ1 - SZ0], m, 12);                   // its soffit, seen from the ends
    }
    /* a bronze handrail up each open end, following the nosings */
    piece('handrail', 'none');
    [SZ0 + 5, SZ1 - 5].forEach(function (z) {
      tube(function (s) { var x = lerp(SX1 - 6, 30, s); return [x, 34 + (SX1 - 6 - x) * RISE / RUN, z]; }, .75, 12, 12, M.brushed);
      for (var p = 0; p < NS - 1; p++) { var px = SX1 - 10 - p * RUN, py = (p + 1) * RISE; K.rodY(px, z, py, 34 + (SX1 - 6 - px) * RISE / RUN, .6, M.brushed, 12); }
    });
    /* a long bolster against the wall along the top step */
    rbox(1, NS * RISE, SZ0 + 4, 9, NS * RISE + 14, SZ1 - 4, 3.5, M.linen, 6);
    BX.push([[0, 0, SZ0], [SX1, NS * RISE, SZ1]]);
    /* cushions, and what people have left on the steps */
    piece('step-things', 'none');
    K.reseed(13);
    for (var ci = 0; ci < NS; ci++) {
      var cx = SX1 - ci * RUN - RUN / 2 - 2, cy = (ci + 1) * RISE;
      for (var cz = SZ0 + 14 + K.rnd() * 20; cz < SZ1 - 14; cz += 34 + K.rnd() * 30) cushion(cx + (K.rnd() - .5) * 4, cz, cy, (K.rnd() - .5) * .5, K.rnd() < .55 ? M.accent : M.c3);
    }
    laptop(SX1 - 2.5 * RUN, 128, 3 * RISE, PI / 2); laptop(SX1 - 1.5 * RUN, 236, 2 * RISE, PI / 2);
    cup(SX1 - 3.3 * RUN, 262, 4 * RISE); cup(SX1 - 1.3 * RUN, 200, 2 * RISE);
    K.bookStack(SX1 - .4 * RUN, RISE, 98, 3, 9, 7, .4);
    /* a stepped walnut bookcase built along the south end of the steps */
    piece('step-shelves', 'box');
    for (var si = 0; si < NS; si++) {
      var sx0 = SX1 - (si + 1) * RUN, sx1 = SX1 - si * RUN, sy = (si + 1) * RISE;
      box(sx0, 0, SZ1 + 12.4, sx1, sy, SZ1 + 13.4, M.c1, 12);                                       // the back
      box(sx1 - 1.2, 0, SZ1 + 1.8, sx1, sy, SZ1 + 12.4, M.c1, 12);                                        // the upright at the step
      box(sx0, sy - 1.4, SZ1 + 1.8, sx1, sy, SZ1 + 12.4, M.c1, 12);                                       // the top
      for (var sh = 14; sh < sy - 4; sh += 16) box(sx0, sh, SZ1 + 1.8, sx1 - 1.2, sh + 1, SZ1 + 12.4, M.c1, 12);
    }
    box(0, 0, SZ1 + 1.8, SX1, 1.4, SZ1 + 12.4, M.c1, 12);
    piece('shelf-books', 'none');
    K.reseed(21);
    for (var bi2 = 0; bi2 < NS; bi2++) {
      var bx0 = SX1 - (bi2 + 1) * RUN, byTop = (bi2 + 1) * RISE;
      for (var bh = 1.4; bh < byTop - 12; bh += 16) {
        if (K.rnd() < .7) K.bookStack(bx0 + 6 + K.rnd() * 10, bh + (bh > 2 ? 0 : 0), SZ1 + 7, 2 + Math.floor(K.rnd() * 3), 9, 7, (K.rnd() - .5) * .6);
        else K.shapeVessel(bx0 + 14, SZ1 + 7, bh, Math.floor(K.rnd() * 5), 9, K.rnd() < .5 ? M.ceramic : M.brushed);
      }
    }
    /* brass reading lamps on the treads */
    piece('tread-lamps', 'none');
    [[1, 90], [2, 270], [3, 150]].forEach(function (q) {
      var lx = SX1 - q[0] * RUN - RUN / 2 + 8, ly = (q[0] + 1) * RISE, lz = q[1];
      lathe(lx, lz, [[0, ly], [3.6, ly], [3.6, ly + .8], [.4, ly + 1.2]], 24, M.brushed, { step: 99 });
      K.rodY(lx, lz, ly + 1, ly + 15, .3, M.brushed, 8);
      lathe(lx, lz, [[.4, ly + 21], [5.4, ly + 14.4], [5.2, ly + 14.2], [.2, ly + 20.6]], 24, M.brushed, { step: 99 });
      lathe(lx, lz, [[0, ly + 15], [4.8, ly + 14.6], [0, ly + 14.4]], 16, M.shade, { step: 99 });
      glow(lx, ly + 8, lz, 26, .1); spot(lx, ly + 14, lz, 160, .4, .75);
    });
    piece('plant', 'round'); K.bush(SX1 + 6, SZ0 - 22, 0, 9, 20, 46, 15, 43, M.pot); foot(SX1 + 6, SZ0 - 22, 10, .4);
    piece('plant', 'round'); K.bush(SX1 + 18, SZ1 + 14, 0, 9, 20, 40, 14, 44, M.pot); foot(SX1 + 18, SZ1 + 14, 10, .4);

    /* the alcove under the high back, open at both ends: eight desks along the west wall, a ply lining, a line of
       light under its ceiling, a lamp on every desk */
    piece('alcove', 'none');
    box(2 * RUN, 0, SZ0, 2 * RUN + 1.4, 3 * RISE - 1.6, SZ1, M.c1, 12);
    plane([2 * RUN - .02, 0, SZ1], [0, 0, -(SZ1 - SZ0)], [0, 3 * RISE - 1.6, 0], M.c1, 12);
    plane([45, 4 * RISE - 1.8, SZ0 + 4], [1.4, 0, 0], [0, 0, SZ1 - SZ0 - 8], M.cove, 12);
    line([45, 4 * RISE - 6, SZ0 + 6], [45, 4 * RISE - 6, SZ1 - 6], 16);
    glow(36, 50, SZ0, 50, .12); glow(36, 50, SZ1, 50, .12);
    box(0, 28.4, SZ0 + 6, 26, 29.8, SZ1 - 6, M.c1, 12);
    box(24, 0, SZ0 + 6, 26, 28.4, SZ1 - 6, M.c1, 12);
    box(25.6, 28.6, SZ0 + 6, 26.2, 29.6, SZ1 - 6, M.brushed, 24);
    for (var d = 0; d < 8; d++) {
      var dz = SZ0 + 21 + d * 30;
      if (d % 4 === 0) box(2, 0, dz - 15, 4, 28.4, dz - 13, M.c1, 60);
      if (d > 0) box(2, 29.8, dz - 15.3, 26, 48, dz - 14.7, M.accent, 60);                       // felt screens between desks
      if (d % 3 !== 1) laptop(12, dz, 29.8, -PI / 2);
      if (d % 2) cup(20, dz - 9, 29.8);
      clipLamp(1.5, dz + 8, 29.8, M.brushed);
      put(40, dz + (d % 2 ? 2 : -2), -1, (d % 3 - 1) * .1, function () { stool(SEAT[d % 4], 24); });
    }

    /* ---------------- the north wall: pigeonholes, the booths ---------------- */
    group('tallA');
    K.within(K.wallFrame(WALLS.A), function () {
      piece('pigeonholes', 'box');
      var u0 = 10, u1 = 180, cols = 17, rows = 6, cw = (u1 - u0) / cols, ch = 9;
      box(u0 - 1, 0, 0, u1 + 1, 32, 14, M.wood, 30);
      for (var r = 0; r <= rows; r++) box(u0 - 1, 32 + r * ch, 0, u1 + 1, 33 + r * ch, 12, M.wood, 30);
      for (var cc = 0; cc <= cols; cc++) box(u0 + cc * cw - .5, 32, 0, u0 + cc * cw + .5, 32 + rows * ch + 1, 12, M.wood, 30);
      plane([u0, 32.1, .3], [u1 - u0, 0, 0], [0, rows * ch, 0], M.sofa, 30);
      K.reseed(9);
      piece('pigeonhole-things', 'none');
      for (var q = 0; q < 34; q++) { var a = Math.floor(K.rnd() * cols), b = Math.floor(K.rnd() * rows); box(u0 + a * cw + 1.6, 33 + b * ch, 2, u0 + a * cw + cw - 1.6, 33 + b * ch + 1 + K.rnd() * 4, 9, K.rnd() < .5 ? M.linen : M.trim, 60); }
      K.vase(40, 7, 32, 12, 2.6, M.ceramic, 1); K.bookStack(70, 32, 7, 3, 9, 7, .2); K.vase(150, 7, 32, 8, 3, M.accent, 0);
    });
    group('furn');
    BOOTHS.forEach(function (b, bi) {
      piece('booth-walls', 'none');
      [b[0], b[1]].forEach(function (x) { box(x - 2, 0, 0, x + 2, H, BD, M.paint, 12); });
      K.glassFront(b[0] + 2, b[1] - 2, BD, 104, { kind: 'clear', door: [b[1] - 40, b[1] - 8], m: M.black, H: H, swing: 60 });
      box(b[0] + 2, H - 30, 0, b[1] - 2, H - 29, BD, M.paint, 12);                                // the booth's own lower ceiling
      plane([b[0] + 20, H - 30.2, 30], [b[1] - b[0] - 40, 0, 0], [0, 0, 36], M.cove, 30);
      glow((b[0] + b[1]) / 2, H - 40, 48, 50, .06);
      var mx = (b[0] + b[1]) / 2, seats = [2, 4, 6][bi], tw = [30, 54, 96][bi];
      spot(mx, H - 31, 48, 500, .3, .7);
      piece('booth-table', 'box');
      if (bi === 0) lathe(mx, 46, [[0, 0], [9, 0], [9, 1], [1.6, 1.6], [1.6, 28.4], [14, 28.4], [14, 29.6], [0, 29.6]], 32, M.wood, { step: 99 });
      else {
        rbox(mx - tw / 2, 28.4, 34, mx + tw / 2, 29.6, 62, 4, M.wood, 30);
        [mx - tw / 2 + 6, mx + tw / 2 - 8].forEach(function (x) { box(x, 0, 40, x + 1.6, 28.4, 56, M.metal, 60); });
      }
      var pos = bi === 0 ? [[mx - 20, 46, 1, .12], [mx + 20, 46, -1, -.1]] : [];
      if (bi > 0) for (var s = 0; s < seats / 2; s++) { var sx = mx - tw / 2 + tw * (s + .5) / (seats / 2); pos.push([sx, 22, (s % 2 ? .1 : -.08), 1], [sx, 74, (s % 2 ? -.09 : .11), -1]); }
      pos.forEach(function (p, pi) { piece('chair', 'round'); put(p[0], p[1], p[2], p[3], function () { chair(SEAT[(pi + bi) % 4]); }); foot(p[0], p[1], 10, .3); });
      piece('booth-things', 'none');
      if (bi === 2) { box(mx - 30, 44, 0, mx + 30, 78, 1.6, M.black, 30); plane([mx + 29, 45, 1.62], [-58, 0, 0], [0, 32, 0], M.screen, 30); }
      plane([b[0] + 2.1, 40, 6], [0, 0, BD - 12], [0, 40, 0], bi === 1 ? M.sofa : M.accent, 30);   // a felt panel on the side wall
      cup(mx - 6, 44, 29.6); if (bi) laptop(mx + 10, 40, 29.6, 0);
    });

    /* ---------------- the east wall: a row of tall arches ---------------- */
    group('tallB');
    K.within(K.wallFrame(WALLS.B), function () {
      piece('arches', 'none');
      var archY = function (q, u) { var c = (q[0] + q[1]) / 2, r = (q[1] - q[0]) / 2; return q[2] + Math.sqrt(Math.max(0, r * r - (u - c) * (u - c))); };
      var prev = 0;
      ARCH.concat([[L, L, 0]]).forEach(function (q) {
        if (q[0] > prev) plane([prev, 0, AD], [q[0] - prev, 0, 0], [0, H, 0], M.paint, 12);   // the piers
        prev = q[1];
        if (q[1] <= q[0]) return;
        var c = (q[0] + q[1]) / 2, r = (q[1] - q[0]) / 2;
        surf(range(16), [0, 1], function (s, t) { var u = lerp(q[0], q[1], s); return [u, lerp(archY(q, u), H, t), AD]; }, M.paint, { n: function () { return [0, 0, 1]; } });
        plane([q[0], 0, 0], [0, 0, AD], [0, q[2], 0], M.paint, 12);
        plane([q[1], 0, AD], [0, 0, -AD], [0, q[2], 0], M.paint, 12);
        surf(range(16), [0, 1], function (s, t) { var a = PI * (1 - s); return [c + r * Math.cos(a), q[2] + r * Math.sin(a), AD * t]; }, M.paint, { out: function (p) { return [c - p[0], q[2] - p[1], 0]; } });
        /* the recess, lined in terracotta */
        surf(range(16), [0, 1], function (s, t) { var u = lerp(q[0], q[1], s); return [u, t * archY(q, u), .2]; }, M.sofa, { n: function () { return [0, 0, 1]; } });
      });
      /* the middle arch: the screen, a low birch console, two plants */
      piece('screen', 'none');
      box(134, 114, 1, 226, 119, 6, M.black, 30);
      plane([136, 48, 2.6], [88, 0, 0], [0, 66, 0], M.trim, 12);
      piece('console', 'box');
      box(132, 0, 0, 228, 16, 11, M.wood, 30); box(132, 16, 0, 228, 17.2, 11.5, M.wood, 30);
      piece('console-things', 'none');
      K.bush(144, 6, 17.2, 5, 9, 26, 10, 51, M.ceramic); K.bush(216, 6, 17.2, 5, 9, 22, 10, 52, M.ceramic);
      K.bookStack(180, 17.2, 5, 3, 9, 7, .3); K.bowl(196, 6, 17.2, 4, 2, M.accent);
      /* the side arches: birch lockers with green pulls, two shelves dressed above; the last one the printer */
      ARCH.forEach(function (q, ai) {
        if (ai === 2) return;
        var a0 = q[0] + .6, a1 = q[1] - .6;
        piece('arch-joinery', 'box');
        if (ai === 4) {
          box(a0, 0, 0, a1, 30, 11, M.wood, 30); box(a0, 30, 0, a1, 31.2, 11.5, M.wood, 30);
          piece('printer', 'none'); box(a0 + 6, 31.2, 1, a1 - 6, 43, 10, M.trim, 60); box(a0 + 8, 43, 2, a1 - 8, 44, 9, M.black, 60); box(a0 + 2, 31.2, 2, a0 + 6, 34, 9, M.linen, 60);
        } else {
          box(a0, 0, 0, a1, 3, 11, M.black, 30);
          [[a0, (a0 + a1) / 2], [(a0 + a1) / 2, a1]].forEach(function (h) { box(h[0] + .15, 3, 0, h[1] - .15, 44, 11, M.wood, 30); box((h[0] + h[1]) / 2 - 1, 32, 11, (h[0] + h[1]) / 2 + 1, 38, 11.6, M.accent, 60); });
          box(a0, 44, 0, a1, 45.2, 11.5, M.wood, 30);
        }
        box(a0, 66, 0, a1, 67.2, 10, M.wood, 30); box(a0, 86, 0, a1, 87.2, 10, M.wood, 30);
        piece('shelf-things', 'none');
        K.vase(a0 + 9, 5, 67.2, 11, 2.4, ai % 2 ? M.ceramic : M.accent, ai % 3); K.bookStack(a0 + 22, 67.2, 5, 3, 8, 6, .2 * ai); K.bowl(a1 - 7, 5, 67.2, 3.4, 1.8, M.ceramic);
        K.bookStack(a0 + 10, 87.2, 5, 2, 8, 6, -.3); K.vase(a1 - 10, 5, 87.2, 8, 2.2, M.feature, 2);
      });
    });
    group('furn');
    ARCH.forEach(function (q) { var c = (q[0] + q[1]) / 2; spot(W - 30, H - 1, c, q[1] - q[0] > 60 ? 600 : 900, .55, .85); glows.push([W - 30, H - .5, c, 5, .3, 'ceil']); });
    piece('projector', 'box');
    box(330, H - 9, 172, 344, H - 4, 188, M.trim, 60); K.rodY(337, 180, H - 4, H, .5, M.trim, 4);
    lathe(344.5, 180, [[0, H - 6.5], [1.8, H - 6.5]], 10, M.black, { step: 99 });

    /* ---------------- the shared table for twelve ---------------- */
    piece('shared-table', 'box');
    box(TABLE[0] + .4, 27.8, TABLE[2] + .4, TABLE[1] - .4, 29.8, TABLE[3] - .4, M.c1, 12);
    [[TABLE[0], 27.6, TABLE[2], TABLE[1], 29.9, TABLE[2] + .4], [TABLE[0], 27.6, TABLE[3] - .4, TABLE[1], 29.9, TABLE[3]], [TABLE[0], 27.6, TABLE[2] + .4, TABLE[0] + .4, 29.9, TABLE[3] - .4], [TABLE[1] - .4, 27.6, TABLE[2] + .4, TABLE[1], 29.9, TABLE[3] - .4]].forEach(function (q) { box(q[0], q[1], q[2], q[3], q[4], q[5], M.brushed, 30); });
    [TABLE[0] + 8, (TABLE[0] + TABLE[1]) / 2 - 1, TABLE[1] - 10].forEach(function (x) { box(x, 0, TABLE[2] + 5, x + 1.6, 27.8, TABLE[3] - 5, M.brushed, 30); box(x - 6, 0, TABLE[2] + 5, x + 7.6, 1.2, TABLE[3] - 5, M.brushed, 30); });
    box(TABLE[0] + 40, 29.8, (TABLE[2] + TABLE[3]) / 2 - 3, TABLE[1] - 40, 31.4, (TABLE[2] + TABLE[3]) / 2 + 3, M.black, 30);     // the power rail down the middle
    BX.push([[TABLE[0], 0, TABLE[2]], [TABLE[1], 30, TABLE[3]]]);
    for (var t = 0; t < 6; t++) {
      var tx = TABLE[0] + 15 + t * 30, tw1 = (t % 3 - 1) * .08;
      piece('chair', 'round'); put(tx + (t % 2) * 1.5, TABLE[2] - 10 - (t % 3), tw1, 1, function () { chair(SEAT[t % 4]); });
      piece('chair', 'round'); put(tx - (t % 2) * 1.5, TABLE[3] + 10 + (t % 2), -tw1, -1, function () { chair(SEAT[(t + 1) % 4]); });
      foot(tx, TABLE[2] - 10, 10, .3); foot(tx, TABLE[3] + 10, 10, .3);
      piece('table-things', 'none');
      if (t % 2 === 0) laptop(tx, TABLE[2] + 9, 29.8, 0);
      if (t % 3 === 1) laptop(tx + 4, TABLE[3] - 9, 29.8, PI);
      if (t % 2 === 1) cup(tx - 8, TABLE[2] + 8, 29.8);
      if (t === 2 || t === 4) K.bookStack(tx - 9, 29.8, TABLE[3] - 8, 2, 8, 6, .5 * t);
    }
    piece('table-things', 'none');
    K.vase((TABLE[0] + TABLE[1]) / 2 - 20, (TABLE[2] + TABLE[3]) / 2 + 9, 29.8, 14, 2.6, M.ceramic, 1);
    [[-.4, .3], [.3, -.2], [.1, .5]].forEach(function (q) { tube(function (s) { return [(TABLE[0] + TABLE[1]) / 2 - 20 + q[0] * 10 * s, 41 + 22 * s, (TABLE[2] + TABLE[3]) / 2 + 9 + q[1] * 8 * s * s]; }, .15, 4, 4, M.bark); });
    K.bowl((TABLE[0] + TABLE[1]) / 2 + 26, (TABLE[2] + TABLE[3]) / 2 + 9, 29.8, 5, 2.2, M.sofa);

    /* ---------------- the café bar by the windows ---------------- */
    piece('cafe-bar', 'box');
    box(BAR[0], 0, BAR[2], BAR[1], 4, BAR[3], M.black, 30);
    box(BAR[0], 4, BAR[2], BAR[1], 40, BAR[3], M.c1, 12);
    box(BAR[0] - 1, 3.4, BAR[2] - 1.2, BAR[1] + 1, 4.4, BAR[3] + .4, M.brushed, 24);
    for (var bx = BAR[0] + 4; bx < BAR[1] - 4; bx += 8) box(bx, 6, BAR[2] - .8, bx + 5, 38, BAR[2], M.sofa, 60);   // oxblood fins down its front
    box(BAR[0] - 1, 40, BAR[2] - 4, BAR[1] + 1, 41.4, BAR[3] + 1, M.joinery, 12);
    BX.push([[BAR[0], 0, BAR[2]], [BAR[1], 41, BAR[3]]]);
    piece('bar-things', 'none');
    box(BAR[0] + 6, 41.4, BAR[3] - 14, BAR[0] + 26, 58, BAR[3] - 2, M.metal, 60);                 // the coffee machine
    box(BAR[0] + 8, 46, BAR[3] - 14.2, BAR[0] + 24, 54, BAR[3] - 14, M.black, 60);
    [BAR[0] + 34, BAR[0] + 40, BAR[0] + 46].forEach(function (x) { cup(x, BAR[3] - 8, 41.4); });
    [BAR[1] - 30, BAR[1] - 16].forEach(function (x) { lathe(x, BAR[3] - 8, [[0, 41.4], [4, 41.4], [4.4, 50], [3, 52], [0, 52]], 16, M.clear, { step: 99 }); });
    K.bowl(BAR[0] + 70, BAR[3] - 9, 41.4, 6, 3, M.ceramic);
    for (var bs = 0; bs < 4; bs++) { piece('stool', 'round'); put(BAR[0] + 18 + bs * 28, BAR[2] - 14 - (bs % 2) * 2, (bs % 2 - .5) * .2, 1, function () { stool(M.c3); }); foot(BAR[0] + 18 + bs * 28, BAR[2] - 14, 9, .3); }
    piece('bar-lights', 'none');
    [0, 1, 2].forEach(function (i) {
      var x = BAR[0] + 24 + i * 36, z = BAR[2] + 4, y = 76;
      K.rodY(x, z, y + 9, H, .1, M.black, 3);
      lathe(x, z, [[0, y + 9], [1.2, y + 9], [7.5, y], [7.2, y - .3], [.8, y + 8.4]], 32, i === 1 ? M.accent : M.sofa, { step: 99 });
      lathe(x, z, [[0, y + 1.6], [5.6, y + .6], [0, y + .4]], 16, M.shade, { step: 99 });
      glow(x, y - 6, z, 40, .08);
      spot(x, y, z, 420, .45, .8);
    });
    piece('plant', 'round'); K.bush(571, 345, 0, 9, 20, 48, 15, 45, M.pot); foot(571, 345, 10, .4);
    piece('plant', 'round'); K.palm(232, 346, 11, 24, 86, 10, 46, M.c1); foot(232, 346, 12, .4);
    /* a lounge corner by the windows: a bottle-green velvet sofa, two cognac leather armchairs, a marble drum table, a rug */
    piece('sofa', 'box');
    box(282, 2.4, 322, 382, 4, 348, M.brushed, 24);
    rbox(282, 4, 322, 382, 17, 348, 2.4, M.accent, 30);
    rbox(282, 17, 338, 382, 33, 348, 3, M.accent, 30);
    [282, 376].forEach(function (x) { rbox(x, 4, 322, x + 6, 24, 348, 2.4, M.accent, 30); });
    [[284, 324], [380, 324], [284, 346], [380, 346]].forEach(function (q) { K.rodY(q[0], q[1], 0, 2.4, .5, M.brushed, 8); });
    rbox(296, 17, 336, 312, 30, 340, 3, M.c3, 30); rbox(352, 17, 336, 368, 30, 340, 3, M.linen, 30);
    [[238, 272, 1, .3], [238, 320, 1, -.3]].forEach(function (q) { piece('armchair', 'round'); put(q[0], q[1], q[2], q[3], function () { K.cafeChair('uph', { m: M.c3, frameM: M.brushed, w: 26, d: 24, seat: 16, backH: 30, arms: true }); }); });
    piece('drum-table', 'round');
    lathe(312, 296, [[0, 0], [14, 0], [14, 15], [0, 15]], 40, M.c1, { step: 4 });
    lathe(312, 296, [[0, 15], [16, 15], [16, 16.6], [0, 16.6]], 40, M.stone, { step: 99 });
    piece('drum-things', 'none'); K.shapeVessel(306, 292, 16.6, 1, 12, M.ceramic); K.bookStack(318, 16.6, 300, 3, 9, 7, .4); K.bowl(310, 304, 16.6, 4, 2, M.brushed);
    piece('rug', 'rug'); box(222, 0, 262, 396, .35, 352, M.rug, 8, 'y');
    box(284, 0, 146, 496, .35, 232, M.rug, 8, 'y');
    foot(330, 335, 50, .3); foot(312, 296, 18, .4);

    /* ---------------- the ceiling: warm ivory, a raft of birch fins over the table, linear lights ---------------- */
    piece('ceiling', 'none');
    K.plainCeiling(W, L, H, M.trim);
    group('furn');
    K.fins(TABLE[0] - 20, TABLE[2] - 52, TABLE[1] + 20, TABLE[3] + 52, H, { m: M.wood, dep: 7, th: 1.2, pitch: 8 });
    piece('linear-lights', 'none');
    [TABLE[2] + 8, TABLE[3] - 8].forEach(function (z) {
      [TABLE[0] + 20, TABLE[1] - 20].forEach(function (x) { K.rodY(x, z, 98, H - 8, .1, M.black, 3); });
      box(TABLE[0] + 14, 96, z - 1.5, TABLE[1] - 14, 98, z + 1.5, M.black, 30);
      plane([TABLE[0] + 15, 95.95, z - 1.1], [TABLE[1] - TABLE[0] - 30, 0, 0], [0, 0, 2.2], M.cove, 30);
      for (var x = TABLE[0] + 30; x < TABLE[1] - 20; x += 40) spot(x, 95, z, 260, .4, .8);
      glow((TABLE[0] + TABLE[1]) / 2, 90, z, 90, .06);
    });
    var DL = [[220, 40], [220, 330], [400, 120], [560, 60], [520, 250], [260, 120], [260, 270], [120, 30], [120, 336]];
    K.downlights(DL, H);
    DL.forEach(function (p) { spot(p[0], H - 1, p[1], 1000); glows.push([p[0], H - .5, p[1], 5, .3, 'ceil']); });
    return { rug: [350, 180, 350, 180], glows: glows,
      finish: { sun: .65, sunDir: SUN, ao: .6, lamp: .42, soft: 240, boxes: BX, casters: [], lines: LN, blobs: BL, spots: SP } };
  }

  var spec = {
    id: 'coworking', name: 'Co-working lounge', WALLS: WALLS, size: [W, L], H: H, Hc: H, make: make, styles: STYLES,
    openings: WIN.map(function (w) { return { wall: 'C', u: w, kind: 'window', y: [SILL, WT], cols: 2 }; }).concat([{ wall: 'A', u: DOOR, kind: 'door' }]),
    skirt: {},
    tall: { tallA: 'A', tallB: 'B' },
    through: ['sheer', 'daylight', 'frost'],
    emit: { daylight: [1.7, 1.8, 2.0] },
    softboxes: [
      [[.16, .165, .175], [8, SILL, L - 8], [W - 16, 0, 0], [0, WT - SILL, 0], [0, 0, -1]],
      [[.04, .04, .042], [40, H - 4, 40], [W - 80, 0, 0], [0, 0, L - 80], [0, -1, 0]]
    ].concat(WIN.map(function (w) { return [[1.1, 1.0, .84], [W - w[1] + .5, SILL + .5, L - 6], [w[1] - w[0] - 1, 0, 0], [0, 44, 0], SUN, 80]; })),
    view: {
      exposure: 1.4, balance: [1.0, .99, .975],
      start: { yaw: 214, pitch: 40, mode: 'in' }, centre: [W / 2, 40, L / 2],
      entry: [578, 236], look: [150, 40, 236], eye: 52,
      env: [W / 2, 60, L / 2], rug: [350, 180, 350, 180],
      glows: []
    }
  };

  spec.ui = {
    tab: 'Co-working', title: 'Co-working lounge', single: true,
    blurb: 'A 30 by 50 ft co-working lounge finished as one design: a 21 ft amphitheatre of five deep oxblood velvet steps, strewn with cushions, with a glowing alcove of eight desks beneath; a row of tall arches opposite holding the screen, lockers and shelves; three glass meeting booths, a shared table for twelve, a café bar by the windows and the members’ pigeonholes.',
    strip: [['steps', 1.4], ['paint', 1], ['wood', .8], ['accent', .6], ['floor', .8]],
    parts: [
      { id: 'paint', name: 'Walls', note: 'Warm clay plaster', opts: [['clay', 'Clay limewash', '#bf9a80', { paint: '#bf9a80' }]] },
      { id: 'floor', name: 'Floor', note: 'Warm honed stone', opts: [['oak', 'Smoked oak planks', ['#4a3a2e', '#403227'], { floor: '#4a3a2e', floorB: '#403227', floorKind: 1 }]] },
      { id: 'wood', name: 'Ply', note: 'Birch ply: the tables, the lockers, the fins, the bar', opts: [['birch', 'Birch ply', '#e3cfa8', { wood: '#e3cfa8', woodGrain: .5 }]] },
      { id: 'steps', name: 'The steps', note: 'Five steps in oxblood velvet', opts: [['oxblood', 'Oxblood', ['#3f1117', '#46131a', '#4d161d', '#541920', '#5b1c24'],
        { sofa: '#3f1117', sheen: .9, gloss: 0, feature: '#46131a', featureGrain: 0, drape: '#4d161d', fabric: '#541920', linen: '#5b1c24' }]] },
      { id: 'accent', name: 'Accent', note: 'Bottle green velvet: cushions, chair pads, pulls', opts: [['green', 'Bottle green', '#24402f', { accent: '#24402f' }]] },
      { id: 'light', name: 'Lamp light', note: 'Warm white', opts: [['warm', 'Warm', '#f2d2a2', { light: 'warm' }]] }
    ],
    looks: [
      { id: 'steps', name: 'Colour steps', line: 'An amphitheatre of five deep oxblood velvet steps, bottle-green cushions, bronze handrails and a line of light under every nosing, a glowing alcove of walnut desks beneath it, tall arches lined in oxblood, a walnut table with oxblood and cognac chairs, clay limewash and linen, warm honed stone',
        set: { paint: 'clay', floor: 'oak', wood: 'birch', steps: 'oxblood', accent: 'green', light: 'warm' },
        extra: { trim: '#c4aa86', joinery: '#e9ddd2', ceramic: '#f1ebe3', pot: '#3a2a22', cane: '#e9ddd2', metal: [.04, .04, .04], rough: 3, c1: '#4a2f21', c2: '#b88d70', c3: '#5e321c', brushed: '#8a6a45', stone: '#e4ded4', vein: '#a39a8e', rug: ['#5a2a22', '#3a1a16', '#c9a77a', 0],
          art: ['#bf9a80', '#561b19', '#24402f'], mix: [1.0, .55, .9], night: { day: .03, lamps: 2.4, accent: 2.2 }, dayExposure: .8, exposure: 1.02 } }
    ]
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = spec;
  else (host.Rooms = host.Rooms || {}).coworking = spec;
})(this);
