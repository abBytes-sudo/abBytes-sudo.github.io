/* Open-plan workspace: 40 ft by 60 ft with a 10 ft soffit, windows the full length of the south wall (sill 2 ft 6 in).
   Along the north wall two 10 by 10 ft manager cabins with glass fronts; in the north-east corner a 12 by 14 ft
   collaboration bay (a standing table for six, a sofa nook, a mobile whiteboard); on the west wall the way in, down the
   main aisle, and the pantry edge: a 10 ft counter with four high stools facing the floor. Lockers 42 in high.
   Three themes, each with its own desks, chairs, lights, ceiling and seat count:
     Newsroom            44 seats: a round hub desk for eight under a hung ring of running text, rows of desks
                         sweeping out from it east and west, ring tracks of spots on a black soffit, charcoal carpet
                         in rings, a red standing rail in the collaboration bay;
     Birch and felt      48 seats: six clusters of eight bench desks in birch ply with felt screens, six phone pods
                         along the north wall each lined in its own felt colour, felt clouds hung under the ceiling;
     Studio north-light  36 seats: a saw-tooth roof of glazed north-light monitors on dark bronze trusses over six
                         long drafting tables with plan drawers, draughtsman stools, a pin-up wall over plan chests,
                         a model bench with a sink.
   Every piece of furniture here is built in this file.
   Built on js/kit.js, js/forms.js, js/fixtures.js, js/furniture.js and js/kit-commercial.js. After any change
   here run:  node tools/overlap.js workspace, then  node tools/bake.js workspace <samples> <theme>
   World: x west to east 0..720, z from the north wall 0..480 (the windows). */
