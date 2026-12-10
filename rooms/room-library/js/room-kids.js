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
    /* the low storage along wall A, a different form in each look: open cubbies, a chest of drawers,
       a cane-fronted bench with a cushion; o.vase a vase of stems on top */
    function cubbies(o) {
      piece('cubbies');
      if (o.kind === 'chest' || o.kind === 'bench') {
        var top = o.kind === 'bench' ? 18 : 30, d = o.kind === 'bench' ? 17 : 18;
        rbox(54, 3, 0, 108, top, d, .4, M.joinery, 4);
        box(55, 0, 1, 107, 3, d - 2, M.black, 8, 'zY');
        K.fronts(54.5, 107.5, 3.6, top - .6, d, 3, o.front || 'plain', M.joinery, { handleM: M.metal, knob: true, handleY: top - 5 });
        rbox(53.6, top, -.2, 108.4, top + 1.4, d + .6, .4, M.wood, 3);
        if (o.kind === 'bench') K.soft(56, top + 1.4, 1, 106, top + 5.4, d - .5, 1.6, M.sofa, { crown: 1, seed: 3 });
      } else {
        K.bookcase(54, 108, 0, 31, [15.5], { m: M.joinery, bay: 18, dep: 15, updep: 15, t: 1.2, seed: o.seed || 3 });
        rbox(53.6, 31, -.2, 108.4, 32.4, 15.6, .4, M.wood, 3);
      }
      piece('cubby-things', 'none');
      K.reseed(43 + (o.seed || 0));
      var y = o.kind === 'bench' ? 24.8 : (o.kind === 'chest' ? 31.4 : 32.4);
      piece('bedside-lamp', 'none');
      K.tableLamp(61, 7.5, y, .62); glow(61, y + 13, 7.5, 7, .08);
      if (o.vase) { K.vase(72, 8, y, 8, 2, M.ceramic, 0); K.stems(72, 8, y + 8, 10, 4); }
      if (o.kind !== 'bench') K.bookStack(98, y, 8, 3, 8, 6, .3);
      within(K.facing([86, y, 8], [0, 0, 1]), function () { toys(0, 0, 0, 1); });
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
    /* a teddy sitting up, its back to -z (in whatever frame is in force) */
    function teddy(x, y, z, m) {
      K.ball(x, y + 2.6, z, 2.7, m, 16, .92); K.ball(x, y + 6.5, z + .3, 2.1, m, 16);
      [-1, 1].forEach(function (k) {
        K.ball(x + k * 1.6, y + 8.2, z, .8, m, 10); K.ball(x + k * 2.6, y + 3.6, z + 1, 1, m, 10);
        K.ball(x + k * 1.7, y + .9, z + 2.4, 1.15, m, 10);
      });
      K.ball(x, y + 6.1, z + 2.1, .75, M.linen, 10);
    }
    /* wall B: a window seat with drawers under the window, book ledges at a child's height beside it */
    function windowWall(o) {
      group('tallB');                                                             // cut down with wall B
      piece('window-seat');
      within(K.wallFrame(WALLS.B), function () {
        rbox(38, 3, 0, 106, 17, 19, .5, M.joinery, 4); box(39, 0, 1, 105, 3, 17, M.black, 8, 'zY');
        K.fronts(38.5, 105.5, 3.6, 16.4, 19, 3, o.front || 'plain', M.joinery, { handleM: M.metal, knob: true, handleY: 12 });
        rbox(37.6, 17, -.2, 106.4, 18.2, 19.6, .4, M.wood, 3);
        K.soft(38.4, 18.2, .5, 105.6, 22.6, 18.8, 1.8, M.linen, { crown: 1.2, seed: 6 });
        K.pillow(46, 23, 4, 9, 8, 3, 1.2, M.accent, .25); K.pillow(97, 23, 4, 9, 8, 3, 1.2, M.fabric, -.2);
        /* a pelmet over the window, a roman blind drawn up under it */
        piece('blind', 'none');
        rbox(36, 94, 0, 108, 106, 7.4, .4, M.joinery, 4);
        for (var i = 0; i < 3; i++) rbox(40, 84.6 + i * 3, 3.6, 102, 88 + i * 3, 6.8 - i * .25, 1.4, M.drape, 3);
        /* book ledges, faces out, from knee height to 4 ft 6 in, on the free side of the seat (the wardrobe
           meets the wall on the other), a strip of light under the top one */
        piece('book-ledges');
        [[8, 36]].forEach(function (q) {
          [22, 38, 54].forEach(function (y, k) {
            rbox(q[0], y - 1, 0, q[1], y, 4.6, .25, M.joinery, 3); rbox(q[0], y, 4, q[1], y + 2.4, 4.6, .2, M.joinery, 3);
            K.reseed(23 + k * 7 + q[0]); K.bookRow(q[0] + 1, q[1] - 1, y, .4, 3.6);
          });
          plane([q[0] + 1, 53.4 - 1.05, 3.4], [q[1] - q[0] - 2, 0, 0], [0, 0, -1], M.led, 6);
        });
      });
      group('furn');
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
        /* a study desk built in beside it: a top on the wardrobe's side and a slim leg, open beneath for knees */
        rbox(56, 25.6, 0, 92, 27, 22, .3, M.wood, 3);
        rbox(90, 0, 19, 91.6, 25.6, 20.6, .2, M.joinery, 4);
        rbox(56.3, 18, 0, 90, 25.6, 2, .2, M.joinery, 4);                         // a back rail
        /* a pinboard and a shelf over the desk, a strip of light under the shelf */
        plane([57.5, 31, .15], [33, 0, 0], [0, 22, 0], M.sofa, 4);
        rbox(56.8, 30.4, 0, 91.2, 31, .8, .1, M.wood, 3); rbox(56.8, 53, 0, 91.2, 53.6, .8, .1, M.wood, 3);
        rbox(56, 58, 0, 92, 59.2, 10, .3, M.joinery, 3);
        plane([57, 57.95, 8.6], [34, 0, 0], [0, 0, -1.2], M.led, 6);
        K.reseed(71); K.bookRow(58, 76, 59.2, .5, 8); K.vase(84, 5, 59.2, 6, 1.8, M.ceramic, 2);
        [[60, 46, M.accent], [66, 38, M.linen], [74, 44, M.fabric], [80, 36, M.linen], [85, 47, M.accent]].forEach(function (q) { rbox(q[0] - 2.4, q[1] - 2.8, .2, q[0] + 2.4, q[1] + 2.8, .35, .05, q[2], 4); });
        /* a loft row along the rest of the wall, over the desk and the door */
        rbox(56, 90, 0, 142, 112.6, 18, .4, M.joinery, 4);
        K.fronts(56.5, 141.5, 90.6, 112.2, 18, 5, 'plain', M.joinery, { handles: false });
      });
      piece('desk-things', 'none');
      K.reseed(17);
      var head = K.deskLamp(80, 124, 27, { m: o.lampM === undefined ? M.metal : o.lampM, reach: 6 });
      glow(head[0], head[1] - 1, head[2], 4, .07);
      K.bookStack(62, 27, 124, 3, 9, 6.5, .2);
      K.vase(72, 127, 27, 4, 1.3, M.pot, 2);                                     // a pencil pot
      piece('chair'); within(facing([70, 0, 100], [0, 0, 1]), function () { K.diningChair(16, 16, o.chair); });
      group(was);
    }
    function play(o) {
      piece('beanbag', 'round');
      if (o.seat === 'pouf') K.drum(98, 92, 8, 14, M.sofa, { groove: 1 });
      else if (o.seat === 'cushions') { K.soft(86, 0, 82, 108, 5, 102, 2, M.accent, { crown: 1.2, seed: 5 }); K.soft(89, 5, 85, 105, 9, 99, 1.6, M.fabric, { crown: 1, seed: 9 }); }
      else { K.soft(88, 0, 84, 108, 15, 102, 6.5, M.accent, { crown: 2.6, seed: 7 }); K.pillow(98, 12, 89, 6, 5, 2.4, .9, M.fabric, .2); }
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
      piece('teepee-lamp', 'none');
      K.ball(cx - face[0] * 4, 9, cz - face[1] * 4, 2.2, M.shade, 16); glow(cx - face[0] * 4, 9, cz - face[1] * 4, 10, .1);   // a paper lantern inside
    }
    /* a reading sconce by the bed's head, on wall A (the bunk gets one per bed) */
    function sconces(ys) {
      piece('sconce', 'none');
      ys.forEach(function (y) { K.sconce(48, y); glow(48, y, 6, 9, .1); });
    }
    /* string lights looped along wall D over the bed */
    function stringLights(u0, u1, y, sag) {
      piece('string-lights', 'none');
      within(K.wallFrame(WALLS.D), function () {
        var at = function (s) { return [lerp(u0, u1, s), y - sag * 4 * s * (1 - s), .9]; };
        tube(at, .12, 60, 4, M.black);
        for (var i = 1; i < 16; i++) { var p = at(i / 16); K.ball(p[0], p[1] - .7, p[2], .5, M.bulb, 8); }
      });
    }
    /* flat shapes painted on a wall (in its frame): hills, waves, a sun */
    function hills(u0, u1, y0, amp, ph, m, d) {
      surf(range(60), [0, 1], function (s, t) { var u = lerp(u0, u1, s), yt = y0 + amp * (.6 + .4 * Math.sin(u * .045 + ph) * Math.cos(u * .021 + ph * 1.7)); return [u, t * yt, d]; },
        m, { out: function () { return [0, 0, 1]; } });
    }
    /* a band of waves painted on a wall, crests up to base + amp, one crest every wl inches */
    function waves(u0, u1, base, amp, wl, ph, m, d) {
      surf(range(Math.round((u1 - u0) / 1.2)), [0, 1], function (s, t) { var u = lerp(u0, u1, s); return [u, t * (base + amp * Math.abs(Math.sin(PI * u / wl + ph))), d]; },
        m, { out: function () { return [0, 0, 1]; } });
    }
    /* a picture ledge on a wall (in its frame), prints leaning on it: ps is [[u0, u1, height, print], ...] */
    function pictureLedge(u0, u1, y, ps, m) {
      rbox(u0, y - 1.2, 0, u1, y, 4.2, .2, m, 3); rbox(u0, y, 3.4, u1, y + 1.2, 4.2, .15, m, 3);
      ps.forEach(function (q) { K.picture(q[0], y + .4, q[1], y + .4 + q[2], q[3], m, 1.6); });
    }
    /* the free corner by the window: a floor lamp to read by, and each look's own thing to sit on or play with */
    function nook(o) {
      piece('nook-lamp', 'none');
      K.floorLamp(116, 9.6, 50); glow(116, 54, 9.6, 11, .1);
      piece('nook', 'round');
      if (o.kind === 'beanbag') { K.soft(120, 0, 9, 138, 15, 29, 6.5, o.m, { crown: 2.6, seed: 4 }); K.pillow(129, 12.5, 16, 6, 5, 2.4, .9, M.linen, -.3); }
      else if (o.kind === 'basket') {
        lathe(129, 19, [[0, 0], [7.4, 0], [8.6, 12], [8.2, 12.3], [7.2, .8], [0, .8]], 40, M.cane, { step: 2 });
        [[-2.6, 0, M.accent, 3.3], [2.8, 1.4, M.pot, 3], [.4, -2.8, M.linen, 2.8], [-.6, 2.6, M.fabric, 2.6]].forEach(function (b) { K.ball(129 + b[0], 11.6 + b[3] * .3, 19 + b[1], b[3], b[2], 16); });
      } else {                                              // a doll's cradle: a low drum with a cushion and a teddy in it
        K.drum(129, 19, 8.5, 9, M.cane, { groove: 1 }); K.soft(122.5, 7.4, 12.5, 135.5, 10.6, 25.5, 1.4, M.fabric, { crown: 1, seed: 8 });
        teddy(129, 10.2, 18, M.sofa);
      }
    }
    /* a row of scallops standing on the rail at 40 in (blush) */
    function scallops(u0, u1) {
      for (var u = u0 + 4; u + 4 <= u1; u += 8) (function (c) {
        surf(range(18), [0, 1], function (s, t) { var a = s * PI; return [c + t * 4 * Math.cos(a), 40.6 + t * 4 * Math.sin(a), .12]; }, M.feature, { out: function () { return [0, 0, 1]; } });
      })(u);
    }
    function disc(u, y, r, m, d) {
      surf(range(36), [0, 1], function (s, t) { var a = s * 2 * PI; return [u + t * r * Math.cos(a), y + t * r * Math.sin(a), d]; }, m, { out: function () { return [0, 0, 1]; } });
    }
    function curtains() {
      group('tallB');
      piece('curtain', 'none');
      within(K.wallFrame(WALLS.B), function () {
        group('sheerB');                                    // a voile: drawn last, the glazing bars show through it
        surf(range(80), range(14), function (s, t) {
          var y = 30.6 + 63.6 * t;
          return [lerp(38, 104, s), y, 2.8 + .45 * Math.sin(s * 2 * PI * 17) + .15 * Math.sin(s * 2 * PI * 41)];
        }, M.sheer, { out: function () { return [0, 0, 1]; } });
      });
    }

    /* ================= the four styles ================= */
    var ST = {};
    /* ---- meadow: sage walls, a painted rainbow over the cubbies and hills along the bed, an oak house
            bed hung with bunting and string lights, a teepee in the corner by the wardrobe ---- */
    ST.meadow = {
      bands: function () { return [[0, H, M.paint]]; },
      A: function () {
        K.archBand({ u0: 62, u1: 100, spring: 54 }, 0, M.accent, { w: 4, th: .1 });
        K.archBand({ u0: 66, u1: 96, spring: 54 }, .1, M.feature, { w: 4, th: .1 });
        K.archBand({ u0: 70, u1: 92, spring: 54 }, .2, M.linen, { w: 4, th: .1, fillM: M.pot });
      },
      D: function () { disc(40, 90, 8, M.accent, .08); hills(0, L, 0, 74, 1.3, M.linen, .1); hills(0, L, 0, 54, 4.1, M.feature, .2); hills(0, L, 0, 30, 2.6, M.pot, .3); },
      furnish: function () {
        piece('bed'); K.kidBed(bedFrame(), BED.w, BED.len, { kind: 'house', m: M.wood, bunting: M.accent, drawers: false, bed: { duvetM: M.fabric, throwM: M.linen, pillows: 2, cushion: M.accent } });
        stringLights(54, 128, 80, 7);
        sconces([42]);
        cubbies({ vase: true });
        windowWall({ front: 'panel' });
        wardrobe({ front: 'panel', knob: true, chair: { kind: 'spindle', frameM: M.wood, seat: 15, backH: 28, lean: 1.6 } });
        within(bedFrame(), function () { piece('teddy', 'none'); teddy(31, 23.6, 30, M.sofa); });
        teepee(123, 15, 11, 52, [-.6, .8]);
        play({});
        piece('light', 'none'); K.lantern(80, 97, 72, 7, { hang: H }); K.ball(80, 94.5, 72, 1.4, M.bulb, 10); glow(80, 95, 72, 16, .07);
      },
      rug: [50, 38, 114, 104]
    };
    /* ---- ocean: a navy wall behind a white bunk bed with waves along it, a ring of light, a chest
            of drawers, white cupboards, a striped rug ---- */
    ST.ocean = {
      bands: function (k) { return k === 'D' ? [[0, H, M.feature]] : [[0, H, M.paint]]; },
      A: function () {                                       // the sea along the wall, a ledge of prints over the chest
        waves(0, W, 44, 6, 17, .4, M.feature, .1); waves(0, W, 33, 5, 14, 1.3, M.fabric, .2); waves(0, W, 23, 4, 12, 2.1, M.pot, .3);
        pictureLedge(58, 106, 62, [[62, 78, 20, 0], [81, 92, 14, 1], [95, 103, 11, 2]], M.wood);
      },
      B: function () {                                       // the sea stops short of the window: under it, only the nearest swell
        [[0, 38], [104, L]].forEach(function (q) { waves(q[0], q[1], 44, 6, 17, 1.1, M.feature, .1); waves(q[0], q[1], 33, 5, 14, 2.0, M.fabric, .2); });
        waves(0, L, 23, 4, 12, .2, M.pot, .3);
      },
      D: function () { waves(0, L, 33, 5, 14, .7, M.fabric, .2); waves(0, L, 23, 4, 12, 1.6, M.pot, .3); },
      furnish: function () {
        piece('bed'); K.kidBed(bedFrame(), BED.w, BED.len, { kind: 'bunk', m: M.wood, headM: M.joinery, bed: { duvetM: M.fabric, pillows: 2, cushion: M.accent, tuck: true }, top: { duvetM: M.linen, throwM: M.fabric, pillows: 2, tuck: true } });
        sconces([34, 70]);
        cubbies({ kind: 'chest', front: 'rib', seed: 7 });
        windowWall({ front: 'rib' });
        wardrobe({ front: 'rib', lampM: M.joinery, chair: { kind: 'spindle', frameM: M.joinery, seat: 15, backH: 28, lean: 1.6 } });
        within(bedFrame(), function () { piece('teddy', 'none'); teddy(31, 23.6, 30, M.sofa); });
        nook({ kind: 'beanbag', m: M.feature });
        play({ seat: 'cushions' });
        piece('light', 'none'); K.ringLight(82, 72, H, 13, 10, 7);
        surf(range(48), [0, 1], function (s, t) { var a = s * 2 * PI, r = lerp(7.6, 9.6, t); return [82 + r * Math.cos(a), H - 13 - .3, 72 + r * Math.sin(a)]; }, M.led, { n: function () { return [0, -1, 0]; } });
        glow(82, 98, 72, 22, .06);
      },
      rug: [50, 38, 114, 104]
    };
    /* ---- blush and cane: blush panelling below a rail, scallops along it, an arched upholstered bed
            under a canopy, a cane-fronted bench, cane doors ---- */
    ST.blush = {
      bands: function () { return [[0, 40, M.feature], [40, H, M.paint]]; },
      A: function () { K.rail(0, W, 39, M.trim); K.panels(56, 140, 8, 34, 4, 3, M.feature); scallops(0, W); K.picture(66, 54, 84, 78, 0, M.metal, 2); K.picture(88, 58, 100, 72, 2, M.metal, 1.6); },
      B: function () { K.rail(0, L, 39, M.trim); },
      C: function () { K.rail(56, 92.4, 39, M.trim); K.rail(131.6, W, 39, M.trim); },
      D: function () {
        K.rail(0, L, 39, M.trim); scallops(0, L);
        /* a canopy: a crown over the bed's middle, voile falling either side */
        rbox(79, 95, 0, 99, 97.4, 7, .9, M.trim, 3);
        [1, -1].forEach(function (side) {
          surf(range(44), range(22), function (s, t) {
            var tt = Math.pow(t, 1.5), u = lerp(89 + side * (.6 + 9 * s), 89 + side * (9 + 31 * s), tt);
            return [u, lerp(95.2, 27, t) - 2.2 * Math.sin(PI * t) * s, lerp(5.6, 2.2, t) + .5 * Math.sin(s * 2 * PI * 6 + side) * (.35 + .65 * t)];
          }, M.drape, { out: function () { return [0, 0, 1]; } });
        });
      },
      furnish: function () {
        piece('bed'); K.kidBed(bedFrame(), BED.w, BED.len, { kind: 'arch', headM: M.sofa, drawers: false, bed: { duvetM: M.fabric, throwM: M.accent, pillows: 2, cushion: M.accent } });
        sconces([46]);
        cubbies({ kind: 'bench', front: 'cane', seed: 11 });
        windowWall({ front: 'cane' });
        wardrobe({ front: 'cane', lampM: M.metal, chair: { kind: 'cane', m: M.accent, frameM: M.wood, seat: 15, backH: 28, lean: 1.6 } });
        within(bedFrame(), function () { piece('teddy', 'none'); teddy(31, 23.6, 30, M.linen); });
        nook({ kind: 'cradle' });
        play({ seat: 'pouf' });
        piece('light', 'none'); K.domeLight(84, 70, H, 30, 13, M.cane); glow(84, 80, 70, 18, .06);
      },
      rug: [50, 38, 114, 104]
    };
    /* ---- sunny: mustard below a rail, white above with a sun and an arch over the bed, a timber bed
            with a cane head, white cupboards, a teal enamel dome ---- */
    ST.sunny = {
      bands: function () { return [[0, 44, M.feature], [44, H, M.paint]]; },
      A: function () {
        K.rail(0, W, 43, M.wood);
        /* a peg rail over the cubbies, a bag and a hat on it */
        rbox(56, 58, 0, 106, 62, 1, .3, M.wood, 3);
        [62, 72, 82, 92, 100].forEach(function (u) { tube(function (s) { return [u, 60, 1 + 2.6 * s]; }, .45, 2, 8, M.wood); });
        K.soft(68, 42, .8, 77, 57, 3.6, 1.2, M.accent, { crown: 1, seed: 2 }); K.ball(92, 58, 2.6, 4, M.linen, 18, .45);
        disc(27, 70, 11, M.pot, .1);
        K.archBand({ u0: 4, u1: 22, spring: 46 }, .15, M.accent, { w: 9, th: .1, fillM: M.accent });
      },
      B: function () { K.rail(0, L, 43, M.wood); },
      C: function () { K.rail(56, 92.4, 43, M.wood); K.rail(131.6, W, 43, M.wood); },
      D: function () {
        K.rail(0, L, 43, M.wood);
        /* a picture ledge over the bed, three prints leaning on it */
        rbox(56, 66, 0, 126, 67.2, 4.2, .2, M.wood, 3); rbox(56, 67.2, 3.4, 126, 68.4, 4.2, .15, M.wood, 3);
        K.picture(62, 67.6, 82, 90, 0, M.wood, 1.6); K.picture(86, 67.6, 100, 84, 1, M.wood, 1.6); K.picture(104, 67.6, 120, 88, 2, M.wood, 1.6);
      },
      furnish: function () {
        piece('bed'); K.kidBed(bedFrame(), BED.w, BED.len, { kind: 'cane', m: M.wood, drawers: true, headM: M.joinery, bed: { duvetM: M.fabric, throwM: M.linen, pillows: 2, cushion: M.accent } });
        sconces([48]);
        cubbies({ seed: 13 });
        windowWall({ front: 'flute' });
        wardrobe({ front: 'flute', lampM: M.accent, chair: { kind: 'spindle', frameM: M.wood, seat: 15, backH: 28, lean: 1.6 } });
        within(bedFrame(), function () { piece('teddy', 'none'); teddy(31, 23.6, 30, M.sofa); });
        nook({ kind: 'basket', seed: 9 });
        play({});
        piece('light', 'none'); K.domeLight(82, 74, H, 24, 8, M.accent); glow(82, 86, 74, 16, .06);   // an enamel dome, in the accent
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
    ({ meadow: function () { K.tree(9, 122, 6.5, 13, 50, 9); }, ocean: function () { K.bush(9, 122, 0, 7, 14, 30, 14, 13, M.pot); },
       blush: function () { K.tree(9, 122, 7, 15, 56, 27); }, sunny: function () { K.bush(9, 122, 0, 6.5, 20, 24, 11, 31, M.pot); } }[style] || function () { K.tree(9, 122, 6.5, 13, 50, 9); })();
    curtains();

    K.flatCeiling(W, L, H, DOWN, [], { gap: 1 });
    /* each look's own ceiling: oak beams over the meadow, a night-blue panel over the bunks,
       a moulded frame and rose round the blush dome, slats over the sunny bed */
    ({ meadow: function () { K.ceilingDetail('beams', W, L, H, { n: 2, shift: 2, m: M.wood }); },
       ocean: function () { K.ceilingDetail('panel', W, L, H, { inset: 16, m: M.feature, downs: DOWN }); },
       blush: function () { K.ceilingDetail('frame', W, L, H, { rect: [12, 12, 126, 106], m: M.trim, at: [84, 70], r: 16 }); },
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
        extra: { trim: '#f0ede6', linen: '#f1ece2', ceramic: '#ebe5d9', pot: '#c98a55', drape: '#e8e0d0', sofa: '#d9cbb7', metal: [.34, .24, .11], art: ['#d6b48a', '#8d9a78', '#3a352e'], mix: [1.5, .4], night: { day: .03, lamps: 3.2, exposure: 1.18 }, exposure: 1.06 } },
      { id: 'ocean', name: 'Navy bunk', line: 'A navy wall, a bunk bed, white cupboards, stripes',
        set: { paint: 'white', feature: 'navy', wood: 'ash', joinery: 'white', bedding: 'sky', accent: 'mustard', floor: 'pale', rug: 'stripe', light: 'neutral' },
        extra: { trim: '#f0eee9', linen: '#f1eee8', ceramic: '#ebe7df', pot: '#3f7471', drape: '#dfe3e2', sofa: '#d9cbb7', metal: [.50, .50, .48], art: ['#c7d6dc', '#d0a347', '#2f3d58'], mix: [1.5, .4], night: { day: .03, lamps: 3.2, exposure: 1.18 }, dayExposure: 1.15, exposure: 1.06 } },
      { id: 'blush', name: 'Blush & cane', line: 'Blush panelling, an arched bed, cane doors, a woven dome',
        set: { paint: 'blush', feature: 'rose', wood: 'oak', joinery: 'white', bedding: 'rose', accent: 'blush', floor: 'marble', rug: 'border', light: 'warm' },
        extra: { trim: '#f3ede8', linen: '#f4eee8', ceramic: '#efe6de', pot: '#c99a85', drape: '#efe2dc', sofa: '#e0b8ad', cane: '#dcc196', metal: [.56, .40, .17], art: ['#e0b8ad', '#9fab92', '#4a3b35'], mix: [1.5, .4], night: { day: .03, lamps: 3.2, exposure: 1.18 }, exposure: 1.04 } },
      { id: 'sunny', name: 'Sunny play', line: 'Mustard below a rail, teal, a cane bed, terrazzo',
        set: { paint: 'white', feature: 'mustard', wood: 'teak', joinery: 'white', bedding: 'sun', accent: 'teal', floor: 'terrazzo', rug: 'abstract', light: 'warm' },
        extra: { trim: '#f0ede6', linen: '#f1ece2', ceramic: '#ebe5d9', pot: '#b9735a', drape: '#ede4cf', sofa: '#d9cbb7', cane: '#c9a874', metal: [.34, .24, .11], art: ['#e8c66d', '#3f7471', '#b9735a'], mix: [1.5, .4], night: { day: .03, lamps: 3.2, exposure: 1.18 }, exposure: 1.06 } }
    ]
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = spec;
  else (host.Rooms = host.Rooms || {}).kids = spec;
})(this);
