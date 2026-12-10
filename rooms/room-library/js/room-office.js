/* The home office: an original design, 11 ft by 10 ft under a 9 ft 6 in ceiling, the way a spare
   bedroom on a builder floor becomes a study. A wall of shelves with cupboards below on the far wall,
   the desk out in the room facing the door (the shelves make the background on a video call), a chair
   for a visitor in two looks, a reading chair by the window, a low cabinet under art on the left. Four styles,
   one for each look. Built on js/kit.js, js/forms.js, js/fixtures.js and js/furniture.js. After any
   change here run: node tools/bake.js office       World: x west to east 0..132, z from the shelves 0..120. */
(function (host) {
  'use strict';
  var PI = Math.PI;
  var W = 132, L = 120, H = 114;

  var WALLS = {
    A: { len: W, o: [0, 0, 0], U: [1, 0, 0], N: [0, 0, 1] },          // the shelves
    B: { len: L, o: [W, 0, 0], U: [0, 0, 1], N: [-1, 0, 0] },         // the window
    C: { len: W, o: [W, 0, L], U: [-1, 0, 0], N: [0, 0, -1] },        // the door
    D: { len: L, o: [0, 0, L], U: [0, 0, -1], N: [1, 0, 0] }          // the low cabinet and the art
  };
  var STYLES = ['library', 'scandi', 'navy', 'studio'];
  var SEEDS = { library: 5, scandi: 11, navy: 19, studio: 29 };          // each look its own books
  var DADO = 38;
  var DX = 66;                                                         // the middle of the desk
  var PL = [114, 34];                                                 // the plant, low, by the window: the shelves show over it
  var RC0 = [112, 94], ST_ = [123, 62], LAMP = { library: [123, 111], scandi: [123.6, 111.6], navy: [124.6, 112.6], studio: [124.6, 112.6] };   // each lamp clear of its chair's back and of the walls             // the reading chair's middle, its side table, the floor lamp
  var DOWN = [[46, 57], [86, 57], [22, 100], [108, 104], [112, 40]];
  var SLOTS = [[6, 20, 126, 23.5, 3]];
  var SKIRT = { A: [[0, 4], [128, W]], B: [[0, L]], C: [[0, 82.4], [123.6, W]], D: [[0, L]] };

  function make(K, style) {
    var M = K.M, box = K.box, rbox = K.rbox, plane = K.plane, surf = K.surf, range = K.range,
        lerp = K.lerp, within = K.within, facing = K.facing, piece = K.piece, group = K.group;
    var glows = [];
    var glow = function (x, y, z, r, k, tag) { glows.push([x, y, z, r, k, tag || null]); };

    /* ---------------- shared parts ---------------- */
    function shelves(o) {
      piece('shelves');
      var b = K.bookcase(4, 128, 30, 100, [47, 64, 82], { m: M.joinery, backM: o.backM, front: o.front, bay: 31, doorsPerBay: 1, dep: 16, updep: 12, lit: true, topM: o.topM, knob: o.knob, handleM: o.handleM, seed: SEEDS[style] || 5,
        float: o.float, shelfM: o.shelfM, doors: o.doors, doorM: o.doorM, glass: o.glass, frameM: o.frameM, pictureLights: o.pictureLights });
      b.lights.forEach(function (q) { glow(q[0], q[1], q[2], 9, .1, 'A'); });
      if (o.ladder) {                                         // a library ladder on a brass rail, leaning at the west end
        piece('ladder');
        K.tube(function (s) { return [6 + 120 * s, 97.5, 14.6]; }, .5, 10, 8, M.metal);
        var lx = o.ladder, foot = 35, at = function (x, s) { return [x, 97.5 * s, lerp(foot, 15.6, s)]; };
        [lx - 8, lx + 8].forEach(function (x) { K.tube(function (s) { return at(x, s * 1.02); }, .85, 10, 8, M.wood); });
        for (var k = 1; k <= 8; k++) (function (s) { K.tube(function (q) { return at(lx - 8 + 16 * q, s); }, .6, 3, 8, M.wood); })(k / 9.2);
      }
    }
    function deskZone(o) {
      piece('desk');
      K.desk(DX - 30, 42, DX + 30, 70, 30, { kind: o.kind, m: M.wood, legM: o.legM, inlayM: o.inlayM, modesty: o.kind !== 'pedestal' });
      piece('desk-things', 'none');
      K.reseed(13);
      /* the screen faces the one at the desk (north of it, looking south to the door) */
      if (o.monitor) within(facing([DX - 4, 0, 55], [0, 0, -1]), function () { K.monitor(0, 0, 30, 21, { backM: o.monitor, lift: 4 }); });
      else K.laptop(DX - 4, 54, 30, PI, o.laptopM === undefined ? M.black : o.laptopM);
      K.deskKit(DX - 4, 50, 30, { noKeys: !o.monitor, mugM: o.mugM });
      var head = K.deskLamp(DX - 22, 47, 30, { m: o.lampM === undefined ? M.metal : o.lampM, reach: 6 });
      K.ball(head[0], head[1] + .5, head[2], .9, M.bulb, 8);    // the lamp is on
      glow(head[0], head[1], head[2], 8, .16);
      K.bookStack(DX + 21, 30, 63, 3, 9, 6.5, .25);
      K.vase(DX + 26, 52, 30, 6, 1.6, M.ceramic, 2);
      K.bush(DX + 9, 64, 30, 2.2, 3.6, 9, 7, 3, M.pot);
      piece('chair', 'round');
      within(facing([DX, 0, 31], [0, 0, 1]), function () { K.taskChair({ m: M.sofa, frameM: o.chairFrame === undefined ? M.black : o.chairFrame }); });
      if (o.guest) {                                          // one chair for a visitor, on the door's side, clear of the reading corner
        piece('chair'); within(facing([DX - 12, 0, 97], [.0995, 0, -.995]), function () { K.diningChair(20, 21, o.guest); });
      }
    }
    function westCabinet(o) {
      piece('cabinet');
      within(K.wallFrame(WALLS.D), function () { K.sideboard(30, 88, 26, 16, o); });
      piece('cabinet-things', 'none');
      K.reseed(29);
      K.vase(8, 78, 26, 12, 2.6, M.pot, 1); K.stems(8, 78, 38, 14, 5);
      K.bookStack(8, 26, 54, 4, 10, 7, .1);
      K.bowl(8, 40, 26, 4, 2, M.ceramic);
    }
    function reading(o) {
      piece('lounge');
      /* the chair is drawn from its back left corner: place it by its middle (RC), turned 14 degrees to the room */
      var f = [-.242, 0, -.970], r = [f[2], 0, -f[0]], hw = (o.w || 29) / 2, hd = (o.d || 29) / 2;
      var RC = [RC0[0], RC0[1] - (o.fwd || 0)];                // a deeper chair stands a little further from the corner
      within(facing([RC[0] - hw * r[0] - hd * f[0], 0, RC[1] - hw * r[2] - hd * f[2]], f), function () { o.chair(); });
      piece('side', 'round'); K.pinTable(ST_[0], ST_[1], 8, 21, M.wood, M.metal, {});
      K.reseed(37); K.bookStack(ST_[0], 21, ST_[1], 2, 7, 5, .4);
      piece('lamp', 'round');
      var LP = LAMP[style] || LAMP.navy, LC = LP;
      ({ library: function () { K.floorLamp(LP[0], LP[1], 60); }, scandi: function () { K.sphereLamp(LC[0], LC[1], 56, { m: M.wood }); },
         navy: function () { K.coneLamp(LC[0], LC[1], 60, { m: M.metal }); }, studio: function () { K.coneLamp(LC[0], LC[1], 62, { m: M.black }); } }[style] || function () { K.coneLamp(LC[0], LC[1], 60, { m: M.metal }); })();
      glow(LP[0], 54, LP[1], 12, .12);
    }
    /* kind: 'drapes' (a pair, and a voile), 'voile' (the voile alone on its pole), 'blind' (a roman blind drawn up, and a voile) */
    function curtains(kind) {
      group('tallB');
      piece('curtain', 'none');
      within(K.wallFrame(WALLS.B), function () {
        if (kind === 'blind') {
          rbox(29, 97, .6, 93, 99.4, 3.4, .3, M.black, 8);
          for (var i = 0; i < 4; i++) rbox(29.5, 84.5 + i * 2.6, 1 + i * .12, 92.5, 88.6 + i * 2.6, 2.9 - i * .12, .9, M.drape, 6);
          rbox(29.5, 84, 1.5, 92.5, 84.9, 2.4, .3, M.wood, 8);
        } else K.pole(18, 102, 101.5, 5.8);
        if (kind === 'drapes') { K.drape(20, 38, .4, 100.8, 5, .4, 5.8); K.drape(84, 100, .4, 100.8, 4.4, 1.3, 5.8); }
        group('sheerB');                                    // a voile: drawn last, the glazing bars show through it
        surf(range(80), range(18), function (s, t) {
          var y = .6 + (kind === 'blind' ? 96 : 100) * t;
          return [lerp(kind === 'voile' ? 26 : 34, kind === 'voile' ? 96 : 88, s), y, 3 + .45 * Math.sin(s * 2 * PI * 15) + .15 * Math.sin(s * 2 * PI * 37)];
        }, M.sheer, { out: function () { return [0, 0, 1]; } });
      });
    }

    /* ================= the four styles ================= */
    var ST = {};
    /* ---- walnut library: deep green walls, walnut shelves with cupboards, a walnut desk with a
            leather top, a leather chair, a velvet wing chair by the window ---- */
    ST.library = {
      bands: function () { return [[0, H, M.paint]]; },
      D: function () { K.picture(40, 44, 78, 80, 1, M.metal, 2.6); },
      C: function () { K.picture(18, 46, 54, 80, 0, M.metal, 2.4); },
      furnish: function () {
        shelves({ front: 'panel', topM: M.wood, knob: true, ladder: 31 });
        deskZone({ kind: 'pedestal', inlayM: M.accent, monitor: false, guest: { kind: 'uph', m: M.sofa, frameM: M.wood, arch: 1.6, backH: 33, piping: M.wood } });
        westCabinet({ front: 'panel', n: 2, legs: 'peg', topM: M.wood, knob: true });
        reading({ chair: function () { K.wingChair(30, 30, M.accent, { legM: M.wood, cushion: 6 }); }, w: 30, d: 30 });
      },
      rug: [22, 30, 110, 110]
    };
    /* ---- oak and white: white walls, oak shelves over white cupboards, an oak desk on a white frame,
            a sling chair by the window ---- */
    ST.scandi = {
      bands: function () { return [[0, H, M.paint]]; },
      D: function () { K.picture(36, 46, 60, 78, 2, M.wood, 2); K.picture(64, 46, 84, 70, 0, M.wood, 2); },
      C: function () { K.picture(14, 46, 36, 76, 1, M.wood, 2.4); K.picture(40, 46, 62, 76, 2, M.wood, 2.4); },
      furnish: function () {
        shelves({ front: 'plain', topM: M.wood, handleM: M.metal, doors: [[0, 0], [0, 1], [2, 0], [3, 2], [3, 3], [1, 3]], doorM: M.linen });
        deskZone({ kind: 'frame', legM: M.metal, monitor: false, laptopM: M.metal, lampM: M.metal, chairFrame: M.metal });
        westCabinet({ front: 'plain', n: 2, legs: 'pin', legM: M.metal, topM: M.wood, lift: 8 });
        reading({ chair: function () { K.slingChair(28, 30, { frameM: M.wood, m: M.accent, cushion: 1 }); }, w: 28, d: 30, fwd: 2 });
      },
      rug: [22, 32, 110, 110]
    };
    /* ---- navy and brass: navy shelves and cupboards, brass, a walnut desk with slab ends, a cane
            chair by the window ---- */
    ST.navy = {
      bands: function (k) { return k === 'A' ? [[0, H, M.paint]] : [[0, DADO, M.joinery], [DADO, H, M.paint]]; },   // navy to dado height, under a brass rail
      rail: { B: [[0, 28.4], [93.6, L]], C: [[0, 82.4], [123.6, W]], D: [[0, L]] },
      D: function () { K.picture(36, 46, 82, 84, 1, M.metal, 3); },
      C: function () { K.picture(20, 50, 50, 78, 2, M.metal, 2); },
      furnish: function () {
        shelves({ front: 'rib', topM: M.stone, handleM: M.metal, glass: [0, 3], frameM: M.metal, pictureLights: M.metal });
        deskZone({ kind: 'waterfall', inlayM: M.accent, monitor: M.linen, lampM: M.metal, guest: { kind: 'cane', m: M.sofa, frameM: M.wood, backH: 32 } });
        westCabinet({ front: 'rib', n: 2, legs: 'block', topM: M.stone });
        reading({ chair: function () { K.caneChair(28, 28, { m: M.accent, cushion: 6 }); }, w: 28, d: 28 });
      },
      rug: [22, 30, 110, 110]
    };
    /* ---- graphite studio: grey walls, charcoal shelves on black, an oak desk on a black frame, a
            timber lounge chair ---- */
    ST.studio = {
      bands: function (k) { return k === 'A' ? [[0, H, M.feature]] : [[0, H, M.paint]]; },
      D: function () { K.picture(34, 42, 86, 80, 2, M.black, 0); },
      C: function () {},
      furnish: function () {
        shelves({ front: 'flute', topM: M.wood, handleM: M.black, backM: M.feature, float: true, shelfM: M.wood });
        deskZone({ kind: 'frame', legM: M.black, monitor: M.feature, lampM: M.black, mugM: M.accent });
        westCabinet({ front: 'flute', n: 2, legs: 'plinth', topM: M.wood, lift: 4, handles: false });
        reading({ chair: function () { K.frameChair(29, 29, M.accent, { slats: 5, seat: 14.5, backH: 28, armH: 21, cushion: 6.6 }); }, w: 29, d: 29, fwd: 3 });
      },
      rug: [22, 32, 110, 108]
    };

    var S = ST[style] || ST[STYLES[0]];

    /* ---------------- walls ---------------- */
    K.walls(spec, function (k) {
      piece('wall', 'none');
      if (k === 'B') K.windowAt(32, 90, 30, 94, 2);
      if (k === 'C') K.door(86, 120, 84);
      if (S[k]) S[k]();
      if (S.rail && S.rail[k]) S.rail[k].forEach(function (q) { K.inlay(q[0], DADO, q[1], DADO + .9, 0, M.metal); });
    }, { cornice: false, bands: S.bands });

    K.floor(W, L, 2.2);
    group('furn');
    piece('rug', 'rug');
    K.rug(S.rug[0], S.rug[1], S.rug[2], S.rug[3], false);
    S.furnish();
    piece('plant', 'round');
    /* a different plant in each look */
    ({ library: function () { K.bush(PL[0], PL[1], 0, 7, 16, 28, 13, 5, M.pot); }, scandi: function () { K.bush(PL[0], PL[1], 0, 7.5, 14, 32, 15, 11, M.pot); },
       navy: function () { K.bush(PL[0], PL[1], 0, 7.5, 18, 30, 14, 21, M.pot); }, studio: function () { K.bush(PL[0], PL[1], 0, 6.5, 20, 24, 11, 33, M.pot); } }[style] || function () { K.bush(PL[0], PL[1], 0, 7, 16, 28, 13, 5, M.pot); })();
    curtains({ scandi: 'voile', studio: 'blind' }[style] || 'drapes');

    /* ---------------- ceiling ---------------- */
    K.flatCeiling(W, L, H, DOWN, SLOTS, { gap: 1 });
    /* each look's own ceiling, clear of the shelf wall and its slot: a moulded frame in the library, pale oak
       slats over the scandi room, a navy panel in a brass frame, oak beams across the studio */
    ({ library: function () { K.ceilingDetail('frame', W, L, H, { rect: [12, 32, W - 12, L - 12], m: M.trim }); },
       scandi: function () { K.ceilingDetail('slats', W, L, H, { area: [10, 30, W - 10, L - 6], w: 2.2, gap: 1.8, m: M.wood, downs: DOWN }); },
       navy: function () { K.ceilingDetail('panel', W, L, H, { rect: [14, 32, W - 14, L - 14], m: M.joinery, frameM: M.metal, downs: DOWN }); },
       studio: function () { K.ceilingDetail('beams', W, L, H, { n: 2, rect: [.5, 30, W - .5, L - .5], shift: 4, w: 4.5, d: 5, m: M.wood }); } }[style] || function () {})();
    DOWN.forEach(function (p) { glows.push([p[0], H - .5, p[1], 4.5, .3, 'ceil']); });
    return { rug: S.rug, glows: glows };
  }

  var spec = {
    id: 'office', name: 'Home office', WALLS: WALLS, size: [W, L], H: H, Hc: H, make: make, styles: STYLES,
    openings: [{ wall: 'B', u: [32, 90], kind: 'window' }, { wall: 'C', u: [86, 120], kind: 'door' }],
    skirt: SKIRT,
    tall: { tallB: 'B' }, glassCut: { sheerB: 'B' },
    through: ['sheer', 'daylight'],                     // daylight comes through the voile
    emit: { downlight: [90, 70, 43], daylight: [2.1, 2.2, 2.4], led: [27, 20, 11] },   // strong strips: the shelf wall carries the room at night beam: { downlight: 7 },
    softboxes: [
      [[.24, .245, .255], [24, H - 3, 24], [84, 0, 0], [0, 0, 76], [0, -1, 0]],
      [[.10, .103, .108], [3, 24, 16], [0, 0, 90], [0, 64, 0], [1, 0, 0]],
      /* the sun: the window opening itself, just behind the voile, throwing a narrow beam down into the room, so a
         patch the shape of the window falls on the floor, the rug and the desk corner (the wall has no hole for it to come through) */
      [[1.3, 1.2, 1.0], [W - 1.5, 30.5, 32.5], [0, 0, 57], [0, 63, 0], [-.55, -.835, 0], 80]
    ],
    view: {
      exposure: 1.45, balance: [1.0, .985, .965],
      start: { yaw: -34, pitch: 40 }, centre: [66, 30, 60],
      entry: [33, 116], look: [104, 55, 24],
      env: [66, 54, 60], rug: [22, 30, 110, 110],
      glows: []
    }
  };

  spec.ui = {
    tab: 'Office', title: 'Home office',
    blurb: 'An 11 by 10 ft study: a wall of lit shelves over cupboards, a desk facing the door and a reading corner by the window.',
    strip: [['paint', 1.2], ['joinery', 1.2], ['wood', 1], ['chair', .8], ['floor', 1]],
    parts: [
      { id: 'paint', name: 'Walls', note: 'The paint on the walls', opts: [
        ['green', 'Library green', '#5a6e5e', { paint: '#5a6e5e' }],
        ['white', 'Soft white', '#eeece7', { paint: '#eeece7' }],
        ['warm', 'Warm white', '#ebe3d4', { paint: '#ebe3d4' }],
        ['grey', 'Concrete grey', '#a5a29c', { paint: '#a5a29c' }],
        ['clay', 'Clay', '#c49a7f', { paint: '#c49a7f' }],
        ['ink', 'Ink blue', '#33405a', { paint: '#33405a' }]
      ] },
      { id: 'joinery', name: 'Shelves and cupboards', note: 'The shelving wall and the low cabinet', opts: [
        ['walnut', 'Walnut', '#6b4a33', { joinery: '#6b4a33', joineryGrain: 1 }],
        ['oak', 'Oak', '#b08a5c', { joinery: '#b08a5c', joineryGrain: 1 }],
        ['white', 'White lacquer', '#e8e4dc', { joinery: '#e8e4dc', joineryGrain: 0 }],
        ['navy', 'Navy lacquer', '#2e3b55', { joinery: '#2e3b55', joineryGrain: 0 }],
        ['sage', 'Sage lacquer', '#8d9883', { joinery: '#8d9883', joineryGrain: 0 }],
        ['charcoal', 'Charcoal', '#4b4946', { joinery: '#4b4946', joineryGrain: 0 }]
      ] },
      { id: 'wood', name: 'Desk', note: 'The desk and the tops', opts: [
        ['walnut', 'Walnut', '#6b4a33', { wood: '#6b4a33', woodGrain: 1 }],
        ['oak', 'Oak', '#b48d5f', { wood: '#b48d5f', woodGrain: 1 }],
        ['teak', 'Teak', '#86643f', { wood: '#86643f', woodGrain: 1 }],
        ['ash', 'Pale ash', '#cdb592', { wood: '#cdb592', woodGrain: .8 }],
        ['ebony', 'Ebony', '#2a2421', { wood: '#2a2421', woodGrain: .5 }]
      ] },
      { id: 'floor', name: 'Floor', note: 'Wood, stone or tiles', opts: [
        ['oak', 'Oak planks', ['#a7845c', '#8c6a45'], { floor: '#a7845c', floorB: '#8c6a45', floorKind: 1 }],
        ['pale', 'Pale oak', ['#c9ab83', '#b19168'], { floor: '#c9ab83', floorB: '#b19168', floorKind: 1 }],
        ['smoked', 'Smoked oak', ['#6b5240', '#56402f'], { floor: '#6b5240', floorB: '#56402f', floorKind: 1 }],
        ['botticino', 'Beige marble', ['#ddd0ba', '#ad9878'], { floor: '#ddd0ba', floorB: '#ad9878', floorKind: 0 }],
        ['grey', 'Grey tiles', ['#8d8a85', '#a19e98'], { floor: '#8d8a85', floorB: '#a19e98', floorKind: 3 }]
      ] },
      { id: 'chair', name: 'Desk chair', note: 'The desk chair and the visitors\' chairs', opts: [
        ['cognac', 'Cognac leather', '#94673f', { sofa: '#94673f', sheen: .4, gloss: .5 }],
        ['camel', 'Camel', '#b08a5e', { sofa: '#b08a5e', sheen: .4, gloss: .3 }],
        ['oat', 'Oat', '#cdbfa6', { sofa: '#cdbfa6', sheen: .3, gloss: 0 }],
        ['grey', 'Grey', '#8c8a86', { sofa: '#8c8a86', sheen: .3, gloss: 0 }],
        ['black', 'Black leather', '#262524', { sofa: '#262524', sheen: .3, gloss: .5 }]
      ] },
      { id: 'lounge', name: 'Reading chair', note: 'The chair by the window and the desk inlay', opts: [
        ['olive', 'Olive velvet', '#626b45', { accent: '#626b45' }],
        ['rust', 'Rust', '#9a5236', { accent: '#9a5236' }],
        ['tan', 'Tan leather', '#9b6b42', { accent: '#9b6b42' }],
        ['ivory', 'Ivory', '#e2dccf', { accent: '#e2dccf' }],
        ['charcoal', 'Charcoal', '#3d3c3a', { accent: '#3d3c3a' }]
      ] },
      { id: 'fittings', name: 'Metal', note: 'Handles, legs, the lamps and frames', opts: [
        ['gold', 'Brushed gold', '#c39a52', { metal: [.56, .40, .17], rough: 1.5 }],
        ['brass', 'Antique brass', '#8f7445', { metal: [.34, .24, .11], rough: 1.8 }],
        ['white', 'White', '#e8e6e1', { metal: [.70, .69, .66], rough: 4 }],
        ['nickel', 'Brushed nickel', '#b8b6b0', { metal: [.50, .50, .48], rough: 2.2 }],
        ['black', 'Matt black', '#262626', { metal: [.035, .035, .035], rough: 3.6 }]
      ] },
      { id: 'rug', name: 'Rug', note: 'The rug under the desk', opts: [
        ['classic', 'Classic', ['#9a3b2e', '#2f3a4a'], { rug: ['#9a3b2e', '#2f3a4a', '#d9c7a6', 1] }],
        ['border', 'Plain with a border', ['#d8cfbe', '#a49379'], { rug: ['#d8cfbe', '#a49379', '#ece6da', 0] }],
        ['abstract', 'Abstract', ['#cfc3ae', '#8c7a63'], { rug: ['#cfc3ae', '#8c7a63', '#e8e0d0', 3] }],
        ['stripe', 'Stripes', ['#5b5955', '#8e8a83'], { rug: ['#5b5955', '#45433f', '#8e8a83', 4] }],
        ['flatweave', 'Flatweave', ['#dccfb8', '#b4673f'], { rug: ['#dccfb8', '#b4673f', '#6f7f6a', 4] }]
      ] },
      { id: 'light', name: 'Lamp light', note: 'The colour of the lamps, downlights and the slot', opts: [
        ['warm', 'Warm', '#f2c98c', { light: 'warm' }],
        ['neutral', 'Neutral', '#f4dcb6', { light: 'neutral' }],
        ['white', 'Soft white', '#f1e8d8', { light: 'white' }]
      ] }
    ],
    looks: [
      { id: 'library', name: 'Walnut library', line: 'Library green, walnut, a leather-topped desk, brass',
        set: { paint: 'green', joinery: 'walnut', wood: 'walnut', floor: 'smoked', chair: 'cognac', lounge: 'olive', fittings: 'gold', rug: 'classic', light: 'warm' },
        extra: { trim: '#e9e4da', linen: '#ece5d8', ceramic: '#e4dccd', pot: '#7a6a55', drape: '#c9bfa9', stone: '#e6e2da', art: ['#c9b393', '#56614a', '#2c2724'], mix: [1.6, .4], night: { day: .03, lamps: 2.4 }, dayExposure: 1.2, exposure: 1.14 } },
      { id: 'scandi', name: 'Oak & white', line: 'White walls, oak shelves, pale ash and white metal',
        set: { paint: 'white', joinery: 'oak', wood: 'ash', floor: 'pale', chair: 'grey', lounge: 'rust', fittings: 'white', rug: 'flatweave', light: 'neutral' },
        extra: { trim: '#f0eee9', linen: '#efebe3', ceramic: '#ebe6dd', pot: '#d8d1c4', drape: '#e6e1d7', stone: '#e6e2da', art: ['#d8cdb8', '#9aa08c', '#3a3a36'], mix: [1.45, .35], night: { day: .03, lamps: 2.0 }, exposure: 1.08 } },
      { id: 'navy', name: 'Navy & brass', line: 'Navy shelves, walnut, brass and a cane chair',
        set: { paint: 'warm', joinery: 'navy', wood: 'walnut', floor: 'oak', chair: 'camel', lounge: 'ivory', fittings: 'gold', rug: 'abstract', light: 'warm' },
        extra: { trim: '#efe9df', linen: '#efe7d9', ceramic: '#e6dccb', pot: '#b9a58a', drape: '#dcd2c1', stone: '#e8e4dc', vein: '#9b968e', cane: '#c4a679', art: ['#c4a678', '#33405a', '#262524'], mix: [1.5, .4], night: { day: .03, lamps: 2.4, exposure: 1.3 }, dayExposure: 1.2, exposure: 1.06 } },
      { id: 'studio', name: 'Graphite studio', line: 'Grey walls, charcoal fluted cupboards, oak and black',
        set: { paint: 'grey', joinery: 'charcoal', wood: 'oak', floor: 'grey', chair: 'black', lounge: 'rust', fittings: 'black', rug: 'stripe', light: 'neutral' },
        extra: { trim: '#e9e7e2', linen: '#e3dfd8', ceramic: '#e3dfd8', pot: '#3b3a38', drape: '#cfcbc4', feature: '#706e6a', art: ['#bdb6aa', '#9a5236', '#262524'], mix: [1.55, .45], night: { day: .03, lamps: 2.4, exposure: 1.3 }, dayExposure: 1.15, exposure: 1.16 } }
    ]
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = spec;
  else (host.Rooms = host.Rooms || {}).office = spec;
})(this);
