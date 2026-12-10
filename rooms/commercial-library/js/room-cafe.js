/* The coffee shop (22 ft by 28 ft, 11 ft ceiling, nineteen seats): one finished design, "Pastel scallop".
   The shopfront and its double door on the south wall; the coffee bar down the west wall, faced in fish-scale
   tile in three pastels under a maple top (the till by the door, a pastry case, the espresso machine, the
   pick-up end), with the back bar and the menu behind it and small globes on a looping pink rail above; a
   banquette with scalloped backs and three small tables on the north wall; a counter to sit at under the east
   windows; two tables in the middle; a pair of tub chairs by the shopfront and shelves of beans to take home.
   The chairs, stools, tables, tub chairs and lights are this room's own: they are built here, not in the kit.
   Built on js/kit.js, js/forms.js, js/fixtures.js, js/furniture.js and js/kit-commercial.js. After any change
   here run:  node tools/bake.js cafe 600 scallop
   World: x west to east, z from the banquette wall (0) to the shopfront.
   (Three more looks, set aside when this became one design, are in parked/room-cafe-four-looks.js.) */
(function (host) {
  'use strict';
  var PI = Math.PI;
  var W = 264, L = 336, H = 132, SILL = 44, WT = 98;
  var STYLES = ['scallop'];
  var WALLS = {
    A: { len: W, o: [0, 0, 0], U: [1, 0, 0], N: [0, 0, 1] },          // the nook
    B: { len: L, o: [W, 0, 0], U: [0, 0, 1], N: [-1, 0, 0] },         // the windows
    C: { len: W, o: [W, 0, L], U: [-1, 0, 0], N: [0, 0, -1] },        // the shopfront (u = W - x)
    D: { len: L, o: [0, 0, L], U: [0, 0, -1], N: [1, 0, 0] }          // the coffee bar (u = L - z)
  };
  var BAR = [40, 214], CX0 = 56, CD = 26, LAMPX = CX0 + 16;            // the counter: its run along z, its staff edge, its depth
  var BB = [L - BAR[1], L - BAR[0]];                                   // the back bar on wall D
  var BARL = [70, 127, 184];                                           // the lights over the counter, by z
  var NOOK = [100, 256], NT = [126, 178, 230];                         // the banquette on wall A, and its tables by x
  var WIN = [[96, 152], [200, 256]];
  var LEDGE = [84, 268], PERCH = [104, 140, 176, 212, 248];            // the window counter and its stools, by z
  var MID = [[165, 134], [165, 210], [160, 282]];                                  // the tables in the middle
  var DOOR = [120, 168], SHOP = [16, 248], STAFF = [8, 44];
  var SHELF = [30, 100];                                               // the shelves of beans on wall D
  var DOWN = [[246, 122], [246, 176], [246, 230], [144, 302], [34, 272], [28, 92], [28, 162]];

  function make(K, style) {
    var M = K.M, box = K.box, rbox = K.rbox, tube = K.tube, lathe = K.lathe, plane = K.plane, piece = K.piece, group = K.group, put = K.put, inGroup = K.inGroup, lerp = K.lerp;
    var glows = [];
    var glow = function (x, y, z, r, k, tag) { glows.push([x, y, z, r, k, tag || null]); };
    var T, bz, tz;                                                    // the design; the banquette's back; the banquette tables' middle

    /* ---------------- tables and seats ---------------- */
    function chairAt(x, z, fx, fz) { piece('chair'); put(x, z, fx, fz, T.chair); }
    /* a lounge chair built from its own corner: (x, z) is the middle of its back */
    function seatAt(x, z, fx, fz, w, fn) { piece('lounge-chair'); put(x, z, fx, fz, function () { K.nest(K.frameOf([-w / 2, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]), fn); }); }
    function nook(x) {
      piece('table', 'round'); T.top(x, tz, 'nook'); chairAt(x, tz + 25, 0, -1);
      piece('table-things', 'none'); K.cupSaucer(x - 3.5, tz - 5, 30, M.trim); K.cupSaucer(x + 3, tz + 5.5, 30, M.trim); T.mid(x + 5.5, tz - 2.5, 30);
    }
    function round(t) {
      piece('table', 'round'); T.top(t[0], t[1], 'round'); chairAt(t[0] - 26, t[1], 1, 0); chairAt(t[0] + 26, t[1], -1, 0);
      piece('table-things', 'none');
      K.cupSaucer(t[0] - 6.5, t[1] + 2, 30, M.trim); K.cupSaucer(t[0] + 6.5, t[1] - 2, 30, M.trim);
      K.disc(t[0] + 1, t[1] + 6.5, 30, 3.4, .25, M.trim, 12); K.orb(t[0] + 1, 31.2, t[1] + 6.5, 1.9, M.cane, 8, .6);
      T.mid(t[0] - 1, t[1] - 6.5, 30);
    }
    function rounds() { MID.forEach(round); }
    /* the counter to sit at under the windows: a deep shelf on brackets, five stools */
    function ledge(o) {
      piece('window-counter');
      K.within(K.wallFrame(WALLS.B), function () {
        K.wallShelf(LEDGE[0], LEDGE[1], 42, 15, o);
        piece('counter-things', 'none');
        K.cupSaucer(PERCH[0] + 5, 8, 42, M.trim); K.cupSaucer(PERCH[3] - 6, 7, 42, M.trim); [PERCH[1] + 15, PERCH[3] + 15].forEach(function (u) { K.vase(u, 9, 42, 4.5, 2.2, M.pot, 0); K.stems(u, 9, 46.5, 7, 4); });   // two small pots on the window counter
        K.cupSaucer(PERCH[2] + 12, 6, 42, M.trim);
        T.mid((PERCH[0] + PERCH[1]) / 2, 4.5, 42); T.mid((PERCH[3] + PERCH[4]) / 2, 4.5, 42);
      });
      K.laptop(W - 8, PERCH[2], 42, -PI / 2);
      PERCH.forEach(function (z) { piece('stool', 'round'); put(W - 25, z, 1, 0, T.stool); });
    }

    /* ---------------- shared parts of the walls ---------------- */
    /* the east windows: white frames, two lights each with one bar across, a mint sill (wall axes) */
    function windows() {
      WIN.forEach(function (w) {
        var u0 = w[0], u1 = w[1], f = 1.8, um = (u0 + u1) / 2, yb = lerp(SILL, WT, .62);
        plane([u0, SILL, .12], [u1 - u0, 0, 0], [0, WT - SILL, 0], M.daylight, 5);
        [[u0 - f, SILL - f, u1 + f, SILL], [u0 - f, WT, u1 + f, WT + f], [u0 - f, SILL, u0, WT], [u1, SILL, u1 + f, WT], [um - .7, SILL, um + .7, WT]].forEach(function (q) { box(q[0], q[1], 0, q[2], q[3], 2.2, M.trim, 6, 'z'); });
        box(u0, yb - .5, 0, u1, yb + .5, 1.8, M.trim, 6, 'z');
        rbox(u0 - 3.4, SILL - f - 1.2, 0, u1 + 3.4, SILL - f, 3.6, .4, M.feature, 12);
      });
    }
    function shop(o) { o.door = [W - DOOR[1], W - DOOR[0]]; o.transom = 88; K.shopfront(W - SHOP[1], W - SHOP[0], H - 24, o); }
    /* three shelves of things to take home: bags of beans, jars, a plant or two */
    function retail(m, bm) {
      [38, 58, 78].forEach(function (y, r) {
        K.wallShelf(SHELF[0], SHELF[1], y, 10, { m: m, bracketM: bm, every: 35 });
        var plant = SHELF[0] + (r === 1 ? 12 : r === 2 ? 56 : -99);
        K.reseed(70 + r * 13);
        for (var u = SHELF[0] + 4; u < SHELF[1] - 3; u += 5.4 + K.rnd() * 1.4) {
          var q = K.rnd(), hh = 7 + K.rnd() * 1.5;
          if (Math.abs(u - plant) < 6) continue;
          if (q < .5) rbox(u - 1.9, y, 2.6, u + 1.9, y + hh, 6.2, .5, q < .2 ? M.accent : q < .36 ? M.linen : M.pot, 30);
          else if (q < .86) K.liteBottle(u, 5, y, 5 + K.rnd() * 3, 2, q < .68 ? M.ceramic : M.accent, 1);
        }
        if (plant > 0) K.trailer(plant, 5, y, 11 + r * 3, 90 + r * 7);
      });
    }
    /* what stands on the coffee bar (in the counter's own frame: x from the door end, z from the staff side) */
    function dress(len, h, o) {
      piece('counter-things', 'none');
      rbox(13, h, 9, 21, h + .5, 15, .2, M.black, 30); rbox(16.2, h + .5, 11.4, 17.8, h + 5, 12.6, .3, M.black, 30);          // the till
      rbox(11, h + 4.2, 10.6, 23, h + 11.4, 11.3, .25, M.black, 30); plane([22.5, h + 4.7, 10.58], [-11, 0, 0], [0, 6.2, 0], M.screen, 30);
      inGroup('clear', function () { K.liteBottle(27, 22, h, 5, 2.2, M.clear, 1); });                                        // a jar for tips
      K.displayCase(34, 5, 92, 23, h, 15, { m: o.caseM, seed: o.seed });
      K.espresso(119, 9.5, h, { m: o.machineM, trimM: o.trimM });
      K.grinder(141, 8, h, M.black);
      for (var k = 0; k < 6; k++) lathe(98, 21, [[1.2, h + k * .7], [1.75, h + 1.3 + k * .7]], 8, M.linen, { step: 99 });      // a stack of paper cups
      K.tray(len - 22, 9, len - 5, 22, h, o.trayM);                                                                           // the pick-up end
      [[len - 18, 13], [len - 13, 18], [len - 9, 12]].forEach(function (q) { K.paperCup(q[0], q[1], h + .35, M.linen, o.lidM); });
      T.mid(len - 30, 24, h);
      glow(CX0 + 14, h + 12, BAR[1] - 63, 16, .09); glow(CX0 + 10, h + 12, BAR[1] - 119, 10, .05);
    }
    /* ================= this room's own pieces ================= */
    /* a stacking chair bent from steel rod, a round pad on its seat (own frame: centred on x, its back at z = 0) */
    function wireChair() {
      var m = M.accent, R = 7, sy = 17.3, r = .34, x;
      var edge = function (a) { var c = Math.cos(a), s = Math.sin(a); return [R * (c < 0 ? -1 : 1) * Math.sqrt(Math.abs(c)), sy, 9.2 + 7 * (s < 0 ? -1 : 1) * Math.sqrt(Math.abs(s))]; };
      [[-1, 16.2, 15.1], [1, 16.2, 15.1], [-1, .4, 3.3], [1, .4, 3.3]].forEach(function (q) {
        tube(function (s) { return [q[0] * lerp(7.6, 5.9, s), sy * s, lerp(q[1], q[2], s)]; }, r, 1, 5, m);
      });
      tube(function (s) { return edge(2 * PI * s); }, r, 24, 5, m);                                      // the seat: a ring, rods across it, a pad
      for (x = -4.5; x <= 4.6; x += 1.8) (function (x) { var k = 7 * Math.pow(1 - Math.pow(x / R, 4), .25); K.rodZ(x, sy, 9.2 - k, 9.2 + k, .2, m, 4); })(x);
      K.disc(0, 9.4, sy + .15, 6.5, 1.3, M.sofa, 18);
      var back = function (x) { var k = Math.sqrt(Math.max(0, 1 - x * x / 34.9)), y = sy + 14.4 * Math.pow(k, .55); return [x, y, 3.3 - 2.8 * (y - sy) / 14.4]; };
      tube(function (s) { return back(-5.9 * Math.cos(PI * s)); }, r, 18, 5, m);                         // the back: a hoop and five rods
      for (x = -4; x <= 4.1; x += 2) (function (x) { var t = back(x), z0 = 9.2 - 7 * Math.pow(1 - Math.pow(x / R, 4), .25); tube(function (s) { return [x, lerp(sy, t[1], s), lerp(z0, t[2], s)]; }, .2, 1, 4, m); })(x);
    }
    /* the stool that goes with it (own frame: centred) */
    function wireStool() {
      var m = M.accent, sy = 29.4, i;
      var ring = function (y, rr, rod) { tube(function (s) { var a = 2 * PI * s; return [rr * Math.cos(a), y, rr * Math.sin(a)]; }, rod, 18, 5, m); };
      for (i = 0; i < 4; i++) (function (a) { tube(function (s) { var k = lerp(8, 5, s); return [k * Math.cos(a), sy * s, k * Math.sin(a)]; }, .4, 1, 5, m); })(PI / 4 + i * PI / 2);
      ring(sy, 5.2, .36); ring(10, lerp(8, 5, 10 / sy), .34);
      K.disc(0, 0, sy + .1, 6.2, 1.5, M.sofa, 20);
    }
    /* a round table on one mint leg and a round foot */
    function mintTable(cx, cz, r, h) {
      h = h || 30;
      var f = r * .6;
      lathe(cx, cz, [[0, 0], [f, 0], [f + .1, .5], [2.2, 1.4], [1.2, 3.2], [1.2, h - 2.8], [3.2, h - 1.3], [0, h - 1.3]], 20, M.feature, { step: 99 });
      lathe(cx, cz, [[0, h - 1.3], [r - .5, h - 1.3], [r, h - .8], [r, h - .4], [r - .5, h], [0, h]], 36, M.stone, { step: 99 });
    }
    /* a tub chair: a round seat on four short legs, a back that wraps it and ends in three scallops (own frame:
       centred, facing +z) */
    function tub() {
      var R0 = 10.6, R1 = 13.2, A = 1.95, S = K.range(30);
      var top = function (s) { return 25.5 + 3.4 * Math.abs(Math.sin(3 * PI * s)); };
      var at = function (R, s, y) { var a = lerp(-A, A, s); return [R * Math.sin(a), y, -R * Math.cos(a)]; };
      [[-6.5, -6.5], [6.5, -6.5], [-6.5, 6.5], [6.5, 6.5]].forEach(function (q) { K.rodY(q[0], q[1], 0, 6, .45, M.accent, 5); });
      lathe(0, 0, [[0, 5.6], [10.4, 5.6], [11.4, 6.6], [11.4, 14.4], [10.2, 16.2], [0, 16.8]], 28, M.feature, { step: 99 });
      K.surf(S, [0, 1], function (s, t) { return at(R1, s, lerp(7, top(s), t)); }, M.feature, { out: function (p) { return [p[0], 0, p[2]]; } });
      K.surf(S, [0, 1], function (s, t) { return at(R0, s, lerp(14, top(s), t)); }, M.feature, { out: function (p) { return [-p[0], 0, -p[2]]; } });
      K.surf(S, [0, 1], function (s, t) { return at(lerp(R0, R1, t), s, top(s)); }, M.feature, { out: function () { return [0, 1, 0]; } });
      [0, 1].forEach(function (e) {
        var a = lerp(-A, A, e), sg = e ? 1 : -1;
        K.surf([0, 1], [0, 1], function (s, t) { return at(lerp(R0, R1, s), e, lerp(7, top(e), t)); }, M.feature, { out: function () { return [sg * Math.cos(a), 0, sg * Math.sin(a)]; } });
      });
      K.disc(0, 0, 16.6, 9.4, 1.6, M.sofa, 22);
    }
    /* one small opal globe on a thin pink rod from the ceiling */
    function drop(x, z, len, r) {
      K.disc(x, z, H - .6, 1.8, .6, M.sofa, 10); K.rodY(x, z, H - len, H - .6, .24, M.sofa, 4);
      K.orb(x, H - len - r + .4, z, r, M.glass, 22); glow(x, H - len - r, z, r * 3.2, .1);
    }
    /* the light over the coffee bar: a pink rail that loops three times along it, a globe in every loop and under
       every dip */
    function loopRail() {
      var z0 = 48, z1 = 206, n = 3, a = (z1 - z0) / (2 * PI * n), b = 10.5, yc = 101, x = LAMPX;
      var at = function (t) { return [x, yc - b * Math.cos(t), z0 + a * t - b * Math.sin(t)]; };
      tube(function (s) { return at(2 * PI * n * s); }, .62, 32 * n, 6, M.sofa);
      K.orb(x, yc - b, z0, .62, M.sofa, 6); K.orb(x, yc - b, z1, .62, M.sofa, 6);
      for (var k = 0; k <= 2 * n; k++) (function (p, low) {
        var gy = low ? p[1] - 5.2 : yc;
        K.rodY(x, p[2], gy + 2.8, p[1], .22, M.sofa, 4);
        K.orb(x, gy, p[2], 3.1, M.glass, 20); glow(x, gy, p[2], 10, .09);
        if (!low) { K.rodY(x, p[2], p[1], H - .6, .26, M.sofa, 4); K.disc(x, p[2], H - .6, 2, .6, M.sofa, 10); }
      })(at(PI * k), k % 2 === 0);
    }

    /* ================= the design ================= */
    bz = 1.5; tz = bz + 37;
    var TILES = [M.pot, M.sanitary, M.ceramic];                       // the three glazes of the fish-scale tile: pink, mint, butter
    T = {
      bz: 1.5,
      chair: wireChair,
      stool: wireStool,
      top: function (cx, cz, kind) { mintTable(cx, cz, kind === 'nook' ? 11.5 : 13.5); },
      mid: function (x, z, y) { K.budVase(x, z, y, M.accent); },
      banq: { kind: 'arch', bay: 26, d: 23, backH: 46, m: M.sofa, baseM: M.feature },
      ledge: { m: M.wood, bracketM: M.feature, th: 1.6, drop: 12, every: 46 },
      A: function () {
        K.door(STAFF[0], STAFF[1], 84);
        K.scallops(NOOK[0] - 4, NOOK[1] + 4, 40, 77, .1, { pitch: 7.4, ms: TILES, seg: 12, dome: .55 });
        box(NOOK[0] - 4, 77, 0, NOOK[1] + 4, 78.4, 1.1, M.wood, 60, 'z');
        K.neon(178, 103, 15, 'cup'); glow(178, 103, 6, 24, .1, 'A');
        K.picture(58, 58, 88, 98, 0, M.wood, 3);
      },
      B: function () { windows(); },
      C: function () { shop({ m: M.trim, riser: 16, riserM: M.feature, pane: 40 }); },
      D: function () {
        K.backBar(BB[0], BB[1], { m: M.joinery, topM: M.wood, backM: M.tile, front: 'plain', things: 'crockery', top: 76, ys: [58], handleM: M.metal, seed: 31 });
        K.menuBoard(BB[0] + 10, 85, BB[1] - 10, 116, { cols: 4, m: M.trim, lineM: M.sofa, frameM: M.wood });
        retail(M.wood, M.feature);
      },
      /* the coffee bar (own frame: x from the door end, the customers' face at z = CD): fish-scale tile on the
         front and on both ends, a maple top with a round edge */
      counter: function (len) {
        K.counter(len, { h: 38, d: CD, m: M.joinery, topM: M.wood, front: 'plain', over: 6, topTh: 2.2, toe: true });
        var tile = function (u1) { K.scallops(0, u1, 4.4, 35.6, 0, { pitch: 5.8, ms: TILES, seg: 12, dome: .55 }); };
        K.nest(K.frameOf([0, 0, CD], [1, 0, 0], [0, 1, 0], [0, 0, 1]), function () { tile(len); });
        K.nest(K.frameOf([0, 0, 0], [0, 0, 1], [0, 1, 0], [-1, 0, 0]), function () { tile(CD); });
        K.nest(K.frameOf([len, 0, CD], [0, 0, -1], [0, 1, 0], [1, 0, 0]), function () { tile(CD); });
        [0, len].forEach(function (x) { K.rodY(x, CD + .3, 4.2, 35.8, .75, M.wood, 10); });          // maple beads on the front corners
        dress(len, 38, { caseM: M.metal, machineM: M.accent, trimM: M.metal, trayM: M.wood, lidM: M.feature });
      },
      middle: rounds,
      lounge: function () {
        piece('lounge-chair', 'round'); put(242, 284, -1, .3, tub);
        piece('lounge-chair', 'round'); put(208, 316, .5, -1, tub);
        piece('side-table', 'round'); mintTable(236, 312, 8.5, 19);
        piece('table-things', 'none'); K.cupSaucer(234, 310, 19, M.trim); T.mid(239, 314, 19);
      },
      decor: function () {
        K.leafFine = true;
        piece('plant', 'round'); K.palm(24, 322, 8, 14, 58, 7, 5, M.trim);
        piece('plant', 'round'); K.bush(84, 16, 0, 7, 13, 34, 14, 33, M.trim);
        K.leafFine = false;
      },
      ceiling: function () {
        K.flatCeiling(W, L, H, DOWN, [[NOOK[0], 6, NOOK[1], 9]]);
        group('furn'); piece('light', 'none');
        loopRail();
        MID.forEach(function (t) { drop(t[0], t[1], 52, 4.6); });
        NT.forEach(function (x) { drop(x, tz, 48, 3.4); });
        piece('hanging-plants', 'none');
        K.hangPlanter(70, 300, H, 30, 5, 71); K.hangPlanter(196, 304, H, 36, 5, 77);
      }
    };


    /* ---------------- walls ---------------- */
    K.walls(spec, function (k) { piece('wall', 'none'); T[k](); }, { skirt: {}, step: 4 });

    /* ---------------- floor and furniture ---------------- */
    K.floor(W, L, 4);
    group('furn');
    piece('banquette');
    put(NOOK[0], bz, 0, 1, function () { K.banquette(NOOK[1] - NOOK[0], T.banq); plane([0, 26, .25], [NOOK[1] - NOOK[0], 0, 0], [0, 21, 0], M.feature, 12); });   // mint behind the arched backs
    NT.forEach(nook);
    T.middle();
    /* the coffee bar: the staff between it and the wall, the till at the door end */
    piece('counter');
    put(CX0, BAR[1], 1, 0, function () { T.counter(BAR[1] - BAR[0]); });
    ledge(T.ledge);
    T.lounge();
    T.decor();

    /* ---------------- ceiling and the lights hung from it ---------------- */
    group('furn'); piece('ceiling', 'none');
    T.ceiling();
    DOWN.forEach(function (p) { glows.push([p[0], H - .5, p[1], 5, .3, 'ceil']); });
    return { rug: [W / 2, L / 2, W / 2, L / 2], glows: glows };
  }

  var DOORX = (DOOR[0] + DOOR[1]) / 2;
  var spec = {
    id: 'cafe', name: 'Coffee shop', WALLS: WALLS, size: [W, L], H: H, Hc: H, make: make, styles: STYLES,
    openings: WIN.map(function (w) { return { wall: 'B', u: w, kind: 'window' }; }).concat([
      { wall: 'C', u: [W - SHOP[1], W - DOOR[1]], kind: 'window' }, { wall: 'C', u: [W - DOOR[0], W - SHOP[0]], kind: 'window' },
      { wall: 'C', u: [W - DOOR[1], W - DOOR[0]], kind: 'door' }, { wall: 'A', u: STAFF, kind: 'door' }]),
    skirt: {},
    through: ['sheer', 'daylight', 'frost'],
    emit: { daylight: [2.1, 2.2, 2.4] },
    softboxes: [
      [[.34, .35, .38], [SHOP[0], 14, L - 6], [SHOP[1] - SHOP[0], 0, 0], [0, H - 44, 0], [0, 0, -1]],
      [[.2, .207, .22], [W - 7, 30, WIN[0][0] - 10], [0, 0, WIN[1][1] - WIN[0][0] + 20], [0, WT - 30, 0], [-1, 0, 0]],
      [[.06, .06, .062], [40, H - 3, 40], [W - 80, 0, 0], [0, 0, L - 80], [0, -1, 0]]
    ].concat(WIN.map(function (w) { return [[1.2, 1.1, .92], [W - 7, SILL + .5, w[0] + .5], [0, 0, w[1] - w[0] - 1], [0, 40, 0], [-.6, -.76, .25], 80]; })),
    view: {
      exposure: 1.45, balance: [1.0, .985, .965],
      start: { yaw: 34, pitch: 38 }, centre: [W / 2, 30, L / 2],
      entry: [DOORX, L - 38], look: [W / 2 - 24, 50, 70],
      env: [W / 2, 60, L / 2], rug: [W / 2, L / 2, W / 2, L / 2],
      glows: []
    }
  };

  /* the page's controls (js/configurator.js). One design: `single` hides the theme and part-by-part lists; the
     parts below hold its finishes, one option each */
  spec.ui = {
    tab: 'Coffee shop', title: 'Coffee shop', single: true,
    blurb: 'A 22 by 28 ft coffee shop for nineteen, finished as one design: a coffee bar faced in fish-scale tile in three pastels, a banquette with scalloped backs, a window counter with five stools, wire chairs at round tables on mint legs, and small globes on a looping pink rail.',
    strip: [['paint', 1], ['feature', 1], ['joinery', 1], ['seats', .8], ['floor', 1.2]],
    parts: [
      { id: 'paint', name: 'Walls', note: 'The paint on the walls', opts: [['blush', 'Blush', '#f6e2db', { paint: '#f6e2db' }]] },
      { id: 'feature', name: 'Mint', note: 'The table legs, the tub chairs, the shopfront riser', opts: [['mint', 'Mint', '#bfdccb', { feature: '#bfdccb', featureGrain: 0 }]] },
      { id: 'floor', name: 'Floor', note: 'White terrazzo with pastel chips', opts: [['terrazzo', 'White terrazzo', ['#f3efe8', '#e59a90'], { floor: '#f3efe8', floorB: '#e59a90', floorKind: 4 }]] },
      { id: 'wood', name: 'Timber', note: 'The counter top, the shelves and the window counter', opts: [['maple', 'Pale maple', '#e6d5b4', { wood: '#e6d5b4', woodGrain: .6 }]] },
      { id: 'seats', name: 'Pink', note: 'The banquette, the seat pads and the light rail', opts: [['pink', 'Pink', '#f0bfb8', { sofa: '#f0bfb8', sheen: .6, gloss: 0 }]] },
      { id: 'accent', name: 'Butter', note: 'The wire chairs and stools, the espresso machine', opts: [['butter', 'Butter', '#f2dfa6', { accent: '#f2dfa6' }]] },
      { id: 'joinery', name: 'Coffee bar', note: 'The counter and the cupboards behind it', opts: [['mint', 'Mint paint', '#bfdccb', { joinery: '#bfdccb', joineryGrain: 0 }]] },
      { id: 'stone', name: 'Table tops', note: 'White terrazzo', opts: [['terrazzo', 'White terrazzo', ['#f5f2ec', '#e3b3aa'], { stone: '#f5f2ec', vein: '#e3b3aa' }]] },
      { id: 'fittings', name: 'Metal', note: 'The pastry case and the handles', opts: [['chrome', 'Chrome', '#c9c9c6', { metal: [.6, .6, .59], rough: 1.3 }]] },
      { id: 'light', name: 'Lamp light', note: 'The colour of the lamps', opts: [['soft', 'Soft white', '#fff4e4', { light: 'paper' }]] }
    ],
    looks: [
      { id: 'scallop', name: 'Pastel scallop', line: 'A coffee bar and a banquette wall in fish-scale tile in pink, mint and butter, white terrazzo, maple, wire chairs and globes on a looping rail',
        set: { paint: 'blush', feature: 'mint', floor: 'terrazzo', wood: 'maple', seats: 'pink', accent: 'butter', joinery: 'mint', stone: 'terrazzo', fittings: 'chrome', light: 'soft' },
        extra: { trim: '#fbf8f3', linen: '#f6f1ea', pot: '#f4c9c4', sanitary: '#bfdccb', ceramic: '#f2dfa6', cane: '#d9b48a', fabric: '#f0bfb8', tile: '#f7ded9', tileA: [2, [3, 3, .05, 0], '#f0c9c2'], art: ['#f6e2db', '#bfdccb', '#f2dfa6'], mix: [1.3, .7], glaze: .8, night: { day: .1, lamps: 3.2, exposure: 1.38 }, exposure: 1 } }
    ]
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = spec;
  else { host.Rooms = host.Rooms || {}; host.Rooms.cafe = spec; }
})(this);
