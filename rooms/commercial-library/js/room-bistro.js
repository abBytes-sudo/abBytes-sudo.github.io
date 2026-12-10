/* The bistro (18 ft by 30 ft, 10 ft 6 in ceiling, 24 covers): one finished design, "Zinc bar".
   The shopfront and its door on the south wall, two round tables for four in the window; the zinc bar with six
   stools down the east wall, a long mirror behind it with bottles on two shelves and globe lamps on a rail,
   doubled in the glass; a buttoned red leather banquette with five tables for two down the west wall; at the
   north end the door to the kitchen with its round window, a chalkboard and the service station. Dark green
   panelling to dado height, a cream mosaic floor with a black border.
   The bar, the stools, the chairs, the tables and the lamps are this room's own: they are built here, not in the kit.
   Built on js/kit.js, js/forms.js, js/fixtures.js, js/furniture.js and js/kit-commercial.js. After any change
   here run:  node tools/bake.js bistro 600 zinc
   World: x west to east, z from the kitchen wall (0) to the shopfront.
   (Four looks built earlier, set aside when this became one design, are in parked/room-bistro-four-looks.js.) */
(function (host) {
  'use strict';
  var PI = Math.PI;
  var W = 216, L = 360, H = 126;
  var STYLES = ['zinc'];
  var WALLS = {
    A: { len: W, o: [0, 0, 0], U: [1, 0, 0], N: [0, 0, 1] },          // the kitchen wall
    B: { len: L, o: [W, 0, 0], U: [0, 0, 1], N: [-1, 0, 0] },         // the bar wall (u = z)
    C: { len: W, o: [W, 0, L], U: [-1, 0, 0], N: [0, 0, -1] },        // the shopfront (u = W - x)
    D: { len: L, o: [0, 0, L], U: [0, 0, -1], N: [1, 0, 0] }          // the banquette wall (u = L - z)
  };
  var BAR = [60, 228], BARX = 170, BARD = 22, BARH = 43;               // the bar: its run along z, its staff edge, its depth and height
  var STOOLS = [74, 102, 130, 158, 186, 214];
  var BACK = 14;                                                       // the cupboard under the mirror: its depth
  var MIR = [64, 224, 42, 106];                                        // the mirror: z0, z1, y0, y1
  var BANQ = [66, 222], BX = 1.5, TWOS = [81.6, 112.8, 144, 175.2, 206.4], TX = 36.5;
  var ROUNDS = [[46, 298], [170, 298]];
  var DOOR = [84, 132], SHOP = [14, 202], KITCHEN = [160, 194], STATION = [16, 76], BOARD = [92, 146];

  function make(K) {
    var M = K.M, box = K.box, rbox = K.rbox, tube = K.tube, lathe = K.lathe, plane = K.plane, piece = K.piece, group = K.group, put = K.put, inGroup = K.inGroup, lerp = K.lerp;
    var glows = [];
    var glow = function (x, y, z, r, k, tag) { glows.push([x, y, z, r, k, tag || null]); };
    /* a flat round plate on a wall (wall axes), facing the room */
    var plate = function (u, y, d, r, m) { K.surf(K.range(16), [0, 1], function (s, t) { var a = 2 * PI * s; return [u + r * t * Math.cos(a), y + r * t * Math.sin(a), d]; }, m, { out: function () { return [0, 0, 1]; } }); };

    /* ================= this room's own pieces ================= */
    /* a bentwood chair: a round seat, the back legs carried up into one hoop with a second hoop inside it
       (own frame: centred on x, its back at z = 0) */
    function chair() {
      var m = M.wood, sy = 17.4, top = 34.5;
      var lean = function (y) { return y > sy ? 2.4 - 3 * (y - sy) / (top - sy) : lerp(.4, 2.4, y / sy); };
      lathe(0, 8.8, [[0, sy - 1.9], [7, sy - 1.9], [7.3, sy - 1.3], [7.3, sy - .5], [7.8, sy - .4], [7.8, sy + .1], [7.2, sy + .5], [0, sy + .7]], 28, m, { step: 99 });
      [-1, 1].forEach(function (sd) { tube(function (s) { return [sd * lerp(6.2, 5, s), (sy - 1.6) * s, lerp(16, 13.8, s)]; }, function (s) { return .5 + .22 * s; }, 3, 6, m); });
      /* the outer hoop: floor, seat, over the top, seat, floor */
      tube(function (s) {
        var k = Math.abs(2 * s - 1), sd = s < .5 ? -1 : 1, a, y;
        if (k > .46) { y = sy - sy * (k - .46) / .54; return [sd * lerp(6.3, 5.7, y / sy), y, lean(y)]; }
        a = k / .46 * PI / 2; y = sy + (top - sy) * Math.pow(Math.cos(a), .6);
        return [sd * 5.7 * Math.sin(a), y, lean(y)];
      }, .58, 44, 6, m);
      tube(function (s) { var a = PI * s, y = sy + .4 + 11.4 * Math.pow(Math.sin(a), .7); return [-3.7 * Math.cos(a), y, lean(y) + .15]; }, .42, 16, 5, m);
      tube(function (s) { var a = 2 * PI * s; return [5.3 * Math.cos(a), 8.4, 8.6 + 5.6 * Math.sin(a)]; }, .36, 20, 5, m);
    }
    /* the bar stool that goes with it: a round timber seat on four splayed legs, a zinc ring to rest the feet on
       (own frame: centred) */
    function stool() {
      var m = M.wood, sy = 30;
      lathe(0, 0, [[0, sy - 1.8], [6, sy - 1.8], [6.7, sy - .9], [6.7, sy - .2], [6.1, sy + .3], [0, sy + .5]], 24, m, { step: 99 });
      for (var i = 0; i < 4; i++) (function (a) { tube(function (s) { var k = lerp(7.6, 4.6, s); return [k * Math.cos(a), (sy - 1.6) * s, k * Math.sin(a)]; }, function (s) { return .5 + .2 * s; }, 3, 6, m); })(PI / 4 + i * PI / 2);
      tube(function (s) { var a = 2 * PI * s; return [6.5 * Math.cos(a), 10.5, 6.5 * Math.sin(a)]; }, .4, 20, 5, M.metal);
    }
    /* a marble table on a cast iron foot: a turned column on three curved toes, a zinc band round the top */
    function gueridon(cx, cz, r) {
      lathe(cx, cz, [[0, 28.5], [r - .2, 28.5], [r, 28.9], [r, 29.7], [r - .3, 30], [0, 30]], 36, M.stone, { step: 99 });
      lathe(cx, cz, [[r - .1, 28.72], [r + .16, 28.8], [r + .16, 29.5], [r - .1, 29.58]], 36, M.metal, { step: 99 });
      lathe(cx, cz, [[0, 5.4], [2, 5.4], [2.3, 6.4], [1.2, 8], [1, 13], [1.7, 15.5], [1, 18], [1, 25.6], [1.8, 27], [4.4, 28.5], [0, 28.5]], 14, M.black, { step: 99 });
      for (var i = 0; i < 3; i++) (function (a) {
        var c = Math.cos(a), s2 = Math.sin(a), far = Math.min(r * .78, 12);
        tube(function (s) { var k = lerp(1.2, far, s); return [cx + k * c, 6.2 - 5.6 * s * s + 2.2 * Math.sin(PI * s), cz + k * s2]; }, function (s) { return .95 - .35 * s; }, 8, 6, M.black);
        K.orb(cx + far * c, .7, cz + far * s2, .9, M.black, 6);
      })(PI / 2 + i * 2 * PI / 3);
    }
    /* a globe lamp: an opal ball under a small zinc cap, on a rod from the ceiling */
    function drop(x, z, len, r) {
      K.disc(x, z, H - .7, 2.4, .7, M.metal, 12); K.rodY(x, z, H - len, H - .7, .3, M.metal, 5);
      lathe(x, z, [[0, H - len - 1.2], [r * .56, H - len - 1.2], [r * .5, H - len], [.3, H - len + 1.4], [0, H - len + 1.4]], 14, M.metal, { step: 99 });
      K.orb(x, H - len - r - .6, z, r, M.glass, 14); glow(x, H - len - r, z, r * 3, .1);
    }
    /* the zinc bar (own frame: x along it, the staff at z < 0, the customers' face at z = BARD): a panelled
       front, a zinc top with a rolled edge and an apron, a foot rail on brackets */
    function zincBar(len) {
      var d = BARD, h = BARH, n = 6, w = (len - 6) / n, i, x;
      box(.8, 0, 1, len - .8, 4, d - 1.6, M.black, 60, 'y');
      box(0, 4, 0, len, h - 2, d, M.joinery, 12, 'Y');
      for (i = 0; i < n; i++) { x = 3 + i * w; rbox(x + 2, 9, d, x + w - 2, h - 10, d + .6, .25, M.joinery, 12); box(x + 4.4, 11.4, d + .6, x + w - 4.4, h - 12.4, d + .85, M.joinery, 12, 'z'); }
      rbox(-.6, 9, 3, 0, h - 10, d - 3, .25, M.joinery, 12); rbox(len, 9, 3, len + .6, h - 10, d - 3, .25, M.joinery, 12);
      /* the zinc: the apron under the top, the top, the rolled edge round three sides */
      box(-.4, h - 7.5, -.2, len + .4, h - 2, d + .5, M.metal, 12, 'y');
      rbox(-3, h - 2, -1.5, len + 3, h, d + 7, .5, M.metal, 12);
      tube(function (s) {
        var a = len + 6, b = d + 8.5, t = s * (a + 2 * b), p;
        p = t < b ? [-3, -1.5 + t] : t < b + a ? [-3 + (t - b), d + 7] : [len + 3, d + 7 - (t - a - b)];
        return [p[0], h - .9, p[1]];
      }, 1.15, 48, 8, M.metal);
      /* the foot rail */
      K.rodX(4, len - 4, 7.5, d + 5.5, .95, M.metal, 8);
      for (i = 0; i <= 5; i++) (function (x) { tube(function (s) { return [x, 7.5 - 1.2 * s, d + 5.5 - 5.5 * s]; }, .55, 1, 6, M.metal); K.orb(x, 7.5, d + 5.5, 1.3, M.metal, 8); })(6 + i * (len - 12) / 5);
      K.orb(4, 7.5, d + 5.5, 1.35, M.metal, 8); K.orb(len - 4, 7.5, d + 5.5, 1.35, M.metal, 8);
      /* on the bar: glasses on a cloth, a soda siphon, a dish of lemons, two carafes, a stack of saucers */
      piece('bar-things', 'none');
      box(18, h, 2, 44, h + .2, 14, M.linen, 30, 'y');
      K.rodY(62, 8, h + 10.6, h + 12.4, .8, M.metal, 8); tube(function (s) { return [62 + 3.2 * s, h + 12 - 1.5 * s * s, 8]; }, .32, 4, 5, M.metal);
      lathe(len * .5, 12, [[0, h], [3, h], [5.4, h + 1.6], [5.2, h + 1.9], [2.8, h + .5], [0, h + .5]], 20, M.ceramic, { step: 99 });
      [[-1.6, -.8], [1.7, .4], [-.2, 1.9], [.3, -.3]].forEach(function (q, k) { K.orb(len * .5 + q[0], h + (k === 3 ? 3.2 : 1.9), 12 + q[1], 1.35, M.accent, 8, 1.15); });
      for (i = 0; i < 6; i++) K.disc(len - 20, 9, h + i * .45, 3, .35, M.ceramic, 14);
      K.tableLight(len - 9, 10, h);
      inGroup('clear', function () {
        for (var a = 0; a < 4; a++) for (var b = 0; b < 2; b++) K.glassCup(21.5 + a * 6.4, 5 + b * 6, h + .2, 4.6, 1.5);
        lathe(62, 8, [[0, h], [2.4, h], [2.6, h + 6.5], [1.1, h + 9], [1, h + 10.6], [0, h + 10.6]], 14, M.clear, { step: 99 });
        K.liteBottle(len - 46, 9, h, 9, 2.1, M.clear, 1); K.liteBottle(len - 39, 12, h, 9, 2.1, M.clear, 1);
      });
    }
    /* a bottle on the back bar (wall axes): four shapes (wine, spirit, squat liqueur, tall aperitif), glassy green,
       amber, black or clear, most with a paper label */
    var SHAPES = [
      [[0, 0], [1, 0], [1, .62], [.8, .7], [.36, .78], [.34, 1], [0, 1]],
      [[0, 0], [1, 0], [1.02, .55], [.94, .64], [.4, .7], [.38, 1], [0, 1]],
      [[0, 0], [1, 0], [1.3, .25], [1.25, .5], [.6, .64], [.4, .72], [.4, 1], [0, 1]],
      [[0, 0], [.85, 0], [.9, .7], [.5, .8], [.28, .86], [.26, 1], [0, 1]]];
    var HEIGHT = [12.5, 11, 7.5, 13.5];
    function bottle(u, d, y, a, b, c) {
      var k = Math.floor(a * 4), h = HEIGHT[k] * (.92 + .16 * b), r = k === 2 ? 1.7 : 1.45;
      var m = c < .3 ? M.sanitary : c < .55 ? M.pot : c < .8 ? M.black : M.clear;
      var go = function () { lathe(u, d, SHAPES[k].map(function (q) { return [q[0] * r, y + q[1] * h]; }), 12, m, { step: 99 }); };
      if (m === M.clear) inGroup('clear', go); else go();
      if (b > .25) lathe(u, d, [[0, y + h * .22], [r * 1.03, y + h * .22], [r * 1.03, y + h * .44], [0, y + h * .44]], 12, M.linen, { step: 99 });
    }
    /* a globe on a small bracket, for the wall over the banquette (wall axes) */
    function wallGlobe(u, y) {
      plate(u, y, .5, 2.6, M.metal);
      tube(function (s) { return [u, y + 4.2 * Math.sin(PI * s * .5), .5 + 5 * s]; }, .36, 6, 5, M.metal);
      K.orb(u, y + 7.2, 5.5, 3, M.glass, 12);
    }
    /* a bentwood coat stand */
    function coatStand(cx, cz) {
      var m = M.wood, i;
      tube(function (s) { return [cx, 70 * s, cz]; }, function (s) { return 1 - .25 * s; }, 4, 8, m);
      K.orb(cx, 71, cz, 1.5, m, 8);
      for (i = 0; i < 4; i++) (function (a) {
        var c = Math.cos(a), s2 = Math.sin(a);
        tube(function (s) { var k = 9.5 * s; return [cx + k * c, 9 * (1 - s) * (1 - s) + .6, cz + k * s2]; }, .7, 6, 6, m);
        tube(function (s) { var k = 6.5 * Math.sin(PI * s * .62); return [cx + k * c, 60 + 9 * s, cz + k * s2]; }, .5, 8, 5, m);
        tube(function (s) { var k = 5 * Math.sin(PI * s * .62); return [cx + k * Math.cos(a + .8), 50 + 7 * s, cz + k * Math.sin(a + .8)]; }, .45, 8, 5, m);
      })(PI / 4 + i * PI / 2);
    }

    /* ================= the walls ================= */
    var dado = function (u0, u1, n) { K.rail(u0, u1, 40, M.feature); if (n) K.panels(u0 + 5, u1 - 5, 7, 35, n, 4, M.feature); };
    var DET = {
      A: function () {
        dado(0, KITCHEN[0] - 5, 4); dado(KITCHEN[1] + 5, W, 0);
        /* the door to the kitchen, a round window in it, a zinc kick plate */
        K.door(KITCHEN[0], KITCHEN[1], 84);
        var uc = (KITCHEN[0] + KITCHEN[1]) / 2;
        plate(uc, 60, 2.15, 6.4, M.glass);
        tube(function (s) { var a = 2 * PI * s; return [uc + 6.6 * Math.cos(a), 60 + 6.6 * Math.sin(a), 2.2]; }, .7, 28, 6, M.metal);
        rbox(KITCHEN[0] + 3, 3, 1.5, KITCHEN[1] - 3, 13, 1.75, .1, M.metal, 30);
        K.menuBoard(BOARD[0], 46, BOARD[1], 104, { cols: 2, m: M.black, lineM: M.linen, frameM: M.wood });          // the chalkboard
      },
      B: function () {
        dado(0, BAR[0] - 4, 1); dado(BAR[1] + 4, L, 3);
        /* behind the bar: the mirror in a dark frame, two zinc shelves of bottles, the rail of globe lamps */
        var u0 = MIR[0], u1 = MIR[1], y0 = MIR[2], y1 = MIR[3], k;
        [[u0 - 3, y0 - 3, u1 + 3, y0], [u0 - 3, y1, u1 + 3, y1 + 3], [u0 - 3, y0, u0, y1], [u1, y0, u1 + 3, y1]].forEach(function (q) { box(q[0], q[1], 0, q[2], q[3], 1.8, M.wood, 30, 'z'); });
        [u0 + (u1 - u0) / 3, u0 + 2 * (u1 - u0) / 3].forEach(function (q) { box(q - .5, y0, .7, q + .5, y1, 1.1, M.wood, 30, 'z'); });
        /* a change of group drops the wall's own axes, so the glass is stood on the wall again */
        inGroup('mirror', function () { K.within(K.wallFrame(WALLS.B), function () { plane([u0, y0, .7], [u1 - u0, 0, 0], [0, y1 - y0, 0], M.mirror, 4); }); });
        [58, 76].forEach(function (y, r) {
          box(u0 + 4, y - .8, .7, u1 - 4, y, 7, M.metal, 30, 'z');
          for (k = 0; k < 4; k++) (function (q) { tube(function (s) { return [q, y - .8 - 5 * s, 6.4 - 5.6 * s]; }, .3, 1, 4, M.metal); })(u0 + 6 + k * (u1 - u0 - 12) / 3);
          K.reseed(17 + r * 9);
          for (var u = u0 + 8; u < u1 - 6; u += 4.4 + K.rnd() * 3.4) bottle(u, 3.6 + K.rnd() * 1.2, y, K.rnd(), K.rnd(), K.rnd());
        });
        tube(function (s) { return [lerp(u0 - 2, u1 + 2, s), 111, 7.5]; }, .7, 6, 8, M.metal);
        K.orb(u0 - 2, 111, 7.5, 1.2, M.metal, 8); K.orb(u1 + 2, 111, 7.5, 1.2, M.metal, 8);
        for (k = 0; k < 4; k++) (function (q) { tube(function (s) { return [q, 111, 7.5 * s]; }, .45, 1, 5, M.metal); plate(q, 111, .3, 2.4, M.metal); })(u0 + 6 + k * (u1 - u0 - 12) / 3);
        for (k = 0; k < 6; k++) (function (q) {
          K.rodY(q, 7.5, 106.4, 111, .26, M.metal, 4);
          lathe(q, 7.5, [[0, 105.8], [1.8, 105.8], [1.6, 106.6], [.26, 107.4], [0, 107.4]], 12, M.metal, { step: 99 });
          K.orb(q, 102.6, 7.5, 3.3, M.glass, 14); glow(W - 7.5, 102.6, q, 11, .1, 'B');
        })(u0 + 14 + k * (u1 - u0 - 28) / 5);
      },
      C: function () { K.shopfront(W - SHOP[1], W - SHOP[0], H - 22, { door: [W - DOOR[1], W - DOOR[0]], transom: 88, m: M.feature, riser: 22, riserM: M.feature, pane: 38, grid: true }); },
      D: function () {
        var b0 = L - BANQ[1], b1 = L - BANQ[0];
        dado(0, b0 - 3, 3); dado(b1 + 3, L, 1); K.rail(b0 - 3, b1 + 3, 40, M.feature);
        /* over the banquette: three prints, two globes, a rail for hats and coats */
        [97.2, 144, 190.8].forEach(function (z, i) { K.picture(L - z - 11, 53, L - z + 11, 87, i, M.wood, 2.6); });
        [120.6, 167.4].forEach(function (z) { wallGlobe(L - z, 66); glow(6, 73, z, 10, .1, 'D'); });
        tube(function (s) { return [lerp(b0 + 8, b1 - 8, s), 100, 4.6]; }, .6, 6, 6, M.metal);
        for (var k = 0; k <= 4; k++) (function (u) { tube(function (s) { return [u, 100 - 2.6 * s * s, 4.6 - 4.6 * s]; }, .4, 2, 5, M.metal); })(b0 + 12 + k * (b1 - b0 - 24) / 4);
      }
    };
    K.walls(spec, function (k) { piece('wall', 'none'); DET[k](); }, {
      skirt: { A: [[0, KITCHEN[0] - 3.6], [KITCHEN[1] + 3.6, W]], B: [[0, BAR[0]], [BAR[1], L]], D: [[0, L - BANQ[1]], [L - BANQ[0], L]] },
      bands: function () { return [[0, 40, M.feature], [40, H, M.paint]]; }, step: 4
    });

    /* ================= the floor: mosaic, two black lines round the room ================= */
    K.floor(W, L, 4);
    inGroup('floor', function () {
      [[8, 3.2], [13.4, 1.1]].forEach(function (q) {
        var i = q[0], w = q[1], a = i, c = W - i, b = i, e = L - i;
        plane([a, .09, b], [0, 0, e - b], [w, 0, 0], M.tile2, 12); plane([c - w, .09, b], [0, 0, e - b], [w, 0, 0], M.tile2, 12);
        plane([a + w, .09, b], [0, 0, w], [c - a - 2 * w, 0, 0], M.tile2, 12); plane([a + w, .09, e - w], [0, 0, w], [c - a - 2 * w, 0, 0], M.tile2, 12);
      });
    });

    /* ================= the furniture ================= */
    group('furn');
    piece('banquette');
    put(BX, BANQ[1], 1, 0, function () { K.banquette(BANQ[1] - BANQ[0], { kind: 'tuft', d: 23, backH: 42, m: M.sofa, baseM: M.feature, capM: M.wood, buttonM: M.metal }); });
    TWOS.forEach(function (z, i) {
      piece('table', 'round'); gueridon(TX, z, 11.5);
      piece('chair'); put(TX + 26, z, -1, 0, chair);
      piece('table-things', 'none'); K.cover(TX - 5, z, -1, 0, 30, 'casual', {}); K.cover(TX + 5, z, 1, 0, 30, 'casual', {});
      if (i % 2 === 0) K.tableLight(TX, z + 7.5, 30); else K.budVase(TX, z + 7.5, 30, M.ceramic);
    });
    ROUNDS.forEach(function (t) {
      piece('table', 'round'); gueridon(t[0], t[1], 17);
      for (var i = 0; i < 4; i++) (function (a) {
        var c = Math.cos(a), s = Math.sin(a);
        piece('chair'); put(t[0] + 31.5 * c, t[1] + 31.5 * s, -c, -s, chair);
        piece('table-things', 'none'); K.cover(t[0] + 9.5 * c, t[1] + 9.5 * s, c, s, 30, 'casual', {});
      })(PI / 4 + i * PI / 2);
      piece('table-things', 'none'); K.tableLight(t[0], t[1], 30);
    });
    /* the bar, its stools, the cupboard under the mirror */
    piece('bar');
    put(BARX, BAR[0], -1, 0, function () { zincBar(BAR[1] - BAR[0]); });
    STOOLS.forEach(function (z) { piece('stool', 'round'); put(BARX - BARD - 15, z, 1, 0, stool); });
    piece('back-bar');
    box(W - BACK, 4, BAR[0], W, 36, BAR[1], M.joinery, 12, 'X'); box(W - BACK + 1.2, 0, BAR[0] + .8, W, 4, BAR[1] - .8, M.black, 60, 'yX');
    for (var k = 0; k < 6; k++) rbox(W - BACK - .5, 8, BAR[0] + 3 + k * 27.2, W - BACK, 32, BAR[0] + 3 + k * 27.2 + 25.6, .2, M.joinery, 12);
    rbox(W - BACK - 1, 36, BAR[0] - 1, W, 37.4, BAR[1] + 1, .4, M.metal, 12);
    piece('bar-things', 'none');
    K.reseed(41);
    for (var z = BAR[0] + 10; z < BAR[1] - 8; z += 5 + K.rnd() * 4) { var q = K.rnd(); if (q < .7) K.liteBottle(W - 4 - K.rnd() * 3, z, 37.4, 10 + K.rnd() * 3, 1.6, q < .3 ? M.black : q < .5 ? M.feature : M.pot, q < .45 ? 0 : 2); }
    /* the service station: plates, napkins, carafes, a tray of glasses */
    piece('station');
    box(STATION[0], 4, 1, STATION[1], 33, 19, M.joinery, 12); box(STATION[0] + .8, 0, 1, STATION[1] - .8, 4, 17.6, M.black, 60, 'y');
    [0, 1].forEach(function (i) { var a = STATION[0] + 2 + i * 28.4; rbox(a, 8, 19, a + 27.2, 30, 19.5, .2, M.joinery, 12); K.orb(a + (i ? 3 : 24.2), 21, 20.2, .8, M.metal, 8); });
    rbox(STATION[0] - 1, 33, 0, STATION[1] + 1, 34.4, 20.5, .4, M.metal, 12);
    piece('station-things', 'none');
    for (k = 0; k < 9; k++) K.disc(STATION[0] + 9, 10, 34.4 + k * .4, 4.6, .32, M.ceramic, 16);
    for (k = 0; k < 6; k++) box(STATION[0] + 18, 34.4 + k * .5, 6, STATION[0] + 25, 34.9 + k * .5, 13, M.linen, 30, 'y');
    K.tray(STATION[0] + 30, 5, STATION[0] + 48, 16, 34.4, M.metal);
    inGroup('clear', function () {
      for (var a = 0; a < 3; a++) for (var b = 0; b < 2; b++) K.glassCup(STATION[0] + 34 + a * 5.4, 8 + b * 5.2, 34.75, 4.2, 1.4);
      K.liteBottle(STATION[1] - 6, 9, 34.4, 10, 2.2, M.clear, 1); K.liteBottle(STATION[1] - 11.5, 13, 34.4, 10, 2.2, M.clear, 1);
    });
    piece('coat-stand', 'round'); coatStand(14, 246);

    /* ================= the ceiling and its lamps ================= */
    group('furn'); piece('ceiling', 'none');
    K.flatCeiling(W, L, H, [], []);
    group('furn'); piece('light', 'none');
    ROUNDS.forEach(function (t) { drop(t[0], t[1], 40, 5); });
    [[92, 96], [92, 192]].forEach(function (p) { drop(p[0], p[1], 34, 4.4); });
    return { rug: [W / 2, L / 2, W / 2, L / 2], glows: glows, mirror: MIRROR };
  }

  var MIRROR = { p: [W - .7, 74, 144], n: [-1, 0, 0], gap: 6, wall: 'B', pts: [[W - .7, MIR[2], MIR[0]], [W - .7, MIR[2], MIR[1]], [W - .7, MIR[3], MIR[0]], [W - .7, MIR[3], MIR[1]], [W - .7, 74, 144]] };
  var DOORX = (DOOR[0] + DOOR[1]) / 2;
  var spec = {
    id: 'bistro', name: 'Bistro', WALLS: WALLS, size: [W, L], H: H, Hc: H, make: make, styles: STYLES,
    openings: [
      { wall: 'C', u: [W - SHOP[1], W - DOOR[1]], kind: 'window' }, { wall: 'C', u: [W - DOOR[0], W - SHOP[0]], kind: 'window' },
      { wall: 'C', u: [W - DOOR[1], W - DOOR[0]], kind: 'door' }, { wall: 'A', u: KITCHEN, kind: 'door' }],
    skirt: {},
    through: ['sheer', 'daylight', 'frost'],
    emit: { daylight: [2.3, 2.4, 2.6] },
    softboxes: [
      [[.42, .43, .46], [SHOP[0], 14, L - 6], [SHOP[1] - SHOP[0], 0, 0], [0, H - 40, 0], [0, 0, -1]],
      [[.07, .07, .072], [30, H - 3, 30], [W - 60, 0, 0], [0, 0, L - 60], [0, -1, 0]],
      [[1.1, 1.02, .88], [SHOP[0] + 8, 24, L - 7], [SHOP[1] - SHOP[0] - 16, 0, 0], [0, 56, 0], [.2, -.7, -.68], 80]
    ],
    view: {
      exposure: 1.5, balance: [1.0, .985, .965],
      start: { yaw: 214, pitch: 38 }, centre: [W / 2, 30, L / 2],
      entry: [DOORX, L - 40], look: [W - 34, 52, 150],
      env: [W / 2, 60, L / 2], rug: [W / 2, L / 2, W / 2, L / 2],
      mirror: MIRROR,
      glows: []
    }
  };

  /* the page's controls (js/configurator.js). One design: `single` hides the theme and part-by-part lists; the
     parts below hold its finishes, one option each */
  spec.ui = {
    tab: 'Bistro', title: 'Bistro', single: true,
    blurb: 'An 18 by 30 ft bistro for twenty-four, finished as one design: a zinc bar with six stools in front of a long mirror, globe lamps on a rail doubled in the glass, a buttoned red leather banquette with five marble tables for two, two round tables in the window, and a mosaic floor with a black border.',
    strip: [['paint', 1], ['feature', 1], ['wood', 1], ['seats', .8], ['floor', 1.2]],
    parts: [
      { id: 'paint', name: 'Walls', note: 'The paint above the panelling', opts: [['cream', 'Cream', '#ece4d0', { paint: '#ece4d0' }]] },
      { id: 'feature', name: 'Panelling', note: 'The panelling, the shopfront and the banquette base', opts: [['green', 'Dark green', '#2f4a3c', { feature: '#2f4a3c', featureGrain: 0 }]] },
      { id: 'floor', name: 'Floor', note: 'Cream mosaic with a black border', opts: [['mosaic', 'Cream mosaic', ['#e9e2d0', '#cdc3aa'], { floor: '#e9e2d0', floorB: '#cdc3aa', floorKind: 10 }]] },
      { id: 'wood', name: 'Bentwood', note: 'The chairs, the stools, the frames and the doors', opts: [['dark', 'Dark stained beech', '#3d2a1f', { wood: '#3d2a1f', woodGrain: .8 }]] },
      { id: 'seats', name: 'Banquette', note: 'Red leather', opts: [['red', 'Red leather', '#8f2f2a', { sofa: '#8f2f2a', sheen: .15, gloss: .25 }]] },
      { id: 'accent', name: 'Lemons', note: 'The dish on the bar', opts: [['lemon', 'Lemon', '#e2c044', { accent: '#e2c044' }]] },
      { id: 'joinery', name: 'Bar', note: 'The bar front, the cupboards and the service station', opts: [['mahogany', 'Mahogany', '#4a2a1c', { joinery: '#4a2a1c', joineryGrain: 1 }]] },
      { id: 'stone', name: 'Table tops', note: 'White marble', opts: [['white', 'White marble', ['#f2f0ea', '#9a9a94'], { stone: '#f2f0ea', vein: '#9a9a94' }]] },
      { id: 'fittings', name: 'Zinc', note: 'The bar top, the shelves, the rails and the lamp fittings', opts: [['zinc', 'Zinc', '#b8bcc0', { metal: [.5, .52, .54], rough: 2.1 }]] },
      { id: 'light', name: 'Lamp light', note: 'The colour of the lamps', opts: [['warm', 'Warm', '#ffd49a', { light: 'warm' }]] }
    ],
    looks: [
      { id: 'zinc', name: 'Zinc bar', line: 'A zinc bar in front of a long mirror, globe lamps on a rail, red leather, bentwood, dark green panelling and a mosaic floor',
        set: { paint: 'cream', feature: 'green', floor: 'mosaic', wood: 'dark', seats: 'red', accent: 'lemon', joinery: 'mahogany', stone: 'white', fittings: 'zinc', light: 'warm' },
        extra: { trim: '#efe7d3', linen: '#f2ebdc', ceramic: '#f1ede4', pot: '#6b3c12', cane: '#c9a878', fabric: '#e9dfc9', tile: '#f2efe6', tile2: '#1c1b1a', sanitary: '#1f3a28', glaze: .7, mirror: '#a9a291', tileB: [2, [1.25, 1.25, .1, 0], '#34322f'], art: ['#ece4d0', '#2f4a3c', '#8f2f2a'], mix: [1.6, .75], night: { day: .012, lamps: 3.9, exposure: 1.3 }, exposure: 1 } }
    ]
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = spec;
  else { host.Rooms = host.Rooms || {}; host.Rooms.bistro = spec; }
})(this);
