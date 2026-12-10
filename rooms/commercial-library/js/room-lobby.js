/* The hotel lobby (50 ft by 36 ft, 18 ft ceiling): one finished design, "Pavilion and pool", a grand resort lobby.
   A double-height hall in warm sandstone, dark hardwood, black granite and brass, with one accent, burnt rust.
   In its middle a pavilion: a pitched roof of dark hardwood rafters and shingles on four columns (a sandstone plinth,
   a hardwood shaft, brass collars), oversailing them by 5 ft all round, and under it a still black reflecting pool
   crossed by stone stepping pads, with brass bowls of rust flowers and candles and a drift of lily pads on the water,
   slatted timber lanterns under the eaves. Seen from the door the pads lead across the water to the reception desk
   (stacked sandstone, a black granite top) and the full-height sandstone wall behind, grazed with light top and foot.
   On the north wall a 6 ft deep mezzanine with a brass balustrade and planting trailing over its edge; on the west
   and east walls hardwood pilasters every 6 ft and a rail at the eave line; full-height linen drapery at the south
   windows; an ivory ceiling with a cove of light round its edge. At the west end the lounge: two ivory boucle sofas
   facing over a black granite table, two rust velvet club chairs, a rug, a console with brass lamps and a large
   painting, under a cascade of nine lanterns. Pairs of low cane chairs at the pool's corners. At the east end the
   lifts, the concierge desk and a bar of fluted sandstone with rust leather stools before a mirrored back bar.
   All the furniture and fittings are this room's own; only the shell and small helpers come from the kit.
   After any change here run:  node tools/overlap.js lobby  then  node tools/bake.js lobby 300 pavilion
   World: x west to east, z from the north wall (0) to the entrance (L). */
