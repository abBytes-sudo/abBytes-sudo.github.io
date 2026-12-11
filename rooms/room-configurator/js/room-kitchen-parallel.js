/* Parallel kitchen with a utility: an original design, 10 ft 6 in by 18 ft, a 9 ft ceiling border and a tray.
   Two facing runs make the galley; a frosted glass partition with an open slider closes off the utility
   at the far end, with its own sink, a washing machine and a tall broom unit under a window.
   West run (wall D): a built-in oven and microwave tower by the door, a bottle pull-out, drawers, the gas
   hob with the grain trolley under it and a glass chimney over it, a tall pantry at the partition.
   East run (wall B): the fridge in its own recess, drawers, the sink under a window with the dishwasher
   beside it, and a lit crockery tower by the door.
   World: x west to east 0..126, z from the utility's back wall (A) 0..216. After a change: node tools/bake.js kitchen-parallel */
(function (host) {
  'use strict';
  var KK = typeof module !== 'undefined' && module.exports ? require('./kitchen-kit.js') : host.KitchenKit;
  var W = 126, L = 216, H = 114, HC = 108;
  var WALLS = {
    A: { len: W, o: [0, 0, 0], U: [1, 0, 0], N: [0, 0, 1] },          // the utility's back wall and its window
    B: { len: L, o: [W, 0, 0], U: [0, 0, 1], N: [-1, 0, 0] },         // the sink run and its window
    C: { len: W, o: [W, 0, L], U: [-1, 0, 0], N: [0, 0, -1] },        // the door
    D: { len: L, o: [0, 0, L], U: [0, 0, -1], N: [1, 0, 0] }          // the cooking run
  };
  var PZ = 54;                                                       // the partition, utility side
  var TRAY = [32, 84, 94, 188];
  var DOWN = [[22, 96], [22, 128], [22, 166], [104, 112], [104, 146], [104, 184], [40, 32], [86, 32]];
  var HOBU = 72;                                                     // the hob, along the cooking run (u on wall D)

  function make(K, style) {
    var M = K.M, box = K.box, rbox = K.rbox, plane = K.plane, piece = K.piece, group = K.group;
    var kk = KK(K, { HC: HC, door: 'slab', pull: 'profile', theme: style }), TOP = kk.TOP, WY0 = kk.WY0;

    /* ---------------- walls ---------------- */
    var DETAIL = {
      A: function () { piece('wall', 'none'); kk.dado(0, 30.5, TOP, WY0); kk.dado(30.5, 89.5, TOP, 40.5); kk.dado(89.5, 104, TOP, WY0); kk.window(36, 84, 46, 84, 2); },
      B: function () { piece('wall', 'none'); kk.dado(96, 128.5, TOP, WY0); kk.dado(128.5, 171.5, TOP, 42.5); kk.dado(171.5, 192, TOP, WY0); kk.window(134, 166, 48, 86, 2); kk.purifier(181, 39.5); },
      C: function () { piece('wall', 'none'); K.door(45, 81, 84); },
      D: function () { piece('wall', 'none'); kk.dado(24, 136, TOP, WY0); kk.dado(57, 87, WY0, HC); kk.rail(28, 53, 54); kk.gasLine(HOBU + 17.5, TOP + 4.5, WY0); }
    };
    K.walls(spec, function (k) { DETAIL[k](); });
    K.floor(W, L, 2.2);

    group('furn');
    /* ---------------- the cooking run, west ---------------- */
    piece('run');
    kk.at([0, 0, L], [1, 0, 0], function () {
      kk.baseRun([[24, 33, 'bottle'], [33, 57, 'dr3'], [57, 87, 'hob'], [87, 111, 'dr2'], [111, 136, 'gas']]);
      kk.worktop(24, 136);
      kk.hob(HOBU, 4);
      K.reseed(21);
      kk.pot(HOBU + 8.1, 16.6, TOP + 1.35, 4.6);
      kk.cooker(HOBU - 8.1, 8.4, TOP + 1.35, 3.6, 2.6);
      kk.dabba(44, 12, TOP);
      kk.kettle(97, 9.5, TOP);
      kk.board(104, 3.2, TOP, 12, 15, .13, M.wood);
      kk.board(109, 4.4, TOP, 10, 12, .16, M.wood);
      kk.bottle(118, 6, TOP, 1.4, 11, M.black); kk.bottle(121.5, 6.5, TOP, 1.2, 9, M.pot);
      kk.jar(127, 6, TOP, 2, 6); kk.jar(131.5, 6, TOP, 2, 4.4);
    });
    /* ---------------- the sink run, east ---------------- */
    piece('run');
    kk.at([W, 0, 0], [-1, 0, 0], function () {
      kk.baseRun([[96, 120, 'dr3'], [120, 132, 'door'], [132, 168, 'sink'], [168, 192, 'dw']]);
      kk.worktop(96, 192, { sink: { x: 150, w: 30 } });
      K.reseed(23);
      kk.jar(100.5, 6, TOP, 2.4, 8); kk.jar(105, 6, TOP, 2, 6);
      if (kk.theme) kk.decor(114, 13, TOP); else kk.fruitBowl(114, 13, TOP);
      K.bush(126, 6, TOP, 3, 5, 12, 14, 7, M.pot);
      kk.bottle(165, 4, TOP, 1.2, 7, M.ceramic);
      kk.dishRack(182, 12.5, TOP, 14);
    });
    /* ---------------- the utility, along the back wall ---------------- */
    piece('utility');
    kk.at([0, 0, 0], [0, 0, 1], function () {
      kk.baseRun([[0, 26, 'wm'], [26, 48, 'door'], [48, 80, 'sink'], [80, 104, 'dr2']], { ends: [false, false] });
      kk.worktop(0, 104, { sink: { x: 64, w: 26 } });
      K.reseed(25);
      kk.bottle(10, 7, TOP, 2.2, 10, M.ceramic); kk.bottle(15, 7, TOP, 1.8, 8, M.linen);
      K.bush(94, 7, TOP, 3, 4, 10, 12, 6, M.pot);
    }, 'A');

    /* ---------------- the partition: glass in a frame, the slider standing open. Each theme its own:
       warm wood reeded glass in timber, three rails; charcoal clear glass in a fine black grid; white marble
       frosted glass in white French-door bars; sage reeded glass in oak with no rails ---------------- */
    piece('screen');
    var px0 = 25.8, px1 = 100.2, gap = [46, 80], fz = PZ + 1, fw = 1.3, th = kk.theme ? style : '';
    var FM = kk.frameM(), GL = th === 'black-stone' ? M.pane : M.frost;
    var RAIL = th === 'black-stone' ? 13 : th === 'white-marble' ? 18 : th === 'sage-oak' ? 0 : 26;
    group('see');
    [[px0, gap[0]], [gap[1], px1]].forEach(function (q) {
      plane([q[0] + fw, .6, fz], [q[1] - q[0] - 2 * fw, 0, 0], [0, HC - 1.2, 0], GL, 6);
      plane([q[1] - fw, .6, fz - .02], [-(q[1] - q[0] - 2 * fw), 0, 0], [0, HC - 1.2, 0], GL, 6);
    });
    plane([px0 + 1.6, .6, fz - 1.4], [gap[0] - px0 - 1.4, 0, 0], [0, HC - 1.2, 0], GL, 6);
    plane([gap[0] + .2, .6, fz - 1.42], [-(gap[0] - px0 - 1.4), 0, 0], [0, HC - 1.2, 0], GL, 6);   // the slider, open behind the fixed pane
    group('furn');
    [[px0, gap[0]], [gap[1], px1]].forEach(function (q) {
      if (RAIL) for (var y = 30; y < HC - 10; y += RAIL) box(q[0], y, fz - .35, q[1], y + (th === 'black-stone' ? .45 : .7), fz + .35, FM, 8);
      /* the fine grid and the French doors have uprights too */
      if (th === 'black-stone' || th === 'white-marble') { var mx = (q[0] + q[1]) / 2; box(mx - .25, 0, fz - .35, mx + .25, HC, fz + .35, FM, 8, 'yY'); }
      if (th === 'white-marble') box(q[0], 34, fz - .5, q[1], 36.2, fz + .5, FM, 8);
    });
    [px0, gap[0] - fw, gap[1], px1 - fw].forEach(function (x) { box(x, 0, fz - .6, x + fw + (th === 'sage-oak' || th === 'warm-wood' ? .6 : 0), HC, fz + .6, FM, 8, 'yY'); });
    box(gap[0] + .2 - 1, 0, fz - 1.9, gap[0] + .2, HC - .9, fz - 1.0, FM, 8, 'yY');                // the slider's own stile
    box(px0, HC - 1.6, fz - 1.9, px1, HC, fz + .6, FM, 8, 'Y');
    box(px0, 0, fz - 1.9, px1, .9, fz + .6, FM, 8, 'y');
    kk.occ([px0, 0, fz - 1.8], [px1, HC, fz + .5]);

    /* ---------------- wall cabinets, lofts, the chimney (they fold with their walls) ---------------- */
    group('tallD');
    piece('upper', 'none');
    kk.at([0, 0, L], [1, 0, 0], function () {
      kk.wallRun([[24, 57, 'door'], [57, 87, 'gap'], [87, 111, 'glass'], [111, 136, 'door']]);
      kk.chimney(HOBU, 30, 64, 'glass');
    }, 'D');
    piece('tall');
    kk.at([0, 0, L], [1, 0, 0], function () {
      kk.tall([[0, 24, 'otg']], { ends: [false, true] });
      piece('tall');
      kk.tall([[136, 160, 'pantry']], { ends: [true, false] });
    }, 'D');
    group('tallB');
    piece('upper', 'none');
    kk.at([W, 0, 0], [-1, 0, 0], function () {
      kk.wallRun([[96, 128, 'door'], [128, 172, 'gap'], [172, 192, 'glass']]);
    }, 'B');
    piece('tall');
    kk.at([W, 0, 0], [-1, 0, 0], function () {
      kk.tall([[58, 96, 'fridge']], { ends: [true, true] });
      piece('tall');
      kk.tall([[192, 216, 'crock']], { ends: [true, false] });
    }, 'B');
    group('tallA');
    piece('upper', 'none');
    kk.at([0, 0, 0], [0, 0, 1], function () {
      kk.wallRun([[0, 30, 'door'], [30, 90, 'gap'], [90, 104, 'door']]);
    }, 'A');
    piece('tall');
    kk.at([0, 0, 0], [0, 0, 1], function () { kk.tall([[104, 126, 'broom']], { ends: [true, false] }); }, 'A');

    /* ---------------- ceiling ---------------- */
    piece('ceiling', 'none');
    kk.ceiling(W, L, H, HC, TRAY, DOWN);
    /* each theme's own pendants, two down the middle of the aisle, high enough to walk under */
    if (kk.theme) { piece('pendants', 'none'); [114, 158].forEach(function (z) { kk.pendant(W / 2, z, 84, 'dome', H); }); }
    var T = TRAY;
    [[0, 0, W, T[1] + .3], [0, T[3] - .3, W, L], [0, 0, T[0] + .3, L], [T[2] - .3, 0, W, L]].forEach(function (q) {
      plane([q[0], HC + .06, q[1]], [q[2] - q[0], 0, 0], [0, 0, q[3] - q[1]], M.trim, 12);
    });
    kk.downs(DOWN, function (p) { return p[0] < 25 || p[0] > 100; });
    kk.glow([60, 64, 3], 34, .07, 'A', 'day');
    kk.glow([W - 3, 67, 150], 26, .07, 'B', 'day');
    return kk.result({ tray: [T[0] - 5, T[1] - 5, T[2] + 5, T[3] + 5] });
  }

  var spec = {
    id: 'kitchen-parallel', name: 'Parallel kitchen', WALLS: WALLS, size: [W, L], H: H, Hc: HC, make: make, styles: ['warm-wood', 'black-stone', 'white-marble', 'sage-oak'], daynight: true,
    openings: [{ wall: 'A', u: [36, 84], y: [46, 84], kind: 'window' }, { wall: 'B', u: [134, 166], y: [48, 86], kind: 'window' }, { wall: 'C', u: [45, 81], kind: 'door' }],
    skirt: { A: [], B: [[26, PZ]], C: [[26, 45], [81, 100]], D: [[161, L - 26]] },
    tall: { tallA: 'A', tallB: 'B', tallD: 'D' }, keepCut: { tallA: 1, tallB: 1, tallD: 1 },
    caps: { A: [[104, 0, 126, 25]], B: [[W - 25, 58, W, 96], [W - 25, 192, W, L]], D: [[0, L - 24, 25, L], [0, 56, 25, 80]] },
    softboxes: [[[.2, .205, .215], [30, H - 3, 60], [66, 0, 0], [0, 0, 140], [0, -1, 0]],
      [[.1, .103, .108], [W - 3, 46, 128], [0, 0, 44], [0, 40, 0], [-1, 0, 0]],
      [[.08, .083, .088], [30, 46, 3], [58, 0, 0], [0, 40, 0], [0, 0, 1]]],
    view: { hdr: true, chart: [[0, 0, 104, 25.5, 36], [-.2, 80, 25.5, 192, 36], [100.5, 96, 126, 192, 36]],   /* the worktops, lit per texel (tools/bake.js) */
      exposure: 1.45, balance: [1, .985, .965], start: { yaw: -128, pitch: 40 }, centre: [63, 30, 108], entry: [64, 211], look: [62, 33, 70],
      env: [63, 56, 130], rug: null, slab: L - HOBU, glows: [] }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = spec;
  else (host.Rooms = host.Rooms || {})['kitchen-parallel'] = spec;
})(typeof window !== 'undefined' ? window : this);