(function (host) {
  'use strict';
  var PI = Math.PI;
  var W = 720, L = 480, H = 120;
  var WALLS = {
    A: { len: W, o: [0, 0, 0], U: [1, 0, 0], N: [0, 0, 1] },          // the cabins (u = x)
    B: { len: L, o: [W, 0, 0], U: [0, 0, 1], N: [-1, 0, 0] },         // the east end: the collaboration bay (u = z)
    C: { len: W, o: [W, 0, L], U: [-1, 0, 0], N: [0, 0, -1] },        // the windows (u = W - x)
    D: { len: L, o: [0, 0, L], U: [0, 0, -1], N: [1, 0, 0] }          // the west end: the way in, the pantry (u = L - z)
  };
  var STYLES = ['newsroom', 'birch', 'studio'];
  var WIN = [[8, 116], [124, 236], [244, 356], [364, 476], [484, 596], [604, 712]], SILL = 30, WT = 104;   // windows (u on C)
  var CZ = 126;                                                       // the cabins' glass fronts (z)
  var DOOR = [282, 330];                                              // the way in on the west wall (z): the main aisle
  var PAN = [352, 472];                                               // the pantry counter on the west wall (z)
  var COL = [576, 720, 0, 168];                                       // the collaboration bay: x0, x1, z0, z1
  var SPN = [222, 378];                                               // the spines of the two desk rows (z); the main aisle between
  var HUB = [300, 300];                                               // Newsroom: the hub's centre
  var current = STYLES[0];

  function make(K, style) {
    var M = K.M, box = K.box, rbox = K.rbox, tube = K.tube, lathe = K.lathe, plane = K.plane, surf = K.surf, piece = K.piece, group = K.group,
      put = K.put, inGroup = K.inGroup, lerp = K.lerp, range = K.range, nest = K.nest, frameOf = K.frameOf;
    var glows = [];
    var glow = function (x, y, z, r, k, tag) { glows.push([x, y, z, r, k, tag || null]); };
    current = STYLES.indexOf(style) < 0 ? STYLES[0] : style;
    K.reseed(23);
    K.finer();
    var SP = [], LN = [], BL = [], BX = [];
    var spot = function (x, y, z, k, co, ci) { SP.push([x, y, z, k, co === undefined ? .6 : co, ci === undefined ? .88 : ci, 0]); };
    var line = function (a, b, k) { LN.push(a.concat(b, [k])); };
    var foot = function (x, z, r, k) { BL.push([x, z, r, k || .35]); };
    /* in a frame, turn round to face -z */
    var back = function (o, fn) { nest(frameOf(o, [-1, 0, 0], [0, 1, 0], [0, 0, -1]), fn); };

    /* ================= pieces every theme has, in its own form ================= */

    /* a screen and a keyboard on a desk top at y, the sitter at -z */
    function screenKit(y, w, o) {
      o = o || {};
      back([0, y, 5], function () {
        box(-3.5, 0, -2.6, 3.5, .5, 2.6, M.black, 60);
        box(-.8, .5, -1.4, .8, 5.5, -.6, M.black, 60);
        box(-w / 2, 5, -1.2, w / 2, 5 + w * .58, -.2, M.black, 60);
      });
      plane([w / 2 - .3, y + 5.8, 5.18], [-(w - .6), 0, 0], [0, w * .58 - 1.6, 0], M.screen, 60);
      if (!o.noKeys) box(-8, y, -8, 8, y + .5, -3.5, o.keyM || M.black, 60);
      if (o.cup) lathe(14, -6, [[0, y], [1.5, y], [1.6, y + 3.6], [1.4, y + 3.6], [0, y + .4]], 10, M.ceramic, { step: 99 });
    }
    /* a whiteboard on castors, its face towards +z */
    function whiteboard(m) {
      piece('whiteboard', 'box');
      [-27, 27].forEach(function (x) {
        box(x - .8, 4, -1, x + .8, 74, 1, m, 60);
        box(x - 1, 2, -9, x + 1, 4, 9, m, 60);
        [-8, 8].forEach(function (z) { K.orb(x, 1.2, z, 1.2, M.black, 5); });
      });
      box(-26, 30, -.6, 26, 70, .6, M.trim, 60);
      box(-26.6, 29.4, -.9, 26.6, 30, .9, m, 60);
      box(-24, 31, .62, -10, 31.2, 1.6, m, 60);
      [[-18, 52, 14, .8], [-14, 46, 20, .8], [-6, 40, 10, .8]].forEach(function (q) { plane([q[0], q[1], .62], [q[2], 0, 0], [0, q[3], 0], M.black, 60); });
    }
    /* a cabin: partitions at x0 and x1 (when inside the room), the glass front at CZ with its door at the east end */
    function cabin(x0, x1, kind, fm) {
      piece('cabin-walls', 'none');
      [x0, x1].forEach(function (x) { if (x > 2 && x < W - 2) box(x - 2, 0, 0, x + 2, H, CZ, M.paint, 12); });
      K.glassFront(x0 + 2, x1 - 2, CZ, 100, { kind: kind, door: [x1 - 46, x1 - 10], m: fm, H: H, swing: 70 });
    }
    /* the windows and their blinds on wall C */
    function windows(kind, hem, o) {
      piece('blinds', 'none');
      WIN.forEach(function (w) { K.windowAt(w[0], w[1], SILL, WT, 2); K.blind(w[0] - 2, w[1] + 2, WT + 6, hem, kind, o); });
    }
    /* the pantry: a back counter on the west wall, a ledge 42 in high, four stools between facing the floor */
    function pantry(frontM, topM, stool) {
      piece('pantry-counter', 'box');
      box(0, 0, PAN[0], 25, 4, PAN[1], M.black, 30);
      box(0, 4, PAN[0], 24, 35, PAN[1], frontM, 12);
      box(0, 35, PAN[0], 26, 36.6, PAN[1], topM, 12);
      lathe(12, PAN[0] + 30, [[0, 36.6], [8, 36.6], [8, 36], [0, 36]], 16, M.metal, { step: 99 });
      K.rodY(5, PAN[0] + 30, 36.6, 50, .5, M.metal, 6); tube(function (s) { return [5 + 7 * s, 50 + 2 * Math.sin(s * PI), PAN[0] + 30]; }, .5, 6, 6, M.metal);
      box(2, 36.6, PAN[0] + 64, 16, 54, PAN[0] + 80, M.black, 60);  // the coffee machine
      box(4, 44, PAN[0] + 80.1, 14, 50, PAN[0] + 80.4, M.metal, 60);
      [PAN[0] + 92, PAN[0] + 98, PAN[0] + 104].forEach(function (z) { lathe(10, z, [[0, 36.6], [1.6, 36.6], [1.8, 40.6], [1.6, 40.6], [0, 37]], 10, M.ceramic, { step: 99 }); });
      box(0, 62, PAN[0], 11, 63.4, PAN[1], topM, 30);              // a shelf of jars over it
      [PAN[0] + 12, PAN[0] + 26, PAN[0] + 40].forEach(function (z) { lathe(5, z, [[0, 63.4], [3, 63.4], [3, 70], [0, 70]], 10, M.clear, { step: 99 }); });
      piece('pantry-ledge', 'box');
      box(50, 41, PAN[0] + 4, 64, 42.4, PAN[1] - 4, topM, 30);
      [PAN[0] + 10, PAN[1] - 10].forEach(function (z) { box(55, 0, z - 1.5, 59, 41, z + 1.5, frontM, 30); });
      box(55, 0, PAN[0] + 8, 59, 2, PAN[1] - 8, frontM, 30);
      [0, 1, 2, 3].forEach(function (i) { piece('stool', 'round'); put(36, PAN[0] + 18 + i * 28, 1, 0, stool); });
    }
    /* the storage and print wall: full-height cupboards, a niche at waist height with a printer (wall axes) */
    function storeWall(u0, u1, dm, hm) {
      piece('storage', 'box');
      box(u0, 0, 0, u1, 4, 23, M.black, 30);
      var n = Math.round((u1 - u0) / 24), w = (u1 - u0) / n;
      for (var i = 0; i < n; i++) {
        var a = u0 + i * w, mid = i === Math.floor(n / 2) || i === Math.floor(n / 2) - 1;
        if (mid) {
          box(a + .2, 4, .2, a + w - .2, 30, 24, dm, 30);
          box(a + .2, 62, .2, a + w - .2, 96, 24, dm, 30);
          box(a, 30, 0, a + w, 31, 24, dm, 30);
          box(a, 61, 0, a + w, 62, 24, dm, 30);
        } else box(a + .2, 4, .2, a + w - .2, 96, 24, dm, 30);
        box(a + w / 2 - .3, mid ? 20 : 44, 24, a + w / 2 + .3, mid ? 26 : 54, 25, hm, 60);
      }
      box(u0 + (n / 2 - 1) * w + 6, 31, 2, u0 + (n / 2 - 1) * w + 30, 42, 20, M.trim, 60);       // the printer
      box(u0 + (n / 2 - 1) * w + 8, 42, 4, u0 + (n / 2 - 1) * w + 28, 43, 18, M.black, 60);
      box(u0 + (n / 2) * w + 4, 31, 4, u0 + (n / 2) * w + 20, 35, 20, M.linen, 60);             // paper
      box(u0, 96, 0, u1, H, 24, M.paint, 30);
    }
    /* the way in on the west wall (wall axes): a frame and a leaf */
    function entryDoor(m, hm) {
      var u0 = L - DOOR[1], u1 = L - DOOR[0];
      box(u0 - 2.4, 0, 0, u0, 86.4, 2.6, m, 30); box(u1, 0, 0, u1 + 2.4, 86.4, 2.6, m, 30); box(u0 - 2.4, 84, 0, u1 + 2.4, 86.4, 2.6, m, 30);
      box(u0 + .2, 0, .4, u1 - .2, 84, 2, m, 12);
      K.rodY(0, 0, 0, 0, 0, M.metal, 3);
      box(u1 - 5, 36, 2, u1 - 4, 48, 3.4, hm, 60);
    }

    /* ================= the themes ================= */
    var ST = {};

    /* ---- Newsroom: a round hub desk under a ring of running text; rows of desks sweeping out from it ---- */
    ST.newsroom = (function () {
      var HR0 = 58, HR1 = 82, HC = 108;                                // the hub desk ring and its chairs' radius
      function chair(hi) {
        for (var i = 0; i < 5; i++) (function (a) { tube(function (s) { return [11 * s * Math.sin(a), 3 - .8 * s, 11 * s * Math.cos(a)]; }, .6, 1, 4, M.black); K.orb(11 * Math.sin(a), 1, 11 * Math.cos(a), 1, M.black, 4); })(i * 2 * PI / 5);
        K.rodY(0, 0, 3, 16, 1, M.black, 6);
        rbox(-9, 16, -9, 9, 19, 9, 1.2, M.sofa, 30);
        [-1, 1].forEach(function (s) { box(s * 9.5 - .5, 19, -7, s * 9.5 + .5, 26, -5, M.black, 60); box(s * 9.5 - 1, 26, -8, s * 9.5 + 1, 27, 3, M.black, 60); });
        rbox(-8.5, 22, -10.6, 8.5, hi ? 44 : 37, -9, 1.4, M.sofa, 30);
        rbox(-8, 23, -9.2, 8, hi ? 43 : 36, -8.2, 1, M.sofa, 30);
        box(-1, 19, -10, 1, 23, -9, M.black, 60);
      }
      /* a desk for one in white laminate on black legs, the sitter at -z; `mod` a modesty panel at the far edge */
      function desk(w, mod) {
        box(-w / 2 + .3, 28.4, -11.6, w / 2 - .3, 29.6, 11.6, M.joinery, 60);
        [[-w / 2 + 1, -10.5], [w / 2 - 2, -10.5], [-w / 2 + 1, 9.5], [w / 2 - 2, 9.5]].forEach(function (q) { box(q[0], 0, q[1], q[0] + 1, 28.4, q[1] + 1, M.black, 60); });
        if (mod) box(-w / 2 + 1, 10, 11, w / 2 - 1, 28.4, 11.6, M.joinery, 60);
        screenKit(29.6, 22, { cup: K.rnd() < .3 });
      }
      /* the spines of the rows: they start beside the hub and bend gently away from the main aisle */
      var spine = function (z0, x) { var t = Math.min(1, Math.abs(x - HUB[0]) / 400); return z0 + (z0 < HUB[1] ? -1 : 1) * (-6 + 14 * t * t); };
      function row(z0, x0, n, dir) {
        for (var i = 0; i < n; i++) {
          var x = x0 + dir * (21 + i * 42), z = spine(z0, x), dz = (spine(z0, x + 1) - spine(z0, x - 1)) / 2, a = Math.atan2(dz, 1);
          [-1, 1].forEach(function (side) {
            var cx = x - Math.sin(a) * side * 12.6, cz = z + Math.cos(a) * side * 12.6;
            var fz = -side * Math.cos(a), fx = side * Math.sin(a);
            piece('desk', 'box'); put(cx, cz, fx, fz, function () { desk(41, false); });
            piece('chair', 'round'); put(cx - fx * 22, cz - fz * 22, fx, fz, function () { chair(false); });
          });
        }
        var ex = x0 + dir * n * 42 + dir * .2;
        piece('screen', 'none'); box(Math.min(x0, ex) - (dir < 0 ? 0 : 0), 28.4, z0 - .6, Math.max(x0, ex), 44, z0 + .6, M.fabric, 30);
      }
      function lockers(x0, z0) {
        piece('lockers', 'box');
        box(x0, 0, z0 - 24, x0 + 18, 3, z0 + 24, M.black, 30);
        for (var i = 0; i < 4; i++) {
          box(x0, 3, z0 - 24 + i * 12 + .15, x0 + 18, 42, z0 - 12 + i * 12 - .15, M.joinery, 30);
          box(x0 - .6, 30, z0 - 19 + i * 12, x0, 33, z0 - 17 + i * 12, M.accent, 60);
        }
        box(x0, 42, z0 - 24, x0 + 18, 43, z0 + 24, M.black, 30);
      }
      /* the suspended ring over the hub: a slim black band on six rods, a line of light under it all round, and a
         smaller ring higher up inside it */
      function halo(R, y0, hgt) {
        piece('halo', 'none');
        surf(range(96), [0, 1], function (s, t) { var a = s * 2 * PI; return [HUB[0] + (R + 1.5) * Math.cos(a), y0 + t * hgt, HUB[1] + (R + 1.5) * Math.sin(a)]; }, M.black, { out: function (p) { return [p[0] - HUB[0], 0, p[2] - HUB[1]]; } });
        surf(range(96), [0, 1], function (s, t) { var a = s * 2 * PI; return [HUB[0] + (R - 1.5) * Math.cos(a), y0 + t * hgt, HUB[1] + (R - 1.5) * Math.sin(a)]; }, M.black, { out: function (p) { return [HUB[0] - p[0], 0, HUB[1] - p[2]]; } });
        lathe(HUB[0], HUB[1], [[R - 1.5, y0 + hgt], [R + 1.5, y0 + hgt]], 96, M.black, { step: 99 });
        lathe(HUB[0], HUB[1], [[R + 1.5, y0], [R + .9, y0], [R - .9, y0], [R - 1.5, y0]], 96, M.black, { step: 99 });
        lathe(HUB[0], HUB[1], [[R + .8, y0 - .05], [R - .8, y0 - .05]], 96, M.cove, { step: 99 });
        [0, 1, 2, 3, 4, 5].forEach(function (i) { var a = i * PI / 3 + .3; K.rodY(HUB[0] + R * Math.cos(a), HUB[1] + R * Math.sin(a), y0 + hgt, H, .12, M.metal, 3); });
        for (var q = 0; q < 16; q++) { var a0 = q * PI / 8, a1 = (q + 1) * PI / 8; line([HUB[0] + R * Math.cos(a0), y0 - 4, HUB[1] + R * Math.sin(a0)], [HUB[0] + R * Math.cos(a1), y0 - 4, HUB[1] + R * Math.sin(a1)], 16); }
        glow(HUB[0], y0 - 10, HUB[1], R + 30, .1);
      }
      /* the planted well in the middle of the hub: a low black drum with a red lip, a palm and ferns in it */
      function well() {
        piece('well', 'round');
        lathe(HUB[0], HUB[1], [[0, 0], [30, 0], [30, 20], [27.5, 20], [27.5, 17], [0, 17]], 64, M.black, { step: 4 });
        lathe(HUB[0], HUB[1], [[27.3, 20], [30.4, 20], [30.4, 21.4], [27.3, 21.4]], 64, M.accent, { step: 99 });
        piece('well-plants', 'none');
        lathe(HUB[0], HUB[1], [[0, 18.6], [27.4, 18.6]], 48, M.bark, { step: 99 });
        K.palm(HUB[0] + 3, HUB[1] - 2, 6, 4, 84, 9, 41, M.black);
        [[-15, -10, 44], [14, -12, 45], [-14, 13, 46], [16, 12, 47], [0, 19, 48], [0, -20, 49]].forEach(function (q) { K.bush(HUB[0] + q[0], HUB[1] + q[1], 14, 5, 5, 22, 9, q[2], M.black); });
        foot(HUB[0], HUB[1], 36, .45);
      }
      /* a black track on the soffit with spot heads, from a list of [x, z] */
      function spots(list) {
        list.forEach(function (p) {
          lathe(p[0], p[1], [[0, H - 7], [2.2, H - 7], [2.4, H - 1.6], [.8, H - 1.2], [.8, H]], 10, M.black, { step: 99 });
          lathe(p[0], p[1], [[1.8, H - 6.9], [0, H - 6.8]], 10, M.downlight, { step: 99 });
          glow(p[0], H - 12, p[1], 24, .05);
          spot(p[0], H - 7, p[1], 900, .55, .85);
        });
      }
      /* walnut slats on the charcoal end walls (wall axes) */
      function slats(u0, u1) {
        piece('slats', 'none');
        box(u0 - 2, 0, 0, u1 + 2, 4, 1.4, M.black, 30);
        for (var u = u0; u < u1 - 1; u += 3.2) box(u, 4, 0, u + 2, H - 6, 1.6, M.joinery, 30);
        box(u0 - 2, H - 6, 0, u1 + 2, H - 4.6, 2.6, M.black, 30);
        plane([u0, H - 6.1, 2.4], [u1 - u0, 0, 0], [0, 0, -1], M.cove, 12);
      }
      return {
        wall: function (k) { if (k === 'B') slats(178, 470); if (k === 'D') slats(146, 268); },
        bands: null, cabinGlass: 'band', frameM: M.black, windows: function () { windows('roller', 70); },
        A: function () {
          piece('booth', 'box');
          [138, 342].forEach(function (u) {
            box(u, 0, 0, u + 48, 2, 48, M.black, 30);
            box(u, 2, 0, u + 2, 92, 48, M.black, 30); box(u + 46, 2, 0, u + 48, 92, 48, M.black, 30); box(u, 92, 0, u + 48, 94, 48, M.black, 30);
            plane([u + 2, 2, .5], [0, 90, 0], [44, 0, 0], M.accent, 30);
            plane([u + 2.1, 2, 47], [0, 0, -46.5], [0, 90, 0], M.accent, 30);
            plane([u + 45.9, 2, .5], [0, 0, 46.5], [0, 90, 0], M.accent, 30);
            box(u + 6, 40, 2, u + 42, 41.4, 18, M.joinery, 30);
            lathe(u + 24, 24, [[0, 0], [7, 0], [7, 1], [1.4, 1.4], [1.4, 17], [7.5, 17], [7.5, 19], [0, 19]], 12, M.accent, { step: 99 });
            lathe(u + 24, 24, [[0, 91.8], [5, 91.8], [5, 91.5], [0, 91.5]], 12, M.bulb, { step: 99 });
            glow(u + 24, 84, 24, 30, .08);
            K.inGroup('glassA', function () { plane([u + 46, 2, 48], [-44, 0, 0], [0, 90, 0], M.clear, 30); });
            box(u + 40, 38, 48, u + 41, 58, 49.4, M.metal, 60);
          });
          storeWall(192, 336, M.joinery, M.metal);
        },
        furnish: function () {
          /* the hub: a ring desk for eight, the sitters outside it facing in, screens on the inner edge */
          piece('hub-desk', 'round');
          lathe(HUB[0], HUB[1], [[HR1, 28.4], [HR1, 29.6], [HR0, 29.6], [HR0, 28.4], [HR1, 28.4]], 64, M.joinery, { step: 99 });
          lathe(HUB[0], HUB[1], [[HR1 + .3, 28.2], [HR1 + .3, 29.8], [HR1 - .2, 29.8], [HR1 - .2, 28.2]], 96, M.brushed, { step: 99 });   // a brass edge
          /* the hub's drum: fluted walnut all round, a brass band at the top */
          surf(range(384), range(2), function (s, t) { var a = s * 2 * PI, r = HR0 + .6 + .7 * Math.abs(Math.sin(a * 96)); return [HUB[0] + r * Math.cos(a), 1.2 + t * 25.4, HUB[1] + r * Math.sin(a)]; }, M.joinery, { out: function (p) { return [p[0] - HUB[0], 0, p[2] - HUB[1]]; } });
          lathe(HUB[0], HUB[1], [[HR0 + 1.5, 26.6], [HR0 + 1.5, 28.4], [HR0, 28.4], [HR0, 26.6], [HR0 + 1.5, 26.6]], 96, M.brushed, { step: 99 });
          lathe(HUB[0], HUB[1], [[HR0 + .6, 0], [HR0 + 3, 0], [HR0 + 3, 1.2], [HR0 + .6, 1.2]], 64, M.accent, { step: 99 });
          for (var i = 0; i < 8; i++) (function (a) {
            var ox = Math.cos(a), oz = Math.sin(a);
            piece('hub-things', 'none'); put(HUB[0] + ox * (HR0 + 12), HUB[1] + oz * (HR0 + 12), -ox, -oz, function () { screenKit(29.6, 22, { cup: i % 3 === 0 }); box(-1, 0, -4, 1, 28.4, 4, M.black, 60); });
            piece('chair', 'round'); put(HUB[0] + ox * HC, HUB[1] + oz * HC, -ox, -oz, function () { chair(false); });
          })(i * PI / 4 + PI / 8);
          /* in the middle of the hub: the planted well */
          well();
          /* the rows: east of the hub seven desks a side, west two, back to back on each spine */
          row(SPN[0], 410, 7, 1); row(SPN[1], 410, 7, 1);
          row(SPN[0], 188, 2, -1); row(SPN[1], 188, 2, -1);
          lockers(84, spine(SPN[0], 100)); lockers(84, spine(SPN[1], 100));
          /* a round wool rug under the hub */
          piece('rug', 'rug');
          lathe(HUB[0], HUB[1], [[0, .35], [124, .35], [124, 0]], 96, M.rug, { step: 99 });
          /* big stone planters along the windows */
          [[112, 456, 51], [200, 456, 52], [452, 456, 53], [660, 452, 54]].forEach(function (q, i) {
            piece('planter', 'round');
            lathe(q[0], q[1], [[0, 0], [13, 0], [15, 4], [15.6, 26], [14.4, 27], [0, 27]], 32, M.stone, { step: 3 });
            if (i % 2) K.palm(q[0], q[1], 13, 27, 92, 10, q[2], M.stone); else K.bush(q[0], q[1], 27, 13, 0, 46, 16, q[2], M.stone);
            foot(q[0], q[1], 18, .4);
          });
          /* the collaboration bay: the red standing rail for six, a low sofa nook, a whiteboard */
          piece('standing-rail', 'box');
          K.rodX(588, 684, 40, 136, 1, M.accent, 10); K.rodX(588, 684, 8, 136, 1, M.accent, 10);
          [588, 636, 684].forEach(function (x) { K.rodY(x, 136, 0, 40, 1, M.accent, 8); });
          box(584, 40.4, 124, 688, 41.6, 148, M.joinery, 30);
          [600, 630, 664].forEach(function (x, i) { K.laptop(x, 132 + (i % 2) * 8, 41.6, i % 2 ? PI : 0); });
          piece('sofa', 'box');
          box(682, 0, 20, 718, 6, 112, M.black, 30);
          rbox(684, 6, 20, 718, 17, 112, 2, M.sofa, 30);
          rbox(706, 17, 20, 718, 34, 112, 3, M.sofa, 30);
          [20, 104].forEach(function (z) { rbox(684, 17, z, 718, 24, z + 8, 2, M.sofa, 30); });
          rbox(700, 17, 46, 708, 28, 60, 3, M.accent, 30);
          piece('sofa-table', 'round'); lathe(656, 66, [[0, 0], [12, 0], [12, 15], [13, 15], [13, 16.2], [0, 16.2]], 24, M.black, { step: 99 });
          piece('whiteboard', 'box'); put(604, 52, 1, .3, function () { whiteboard(M.black); });
          /* the cabins' furniture */
          [[0, 132], [396, 522]].forEach(function (c, ci) {
            var mx = (c[0] + c[1]) / 2;
            piece('cabin-desk', 'box'); put(mx, 46, 0, 1, function () { desk(60, true); box(-30, 28.4, 12, 30, 29.6, 12, M.joinery, 60); });
            piece('chair', 'round'); put(mx, 27, 0, 1, function () { chair(true); });
            [-16, 16].forEach(function (dx) { piece('chair', 'round'); put(mx + dx, 82, 0, -1, function () { chair(false); }); });
            piece('credenza', 'box'); box(c[0] + 8, 0, 2, c[0] + 56, 26, 14, M.black, 30); K.bush(c[1] - 18, 18, 0, 7, 16, 30, 12, 31 + ci, M.pot);
          });
          piece('plant', 'round'); K.bush(548, 16, 0, 9, 20, 44, 14, 37, M.pot);
          piece('plant', 'round'); K.bush(704, 460, 0, 9, 20, 40, 14, 38, M.pot);
          pantry(M.black, M.joinery, function () {
            K.rodY(0, 0, 0, 28, 1, M.black, 6); lathe(0, 0, [[0, 0], [8, 0], [8, .8], [0, .8]], 14, M.black, { step: 99 });
            lathe(0, 0, [[0, 28], [7.5, 28], [7.8, 29.5], [7.5, 31], [0, 31]], 14, M.accent, { step: 99 });
            tube(function (s) { var a = s * 2 * PI; return [6 * Math.cos(a), 10, 6 * Math.sin(a)]; }, .4, 12, 4, M.black);
          });
        },
        ceiling: function () {
          K.plainCeiling(W, L, H, M.black);
          group('furn');
          halo(100, 90, 7); halo(62, 104, 5);
          piece('track', 'none');
          lathe(HUB[0], HUB[1], [[138, H - .2], [140, H - .2], [140, H - 1.6], [138, H - 1.6]], 64, M.black, { step: 99 });
          var list = [];
          for (var i = 0; i < 10; i++) list.push([HUB[0] + 139 * Math.cos(i * PI / 5), HUB[1] + 139 * Math.sin(i * PI / 5)]);
          [SPN[0] - 36, SPN[1] + 36].forEach(function (z) {
            box(420, H - 1.6, z - 1, 700, H, z + 1, M.black, 60); for (var x = 440; x < 700; x += 64) list.push([x, z]);
            box(100, H - 1.6, z - 1, 190, H, z + 1, M.black, 60); list.push([126, z], [168, z]);
          });
          list.push([640, 136], [620, 60], [700, 60], [66, 410], [30, 410], [66, 300]);
          [[66, 63], [459, 63]].forEach(function (p) { list.push(p); });
          spots(list);
        }
      };
    })();

    /* ---- Birch and felt: bench desks in birch ply, felt-lined pods, felt clouds ---- */
    ST.birch = (function () {
      function chair(hi) {
        for (var i = 0; i < 5; i++) (function (a) { box(-.8, 2.2, 0, .8, 3.6, 11, M.metal, 60, null); })(0);
        for (var j = 0; j < 5; j++) (function (a) { tube(function (s) { return [11 * s * Math.sin(a), 3.2 - .8 * s, 11 * s * Math.cos(a)]; }, .7, 1, 4, M.metal); K.orb(11 * Math.sin(a), 1, 11 * Math.cos(a), 1, M.black, 4); })(j * 2 * PI / 5);
        K.rodY(0, 0, 3, 16, .9, M.metal, 6);
        rbox(-9.5, 16, -9, 9.5, 19.5, 9.5, 2.4, M.fabric, 30);
        /* the back: a curved shell of birch ply on one stem */
        box(-1, 17, -10.5, 1, 23, -9, M.wood, 60);
        surf(range(10), [0, 1], function (s, t) { var a = (s - .5) * 1.5; return [11 * Math.sin(a), lerp(22, hi ? 42 : 36, t), -9 - 11 * (1 - Math.cos(a)) - 1.2 * t]; }, M.wood, { out: function () { return [0, 0, -1]; } });
        surf(range(10), [0, 1], function (s, t) { var a = (s - .5) * 1.5; return [10.2 * Math.sin(a), lerp(23, hi ? 41 : 35, t), -8.4 - 10.2 * (1 - Math.cos(a)) - 1.2 * t]; }, M.fabric, { out: function () { return [0, 0, 1]; } });
      }
      /* a bench of eight in birch ply: two rows of four back to back on a spine along x, a felt screen between */
      function cluster(x0, z0) {
        var len = 168;
        piece('bench', 'box');
        box(x0, 28.4, z0 - 27, x0 + len, 29.6, z0 + 27, M.wood, 30);
        box(x0, 28.4, z0 - 27.2, x0 + len, 29.6, z0 - 26.6, M.joinery, 60); box(x0, 28.4, z0 + 26.6, x0 + len, 29.6, z0 + 27.2, M.joinery, 60);
        [x0 + 1, x0 + len / 2 - 1, x0 + len - 3].forEach(function (x) {
          box(x, 0, z0 - 25, x + 2, 28.4, z0 - 21, M.wood, 30); box(x, 0, z0 + 21, x + 2, 28.4, z0 + 25, M.wood, 30);
          box(x, 12, z0 - 22, x + 2, 15, z0 + 22, M.wood, 30);
        });
        piece('screen', 'none');
        box(x0 + 1, 29.6, z0 - .8, x0 + len - 1, 46, z0 + .8, M.fabric, 30);
        box(x0 + 1, 46, z0 - 1, x0 + len - 1, 46.6, z0 + 1, M.wood, 30);
        for (var i = 0; i < 4; i++) [-1, 1].forEach(function (side) {
          var x = x0 + 21 + i * 42;
          piece('bench-things', 'none'); put(x, z0 + side * 13, 0, -side, function () { screenKit(29.6, 21, { cup: K.rnd() < .25, keyM: M.trim }); });
          piece('chair', 'round'); put(x, z0 + side * 35, 0, -side, function () { chair(false); });
        });
      }
      function lockers(x0, z0) {
        piece('lockers', 'box');
        box(x0, 0, z0 - 48, x0 + 18, 3, z0 + 48, M.joinery, 30);
        for (var i = 0; i < 8; i++) {
          box(x0 - .1, 3, z0 - 48 + i * 12 + .15, x0 + 18.1, 42, z0 - 36 + i * 12 - .15, M.wood, 30);
          lathe(x0 - .2, z0 - 42 + i * 12, [[0, 36], [1.2, 36], [1.2, 38], [0, 38]], 8, M.fabric, { step: 99 });
          lathe(x0 + 18.2, z0 - 42 + i * 12, [[0, 36], [1.2, 36], [1.2, 38], [0, 38]], 8, M.fabric, { step: 99 });
        }
        box(x0 - .5, 42, z0 - 48.5, x0 + 18.5, 43.4, z0 + 48.5, M.wood, 30);
        K.bush(x0 + 9, z0 - 30, 43.4, 5, 8, 18, 9, 41, M.pot); K.bush(x0 + 9, z0 + 30, 43.4, 5, 8, 18, 9, 42, M.pot);
      }
      /* a phone pod for one, 4 ft square: a tall arched alcove in birch, lined in deep green felt, its glass door to
         the south under the arch, a bronze reading light over the shelf */
      function pod(u, fm, k) {
        var d = 46, h = 72, w = 47.4, cx = u + w / 2, ro = w / 2, ri = w / 2 - 1.8;
        piece('pod', 'box');
        box(u, 0, 0, u + w, 2.4, d, M.joinery, 30);
        box(u, 2.4, 0, u + 1.8, h, d, M.wood, 30); box(u + w - 1.8, 2.4, 0, u + w, h, d, M.wood, 30);
        box(u, 2.4, 0, u + w, h, 1.4, M.wood, 30);
        /* the vault: birch outside, felt inside, the arch's face in birch, the half-moon over the door in felt */
        surf(range(24), [0, 1], function (s, t) { var a = PI * s; return [cx + ro * Math.cos(a), h + ro * Math.sin(a), t * d]; }, M.wood, { out: function (p) { return [p[0] - cx, p[1] - h, 0]; } });
        surf(range(24), [0, 1], function (s, t) { var a = PI * s; return [cx + ri * Math.cos(a), h + ri * Math.sin(a), 1.4 + t * (d - 3)]; }, fm, { out: function (p) { return [cx - p[0], h - p[1], 0]; } });
        surf(range(24), [0, 1], function (s, t) { var a = PI * s, r = lerp(ri, ro, t); return [cx + r * Math.cos(a), h + r * Math.sin(a), d]; }, M.wood, { n: function () { return [0, 0, 1]; } });
        surf(range(24), [0, 1], function (s, t) { var a = PI * s, r = t * ri; return [cx + r * Math.cos(a), h + r * Math.sin(a), d - 1.6]; }, fm, { n: function () { return [0, 0, 1]; } });
        surf(range(24), [0, 1], function (s, t) { var a = PI * s, r = t * ri; return [cx + r * Math.cos(a), h + r * Math.sin(a), 1.5]; }, fm, { n: function () { return [0, 0, 1]; } });
        tube(function (s) { var a = PI * s; return [cx + (ro + .2) * Math.cos(a), h + (ro + .2) * Math.sin(a), d + .2]; }, .35, 24, 8, M.brushed);
        /* the felt lining and what is inside */
        plane([u + 1.9, 2.4, d - .5], [0, 0, -(d - 2)], [0, h - 2.4, 0], fm, 30);
        plane([u + w - 1.3, 2.4, 1.5], [0, 0, d - 2], [0, h - 2.4, 0], fm, 30);
        plane([u + 1.8, 2.4, 1.5], [0, h - 2.4, 0], [w - 3.6, 0, 0], fm, 30);
        box(u + 4, 38, 1.4, u + 44, 39.4, 16, M.wood, 30);
        box(u + 3, 0, 20, u + w - 3, 14, 40, M.wood, 30);
        rbox(u + 3.4, 14, 20.4, u + w - 3.4, 18.6, 40, 1.8, M.sofa, 30);
        rbox(u + 4, 18.6, 2.2, u + w - 4, 34, 6, 2, M.sofa, 30);
        K.laptop(u + 24, 9, 39.4, 0);
        /* the bronze reading light: a wall arm and a small shade over the shelf */
        tube(function (s) { return [u + 34, 62 - 3 * s, 1.6 + 10 * s]; }, .3, 2, 8, M.brushed);
        lathe(u + 34, 11.6, [[.5, 60], [3.2, 55.6], [3, 55.4], [.3, 59.6]], 24, M.brushed, { step: 99 });
        lathe(u + 34, 11.6, [[0, 56.6], [2.6, 55.8], [0, 55.6]], 16, M.shade, { step: 99 });
        rbox(u + 33, 60, 1.4, u + 35, 64, 2.2, .3, M.brushed, 12);
        glow(u + 34, 50, 12, 26, .14); glow(cx, h + 8, 20, 30, .06);
        spot(u + 34, 55, 11.6, 200, .45, .8);
        /* the door: a birch frame round clear glass, a long bronze pull */
        box(u + 1.8, 2.4, d - 1.6, u + w - 1.2, 4.4, d, M.wood, 30); box(u + 1.8, h - 2, d - 1.6, u + w - 1.2, h, d, M.wood, 30);
        box(u + 1.8, 2.4, d - 1.6, u + 3.6, h, d, M.wood, 30); box(u + w - 3, 2.4, d - 1.6, u + w - 1.2, h, d, M.wood, 30);
        K.inGroup('glassA', function () { plane([u + w - 3, 4.4, d - .8], [-(w - 6.6), 0, 0], [0, h - 6.4, 0], M.clear, 30); });
        K.rodY(u + 40, d + 1.4, 26, 62, .45, M.brushed, 12);
      }
      /* a felt cloud: a soft-cornered slab hung on four wires, a downlight let into it */
      function cloud(cx, cz, a, b, y, m) {
        piece('cloud', 'none');
        rbox(cx - a, y, cz - b, cx + a, y + 2.4, cz + b, Math.min(a, b) * .7, m, 12);
        plane([cx - a * .55, y + 2.5, cz - b * .4], [0, 0, b * .8], [a * 1.1, 0, 0], M.cove, 12);      // a warm wash onto the ceiling
        [[-.6, -.6], [.6, -.6], [-.6, .6], [.6, .6]].forEach(function (q) { K.rodY(cx + q[0] * a, cz + q[1] * b, y + 2.4, H, .08, M.metal, 3); });
        [[-.45, 0], [.45, 0]].forEach(function (q) {
          lathe(cx + q[0] * a, cz + q[1] * b, [[0, y - .1], [3.2, y - .1], [3.6, y - .2]], 12, M.downlight, { step: 99 });
          glow(cx + q[0] * a, y - 4, cz + q[1] * b, 36, .06);
        });
        glow(cx, H - 4, cz, a + 30, .06, 'ceil');
      }
      return {
        bands: null, cabinGlass: 'fluted', frameM: M.wood, windows: function () { windows('slat', 72, { m: M.wood }); },
        A: function () { for (var i = 0; i < 6; i++) pod(138.3 + i * 48, M.c2, i); },
        wall: function (k) { if (k === 'D') { piece('art', 'none'); K.picture(214, 34, 334, 100, 3, M.brushed, 2); } },
        D: function () { storeWall(L - 276, L - 132, M.wood, M.fabric); },
        furnish: function () {
          [94, 298, 502].forEach(function (x) { SPN.forEach(function (z) { cluster(x, z); }); });
          /* a long runner down the main aisle */
          piece('rug', 'rug'); box(96, 0, 282, 664, .35, 318, M.rug, 8, 'y');
          /* a lounge group before the alcoves: two cognac velvet armchairs round a marble drum table */
          [[214, 134, 1, 0], [306, 134, -1, 0]].forEach(function (q) { piece('armchair', 'round'); put(q[0], q[1], q[2], q[3], function () { K.cafeChair('uph', { m: M.sofa, frameM: M.brushed, w: 26, d: 24, seat: 16, backH: 30, arms: true }); }); });
          piece('drum-table', 'round');
          lathe(260, 134, [[0, 0], [11, 0], [11, 17.4], [0, 17.4]], 32, M.wood, { step: 4 });
          lathe(260, 134, [[0, 17.4], [12.5, 17.4], [12.5, 18.8], [0, 18.8]], 32, M.stone, { step: 99 });
          piece('drum-things', 'none'); K.shapeVessel(256, 130, 18.8, 2, 9, M.ceramic); K.bookStack(264, 18.8, 138, 2, 8, 6, .4);
          foot(260, 134, 34, .35);
          SPN.forEach(function (z) { lockers(74, z); lockers(671.5, z); });
          /* cork in the quiet zone before the pods, and in the bay */
          piece('rug', 'rug');
          plane([136, .3, 50], [292, 0, 0], [0, 0, 64], M.rug, 30);
          plane([580, .3, 8], [132, 0, 0], [0, 0, 152], M.rug, 30);
          /* the collaboration bay: a birch standing table, a sofa nook, a whiteboard */
          piece('standing-table', 'box');
          rbox(590, 40, 120, 682, 41.6, 154, 6, M.wood, 30);
          rbox(600, 41.6, 128, 672, 41.8, 146, 4, M.fabric, 30);
          [[604, 137], [668, 137]].forEach(function (q) { box(q[0] - 2, 0, q[1] - 12, q[0] + 2, 40, q[1] + 12, M.wood, 30); });
          box(602, 8, 135, 670, 10, 139, M.wood, 30);
          [610, 640, 660].forEach(function (x, i) { K.laptop(x, 132 + (i % 2) * 10, 41.6, i % 2 ? PI : 0); });
          piece('sofa', 'box');
          box(680, 4, 18, 718, 16, 110, M.wood, 30);
          [680, 717].forEach(function (x) { [20, 108].forEach(function (z) { box(x, 0, z - 1, x + 1, 4, z + 1, M.wood, 60); }); });
          rbox(682, 16, 20, 716, 22, 108, 2, M.sofa, 30);
          rbox(710, 22, 20, 718, 40, 108, 2.4, M.sofa, 30);
          rbox(700, 22, 40, 709, 33, 56, 3, M.fabric, 30);
          piece('sofa-table', 'round'); lathe(654, 64, [[0, 0], [2, 0], [2, 14], [14, 14], [14, 15.6], [0, 15.6]], 24, M.wood, { step: 99 });
          piece('whiteboard', 'box'); put(604, 52, 1, .3, function () { whiteboard(M.wood); });
          [[0, 132], [432, 558]].forEach(function (c, ci) {
            var mx = (c[0] + c[1]) / 2;
            piece('cabin-desk', 'box');
            box(mx - 30, 28.4, 34, mx + 30, 29.6, 58, M.wood, 30);
            [mx - 29, mx + 27].forEach(function (x) { box(x, 0, 35, x + 2, 28.4, 57, M.wood, 30); });
            put(mx, 46, 0, -1, function () { screenKit(29.6, 22, {}); });
            piece('chair', 'round'); put(mx, 27, 0, 1, function () { chair(true); });
            [-16, 16].forEach(function (dx) { piece('chair', 'round'); put(mx + dx, 84, 0, -1, function () { chair(false); }); });
            piece('credenza', 'box'); box(c[1] - 58, 0, 2, c[1] - 8, 26, 14, M.wood, 30);
            K.bush(c[0] + 18, 18, 0, 7, 16, 30, 12, 51 + ci, M.pot);
          });
          piece('plant', 'round'); K.bush(704, 462, 0, 9, 20, 40, 14, 58, M.pot);
          piece('plant', 'round'); K.bush(16, 338, 0, 7, 16, 34, 14, 59, M.pot);
          pantry(M.wood, M.joinery, function () {
            [[-6, -6], [6, -6], [-6, 6], [6, 6]].forEach(function (q) { tube(function (s) { return [q[0] * (1 + .25 * (1 - s)), 29 * s, q[1] * (1 + .25 * (1 - s))]; }, .7, 1, 4, M.wood); });
            box(-7, 10, -7, 7, 11, 7, M.wood, 60);
            rbox(-8, 29, -8, 8, 31.5, 8, 2, M.fabric, 30);
          });
        },
        ceiling: function () {
          K.flatCeiling(W, L, H, [[40, 40], [92, 92], [470, 40], [520, 92], [30, 380], [30, 440], [640, 40], [640, 120]], []);
          group('furn');
          [[178, SPN[0] - 2, 72, 40], [382, SPN[0] + 2, 72, 40], [586, SPN[0] - 2, 72, 40],
           [178, SPN[1] + 2, 72, 40], [382, SPN[1] - 2, 72, 40], [586, SPN[1] + 2, 72, 40],
           [280, 300, 44, 22], [484, 300, 44, 22], [640, 84, 50, 40]].forEach(function (c, i) { cloud(c[0], c[1], c[2], c[3], 90 + (i % 3) * 3, i % 2 ? M.c3 : M.c2); });
        }
      };
    })();

    /* ---- Studio north-light: a saw-tooth roof of north-light monitors over long drafting tables ---- */
    ST.studio = (function () {
      var RISE = 44, PITCH = 120, TEETH = [0, 120, 240, 360];
      function stool(hi) {
        [0, 1, 2, 3].forEach(function (i) { var a = i * PI / 2 + PI / 4; tube(function (s) { return [9 * (1 - s) * Math.cos(a) + 2.4 * s * Math.cos(a), (hi || 28) * s - 1.5 * s, 9 * (1 - s) * Math.sin(a) + 2.4 * s * Math.sin(a)]; }, .55, 1, 5, M.metal); });
        tube(function (s) { var a = s * 2 * PI; return [7.2 * Math.cos(a), 10, 7.2 * Math.sin(a)]; }, .45, 16, 4, M.metal);
        lathe(0, 0, [[0, (hi || 28) - 1.6], [3, (hi || 28) - 1.6], [3, (hi || 28) - .8], [0, (hi || 28) - .8]], 10, M.metal, { step: 99 });
        lathe(0, 0, [[0, (hi || 28) - .8], [7.6, (hi || 28) - .8], [7.8, (hi || 28) + .8], [7, (hi || 28) + 1.6], [0, (hi || 28) + 1.6]], 16, M.sofa, { step: 99 });
        K.rodY(0, -6.5, (hi || 28) + 1, (hi || 28) + 9, .5, M.metal, 4);
        rbox(-6, (hi || 28) + 8, -7.4, 6, (hi || 28) + 13, -5.8, 1, M.sofa, 30);
      }
      /* a drafting table, `len` long, a seat every 2 ft 6 in: a green lino top on galvanised trestles, a plan chest of drawers under
         each end, the sitters on its south side (local -z) */
      function table(len) {
        piece('drafting-table', 'box');
        box(-len / 2, 35, -21, len / 2, 36.2, 21, M.c1, 30);
        box(-len / 2 + 3, 36.2, -18, len / 2 - 3, 36.4, 18, M.accent, 30);
        box(-len / 2, 33.6, -21, len / 2, 35, 21, M.metal, 30);
        box(-len / 2 - .3, 34.8, -21.3, len / 2 + .3, 36.6, -20.9, M.brushed, 30);  // a brass edge along the front
        box(-len / 2, 36.4, 20, len / 2, 38.4, 21, M.brushed, 30);                // a brass straight-edge rail at the back
        [-len / 2 + 2, -len / 4, -1, len / 4, len / 2 - 4].forEach(function (x) {
          box(x, 0, -19, x + 2, 33.6, -17, M.metal, 60); box(x, 0, 17, x + 2, 33.6, 19, M.metal, 60);
          box(x, 6, -18, x + 2, 8, 18, M.metal, 60);
        });
        [[-len / 2 + 6, -len / 2 + 52], [len / 2 - 52, len / 2 - 6]].forEach(function (q) {
          box(q[0], 8, -18, q[1], 30, 18, M.joinery, 30);
          for (var i = 0; i < 5; i++) { box(q[0] + .3, 8.6 + i * 4.3, 18, q[1] - .3, 12.4 + i * 4.3, 18.4, M.joinery, 60); box((q[0] + q[1]) / 2 - 5, 10.6 + i * 4.3, 18.4, (q[0] + q[1]) / 2 + 5, 11.2 + i * 4.3, 19, M.metal, 60); }
        });
        var nS = Math.round(len / 30);
        for (var i = 0; i < nS; i++) {
          var x = -len / 2 + 15 + i * 30;
          piece('table-things', 'none');
          box(x - 12, 36.4, -12, x + 12, 36.6, 6, M.linen, 60);                     // a drawing on the board
          plane([x - 10, 36.62, -10], [20, 0, 0], [0, 0, 4], M.black, 60);
          piece('table-things', 'none');
          if (i % 2 === 0) { box(x + 2, 36.4, 4, x + 16, 36.9, 14, M.metal, 60); put(x + 9, 4, 0, -1, function () { nest(frameOf([0, 36.9, 0], [1, 0, 0], [0, .96, .28], [0, -.28, .96]), function () { box(-7, 0, -.4, 7, 9, 0, M.metal, 60); plane([6.4, .6, -.42], [-12.8, 0, 0], [0, 7.8, 0], M.screen, 60); }); }); }
          else tube(function (s) { return [x + 4 + 10 * s, 36.8, -14 + 2 * s]; }, .2, 2, 4, M.black);
          piece('stool', 'round'); put(x, -34, 0, 1, function () { stool(); });
        }
        /* a brass desk lamp on every other seat */
        piece('table-things', 'none');
        for (var li = 0; li < nS; li += 2) (function (i) {
          var x = -len / 2 + 30 + i * 30;
          lathe(x, 14, [[0, 36.4], [3, 36.4], [3, 37.2], [.4, 37.6]], 12, M.brushed, { step: 99 });
          tube(function (s) { return [x, 37.4 + 16 * s, 14 - 4 * s]; }, .3, 2, 5, M.brushed);
          tube(function (s) { return [x, 53.4 - 3 * s, 10 - 10 * s]; }, .3, 2, 5, M.brushed);
          lathe(x, 0, [[1, 52], [4.4, 46.4], [4.2, 46.2], [.6, 51.6]], 14, M.brushed, { step: 99 });
          lathe(x, 0, [[0, 46.8], [3.9, 46.8], [0, 46.6]], 12, M.glass, { step: 99 });
          glow(x, 40, 0, 22, .05);
        })(li);
      }
      /* the saw-tooth roof: over each tooth a vertical north-facing glazed face, a roof sloping down to the south */
      function roof() {
        inGroup('ceil', function () {
          TEETH.forEach(function (z0) {
            var z1 = z0 + PITCH;
            plane([0, H + RISE, z0], [W, 0, 0], [0, -RISE, PITCH], M.paint, 12);
            [[0, 1], [W, -1]].forEach(function (e) {
              surf([0, .5, 1], [0, 1], function (s, t) { return [e[0], H + RISE * (1 - s) * t, z0 + PITCH * s]; }, M.paint, { n: function () { return [e[1], 0, 0]; } });
            });
            plane([0, H, z0 - 3], [W, 0, 0], [0, RISE, 0], M.daylight, 12);
            plane([0, H + RISE, z0 - 3], [W, 0, 0], [0, 0, 3], M.paint, 60);
            plane([0, H, z0], [0, 0, -3], [W, 0, 0], M.paint, 60);
          });
        });
        group('furn');
        piece('roof-glazing', 'none');
        TEETH.forEach(function (z0) {
          K.inGroup('clear', function () { plane([0, H + 1, z0 - 1], [W, 0, 0], [0, RISE - 2, 0], M.clear, 30); });
          for (var x = 0; x <= W; x += 48) box(x - .8, H, z0 - 1.6, x + .8, H + RISE, z0 - .4, M.trim, 60);
          box(0, H, z0 - 1.8, W, H + 1.4, z0 - .2, M.trim, 60);
          box(0, H + RISE - 1.4, z0 - 1.8, W, H + RISE, z0 - .2, M.trim, 60);
        });
        /* dark bronze steel trusses across the room every 10 ft, following the teeth */
        piece('trusses', 'none');
        for (var x = 60; x < W; x += 120) {
          box(x - 1.4, H - 12, 0, x + 1.4, H - 9.4, L, M.trim, 30);
          TEETH.forEach(function (z0) {
            box(x - 1.4, H - 9.4, z0 + .2, x + 1.4, H + RISE, z0 + 2.6, M.trim, 60);
            tube(function (s) { return [x, H + RISE - 1.2 - (RISE - 1.2) * s, z0 + 1.4 + (PITCH - 1.4) * s]; }, 1.3, 1, 4, M.trim);
            tube(function (s) { return [x, H - 10.4 + (RISE + 8) * s * .5, z0 + 2.6 + 58 * s]; }, .8, 1, 4, M.trim);
            tube(function (s) { return [x, H - 10.4 + 24 * s, z0 + 60 + 56 * s]; }, .8, 1, 4, M.trim);
          });
        }
        /* long white tubes slung under the trusses */
        piece('tube-lights', 'none');
        TEETH.forEach(function (z0) {
          [z0 + 40, z0 + 84].forEach(function (z) {
            if (z < CZ + 6) return;
            tube(function (s) { return [lerp(24, W - 24, s), 98, z]; }, 1.3, 24, 8, M.glass);
            [24, W - 24].forEach(function (x) { lathe(x, z, [[0, 96], [1.6, 96], [1.6, 100], [0, 100]], 8, M.metal, { step: 99 }); });
            for (var x = 60; x < W; x += 120) K.rodY(x, z, 99.3, H - 12, .08, M.metal, 3);
            for (var gx = 80; gx < W; gx += 140) glow(gx, 92, z, 44, .05);
          });
        });
      }
      return {
        bands: null, cabinGlass: 'steel', frameM: M.trim, windows: function () { windows('roller', 84); },
        A: function () {
          /* the pin-up wall over plan chests, the length of the north wall between the cabins */
          piece('plan-chests', 'box');
          box(138, 0, 0, 444, 3, 28, M.black, 30);
          for (var u = 138; u < 444; u += 51) for (var i = 0; i < 6; i++) {
            box(u + .2, 3 + i * 5.4 + .2, 0, u + 50.8, 3 + (i + 1) * 5.4 - .2, 28, M.joinery, 60);
            box(u + 20, 5.2 + i * 5.4, 28, u + 31, 5.8 + i * 5.4, 28.6, M.metal, 60);
          }
          box(138, 35.4, 0, 444, 36.8, 30, M.accent, 30);
          piece('pin-up', 'none');
          box(138, 44, 0, 444, 100, 1.2, M.cane, 30);
          box(138, 100, 0, 444, 101.6, 2.4, M.metal, 30); box(138, 42.4, 0, 444, 44, 2.4, M.metal, 30);
          K.reseed(77);
          for (var x = 144; x < 434;) {
            var w = 14 + K.rnd() * 18, h = 10 + K.rnd() * 16, y = 48 + K.rnd() * (46 - h);
            K.picture(x, y, x + w, y + h, Math.floor(K.rnd() * 3), null, 0);
            x += w + 3 + K.rnd() * 6;
          }
          box(400, 37, 4, 440, 50, 26, M.trim, 60);                                   // the plotter on the chests
          box(402, 50, 6, 438, 51, 24, M.black, 60);
        },
        furnish: function () {
          /* three drafting tables 30 ft long, twelve seats each, under the bands of sun from the roof */
          [167, 265, 363].forEach(function (z) { put(360, z, 0, 1, function () { table(360); }); BX.push([[180, 0, z - 21], [540, 36, z + 21]]); for (var x = 195; x < 540; x += 60) foot(x, z - 34, 10, .3); });
          /* a long runner between the first two tables, big planters at the ends of the aisles */
          piece('rug', 'rug'); box(188, 0, 194, 532, .35, 220, M.rug, 8, 'y');
          [[150, 440, 61], [600, 440, 62], [150, 110, 63]].forEach(function (q, i) {
            piece('planter', 'round');
            lathe(q[0], q[1], [[0, 0], [12, 0], [14, 4], [14.6, 24], [13.4, 25], [0, 25]], 32, M.stone, { step: 3 });
            if (i === 1) K.palm(q[0], q[1], 12, 25, 90, 10, q[2], M.stone); else K.bush(q[0], q[1], 25, 12, 0, 44, 16, q[2], M.stone);
          });
          piece('lockers', 'box');
          [167, 265, 363].forEach(function (z) {
            box(74, 0, z - 21, 92, 3, z + 21, M.black, 30);
            for (var i = 0; i < 3; i++) { box(74, 3, z - 21 + i * 14 + .2, 92, 42, z - 7 + i * 14 - .2, M.metal, 30); for (var k = 0; k < 5; k++) box(73.6, 30 + k * 1.2, z - 18 + i * 14, 74, 30.6 + k * 1.2, z - 10 + i * 14, M.black, 60); }
          });
          /* the model bench on the east wall: a galvanised frame, a ply top with cutting mats, a steel sink */
          piece('model-bench', 'box');
          box(690, 35, 196, 720, 36.6, 316, M.wood, 30);
          [198, 254, 312].forEach(function (z) { box(694, 0, z - 1, 696, 35, z + 1, M.metal, 60); box(716, 0, z - 1, 718, 35, z + 1, M.metal, 60); });
          box(692, 8, 198, 718, 9.4, 314, M.metal, 30);
          box(694, 36.6, 204, 716, 36.8, 236, M.accent, 60); box(694, 36.6, 240, 716, 36.8, 262, M.accent, 60);
          box(694, 28, 278, 716, 36.7, 310, M.metal, 30); box(696, 29, 280, 714, 36.8, 308, M.black, 60);
          K.rodY(718, 294, 36.6, 50, .6, M.metal, 6); tube(function (s) { return [718 - 10 * s, 50 + 2 * Math.sin(s * PI), 294]; }, .6, 6, 6, M.metal);
          box(708, 60, 196, 720, 61.4, 316, M.wood, 30);
          [[700, 214, 6], [704, 222, 9], [698, 250, 5]].forEach(function (q) { box(q[0] - q[2] / 2, 36.8, q[1] - q[2] / 2, q[0] + q[2] / 2, 36.8 + q[2], q[1] + q[2] / 2, M.trim, 60); });
          piece('stool', 'round'); put(672, 230, 1, 0, function () { stool(); });
          /* two phone booths on the east wall: a white steel frame, frosted glass */
          piece('booth', 'box');
          [340, 392].forEach(function (z) {
            box(672, 0, z, 720, 2, z + 48, M.trim, 30);
            box(672, 2, z, 674, 94, z + 2, M.trim, 60); box(672, 2, z + 46, 674, 94, z + 48, M.trim, 60);
            box(672, 92, z, 720, 94, z + 48, M.trim, 30);
            box(674, 2, z + 47, 720, 92, z + 48, M.paint, 30);
            K.inGroup('clear', function () { plane([673, 4, z + 2], [0, 0, 44], [0, 86, 0], M.frost, 30); });
            box(686, 40, z + 2, 718, 41.4, z + 46, M.wood, 30);
            put(698, z + 24, -1, 0, function () { stool(26); });
            lathe(706, z + 24, [[0, 91.8], [6, 91.8], [6, 91.4], [0, 91.4]], 12, M.glass, { step: 99 });
          });
          /* the collaboration bay: a galvanised standing table with a green top, a canvas sofa, a pin-up board */
          piece('standing-table', 'box');
          box(590, 40, 122, 682, 41.4, 154, M.accent, 30);
          box(590, 38.6, 122, 682, 40, 154, M.metal, 30);
          [[594, 126], [678, 126], [594, 150], [678, 150]].forEach(function (q) { box(q[0] - 1, 0, q[1] - 1, q[0] + 1, 38.6, q[1] + 1, M.metal, 60); });
          box(594, 10, 125, 678, 11.4, 151, M.metal, 30);
          [606, 640, 668].forEach(function (x, i) { K.laptop(x, 132 + (i % 2) * 10, 41.4, i % 2 ? PI : 0); });
          piece('sofa', 'box');
          box(684, 0, 18, 718, 2, 110, M.metal, 30);
          [[684, 18], [716, 18], [684, 108], [716, 108]].forEach(function (q) { box(q[0], 2, q[1], q[0] + 2, 14, q[1] + 2, M.metal, 60); });
          rbox(684, 14, 18, 718, 21, 110, 1.6, M.linen, 30);
          rbox(710, 21, 18, 718, 38, 110, 1.6, M.linen, 30);
          rbox(700, 21, 30, 709, 32, 48, 2.4, M.accent, 30);
          piece('sofa-table', 'round'); lathe(654, 64, [[0, 0], [1.4, 0], [1.4, 15], [13, 15], [13, 16.2], [0, 16.2]], 20, M.metal, { step: 99 });
          piece('whiteboard', 'box'); put(604, 52, 1, .3, function () { whiteboard(M.metal); });
          [[0, 132], [450, 576]].forEach(function (c, ci) {
            var mx = (c[0] + c[1]) / 2;
            piece('cabin-desk', 'box'); put(mx, 46, 0, 1, function () {
              box(-30, 35, -15, 30, 36.4, 15, M.accent, 30);
              [-29, 27].forEach(function (x) { box(x, 0, -14, x + 2, 35, 14, M.metal, 60); });
              put(0, 6, 0, -1, function () { screenKit(36.4, 22, {}); });
            });
            piece('stool', 'round'); put(mx, 24, 0, 1, function () { stool(); });
            [-16, 16].forEach(function (dx) { piece('stool', 'round'); put(mx + dx, 84, 0, -1, function () { stool(26); }); });
            piece('credenza', 'box'); box(c[0] + 8, 0, 2, c[0] + 56, 26, 14, M.joinery, 30);
            K.bush(c[1] - 18, 18, 0, 7, 16, 30, 12, 61 + ci, M.pot);
          });
          piece('plant', 'round'); K.bush(704, 462, 0, 9, 20, 44, 14, 68, M.pot);
          pantry(M.joinery, M.accent, function () { stool(29); });
        },
        ceiling: function () {
          /* the cabins keep a flat ceiling of their own */
          inGroup('ceil', function () { [[0, 132], [450, 576]].forEach(function (c) { plane([c[0], H, 0], [c[1] - c[0], 0, 0], [0, 0, CZ], M.paint, 12); }); });
          K.downlights([[66, 63], [513, 63]], H);
          roof();
        }
      };
    })();

    var S = ST[current];

    /* ---------------- walls ---------------- */
    K.walls(spec, function (k) { piece('wall', 'none'); if (k === 'D') entryDoor(S.frameM, M.metal); if (k === 'C') S.windows(); if (S.wall) S.wall(k); piece('wall', 'none'); }, { skirt: {}, cornice: false, bands: S.bands, step: 6 });
    /* what stands against the north and west walls goes with them when they are cut away */
    group('tallA'); K.within(K.wallFrame(WALLS.A), S.A);
    if (S.D) { group('tallD'); K.within(K.wallFrame(WALLS.D), S.D); }

    /* ---------------- floor, the cabins, the furniture ---------------- */
    K.floor(W, L, 6);
    group('furn');
    cabin(0, 132, S.cabinGlass, S.frameM);
    cabin(current === 'newsroom' ? 396 : current === 'birch' ? 432 : 450, current === 'newsroom' ? 522 : current === 'birch' ? 558 : 576, S.cabinGlass, S.frameM);
    group('furn');
    S.furnish();

    /* ---------------- ceiling ---------------- */
    group('furn'); piece('ceiling', 'none');
    S.ceiling();
    var CAM = { newsroom: [[560, 300], [300, 40, 300]], birch: [[430, 158], [190, 46, 64]], studio: [[680, 300], [300, 34, 265]] }[current];
    return { rug: [HUB[0], HUB[1], HUB[0], HUB[1]], glows: glows, entry: CAM[0], look: CAM[1], eye: 52,
      finish: { sun: current === 'studio' ? 0 : .65, sunDir: [-.35, -.7, -.62], ao: .6, lamp: .42, soft: 260, boxes: BX, casters: [], lines: LN, blobs: BL, spots: SP } };
  }

  var BOXES = {
    all: [
      [[.16, .165, .175], [8, SILL, L - 8], [W - 16, 0, 0], [0, WT - SILL, 0], [0, 0, -1]],
      [[.05, .05, .052], [40, H - 4, 40], [W - 80, 0, 0], [0, 0, L - 80], [0, -1, 0]]
    ],
    studio: [[0, 120, 240, 360].map(function (z) { return z; })].map(function () { return null; })
  };
  /* the sun through the south windows (Newsroom, Birch), and through the roof's glazing (Studio) */
  var SUNW = WIN.map(function (w) { return [[1.1, 1.0, .84], [W - w[1] + .5, SILL + .5, L - 6], [w[1] - w[0] - 1, 0, 0], [0, 40, 0], [-.35, -.7, -.62], 80]; });
  BOXES.newsroom = [[[.09, .09, .095], [40, H - 4, 140], [W - 80, 0, 0], [0, 0, 300], [0, -1, 0]]].concat(SUNW);
  BOXES.birch = SUNW;
  BOXES.studio = [0, 120, 240, 360].map(function (z) { return [[.12, .128, .14], [8, H + 2, z + 1], [W - 16, 0, 0], [0, 40, 0], [0, -.5, .86]]; })
    .concat([0, 120, 240].map(function (z) { return [[2.4, 2.15, 1.7], [8, H + 2, z + 1], [W - 16, 0, 0], [0, 40, 0], [.12, -.6, .79], 80]; }));
  var current = STYLES[0];

  var spec = {
    id: 'workspace', name: 'Open-plan workspace', WALLS: WALLS, size: [W, L], H: H, Hc: H, make: make, styles: STYLES,
    openings: WIN.map(function (w) { return { wall: 'C', u: w, kind: 'window', y: [SILL, WT], cols: 3 }; }).concat([{ wall: 'D', u: [L - DOOR[1], L - DOOR[0]], kind: 'door' }]),
    skirt: {},
    tall: { tallA: 'A', tallD: 'D' }, glassCut: { glassA: 'A' },
    through: ['sheer', 'daylight', 'frost'],
    view: {
      exposure: 1.4, balance: [1.0, .99, .975],
      start: { yaw: 200, pitch: 40, mode: 'in' }, centre: [W / 2, 40, L / 2],
      entry: [600, 300], look: [300, 62, 268],
      env: [W / 2, 60, L / 2], rug: [HUB[0], HUB[1], HUB[0], HUB[1]],
      glows: []
    }
  };
  Object.defineProperty(spec, 'emit', { enumerable: true, get: function () { return { daylight: current === 'studio' ? [.55, .6, .68] : [1.6, 1.7, 1.9] }; } });
  Object.defineProperty(spec, 'softboxes', { enumerable: true, get: function () { return BOXES.all.concat(BOXES[current] || []); } });

  spec.ui = {
    tab: 'Workspace', title: 'Open-plan workspace',
    blurb: 'A 40 by 60 ft office floor with windows the full length of the south wall, two glass-fronted cabins, a collaboration bay and a pantry edge, in three looks that each bring their own desks, chairs, lights, ceiling and seat count: 44, 48 or 36.',
    strip: [['joinery', 1.2], ['fabric', 1], ['accent', .9], ['floor', 1], ['paint', .6]],
    parts: [
      { id: 'paint', name: 'Walls', note: 'The paint on the walls and partitions', opts: [
        ['white', 'Soft white', '#f1efea', { paint: '#f1efea' }],
        ['grey', 'Pale grey', '#d9dad7', { paint: '#d9dad7' }],
        ['oat', 'Oat', '#e6dccb', { paint: '#e6dccb' }],
        ['cool', 'Cool white', '#eef1f3', { paint: '#eef1f3' }],
        ['charcoal', 'Charcoal', '#3c3e42', { paint: '#3c3e42' }],
        ['limewash', 'Warm limewash', '#e6dac6', { paint: '#e6dac6' }]
      ] },
      { id: 'floor', name: 'Floor', note: 'Carpet tile, linoleum or microcement', opts: [
        ['charcoal', 'Charcoal carpet tile', ['#3a3d42', '#2e3135'], { floor: '#3a3d42', floorB: '#2e3135', floorKind: 8 }],
        ['oat', 'Oat carpet tile', ['#cdc6b9', '#bdb5a6'], { floor: '#cdc6b9', floorB: '#bdb5a6', floorKind: 8 }],
        ['lino', 'Grey linoleum', ['#c9ccca', '#bcc0be'], { floor: '#c9ccca', floorB: '#bcc0be', floorKind: 9 }],
        ['slate', 'Slate linoleum', ['#4a504e', '#424745'], { floor: '#4a504e', floorB: '#424745', floorKind: 9 }],
        ['micro', 'Pale microcement', ['#dcd6cb', '#cfc8bb'], { floor: '#dcd6cb', floorB: '#cfc8bb', floorKind: 9 }],
        ['oak', 'Oak planks', ['#b38e63', '#987650'], { floor: '#b38e63', floorB: '#987650', floorKind: 1 }],
        ['darkoak', 'Smoked oak planks', ['#5e4332', '#4f3728'], { floor: '#5e4332', floorB: '#4f3728', floorKind: 1 }],
        ['concrete', 'Honed warm concrete', ['#7f7062', '#736558'], { floor: '#7f7062', floorB: '#736558', floorKind: 15 }]
      ] },
      { id: 'joinery', name: 'Desks', note: 'The desk tops, the lockers and the cupboards', opts: [
        ['white', 'White laminate', '#f4f4f2', { joinery: '#f4f4f2' }],
        ['birch', 'Birch ply edge', '#d8c39b', { joinery: '#d8c39b' }],
        ['grey', 'Light grey', '#c9cccb', { joinery: '#c9cccb' }],
        ['black', 'Black laminate', '#2a2b2e', { joinery: '#2a2b2e' }],
        ['oak', 'Oak veneer', '#b58f62', { joinery: '#b58f62' }],
        ['walnut', 'Dark walnut', '#4e3424', { joinery: '#4e3424' }]
      ] },
      { id: 'wood', name: 'Timber', note: 'Birch ply, the shelves and the frames', opts: [
        ['birch', 'Birch ply', '#e3cfa8', { wood: '#e3cfa8', woodGrain: .5 }],
        ['oak', 'Oak', '#b58f62', { wood: '#b58f62', woodGrain: .7 }],
        ['ash', 'White ash', '#ddd0b8', { wood: '#ddd0b8', woodGrain: .5 }],
        ['walnut', 'Walnut', '#6b4a33', { wood: '#6b4a33', woodGrain: .8 }]
      ] },
      { id: 'fabric', name: 'Chairs and screens', note: 'The chair seats and the desk screens', opts: [
        ['charcoal', 'Charcoal', '#3a3c40', { fabric: '#3a3c40' }],
        ['felt', 'Grey felt', '#8d9299', { fabric: '#8d9299' }],
        ['oat', 'Oat', '#cbbd a4'.replace(' ', ''), { fabric: '#cbbda4' }],
        ['blue', 'Slate blue', '#4f6378', { fabric: '#4f6378' }],
        ['green', 'Moss', '#5d6b4c', { fabric: '#5d6b4c' }],
        ['bottle', 'Bottle-green wool', '#2b4535', { fabric: '#2b4535' }]
      ] },
      { id: 'accent', name: 'Accent', note: 'The signal colour: the rail, the drafting tops, a pod lining', opts: [
        ['red', 'Signal red', '#e0452c', { accent: '#e0452c' }],
        ['rust', 'Rust felt', '#b8613a', { accent: '#b8613a' }],
        ['lino', 'Drafting green', '#55705c', { accent: '#55705c' }],
        ['blue', 'Cobalt', '#2f5fa8', { accent: '#2f5fa8' }],
        ['ochre', 'Ochre', '#d39b2a', { accent: '#d39b2a' }],
        ['oxblood', 'Oxblood', '#5a1d1b', { accent: '#5a1d1b' }],
        ['deepgreen', 'Deep drafting green', '#2d4a39', { accent: '#2d4a39' }]
      ] },
      { id: 'fittings', name: 'Metal', note: 'Frames, legs and handles', opts: [
        ['galv', 'Galvanised', '#b9bec1', { metal: [.48, .5, .51], rough: 2.4 }],
        ['black', 'Matt black', '#262626', { metal: [.035, .035, .035], rough: 3.6 }],
        ['steel', 'Brushed steel', '#b8b6b0', { metal: [.50, .50, .49], rough: 2.2 }],
        ['white', 'White powder-coat', '#eeeeec', { metal: [.6, .6, .6], rough: 4 }]
      ] },
      { id: 'light', name: 'Lamp light', note: 'The colour of the lamps', opts: [
        ['cool', 'Cool white', '#eaf2ff', { light: 'sun' }],
        ['neutral', 'Neutral', '#fff0dc', { light: 'neutral' }],
        ['warm', 'Warm', '#f2c98c', { light: 'warm' }]
      ] }
    ],
    looks: [
      { id: 'newsroom', name: 'Newsroom', line: '44 seats: a fluted walnut hub desk with a brass band round a planted well, under two hung rings of light and a black soffit, rows of walnut desks, cognac leather chairs, smoked oak, walnut slats on charcoal walls, stone planters, oxblood accents',
        set: { paint: 'charcoal', floor: 'darkoak', joinery: 'walnut', wood: 'ash', fabric: 'charcoal', accent: 'oxblood', fittings: 'black', light: 'neutral' },
        extra: { trim: '#f4f4f2', linen: '#efede8', ceramic: '#f2f2f0', pot: '#2a2b2e', sofa: '#4a2818', sheen: .5, gloss: .45, stone: '#cfc8bc', vein: '#9a9288', drape: '#9a9ea3', rug: ['#3a2c26', '#5a1d1b', '#b08a5a', 0], feature: '#3a3d42',
          art: ['#e8e2d8', '#5a1d1b', '#3a3d42'], brushed: '#8a6a45', mix: [1.2, .7], night: { day: .02, lamps: 3 }, exposure: 1.05, dayExposure: 1.4 } },
      { id: 'birch', name: 'Birch and felt', line: '48 seats: six benches of eight in birch ply with bottle-green wool screens and chairs, oak floor, warm limewash, a long cognac runner, six tall arched birch phone alcoves lined in bottle-green felt with cognac velvet benches and bronze reading lights, a lounge of cognac velvet armchairs, green and oat felt clouds, cork in the quiet zone',
        set: { paint: 'limewash', floor: 'oak', joinery: 'birch', wood: 'birch', fabric: 'bottle', accent: 'rust', fittings: 'black', light: 'warm' },
        extra: { c2: '#2b4535', c3: '#d6c8ae', brushed: '#8a6a45', trim: '#f1efea', linen: '#d8c9a8', ceramic: '#ece6da', pot: '#d9d1c2', sofa: '#7a3f24', sheen: .9, gloss: 0, stone: '#e6e0d6', vein: '#a59d92', drape: '#4f6a8a', feature: '#c9a13c', featureGrain: 0, cane: '#b07a8c',
          rug: ['#7a3f24', '#4e2a18', '#d6c8ae', 0], art: ['#e6dac6', '#7a3f24', '#2b4535'], mix: [1.3, .62], night: { day: .02, lamps: 2.6 }, exposure: 1.05 } },
      { id: 'studio', name: 'Studio north-light', line: '36 seats: bands of sun from a saw-tooth roof on dark bronze trusses falling across three 30 ft walnut drafting tables inlaid in deep green lino with brass edges and brass lamps, honed warm concrete, a long runner, stone planters, a pin-up wall over plan chests, a model bench with a sink',
        set: { paint: 'limewash', floor: 'concrete', joinery: 'grey', wood: 'birch', fabric: 'charcoal', accent: 'deepgreen', fittings: 'black', light: 'warm' },
        extra: { trim: '#3a3029', brushed: '#a8874e', c1: '#4e3424', stone: '#cfc6b8', vein: '#9a9084', linen: '#efece4', ceramic: '#ecebe6', pot: '#b9bec1', sofa: '#2f3134', drape: '#e9e9e4', cane: '#c8ab84', feature: '#55705c',
          rug: ['#5a3a28', '#3a281c', '#c9a77a', 0], art: ['#f6f6f2', '#2d4a39', '#2f3134'], mix: [1.0, .8, .8], night: { day: .02, lamps: 2.4 }, exposure: .98 } }
    ]
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = spec;
  else (host.Rooms = host.Rooms || {}).workspace = spec;
})(this);
