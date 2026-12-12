/* Island kitchen with a wet kitchen: an original design for a larger house, 22 ft by 19 ft, a 9 ft ceiling
   border and a tray over the island. Slab doors with long bar pulls.
   The wet kitchen (behind a black steel glass screen with a wide opening) does the heavy work: a washing
   machine, the sink under the window, the dishwasher, a three-burner hob under a steel chimney, drawers
   and a tall pantry. The dry kitchen has a tall wall (B) with the fridge, a built-in oven and microwave,
   a pantry and a lit crockery tower; a coffee niche between two tall units on wall D; and a ten-foot island
   with waterfall ends, four stools and three cone pendants.
   World: x west to east 0..264, z from the wet kitchen's window wall (A) 0..228. After a change: node tools/bake.js kitchen-island */
(function (host) {
  'use strict';
  var KK = typeof module !== 'undefined' && module.exports ? require('./kitchen-kit.js') : host.KitchenKit;
  var W = 264, L = 228, H = 114, HC = 108;
  var WALLS = {
    A: { len: W, o: [0, 0, 0], U: [1, 0, 0], N: [0, 0, 1] },          // the wet kitchen's run and window
    B: { len: L, o: [W, 0, 0], U: [0, 0, 1], N: [-1, 0, 0] },         // the tall wall
    C: { len: W, o: [W, 0, L], U: [-1, 0, 0], N: [0, 0, -1] },        // the door
    D: { len: L, o: [0, 0, L], U: [0, 0, -1], N: [1, 0, 0] }          // the coffee niche
  };
  var PZ = 72;                                                       // the glass screen
  var TRAY = [48, 100, 214, 206];
  var HOBX = 159;
  var ISL = [72, 118, 192, 160], IB = 144;                           // the island's top, and the back of its cabinets
  var PEND = [100, 132, 164], PY = 67.5;
  var DOWN = [[30, 40], [100, 40], [200, 40], [240, 100], [240, 150], [240, 190], [24, 104], [24, 168], [132, 214]];

  function make(K, style) {
    var M = K.M, box = K.box, rbox = K.rbox, plane = K.plane, piece = K.piece, group = K.group;
    var kk = KK(K, { HC: HC, door: 'slab', pull: 'bar', theme: style }), TOP = kk.TOP, WY0 = kk.WY0, CT = kk.CT;

    /* ---------------- walls ---------------- */
    var DETAIL = {
      A: function () { piece('wall', 'none'); kk.dado(0, 59.5, TOP, WY0); kk.dado(59.5, 96.5, TOP, 42.5); kk.dado(96.5, HOBX - 15, TOP, WY0); kk.dado(HOBX - 15, HOBX + 15, TOP, HC); kk.dado(HOBX + 15, 222, TOP, WY0); kk.window(62, 94, 46, 86, 2);
        kk.purifier(108, 39.5); kk.rail(121, 142, 54); kk.gasLine(HOBX + 16.5, TOP + 4.5, WY0); },
      B: function () { piece('wall', 'none'); },
      C: function () { piece('wall', 'none'); K.door(28, 64, 84); kk.window(96, 168, 30, 88, 3); K.picture(70, 44, 91, 80, 3, M.metal, 2.2); },
      D: function () { piece('wall', 'none'); kk.dado(84, 132, TOP, WY0); }
    };
    K.walls(spec, function (k) { DETAIL[k](); });
    K.floor(W, L, 2.2);

    group('furn');
    /* ---------------- the wet kitchen's run ---------------- */
    piece('run');
    kk.at([0, 0, 0], [0, 0, 1], function () {
      kk.baseRun([[0, 24, 'wm'], [24, 60, 'do'], [60, 96, 'sink'], [96, 120, 'dw'], [120, 144, 'dr3'], [144, 174, 'hob'], [174, 198, 'dr2'], [198, 222, 'do']]);
      kk.worktop(0, 222, { sink: { x: 78, w: 30 } });
      kk.hob(HOBX, 3, 28);
      K.reseed(41);
      kk.pot(HOBX - 8.4, 9.4, TOP + 1.35, 3.8);
      kk.cooker(HOBX, 15.2, TOP + 1.35, 4.2, .5);
      kk.dabba(126, 12, TOP);
      kk.kettle(138, 10, TOP);
      kk.mixer(186, 10, TOP);
      kk.jar(196.5, 6, TOP, 2.4, 8); kk.jar(201, 6, TOP, 2, 6);
      kk.board(211, 3.2, TOP, 12, 15, .13, M.wood);
      kk.bottle(40, 6, TOP, 2.2, 10, M.ceramic); kk.bottle(45, 6, TOP, 1.8, 8, M.linen);
      kk.dishRack(106, 12.5, TOP, 14);
      K.bush(117.5, 8, TOP, 3, 4, 10, 12, 6, M.pot);
    });

    /* ---------------- the screen: black steel frames, clear glass with a green edge, a reeded band at the
       bottom, and a wide opening ---------------- */
    piece('screen');
    var gap = [114, 154], fz = PZ;
    [[0, gap[0]], [gap[1], W]].forEach(function (q) {
      var n = Math.max(2, Math.round((q[1] - q[0]) / 22));
      for (var i = 0; i <= n; i++) { var x = K.lerp(q[0], q[1], i / n) - (i === n ? 1 : i ? .5 : 0); box(x, 0, fz - .6, x + 1, HC, fz + .6, M.black, 8, 'yY'); }
      [0, 18, 54, 84, HC - 1.2].forEach(function (y) { box(q[0], y, fz - .6, q[1], y + 1.2, fz + .6, M.black, 8, y ? '' : 'y'); });
      var e = q[0] === 0 ? q[1] : q[0], s = q[0] === 0 ? 1 : -1;                         // the glass's edge shows at the opening
      box(Math.min(e, e + s * .3), 1.2, fz - .2, Math.max(e, e + s * .3), HC - 1.2, fz + .2, M.paneEdge, 6, 'yY');
      group('see');
      plane([q[0], 1.2, fz + .05], [q[1] - q[0], 0, 0], [0, 16.8, 0], M.frost, 6);
      plane([q[1], 1.2, fz - .05], [-(q[1] - q[0]), 0, 0], [0, 16.8, 0], M.frost, 6);
      plane([q[0], 18, fz + .05], [q[1] - q[0], 0, 0], [0, HC - 19.2, 0], M.pane, 12);
      plane([q[1], 18, fz - .05], [-(q[1] - q[0]), 0, 0], [0, HC - 19.2, 0], M.pane, 12);
      group('furn');
    });
    box(gap[0], 84, fz - .6, gap[1], 85.2, fz + .6, M.black, 8);
    kk.occ([0, 0, fz - .6], [gap[0], 18, fz + .6]); kk.occ([gap[1], 0, fz - .6], [W, 18, fz + .6]);

    /* ---------------- the coffee niche on wall D ---------------- */
    piece('niche');
    kk.at([0, 0, L], [1, 0, 0], function () {
      kk.baseRun([[84, 108, 'dr3'], [108, 132, 'dr3']]);
      kk.worktop(84, 132);
      K.reseed(43);
      kk.coffee(97, 11, TOP);
      lathe2(113, 8, TOP);
      kk.jar(122, 6, TOP, 2, 7); kk.jar(126.4, 6, TOP, 2, 5);
    });
    function lathe2(x, z, y) { for (var i = 0; i < 4; i++) K.lathe(x, z, [[0, y + i * 3.6], [1.7, y + i * 3.6], [2, y + .4 + i * 3.6], [2.2, y + 3.4 + i * 3.6], [0, y + 3.5 + i * 3.6]], 18, M.ceramic, { step: 1 }); }

    /* ---------------- the island ---------------- */
    piece('island');
    kk.at([ISL[2] - 1.6, 0, IB], [0, 0, -1], function () {
      kk.baseRun([[0, 29.2, 'dr3'], [29.2, 58.4, 'do'], [58.4, 87.6, 'dr2'], [87.6, 116.8, 'dr3']], { d: IB - ISL[1] - .8 });
    });
    rbox(ISL[0] + 1.6, 0, IB - .2, ISL[2] - 1.6, CT, IB + .8, .2, M.cabBase, 6);
    for (var x = ISL[0] + 2.4; x < ISL[2] - 2.4; x += 2.2) rbox(x, 4, IB + .6, x + 1.9, CT - 1.4, IB + 1.5, .9, M.cabBase, 5);   // a fluted back
    box(ISL[0] + 1.6, 0, IB + .8, ISL[2] - 1.6, 3.6, IB + 1.2, M.black, 8, 'zZ');
    rbox(ISL[0], CT, ISL[1], ISL[2], TOP, ISL[3], .35, M.stone, 4);
    rbox(ISL[0], 0, ISL[1], ISL[0] + 1.6, CT + .2, ISL[3], .3, M.stone, 4);
    rbox(ISL[2] - 1.6, 0, ISL[1], ISL[2], CT + .2, ISL[3], .3, M.stone, 4);
    kk.occ([ISL[0], 0, ISL[1]], [ISL[2], TOP, ISL[3]]);
    K.reseed(45);
    if (kk.theme) kk.decor(116, 132, TOP); else kk.fruitBowl(116, 132, TOP);
    K.vase(150, 134, TOP, 10, 2.6, M.ceramic, 2);
    K.bush(150, 134, TOP + 9.6, 2, 4, 6, 10, 5, M.pot);
    kk.board(176, 130, TOP, 13, 16, 0, M.wood);
    [92, 120, 148, 176].forEach(function (x) { piece('stool', 'round'); kk.stool(x, 170, [0, 0, -1], false); });

    /* ---------------- by the door: a slim console under a picture, a tall plant in the corner ---------------- */
    piece('console');
    rbox(170, 29, L - 12.5, 198, 30.4, L - .6, .3, M.wood, 4);
    [[171, L - 11.5], [196, L - 11.5], [171, L - 1.6], [196, L - 1.6]].forEach(function (p) { box(p[0], 0, p[1], p[0] + 1, 29, p[1] + 1, M.black, 8, 'y'); });
    rbox(171.4, 8, L - 11.2, 196.6, 8.8, L - 1.2, .2, M.wood, 4);
    kk.occ([170, 0, L - 12.5], [198, 30.4, L - .6]);
    K.vase(178, L - 6.5, 30.4, 11, 2.4, M.ceramic, 1);
    K.bowl(190, L - 6.5, 30.4, 3.6, 2, M.pot);
    rbox(176, 8.8, L - 9.5, 190, 11.6, L - 3, .3, M.linen, 4);
    piece('plant', 'round');
    K.bush(250, 214, 0, 7, 14, 44, 20, 9, M.pot);

    /* ---------------- wall cabinets, lofts, the chimney, tall units (they fold with their walls) ---------------- */
    group('tallA');
    piece('upper', 'none');
    kk.at([0, 0, 0], [0, 0, 1], function () {
      kk.wallRun([[0, 60, 'door'], [60, 96, 'gap'], [96, 144, 'door'], [144, 174, 'gap'], [174, 222, 'door']], { ends: [false, false] });
      kk.chimney(HOBX, 30, 64, 'tee');
    }, 'A');
    piece('tall');
    kk.at([0, 0, 0], [0, 0, 1], function () { kk.tall([[222, 264, 'pantry']], { ends: [true, false] }); }, 'A');
    group('tallB');
    piece('tall');
    kk.at([W, 0, 0], [-1, 0, 0], function () {
      kk.tall([[80, 116, 'fridge'], [116, 140, 'otg'], [140, 164, 'pantry'], [164, 194, 'crock']], { ends: [true, true] });
    }, 'B');
    group('tallD');
    piece('upper', 'none');
    kk.at([0, 0, L], [1, 0, 0], function () {
      kk.wallRun([[84, 132, 'open']], { ends: [false, false] });
    }, 'D');
    piece('tall');
    kk.at([0, 0, L], [1, 0, 0], function () {
      kk.tall([[60, 84, 'pantry']], { ends: [true, false] });
      piece('tall');
      kk.tall([[132, 156, 'broom']], { ends: [false, true] });
    }, 'D');

    /* ---------------- ceiling and the pendants ---------------- */
    piece('ceiling', 'none');
    kk.ceiling(W, L, H, HC, TRAY, DOWN);
    var T = TRAY;
    [[0, 0, W, T[1] + .3], [0, T[3] - .3, W, L], [0, 0, T[0] + .3, L], [T[2] - .3, 0, W, L]].forEach(function (q) {
      plane([q[0], HC + .06, q[1]], [q[2] - q[0], 0, 0], [0, 0, q[3] - q[1]], M.trim, 12);
    });
    piece('pendants', 'none');
    PEND.forEach(function (x) { kk.pendant(x, 139, PY, 'cone', H); });
    kk.downs(DOWN, function (p) { return p[1] < 45 || p[0] > 230 || p[0] < 30; });
    kk.glow([78, 66, 3], 26, .07, 'A', 'day');
    kk.glow([W - 132, 60, L - 3], 40, .07, 'C', 'day');
    return kk.result({ tray: [T[0] - 5, T[1] - 5, T[2] + 5, T[3] + 5], blobs: [92, 120, 148, 176].map(function (x) { return [x, 170, 12, .3]; }) });
  }

  var spec = {
    id: 'kitchen-island', name: 'Island kitchen with utility', WALLS: WALLS, size: [W, L], H: H, Hc: HC, make: make, styles: ['warm-wood', 'black-stone', 'white-marble', 'sage-oak'], daynight: true,
    openings: [{ wall: 'A', u: [62, 94], y: [46, 86], kind: 'window' }, { wall: 'C', u: [28, 64], kind: 'door' }, { wall: 'C', u: [96, 168], y: [30, 88], kind: 'window' }],
    skirt: { A: [], B: [[0, 80], [194, L]], C: [[0, 28], [64, W]], D: [[0, 60], [156, L]] },
    tall: { tallA: 'A', tallB: 'B', tallD: 'D' }, keepCut: { tallA: 1, tallB: 1, tallD: 1 },
    caps: { A: [[222, 0, W, 25]], B: [[W - 25, 80, W, 194]], D: [[0, L - 84, 25, L - 60], [0, L - 156, 25, L - 132]] },
    softboxes: [[[.2, .205, .215], [48, H - 3, 100], [166, 0, 0], [0, 0, 106], [0, -1, 0]],
      [[.14, .145, .152], [8, H - 3, 6], [206, 0, 0], [0, 0, 60], [0, -1, 0]],
      [[.1, .103, .108], [62, 46, 3], [32, 0, 0], [0, 40, 0], [0, 0, 1]],
      [[.1, .103, .108], [W - 96, 30, L - 3], [-72, 0, 0], [0, 58, 0], [0, 0, -1]]],
    view: { hdr: true, chart: [[0, 0, 222, 25.5, 36], [-.2, 96, 25.5, 144, 36], [72.3, 118.3, 191.6, 159.6, 36]],   /* the worktops, lit per texel (tools/bake.js) */
      nightLift: 1.16, exposure: 1.45, balance: [1, .985, .965], start: { yaw: -36, pitch: 40 }, centre: [132, 30, 114], entry: [46, 206], look: [210, 46, 110],
      env: [132, 56, 140], rug: null, slab: HOBX, glows: [] }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = spec;
  else (host.Rooms = host.Rooms || {})['kitchen-island'] = spec;
})(typeof window !== 'undefined' ? window : this);
