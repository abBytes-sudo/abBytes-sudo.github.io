/* The kids' room: an original design, 12 ft by 11 ft under a 9 ft 6 in ceiling, the child's bedroom
   of a builder floor. The bed along the left wall with its head on the far wall, low open cubbies and a
   painted wall beside it, a study desk under the window on the right, a wardrobe and the door behind
   you, a rug to play on in the middle. Four styles, one for each look. Built on js/kit.js, js/forms.js,
   js/fixtures.js and js/furniture.js. After any change here run: node tools/bake.js kids
   World: x west to east 0..144, z from the cubby wall 0..132. */
(function (host) {
  'use strict';
  var PI = Math.PI;
  var W = 144, L = 132, H = 114;

  var WALLS = {
    A: { len: W, o: [0, 0, 0], U: [1, 0, 0], N: [0, 0, 1] },          // the bed's head and the cubbies
    B: { len: L, o: [W, 0, 0], U: [0, 0, 1], N: [-1, 0, 0] },         // the window and the desk
    C: { len: W, o: [W, 0, L], U: [-1, 0, 0], N: [0, 0, -1] },        // the wardrobe and the door
    D: { len: L, o: [0, 0, L], U: [0, 0, -1], N: [1, 0, 0] }          // along the bed
  };
  var STYLES = ['meadow', 'ocean', 'blush', 'sunny'];
  var DOWN = [[24, 100], [72, 36], [120, 36], [72, 96], [120, 96]];
  var SKIRT = { A: [[0, W]], B: [[0, L]], C: [[56, 92.4], [131.6, W]], D: [[0, L]] };
  var BED = { x: 2, z: 3, w: 41, len: 80 };

  function make(K, style) {
    var M = K.M, box = K.box, rbox = K.rbox, lathe = K.lathe, tube = K.tube, plane = K.plane, surf = K.surf, range = K.range,
        lerp = K.lerp, within = K.within, facing = K.facing, piece = K.piece, group = K.group;
    var glows = [];
    var glow = function (x, y, z, r, k, tag) { glows.push([x, y, z, r, k, tag || null]); };
    var bedFrame = function () { return facing([BED.x, 0, BED.z], [0, 0, 1]); };

    /* ---------------- shared parts ---------------- */
    function cubbies(o) {
      piece('cubbies');
      K.bookcase(54, 108, 0, 31, [15.5], { m: M.joinery, bay: 18, dep: 15, updep: 15, t: 1.2, seed: o.seed || 3 });
      rbox(53.6, 31, -.2, 108.4, 32.4, 15.6, .4, M.wood, 3);
      piece('cubby-things', 'none');
      K.reseed(43);
      K.vase(62, 8, 32.4, 8, 2, M.ceramic, 0); K.stems(62, 8, 40.4, 10, 4);
      K.bookStack(98, 32.4, 8, 3, 8, 6, .3);
      within(K.facing([80, 32.4, 8], [0, 0, 1]), function () { toys(0, 0, 0, 1); });
    }
    /* a few wooden blocks and a ball, round (cx, cz) at height y (in whatever frame is in force) */
    function toys(cx, y, cz, k) {
      K.reseed(91 + k);
      [[-3, 0, 0, 3.2], [.6, 0, 1.4, 2.6], [-1.6, 3.2, .4, 2.4], [3.6, 0, -1.6, 2.2]].forEach(function (b, i) {
        var s = b[3] * .5;
        rbox(cx + b[0] - s, y + b[1], cz + b[2] - s, cx + b[0] + s, y + b[1] + b[3], cz + b[2] + s, .3, i % 2 ? M.accent : M.pot, 4);
      });
      K.ball(cx + 8, y + 3.2, cz + 2, 3.2, M.accent, 18);
    }
    function deskZone(o) {
      piece('desk');
      K.desk(118, 44, 143, 98, 26, { kind: o.kind || 'waterfall', m: M.wood, legM: o.legM, modesty: true });
      piece('desk-things', 'none');
      K.reseed(17);
      var head = K.deskLamp(138, 50, 26, { m: M.metal, reach: -6 });
      glow(head[0], head[1], head[2], 8, .16);
      K.bookStack(136, 26, 88, 4, 9, 6.5, .2);
      K.vase(138, 76, 26, 5, 1.6, M.pot, 2);
      K.bowl(124, 60, 26, 3, 1.6, M.ceramic);
      piece('chair'); within(facing([104, 0, 71], [1, 0, 0]), function () { K.diningChair(16, 16, o.chair); });
      within(K.wallFrame(WALLS.B), function () {
        rbox(36, 98, 0, 104, 99.2, 7, .3, M.wood, 3);                           // a shelf over the window
        K.reseed(57); K.bookRow(40, 64, 99.2, .6, 6); K.vase(74, 3.5, 99.2, 7, 2, M.ceramic, 1); K.bookRow(84, 100, 99.2, .6, 6);
      });
    }
    function wardrobe(o) {
      piece('wardrobe');
      var was = K.groupNow(); group('tallC');                // cut down with wall C, so the room shows past it
      within(K.wallFrame(WALLS.C), function () {
        rbox(2, 4, 0, 56, 96, 22, .4, M.joinery, 4);
        box(3, 0, 0, 55, 4, 20, M.black, 8, 'zY');
        K.fronts(2.5, 55.5, 4.6, 95.4, 22, 3, o.front || 'plain', M.joinery, { handleM: M.metal, knob: o.knob, handleY: 46 });
        rbox(2, 96, 0, 56, 112.6, 20, .4, M.joinery, 4);
        K.fronts(2.5, 55.5, 96.5, 112.2, 20, 3, 'plain', M.joinery, { handles: false });
      });
      group(was);
    }
    function play(o) {
      piece('beanbag', 'round');
      K.soft(88, 0, 84, 108, 15, 102, 6.5, M.accent, { crown: 2.6, seed: 7 });
      K.pillow(98, 12, 89, 6, 5, 2.4, .9, M.fabric, .2);
      piece('toys', 'none');
      toys(64, 0.6, 88, 2);
    }
    /* a teepee: five poles and a cone of cloth open at the front, facing the room */
    function teepee(cx, cz, r, h, face) {
      piece('teepee', 'round');
      var a0 = Math.atan2(face[1], face[0]);
      for (var i = 0; i < 5; i++) (function (a) {
        K.rod([cx + r * Math.cos(a), 0, cz + r * Math.sin(a)], [cx - .22 * r * Math.cos(a), h + 7, cz - .22 * r * Math.sin(a)], .55, M.wood, 6);
      })(a0 + PI / 5 + i * 2 * PI / 5);
      [1, -1].forEach(function (side) {
        surf(range(36), range(12), function (s, t) {
          var a = a0 + lerp(.55, 2 * PI - .55, s), y = h * .94 * t, k = r * (1 - y / h) + side * .08;
          var flap = Math.max(0, 1 - Math.min(s, 1 - s) / .08) * (1 - t) * .8;
          return [cx + (k + flap) * Math.cos(a), y + .6, cz + (k + flap) * Math.sin(a)];
        }, M.fabric, { out: function (p) { return [(p[0] - cx) * side, .3 * side, (p[2] - cz) * side]; } });
      });
      K.pillow(cx, 4, cz, 7, 6, 2.6, 1.3, M.accent, 0);
    }
    function curtains() {
      group('tallB');
      piece('curtain', 'none');
      within(K.wallFrame(WALLS.B), function () {
        K.pole(22, 118, 95, 5.8);
        K.drape(24, 42, 30, 94.4, 4.6, .4, 5.8); K.drape(98, 116, 30, 94.4, 4.6, 1.3, 5.8);
        group('sheerB');                                    // a voile: drawn last, the glazing bars show through it
        surf(range(80), range(14), function (s, t) {
          var y = 30.6 + 63.6 * t;
          return [lerp(38, 104, s), y, 2.8 + .45 * Math.sin(s * 2 * PI * 17) + .15 * Math.sin(s * 2 * PI * 41)];
        }, M.sheer, { out: function () { return [0, 0, 1]; } });
      });
    }

    /* ================= the four styles ================= */
    var ST = {};
    /* ---- meadow: sage walls with painted arches, an oak house bed hung with bunting, a teepee ---- */
    ST.meadow = {
      bands: function () { return [[0, H, M.paint]]; },
      A: function () {
        K.archBand({ u0: 62, u1: 100, spring: 58 }, 0, M.feature, { w: 2.4, th: .12, fillM: M.feature });
        K.archBand({ u0: 108, u1: 132, spring: 44 }, 0, M.feature, { w: 2, th: .12, fillM: M.linen });
      },
      furnish: function () {
        piece('bed'); K.kidBed(bedFrame(), BED.w, BED.len, { kind: 'house', m: M.wood, bunting: M.accent, drawers: false, bed: { duvetM: M.fabric, throwM: M.linen, pillows: 1, cushion: M.accent } });
        cubbies({});
        deskZone({ kind: 'frame', legM: M.wood, chair: { kind: 'spindle', frameM: M.wood, seat: 15, backH: 28, lean: 1.6 } });
        wardrobe({ front: 'panel', knob: true });
        teepee(84, 66, 20, 58, [-.5, .9]);
        play({});
        piece('light', 'none'); K.lantern(84, 84, 66, 9, { hang: H }); glow(84, 84, 66, 18, .12);
      },
      rug: [50, 38, 114, 104]
    };
    /* ---- ocean: a navy wall behind a white bunk bed, white cupboards, a striped rug ---- */
    ST.ocean = {
      bands: function (k) { return k === 'D' ? [[0, H, M.feature]] : [[0, H, M.paint]]; },
      A: function () { K.picture(70, 48, 92, 74, 2, M.wood, 2); },
      furnish: function () {
        piece('bed'); K.kidBed(bedFrame(), BED.w, BED.len, { kind: 'bunk', m: M.wood, headM: M.joinery, bed: { duvetM: M.fabric, pillows: 1, cushion: M.accent }, top: { duvetM: M.linen, throwM: M.fabric, pillows: 1 } });
        cubbies({ seed: 7 });
        deskZone({ kind: 'waterfall', chair: { kind: 'shell', m: M.accent, frameM: M.wood, seat: 15, backH: 27, lean: 1.4 } });
        wardrobe({ front: 'rib' });
        play({});
        piece('light', 'none'); K.lantern(84, 84, 66, 9, { hang: H, squash: 1 }); glow(84, 84, 66, 18, .12);
      },
      rug: [50, 38, 114, 104]
    };
    /* ---- blush and cane: blush panelling below a rail, an arched upholstered bed, cane doors ---- */
    ST.blush = {
      bands: function () { return [[0, 40, M.feature], [40, H, M.paint]]; },
      A: function () { K.rail(0, W, 39, M.trim); K.panels(56, 140, 8, 34, 4, 3, M.feature); },
      B: function () { K.rail(0, L, 39, M.trim); },
      C: function () { K.rail(56, 92.4, 39, M.trim); K.rail(131.6, W, 39, M.trim); },
      D: function () { K.rail(0, L, 39, M.trim); },
      furnish: function () {
        piece('bed'); K.kidBed(bedFrame(), BED.w, BED.len, { kind: 'arch', headM: M.sofa, drawers: false, bed: { duvetM: M.fabric, throwM: M.accent, pillows: 1, cushion: M.accent } });
        cubbies({ seed: 11 });
        deskZone({ kind: 'frame', legM: M.metal, chair: { kind: 'cane', m: M.accent, frameM: M.wood, seat: 15, backH: 28, lean: 1.6 } });
        wardrobe({ front: 'cane' });
        play({});
        piece('light', 'none'); K.domeLight(84, 70, H, 30, 13, M.cane); glow(84, 80, 70, 22, .09);
      },
      rug: [50, 38, 114, 104]
    };
    /* ---- sunny: mustard below a rail, white above, a timber bed with a cane head, teal ---- */
    ST.sunny = {
      bands: function () { return [[0, 44, M.feature], [44, H, M.paint]]; },
      A: function () { K.rail(0, W, 43, M.wood); },
      B: function () { K.rail(0, L, 43, M.wood); },
      C: function () { K.rail(56, 92.4, 43, M.wood); K.rail(131.6, W, 43, M.wood); },
      D: function () { K.rail(0, L, 43, M.wood); K.picture(66, 54, 90, 80, 0, M.wood, 2); K.picture(96, 56, 114, 76, 1, M.wood, 2); },
      furnish: function () {
        piece('bed'); K.kidBed(bedFrame(), BED.w, BED.len, { kind: 'cane', m: M.wood, drawers: true, headM: M.joinery, bed: { duvetM: M.fabric, throwM: M.linen, pillows: 1, cushion: M.accent } });
        cubbies({ seed: 13 });
        deskZone({ kind: 'waterfall', chair: { kind: 'spindle', frameM: M.joinery, seat: 15, backH: 28, lean: 1.6 } });
        wardrobe({ front: 'flute' });
        play({});
        piece('light', 'none'); K.domeLight(84, 84, H, 40, 8, M.accent); glow(84, 84, 70, 18, .11);   // an enamel dome, in the accent
      },
      rug: [50, 38, 114, 104]
    };

    var S = ST[style] || ST[STYLES[0]];

    K.walls(spec, function (k) {
      piece('wall', 'none');
      if (k === 'B') K.windowAt(40, 102, 34, 92, 2);
      if (k === 'C') K.door(96, 128, 84);
      if (S[k]) S[k]();
    }, { cornice: false, bands: S.bands });

    K.floor(W, L, 2.2);
    group('furn');
    piece('rug', 'rug');
    K.rug(S.rug[0], S.rug[1], S.rug[2], S.rug[3], false);
    S.furnish();
    piece('plant', 'round');
    /* a different plant in each look, in the free corner by the window */
    ({ meadow: function () { K.tree(134, 12, 6.5, 13, 50, 9); }, ocean: function () { K.bush(134, 12, 0, 7, 14, 30, 14, 13, M.pot); },
       blush: function () { K.tree(134, 12, 7, 15, 56, 27); }, sunny: function () { K.bush(134, 12, 0, 6.5, 20, 24, 11, 31, M.pot); } }[style] || function () { K.tree(134, 12, 6.5, 13, 50, 9); })();
    curtains();

    K.flatCeiling(W, L, H, DOWN, [], { gap: 1 });
    /* each look's own ceiling: oak beams over the meadow, a night-blue panel over the bunks,
       a moulded frame and rose round the blush dome, slats over the sunny bed */
    ({ meadow: function () { K.ceilingDetail('beams', W, L, H, { n: 2, shift: 2, m: M.wood }); },
       ocean: function () { K.ceilingDetail('panel', W, L, H, { inset: 16, m: M.feature, downs: DOWN }); },
       blush: function () { K.ceilingDetail('frame', W, L, H, { inset: 12, m: M.trim, at: [84, 70], r: 16 }); },
       sunny: function () { K.ceilingDetail('slats', W, L, H, { area: [4, 8, 46, 90], m: M.wood }); } }[style] || function () {})();
    DOWN.forEach(function (p) { glows.push([p[0], H - .5, p[1], 4.5, .3, 'ceil']); });
    return { rug: S.rug, glows: glows };
  }

  var spec = {
    id: 'kids', name: 'Kids\' room', WALLS: WALLS, size: [W, L], H: H, Hc: H, make: make, styles: STYLES,
    openings: [{ wall: 'B', u: [40, 102], kind: 'window' }, { wall: 'C', u: [96, 128], kind: 'door' }],
    skirt: SKIRT,
    tall: { tallB: 'B', tallC: 'C' }, glassCut: { sheerB: 'B' },
    through: ['sheer', 'daylight'],                     // daylight comes through the voile
    emit: { downlight: [90, 70, 43], daylight: [2.1, 2.2, 2.4] }, beam: { downlight: 7 },
    softboxes: [
      [[.24, .245, .255], [28, H - 3, 26], [96, 0, 0], [0, 0, 84], [0, -1, 0]],
      [[.10, .103, .108], [3, 24, 16], [0, 0, 100], [0, 64, 0], [1, 0, 0]],
      /* the sun: the window opening, just behind the voile, throwing a narrow beam down into the room */
      [[1.3, 1.2, 1.0], [W - 1.5, 34.5, 40.5], [0, 0, 61], [0, 57, 0], [-.55, -.835, 0], 80]
    ],
    view: {
      exposure: 1.45, balance: [1.0, .985, .965],
      start: { yaw: -34, pitch: 40 }, centre: [72, 30, 66],
      entry: [34, 120], look: [112, 54, 40],
      env: [72, 54, 66], rug: [50, 38, 114, 104],
      glows: []
    }
  };

  spec.ui = {
    tab: 'Kids', title: 'Kids\' room',
    blurb: 'A 12 by 11 ft child\'s bedroom: a bed along the wall, open cubbies, a desk under the window, a wardrobe and a rug to play on.',
    strip: [['paint', 1.2], ['feature', 1], ['wood', 1], ['bedding', .8], ['accent', .7]],
    parts: [
      { id: 'paint', name: 'Walls', note: 'The main paint colour', opts: [
        ['sage', 'Sage', '#b9c3ab', { paint: '#b9c3ab' }],
        ['white', 'Soft white', '#eeece7', { paint: '#eeece7' }],
        ['blush', 'Blush', '#e7cfc4', { paint: '#e7cfc4' }],
        ['sky', 'Pale sky', '#c7d6dc', { paint: '#c7d6dc' }],
        ['butter', 'Butter', '#eedfb7', { paint: '#eedfb7' }]
      ] },
      { id: 'feature', name: 'Painted wall', note: 'The arches, the lower wall or the wall by the bed', opts: [
        ['moss', 'Moss', '#8d9a78', { feature: '#8d9a78' }],
        ['navy', 'Navy', '#2f3d58', { feature: '#2f3d58' }],
        ['rose', 'Rose', '#cf9d93', { feature: '#cf9d93' }],
        ['mustard', 'Mustard', '#d0a347', { feature: '#d0a347' }],
        ['teal', 'Teal', '#3f7471', { feature: '#3f7471' }],
        ['terracotta', 'Terracotta', '#b9735a', { feature: '#b9735a' }]
      ] },
      { id: 'wood', name: 'Bed and desk', note: 'The bed frame, the desk and the shelf tops', opts: [
        ['oak', 'Oak', '#b48d5f', { wood: '#b48d5f', woodGrain: 1 }],
        ['ash', 'Pale ash', '#cdb592', { wood: '#cdb592', woodGrain: .8 }],
        ['teak', 'Teak', '#86643f', { wood: '#86643f', woodGrain: 1 }],
        ['white', 'White', '#ebe7df', { wood: '#ebe7df', woodGrain: 0 }]
      ] },
      { id: 'joinery', name: 'Wardrobe and cubbies', note: 'The built-in wardrobe and the cubbies', opts: [
        ['white', 'White', '#ebe7df', { joinery: '#ebe7df', joineryGrain: 0 }],
        ['oak', 'Oak', '#b08a5c', { joinery: '#b08a5c', joineryGrain: 1 }],
        ['sage', 'Sage', '#9fab92', { joinery: '#9fab92', joineryGrain: 0 }],
        ['rose', 'Rose', '#d8b0a6', { joinery: '#d8b0a6', joineryGrain: 0 }],
        ['navy', 'Navy', '#2f3d58', { joinery: '#2f3d58', joineryGrain: 0 }]
      ] },
      { id: 'bedding', name: 'Bedding', note: 'The duvet and the teepee', opts: [
        ['oat', 'Oat', '#ddd0b8', { fabric: '#ddd0b8' }],
        ['sky', 'Sky', '#a9c0cc', { fabric: '#a9c0cc' }],
        ['rose', 'Rose', '#e2b9ae', { fabric: '#e2b9ae' }],
        ['sage', 'Sage', '#b4c0a2', { fabric: '#b4c0a2' }],
        ['sun', 'Sunshine', '#e8c66d', { fabric: '#e8c66d' }]
      ] },
      { id: 'accent', name: 'Cushions and toys', note: 'Cushions, the beanbag, the bunting and the toys', opts: [
        ['rust', 'Rust', '#b4603f', { accent: '#b4603f' }],
        ['teal', 'Teal', '#3f7471', { accent: '#3f7471' }],
        ['mustard', 'Mustard', '#d0a347', { accent: '#d0a347' }],
        ['blush', 'Blush', '#d99b90', { accent: '#d99b90' }],
        ['navy', 'Navy', '#2f3d58', { accent: '#2f3d58' }]
      ] },
      { id: 'floor', name: 'Floor', note: 'Wood or terrazzo', opts: [
        ['oak', 'Oak planks', ['#b8946a', '#9c774f'], { floor: '#b8946a', floorB: '#9c774f', floorKind: 1 }],
        ['pale', 'Pale oak', ['#cdb08a', '#b39470'], { floor: '#cdb08a', floorB: '#b39470', floorKind: 1 }],
        ['terrazzo', 'Terrazzo', ['#e4ddd2', '#b38e74'], { floor: '#e4ddd2', floorB: '#b38e74', floorKind: 4 }],
        ['marble', 'Beige marble', ['#ddd0ba', '#ad9878'], { floor: '#ddd0ba', floorB: '#ad9878', floorKind: 0 }]
      ] },
      { id: 'rug', name: 'Rug', note: 'The rug to play on', opts: [
        ['lattice', 'Lattice', ['#e3d7c0', '#b4603f'], { rug: ['#e6dbc5', '#b98a62', '#f3ece0', 2] }],
        ['stripe', 'Stripes', ['#e9e4da', '#2f3d58'], { rug: ['#e9e4da', '#2f3d58', '#c7d6dc', 4] }],
        ['border', 'Plain with a border', ['#eadcd2', '#cf9d93'], { rug: ['#eadcd2', '#cf9d93', '#f4ece6', 0] }],
        ['abstract', 'Abstract', ['#ecdcb4', '#3f7471'], { rug: ['#ecdcb4', '#3f7471', '#f4eddc', 3] }]
      ] },
      { id: 'light', name: 'Lamp light', note: 'The colour of the lamps and downlights', opts: [
        ['warm', 'Warm', '#f2c98c', { light: 'warm' }],
        ['neutral', 'Neutral', '#f4dcb6', { light: 'neutral' }],
        ['white', 'Soft white', '#f1e8d8', { light: 'white' }]
      ] }
    ],
    looks: [
      { id: 'meadow', name: 'Meadow house', line: 'Sage walls, painted arches, an oak house bed, a teepee',
        set: { paint: 'sage', feature: 'moss', wood: 'oak', joinery: 'white', bedding: 'oat', accent: 'rust', floor: 'oak', rug: 'lattice', light: 'warm' },
        extra: { trim: '#f0ede6', linen: '#f1ece2', ceramic: '#ebe5d9', pot: '#c98a55', drape: '#e8e0d0', sofa: '#d9cbb7', metal: [.34, .24, .11], art: ['#d6b48a', '#8d9a78', '#3a352e'], mix: [1.5, .4], night: { day: .03, lamps: 2.4 }, exposure: 1.06 } },
      { id: 'ocean', name: 'Navy bunk', line: 'A navy wall, a bunk bed, white cupboards, stripes',
        set: { paint: 'white', feature: 'navy', wood: 'ash', joinery: 'white', bedding: 'sky', accent: 'mustard', floor: 'pale', rug: 'stripe', light: 'neutral' },
        extra: { trim: '#f0eee9', linen: '#f1eee8', ceramic: '#ebe7df', pot: '#3f7471', drape: '#dfe3e2', sofa: '#d9cbb7', metal: [.50, .50, .48], art: ['#c7d6dc', '#d0a347', '#2f3d58'], mix: [1.5, .4], night: { day: .03, lamps: 2.4 }, dayExposure: 1.15, exposure: 1.06 } },
      { id: 'blush', name: 'Blush & cane', line: 'Blush panelling, an arched bed, cane doors, a woven dome',
        set: { paint: 'blush', feature: 'rose', wood: 'oak', joinery: 'white', bedding: 'rose', accent: 'blush', floor: 'marble', rug: 'border', light: 'warm' },
        extra: { trim: '#f3ede8', linen: '#f4eee8', ceramic: '#efe6de', pot: '#c99a85', drape: '#efe2dc', sofa: '#e0b8ad', cane: '#c9a874', metal: [.56, .40, .17], art: ['#e0b8ad', '#9fab92', '#4a3b35'], mix: [1.5, .4], night: { day: .03, lamps: 2.4 }, exposure: 1.04 } },
      { id: 'sunny', name: 'Sunny play', line: 'Mustard below a rail, teal, a cane bed, terrazzo',
        set: { paint: 'white', feature: 'mustard', wood: 'teak', joinery: 'sage', bedding: 'sun', accent: 'teal', floor: 'terrazzo', rug: 'abstract', light: 'warm' },
        extra: { trim: '#f0ede6', linen: '#f1ece2', ceramic: '#ebe5d9', pot: '#b9735a', drape: '#ede4cf', sofa: '#d9cbb7', cane: '#c9a874', metal: [.34, .24, .11], art: ['#e8c66d', '#3f7471', '#b9735a'], mix: [1.5, .4], night: { day: .03, lamps: 2.4 }, exposure: 1.06 } }
    ]
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = spec;
  else (host.Rooms = host.Rooms || {}).kids = spec;
})(this);