(function (host) {
  'use strict';
  var PI = Math.PI;
  var W = 600, L = 432, H = 216;
  var STYLES = ['pavilion'];
  var WALLS = {
    A: { len: W, o: [0, 0, 0], U: [1, 0, 0], N: [0, 0, 1] },          // north: the mezzanine and the sandstone wall
    B: { len: L, o: [W, 0, 0], U: [0, 0, 1], N: [-1, 0, 0] },         // east: the lifts and the bar (u = z)
    C: { len: W, o: [W, 0, L], U: [-1, 0, 0], N: [0, 0, -1] },        // south: the entrance (u = W - x)
    D: { len: L, o: [0, 0, L], U: [0, 0, -1], N: [1, 0, 0] }          // west: the lounge (u = L - z)
  };
  var MZ = 60, MY = 120;                                               // the mezzanine: its depth, the underside of its slab
  var STONE = [204, 396];                                              // the full-height sandstone wall, by x
  var COLS = [[192, 144], [408, 144], [192, 336], [408, 336]], CR = 8; // the four columns and their radius
  var ROOF = { x0: 132, x1: 468, z0: 84, z1: 396, eave: 132, ridge: 192 };
  var POOL = [216, 384, 168, 312], PY = 3;                             // the pool and its water level
  var SCREEN = [228, 372], DOOR = [276, 324], WINS = [[60, 180], [420, 540]];
  var LIFTS = [[100, 142], [172, 214]];                                // the two lift doors on wall B, by z
  var BAR = [500, 524, 296, 416];                                      // the bar counter: x0, x1, z0, z1
  var DOWN = [[60, 120], [60, 260], [60, 380], [540, 120], [540, 250], [540, 360], [300, 420], [100, 420], [500, 420]];

  function make(K, style) {
    var M = K.M, box = K.box, rbox = K.rbox, tube = K.tube, lathe = K.lathe, plane = K.plane, surf = K.surf, piece = K.piece, group = K.group, put = K.put, inGroup = K.inGroup, lerp = K.lerp;
    var glows = [];
    var glow = function (x, y, z, r, k, tag) { glows.push([x, y, z, r, k, tag || null]); };
    var frac = function (v) { return v - Math.floor(v); };

    /* ================= seats and tables ================= */
    /* a low pool chair (own frame: centred, facing +z): a dark timber frame, cane sides and back, an ivory seat
       cushion, one rust cushion */
    function poolChair() {
      [-1, 1].forEach(function (sg) {
        var x = sg * 12.5;
        [-11.5, 11.5].forEach(function (z) { rbox(x - 1.2, 0, z - 1.2, x + 1.2, 22, z + 1.2, .4, M.wood, 8); });
        rbox(x - 1.4, 20.6, -12.8, x + 1.4, 22.6, 12.8, .5, M.wood, 8);                         // the arm
        rbox(x - .6, 4, -10.3, x + .6, 20.6, 10.3, .3, M.c2, 8);                               // a cane side
      });
      rbox(-11.3, 5, -12, 11.3, 9, 12, .4, M.wood, 8);                                          // the seat deck
      rbox(-11.3, 9, -12.6, 11.3, 28, -10.6, .5, M.c2, 8);                                      // the cane back
      rbox(-11.8, 27.4, -13, 11.8, 29.2, -10.2, .4, M.wood, 8);
      K.soft(-11, 9, -10.4, 11, 14.5, 11.8, 2, M.fabric, { crown: .5 });
      K.soft(-10.6, 14.2, -10.4, 10.6, 27, -6.8, 2.2, M.fabric, { crown: .4 });
      K.pillow(0, 19, -5.6, 7.5, 6, 2.2, -.3, M.sofa, 0);
    }
    /* a rust velvet club chair (own frame: centred, facing +z): a low timber plinth, a deep seat, a rounded tub back */
    function clubChair() {
      rbox(-13, 0, -13, 13, 4, 13, .5, M.wood, 8);
      K.soft(-13.4, 4, -13, 13.4, 16, 13.6, 3, M.sofa, { crown: .25 });
      K.soft(-11, 15.4, -7, 11, 19.4, 13, 2, M.sofa, { crown: .5 });
      tube(function (s) { var a = lerp(-.2, PI + .2, s); return [12.2 * Math.cos(a), 21.5, -12.2 * Math.sin(a) + 1.4]; }, 6.2, 40, 18, M.sofa);
    }
    /* an ivory boucle sofa (own frame: from x -len/2 to len/2, facing +z): a dark timber plinth, a deep seat, a high
       rounded back and arms, three seat cushions, rust and ivory pillows */
    function sofa(len) {
      var h = len / 2, d = 36;
      rbox(-h + 2, 0, -d / 2 + 2, h - 2, 5, d / 2 - 2, .5, M.wood, 8);
      K.soft(-h, 5, -d / 2, h, 16, d / 2, 3, M.fabric, { crown: .2 });
      K.soft(-h, 15, -d / 2, h, 33, -d / 2 + 9, 3.6, M.fabric, { crown: .4 });
      [-1, 1].forEach(function (sg) { K.soft(sg < 0 ? -h : h - 9, 15, -d / 2 + 8, sg < 0 ? -h + 9 : h, 26, d / 2, 3.4, M.fabric, { crown: .4 }); });
      var n = 3, cw = (len - 18) / n;
      for (var i = 0; i < n; i++) K.soft(-h + 9 + i * cw + .3, 15.6, -d / 2 + 9, -h + 9 + (i + 1) * cw - .3, 21, d / 2 - .5, 2.6, M.fabric, { crown: .6 });
      K.pillow(-h + 18, 25, -d / 2 + 14, 8.5, 7.5, 2.6, -.35, M.sofa, .1);
      K.pillow(h - 18, 25, -d / 2 + 14, 8.5, 7.5, 2.6, -.35, M.sofa, -.1);
      K.pillow(-h + 30, 24.5, -d / 2 + 14.6, 7.5, 6.5, 2.4, -.3, M.fabric, .2);
    }
    /* the lounge's coffee table (own frame): a 5 ft square black granite top with a brass edge on a recessed
       hardwood base, books, a stone bowl, a brass tray with a candle */
    function coffeeTable() {
      rbox(-24, 0, -24, 24, 11, 24, .6, M.wood, 8);
      rbox(-30, 11, -30, 30, 15, 30, .5, M.c1, 8);
      box(-30.25, 12.4, -30.25, 30.25, 13.2, 30.25, M.metal, 30);
      K.reseed(31); K.bookStack(-14, 15, -9, 3, 11, 8, .25);
      K.bowl(12, 9, 15, 7.5, 4, M.stone);
      K.tray(6, -20, 22, -8, 15, M.metal); K.candle(14, -14, 15.35, 3.4, 1.2); glow(14, 19.5, -14, 5, .1);
    }
    /* a 16 in brass drum table with a stone bowl */
    function drumTable(x, z) {
      piece('drum-table', 'round');
      lathe(x, z, [[0, 0], [8, 0], [8, 18], [7.6, 18.4], [0, 18.4]], 28, M.metal, { step: 99 });
      piece('drum-things', 'none');
      K.bowl(x - 1, z + 1, 18.4, 4, 2.2, M.stone);
    }
    /* a slim brass table lamp with a linen shade */
    function tableLamp(x, z, y, h) {
      lathe(x, z, [[0, y], [3.4, y], [3.4, y + .5], [.55, y + 1.3], [.55, y + h], [0, y + h]], 18, M.metal, { step: 99 });
      lathe(x, z, [[6, y + h - 3], [3.8, y + h + 5]], 28, M.shade, { step: 99 });
      glow(x, y + h + 1, z, 10, .12);
    }
    /* a 30 in stone urn (lathe profile, scaled) */
    function urn(x, z, y, s) {
      s = s || 1;
      lathe(x, z, [[0, 0], [9, 0], [9, 2], [6, 4], [6.6, 9], [12.5, 20], [15, 27], [14.4, 30], [12.8, 29.4], [0, 27.6]].map(function (p) { return [p[0] * s, y + p[1] * s]; }), 32, M.stone, { step: 99 });
    }
    /* one of the room's slatted lanterns, hung by a rod from the ceiling, its body from y0 up */
    function hungLantern(x, z, y0) {
      var y1 = y0 + 18;
      K.rodY(x, z, y1, H, .25, M.black, 4);
      lathe(x, z, [[0, y1], [6.5, y1], [6.5, y1 + 1.2], [0, y1 + 1.4]], 16, M.wood, { step: 99 });
      lathe(x, z, [[0, y0 - 1], [6.5, y0 - 1], [6.5, y0], [0, y0]], 16, M.wood, { step: 99 });
      lathe(x, z, [[0, y0 + 1], [4.4, y0 + 1], [4.6, y0 + 9], [4.4, y1 - 1], [0, y1 - 1]], 14, M.shade, { step: 99 });
      for (var k = 0; k < 12; k++) { var a = k / 12 * 2 * PI; box(x + 5.8 * Math.cos(a) - .4, y0, z + 5.8 * Math.sin(a) - .4, x + 5.8 * Math.cos(a) + .4, y1, z + 5.8 * Math.sin(a) + .4, M.wood, 24); }
      glow(x, y0 + 9, z, 18, .22);
    }

    /* ================= the pavilion ================= */
    /* the columns: a sandstone plinth 22 in square, a dark hardwood shaft, brass collars at the plinth and under the beam */
    function columns() {
      COLS.forEach(function (c) {
        piece('column', 'box');
        rbox(c[0] - 11, 0, c[1] - 11, c[0] + 11, 28, c[1] + 11, .6, M.stone, 8);
        rbox(c[0] - 12, 28, c[1] - 12, c[0] + 12, 30, c[1] + 12, .5, M.stone, 8);
        lathe(c[0], c[1], [[0, 30], [CR, 30], [CR, 146], [CR + 1.5, 147], [0, 147]], 24, M.wood, { step: 99 });
        [[30, 33.5], [137, 140.5]].forEach(function (q) { lathe(c[0], c[1], [[0, q[0]], [CR + 1.1, q[0]], [CR + 1.4, (q[0] + q[1]) / 2], [CR + 1.1, q[1]], [0, q[1]]], 28, M.metal, { step: 99 }); });
        /* an uplight in the plinth's face toward the pool */
        var sx = c[0] < 300 ? 1 : -1;
        plane([c[0] + sx * 11.05, 22, c[1] - 3], [0, 0, 6], [0, 2, 0], M.led, 8);
        glow(c[0] + sx * 12, 60, c[1], 30, .08);
      });
    }
    function roof() {
      var R = ROOF, zm = (R.z0 + R.z1) / 2, run = zm - R.z0, rise = R.ridge - R.eave, sl = Math.hypot(run, rise), th = 4;
      piece('roof', 'none');
      /* the beams: along x on the two column lines, across z at the two ends, a ridge beam */
      var by = 147;
      [COLS[0][1], COLS[2][1]].forEach(function (z) { box(R.x0 + 10, by, z - 4, R.x1 - 10, by + 9, z + 4, M.wood, 12); });
      [COLS[0][0], COLS[1][0]].forEach(function (x) { box(x - 4, by - 9, COLS[0][1] - 4, x + 4, by, COLS[2][1] + 4, M.wood, 12); });
      box(R.x0 - 2, R.ridge - 8, zm - 3.5, R.x1 + 2, R.ridge + 1, zm + 3.5, M.wood, 12);
      /* a king post and two struts on each column line's middle, at each end of the ridge */
      [COLS[0][0], COLS[1][0]].forEach(function (x) {
        box(x - 3, by, zm - 3, x + 3, R.ridge - 8, zm + 3, M.wood, 12);
      });
      /* each slope: shingles on top in courses, boards beneath, rafters under the boards, a fascia at the eave */
      [-1, 1].forEach(function (sg) {
        var ze = sg < 0 ? R.z0 : R.z1, rows = 26, T = [];
        for (var k = 0; k < rows; k++) T.push(k / rows, (k + .97) / rows);
        var at = function (s, t, up) { return [lerp(R.x0, R.x1, s), lerp(R.eave, R.ridge, t) + up, lerp(ze, zm, t)]; };
        surf(K.range(56), T, function (s, t) { return at(s, t, th + 1.1 * (1 - frac(t * rows + 1e-6))); }, M.bark, { out: function () { return [0, 1, -sg * .4]; } });
        surf(K.range(56), [0, 1], function (s, t) { return at(s, t, 0); }, M.wood, { out: function () { return [0, -1, sg * .4]; } });
        [0, 1].forEach(function (e) {                                                      // the gable edges: barge boards
          var x = e ? R.x1 : R.x0;
          surf([0, 1], [0, 1], function (s, t) { var p = at(e, s, 0); return [x, p[1] + t * (th + 1.2), p[2]]; }, M.wood, { out: function () { return [e ? 1 : -1, 0, 0]; } });
        });
        surf(K.range(56), [0, 1], function (s, t) { var p = at(s, 0, 0); return [p[0], p[1] - 3 + t * (th + 4), p[2] + sg * .01]; }, M.wood, { out: function () { return [0, 0, sg]; } });
        /* the rafters */
        for (var x = R.x0 + 6; x < R.x1 - 2; x += 24) {
          var dz = (zm - ze) / sl, dy = rise / sl;
          K.nest(K.frameOf([x, R.eave, ze], sg < 0 ? [1, 0, 0] : [-1, 0, 0], sg < 0 ? [0, dz, -dy] : [0, -dz, dy], [0, dy, dz]), function () {
            box(-1.6, -6.5, -2, 1.6, 0, sl - 3, M.wood, 24);
          });
        }
      });
      /* the lanterns hang from the rafters under the eaves */
      piece('lanterns', 'none');
      [R.z0 + 18, R.z1 - 18].forEach(function (z) {
        for (var x = R.x0 + 30; x < R.x1 - 20; x += 69) lantern(x, z, R.eave + 18 * rise / run - 6.5);
      });
    }
    /* a slatted timber lantern: a glowing paper core in a cage of slats, hung on a rod */
    function lantern(x, z, top) {
      var y1 = top - 14, y0 = y1 - 18;
      K.rodY(x, z, y1, top, .25, M.black, 4);
      lathe(x, z, [[0, y1], [6.5, y1], [6.5, y1 + 1.2], [0, y1 + 1.4]], 16, M.wood, { step: 99 });
      lathe(x, z, [[0, y0 - 1], [6.5, y0 - 1], [6.5, y0], [0, y0]], 16, M.wood, { step: 99 });
      lathe(x, z, [[0, y0 + 1], [4.4, y0 + 1], [4.6, y0 + 9], [4.4, y1 - 1], [0, y1 - 1]], 14, M.shade, { step: 99 });
      for (var k = 0; k < 12; k++) { var a = k / 12 * 2 * PI; box(x + 5.8 * Math.cos(a) - .4, y0, z + 5.8 * Math.sin(a) - .4, x + 5.8 * Math.cos(a) + .4, y1, z + 5.8 * Math.sin(a) + .4, M.wood, 24); }
      glow(x, y0 + 9, z, 16, .2);
    }
    /* the pool: a sandstone curb, a 12 in black granite band round it, the black lining under still water, a line of
       stepping pads, three brass bowls of rust flowers and candles standing in the water, a drift of lily pads */
    function pool() {
      var x0 = POOL[0], x1 = POOL[1], z0 = POOL[2], z1 = POOL[3], c = 8, b = 12;
      piece('pool-band', 'none');
      [[x0 - c - b, z0 - c - b, x1 + c + b, z0 - c], [x0 - c - b, z1 + c, x1 + c + b, z1 + c + b], [x0 - c - b, z0 - c, x0 - c, z1 + c], [x1 + c, z0 - c, x1 + c + b, z1 + c]].forEach(function (q) { box(q[0], 0, q[1], q[2], .25, q[3], M.c1, 12); });
      piece('pool');
      [[x0 - c, z0 - c, x1 + c, z0], [x0 - c, z1, x1 + c, z1 + c], [x0 - c, z0, x0, z1], [x1, z0, x1 + c, z1]].forEach(function (q) { rbox(q[0], 0, q[1], q[2], PY + 1.5, q[3], .5, M.stone, 8); });
      box(x0, 0, z0, x1, .4, z1, M.black, 12);
      /* a thin warm line of light under the stone rim, all round the water */
      [[x0, z0, x0 + .4, z1], [x1 - .4, z0, x1, z1], [x0, z0, x1, z0 + .4], [x0, z1 - .4, x1, z1]].forEach(function (q) { box(q[0], PY + .3, q[1], q[2], PY + 1.1, q[3], M.led, 30); });
      inGroup('mirror', function () { plane([x0, PY, z0], [0, 0, z1 - z0], [x1 - x0, 0, 0], M.mirror, 8); });
      piece('pads', 'none');
      var px = (x0 + x1) / 2;
      for (var z = z0 + 12; z < z1 - 8; z += 27) rbox(px - 11, 0, z, px + 11, PY + 2.2, z + 17, .6, M.stone, 8);
      piece('pool-bowls', 'none');
      K.reseed(17);
      [[258, 204, 12], [343, 246, 9], [262, 284, 7]].forEach(function (q) {
        var x = q[0], zz = q[1], r = q[2], y = PY + 5;
        lathe(x, zz, [[0, 0], [r * .3, 0], [r * .3, y - 1], [r * .45, y], [0, y]], 18, M.metal, { step: 99 });
        lathe(x, zz, [[0, y], [r * .4, y], [r * .8, y + r * .25], [r, y + r * .42], [r * .94, y + r * .44], [r * .74, y + r * .3], [0, y + r * .24]], 32, M.metal, { step: 99 });
        for (var k = 0; k < Math.round(r * .9); k++) {
          var a = K.rnd() * 2 * PI, d = K.rnd() * r * .55;
          K.orb(x + d * Math.cos(a), y + r * .36 + K.rnd() * .8, zz + d * Math.sin(a), 1.4 + K.rnd() * .7, M.accent, 8, .7);
        }
        K.candle(x + r * .2, zz - r * .2, y + r * .3, 3, 1.1); glow(x + r * .2, y + r * .3 + 4, zz - r * .2, 10, .1);
      });
      piece('lily-pads', 'none');
      [[236, 190, 7], [246, 214, 5.5], [356, 196, 8], [366, 222, 5.5], [238, 300, 6.5], [362, 292, 7], [350, 302, 5]].forEach(function (q) {
        lathe(q[0], q[1], [[0, PY + .05], [q[2], PY + .05], [q[2], PY + .35], [0, PY + .4]], 18, M.sanitary, { step: 99 });
      });
    }

    /* ================= the north side: mezzanine, stone wall, reception ================= */
    /* the mezzanine: its hardwood slab edge, a balustrade of brass balusters under a timber handrail, a stone trough
       of trailing green along its edge */
    function mezzanine() {
      piece('mezzanine', 'none');
      [[0, STONE[0] - 6], [STONE[1] + 6, W]].forEach(function (q) {
        box(q[0], MY, 0, q[1], MY + 12, MZ, M.wood, 12);
        plane([q[0], MY - .02, 0], [q[1] - q[0], 0, 0], [0, 0, MZ], M.trim, 8);
        for (var x = q[0] + 3; x < q[1] - 1; x += 5) K.rodY(x, MZ - 2, MY + 12, MY + 50, .45, M.metal, 6);
        box(q[0], MY + 46, MZ - 2.6, q[1], MY + 47, MZ - 1.4, M.metal, 24);
        rbox(q[0], MY + 50, MZ - 4.5, q[1], MY + 53.5, MZ + .5, .6, M.wood, 24);
        rbox(q[0] + 4, MY + 12, MZ - 18, q[1] - 4, MY + 26, MZ - 6, .5, M.stone, 8);         // the planting trough
        for (x = q[0] + 14; x < q[1] - 10; x += 22) K.trailer(x, MZ - 12, MY + 22, 34 + 10 * ((x * 7) % 3), Math.round(x), M.stone);
        for (x = q[0] + 30; x < q[1] - 10; x += 60) lathe(x, MZ / 2, [[0, MY - .6], [2.6, MY - .6], [2.6, MY], [0, MY]], 12, M.downlight, { step: 99 });
      });
    }
    /* a 7 ft bronze floor lamp with a drum shade */
    function floorLamp(x, z) {
      piece('floor-lamp', 'round');
      lathe(x, z, [[0, 0], [7, 0], [7, 1.2], [1.2, 2.4], [.7, 3], [.7, 70], [0, 70]], 24, M.c4, { step: 99 });
      lathe(x, z, [[9, 70], [9, 84]], 32, M.shade, { step: 99 });
      lathe(x, z, [[0, 83.6], [9, 83.6]], 32, M.shade, { step: 99 });
      glow(x, 77, z, 22, .16);
    }
    function reception() {
      var x0 = 204, x1 = 396, z0 = 74, d = 30, h = 42;
      piece('reception');
      K.reseed(9);
      for (var y = 0, k = 0; y < h - 3; y += 6.2, k++) {
        var off = (k % 2 ? 1.2 : -.4) + K.rnd() * .5;
        rbox(x0 + 2 - off, y, z0 + 2 - off * .5, x1 - 2 + off, Math.min(y + 6.2, h - 3), z0 + d - 2 + off, .6, M.stone, 8);
      }
      rbox(x0 - 3, h - 3, z0 - 1, x1 + 3, h, z0 + d + 3, .5, M.c1, 8);                    // a black granite top
      box(x0 - 3.2, h - 2.4, z0 + d + 3, x1 + 3.2, h - 1.6, z0 + d + 3.25, M.metal, 30);   // its brass edge
      piece('reception-things', 'none');
      [x0 + 40, (x0 + x1) / 2, x1 - 40].forEach(function (x) { tableLamp(x, z0 + 9, h, 14); });
      /* a 4 ft arrangement of branches in a stone urn at the west end; a bell and a leather blotter */
      lathe(x0 + 16, z0 + 14, [[0, h], [4, h], [4.4, h + 1.2], [3, h + 3], [6, h + 10], [7, h + 17], [6.2, h + 18], [0, h + 17]], 28, M.stone, { step: 99 });
      K.reseed(5); K.stems(x0 + 16, z0 + 14, h + 17, 40, 11);
      lathe(x1 - 18, z0 + 20, [[0, h], [2, h], [2, h + .4], [.2, h + 1], [1.8, h + 2.2], [1.6, h + 3.4], [0, h + 3.6]], 14, M.metal, { step: 99 });
      rbox((x0 + x1) / 2 + 22, h, z0 + 16, (x0 + x1) / 2 + 42, h + .4, z0 + 26, .2, M.sofa, 30);
      glow((x0 + x1) / 2, MY - 2, MZ / 2, 30, .04);
    }
    /* light grazing the sandstone wall: a lit slot in the floor at its foot, a lit strip in the ceiling at its head */
    function wallGraze() {
      piece('graze', 'none');
      box(STONE[0], 0, 2.4, STONE[1], .1, 8.4, M.led, 12);
      plane([STONE[0], H - .4, 3], [STONE[1] - STONE[0], 0, 0], [0, 0, 6], M.led, 12);
      for (var x = STONE[0] + 24; x < STONE[1]; x += 48) { glow(x, 30, 8, 34, .22); glow(x, H - 20, 8, 34, .18); }
    }

    /* ================= the south side: bell desk, trolley, the urns by the door ================= */
    function bellDesk() {
      piece('bell-desk');
      rbox(150, 0, 392, 206, 38, 414, .6, M.wood, 8); rbox(148, 38, 390, 208, 41, 416, .5, M.c1, 8);
      box(147.8, 38.6, 389.8, 208.2, 39.4, 390, M.metal, 30);
      piece('bell-things', 'none');
      lathe(196, 404, [[0, 41], [2, 41], [2, 41.4], [.2, 42], [1.8, 43.2], [1.6, 44.4], [0, 44.6]], 12, M.metal, { step: 99 });
      rbox(166, 41, 398, 180, 41.3, 406, .2, M.sofa, 30);
      tableLamp(158, 404, 41, 14);
    }
    function trolley() {
      piece('trolley');
      put(78, 398, .3, 1, function () {
        rbox(-20, 6, -12, 20, 8, 12, .5, M.wood, 8);
        [[-17, -9], [17, -9], [-17, 9], [17, 9]].forEach(function (q) { K.nest(K.frameOf([q[0], 3, q[1]], [0, 0, 1], [0, 1, 0], [-1, 0, 0]), function () { lathe(0, 0, [[0, -1], [3, -1], [3, 1], [0, 1]], 12, M.black, { step: 99 }); }); });
        [-18.5, 18.5].forEach(function (x) {
          K.rodY(x, -10, 8, 66, .6, M.metal, 8); K.rodY(x, 10, 8, 66, .6, M.metal, 8);
          tube(function (s) { var a = PI * s; return [x, 66 + 6 * Math.sin(a), -10 * Math.cos(a)]; }, .6, 12, 8, M.metal);
        });
        K.rodX(-18.5, 18.5, 66, 0, .6, M.metal, 8); K.rodX(-18.5, 18.5, 70, 0, .6, M.metal, 8);
        piece('luggage', 'none');
        rbox(-16, 8, -10, 6, 32, 1, 1.4, M.c3, 8); rbox(-14, 32, -8, 4, 35, -1, .8, M.black, 8);
        rbox(8, 8, -9, 17, 22, 9, 1.2, M.sofa, 8);
        rbox(-15, 8, 2, 4, 15, 10, 1.4, M.c4, 8);
      });
    }
    /* a 30 in stone urn of tall branches or a big plant */
    function urnOf(x, z, kind, sd) {
      piece('urn', 'round');
      urn(x, z, 0, 1);
      piece('urn-green', 'none');
      K.reseed(sd);
      if (kind === 'branch') K.stems(x, z, 27, 84, 13);
      else K.palm(x, z, .1, 27.6, 96, 11, sd, M.stone);
    }

    /* ================= the east side: lifts, concierge, bar ================= */
    function concierge() {
      piece('concierge');
      put(510, 252, -1, 0, function () {
        rbox(-22, 0, -10, 22, 40, 10, .6, M.wood, 8); rbox(-24, 40, -12, 24, 42.5, 12, .5, M.c1, 8);
        box(-24.2, 40.6, 12, 24.2, 41.4, 12.25, M.metal, 30);
        piece('concierge-things', 'none');
        tableLamp(14, -4, 42.5, 14);
        rbox(-12, 42.5, -2, 0, 43, 6, .2, M.sofa, 30);
      });
      piece('concierge-chair', 'round'); put(536, 252, -1, 0, function () { K.rodY(0, 0, 0, 18, 1.2, M.metal, 8); lathe(0, 0, [[0, 0], [9, 0], [9, .8], [0, 1]], 18, M.metal, { step: 99 }); K.soft(-9, 18, -9, 9, 22, 9, 2.4, M.sofa, {}); });
    }
    function bar() {
      var x0 = BAR[0], x1 = BAR[1], z0 = BAR[2], z1 = BAR[3];
      piece('portal');
      box(470, 0, z0 - 20, 480, 144, z0 - 10, M.wood, 12);
      box(470, 144, z0 - 20, 480, 156, L - 4, M.wood, 12);
      piece('bar-counter');
      rbox(x0 + 1, 0, z0 + 1, x1, 38, z1 - 1, .4, M.stone, 8);
      for (var z = z0 + 2.4; z < z1 - 1.5; z += 2.6) K.rodY(x0 + 1, z, 0, 37, 1.05, M.stone, 8);   // the fluted front
      [[x0 + .5, z0 + 2.4, x1, z0 + .2], [x0 + .5, z1 - .2, x1, z1 - 2.4]].forEach(function (q) { box(q[0], 0, Math.min(q[1], q[3]), q[2], 37, Math.max(q[1], q[3]), M.stone, 8); });
      rbox(x0 - 4, 38, z0 - 2, x1 + 1, 41.5, z1 + 2, .5, M.c1, 8);
      box(x0 - 4.2, 38.8, z0 - 2, x0 - 4, 40.6, z1 + 2, M.metal, 30);
      K.rodZ(x0 - 7, 8, z0 + 4, z1 - 4, .9, M.metal, 8);                                     // the foot rail
      [z0 + 4, z1 - 4].forEach(function (z) { box(x0 - 7, 0, z - .6, x0 - 1, 8.6, z + .6, M.metal, 12); });
      piece('bar-things', 'none');
      inGroup('clear', function () { [z0 + 30, z0 + 70].forEach(function (z) { K.glassCup(x0 + 4, z, 41.5, 4, 1.6); }); });
      K.bowl(x0 + 10, z0 + 50, 41.5, 6, 3.4, M.metal);
      for (var k = 0; k < 6; k++) (function (z) {
        piece('bar-stool', 'round');
        put(x0 - 16, z, 1, 0, function () {
          lathe(0, 0, [[0, 0], [8, 0], [8, .8], [0, 1]], 18, M.metal, { step: 99 });
          K.rodY(0, 0, 0, 27, 1.1, M.metal, 8);
          tube(function (s) { var a = 2 * PI * s; return [6.8 * Math.cos(a), 11, 6.8 * Math.sin(a)]; }, .45, 24, 6, M.metal);
          lathe(0, 0, [[0, 26.5], [6.5, 26.5], [7.5, 28], [7.6, 30], [7, 31], [0, 31.4]], 24, M.sofa, { step: 99 });
          K.soft(-7, 30.4, -8.6, 7, 37, -5.6, 1.6, M.sofa, { crown: .4 });
        });
      })(z0 + 10 + k * 20);
      /* two lanterns over the counter */
      piece('bar-lanterns', 'none');
      [z0 + 34, z1 - 34].forEach(function (z) { hungLantern(x0 + 6, z, 84); });
    }
    /* the back bar on wall B (wall axes): a hardwood portal to 12 ft round a bronze mirror back, three brass-edged
       shelves of bottles, a low cupboard */
    function backBar(u0, u1) {
      rbox(u0, 0, 0, u1, 36, 18, .5, M.wood, 8);
      rbox(u0 - 1, 36, 0, u1 + 1, 38, 19, .4, M.c1, 8);
      plane([u0 + 4, 44, .3], [u1 - u0 - 8, 0, 0], [0, 92, 0], M.c4, 6);
      [[u0 - 10, u0], [u1, u1 + 10]].forEach(function (q) { rbox(q[0], 0, 0, q[1], 144, 6, .6, M.wood, 8); });
      rbox(u0 - 12, 136, 0, u1 + 12, 146, 8, .6, M.wood, 8);
      [62, 86, 110].forEach(function (y, r) {
        box(u0 + 2, y - 1.4, 0, u1 - 2, y, 10, M.wood, 12);
        box(u0 + 2, y - 1.4, 10, u1 - 2, y, 10.3, M.metal, 30);
        plane([u0 + 4, y - 1.5, 7], [u1 - u0 - 8, 0, 0], [0, 0, 1.2], M.led, 8);
        for (var u = u0 + 6, k = 0; u < u1 - 5; u += 3.5, k++) {
          var h = 9 + (k * 7 % 5), m = [M.c4, M.black, M.sofa, M.c3, M.clear][(k + r) % 5];
          var P = [[0, y], [1.4, y], [1.4, y + h * .65], [.5, y + h * .8], [.5, y + h], [0, y + h]];
          var draw = function () { lathe(u, 5, P, 7, m, { step: 99 }); };
          if (m === M.clear) inGroup('clear', draw); else draw();
        }
      });
      plane([u0 + 4, 131, 6], [u1 - u0 - 8, 0, 0], [0, 0, 1.4], M.led, 8);
    }
    /* a lift door in a hardwood surround (wall axes) */
    function liftDoor(u0, u1) {
      var h = 96;
      rbox(u0 - 8, 0, 0, u1 + 8, h + 10, 2.4, .5, M.wood, 8);
      plane([u0, 0, 2.45], [(u1 - u0) / 2 - .2, 0, 0], [0, h, 0], M.c4, 8);
      plane([(u0 + u1) / 2 + .2, 0, 2.45], [(u1 - u0) / 2 - .2, 0, 0], [0, h, 0], M.c4, 8);
      box((u0 + u1) / 2 - .2, 0, 2.3, (u0 + u1) / 2 + .2, h, 2.5, M.black, 24);
      rbox(u1 + 10, 40, 0, u1 + 14, 48, .8, .3, M.metal, 8); K.orb(u1 + 12, 44, .9, .5, M.bulb, 6);
    }

    /* ================= walls ================= */
    /* a tall window (wall axes): deep blue-lit glass in a slim dark frame with one transom */
    function tallWindow(u0, u1, y0, y1) {
      plane([u0, y0, .12], [u1 - u0, 0, 0], [0, y1 - y0, 0], M.daylight, 8);
      var f = 2.4, bar = function (ua, ya, ub, yb) { box(ua, ya, 0, ub, yb, 3, M.black, 40); };
      bar(u0 - f, y0 - f, u1 + f, y0); bar(u0 - f, y1, u1 + f, y1 + f); bar(u0 - f, y0, u0, y1); bar(u1, y0, u1 + f, y1);
      bar((u0 + u1) / 2 - f / 2, y0, (u0 + u1) / 2 + f / 2, y1); bar(u0, y1 - 40, u1, y1 - 40 + f);
      rbox(u0 - 6, y0 - 6, 0, u1 + 6, y0 - f, 6, .5, M.stone, 8);
    }
    /* hardwood pilasters (5 in wide, 2 in proud) at the given u, full height, and a timber rail at 11 ft between u0 and u1 */
    function pilasters(us, rails) {
      us.forEach(function (u) { box(u - 2.5, 0, 0, u + 2.5, H, 2, M.wood, 12); });
      rails.forEach(function (q) { rbox(q[0], 130, 0, q[1], 134, 2.6, .4, M.wood, 12); });
    }
    /* full-height linen drapery on a brass rod (wall axes) */
    function drapes(u0, u1, ph) {
      K.drape(u0, u1, .5, 206, Math.max(2, Math.round((u1 - u0) / 9)), ph, 6, M.drape);
    }
    var T = {
      A: function () {
        K.reseed(3);
        for (var y = 0, k = 0; y < H - .5; y += 14, k++) {
          var off = K.rnd() * 30;
          for (var u = STONE[0] - off; u < STONE[1]; u += 44) {
            var a = Math.max(STONE[0], u), b = Math.min(STONE[1], u + 43.6);
            if (b - a > 1) box(a, y + .2, 0, b, Math.min(H, y + 13.8), 2.2 + K.rnd() * .6, M.stone, 12);
          }
        }
        [[STONE[0] - 6, STONE[0]], [STONE[1], STONE[1] + 6]].forEach(function (q) { box(q[0], 0, 0, q[1], H, 4, M.wood, 24); });
        [[0, STONE[0] - 6], [STONE[1] + 6, W]].forEach(function (q) { for (var u = q[0]; u < q[1] - 1; u += 8) box(u + .2, 0, 0, Math.min(u + 7.8, q[1]), MY, 1, M.wood, 24); });
      },
      B: function () {
        LIFTS.forEach(function (q) { liftDoor(q[0], q[1]); });
        pilasters([72, 250], [[MZ, BAR[2] - 6]]);
      },
      C: function () {
        K.shopfront(W - SCREEN[1], W - SCREEN[0], 144, { door: [W - DOOR[1], W - DOOR[0]], transom: 100, m: M.black, riser: 0, pane: 72 });
        WINS.forEach(function (q) { tallWindow(W - q[1], W - q[0], 24, 186); });
        /* the brass rod at the head of the drapery, the full width */
        K.rodX(8, W - 8, 208, 7, .8, M.metal, 8);
        [[W - WINS[1][1] - 34, W - WINS[1][1] + 4, .3], [W - WINS[1][0] - 4, W - WINS[1][0] + 34, 1.7],
         [W - SCREEN[1] - 30, W - SCREEN[1] + 2, 2.9], [W - SCREEN[0] - 2, W - SCREEN[0] + 30, .9],
         [W - WINS[0][1] - 34, W - WINS[0][1] + 4, 2.2], [W - WINS[0][0] - 4, W - WINS[0][0] + 34, 1.3]].forEach(function (q) { drapes(q[0], q[1], q[2]); });
      },
      D: function () {
        pilasters([72, 144, 288, 360], [[0, L - MZ]]);
      }
    };
    K.walls(spec, function (k) { piece('wall', 'none'); T[k](); }, { skirt: {}, step: 6 });

    /* ================= floor and furniture ================= */
    K.floor(W, L, 6);
    group('furn');
    columns(); roof(); pool();
    /* low cane chairs in pairs at the pool's sides, a brass drum table between each pair */
    [[166, 1], [434, -1]].forEach(function (q) {
      [[174, 224, 199], [256, 306, 281]].forEach(function (p) {
        [p[0], p[1]].forEach(function (z) { piece('pool-chair', 'box'); put(q[0], z, q[1], 0, poolChair); });
        drumTable(q[0] - q[1] * 2, p[2]);
      });
    });
    /* the lounge: one grand group at the west end */
    var LX = 64, LZ = 216;
    piece('rug', 'none');
    box(LX - 60, 0, LZ - 96, LX + 60, .35, LZ + 96, M.stone, 12);
    box(LX - 52, .35, LZ - 88, LX + 52, .6, LZ + 88, M.c3, 12);
    piece('sofa', 'box'); put(LX, LZ - 66, 0, 1, function () { sofa(108); });
    piece('sofa', 'box'); put(LX, LZ + 66, 0, -1, function () { sofa(108); });
    piece('coffee-table', 'box'); put(LX, LZ, 0, 1, coffeeTable);
    [LZ - 29, LZ + 29].forEach(function (z, i) { piece('club-chair', 'box'); put(LX + 52, z, -1, i ? -.25 : .25, clubChair); });
    drumTable(LX + 56, LZ);
    /* against the west wall: a console with two brass lamps, books and a bowl; above it a large painting */
    piece('console', 'box');
    rbox(2, 0, LZ - 42, 18, 3, LZ + 42, .4, M.wood, 8);
    [[2, LZ - 42], [2, LZ + 38]].forEach(function (q) { box(q[0] + 1, 3, q[1], q[0] + 15, 29, q[1] + 4, M.wood, 8); });
    rbox(1, 29, LZ - 43, 19, 32, LZ + 43, .5, M.wood, 8);
    box(19, 29.6, LZ - 43, 19.25, 31.4, LZ + 43, M.metal, 30);
    piece('console-things', 'none');
    [LZ - 30, LZ + 30].forEach(function (z) { tableLamp(10, z, 32, 20); });
    K.reseed(41); K.bookStack(10, 32, LZ - 8, 3, 9, 12, 1.57); K.bowl(10, LZ + 10, 32, 5, 3, M.stone);
    K.reseed(42); K.bookStack(10, 3, LZ - 14, 4, 10, 12, 1.57);
    piece('lounge-art', 'none');
    K.within(K.wallFrame(WALLS.D), function () {
      K.picture(L - LZ - 36, 56, L - LZ + 36, 116, 3, M.wood, 0);
      K.rodX(L - LZ - 20, L - LZ + 20, 120, 4, .9, M.metal, 10);
      [L - LZ - 20, L - LZ + 20].forEach(function (u) { K.rodZ(u, 120, 0, 4, .5, M.metal, 6); });
      plane([L - LZ - 18, 119, 4.95], [36, 0, 0], [0, 0, -1.2], M.led, 8);
    });
    glow(10, 90, LZ, 40, .1);
    /* the cascade: nine lanterns in a spiral, from 15 ft down to 8.5 ft */
    piece('cascade', 'none');
    for (var i = 0; i < 9; i++) { var a = i * 2.4, rr = 8 + i * 3.4; hungLantern(LX + rr * Math.cos(a), LZ + rr * Math.sin(a), lerp(160, 102, i / 8)); }
    mezzanine(); reception(); wallGraze();
    floorLamp(186, 30); floorLamp(414, 30);
    bellDesk(); trolley();
    concierge(); bar();
    piece('back-bar'); K.within(K.wallFrame(WALLS.B), function () { backBar(BAR[2] + 6, BAR[3] - 6); });
    [[30, 36]].forEach(function (q) { piece('planter', 'round'); urn(q[0], q[1], 0, 1); piece('planter-green', 'none'); K.palm(q[0], q[1], .1, 27.6, 96, 9, q[0], M.stone); });
    /* the urns: a pair of branches either side of the way in, big plants at the pavilion's outer corners */
    urnOf(252, 384, 'branch', 61); urnOf(348, 384, 'branch', 62);
    urnOf(140, 96, 'palm', 63); urnOf(460, 96, 'palm', 64); urnOf(130, 376, 'palm', 65); urnOf(448, 376, 'palm', 66);

    /* ================= ceiling ================= */
    piece('ceiling', 'none');
    var CV = 8, CW = 3;
    K.flatCeiling(W, L, H, DOWN, [[CV, CV, W - CV, CV + CW], [CV, L - CV - CW, W - CV, L - CV], [CV, CV + CW, CV + CW, L - CV - CW], [W - CV - CW, CV + CW, W - CV, L - CV - CW]], { step: 8 });
    DOWN.forEach(function (p) { glows.push([p[0], H - .5, p[1], 6, .08, 'ceil']); });
    return { rug: [W / 2, L / 2, W / 2, L / 2], glows: glows, mirror: MIRROR,
      finish: { sun: .9, sunDir: [.15, -.55, -1], ao: .5, lamp: .42, soft: 240, boxes: [], casters: [], lines: [], blobs: [], spots: [], nightFill: .04 } };
  }

  var PCX = (POOL[0] + POOL[1]) / 2, PCZ = (POOL[2] + POOL[3]) / 2;
  var MIRROR = { p: [PCX, PY, PCZ], n: [0, 1, 0], gap: 6, pts: [[POOL[0], PY, POOL[2]], [POOL[1], PY, POOL[2]], [POOL[0], PY, POOL[3]], [POOL[1], PY, POOL[3]], [PCX, PY, PCZ]] };
  var spec = {
    id: 'lobby', name: 'Hotel lobby', WALLS: WALLS, size: [W, L], H: H, Hc: H, make: make, styles: STYLES,
    openings: [
      { wall: 'C', u: [W - SCREEN[1], W - DOOR[1]], kind: 'window' }, { wall: 'C', u: [W - DOOR[0], W - SCREEN[0]], kind: 'window' },
      { wall: 'C', u: [W - DOOR[1], W - DOOR[0]], kind: 'door' },
      { wall: 'C', u: [W - WINS[1][1], W - WINS[1][0]], kind: 'window', y: [24, 186], cols: 2 }, { wall: 'C', u: [W - WINS[0][1], W - WINS[0][0]], kind: 'window', y: [24, 186], cols: 2 }],
    skirt: {},
    through: ['sheer', 'daylight', 'frost'],
    emit: { daylight: [2.2, 2.45, 2.85] },
    softboxes: [
      [[.4, .41, .44], [40, 20, L - 8], [W - 80, 0, 0], [0, 170, 0], [0, 0, -1]],
      [[.12, .12, .125], [40, H - 3, 40], [W - 80, 0, 0], [0, 0, L - 80], [0, -1, 0]]
    ],
    view: {
      exposure: 1.3, balance: [1.0, .985, .96],
      start: { yaw: 0, pitch: 36, mode: 'in' }, eye: 52, centre: [W / 2, 40, L / 2],
      entry: [300, 408], look: [300, 64, 200],
      env: [W / 2, 80, L / 2], rug: [W / 2, L / 2, W / 2, L / 2],
      mirror: MIRROR, pool: 1.2,
      glows: []
    }
  };

  spec.ui = {
    tab: 'Hotel lobby', title: 'Hotel lobby', single: true,
    blurb: 'A 50 by 36 ft double-height resort lobby in sandstone, dark hardwood, black granite and brass: a pitched hardwood pavilion on four columns over a still black pool with stepping pads, brass bowls of flowers and lily pads, slatted lanterns under its eaves and a cascade of lanterns over the lounge, a sandstone reception before a full-height grazed sandstone wall, ivory sofas and rust velvet chairs, the lift lobby and a fluted stone bar.',
    strip: [['floor', 1.4], ['wood', 1], ['stone', .8], ['seats', .8], ['fittings', .5]],
    parts: [
      { id: 'paint', name: 'Walls', note: 'Warm sand limewash between hardwood pilasters', opts: [['lime', 'Warm sand limewash', '#bda57f', { paint: '#bda57f' }]] },
      { id: 'wood', name: 'Hardwood', note: 'The roof, the columns, the pilasters, the mezzanine edge', opts: [['dark', 'Dark hardwood', '#3e2a1d', { wood: '#3e2a1d', woodGrain: .7, bark: '#33251b' }]] },
      { id: 'stone', name: 'Sandstone', note: 'The wall, the reception desk, the plinths, the bar front, the urns', opts: [['sand', 'Sandstone', ['#c6ad87', '#a58e69'], { stone: '#c6ad87', vein: '#a58e69' }]] },
      { id: 'seats', name: 'Upholstery', note: 'Ivory boucle sofas, burnt rust velvet and leather', opts: [['ivory', 'Ivory and rust', ['#e2d6bf', '#5c2a16'], { fabric: '#e2d6bf', sofa: '#5c2a16', linen: '#e6dbc6' }]] },
      { id: 'fittings', name: 'Brass', note: 'Brass and bronze: collars, edges, balusters, lamps, bowls', opts: [['brass', 'Brass and bronze', '#8f7046', { metal: [.42, .32, .19], rough: 2 }]] },
      { id: 'floor', name: 'Floor', note: 'Honed sandstone in large slabs, a black granite band round the pool', opts: [['paving', 'Honed sandstone slabs', ['#b19a75', '#98825e'], { floor: '#b19a75', floorB: '#98825e', floorKind: 3 }]] },
      { id: 'light', name: 'Lamp light', note: 'The colour of the lamps', opts: [['warm', 'Warm', '#ffdba6', { light: 'warm' }]] }
    ],
    looks: [
      { id: 'pavilion', name: 'Pavilion and pool', line: 'A pitched hardwood pavilion over a still black pool with brass bowls and lily pads, a cascade of slatted lanterns over a lounge of ivory boucle and rust velvet, a sandstone reception before a full-height grazed sandstone wall, in sandstone, dark hardwood, black granite and brass',
        set: { paint: 'lime', wood: 'dark', stone: 'sand', seats: 'ivory', fittings: 'brass', floor: 'paving', light: 'warm' },
        extra: { trim: '#e6d8bf', c1: '#161412', c2: '#a8844f', c3: '#3a2418', c4: '#5c4630', ceramic: '#d9c9ab', black: '#151413', mirror: '#8b9296', accent: '#a3241a', sanitary: '#2b3f27', shade: '#f0d6a8', drape: '#d6c6a6', onyx: '#f0c890', art: ['#3e2a1d', '#5c2a16', '#c6ad87'], emit: { downlight: [5.5, 4.25, 2.6] }, mix: [1.45, .3], night: { day: .02, lamps: 3.6, exposure: 1.2 }, exposure: 1 } }
    ]
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = spec;
  else { host.Rooms = host.Rooms || {}; host.Rooms.lobby = spec; }
})(this);
