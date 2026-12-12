/* L-shaped kitchen with a breakfast counter: an original design, 16 ft by 14 ft, a 9 ft ceiling border
   and a tray. Shaker doors with bar pulls.
   The long arm (wall A) runs from a magic corner to the sink under the window, the dishwasher, then a
   built-in oven and microwave tower and the fridge in its own recess. The short arm (wall D) carries the
   gas hob with the cutlery drawer and the grain trolley under it, a steel chimney over it, a bottle
   pull-out and a tall pantry at its end. A lit crockery tower stands on wall B, and a breakfast counter
   with a waterfall top, three stools and three glass globes sits in the middle.
   World: x west to east 0..192, z from the window wall (A) 0..168. After a change: node tools/bake.js kitchen-l */
(function (host) {
  'use strict';
  var KK = typeof module !== 'undefined' && module.exports ? require('./kitchen-kit.js') : host.KitchenKit;
  var W = 192, L = 168, H = 114, HC = 108;
  var WALLS = {
    A: { len: W, o: [0, 0, 0], U: [1, 0, 0], N: [0, 0, 1] },          // the long arm and the window
    B: { len: L, o: [W, 0, 0], U: [0, 0, 1], N: [-1, 0, 0] },         // the crockery tower
    C: { len: W, o: [W, 0, L], U: [-1, 0, 0], N: [0, 0, -1] },        // the door
    D: { len: L, o: [0, 0, L], U: [0, 0, -1], N: [1, 0, 0] }          // the short arm and the hob
  };
  var TRAY = [40, 40, 160, 148];
  var HOBU = 92;                                                     // the hob along wall D (u = L - z)
  var CTR = [60, 95.2, 132, 126], CB = 114;                          // the breakfast counter's top, and the back of its cabinets
  var PEND = [72, 96, 120], PZ = 110, PY = 67.5;
  var DOWN = [[40, 20], [92, 22], [140, 20], [20, 52], [20, 100], [20, 132], [176, 128], [176, 60]];

  function make(K, style) {
    var M = K.M, box = K.box, rbox = K.rbox, plane = K.plane, piece = K.piece, group = K.group;
    var kk = KK(K, { HC: HC, door: 'shaker', pull: 'bar', theme: style }), TOP = kk.TOP, WY0 = kk.WY0, CT = kk.CT;

    /* ---------------- walls ---------------- */
    var DETAIL = {
      A: function () { piece('wall', 'none'); kk.dado(0, 69.5, TOP, WY0); kk.dado(69.5, 110.5, TOP, 44.5); kk.dado(110.5, 132, TOP, WY0); kk.window(72, 108, 46, 86, 2); kk.purifier(116, 39.5); },
      B: function () { piece('wall', 'none'); },
      C: function () { piece('wall', 'none'); K.door(10, 46, 84); },
      D: function () { piece('wall', 'none'); kk.dado(36, HOBU - 15, TOP, WY0); kk.dado(HOBU - 15, HOBU + 15, TOP, HC); kk.dado(HOBU + 15, L, TOP, WY0); kk.rail(38, 61, 54); kk.gasLine(HOBU + 17.5, TOP + 4.5, WY0); }
    };
    K.walls(spec, function (k) { DETAIL[k](); });
    K.floor(W, L, 2.2);

    group('furn');
    piece('run');
    /* the long arm: the magic corner, drawers, the sink under the window, the dishwasher */
    kk.at([0, 0, 0], [0, 0, 1], function () {
      kk.baseRun([[25, 46, 'corner'], [46, 72, 'dr3'], [72, 108, 'sink'], [108, 132, 'dw']]);
      kk.worktop(25.8, 132, { sink: { x: 90, w: 30 } });
      K.reseed(31);
      kk.coffee(124, 13, TOP);
      kk.jar(41, 5.5, TOP, 2.4, 8); kk.jar(46, 5.5, TOP, 2, 6); kk.jar(50.2, 5.5, TOP, 1.6, 4.6);
      kk.dishRack(62, 11, TOP, 14);
      kk.bottle(104, 4, TOP, 1.2, 7, M.ceramic);
      K.bush(32, 9, TOP, 3, 5, 12, 14, 7, M.pot);
    });
    /* the short arm: a bottle pull-out, the hob with the cutlery drawer and grain trolley under it, drawers,
       a blind corner behind the magic corner's doors */
    piece('run');
    kk.at([0, 0, L], [1, 0, 0], function () {
      kk.baseRun([[36, 62, 'do'], [62, 77, 'bottle'], [77, 107, 'hob'], [107, 131, 'dr2'], [131, 143, 'door'], [143, 168, 'none']]);
      kk.worktop(36, 168);
      kk.hob(HOBU, 4);
      K.reseed(33);
      kk.pot(HOBU - 8.1, 8.4, TOP + 1.35, 4.2);
      kk.cooker(HOBU + 8.1, 16.6, TOP + 1.35, 4.2, .4);
      kk.kettle(115, 9.5, TOP);
      kk.mixer(125, 10, TOP);
      kk.dabba(66, 12, TOP);
      kk.board(136, 3.2, TOP, 12, 15, .13, M.wood);
      kk.board(141, 4.4, TOP, 9, 12, .16, M.wood);
      kk.bottle(71.5, 5.5, TOP, 1.4, 11, M.black); kk.bottle(74.6, 6.5, TOP, 1.2, 9, M.pot);
    });

    /* ---------------- the breakfast counter: cabinets facing the kitchen, a panelled back, a waterfall top ---------------- */
    piece('counter');
    kk.at([CTR[2] - 1.6, 0, CB], [0, 0, -1], function () {
      kk.baseRun([[0, 22.4, 'dr3'], [22.4, 46.4, 'do'], [46.4, 68.8, 'dr3']], { d: CB - CTR[1] - .8 });
    });
    rbox(CTR[0] + 1.6, 0, CB - .2, CTR[2] - 1.6, CT, CB + .8, .2, M.cabBase, 6);
    for (var x = CTR[0] + 3; x < CTR[2] - 3; x += 11.2) K.panel(x, 4, Math.min(x + 10.2, CTR[2] - 3), CT - 1.6, M.cabBase, CB + .8, [[0, 0], [0, .18], [.25, .3], [.75, .3], [1, .1], [1, 0]]);
    box(CTR[0] + 1.6, 0, CB + .8, CTR[2] - 1.6, 3.6, CB + 1.2, M.black, 8, 'zZ');
    rbox(CTR[0], CT, CTR[1], CTR[2], TOP, CTR[3], .35, M.stone, 4);
    rbox(CTR[0], 0, CTR[1], CTR[0] + 1.6, CT + .2, CTR[3], .3, M.stone, 4);
    rbox(CTR[2] - 1.6, 0, CTR[1], CTR[2], CT + .2, CTR[3], .3, M.stone, 4);
    kk.occ([CTR[0], 0, CTR[1]], [CTR[2], TOP, CTR[3]]);
    K.reseed(35);
    if (kk.theme) kk.decor(92, 108, TOP); else kk.fruitBowl(92, 108, TOP);
    /* on the island's other end, each theme its own: a turned wood bowl of lemons, a black vase with a branch,
       a white jug of flowers, a terracotta crock of herbs */
    if (style === 'warm-wood') kk.fruitBowl(124, 110, TOP);
    else if (style === 'black-stone') { K.vase(124, 110, TOP, 12, 2.6, M.black, 1); K.stems(124, 110, TOP + 12, 16, 3); }
    else if (style === 'white-marble') { K.vase(124, 110, TOP, 8, 2.8, M.ceramic, 0); K.stems(124, 110, TOP + 8, 11, 5); }
    else if (style === 'sage-oak') K.bush(124, 110, TOP, 2.6, 4.4, 6, 12, 5, M.pot);
    else { K.vase(124, 110, TOP, 9, 2.4, M.ceramic, 1); K.bush(124, 110, TOP + 8.6, 2, 4, 6, 10, 5, M.pot); }
    PEND.forEach(function (x) { piece('stool', 'round'); kk.stool(x, 136, [0, 0, -1], false); });

    /* ---------------- wall cabinets, lofts, the chimney, tall units (they fold with their walls) ---------------- */
    group('tallA');
    piece('upper', 'none');
    kk.at([0, 0, 0], [0, 0, 1], function () {
      kk.wallRun([[0, 70, 'door'], [70, 110, 'gap'], [110, 132, 'open']], { ends: [false, false] });
    }, 'A');
    piece('tall');
    kk.at([0, 0, 0], [0, 0, 1], function () { kk.tall([[132, 156, 'otg'], [156, 192, 'fridge']], { ends: [true, false] }); }, 'A');
    group('tallD');
    piece('upper', 'none');
    kk.at([0, 0, L], [1, 0, 0], function () {
      kk.wallRun([[36, 77, 'door'], [77, 107, 'gap'], [107, 131, 'glass'], [131, 154, 'door']], { ends: [true, false] });
      kk.chimney(HOBU, 30, 64, 'tee');
    }, 'D');
    piece('tall');
    kk.at([0, 0, L], [1, 0, 0], function () { kk.tall([[12, 36, 'pantry']], { ends: [true, true] }); }, 'D');
    group('tallB');
    piece('tall');
    kk.at([W, 0, 0], [-1, 0, 0], function () { kk.tall([[62, 92, 'crock']], { ends: [true, true] }); }, 'B');

    /* ---------------- ceiling and the globes ---------------- */
    piece('ceiling', 'none');
    kk.ceiling(W, L, H, HC, TRAY, DOWN);
    var T = TRAY;
    [[0, 0, W, T[1] + .3], [0, T[3] - .3, W, L], [0, 0, T[0] + .3, L], [T[2] - .3, 0, W, L]].forEach(function (q) {
      plane([q[0], HC + .06, q[1]], [q[2] - q[0], 0, 0], [0, 0, q[3] - q[1]], M.trim, 12);
    });
    piece('pendants', 'none');
    PEND.forEach(function (x) { kk.pendant(x, PZ, PY, 'globe', H, 4.2); });
    kk.downs(DOWN, function (p) { return p[0] < 30 || p[1] < 30; });
    kk.glow([90, 66, 3], 28, .07, 'A', 'day');
    return kk.result({ tray: [T[0] - 5, T[1] - 5, T[2] + 5, T[3] + 5], blobs: PEND.map(function (x) { return [x, 136, 12, .3]; }) });
  }

  var spec = {
    id: 'kitchen-l', name: 'L-shaped kitchen', say: 'L-shaped kitchen', WALLS: WALLS, size: [W, L], H: H, Hc: HC, make: make, styles: ['warm-wood', 'black-stone', 'white-marble', 'sage-oak'], daynight: true,
    openings: [{ wall: 'A', u: [72, 108], y: [46, 86], kind: 'window' }, { wall: 'C', u: [10, 46], kind: 'door' }],
    skirt: { A: [], B: [[25, 62], [92, L]], C: [[0, 10], [46, W]], D: [[0, 12]] },
    tall: { tallA: 'A', tallB: 'B', tallD: 'D' }, keepCut: { tallA: 1, tallB: 1, tallD: 1 },
    caps: { A: [[132, 0, W, 25]], B: [[W - 25, 62, W, 92]], D: [[0, L - 36, 25, L - 12]] },
    softboxes: [[[.2, .205, .215], [40, H - 3, 40], [120, 0, 0], [0, 0, 108], [0, -1, 0]],
      [[.1, .103, .108], [72, 46, 3], [36, 0, 0], [0, 40, 0], [0, 0, 1]]],
    view: { hdr: true, chart: [[25.5, 0, 132, 25.5, 36], [-.2, 0, 25.5, 132, 36], [60.3, 95.6, 131.6, 125.7, 36]],   /* the worktops, lit per texel (tools/bake.js) */
      exposure: 1.45, balance: [1, .985, .965], start: { yaw: 54, pitch: 38 }, centre: [96, 30, 84], entry: [176, 156], look: [40, 42, 44],
      env: [96, 56, 84], rug: null, slab: L - HOBU, glows: [] }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = spec;
  else (host.Rooms = host.Rooms || {})['kitchen-l'] = spec;
})(typeof window !== 'undefined' ? window : this);
