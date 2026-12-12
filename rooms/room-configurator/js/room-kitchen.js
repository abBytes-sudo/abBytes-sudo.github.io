/* The kitchen: an original design, 20 ft by 16 ft with a 9 ft ceiling border and a 9 ft 6 in tray.
   Built on js/kit.js: sizes in inches, walls in their own axes (u along the wall as you face it,
   y up, d into the room). After any change here run:  node tools/bake.js kitchen
   World: x west to east 0..240, z from the cooking wall 0..192.
   The cooking wall (A) has the window over the sink, a run of base drawers, wall cabinets, and a
   full-height backsplash that also clads the hood. The tall units (B) hold the pantry, the ovens,
   the fridge and a lit display cabinet. The island has a waterfall top, a fluted back and three stools. */
(function (host) {
  'use strict';
  var PI = Math.PI;
  function KK() { return typeof module !== 'undefined' && module.exports ? require('./kitchen-kit.js') : host.KitchenKit; }
  var W = 240, L = 192, H = 114, HC = 108;

  var WALLS = {
    A: { len: W, o: [0, 0, 0], U: [1, 0, 0], N: [0, 0, 1] },          // the cooking wall and the window
    B: { len: L, o: [W, 0, 0], U: [0, 0, 1], N: [-1, 0, 0] },         // the tall units
    C: { len: W, o: [W, 0, L], U: [-1, 0, 0], N: [0, 0, -1] },        // behind the stools: the door
    D: { len: L, o: [0, 0, L], U: [0, 0, -1], N: [1, 0, 0] }          // panelled
  };
  var PL = 4, CT = 34.4, TOP = 36;                                     // plinth top, carcass top, worktop top
  var RUN = 215, DEEP = 25;                                            // the base run along A ends at the tall units
  var HOB = 171, SINK = 42;
  var TD = 25, TZ = 126;                                               // the tall units: depth, and where they end along B
  var ISL = [72, 74, 174, 114], ISB = 100;                             // the island's top, and where its cabinets end on the stool side
  var PEND = [95, 123, 151], PZ = 92, PY = 68;                         // the pendants: x, z, rim height
  var DOWN = [[34, 26], [100, 26], [136, 26], [206, 26], [207, 72], [207, 112], [60, 172], [120, 172], [180, 172], [20, 84], [20, 132], [226, 160]];
  /* downlights up in the tray, a ring round the island: over the aisle, the stool side and either end */
  var TRAY_DOWN = [[64, 52], [122, 52], [180, 52], [52, 94], [194, 94], [64, 136], [122, 136], [180, 136]];

  function make(K, style) {
    var M = K.M, box = K.box, rbox = K.rbox, lathe = K.lathe, tube = K.tube, plane = K.plane, surf = K.surf, range = K.range,
        lerp = K.lerp, within = K.within, facing = K.facing, piece = K.piece, group = K.group;
    var kk = KK()(K, { HC: HC, theme: style });

    /* ---------------- joinery helpers (in a frame where x runs along the units, z out of them) ---------------- */
    var HBAR = { h: 1 };
    /* a slim bar pull standing off the front on two posts */
    function bar(a, b, d) {
      var l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      tube(function (s) { return [lerp(a[0], b[0], s), lerp(a[1], b[1], s), a[2]]; }, .27, Math.max(2, Math.ceil(l / 5)), 8, M.metal);
      [.07, .93].forEach(function (k) {
        var x = lerp(a[0], b[0], k), y = lerp(a[1], b[1], k);
        tube(function (s) { return [x, y, d + (a[2] - d) * s]; }, .19, 1, 6, M.metal);
      });
    }
    /* one door or drawer front at z = d, with a shadow gap round it */
    function front(x0, x1, y0, y1, d, m, pull) {
      if (kk.theme) { kk.front(x0, x1, y0, y1, d, m, pull ? (pull.h ? 'top' : { v: pull.v, y: pull.y }) : null); return; }
      var g = .12;
      rbox(x0 + g, y0 + g, d - .75, x1 - g, y1 - g, d, .12, m, 7);
      if (!pull) return;
      if (pull.h) {
        var l = Math.min(15, (x1 - x0) * .46), cx = (x0 + x1) / 2, y = y1 - 2;
        bar([cx - l / 2, y, d + .95], [cx + l / 2, y, d + .95], d);
      } else {
        var x = pull.v === 'l' ? x0 + 2 : x1 - 2;
        bar([x, pull.y[0], d + .95], [x, pull.y[1], d + .95], d);
      }
    }
    /* a run of base cabinets x0..x1, depth d. Units: [from, to, kind]: 'dr' three drawers,
       'pan' two deep drawers, 'do' a pair of doors, 'dw' the dishwasher's panel */
    function baseRun(units, d, m) {
      var x0 = units[0][0], x1 = units[units.length - 1][1];
      box(x0, 0, 0, x1, PL, d - 3, M.black, 8, 'yz');
      box(x0, PL, 0, x1, CT, d - .75, M.black, 8, 'yYz');
      plane([x0 + 1, PL - .06, d - 2.6], [x1 - x0 - 2, 0, 0], [0, 0, 1.1], M.cove, 8);   // a strip of light in the toe kick
      units.forEach(function (u) {
        var a = u[0], b = u[1], k = u[2];
        if (k === 'dr') { front(a, b, PL, 15.4, d, m, HBAR); front(a, b, 15.4, 26.6, d, m, HBAR); front(a, b, 26.6, CT, d, m, HBAR); }
        else if (k === 'pan') { front(a, b, PL, 19, d, m, HBAR); front(a, b, 19, CT, d, m, HBAR); }
        else if (k === 'do') { var mid = (a + b) / 2; front(a, mid, PL, CT, d, m, { v: 'r', y: [22, 31] }); front(mid, b, PL, CT, d, m, { v: 'l', y: [22, 31] }); }
        else if (k === 'dw') {
          /* the dishwasher: its panel, a steel control strip along the top, a long bar pull, a vent in the plinth */
          front(a, b, PL, CT - 2.4, d, m, null);
          rbox(a + .12, CT - 2.3, d - .75, b - .12, CT - .1, d + .05, .1, M.steel, 6);
          bar([a + 3, CT - 5.2, d + .95], [b - 3, CT - 5.2, d + .95], d);
          for (var vy = .9; vy < PL - .5; vy += .7) box(a + 2, vy, d - 2.98, b - 2, vy + .3, d - 2.9, M.black, 8, 'z');
        }
        else front(a, b, PL, CT, d, m, HBAR);
      });
    }
    /* an oven: a dark frame, a black glass door, a bar handle along the top */
    function oven(x0, x1, y0, y1, d, small) {
      rbox(x0 + .1, y0 + .1, d - .75, x1 - .1, y1 - .1, d, .15, M.black, 6);
      plane([x0 + 1.3, y0 + 1.3, d + .03], [x1 - x0 - 2.6, 0, 0], [0, y1 - y0 - 6.4, 0], M.screen, 6);
      plane([x0 + 1.3, y1 - 4.2, d + .03], [x1 - x0 - 2.6, 0, 0], [0, 2.9, 0], M.black, 6);
      var mc = (x0 + x1) / 2;
      plane([mc - 1.8, y1 - 3.2, d + .05], [3.6, 0, 0], [0, 1, 0], M.cove, 6);                   // the clock
      [mc - 6, mc + 6].forEach(function (x) { kk.diskV(x, y1 - 2.75, d + .06, 0, .85, M.steel, 16); });
      bar([x0 + 3.2, y1 - 6, d + 1.3], [x1 - 3.2, y1 - 6, d + 1.3], d);
    }
    function disk(cx, cz, r0, r1, y, m, up) {
      surf(range(20), [0, 1], function (s, t) { var th = s * 2 * PI, r = t ? r1 : r0; return [cx + r * Math.cos(th), y, cz + r * Math.sin(th)]; }, m,
        { n: function () { return [0, up ? 1 : -1, 0]; } });
    }
    function ball(cx, cy, cz, r, m, stretch) {
      var k = stretch || 1, P = [];
      for (var i = 0; i <= 8; i++) { var a = -PI / 2 + PI * i / 8; P.push([Math.max(0, r * Math.cos(a)), cy + r * k * Math.sin(a)]); }
      lathe(cx, cz, P, 16, m, { step: 1 });
    }

    /* ---------------- walls ---------------- */
    var DETAIL = {
      A: function () {
        /* the backsplash: an upstand under the window, to the wall cabinets, and full height round the hob */
        piece('wall', 'none');
        box(0, TOP, 0, 78, 38.6, .9, M.splash, 4, 'zy');
        box(78, TOP, 0, 120, 54, .9, M.splash, 4, 'zy');
        box(120, TOP, 0, RUN, HC, .9, M.splash, 4, 'zy');
        kk.window(14, 70, 44, 98, 2);
        kk.purifier(113, 37.2); kk.rail(123, 148, 52.5); kk.gasLine(HOB + 19, TOP + 4.5, 52);
      },
      B: function () {
        piece('wall', 'none');
        K.panel(134, 12, 186, 98);
        K.picture(144, 44, 176, 82, 4, M.metal, 2.4);
      },
      C: function () {
        piece('wall', 'none');
        K.door(168, 204, 84);
        K.panel(12, 12, 74, 98); K.panel(82, 12, 158, 98);
        K.picture(96, 46, 144, 76, 5, M.metal, 2.4);
      },
      D: function () {
        piece('wall', 'none');
        K.panel(14, 12, 76, 98); K.panel(84, 12, 156, 98);
      }
    };
    K.walls(spec, function (k) { DETAIL[k](); });

    /* ---------------- floor ---------------- */
    K.floor(W, L, 2.2);

    group('furn');
    /* ---------------- the run along the cooking wall ---------------- */
    piece('run');
    baseRun([[0, 24, 'dr'], [24, 60, 'do'], [60, 84, 'dw'], [84, 120, 'dr'], [120, 150, 'dr'], [150, 192, 'pan'], [192, RUN, 'dr']], DEEP, M.cabBase);
    /* the worktop, with the sink cut out of it */
    var S0 = SINK - 16, S1 = SINK + 16, Z0 = 4.5, Z1 = 19.5;
    rbox(0, CT, Z1, RUN, TOP, DEEP + .8, .3, M.stone, 4);
    box(0, CT, 0, S0, TOP, Z1, M.stone, 4, 'zZ');
    box(S1, CT, 0, RUN, TOP, Z1, M.stone, 4, 'zZ');
    box(S0, CT, 0, S1, TOP, Z0, M.stone, 4, 'zx');
    /* an undermounted basin: faces turned inwards */
    var sy = 25.5, sh = CT - sy;
    plane([S0 + .4, sy, Z1 - .2], [S1 - S0 - .8, 0, 0], [0, 0, -(Z1 - Z0 - .4)], M.black, 4);
    plane([S0 + .4, sy, Z0 + .2], [S1 - S0 - .8, 0, 0], [0, sh, 0], M.black, 4);
    plane([S0 + .4, sy, Z1 - .2], [0, sh, 0], [S1 - S0 - .8, 0, 0], M.black, 4);
    plane([S0 + .4, sy, Z0 + .2], [0, sh, 0], [0, 0, Z1 - Z0 - .4], M.black, 4);
    plane([S1 - .4, sy, Z0 + .2], [0, 0, Z1 - Z0 - .4], [0, sh, 0], M.black, 4);
    disk(SINK + 6, (Z0 + Z1) / 2, 0, 1.6, sy + .05, M.metal, true);
    /* the tap: a round base, a tall arched spout, a side lever */
    lathe(SINK, 2.4, [[0, TOP], [1.4, TOP], [1.4, TOP + .5], [.75, TOP + 1.1], [.62, TOP + 2]], 20, M.metal);
    tube(function (s) {
      if (s < .4) return [SINK, lerp(TOP + 2, TOP + 15, s / .4), 2.4];
      if (s < .8) { var a = (s - .4) / .4 * PI; return [SINK, TOP + 15 + 5 * Math.sin(a), 7.4 - 5 * Math.cos(a)]; }
      return [SINK, lerp(TOP + 15, TOP + 12.4, (s - .8) / .2), 12.4];
    }, .52, 40, 10, M.metal);
    tube(function (s) { return [SINK + .5 + 3.4 * s, TOP + 6.5 + .9 * s, 2.4]; }, .22, 3, 6, M.metal);
    lathe(SINK + 4.6, 2.6, [[0, TOP], [.9, TOP], [.9, TOP + 4.6], [.4, TOP + 5.1], [.2, TOP + 6.2], [0, TOP + 6.2]], 14, M.ceramic);
    /* the hob: black glass with printed rings */
    /* the hob: four gas burners on black glass, brass caps, cast-iron supports, knobs along the front */
    kk.hob(HOB, 4, 34);

    /* what stands on the run */
    piece('props', 'none');
    K.reseed(61);
    /* a pot on the hob */
    var py = TOP + 1.35;
    lathe(HOB - 9.2, 8.6, [[0, py + .1], [5, py + .1], [5.2, py + .6], [5.2, py + 5.4], [5.5, py + 5.6], [4.6, py + 6.2], [1.2, py + 6.8], [.7, py + 7.6], [0, py + 7.7]], 32, M.black, { step: 1 });
    [-1, 1].forEach(function (k) { tube(function (s) { return [HOB - 9.2 + k * (5.2 + 1.3 * Math.sin(PI * s)), py + 4.6, 8.6 + (s - .5) * 3]; }, .3, 6, 6, M.metal); });
    kk.cooker(HOB + 9.18, 16.6, py, 4.3, .35);
    kk.mixer(145, 11, TOP);
    /* the coffee machine under the wall cabinets */
    rbox(92, TOP, 4, 107, TOP + 14.5, 16.5, .9, M.black, 4);
    rbox(91.6, TOP + 11.4, 4.4, 107.4, TOP + 14.8, 17.4, .7, M.metal, 4);
    rbox(94, TOP, 13, 105, TOP + 1, 18.2, .3, M.metal, 4);
    lathe(99.5, 14.6, [[0, TOP + 9], [1.6, TOP + 9], [1.7, TOP + 11.4], [0, TOP + 11.4]], 18, M.metal);
    tube(function (s) { return [99.5, TOP + 8.6, 14.6 + 6 * s]; }, .45, 3, 8, M.black);
    lathe(97.4, 15.6, [[0, TOP + 1], [1.2, TOP + 1], [1.6, TOP + 3.6], [0, TOP + 3.4]], 16, M.ceramic);
    plane([94.5, TOP + 6, 16.53], [9, 0, 0], [0, 4, 0], M.screen, 6);
    /* boards leaning on the backsplash, oil and salt on a small tray */
    [[198, 15, .2], [206, 12, -.1]].forEach(function (b, i) {
      var a = .13 + i * .04, X = [Math.cos(b[2]), 0, -Math.sin(b[2])], Y = [-Math.sin(a) * Math.sin(b[2]), Math.cos(a), -Math.sin(a) * Math.cos(b[2])];
      within(K.frameOf([b[0], TOP, 3.4 + i * 1.6], X, Y, K.cross(X, Y)), function () {
        K.seed(i * 9 + 3, 0);
        rbox(-6.5 + i, 0, 0, 6.5 - i, b[1], .9, .4, M.wood, 4);
        rbox(-1.6, b[1] - .4, 0, 1.6, b[1] + 3.4, .9, .9, M.wood, 4);
        K.seed(0, 0);
      });
    });
    K.tray(120.5, 6, 136, 16, TOP, M.wood);
    K.vase(124, 10.5, TOP + .35, 10, 1.6, M.ceramic, 1);
    K.vase(129, 11, TOP + .35, 7.5, 1.5, M.pot, 1);
    K.bowl(133, 11, TOP + .35, 2.2, 1.6, M.ceramic);
    /* herbs by the window */
    K.bush(70.5, 9, TOP, 3.2, 5, 12, 14, 7, M.pot);
    K.bowl(10, 12, TOP, 5.5, 3, M.ceramic);
    [[8.6, 11.2], [11.2, 13], [10.4, 10.2]].forEach(function (p) { ball(p[0], TOP + 2.9, p[1], 1.45, M.accent, 1.15); });

    /* ---------------- the island ---------------- */
    piece('island');
    within(facing([ISL[2] - 1.6, 0, ISB], [0, 0, -1]), function () {
      var w = ISL[2] - ISL[0] - 3.2, t = w / 3;
      baseRun([[0, t, 'dr'], [t, 2 * t, 'pan'], [2 * t, w, 'dr']], ISB - ISL[1] - 2, M.cabBase);
    });
    /* the waterfall top: one slab over and down both ends */
    rbox(ISL[0], CT, ISL[1], ISL[2], TOP, ISL[3], .3, M.stone, 4);
    rbox(ISL[0], -.4, ISL[1], ISL[0] + 1.6, CT + .3, ISL[3], .3, M.stone, 4);
    rbox(ISL[2] - 1.6, -.4, ISL[1], ISL[2], CT + .3, ISL[3], .3, M.stone, 4);
    /* the stool side: a recessed plinth and a fluted panel */
    var fx0 = ISL[0] + 1.6, fx1 = ISL[2] - 1.6, fn = 40;
    box(fx0, 0, ISB - 3, fx1, 3, ISB, M.black, 8, 'yY');
    surf(range(fn * 8), range(4), function (s, t) {
      var x = lerp(fx0, fx1, s), f = (s * fn) % 1, q = 2 * f - 1;
      return [x, lerp(3, CT, t), ISB + .15 + .55 * Math.sqrt(Math.max(0, 1 - q * q))];
    }, M.cabBase, { out: function () { return [0, 0, 1]; } });
    /* on the island: a bowl of lemons, a vase of stems, a board with a jug */
    piece('props', 'none');
    K.reseed(71);
    K.bowl(104, 90, TOP, 7, 3.4, M.ceramic);
    [[101.5, 88.6], [105.5, 87.8], [106.6, 91.8], [102.4, 92.6], [104.2, 90.2, 1]].forEach(function (p) { ball(p[0], TOP + (p[2] ? 4.4 : 3), p[1], 1.6, M.accent, 1.2); });
    if (kk.theme) kk.decor(144, 88, TOP); else { K.vase(144, 86, TOP, 12.5, 3.1, M.ceramic, 1); K.stems(144, 86, TOP + 12.2, 20, 5); }
    K.seed(5, 0); rbox(150, TOP, 93, 168, TOP + 1, 105, .4, M.wood, 4); K.seed(0, 0);
    K.vase(162, 99, TOP + 1, 6, 2.2, M.pot, 0);
    K.bookStack(120, TOP, 104, 2, 10, 8, .3);

    /* the stools, on the south side of the island facing it */
    function stool(cx, cz) {
      within(facing([cx, 0, cz], [0, 0, -1]), function () {
        [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (q) {
          tube(function (s) { return [q[0] * lerp(6.1, 7.5, s), lerp(24, 0, s), q[1] * lerp(6.1, 7.5, s)]; }, function (s) { return .46 - .08 * s; }, 3, 8, M.metal);
        });
        var r = lerp(6.1, 7.5, 15 / 24);
        [[[-r, r], [r, r]], [[-r, -r], [r, -r]], [[-r, -r], [-r, r]], [[r, -r], [r, r]]].forEach(function (e) {
          tube(function (s) { return [lerp(e[0][0], e[1][0], s), 9, lerp(e[0][1], e[1][1], s)]; }, .3, 3, 6, M.metal);
        });
        rbox(-7.4, 23.4, -7.4, 7.4, 24.4, 7.4, .35, M.metal, 4);
        K.soft(-8, 24.2, -8, 8, 27.4, 8.2, 1.7, M.sofa, { crown: .8, seed: cx });
        [-5.4, 5.4].forEach(function (x) { tube(function (s) { return [x, lerp(24.2, 31.5, s), lerp(-7.2, -7.9, s)]; }, .34, 3, 6, M.metal); });
        K.soft(-7.8, 28.4, -10.2, 7.8, 35.2, -7.6, 1.3, M.sofa, { belly: .5, seed: cx + 3 });
      });
    }
    PEND.forEach(function (x, i) { piece('stool', 'round'); if (kk.theme) kk.stool(x + (i - 1) * 2, 125, [0, 0, -1], false); else stool(x + (i - 1) * 2, 125); });

    /* ---------------- the pendants over the island ---------------- */
    piece('light', 'none');
    if (kk.theme) PEND.forEach(function (x) { kk.pendant(x, PZ, PY, 'dome', H); });
    else PEND.forEach(function (x) {
      var y = PY;
      lathe(x, PZ, [[0, H - 1], [2.6, H - .9], [2.8, H - .1], [0, H]], 24, M.pendant);
      tube(function (s) { return [x, lerp(H - 1, y + 8.6, s), PZ]; }, .18, 8, 6, M.pendant);
      lathe(x, PZ, [[6.6, y], [6.55, y + .6], [6.15, y + 2.8], [5, y + 5.4], [3.2, y + 7.4], [1.3, y + 8.4], [.6, y + 8.7], [0, y + 8.8]], 44, M.pendant, { step: .9 });
      lathe(x, PZ, [[.6, y + 8.1], [3, y + 6.9], [4.8, y + 4.9], [6, y + 2.3], [6.45, y + .3]], 44, M.shade, { step: 1 });
      lathe(x, PZ, [[0, y + 2.2], [.9, y + 2.6], [1.2, y + 3.6], [1, y + 4.7], [0, y + 5.1]], 14, M.bulb);
    });

    /* a small tree in the far corner */
    piece('plant', 'round');
    K.tree(222, 172, 9, 16, 76, 9);

    /* ---------------- on the cooking wall: wall cabinets, shelves, the hood (they fold with it) ---------------- */
    group('tallA');
    piece('upper', 'none');
    if (!(kk.theme && kk.theme.wall === 'glass')) box(78, 54, 0, 120, HC - .1, 13.2, M.black, 8, 'z');
    box(77.6, 53.9, 0, 78, HC, 14, M.cabWall, 6, 'z'); box(120, 53.9, 0, 120.4, HC, 14, M.cabWall, 6, 'z');
    plane([78, HC - .08, 0], [0, 0, 14], [42, 0, 0], M.cabWall, 6);
    if (kk.theme && kk.theme.wall === 'glass') kk.litBox(78, 120, 54, HC - .1, 14, M.cabWall, true);
    else { front(78, 99, 54, HC - .1, 14, M.cabWall, { v: 'r', y: [55.6, 63] }); front(99, 120, 54, HC - .1, 14, M.cabWall, { v: 'l', y: [55.6, 63] }); }
    plane([79, 53.94, 3], [40, 0, 0], [0, 0, 1.1], M.cove, 6);
    /* the chimney: a slanted black glass face on a steel body, two lights underneath, under a flue clad in the backsplash */
    kk.chimney(HOB, 36, 64, 'glass', { m: M.splash, w: 26, d: 13 });
    /* open shelves either side, each with a strip of light underneath */
    [[124, 147], [195, RUN - 2]].forEach(function (q) {
      [62, 82].forEach(function (y) {
        rbox(q[0], y, .9, q[1], y + 1.5, 10.4, .25, M.wood, 4);
        plane([q[0] + .8, y - .05, 2.2], [q[1] - q[0] - 1.6, 0, 0], [0, 0, 1.1], M.cove, 6);
      });
    });
    K.reseed(81);
    K.vase(128.5, 6, 63.5, 9, 2.6, M.ceramic, 2); K.vase(134.5, 6, 63.5, 6.5, 2.2, M.ceramic, 2);
    K.bowl(142, 6, 63.5, 3.8, 2, M.pot); K.bowl(142, 6, 65.5, 3.4, 1.8, M.pot);
    K.bookRow(125, 136, 83.5, 2, 9);
    K.vase(142, 6, 83.5, 8, 2.4, M.pot, 1);
    K.bowl(199.5, 6, 63.5, 4, 2.2, M.ceramic); K.vase(208, 6, 63.5, 11, 2.4, M.ceramic, 1);
    K.bush(204, 6, 83.5, 2.6, 4, 10, 12, 4, M.ceramic);
    K.vase(198, 6, 83.5, 6, 2, M.pot, 0);

    /* ---------------- the tall units on the east wall (they fold with it) ---------------- */
    group('tallB');
    piece('tall');
    within(facing([W, 0, 0], [-1, 0, 0]), function () {
      var d = TD, top = HC - .1;
      box(0, 0, 0, TZ, PL, d - 3, M.black, 8, 'yz');
      box(0, PL, 0, 96, top, d - .75, M.black, 8, 'yYz');
      plane([0, top + .02, 0], [0, 0, d], [TZ, 0, 0], M.cabTall, 6);
      box(96, PL, 0, TZ, 30, d - .75, M.black, 8, 'yYz');
      box(96, 84, 0, TZ, top, d - .75, M.black, 8, 'yYz');
      /* the pantry */
      front(0, 30, PL, 84, d, M.cabTall, { v: 'r', y: [34, 66] });
      front(0, 30, 84, top, d, M.cabTall);
      /* the ovens: a warming drawer, an oven, a combination oven */
      front(30, 60, PL, 15, d, M.cabTall, HBAR);
      oven(30, 60, 15, 42.5, d);
      oven(30, 60, 42.5, 61, d, true);
      front(30, 60, 61, 84, d, M.cabTall, { v: 'r', y: [62.4, 70] });
      front(30, 60, 84, top, d, M.cabTall);
      /* the fridge behind one tall panel */
      front(60, 96, PL, 84, d, M.cabTall, { v: 'l', y: [30, 70] });
      front(60, 96, 84, top, d, M.cabTall);
      /* the lit display cabinet: drawers under it, a cupboard over it */
      front(96, TZ, PL, 30, d, M.cabTall, HBAR);
      front(96, TZ, 84, top, d, M.cabTall);
      var x0 = 96, x1 = TZ, y0 = 30, y1 = 84, b = 1.4;
      rbox(x0, y0, 0, x0 + b, y1, d, .1, M.cabTall, 6); rbox(x1 - b, y0, 0, x1, y1, d, .1, M.cabTall, 6);
      rbox(x0 + b, y0, 0, x1 - b, y0 + 1.2, d, .1, M.cabTall, 6); rbox(x0 + b, y1 - 1.2, 0, x1 - b, y1, d, .1, M.cabTall, 6);
      plane([x0 + b, y0 + 1.2, .6], [x1 - x0 - 2 * b, 0, 0], [0, y1 - y0 - 2.4, 0], M.cabTall, 4);
      [48, 66].forEach(function (y) {
        rbox(x0 + b, y, .6, x1 - b, y + .7, d - 2.2, .1, M.cabTall, 6);
        plane([x0 + b + .4, y - .04, d - 4.4], [x1 - x0 - 2 * b - .8, 0, 0], [0, 0, 1], M.cove, 6);
      });
      plane([x0 + b + .08, y0 + 1.25, d - 3.6], [0, y1 - y0 - 2.5, 0], [0, 0, 1], M.cove, 8);
      plane([x1 - b - .08, y0 + 1.25, d - 2.6], [0, 0, -1], [0, y1 - y0 - 2.5, 0], M.cove, 8);
      /* a slim metal frame for the glazed door */
      var g = .1, fz = d - .1;
      [[x0 + g, y0 + g, x0 + .9, y1 - g], [x1 - .9, y0 + g, x1 - g, y1 - g], [x0 + .9, y0 + g, x1 - .9, y0 + .9], [x0 + .9, y1 - .9, x1 - .9, y1 - g]].forEach(function (q) { box(q[0], q[1], fz, q[2], q[3], d + .3, M.metal, 6, 'z'); });
      bar([x1 - 2.2, 50, d + .95], [x1 - 2.2, 62, d + .95], d);
      /* plates, bowls and jars inside */
      K.reseed(91);
      [101, 107.5].forEach(function (x, i) { for (var k = 0; k < 6 - i; k++) lathe(x + 3, 9, [[0, y0 + 1.2 + k * .6], [4.2, y0 + 1.2 + k * .6], [4.6, y0 + 1.7 + k * .6], [0, y0 + 1.6 + k * .6]], 28, M.ceramic, { step: 1 }); });
      K.vase(119, 10, y0 + 1.2, 12, 2.6, M.pot, 0);
      K.bowl(102.5, 10, 48.7, 4.2, 3.2, M.ceramic); K.bowl(111, 10, 48.7, 4.2, 3.2, M.ceramic); K.bowl(111, 10, 51.9, 3.6, 2.6, M.ceramic);
      K.vase(120, 9, 48.7, 9, 2.2, M.ceramic, 2);
      [101, 105, 109].forEach(function (x) { K.vase(x, 8, 66.7, 6.2, 1.5, M.pot, 1); });
      K.bowl(118, 10, 66.7, 5, 2.4, M.pot);
      /* the open end */
      box(TZ, 0, 0, TZ + 1, top, d, M.cabTall, 6, 'xzY');
    });

    /* ---------------- ceiling ---------------- */
    kk.ceiling(W, L, H, HC, [40, 40, 200, 154], DOWN);
    TRAY_DOWN.forEach(function (p) { disk(p[0], p[1], 0, 1.3, H - .12, M.downlight, false); disk(p[0], p[1], 1.3, 2.2, H - .2, M.metal, false); });
    /* a backing just above the border so its seams with the tray's lip never show the cove's glow */
    [[0, 0, W, 40.3], [0, 153.7, W, L], [0, 0, 40.3, L], [199.7, 0, W, L]].forEach(function (q) {
      plane([q[0], HC + .06, q[1]], [q[2] - q[0], 0, 0], [0, 0, q[3] - q[1]], M.trim, 12);
    });
  }

  var GLOWS = [
    [42, 70, 3, 44, .07, 'A', 'day'], [HOB - 10, 63.5, 10, 4, .07, 'A'], [HOB + 10, 63.5, 10, 4, .07, 'A'],
    [W - 6, 57, 111, 14, .06, 'B', 'lamp']
  ];
  PEND.forEach(function (x) { GLOWS.push([x, PY + 3, PZ, 15, .15, null]); });
  DOWN.forEach(function (p) { GLOWS.push([p[0], HC - .5, p[1], 5, .3, 'ceil']); });
  TRAY_DOWN.forEach(function (p) { GLOWS.push([p[0], H - .5, p[1], 5, .3, 'ceil']); });

  var spec = {
    id: 'kitchen', name: 'Kitchen', WALLS: WALLS, size: [W, L], H: H, Hc: HC, make: make, styles: ['warm-wood', 'black-stone', 'white-marble', 'sage-oak'], daynight: true,
    openings: [{ wall: 'A', u: [14, 70], y: [44, 98], kind: 'window' }, { wall: 'C', u: [168, 204], kind: 'door' }],
    skirt: { A: [], B: [[TZ + 1, L]], C: [[0, 168], [204, W]], D: [[0, L - DEEP - 1]] },
    tall: { tallA: 'A', tallB: 'B' },
    caps: { B: [[W - TD, 0, W, TZ + 1]] }, keepCut: { tallB: 1 },
    softboxes: [
      [[.29, .297, .31], [40, H - 3, 40], [160, 0, 0], [0, 0, 114], [0, -1, 0]],
      [[.15, .155, .162], [3, 24, 32], [0, 0, 150], [0, 70, 0], [1, 0, 0]],
      /* the open floor and the far corner: a soft fill from the door side, toward wall D and the plant */
      [[.09, .092, .096], [200, 12, 186], [0, 0, -60], [0, 72, 0], [-1, 0, 0]]
    ],
    /* the lamps, brighter than the kit's: the strips and the tray cove, and the dome pendants */
    emit: { cove: [9.3, 6.6, 3.3], shade: [1.65, 1.25, .72], bulb: [39, 27, 13] },
    view: {
      hdr: true,
      chart: [[0, 0, RUN, DEEP + 1, TOP], [ISL[0], ISL[1], ISL[2], ISL[3], TOP]],   // the worktops, lit per texel (tools/bake.js)
      finish: {
        ao: .85, lamp: .5, soft: 260, nightFill: .075, grade: [.2, 1.06], vignette: .3, tray: [35, 35, 205, 159],
        boxes: [
          [[0, 4.3, 0], [RUN - .4, CT + 1.2, DEEP - .5]], [[0, 0, 0], [RUN - .4, 4.3, DEEP - 3.2]],            // the run, its toe kick
          [[W - TD + .6, 0, 0], [W, HC, TZ - .5]],                                                              // the tall units
          [[ISL[0] + 2.2, 4.3, 76.6], [ISL[2] - 2.2, CT, ISB - .4]], [[ISL[0] + 2.2, 0, 79], [ISL[2] - 2.2, 4.3, ISB - 3]],
          [[ISL[0] + .5, CT + .4, ISL[1] + .5], [ISL[2] - .5, TOP - .4, ISL[3] - .5]],
          [[ISL[0] + .4, 0, ISL[1] + .4], [ISL[0] + 1.2, CT, ISL[3] - .4]], [[ISL[2] - 1.2, 0, ISL[1] + .4], [ISL[2] - .4, CT, ISL[3] - .4]],
          [[78.4, 54.4, 0], [119.6, HC, 13.4]], [[150.4, 64.4, 0], [191.6, 81.7, 19]], [[158.4, 82, 0], [183.6, HC, 12.5]],   // wall cabinets, chimney, flue
          [[124.4, 62.3, 1], [146.6, 63.2, 10]], [[124.4, 82.3, 1], [146.6, 83.2, 10]], [[195.4, 62.3, 1], [RUN - 2.4, 63.2, 10]], [[195.4, 82.3, 1], [RUN - 2.4, 83.2, 10]],
          [[92.4, TOP, 4.4], [106.6, TOP + 14, 16]], [[214, 0, 164], [230, 15, 180]]                          // coffee machine, tree pot
        ],
        casters: [[[78, 54, 0], [120, HC, 14]], [[150, 64, 0], [192, 82, 19.5]], [[158, 82, 0], [184, HC, 13]], [[124, 62, .9], [147, 63.5, 10.4]], [[124, 82, .9], [147, 83.5, 10.4]],
          [[195, 62, .9], [RUN - 2, 63.5, 10.4]], [[195, 82, .9], [RUN - 2, 83.5, 10.4]]],
        spots: DOWN.map(function (d) { return [d[0], HC - .3, d[1], 1500, .6, .88, d[1] < 30 ? 1 : 0]; })
          .concat(TRAY_DOWN.map(function (d) { return [d[0], H - .3, d[1], 1500, .6, .88, 0]; }))
          .concat([[HOB - 10, 63.6, 10, 420, .3, .7, 0], [HOB + 10, 63.6, 10, 420, .3, .7, 0]])
          .concat(PEND.map(function (x) { return [x, PY + 1.5, PZ, 560, .05, .55, 0]; })),
        lines: [[80, 53.8, 3.6, 118, 53.8, 3.6, 6],
          [124.8, 61.9, 2.75, 146.2, 61.9, 2.75, 4.5], [124.8, 81.9, 2.75, 146.2, 81.9, 2.75, 4.5],
          [195.8, 61.9, 2.75, RUN - 2.8, 61.9, 2.75, 4.5], [195.8, 81.9, 2.75, RUN - 2.8, 81.9, 2.75, 4.5],
          [1, 3.9, 22.95, RUN - 1, 3.9, 22.95, 2.5], [ISL[0] + 2.6, 3.9, 78.05, ISL[2] - 2.6, 3.9, 78.05, 2.5]],
        blobs: PEND.map(function (x, i) { return [x + (i - 1) * 2, 125, 12, .3]; })
      },
      exposure: 1.45, nightLift: 1.1, balance: [1.0, .985, .965],
      start: { yaw: -36, pitch: 38 }, centre: [120, 30, 96],
      entry: [44, 180], look: [150, 38, 20],
      env: [120, 56, 120], rug: null, slab: HOB + .9,
      glows: GLOWS
    }
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = spec;
  else (host.Rooms = host.Rooms || {}).kitchen = spec;
})(this);
