/* The master bathroom: an original design, 14 ft by 10 ft under a 9 ft ceiling, the way a master bath
   is laid out on a builder floor. A walk-in shower in the far corner behind a glass screen, a long
   floating vanity on the far wall under a mirror, a bath under the window, a wall-hung WC on a boxed-out
   ledge that hides the cistern, a linen tower in the corner. Four styles, one for each look; the shell,
   the door and the window stay. Built on js/kit.js, js/forms.js and js/fixtures.js. After any change
   here run: node tools/bake.js bathroom      World: x west to east 0..168, z from the vanity wall 0..120. */
(function (host) {
  'use strict';
  var PI = Math.PI;
  var W = 168, L = 120, H = 108;

  var WALLS = {
    A: { len: W, o: [0, 0, 0], U: [1, 0, 0], N: [0, 0, 1] },          // the vanity and the shower
    B: { len: L, o: [W, 0, 0], U: [0, 0, 1], N: [-1, 0, 0] },         // the window over the bath
    C: { len: W, o: [W, 0, L], U: [-1, 0, 0], N: [0, 0, -1] },        // the door
    D: { len: L, o: [0, 0, L], U: [0, 0, -1], N: [1, 0, 0] }          // the shower's side and the WC
  };
  var STYLES = ['statuario', 'graphite', 'sage', 'onyx'];
  var VX = 99;                                                         // the middle of the vanity
  var SHOWER = { x1: 54, z1: 48 };

  function make(K, style) {
    var M = K.M, box = K.box, rbox = K.rbox, lathe = K.lathe, tube = K.tube, plane = K.plane, surf = K.surf, range = K.range,
        lerp = K.lerp, within = K.within, piece = K.piece, group = K.group;
    var glows = [];
    var glow = function (x, y, z, r, k, tag) { glows.push([x, y, z, r, k, tag || null]); };
    var onWall = function (k, fn) { within(K.wallFrame(WALLS[k]), fn); };

    /* ---------------- shared parts ---------------- */
    /* the walk-in shower: a fixed screen along x = 54 and a short return, a rain head, the mixer and a
       hand shower on the back wall, a lit niche in the boxed-out side wall, a linear drain */
    function shower(o) {
      piece('shower');
      K.glassPanel(SHOWER.x1, 1, SHOWER.x1, SHOWER.z1, 0, 84, { frame: o.frame, channel: true, m: o.frameM, clamps: o.frame ? null : [[8, 40], [8, 72]] });
      piece('shower-return');
      K.glassPanel(SHOWER.x1 + .2, SHOWER.z1, 29, SHOWER.z1, 0, 84, { frame: o.frame, channel: true, m: o.frameM, clamps: o.frame ? null : [[2.5, 30], [2.5, 62]] });
      box(5.4, 0, 6, 8.6, .12, 42, M.metal, 6, 'y');                                  // a slotted linear drain along the niche wall
      box(5.8, .12, 6.4, 8.2, .15, 41.6, M.black, 6, 'y');
      [6.6, 7.4].forEach(function (x) { box(x - .13, .15, 6.6, x + .13, .2, 41.4, M.metal, 8, 'y'); });
    }
    function showerFittings(o) {                             // called inside wall A's group (wall axes = world here)
      K.wallMixer(30, 42, M.metal, { square: o.square });
      K.handShower(14, 30, 66, M.metal);
      K.wallSpout(30, 30, 4, M.metal, { square: o.square });
    }
    /* the side wall of the shower is boxed out 4 in, with a lit niche */
    function showerNiche(m, lining, set) {
      K.boxWall(L - SHOWER.z1, L, 0, H, 4, m, [{ u0: L - 42, u1: L - 22, y0: 52, y1: 68, led: true, m: lining === undefined ? m : lining }], { ends: 'left', top: false, step: 2 });
      K.reseed(29);
      if (set === 1) { K.bottle(L - 37.38, 2.2, 52.05, 7.5, 1.2, M.black, 0); K.bottle(L - 34.62, 2.2, 52.05, 7.5, 1.2, M.black, 0); K.folded(L - 29.69, .8, L - 24.31, 3.4, 52.05, 1, M.fabric); }
      else if (set === 2) { K.bottle(L - 38.15, 2.2, 52.05, 6, 1.4, M.pot, 1); K.bottle(L - 34.69, 2, 52.05, 7, 1.25, M.ceramic, 0); K.bush(L - 27.38, 2.2, 52.05, 1.5, 2.2, 5, 5, 3, M.ceramic); }
      else if (set === 3) { K.bottle(L - 37.38, 2.2, 52.05, 7, 1.25, M.metal, 0); K.bottle(L - 33.92, 2, 52.05, 4.6, 1.5, M.black, 1); K.candle(L - 27.38, 2.2, 52.05, 2.6, 1.4); }
      else { K.bottle(L - 38.15, 2.2, 52.05, 7, 1.25, M.sanitary, 0); K.bottle(L - 35.08, 2, 52.05, 5.5, 1.2, M.ceramic, 1); K.bottle(L - 28.15, 2.2, 52.05, 2.6, 1.6, M.ceramic, 2); }
    }
    /* the WC on a ledge that hides its cistern, along the west wall: wall D axes, u = 120 - z */
    function wcZone(o) {
      piece('ledge');
      within(K.wallFrame(WALLS.D), function () {
        K.boxWall(4, 64, 0, o.ledge || 42, 8, o.ledgeM, [], { topM: o.topM, step: 2 });
        rbox(3.6, (o.ledge || 42), -.2, 64.4, (o.ledge || 42) + 1.2, 8.6, .3, o.topM, 3);
        K.flushPlate(34, (o.ledge || 42) - 8, o.plateM);
      });
      piece('wc');
      within(K.facing([8, 0, L - 34], [1, 0, 0]), function () { K.wc({ m: M.sanitary }); });
      var y = (o.ledge || 42) + 1.2;
      piece('ledge-things', 'none');
      K.reseed(41);
      if (typeof o.dress === 'function') o.dress(y);
      else if (o.dress !== false) {
        K.bush(4.5, L - 12, y, 3.2, 5, 15, 11, 7, M.pot);
        K.candle(4.4, L - 54, y, 3.4, 1.5); K.candle(4.8, L - 49, y, 2.2, 1.3);
        K.bowl(4.6, L - 22, y, 3, 1.6, M.ceramic);
      }
    }
    /* a tall linen cupboard in the north-east corner, floating off the floor */
    function linen(o) {
      piece('linen');
      var x0 = 142, x1 = W - .4, z1 = 16, y0 = 7, y1 = 92;
      rbox(x0, y0, 0, x1, y1, z1, .5, o.m, 4);
      box(x0 + .6, 0, .6, x1 - 1, y0, z1 - 2, M.black, 8, 'y');
      box(x0 + 13, y0 + .5, z1 - .02, x0 + 13.3, y1 - .5, z1 + .05, M.black, 8, 'z');
      box(x0 + .5, 46, z1 - .02, x1 - .5, 46.3, z1 + .05, M.black, 8, 'z');
      if (o.slats) for (var i = 0; i < 9; i++) { var x = x0 + 1.4 + i * 2.75; rbox(x, y0 + 1, z1, x + 1.6, y1 - 1, z1 + 1, .25, o.m, 6); }
      [x0 + 11.6, x0 + 14.7].forEach(function (x) { tube(function (s) { return [x, lerp(52, 66, s), z1 + (o.slats ? 1.9 : .9)]; }, .32, 6, 8, M.metal); });
    }
    /* the window over the bath (wall B axes): reeded glass, a slim frame in the look's own metal or timber, a
       stone surround and sill. o: frame (material), fw its width, cols, transom (a height), dress: 'blind' a roman blind drawn part of the way down, 'shutter' cafe shutters over the lower half */
    function windowB(o) {
      var u0 = 52, u1 = 92, y0 = 56, y1 = 92, fm = o.frame === undefined ? M.metal : o.frame, fw = o.fw || 1, cols = o.cols || 2, stoneM = o.stone;
      plane([u0, y0, .1], [u1 - u0, 0, 0], [0, y1 - y0, 0], M.sheer, 3);          // the viewer draws it as reeded glass
      box(u0, y0, 0, u1, y0 + fw, 1.4, fm, 6, 'z'); box(u0, y1 - fw, 0, u1, y1, 1.4, fm, 6, 'z');
      box(u0, y0, 0, u0 + fw, y1, 1.4, fm, 6, 'z'); box(u1 - fw, y0, 0, u1, y1, 1.4, fm, 6, 'z');
      for (var i = 1; i < cols; i++) { var um = lerp(u0, u1, i / cols); box(um - fw * .45, y0, 0, um + fw * .45, y1, 1.25, fm, 6, 'z'); }
      if (o.transom) box(u0, o.transom - fw * .45, 0, u1, o.transom + fw * .45, 1.25, fm, 6, 'z');
      rbox(u0 - 2, y0 - 1.6, 0, u1 + 2, y0, 5.5, .3, stoneM, 3);           // the sill
      box(u0 - 2, y1, 0, u1 + 2, y1 + 1.4, 1.4, stoneM, 6, 'z');
      box(u0 - 2, y0, 0, u0 - .2, y1, 1.4, stoneM, 6, 'z'); box(u1 + .2, y0, 0, u1 + 2, y1, 1.4, stoneM, 6, 'z');
      if (o.dress === 'blind') {
        rbox(u0 - 1.2, y1 - 1.2, 1.4, u1 + 1.2, y1 + 1, 3.2, .3, M.linen, 3);
        rbox(u0 - .8, y1 - 9, 1.5, u1 + .8, y1 - 1, 2.1, .25, M.linen, 3);
        for (var k = 0; k < 3; k++) rbox(u0 - .8, y1 - 15 + k * 2.6, 1.5, u1 + .8, y1 - 11.6 + k * 2.6, 3.5 - k * .35, 1.2, M.linen, 3);
        tube(function (s) { return [u1 - 3, lerp(y1 - 15, y1 - 27, s), 2.4]; }, .08, 2, 5, fm);
        K.ball(u1 - 3, y1 - 27.6, 2.4, .55, fm, 10);
      }
      if (o.dress === 'shutter') {
        var ys = y0 + fw, ye = y0 + 19.5, mid = (u0 + u1) / 2;
        [[u0 + fw, mid - .15], [mid + .15, u1 - fw]].forEach(function (q, side) {
          box(q[0], ys, 1.4, q[0] + 1.7, ye, 2.6, M.wood, 6); box(q[1] - 1.7, ys, 1.4, q[1], ye, 2.6, M.wood, 6);
          box(q[0] + 1.7, ys, 1.4, q[1] - 1.7, ys + 1.9, 2.6, M.wood, 6); box(q[0] + 1.7, ye - 1.9, 1.4, q[1] - 1.7, ye, 2.6, M.wood, 6);
          for (var y = ys + 2.3; y < ye - 2.8; y += 1.45) {
            surf([0, 1], [0, 1], (function (yy) { return function (s, t) { return [lerp(q[0] + 1.7, q[1] - 1.7, s), yy + t * 1.15, 2.5 - t * .85]; }; })(y), M.wood, { out: function () { return [0, .6, 1]; } });
          }
          tube(function (s) { return [(q[0] + q[1]) / 2, lerp(ys + 2.6, ye - 2.6, s), 2.75]; }, .16, 2, 6, M.wood);
          K.ball(side ? q[0] + .85 : q[1] - .85, (ys + ye) / 2, 2.9, .5, M.metal, 10);
        });
      }
    }
    /* a wall light with an opal globe on a short metal arm (wall axes) */
    function globeLight(u, y, r) {
      var yp = y - r - 3.2;
      within(K.frameOf([u, yp, 0], [1, 0, 0], [0, 0, 1], [0, -1, 0]), function () { lathe(0, 0, [[0, .7], [1.8, .6], [1.95, 0]], 28, M.metal, { step: 99 }); });
      tube(function (s) { var a = s * PI / 2; return [u, yp + 2.2 * (1 - Math.cos(a)), .5 + 3.9 * Math.sin(a)]; }, .32, 10, 8, M.metal);
      lathe(u, 4.4, [[0, y - r - 1], [.9, y - r - 1], [1.5, y - r + .3], [1.3, y - r + .7]], 20, M.metal, { step: 99 });
      K.ball(u, y, 4.4, r, M.shade, 22);
    }
    /* back light for a mirror hung off the wall: hidden strips facing out, all round the rectangle (wall axes) */
    function backLight(x0, y0, x1, y1, z0, z1) {
      plane([x0, y0, z0], [x1 - x0, 0, 0], [0, 0, z1 - z0], M.led, 4);                 // down
      plane([x0, y1, z0], [0, 0, z1 - z0], [x1 - x0, 0, 0], M.led, 4);                 // up
      plane([x0, y0, z0], [0, 0, z1 - z0], [0, y1 - y0, 0], M.led, 4);                 // to the left
      plane([x1, y0, z0], [0, y1 - y0, 0], [0, 0, z1 - z0], M.led, 4);                 // to the right
    }
    /* things on a counter whose top is at y: a tray with two bottles, a small vase, a folded hand towel */
    function counterThings(x, z, y, side, vaseM) {
      K.reseed(53 + side);
      K.tray(x - 6, z - 3.5, x + 6, z + 3.5, y, M.wood);
      K.bottle(x - 2.8, z, y + .35, 6.5, 1.3, M.ceramic, 0); K.bottle(x + 1.2, z + .4, y + .35, 4.8, 1.2, M.black, 1); K.bottle(x + 4, z - .8, y + .35, 2.4, 1.4, M.ceramic, 2);
      K.vase(x + side * 13, z + 1, y, 7, 2, vaseM === undefined ? M.ceramic : vaseM, 1); K.stems(x + side * 13, z + 1, y + 7, 9, 3);
    }
    /* towels on the ladder or bar by the bath, wall C axes (u = 168 - x) */
    function towelsC(kind) {
      if (kind === 'ladder') { K.ladder(42, 20, 8, 66, 3, M.metal, 7); K.towel(43, 60, 54, 3, 22, M.fabric, 2); K.towel(44, 59, 37, 3, 13, M.linen, 5); }
      else { K.towelBar(36, 66, 50, 3.2, M.metal); K.towel(39, 62, 50, 3.2, 24, M.fabric, 3); K.towelBar(38, 64, 30, 3.2, M.metal); K.towel(41, 61, 30, 3.2, 12, M.linen, 7); }
      K.towelBar(102, 109, 64, 2.8, M.metal);                // a bath sheet on a short rail by the door
      K.towel(102.6, 108.4, 64, 2.8, 34, M.linen, 11);
    }
    /* a ribbed bath mat in the towels' cloth */
    function mat(x0, z0, x1, z1) {
      rbox(x0, 0, z0, x1, .3, z1, .12, M.fabric, 4);
      for (var z = z0 + .9; z + 1.1 < z1; z += 1.7) rbox(x0 + .8, .22, z, x1 - .8, .7, z + 1.1, .3, M.fabric, 6);
    }
    function printC(idx, frameM) { K.picture(121, 46, 147, 82, idx, frameM, 2.4); }
    function mirrorView(pts, c) { return { p: c, n: [0, 0, 1], gap: 6, wall: 'A', pts: pts }; }
    /* a round mirror (in the 'mirror' group) at z, centre (cx, cy), radius r */
    function roundMirror(cx, cy, r, z) {
      surf(range(56), range(5), function (s, t) { var th = s * 2 * PI; return [cx + r * t * Math.cos(th), cy + r * t * Math.sin(th), z]; }, M.mirror, { n: function () { return [0, 0, 1]; } });
    }
    function rectMirror(x0, y0, x1, y1, z) { plane([x0, y0, z], [x1 - x0, 0, 0], [0, y1 - y0, 0], M.mirror, 4); }
    function archMirror(x0, y0, x1, spring, z) {
      var r = (x1 - x0) / 2, cx = (x0 + x1) / 2;
      surf(range(40), range(8), function (s, t) {
        var a = PI * (1 - s), xa = cx + r * Math.cos(a), ya = spring + r * Math.sin(a);
        return [xa, lerp(y0, ya, t), z];
      }, M.mirror, { n: function () { return [0, 0, 1]; } });
    }

    /* ================= the four styles ================= */
    var ST = {};

    /* ---- statuario and brass: white marble slabs floor to ceiling, a fluted walnut vanity with two
            vessel basins, round mirrors with a halo of light, a freestanding oval bath ---- */
    ST.statuario = {
      bands: function () { return [[0, H, M.tile]]; },
      downs: [[80, 10], [118, 10], [27, 34], [150, 70], [22, 86], [96, 64], [96, 104]],
      slots: [],
      A: function () {
        showerFittings({});
      },
      D: function () { showerNiche(M.tile); },
      B: function () { windowB({ stone: M.stone, frame: M.metal, cols: 2, dress: 'blind' }); },
      C: function () { K.door(66, 98, 84); towelsC('ladder'); printC(0, M.metal); },
      furnish: function () {
        piece('vanity');
        var x0 = 62, x1 = 136, y0 = 16, y1 = 33.6, d = 21;
        rbox(x0, y0, 0, x1, y1, d, .5, M.wood, 4);
        K.flutes(x0 + .4, x1 - .4, y0 + .6, y1 - .6, d, { pitch: 1.6, depth: .55, gap: .12, m: M.wood });
        box(x0 + 1, y0 - .4, 2, x1 - 1, y0, d - 2, M.black, 8, 'Y');
        plane([x0 + 3, y0 - .45, d - 4], [x1 - x0 - 6, 0, 0], [0, 0, 1], M.led, 6);          // a strip under it lights the floor
        rbox(x0 - .6, y1, -.2, x1 + .6, y1 + 1.6, d + .8, .35, M.stone, 1.6);
        rbox(x0 - .6, y1 + 1.6, -.2, x1 + .6, y1 + 5, .9, .2, M.stone, 2);                // the upstand
        var top = y1 + 1.6;
        [82, 116].forEach(function (x) {
          K.vessel(x, 11, top, 8.6, 6.4, 5.4, { n: 2.2, foot: .7, wall: .55, depth: 4.6 });
          K.deckMixer(x, 3.6, top, 9.5, 5.2, M.metal);
        });
        counterThings(99, 9, top, 1);
        K.reseed(7); K.dish(70, 12, top, 2.4, M.stone); K.bowl(130, 12, top, 2.6, 1.4, M.metal);
        piece('bath');
        K.seSlab(147, 72, 12.9, 26.6, 2.3, 0, 2.4, .25, M.metal, 72);                     // the bath stands on a brass plinth
        K.vessel(147, 72, 2.4, 15.5, 32, 20.6, { n: 2.3, foot: .82, wall: 1.2, depth: 17, belly: .05, seg: 80 });
        piece('filler', 'round'); K.floorFiller(147, 35.5, 36, [0, 1], M.metal);
        piece('stool', 'round'); K.drum(126, 104, 6.5, 17, M.wood, { groove: 1 }); K.folded(121, 100.5, 131, 107.5, 17, 2, M.fabric);
        shower({ frame: 0, frameM: M.metal });
        wcZone({ ledgeM: M.tile, topM: M.stone, plateM: M.metal });
        linen({ m: M.wood });
        piece('mat'); mat(84, 26, 114, 44);
        piece('light', 'none');
      },
      mirror: function () {
        [82, 116].forEach(function (x) {
          roundMirror(x, 60, 13.5, 3);
        });
      },
      mirrorDress: function () {
        [82, 116].forEach(function (x) {
          /* the brass rim laps over the mirror's edge. A true ring: K.tube turns its section where the path runs upright, which notched it */
          surf(range(96), range(12), function (s, t) { var th = s * 2 * PI, ph = t * 2 * PI, R = 13.8 + .6 * Math.cos(ph); return [x + R * Math.cos(th), 60 + R * Math.sin(th), 3.05 + .6 * Math.sin(ph)]; }, M.metal,
            { n: function (s, t) { var th = s * 2 * PI, ph = t * 2 * PI; return [Math.cos(ph) * Math.cos(th), Math.cos(ph) * Math.sin(th), Math.sin(ph)]; } });
          /* the mirror stands 3 in off the wall on a dark drum; a hidden strip round the drum throws a halo on the marble */
          surf(range(56), [0, 1], function (s, t) { var th = s * 2 * PI; return [x + 12.4 * Math.cos(th), 60 + 12.4 * Math.sin(th), lerp(0, 2.95, t)]; }, M.black, { n: function (s) { return [Math.cos(s * 2 * PI), Math.sin(s * 2 * PI), 0]; } });
          surf(range(56), [0, 1], function (s, t) { var th = s * 2 * PI; return [x + 12.7 * Math.cos(th), 60 + 12.7 * Math.sin(th), lerp(1.5, 2.8, t)]; }, M.led, { n: function (s) { return [Math.cos(s * 2 * PI), Math.sin(s * 2 * PI), 0]; } });
        });
      },
      mirrorAt: mirrorView([[68, 46, 3], [130, 46, 3], [68, 74, 3], [130, 74, 3], [99, 60, 3]], [99, 60, 3]),
      rug: [80, 26, 118, 44]
    };

    /* ---- graphite spa: charcoal stone on the vanity and shower walls, warm grey on the others, an oak
            vanity under one long mirror lit by a slot in the ceiling, a bath built into a stone deck ---- */
    ST.graphite = {
      bands: function (k) { return k === 'A' || k === 'D' ? [[0, H, M.tile]] : [[0, H, M.tile2]]; },
      downs: [[27, 34], [150, 58], [150, 92], [22, 86], [96, 64], [96, 104]],
      slots: [[60, 3, 138, 7, 3.5]],
      A: function () {
        showerFittings({ square: true });
        K.wallSpout(99, 44, 6.4, M.metal, { square: true, r: .5 });
        K.wallMixer(108, 44, M.metal, { square: true });
      },
      D: function () { showerNiche(M.tile, undefined, 1); },
      B: function () { windowB({ stone: M.stone, frame: M.metal, fw: .8, cols: 4, transom: 80 }); },
      C: function () { K.door(66, 98, 84); towelsC('bar'); printC(1, M.metal); },
      furnish: function () {
        piece('vanity');
        var x0 = 64, x1 = 134, y0 = 14, y1 = 30, d = 20;
        rbox(x0, y0, 0, x1, y1, d, .4, M.wood, 4);
        box(x0 + .3, (y0 + y1) / 2 - .12, d - .02, x1 - .3, (y0 + y1) / 2 + .12, d + .04, M.black, 8, 'z');
        box(VX - .12, y0 + .3, d - .02, VX + .12, y1 - .3, d + .04, M.black, 8, 'z');
        [[x0 + 2, x1 - 2]].forEach(function () { });
        [y0 + 6.8, y1 - 1.6].forEach(function (y) { box(x0 + 1, y - .9, d, x1 - 1, y - .7, d + .7, M.black, 8, 'z'); });
        plane([x0 + 3, y0 - .45, d - 4], [x1 - x0 - 6, 0, 0], [0, 0, 1], M.led, 6);
        rbox(x0 - .4, y1, -.2, x1 + .4, y1 + 2.4, d + .6, .3, M.stone, 1.6);
        var top = y1 + 2.4;
        K.vessel(VX, 11.75, top, 11, 6.75, 4.6, { n: 7, foot: .97, wall: .75, depth: 3.7, belly: 0, seg: 72 });   // a square-cornered basin, white inside
        counterThings(74, 10, top, -1, M.black);
        K.reseed(9); K.dish(124, 12, top, 2.6, M.stone); K.bottle(128, 10, top, 6.5, 1.3, M.black, 0);
        piece('bath');
        var bx0 = 128, bz0 = 38, bz1 = 108, bh = 21, dk = bh + 2.2, tcx = 148.5, tcz = 73, trx = 14, trz = 30, tn = 4.5;
        plane([bx0, 0, bz0], [0, 0, bz1 - bz0], [0, bh, 0], M.tile2, 2);               // the tiled front of the bath
        plane([bx0, 0, bz1], [W - bx0, 0, 0], [0, bh, 0], M.tile2, 2);
        plane([bx0, 0, bz0], [0, bh, 0], [W - bx0, 0, 0], M.tile2, 2);
        plane([bx0 - .8, bh, bz0 - .8], [0, 0, bz1 - bz0 + 1.6], [0, dk - bh, 0], M.stone, 2);    // the deck's edge, a little proud
        plane([bx0 - .8, bh, bz1 + .8], [W - bx0 + .8, 0, 0], [0, dk - bh, 0], M.stone, 2);
        plane([bx0 - .8, bh, bz0 - .8], [0, dk - bh, 0], [W - bx0 + .8, 0, 0], M.stone, 2);
        surf(range(96), range(3), function (s, t) {                // the deck: from the bath's rim out to the edge
          var q = K.se(s * 2 * PI, tn), dx = q[0] * trx, dz = q[1] * trz;
          var k = Math.min(Math.abs(dx) > 1e-4 ? (dx > 0 ? W - tcx : tcx - bx0 + .8) / Math.abs(dx) : 1e4, Math.abs(dz) > 1e-4 ? (dz > 0 ? bz1 + .8 - tcz : tcz - bz0 + .8) / Math.abs(dz) : 1e4);
          return [tcx + dx * lerp(1, k, t), dk, tcz + dz * lerp(1, k, t)];
        }, M.stone, { n: function () { return [0, 1, 0]; } });
        K.vessel(tcx, tcz, dk - 16.6, trx, trz, 16.6, { n: tn, foot: .9, wall: 1, depth: 15.2, belly: 0, seg: 96 });
        within(K.wallFrame(WALLS.B), function () { K.wallSpout(73, bh + 9, 5.5, M.metal, { square: true }); });
        piece('stool', 'round'); K.blockTable(114, 99, 124, 109, 16, M.wood, {});
        shower({ frame: .9, frameM: M.black });
        wcZone({ ledgeM: M.tile, topM: M.wood, plateM: M.black, dress: function (y) {
          K.vase(4.4, L - 12, y, 9, 2.2, M.black, 1); K.stems(4.4, L - 12, y + 9, 11, 4);
          K.folded(1.4, L - 35, 7, L - 25, y, 2, M.fabric); K.candle(4.4, L - 53, y, 3, 1.5);
        } });
        linen({ m: M.wood, slats: true });
        piece('mat'); mat(84, 24, 114, 42);
      },
      mirror: function () { rectMirror(64, 46, 134, 78, 2.8); },
      mirrorDress: function () {
        /* the mirror floats 2.8 in off the stone on a dark panel; strips behind all four edges light the wall round it, and the face */
        rbox(65.8, 47.8, 0, 132.2, 76.2, 2.75, .3, M.black, 4);
        box(63.6, 45.6, 2.3, 134.4, 46, 2.9, M.black, 8); box(63.6, 78, 2.3, 134.4, 78.4, 2.9, M.black, 8);
        box(63.6, 46, 2.3, 64, 78, 2.9, M.black, 8); box(134, 46, 2.3, 134.4, 78, 2.9, M.black, 8);
        backLight(65.4, 47.4, 132.6, 76.6, 1.1, 2.2);
        glow(99, 45, 3, 22, .05, 'A');
      },
      mirrorAt: mirrorView([[64, 46, 2.8], [134, 46, 2.8], [64, 78, 2.8], [134, 78, 2.8], [99, 62, 2.8]], [99, 62, 2.8]),
      rug: [80, 24, 118, 42]
    };

    /* ---- sage zellige and terrazzo: glazed sage tiles on the wet walls, lime-white above, an oak vanity
            on legs with cane doors, an arched mirror between two globe lights, a pill-shaped bath ---- */
    var TL = 54.4;
    ST.sage = {
      bands: function (k) {
        /* one tile line round the room, at the window sill: full height only inside the shower */
        if (k === 'A') return [[0, TL, M.tile], [TL, H, M.paint, SHOWER.x1, W], [TL, H, M.tile, 0, SHOWER.x1]];
        if (k === 'D') return [[0, TL, M.tile], [TL, H, M.paint, 0, L - SHOWER.z1], [TL, H, M.tile, L - SHOWER.z1, L]];
        return [[0, TL, M.tile], [TL, H, M.paint]];
      },
      downs: [[27, 34], [150, 70], [22, 86], [99, 30], [96, 80]],
      slots: [],
      A: function () {
        showerFittings({});
        rbox(SHOWER.x1, TL - .5, 0, W - 26, TL + .5, 1, .3, M.tile2, 3);        // a pencil edge where the tiles stop
        [69, 129].forEach(function (x) { globeLight(x, 68, 3.3); glow(x, 68, 5, 11, .14); });   // opal globes, wholly on the plaster
      },
      D: function () { showerNiche(M.tile, undefined, 2); rbox(0, TL - .5, 0, L - SHOWER.z1 - 4, TL + .5, 1, .3, M.tile2, 3); },
      B: function () {
        windowB({ stone: M.tile2, frame: M.wood, fw: 1.3, cols: 2, dress: 'shutter' });
        rbox(16, TL - .5, 0, 50, TL + .5, 1, .3, M.tile2, 3); rbox(94, TL - .5, 0, L, TL + .5, 1, .3, M.tile2, 3);
      },
      C: function () { K.door(66, 98, 84); towelsC('ladder'); printC(2, M.wood); rbox(0, TL - .5, 0, 62, TL + .5, 1, .3, M.tile2, 3); rbox(102, TL - .5, 0, W, TL + .5, 1, .3, M.tile2, 3); },
      furnish: function () {
        piece('vanity');
        var x0 = 72, x1 = 126, y0 = 7, y1 = 32, d = 20;
        rbox(x0, y0, .5, x1, y1, d, 1.2, M.wood, 4);
        var n = 3, w = (x1 - x0) / n;
        for (var i = 0; i < n; i++) {
          var a = x0 + i * w + 1.4, b = x0 + (i + 1) * w - 1.4;
          rbox(a, y0 + 1.6, d - .2, b, y1 - 1.6, d + .5, .3, M.wood, 4);
          plane([a + 1.6, y0 + 3.2, d + .52], [b - a - 3.2, 0, 0], [0, y1 - y0 - 6.4, 0], M.cane, 2);
          K.ball((a + b) / 2, y1 - 4.4, d + 1.1, .6, M.metal, 10);
        }
        K.legs([[x0 + 2, 2.5], [x1 - 2, 2.5], [x0 + 2, d - 2], [x1 - 2, d - 2]], y0, 'peg', M.wood, 1.1);
        rbox(x0 - 1.4, y1, -.2, x1 + 1.4, y1 + 1.8, d + 1.4, .5, M.tile2, 1.6);
        var top = y1 + 1.8;
        K.vessel(VX, 11, top, 10.5, 7.2, 5, { n: 3.2, foot: .75, wall: .5, depth: 4.2 });
        K.wallSpout(VX, top + 9.4, 7.6, M.metal, {});            // on the tiles, clear below the mirror
        K.wallMixer(VX + 8, top + 9.4, M.metal, {});
        K.reseed(11); K.bottle(x0 + 5, 9, top, 6.5, 1.3, M.ceramic, 0); K.vase(x1 - 6, 10, top, 7, 2.2, M.pot, 0); K.stems(x1 - 6, 10, top + 7, 10, 4);
        piece('bath');
        K.vessel(147, 72, 0, 15, 31.5, 22, { n: 2.6, foot: .9, wall: 1.3, depth: 17.5, belly: .02, seg: 80 });
        within(K.wallFrame(WALLS.B), function () { K.wallSpout(72, 30, 6, M.metal, {}); });
        piece('caddy', 'none');                                  // an oak board across the bath
        rbox(131.2, 22.5, 59.5, 162.8, 23.5, 67.5, .3, M.wood, 3);
        K.reseed(21); K.candle(139, 63.5, 23.5, 2.8, 1.4); K.bottle(149, 63, 23.5, 4.2, 1.1, M.pot, 1); K.dish(156, 63.6, 23.5, 2.1, M.tile2);
        piece('stool', 'round'); K.drum(126, 104, 6.5, 17, M.cane, { groove: 1 });
        shower({ frame: 0, frameM: M.metal });
        wcZone({ ledgeM: M.tile, topM: M.wood, plateM: M.metal, dress: function (y) {
          K.bush(4.5, L - 12, y, 3.2, 5, 15, 11, 7, M.pot);
          lathe(4.3, L - 51, [[0, y], [2.8, y], [3.4, y + 4.8], [3.1, y + 5], [2.6, y + .6], [0, y + .6]], 28, M.cane, { step: 2 });
          K.ball(3.6, y + 4.2, L - 51.6, 1.5, M.fabric, 10); K.ball(5.2, y + 4.4, L - 50.4, 1.5, M.linen, 10);
          K.candle(4.6, L - 26, y, 2.4, 1.4);
        } });
        linen({ m: M.wood });
        piece('mat'); mat(84, 24, 114, 46);
        piece('plant', 'round'); K.tree(158, 112, 6, 12, 48, 5);
      },
      mirror: function () { archMirror(80, 49, 118, 76, 1.6); },
      mirrorDress: function () {
        var r = 20.6, cx = VX, sp = 76;
        tube(function (s) {
          var L1 = 27, L2 = PI * r, L3 = 27, all = L1 + L2 + L3 + 2 * r, at = s * all;
          if (at < L1) return [cx - r, 49 + at, 1.2];
          if (at < L1 + L2) { var a = PI - (at - L1) / r; return [cx + r * Math.cos(a), sp + r * Math.sin(a), 1.2]; }
          if (at < L1 + L2 + L3) return [cx + r, sp - (at - L1 - L2), 1.2];
          return [cx + r - (at - L1 - L2 - L3), 49 - .6, 1.2];
        }, .9, 160, 8, M.wood);
      },
      mirrorAt: mirrorView([[80, 49, 1.6], [118, 49, 1.6], [80, 90, 1.6], [118, 90, 1.6], [99, 66, 1.6]], [99, 66, 1.6]),
      rug: [80, 24, 118, 46]
    };

    /* ---- onyx and bronze: travertine all round, a back-lit onyx panel behind the vanity, a smoked
            walnut vanity with a long stone trough, a bronze-framed mirror on the glow, pendants ---- */
    ST.onyx = {
      bands: function () { return [[0, H, M.tile]]; },
      downs: [[27, 34], [150, 70], [22, 86], [96, 70], [96, 104]],
      slots: [],
      A: function () {
        showerFittings({ square: true });
        box(64, 0, 0, 134, H, 1.2, M.onyx, 2, 'zy');
        [64, 134].forEach(function (u) { box(u - .35, 0, 0, u + .35, H, 1.8, M.metal, 8, 'zy'); });
      },
      D: function () { showerNiche(M.tile, M.onyx, 3); },
      B: function () { windowB({ stone: M.stone, frame: M.metal, fw: 1.2, cols: 3 }); },
      C: function () { K.door(66, 98, 84); towelsC('bar'); printC(3, M.metal); },
      furnish: function () {
        piece('vanity');
        var x0 = 66, x1 = 132, y0 = 15, y1 = 30, d = 21;
        rbox(x0, y0, 1.2, x1, y1, d, .5, M.wood, 4);
        [x0 + 22, x0 + 44].forEach(function (x) { box(x - .12, y0 + .4, d - .02, x + .12, y1 - .4, d + .04, M.black, 8, 'z'); });
        [x0 + 11, x0 + 33, x0 + 55].forEach(function (x) { rbox(x - 4, y1 - 3.4, d, x + 4, y1 - 2.6, d + .9, .3, M.metal, 3); });
        plane([x0 + 3, y0 - .45, d - 4], [x1 - x0 - 6, 0, 0], [0, 0, 1], M.led, 6);
        rbox(x0 - .6, y1, .9, x1 + .6, y1 + 1.8, d + .6, .3, M.stone, 1.6);
        var top = y1 + 1.8;
        K.vessel(VX, 12, top, 21, 7, 4.6, { n: 7, foot: .96, wall: .9, depth: 3.6, m: M.stone, seg: 72 });
        /* spouts and their mixers on the slab, well clear of the mirror's frame */
        [[88, -7], [110, 7]].forEach(function (q) { K.wallSpout(q[0], top + 8.6, 7.4, M.metal, { square: true }); K.wallMixer(q[0] + q[1], top + 8.6, M.metal, { square: true }); });
        K.reseed(17); K.bottle(x0 + 4, 10, top, 6.5, 1.3, M.metal, 0); K.bottle(x1 - 5, 10, top, 4.5, 1.6, M.black, 2);
        piece('bath');
        K.vessel(147, 72, 0, 15.5, 31.5, 22, { n: 5, foot: .92, wall: 1.9, depth: 17, belly: 0, seg: 80, m: M.stone });   // a tub cut from the same stone as the counter
        piece('filler', 'round'); K.floorFiller(147, 36, 36, [0, 1], M.metal);
        piece('stool', 'round'); K.drum(126, 104, 6.5, 17, M.stone, { groove: 1 });
        shower({ frame: .7, frameM: M.metal });
        wcZone({ ledgeM: M.tile, topM: M.stone, plateM: M.metal, dress: function (y) {
          K.bowl(4.6, L - 13, y, 3.6, 1.9, M.metal);
          K.candle(4.4, L - 55, y, 4, 1.6); K.candle(5, L - 50.5, y, 2.8, 1.4); K.candle(3.8, L - 46.5, y, 1.8, 1.25);
          K.bottle(4.4, L - 24, y, 6, 1.3, M.black, 0);
        } });
        linen({ m: M.wood });
        piece('mat'); mat(84, 26, 114, 44);
        piece('light', 'none');
        [60, 138].forEach(function (x) { K.lantern(x, 64, 6, 4.2, { hang: H, squash: 1.25, m: M.metal }); glow(x, 64, 6, 12, .16); });
      },
      mirror: function () { rectMirror(80, 47, 118, 88, 2.6); },
      mirrorDress: function () {
        rbox(78.8, 45.8, 1.2, 119.2, 89.2, 2.5, .3, M.metal, 4);
      },
      mirrorAt: mirrorView([[80, 47, 2.6], [118, 47, 2.6], [80, 88, 2.6], [118, 88, 2.6], [99, 67, 2.6]], [99, 67, 2.6]),
      rug: [80, 26, 118, 44]
    };

    var S = ST[style] || ST[STYLES[0]];

    /* ---------------- walls ---------------- */
    K.walls(spec, function (k) {
      piece('wall', 'none');
      if (S[k]) S[k]();
      if (k === 'A' && S.mirrorDress) S.mirrorDress();
    }, { skirt: { A: [], B: [], C: [], D: [] }, cornice: false, bands: S.bands, step: 2 });
    K.floor(W, L, 2);

    /* ---------------- furniture ---------------- */
    group('furn');
    S.furnish();

    /* ---------------- the mirror (its own group: the viewer reflects the room in it) ---------------- */
    group('mirror');
    S.mirror();

    /* ---------------- ceiling ---------------- */
    K.flatCeiling(W, L, H, S.downs, S.slots, { gap: 1 });
    /* each look's own ceiling: a moulded frame over the marble, timber slats over the spa,
       oak beams over the zellige, a dark wood panel over the onyx (each cut round the lights and the rain head) */
    var cutC = S.downs.concat([[27, 24, 7]]);
    ({ statuario: function () { K.ceilingDetail('frame', W, L, H, { inset: 15, m: M.trim }); },
       graphite: function () { K.ceilingDetail('slats', W, L, H, { area: [4, 10, W - 4, L - 4], w: 2.4, gap: 1.6, m: M.wood, downs: cutC }); },
       sage: function () { K.ceilingDetail('beams', W, L, H, { n: 3, along: 'z', w: 4.5, d: 5, m: M.wood }); },
       onyx: function () { K.ceilingDetail('panel', W, L, H, { inset: 12, m: M.wood, frameM: M.metal, downs: cutC }); } }[style] || function () {})();
    piece('light', 'none');
    K.rainHead(27, 24, H, 10, 5.5, M.metal, style === 'graphite' || style === 'onyx');
    S.downs.forEach(function (p) { glows.push([p[0], H - .5, p[1], 4.5, .3, 'ceil']); });
    return { rug: S.rug, glows: glows, mirror: S.mirrorAt };
  }

  var spec = {
    id: 'bathroom', name: 'Bathroom', WALLS: WALLS, size: [W, L], H: H, Hc: H, make: make, styles: STYLES,
    openings: [{ wall: 'B', u: [52, 92], kind: 'window' }, { wall: 'C', u: [66, 98], kind: 'door' }],
    skirt: { A: [], B: [], C: [], D: [] }, trimEnds: false, edgeMat: 'trim',
    emit: { downlight: [90, 70, 43], onyx: [.31, .23, .13] }, beam: { downlight: 7 },
    softboxes: [
      [[.30, .31, .33], [30, H - 2, 26], [108, 0, 0], [0, 0, 70], [0, -1, 0]],
      [[.14, .145, .15], [W - 2, 20, 10], [0, 0, 100], [0, 64, 0], [-1, 0, 0]],
      [[.10, .10, .105], [2, 20, 110], [0, 0, -100], [0, 64, 0], [1, 0, 0]]
    ],
    view: {
      exposure: 1.5, balance: [1.0, .985, .965],
      hdr: true, hdrExposure: 1.15,          // the shared finishing pipeline (js/upgrade.js): averaged frames, bloom, a true mirror
      start: { yaw: -34, pitch: 40 }, centre: [84, 26, 60],
      entry: [94, 112], look: [99, 38, 0], frame: 1.3,
      env: [90, 54, 66], rug: [80, 26, 118, 44],
      mirror: { p: [99, 60, 1.4], n: [0, 0, 1], gap: 6, wall: 'A', pts: [[68, 46, 1.4], [130, 46, 1.4], [68, 74, 1.4], [130, 74, 1.4], [99, 60, 1.4]] },
      glows: []
    }
  };

  /* the controls for this room (js/configurator.js): parts with their options, and the four looks */
  var GOLD = { metal: [.56, .40, .17], rough: 1.5 };
  spec.ui = {
    tab: 'Bathroom', title: 'Master bathroom',
    blurb: 'A 14 by 10 ft master bath: a walk-in shower behind glass, a floating vanity, a bath under the window and a wall-hung WC on a boxed ledge.',
    strip: [['walls', 1.5], ['floor', 1], ['wood', 1], ['fittings', .6], ['towels', .7]],
    parts: [
      { id: 'walls', name: 'Wall cladding', note: 'The tiles or slabs on the walls', opts: [
        ['statuario', 'Statuario slabs', ['#efeeea', '#8f8c86'], { tile: '#efeeea', tileA: [0, [24, 48, .08, 0], '#8f8c86'] }],
        ['calacatta', 'Calacatta gold', ['#efe9df', '#b39a72'], { tile: '#efe9df', tileA: [0, [24, 48, .08, 0], '#a88d63'] }],
        ['travertine', 'Travertine', ['#ddd2bf', '#bba98c'], { tile: '#ddd2bf', tileA: [1, [48, 24, .07, 0], '#bba98c'] }],
        ['graphite', 'Graphite stone', ['#6c6964', '#807d77'], { tile: '#6c6964', tileA: [1, [48, 24, .08, 0], '#807d77'] }],
        ['sage', 'Sage zellige', ['#8ea38a', '#b0c0a8'], { tile: '#8ea38a', tileA: [2, [4, 4, .2, 0], '#b0c0a8'] }],
        ['ivory', 'Ivory brick tiles', ['#ebe5d7', '#f6f1e6'], { tile: '#ebe5d7', tileA: [2, [6, 3, .16, .5], '#f6f1e6'] }],
        ['clay', 'Clay zellige', ['#b46a4c', '#c98463'], { tile: '#b46a4c', tileA: [2, [4, 4, .2, 0], '#c98463'] }]
      ] },
      { id: 'floor', name: 'Floor', note: 'Marble, large tiles or terrazzo', opts: [
        ['statuario', 'White marble', ['#e6e4df', '#97938c'], { floor: '#e6e4df', floorB: '#97938c', floorKind: 0 }],
        ['botticino', 'Beige marble', ['#dccbb0', '#a8916f'], { floor: '#dccbb0', floorB: '#a8916f', floorKind: 0 }],
        ['travertine', 'Travertine tiles', ['#d3c2a3', '#b09a76'], { floor: '#d3c2a3', floorB: '#b09a76', floorKind: 3 }],
        ['charcoal', 'Charcoal tiles', ['#66635f', '#7a7772'], { floor: '#66635f', floorB: '#7a7772', floorKind: 3 }],
        ['terrazzo', 'Terrazzo', ['#e2dcd1', '#7f8a73'], { floor: '#e2dcd1', floorB: '#7f8a73', floorKind: 4 }],
        ['nero', 'Black marble', ['#2b2a29', '#b6b2aa'], { floor: '#2b2a29', floorB: '#b6b2aa', floorKind: 0 }]
      ] },
      { id: 'wood', name: 'Vanity and cupboard', note: 'The vanity, the linen cupboard and the door', opts: [
        ['walnut', 'Walnut', '#6b4a33', { wood: '#6b4a33', woodGrain: 1 }],
        ['oak', 'Oak', '#b48d5f', { wood: '#b48d5f', woodGrain: 1 }],
        ['teak', 'Teak', '#86643f', { wood: '#86643f', woodGrain: 1 }],
        ['smoked', 'Smoked oak', '#4a3a2c', { wood: '#4a3a2c', woodGrain: .9 }],
        ['white', 'White lacquer', '#e7e2d7', { wood: '#e7e2d7', woodGrain: 0 }],
        ['ebony', 'Ebony', '#2a2421', { wood: '#2a2421', woodGrain: .5 }]
      ] },
      { id: 'stone', name: 'Counter', note: 'The vanity top, the ledge, sills and the bath deck', opts: [
        ['statuario', 'White marble', ['#e9e7e2', '#8e8b86'], { stone: '#e9e7e2', vein: '#8e8b86' }],
        ['travertine', 'Travertine', ['#d6c4a4', '#a88c63'], { stone: '#d6c4a4', vein: '#a88c63' }],
        ['grey', 'Grey stone', ['#a19d96', '#6e6a64'], { stone: '#a19d96', vein: '#6e6a64' }],
        ['nero', 'Black marble', ['#232221', '#d6d2ca'], { stone: '#232221', vein: '#d6d2ca' }],
        ['verde', 'Green marble', ['#25392f', '#b8c3b2'], { stone: '#25392f', vein: '#b8c3b2' }]
      ] },
      { id: 'fittings', name: 'Fittings', note: 'Taps, shower, rails, frames and handles', opts: [
        ['gold', 'Brushed gold', '#c39a52', GOLD],
        ['chrome', 'Chrome', '#c9cacc', { metal: [.62, .62, .64], rough: .4 }],
        ['nickel', 'Brushed nickel', '#b8b6b0', { metal: [.50, .50, .48], rough: 2.2 }],
        ['gunmetal', 'Gunmetal', '#4b4b4e', { metal: [.13, .13, .14], rough: 1.6 }],
        ['bronze', 'Dark bronze', '#6e5238', { metal: [.22, .15, .09], rough: 1.8 }],
        ['black', 'Matt black', '#262626', { metal: [.035, .035, .035], rough: 3.6 }]
      ] },
      { id: 'china', name: 'Basins, bath and WC', note: 'The glazed sanitaryware', opts: [
        ['white', 'White', '#f1efea', { sanitary: '#f1efea' }],
        ['ivory', 'Ivory', '#ece3cf', { sanitary: '#ece3cf' }],
        ['grey', 'Stone grey', '#a39f98', { sanitary: '#a39f98' }],
        ['black', 'Black', '#2a2928', { sanitary: '#2a2928' }]
      ] },
      { id: 'towels', name: 'Towels', note: 'Towels, the folded stack and the bath mat', opts: [
        ['ivory', 'Ivory', '#ece6da', { fabric: '#ece6da', rug: ['#ece6da', '#d8cfbe', '#c9bca6', 4] }],
        ['stone', 'Stone', '#b3ada3', { fabric: '#b3ada3', rug: ['#a39d93', '#8c867d', '#c9c3b9', 4] }],
        ['sand', 'Sand', '#cdb895', { fabric: '#cdb895', rug: ['#cdb895', '#b9a27c', '#e2d4b8', 4] }],
        ['sage', 'Sage', '#9aa58e', { fabric: '#9aa58e', rug: ['#a9b39d', '#8d9881', '#d9dccf', 4] }],
        ['clay', 'Clay', '#b5694a', { fabric: '#b5694a', rug: ['#c27a5b', '#a3593b', '#e3c4b0', 4] }],
        ['charcoal', 'Charcoal', '#4a4845', { fabric: '#4a4845', rug: ['#55524e', '#3d3b38', '#8e8a83', 4] }]
      ] },
      { id: 'light', name: 'Lamp light', note: 'The colour of the downlights and hidden strips', opts: [
        ['warm', 'Warm', '#f2c98c', { light: 'warm' }],
        ['neutral', 'Neutral', '#f4dcb6', { light: 'neutral' }],
        ['white', 'Soft white', '#f1e8d8', { light: 'white' }]
      ] }
    ],
    looks: [
      { id: 'statuario', name: 'Statuario & brass', line: 'White marble all round, fluted walnut, brushed gold',
        set: { walls: 'statuario', floor: 'statuario', wood: 'walnut', stone: 'statuario', fittings: 'gold', china: 'white', towels: 'ivory', light: 'warm' },
        extra: { trim: '#f2efe9', paint: '#efebe3', linen: '#f2eee6', ceramic: '#ebe5d9', pot: '#e4ddd0', tile2: '#e9e5dc', art: ['#ebe6da', '#b59a62', '#3a3835'], mix: [1.5, .6], night: { day: .03, lamps: 2.0 }, dayExposure: 1.2, exposure: 1 } },
      { id: 'graphite', name: 'Graphite spa', line: 'Charcoal stone, warm grey, oak and matt black',
        set: { walls: 'graphite', floor: 'charcoal', wood: 'oak', stone: 'nero', fittings: 'black', china: 'white', towels: 'stone', light: 'warm' },
        extra: { trim: '#ebe8e2', paint: '#d9d4cb', linen: '#e9e3d7', ceramic: '#d8d0c3', pot: '#3a3835', tile2: '#aaa49a', tileB: [1, [48, 24, .06, 0], '#bab4aa'], art: ['#d8d2c6', '#6f6b64', '#262524'], mix: [1.8, .8], night: { day: .03, lamps: 2.3, exposure: 1.2 }, dayExposure: 1.18, exposure: 1.5 } },
      { id: 'sage', name: 'Sage zellige', line: 'Glazed sage tiles, terrazzo, oak, cane and brushed gold',
        set: { walls: 'sage', floor: 'terrazzo', wood: 'oak', stone: 'travertine', fittings: 'gold', china: 'white', towels: 'ivory', light: 'warm' },
        extra: { trim: '#f1ede5', paint: '#ece5d7', linen: '#f2eee6', ceramic: '#e9e2d5', pot: '#b8805e', tile2: '#e4ddd1', tileB: [4, [48, 48, .04, 0], '#7f8a73'], cane: '#c4a679', art: ['#ece5d7', '#8ea38a', '#b8805e'], mix: [1.6, .6], night: { day: .03, lamps: 2.4 }, exposure: 1 } },
      { id: 'onyx', name: 'Onyx & bronze', line: 'Back-lit onyx, travertine, smoked oak and dark bronze',
        set: { walls: 'travertine', floor: 'botticino', wood: 'smoked', stone: 'travertine', fittings: 'bronze', china: 'white', towels: 'sand', light: 'warm' },
        extra: { trim: '#efe9df', paint: '#e8dfcf', linen: '#efe7d9', ceramic: '#e2d6c2', pot: '#5a4636', tile2: '#ddd2bf', onyx: '#f0e4cc', art: ['#eadfc8', '#8a6a43', '#3b2c20'], mix: [1.3, .6], night: { day: .03, lamps: 1.9 }, dayExposure: 1.15, exposure: 1 } }
    ]
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = spec;
  else (host.Rooms = host.Rooms || {}).bathroom = spec;
})(this);
