/* The dining room: an original design, 14 ft by 12 ft with a 9 ft 2 in ceiling border and a 10 ft
   tray over the table, the way a dining room sits off the living room on a builder floor. A crockery
   unit with lit glass uppers on the far wall, a window with curtains on the right, a sideboard under a
   feature wall on the left, the door from the living room behind you. Four styles, one for each look.
   Built on js/kit.js, js/forms.js, js/fixtures.js and js/furniture.js. After any change here run:
   node tools/bake.js dining        World: x west to east 0..168, z from the crockery wall 0..144. */
(function (host) {
  'use strict';
  var PI = Math.PI;
  var W = 168, L = 144, H = 120, HC = 110;

  var WALLS = {
    A: { len: W, o: [0, 0, 0], U: [1, 0, 0], N: [0, 0, 1] },          // the crockery unit
    B: { len: L, o: [W, 0, 0], U: [0, 0, 1], N: [-1, 0, 0] },         // the window
    C: { len: W, o: [W, 0, L], U: [-1, 0, 0], N: [0, 0, -1] },        // the door from the living room
    D: { len: L, o: [0, 0, L], U: [0, 0, -1], N: [1, 0, 0] }          // the sideboard and the feature wall
  };
  var STYLES = ['walnut', 'ivory', 'teak', 'charcoal'];
  var CX = 84, CZ = 72;                                                // the middle of the table
  var TRAY = [36, 28, 132, 116];
  var DOWN = [[52, 13], [84, 13], [116, 13], [15, 46], [15, 98], [153, 46], [153, 98], [64, 131], [104, 131]];
  var SKIRT = { A: [[0, 36], [132, W]], B: [[0, L]], C: [[0, 10.4], [51.6, W]], D: [[0, L]] };

  function make(K, style) {
    var M = K.M, box = K.box, rbox = K.rbox, tube = K.tube, plane = K.plane, surf = K.surf, range = K.range,
        lerp = K.lerp, within = K.within, facing = K.facing, piece = K.piece, group = K.group;
    var glows = [];
    var glow = function (x, y, z, r, k, tag) { glows.push([x, y, z, r, k, tag || null]); };
    /* a wall's own axes moved off it by d (inside a wall's detail, where the frame is the wall's): for
       things that hang on a panelled or fluted wall */
    var off = function (d) { return K.frameOf([0, 0, d], [1, 0, 0], [0, 1, 0], [0, 0, 1]); };

    /* ---------------- shared parts ---------------- */
    /* chairs along both long sides of a table that runs along x from z0 to z1 */
    function chairsAlong(xs, z0, z1, w, d, o) {
      xs.forEach(function (x) {
        piece('chair'); within(facing([x, 0, z0 + 3.5 - d], [0, 0, 1]), function () { K.diningChair(w, d, o); });
        if (o.southBench) return;
        piece('chair'); within(facing([x, 0, z1 - 3.5 + d], [0, 0, -1]), function () { K.diningChair(w, d, o); });
      });
    }
    function chairsRound(n, r, w, d, o, a0) {
      for (var i = 0; i < n; i++) {
        var a = (a0 || 0) + i * 2 * PI / n, c = Math.cos(a), s = Math.sin(a), k = r - 4 + d;
        piece('chair'); within(facing([CX + c * k, 0, CZ + s * k], [-c, 0, -s]), function () { K.diningChair(w, d, o); });
      }
    }
    /* the sideboard on wall D (u = 144 - z), with a lamp, a bowl and a vase on it */
    function westSideboard(o) {
      piece('sideboard');
      within(K.wallFrame(WALLS.D), function () { K.sideboard(36, 108, o.h || 31, 18, o); });
      var y = o.h || 31;
      piece('sideboard-things', 'none');
      K.reseed(23);
      K.tableLamp(8.5, 100, y, .86);
      glow(8.5, y + 17, 100, 10, .12);
      K.bowl(9, 70, y, 5.2, 2.6, o.bowlM === undefined ? M.ceramic : o.bowlM);
      K.vase(8, 46, y, 11, 2.6, M.pot, 1); K.stems(8, 46, y + 11, 16, 5);
      K.bookStack(4, y, 56, 3, 9, 7, .2);
    }
    /* the window on wall B, the curtains and their pole (they go with the wall when it folds) */
    function curtains() {
      group('tallB');
      piece('curtain', 'none');
      within(K.wallFrame(WALLS.B), function () {
        K.pole(20, 124, 103.5, 6.2);
        K.drape(22, 44, .4, 102.8, 6.2, .4, 6.2); K.drape(100, 122, .4, 102.8, 6.2, 1.3, 6.2);
        group('sheerB');                                    // a voile: drawn last, the glazing bars show through it
        surf(range(110), range(20), function (s, t) {
          var y = .6 + 102 * t;
          return [lerp(40, 104, s), y, 3.3 + .45 * Math.sin(s * 2 * PI * 19) + .15 * Math.sin(s * 2 * PI * 47)];
        }, M.sheer, { out: function () { return [0, 0, 1]; } });
      });
    }
    /* things on the table: a runner or a tray, a bowl, candles */
    /* a place laid for one at (x, z), the diner towards (dx, dz): a charger, a plate, a folded napkin, a glass */
    function setting(x, z, dx, dz, y, o) {
      var sx = -dz, sz = dx;                                                // to the diner's right
      K.plate(x, z, y, 6.2, o.chargerM === undefined ? M.metal : o.chargerM);
      K.plate(x, z, y + .45, 4.8, M.ceramic);
      rbox(x - sx * 8 - 1.6, y, z - sz * 8 - 2.6 + dz * 1, x - sx * 8 + 1.6, y + .5, z - sz * 8 + 2.6 + dz * 1, .2, M.linen, 3);
      var was = K.groupNow(); K.group('clear');
      var gx = x + sx * 6.5 - dx * 5.5, gz = z + sz * 6.5 - dz * 5.5;
      K.lathe(gx, gz, [[0, y], [1.5, y], [1.5, y + .25], [.22, y + .5], [.22, y + 3.6], [1.4, y + 4.6], [1.6, y + 7.2], [1.45, y + 7.2], [1.3, y + 4.8], [0, y + 4.3]], 18, M.clear, { step: 99 });
      K.group(was);
    }
    function tableThings(y, o) {
      piece('table-things', 'none');
      K.reseed(61);
      (o.places || []).forEach(function (p) { setting(p[0], p[1], p[2], p[3], y + (o.runner ? 0 : 0), o); });
      if (o.runner) rbox(CX - 30, y, CZ - 4.6, CX + 30, y + .15, CZ + 4.6, .05, M.linen, 4);
      if (o.round) { K.tray(CX - 7, CZ - 7, CX + 7, CZ + 7, y, M.wood); K.bowl(CX, CZ, y + .35, 5, 2.8, M.ceramic); return; }
      K.bowl(CX, CZ, y + (o.runner ? .15 : 0), 6, 3, o.bowlM === undefined ? M.ceramic : o.bowlM);
      [[-14, 0, 6], [-18, 2, 4.4], [16, -1, 5.2]].forEach(function (c) { K.candle(CX + c[0], CZ + c[1], y + (o.runner ? .15 : 0), c[2], 1.1); });
      K.vase(CX + 22, CZ + 1, y + (o.runner ? .15 : 0), 8, 2.2, M.ceramic, 0); K.stems(CX + 22, CZ + 1, y + 8 + (o.runner ? .15 : 0), 12, 4);
    }

    /* ================= the four styles ================= */
    var ST = {};

    /* ---- walnut and brass: a fluted walnut feature wall, a marble-topped table on walnut slab ends,
            curved upholstered chairs, a crockery unit with fluted doors and a marble back, brass rings ---- */
    ST.walnut = {
      skirt: { A: SKIRT.A, B: SKIRT.B, C: SKIRT.C, D: [[0, 20], [124, L]] },
      cornice: false,
      bands: function () { return [[0, HC, M.paint]]; },
      D: function () {
        K.flutes(20, 124, 0, HC, 0, { pitch: 2.1, depth: .65, gap: .18, m: M.feature });
        [20, 124].forEach(function (u) { box(u - .3, 0, 0, u + .3, HC, 1.1, M.metal, 8, 'z'); });
      },
      hang: function () {
        within(off(1), function () { K.picture(50, 46, 94, 84, 1, M.metal, 2.6); });
      },
      furnish: function () {
        piece('crockery'); K.crockery(36, 132, { front: 'flute', n: 4, bays: 4, up: [52, 92], top: 98, backM: M.stone, frameM: M.metal });
        westSideboard({ front: 'flute', n: 3, legs: 'pin', legM: M.metal, topM: M.stone, lift: 6 });
        piece('table'); K.diningTable(CX, CZ, 84, 40, 30, { top: 'rect', m: M.stone, base: 'slab', baseM: M.wood, th: 1.4 });
        chairsAlong([56, 84, 112], CZ - 20, CZ + 20, 20, 21, { kind: 'uph', m: M.sofa, frameM: M.wood, arch: 1.2, backH: 34, roll: true, piping: M.wood });
        tableThings(30, { runner: true, places: [[56, CZ - 12, 0, -1], [84, CZ - 12, 0, -1], [112, CZ - 12, 0, -1], [56, CZ + 12, 0, 1], [84, CZ + 12, 0, 1], [112, CZ + 12, 0, 1]] });
        piece('light', 'none'); K.ringLight(CX, CZ, H, 36, 14, 9.5); glow(CX, 80, CZ, 30, .07);
      },
      rug: [26, 34, 142, 110]
    };

    /* ---- ivory classic: moulded panels on the walls, a cornice, white marble, an oval table on two
            turned pedestals, high-backed chairs in velvet, a crockery unit between closed towers,
            a chandelier ---- */
    ST.ivory = {
      skirt: SKIRT, cornice: K.CORNICE,
      bands: function () { return [[0, HC, M.paint]]; },
      A: function () { K.panels(4, 32, 10, 98, 1, 0, M.paint); K.panels(136, 164, 10, 98, 1, 0, M.paint); },
      B: function () { K.panels(6, 28, 10, 98, 1, 0, M.paint); K.panels(116, 138, 10, 98, 1, 0, M.paint); },
      C: function () { K.panels(58, 162, 10, 98, 3, 4, M.paint); },
      D: function () { K.panels(8, 136, 40, 98, 3, 4, M.paint); K.rail(0, L, 34, M.trim); },
      hang: function () {
        within(off(0), function () { K.picture(54, 50, 90, 86, 0, M.metal, 3.2); });
        [22, 122].forEach(function (u) { K.sconce(u, 70); glow(5, 66, L - u, 7, .16); });
      },
      furnish: function () {
        piece('crockery'); K.crockery(36, 132, { front: 'panel', n: 4, bays: 3, sides: 15, up: [52, 94], top: 100, backM: M.stone, frameM: M.metal, knob: true });
        westSideboard({ front: 'panel', n: 3, legs: 'peg', topM: M.stone, lift: 7, knob: true });
        piece('table'); K.diningTable(CX, CZ, 90, 46, 30, { top: 'oval', n: 2.2, m: M.stone, base: 'twin', baseM: M.wood, th: 1.5 });
        chairsAlong([58, 84, 110], CZ - 23, CZ + 23, 20, 22, { kind: 'uph', m: M.sofa, frameM: M.wood, arch: 2.8, backH: 39, lean: 2.8 });
        tableThings(30, { runner: true, places: [[58, CZ - 14, 0, -1], [84, CZ - 15, 0, -1], [110, CZ - 14, 0, -1], [58, CZ + 14, 0, 1], [84, CZ + 15, 0, 1], [110, CZ + 14, 0, 1]] });
        piece('light', 'none'); K.chandelier(CX, CZ, H, 31, 8, 12.5); glow(CX, 88, CZ, 28, .09);
      },
      rug: [24, 30, 144, 114]
    };

    /* ---- teak and cane: a lime-washed terracotta wall, a round teak table on a pedestal, six cane
            chairs, a crockery unit with cane doors, a woven dome over the table ---- */
    ST.teak = {
      skirt: SKIRT, cornice: false,
      bands: function (k) { return k === 'D' ? [[0, HC, M.feature]] : [[0, HC, M.paint]]; },
      hang: function () {
        within(off(0), function () { K.picture(40, 48, 64, 80, 2, M.wood, 2.2); K.picture(70, 48, 104, 80, 0, M.wood, 2.2); });
      },
      furnish: function () {
        piece('crockery'); K.crockery(36, 132, { front: 'cane', n: 4, bays: 4, up: [52, 90], top: 90, backM: M.feature, frameM: M.wood, frameW: 1.1 });
        westSideboard({ front: 'cane', n: 3, legs: 'peg', topM: M.wood, lift: 8 });
        piece('table', 'round'); K.diningTable(CX, CZ, 58, 58, 30, { top: 'round', m: M.wood, base: 'pedestal', baseM: M.wood, th: 1.8, foot: 15 });
        chairsRound(6, 29, 19, 19, { kind: 'cane', m: M.sofa, frameM: M.wood, backH: 33 }, PI / 6);
        tableThings(30, { round: true, chargerM: M.wood, places: [0, 1, 2, 3, 4, 5].map(function (i) { var a = PI / 6 + i * PI / 3; return [CX + 20 * Math.cos(a), CZ + 20 * Math.sin(a), Math.cos(a), Math.sin(a)]; }) });
        piece('light', 'none'); K.domeLight(CX, CZ, H, 44, 17, M.cane); glow(CX, 72, CZ, 32, .07);
      },
      rug: [30, 22, 138, 122]
    };

    /* ---- charcoal and oak: a charcoal wall behind oak slats, an oak table on a black frame, black
            shell chairs and a bench, a crockery unit with ribbed doors and black frames, a bar light ---- */
    ST.charcoal = {
      skirt: { A: SKIRT.A, B: SKIRT.B, C: SKIRT.C, D: [[0, 22], [122, L]] },
      cornice: false,
      bands: function (k) { return k === 'D' ? [[0, HC, M.feature]] : [[0, HC, M.paint]]; },
      D: function () { K.slats(24, 120, 0, HC, 0, { w: 1.8, gap: 1.4, depth: 1.4, m: M.wood }); },
      hang: function () {},
      furnish: function () {
        piece('crockery'); K.crockery(36, 132, { front: 'rib', n: 4, bays: 4, up: [52, 92], top: 98, backM: M.feature, frameM: M.black, handleM: M.black });
        westSideboard({ front: 'rib', n: 3, legs: 'plinth', topM: M.joinery, lift: 4, handles: false, h: 28 });
        piece('table'); K.diningTable(CX, CZ, 86, 38, 30, { top: 'rect', m: M.wood, base: 'frame', baseM: M.black, th: 1.8, edge: .3 });
        chairsAlong([58, 84, 110], CZ - 19, CZ + 19, 19, 20, { kind: 'shell', m: M.sofa, frameM: M.black, backH: 31, lean: 2, southBench: true });
        piece('bench'); K.bench(CX - 36, CZ + 21, CX + 36, CZ + 35, 18, { soft: true, m: M.sofa, frameM: M.black, metal: true });
        tableThings(30, { runner: false, bowlM: M.black, chargerM: M.black, places: [[58, CZ - 11, 0, -1], [84, CZ - 11, 0, -1], [110, CZ - 11, 0, -1], [64, CZ + 11, 0, 1], [104, CZ + 11, 0, 1]] });
        piece('light', 'none'); K.barLight(CX - 30, CX + 30, CZ, H, 50, M.black); glow(CX, 68, CZ, 32, .07);
      },
      rug: [26, 36, 142, 108]
    };

    var S = ST[style] || ST[STYLES[0]];

    /* ---------------- walls ---------------- */
    K.walls(spec, function (k) {
      piece('wall', 'none');
      if (k === 'B') K.windowAt(36, 108, 28, 96, 3);
      if (k === 'C') K.door(14, 48, 84);
      if (S[k]) S[k]();
      if (k === 'D') S.hang();
    }, { skirt: S.skirt, cornice: S.cornice, bands: S.bands });

    /* ---------------- floor, rug, furniture ---------------- */
    K.floor(W, L, 2.2);
    group('furn');
    piece('rug', 'rug');
    K.rug(S.rug[0], S.rug[1], S.rug[2], S.rug[3], false);
    S.furnish();
    piece('plant', 'round');
    /* a different plant in each look */
    ({ walnut: function () { K.tree(154, 15, 7.5, 15, 56, 3); }, ivory: function () { K.tree(154, 15, 8, 16, 62, 17); },
       teak: function () { K.bush(154, 15, 0, 8, 15, 34, 16, 7, M.pot); }, charcoal: function () { K.bush(154, 15, 0, 7, 22, 26, 12, 23, M.pot); } }[style] || function () { K.tree(154, 15, 7.5, 15, 56, 3); })();

    curtains();

    /* ---------------- ceiling ---------------- */
    K.ceiling(W, L, H, HC, TRAY, DOWN);
    /* each look's own tray: walnut slats, a moulded frame and rose for the chandelier, teak beams, a charcoal panel */
    var T6 = [TRAY[0] + 6, TRAY[1] + 6, TRAY[2] - 6, TRAY[3] - 6];
    ({ walnut: function () { K.ceilingDetail('slats', W, L, H, { area: T6, w: 2.2, gap: 1.8, m: M.feature }); },
       ivory: function () { K.ceilingDetail('frame', W, L, H, { rect: [TRAY[0] + 9, TRAY[1] + 9, TRAY[2] - 9, TRAY[3] - 9], m: M.trim, at: [CX, CZ], r: 18 }); },
       teak: function () { K.ceilingDetail('beams', W, L, H, { n: 3, along: 'z', rect: [TRAY[0], TRAY[1] + .3, TRAY[2], TRAY[3] - .3], w: 5, d: 5, m: M.wood }); },
       charcoal: function () { K.ceilingDetail('panel', W, L, H, { rect: [TRAY[0] + 10, TRAY[1] + 10, TRAY[2] - 10, TRAY[3] - 10], m: M.feature, frameM: M.black }); } }[style] || function () {})();
    DOWN.forEach(function (p) { glows.push([p[0], HC - .5, p[1], 5, .3, 'ceil']); });
    return { rug: S.rug, glows: glows };
  }

  var spec = {
    id: 'dining', name: 'Dining room', WALLS: WALLS, size: [W, L], H: H, Hc: HC, make: make, styles: STYLES,
    openings: [{ wall: 'B', u: [36, 108], kind: 'window' }, { wall: 'C', u: [14, 48], kind: 'door' }],
    skirt: SKIRT,
    tall: { tallB: 'B' }, glassCut: { sheerB: 'B' },
    through: ['sheer', 'daylight'],                     // daylight comes through the voile
    emit: { daylight: [2.1, 2.2, 2.4] },
    softboxes: [
      [[.22, .225, .235], [30, HC - 3, 24], [108, 0, 0], [0, 0, 96], [0, -1, 0]],
      [[.10, .103, .108], [3, 24, 20], [0, 0, 110], [0, 70, 0], [1, 0, 0]],
      /* the sun: the window opening, just behind the voile, throwing a narrow beam down into the room */
      [[1.3, 1.2, 1.0], [W - 1.5, 28.5, 36.5], [0, 0, 71], [0, 67, 0], [-.55, -.835, 0], 80]
    ],
    view: {
      exposure: 1.45, balance: [1.0, .985, .965],
      start: { yaw: 34, pitch: 38 }, centre: [84, 30, 72],
      entry: [130, 136], look: [68, 50, 12],
      env: [84, 56, 72], rug: [26, 34, 142, 110],
      glows: []
    }
  };

  /* the controls for this room (js/configurator.js): parts with their options, and the four looks */
  spec.ui = {
    tab: 'Dining', title: 'Dining room',
    blurb: 'A 14 by 12 ft dining room for six: a crockery unit with lit glass uppers, a sideboard under a feature wall, a tray ceiling over the table.',
    strip: [['feature', 1.2], ['paint', 1], ['joinery', 1], ['chairs', .8], ['floor', 1]],
    parts: [
      { id: 'paint', name: 'Walls', note: 'The paint on the other three walls', opts: [
        ['greige', 'Warm greige', '#d8d0c3', { paint: '#d8d0c3' }],
        ['ivory', 'Ivory', '#eee8dc', { paint: '#eee8dc' }],
        ['white', 'Soft white', '#efede8', { paint: '#efede8' }],
        ['sand', 'Sand', '#dcc9ad', { paint: '#dcc9ad' }],
        ['grey', 'Pale grey', '#cfcdc8', { paint: '#cfcdc8' }],
        ['sage', 'Sage', '#b7bea9', { paint: '#b7bea9' }]
      ] },
      { id: 'feature', name: 'Feature wall', note: 'The wall behind the sideboard', opts: [
        ['walnut', 'Walnut', '#6d4b34', { feature: '#6d4b34', featureGrain: 1 }],
        ['oak', 'Oak', '#a9875f', { feature: '#a9875f', featureGrain: 1 }],
        ['terracotta', 'Terracotta lime', '#b4735a', { feature: '#b4735a', featureGrain: 0 }],
        ['charcoal', 'Charcoal', '#3d3c3a', { feature: '#3d3c3a', featureGrain: 0 }],
        ['olive', 'Olive', '#6f6f52', { feature: '#6f6f52', featureGrain: 0 }],
        ['ivory', 'Ivory', '#ece5d6', { feature: '#ece5d6', featureGrain: 0 }]
      ] },
      { id: 'floor', name: 'Floor', note: 'Marble, stone or wood', opts: [
        ['botticino', 'Beige marble', ['#ddd0ba', '#ad9878'], { floor: '#ddd0ba', floorB: '#ad9878', floorKind: 0 }],
        ['statuario', 'White marble', ['#e8e6e1', '#98948d'], { floor: '#e8e6e1', floorB: '#98948d', floorKind: 0 }],
        ['kota', 'Kota stone', ['#8f9486', '#767b6e'], { floor: '#8f9486', floorB: '#767b6e', floorKind: 2 }],
        ['grey', 'Grey tiles', ['#8d8a85', '#a19e98'], { floor: '#8d8a85', floorB: '#a19e98', floorKind: 3 }],
        ['oak', 'Oak planks', ['#a7845c', '#8c6a45'], { floor: '#a7845c', floorB: '#8c6a45', floorKind: 1 }],
        ['terrazzo', 'Terrazzo', ['#e2dcd1', '#9a8f80'], { floor: '#e2dcd1', floorB: '#9a8f80', floorKind: 4 }]
      ] },
      { id: 'joinery', name: 'Crockery unit and sideboard', note: 'The built-in unit and the sideboard', opts: [
        ['walnut', 'Walnut', '#6b4a33', { joinery: '#6b4a33', joineryGrain: 1 }],
        ['teak', 'Teak', '#8a6440', { joinery: '#8a6440', joineryGrain: 1 }],
        ['oak', 'Oak', '#b08a5c', { joinery: '#b08a5c', joineryGrain: 1 }],
        ['ivory', 'Ivory lacquer', '#e9e3d6', { joinery: '#e9e3d6', joineryGrain: 0 }],
        ['sage', 'Sage lacquer', '#9aa38e', { joinery: '#9aa38e', joineryGrain: 0 }],
        ['charcoal', 'Charcoal', '#3b3a38', { joinery: '#3b3a38', joineryGrain: 0 }]
      ] },
      { id: 'wood', name: 'Table and chair wood', note: 'The table, its base and the chair frames', opts: [
        ['walnut', 'Walnut', '#6b4a33', { wood: '#6b4a33', woodGrain: 1 }],
        ['teak', 'Teak', '#86643f', { wood: '#86643f', woodGrain: 1 }],
        ['oak', 'Oak', '#b48d5f', { wood: '#b48d5f', woodGrain: 1 }],
        ['ivory', 'Ivory paint', '#e8e2d5', { wood: '#e8e2d5', woodGrain: 0 }],
        ['ebony', 'Ebony', '#2a2421', { wood: '#2a2421', woodGrain: .5 }]
      ] },
      { id: 'stone', name: 'Stone', note: 'The table top, the counter and the back of the crockery unit', opts: [
        ['statuario', 'White marble', ['#e9e7e2', '#8e8b86'], { stone: '#e9e7e2', vein: '#8e8b86' }],
        ['calacatta', 'Calacatta gold', ['#eee8dd', '#a88d63'], { stone: '#eee8dd', vein: '#a88d63' }],
        ['travertine', 'Travertine', ['#d6c4a4', '#a88c63'], { stone: '#d6c4a4', vein: '#a88c63' }],
        ['grey', 'Grey stone', ['#a19d96', '#6e6a64'], { stone: '#a19d96', vein: '#6e6a64' }],
        ['nero', 'Black marble', ['#232221', '#d6d2ca'], { stone: '#232221', vein: '#d6d2ca' }],
        ['verde', 'Green marble', ['#25392f', '#b8c3b2'], { stone: '#25392f', vein: '#b8c3b2' }]
      ] },
      { id: 'chairs', name: 'Chair fabric', note: 'The seats, backs and the bench', opts: [
        ['boucle', 'Ivory boucle', '#e6dfd2', { sofa: '#e6dfd2', sheen: .2, gloss: 0 }],
        ['oat', 'Oat linen', '#cdbfa6', { sofa: '#cdbfa6', sheen: .3, gloss: 0 }],
        ['sage', 'Sage velvet', '#7f8b6e', { sofa: '#7f8b6e', sheen: 1.2, gloss: .2 }],
        ['rust', 'Rust velvet', '#9a5236', { sofa: '#9a5236', sheen: 1.2, gloss: .2 }],
        ['navy', 'Ink velvet', '#2d3547', { sofa: '#2d3547', sheen: 1.2, gloss: .2 }],
        ['charcoal', 'Charcoal', '#3a3937', { sofa: '#3a3937', sheen: .4, gloss: .1 }]
      ] },
      { id: 'fittings', name: 'Metal', note: 'The light, the handles, the frames and the legs', opts: [
        ['gold', 'Brushed gold', '#c39a52', { metal: [.56, .40, .17], rough: 1.5 }],
        ['brass', 'Antique brass', '#8f7445', { metal: [.34, .24, .11], rough: 1.8 }],
        ['nickel', 'Brushed nickel', '#b8b6b0', { metal: [.50, .50, .48], rough: 2.2 }],
        ['bronze', 'Dark bronze', '#6e5238', { metal: [.22, .15, .09], rough: 1.8 }],
        ['black', 'Matt black', '#262626', { metal: [.035, .035, .035], rough: 3.6 }]
      ] },
      { id: 'rug', name: 'Rug', note: 'The rug under the table', opts: [
        ['abstract', 'Abstract', ['#cfc3ae', '#8c7a63'], { rug: ['#cfc3ae', '#8c7a63', '#e8e0d0', 3] }],
        ['classic', 'Classic', ['#b9a688', '#6e5640'], { rug: ['#c7b597', '#6e5640', '#e7dcc6', 1] }],
        ['lattice', 'Lattice', ['#c9b48d', '#9b6a45'], { rug: ['#d2bf98', '#9b6a45', '#efe6d2', 2] }],
        ['border', 'Plain with a border', ['#d8cfbe', '#a49379'], { rug: ['#d8cfbe', '#a49379', '#ece6da', 0] }],
        ['stripe', 'Stripes', ['#5b5955', '#8e8a83'], { rug: ['#5b5955', '#45433f', '#8e8a83', 4] }]
      ] },
      { id: 'light', name: 'Lamp light', note: 'The colour of the lamps, downlights and the cove', opts: [
        ['warm', 'Warm', '#f2c98c', { light: 'warm' }],
        ['neutral', 'Neutral', '#f4dcb6', { light: 'neutral' }],
        ['white', 'Soft white', '#f1e8d8', { light: 'white' }]
      ] }
    ],
    looks: [
      { id: 'walnut', name: 'Walnut & brass', line: 'Fluted walnut, a marble table, boucle chairs, brass rings',
        set: { paint: 'greige', feature: 'walnut', floor: 'botticino', joinery: 'walnut', wood: 'walnut', stone: 'statuario', chairs: 'boucle', fittings: 'gold', rug: 'abstract', light: 'warm' },
        extra: { trim: '#efebe4', linen: '#efe9df', ceramic: '#e6ded0', pot: '#b9a58a', drape: '#d9cfbf', accent: '#a48a6a', cane: '#c4a679', art: ['#c9b393', '#7a5a3f', '#2c2724'], mix: [1.7, .6], night: { day: .03, lamps: 2.1 }, dayExposure: 1.22, exposure: 1 } },
      { id: 'ivory', name: 'Ivory classic', line: 'Panelled walls, white marble, sage velvet, a chandelier',
        set: { paint: 'ivory', feature: 'ivory', floor: 'statuario', joinery: 'ivory', wood: 'walnut', stone: 'statuario', chairs: 'sage', fittings: 'gold', rug: 'classic', light: 'warm' },
        extra: { trim: '#f3efe7', linen: '#f2ede3', ceramic: '#ece6da', pot: '#d6cbb8', drape: '#e3dacb', accent: '#9c8a6a', cane: '#c4a679', art: ['#b8b39a', '#6d7558', '#30302a'], mix: [1.7, .6], night: { day: .03, lamps: 2.0 }, exposure: 1.08 } },
      { id: 'teak', name: 'Teak & cane', line: 'Terracotta lime, kota stone, teak, cane and a woven dome',
        set: { paint: 'white', feature: 'terracotta', floor: 'kota', joinery: 'teak', wood: 'teak', stone: 'travertine', chairs: 'oat', fittings: 'brass', rug: 'lattice', light: 'warm' },
        extra: { trim: '#efebe4', linen: '#ece4d4', ceramic: '#e4d9c6', pot: '#a8674a', drape: '#e0d5c2', accent: '#b06a48', cane: '#c9a874', art: ['#d6a46a', '#8f4a2f', '#2f2a24'], mix: [1.75, .6], night: { day: .03, lamps: 2.5 }, exposure: 1 } },
      { id: 'charcoal', name: 'Charcoal & oak', line: 'A charcoal wall, oak slats, black shell chairs, grey tiles',
        set: { paint: 'white', feature: 'charcoal', floor: 'grey', joinery: 'oak', wood: 'oak', stone: 'grey', chairs: 'charcoal', fittings: 'black', rug: 'stripe', light: 'neutral' },
        extra: { trim: '#efedea', linen: '#e7e3dc', ceramic: '#e3dfd8', pot: '#3b3a38', drape: '#d6d2cb', accent: '#5a5753', cane: '#c4a679', art: ['#bdb6aa', '#6b6560', '#262524'], mix: [2.1, .7], night: { day: .03, lamps: 2.4 }, dayExposure: 1.18, exposure: 1.12 } }
    ]
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = spec;
  else (host.Rooms = host.Rooms || {}).dining = spec;
})(this);
