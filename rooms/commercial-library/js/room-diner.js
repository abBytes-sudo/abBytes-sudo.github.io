/* The diner (18 ft by 30 ft, 10 ft 6 in ceiling, 24 covers): one finished design, "Oxblood line", a roadside diner
   built at luxury level: cream plaster, oxblood leather, walnut, cream marble and brass, the diner's band of stripes
   as a brass inlay with two enamel lines.
   The shopfront and its door on the south wall; four channel-tufted oxblood leather booths of four in walnut under
   the windows on the east wall, an alabaster saucer lamp low over each table; a 16 ft brass-edged marble counter with
   eight fixed bronze stools down the west wall, a stainless back bar behind it and, above that, the kitchen pass
   framed in bronze: a lit recess with a steel shelf, two heat lamps, an order wheel and a bell, a long painted
   abstract over it in a slim black frame. A band of brass
   inlay with two enamel lines runs round the room and ends on the booth wall in a blank lit arrow pointing down the room.
   A dropped soffit over the counter, its underside one lit panel. At the north end the swing door to the
   kitchen with a round window, a coat rail and a large mirror of smoky bronze glass in a slim brass frame. Cream marble with a walnut line along the counter.
   Every piece of furniture is this room's own. No lettering anywhere.
   After any change here run:  node tools/overlap.js diner  then  node tools/bake.js diner 600 stripe
   World: x west to east, z from the kitchen wall (0) to the shopfront. */
(function (host) {
  'use strict';
  var PI = Math.PI;
  var W = 216, L = 360, H = 126;
  var STYLES = ['stripe'];
  var WALLS = {
    A: { len: W, o: [0, 0, 0], U: [1, 0, 0], N: [0, 0, 1] },          // the kitchen wall
    B: { len: L, o: [W, 0, 0], U: [0, 0, 1], N: [-1, 0, 0] },         // the booth wall, with the windows (u = z)
    C: { len: W, o: [W, 0, L], U: [-1, 0, 0], N: [0, 0, -1] },        // the shopfront (u = W - x)
    D: { len: L, o: [0, 0, L], U: [0, 0, -1], N: [1, 0, 0] }          // the counter wall (u = L - z)
  };
  var CTR = [60, 252], CX0 = 48, CX1 = 72, CH = 41.6;  // (a 16 ft counter)                  // the counter: its run along z, its staff and guest edges, its height
  var STOOLS = [72, 96, 120, 144, 168, 192, 216, 240], SX = 86;
  var BACK = [50, 262], BD = 20;                                       // the back bar on wall D: its run along z, its depth
  var PASS = [108, 204], PY = [66, 90];                                // the pass: its run along z, its bottom and top
  var BOOTHS = [43, 123, 203, 283], BL = 48;                           // the booths: their middles along z, the bench length
  var WINS = BOOTHS.map(function (c) { return [c - 22, c + 22]; }), WY = [66, 108];
  var STRIPE = [46, 60];                                               // the band: brass, two enamel lines, brass
  var SHOP = [8, 208], DOOR = [116, 152], KITCHEN = [8, 44];
  var SOFFIT = { x: 80, z: [50, 262], y: H - 14 };
  var MIR = [62, 170, 68, 120, 1.8];                                   // the mirror on the kitchen wall: x0, x1, y0, y1, its face

  function make(K) {
    var M = K.M, box = K.box, rbox = K.rbox, tube = K.tube, lathe = K.lathe, plane = K.plane, surf = K.surf, piece = K.piece, group = K.group, put = K.put, inGroup = K.inGroup, lerp = K.lerp;
    var glows = [];
    K.finer({ seg: 24 });                                              // chamfered edges, smoother turned pieces
    var glow = function (x, y, z, r, k, tag) { glows.push([x, y, z, r, k, tag || null]); };
    /* the finish (js/view.js, as in the home rooms) */
    var SP = [], LN = [], BLB = [], BX = [];
    var spot = function (x, y, z, k, co, ci) { SP.push([x, y, z, k, co === undefined ? .6 : co, ci === undefined ? .88 : ci, 0]); };
    var line = function (a, b, k) { LN.push(a.concat(b, [k])); };
    var foot = function (x, z, r, k) { BLB.push([x, z, r, k || .35]); };
    /* a flat disc on a wall (wall axes), facing the room */
    var plate = function (u, y, d, r, m, seg) { surf(K.range(seg || 24), [0, 1], function (s, t) { var a = 2 * PI * s; return [u + r * t * Math.cos(a), y + r * t * Math.sin(a), d]; }, m, { out: function () { return [0, 0, 1]; } }); };
    var ring = function (u, y, d, r, th, m) { tube(function (s) { var a = 2 * PI * s; return [u + r * Math.cos(a), y + r * Math.sin(a), d]; }, th, 28, 6, m); };

    /* ================= the booths ================= */
    /* a booth bench (own frame: along x from 0 to len, the seat's front at z = 0, the back at -d): a brown base,
       an oxblood leather seat, a high back in vertical channels, walnut piping, a brass hook at the open end */
    function bench(len) {
      var d = 24, sh = 18, bh = 46, n = 7, cw = (len - 2) / n;
      rbox(0, 0, -d, len, 4, -2, .4, M.black, 8);
      rbox(0, 4, -d, len, 13, -.6, .6, M.joinery, 8);
      K.soft(0, 13, -d + 5, len, sh, 0, 2, M.sofa, { crown: .35 });
      tube(function (s) { return [lerp(.6, len - .6, s), sh - .4, .2]; }, .5, 4, 5, M.joinery);
      rbox(0, 13, -d, len, bh, -d + 3, .5, M.joinery, 8);                                         // the back's shell
      for (var i = 0; i < n; i++) K.soft(1 + i * cw + .2, sh, -d + 3, 1 + (i + 1) * cw - .2, bh - 3, -d + 7.5, 1.8, M.sofa, { crown: .45 });
      rbox(0, bh - 3, -d, len, bh, -d + 8, 1.2, M.joinery, 8);                                    // the cap, piped in brown
      tube(function (s) { return [lerp(.6, len - .6, s), bh - .2, -d + 7.8]; }, .5, 4, 5, M.joinery);
      tube(function (s) { return [.2 - 2.2 * Math.sin(PI * .5 * s), bh - 8 - 3 * s, -d + 5]; }, .32, 4, 5, M.metal);   // the coat hook
    }
    /* a marble table with a brass edge on one bronze post */
    function boothTable(cx, cz, w, d) {
      lathe(cx, cz, [[0, 0], [9, 0], [9, .8], [1.4, 1.6], [1.4, 27.8], [0, 27.8]], 18, M.metal, { step: 99 });
      box(cx - 6, 26.6, cz - 6, cx + 6, 28, cz + 6, M.metal, 12);
      rbox(cx - w / 2, 28, cz - d / 2, cx + w / 2, 29.4, cz + d / 2, .3, M.stone, 8);
      rbox(cx - w / 2 - .3, 27.6, cz - d / 2 - .3, cx + w / 2 + .3, 29.6, cz + d / 2 + .3, .9, M.metal, 8);
      rbox(cx - w / 2 + .1, 29.6, cz - d / 2 + .1, cx + w / 2 - .1, 29.65, cz + d / 2 - .1, .1, M.stone, 8);
    }
    /* what stands on a table: a napkin box, two sauce bottles, a sugar pourer; the cover at each place */
    function caddy(x, z, y) {
      rbox(x - 2.4, y, z - 1.6, x + 2.4, y + 4, z + 1.6, .2, M.metal, 8);
      box(x - 2, y + 3.6, z - 1.2, x + 2, y + 4.6, z + 1.2, M.linen, 30);
      [-.4, 2.2].forEach(function (dz) { lathe(x + 4.2, z + dz, [[0, y], [.9, y], [1, y + 2.6], [.8, y + 3.4], [.3, y + 3.8], [0, y + 3.9]], 16, M.metal, { step: 99 }); });   // a pair of brass shakers
      inGroup('clear', function () { lathe(x - 4.4, z + .4, [[0, y], [1.5, y], [1.6, y + 4], [1.2, y + 4.4], [0, y + 4.4]], 12, M.clear, { step: 99 }); });
      lathe(x - 4.4, z + .4, [[0, y + 4.4], [1.25, y + 4.4], [.6, y + 6], [0, y + 6.2]], 12, M.metal, { step: 99 });
      lathe(x - 4.4, z + .4, [[0, y + .2], [1.35, y + .2], [1.35, y + 2.6], [0, y + 2.6]], 12, M.linen, { step: 99 });
    }
    function place(x, z, y, ox, oz) {                                  // a plate, a mug, a folded napkin with a knife and fork; (ox, oz) out to the diner
      K.disc(x, z, y, 4.8, .35, M.ceramic, 16);
      lathe(x + oz * 6.5 - ox * 3, z - ox * 6.5 - oz * 3, [[0, y], [1.6, y], [1.7, y + 3.2], [1.4, y + 3.3], [0, y + .6]], 12, M.ceramic, { step: 99 });
      rbox(x - oz * 7 - 1.2, y, z + ox * 7 - 3, x - oz * 7 + 1.2, y + .5, z + ox * 7 + 3, .2, M.linen, 8);
    }
    function booth(c) {
      var tx = W - 2 - BL / 2;
      piece('booth-seat'); K.nest(K.frameOf([W - 2, 0, c - 15], [-1, 0, 0], [0, 1, 0], [0, 0, 1]), function () { bench(BL); });
      piece('booth-seat'); K.nest(K.frameOf([W - 2 - BL, 0, c + 15], [1, 0, 0], [0, 1, 0], [0, 0, -1]), function () { bench(BL); });
      piece('table'); boothTable(tx, c, 40, 24); foot(tx, c, 12);
      BX.push([[W - 2 - BL, 0, c - 39], [W - 2, 46, c - 15]], [[W - 2 - BL, 0, c + 15], [W - 2, 46, c + 39]]);
      piece('table-things', 'none');
      caddy(W - 9, c, 29.65);
      [-10, 10].forEach(function (dx) { place(tx - 4 + dx, c - 7, 29.65, 0, -1); place(tx - 4 + dx, c + 7, 29.65, 0, 1); });
    }
    /* an alabaster saucer lamp on a brass cap, low over a booth table */
    function saucer(x, z, y) {
      K.rodY(x, z, y + 3.6, H, .15, M.black, 4);
      lathe(x, z, [[.8, y + 3.6], [1.2, y + 3.2], [9, y + .8], [10.5, y], [10.2, y - .2], [8.6, y + .4], [0, y + .5]].reverse(), 40, M.onyx, { step: 99 });   // alabaster
      lathe(x, z, [[0, y + 3.6], [1.4, y + 3.6], [1.4, y + 4.6], [0, y + 4.8]], 16, M.metal, { step: 99 });
      lathe(x, z, [[0, y + .55], [8.4, y + .55], [8.4, y + .6], [0, y + .62]], 20, M.shade, { step: 99 });
      glow(x, y - 2, z, 14, .14); spot(x, y - .5, z, 700, .5, .85);
    }

    /* ================= the counter ================= */
    function counter() {
      var z0 = CTR[0], z1 = CTR[1];
      piece('counter'); BX.push([[CX0, 0, z0], [CX1, CH, z1]]);
      box(CX0 + 1, 0, z0 + 1, CX1 - 2, 4, z1 - 1, M.black, 60, 'y');
      box(CX0, 4, z0, CX1, CH - 1.6, z1, M.joinery, 12);
      /* the three stripes repeated on its front and on its end */
      [[33, 34, M.metal], [29.5, 32, M.feature], [26.5, 29, M.accent], [24.5, 25.5, M.metal]].forEach(function (q) {
        plane([CX1 + .05, q[0], z1], [0, 0, z0 - z1], [0, q[1] - q[0], 0], q[2], 12);
        plane([CX0, q[0], z1 + .05], [CX1 - CX0, 0, 0], [0, q[1] - q[0], 0], q[2], 12);
      });
      rbox(CX0 - 1, CH - 1.6, z0 - 1, CX1 + 2.6, CH, z1 + 1, .3, M.stone, 8);
      tube(function (s) { return [CX1 + 2.6, CH - .8, lerp(z0 - 1, z1 + 1, s)]; }, .85, 8, 8, M.metal);
      tube(function (s) { return [lerp(CX0 - 1, CX1 + 2.6, s), CH - .8, z1 + 1]; }, .85, 2, 8, M.metal);
      plane([CX1 + .2, CH - 1.7, z1 - 2], [0, 0, z0 - z1 + 4], [2, 0, 0], M.led, 30);                  // a warm line under the top's lip
      line([CX1 + 5, CH - 5, z0 + 4], [CX1 + 5, CH - 5, z1 - 4], 18);
      /* the brass foot rail on brackets */
      piece('foot-rail', 'none');
      K.rodZ(CX1 + 7, 8, z0 + 4, z1 - 4, .75, M.metal, 8);
      for (var z = z0 + 10; z < z1; z += 45) K.rodX(CX1, CX1 + 7, 8, z, .5, M.metal, 6);
      /* the stools: a bronze post on a round foot, an oxblood leather seat with a bronze band */
      STOOLS.forEach(function (z) {
        piece('stool', 'round'); foot(SX, z, 9);
        lathe(SX, z, [[0, 0], [8.5, 0], [8.5, .8], [2, 1.8], [1.6, 2.6], [1.6, 26.4], [3.4, 27.2], [0, 27.4]], 20, M.metal, { step: 99 });
        lathe(SX, z, [[0, 27.2], [7.6, 27.2], [7.8, 28.6], [7.6, 29]], 24, M.metal, { step: 99 });
        lathe(SX, z, [[7.4, 29], [7.6, 30.6], [6.6, 31.8], [0, 32.1]].reverse().concat([[0, 29]]).reverse(), 24, M.sofa, { step: 99 });
      });
      /* what stands on it */
      piece('counter-things', 'none');
      STOOLS.forEach(function (z, i) {
        place(CX1 - 7, z, CH, 1, 0);
        if (i % 2 === 0) caddy(CX0 + 7, z + 12, CH);
      });
      [[CX0 + 10, z0 + 12], [CX0 + 10, z1 - 6]].forEach(function (q, i) {
        lathe(q[0], q[1], [[0, CH], [7.4, CH], [7.6, CH + .6], [1.2, CH + 1.4], [1, CH + 5], [0, CH + 5]], 20, M.metal, { step: 99 });
        lathe(q[0], q[1], [[0, CH + 5], [5.8, CH + 5], [5.8, CH + 9.6], [0, CH + 9.6]], 24, i ? M.accent : M.linen, { step: 99 });
        lathe(q[0], q[1], [[0, CH + 9.6], [5.6, CH + 9.6], [5.4, CH + 10.6], [0, CH + 10.8]], 24, M.ceramic, { step: 99 });
        inGroup('clear', function () { lathe(q[0], q[1], [[7, CH + 5.2], [7, CH + 10], [6, CH + 13.5], [3.4, CH + 15.6], [0, CH + 16.2]], 24, M.clear, { step: 99 }); });
        K.orb(q[0], CH + 16.6, q[1], .8, M.metal, 8);
      });
    }

    /* ================= the back bar, the pass, the board (on wall D, built here against it) ================= */
    function backWall() {
      var u0 = L - BACK[1], u1 = L - BACK[0], p0 = L - PASS[1], p1 = L - PASS[0];
      /* the stainless back bar: doors below, a steel top */
      box(u0, 0, 0, u1, 4, BD - 2, M.black, 60, 'y');
      box(u0, 4, 0, u1, 35, BD, M.metal, 12);
      for (var u = u0 + 2; u < u1 - 20; u += 26) rbox(u, 7, BD, u + 24, 32, BD + .4, .3, M.metal, 12);
      rbox(u0 - 1, 35, 0, u1 + 1, 36.4, BD + 1, .3, M.metal, 12);
      /* the pass: a lit recess with a steel surround, a shelf, two heat lamps, the order wheel and a bell */
      box(p0 - 4, PY[0] - 4, 0, p1 + 4, PY[0], 3.4, M.metal, 12);
      box(p0 - 4, PY[1], 0, p1 + 4, PY[1] + 4, 3.4, M.metal, 12);
      [[p0 - 4, p0], [p1, p1 + 4]].forEach(function (q) { box(q[0], PY[0], 0, q[1], PY[1], 3.4, M.metal, 12); });
      plane([p0, PY[0], .3], [p1 - p0, 0, 0], [0, PY[1] - PY[0], 0], M.ceramic, 4);                        // the kitchen's white tile
      plane([p0 + 1, PY[1] - .1, 1.2], [p1 - p0 - 2, 0, 0], [0, 0, 1.6], M.led, 30);
      rbox(p0 - 6, PY[0] - 1.2, 0, p1 + 6, PY[0], 13, .2, M.metal, 12);
      [p0 + 22, p1 - 22].forEach(function (c) {
        K.rodY(c, 6, PY[1] - 8, PY[1], .25, M.metal, 4);
        lathe(c, 6, [[4.4, PY[1] - 15], [4, PY[1] - 14.6], [1.2, PY[1] - 9], [0, PY[1] - 8.8]].reverse(), 18, M.metal, { step: 99 });
        K.orb(c, PY[1] - 13.6, 6, 1.4, M.bulb, 8);
        glow(c, PY[1] - 14, 7, 9, .14, 'D'); spot(7, PY[1] - 15, L - c, 300, .5, .85); line([4, PY[1] - 3, L - c - 20], [4, PY[1] - 3, L - c + 20], 10);
        for (var k = 0; k < 2; k++) K.disc(c - 8 + k * 16, 7, PY[0] + .2, 5, .35, M.ceramic, 16);
        for (k = 0; k < 2; k++) lathe(c - 8 + k * 16, 7, [[0, PY[0] + .55], [3, PY[0] + .55], [2.4, PY[0] + 1.8], [0, PY[0] + 2.2]], 12, k ? M.accent : M.joinery, { step: 99 });
      });
      lathe((p0 + p1) / 2, 6, [[0, PY[0]], [1.8, PY[0]], [1.8, PY[0] + .4], [1.4, PY[0] + 1.6], [.4, PY[0] + 2.6], [0, PY[0] + 2.8]], 14, M.metal, { step: 99 });  // the bell
      /* the order wheel: a steel disc with clips and paper slips */
      var wu = (p0 + p1) / 2, wy = PY[1] - 7;
      K.rodZ(wu, PY[1], 1, 5, .3, M.metal, 4);
      lathe(wu, 5, [[0, wy - .5], [6, wy - .5], [6, wy], [0, wy]], 24, M.metal, { step: 99 });
      for (var k = 0; k < 10; k++) { var a = k * PI / 5; box(wu + 6.2 * Math.cos(a) - .9, wy - 3.6, 5 + 6.2 * Math.sin(a) - .05, wu + 6.2 * Math.cos(a) + .9, wy - .5, 5 + 6.2 * Math.sin(a) + .05, M.linen, 30); }
      /* over the pass a long painted abstract in a slim black frame: flat blocks of oxblood, cream and ochre
         (the plain painted kind, its third composition) */
      var b0 = p0 - 4, b1 = p1 + 4, by0 = PY[1] + 5, by1 = SOFFIT.y - 2;
      K.picture(b0, by0, b1, by1, Math.round((b1 - b0) / (by1 - by0) * 10) * 10 + 2, M.black);
      /* coffee urns and stacked cups on the back bar */
      [L - 90, L - 226].forEach(function (u) {
        lathe(u, 10, [[0, 36.4], [6, 36.4], [6, 37.4], [5, 38.4], [5.4, 54], [4.6, 56], [1.4, 57.4], [1.4, 59], [0, 59]], 20, M.metal, { step: 99 });
        K.rodZ(u, 42, 15, 18.5, .5, M.black, 6);
        lathe(u, 10, [[0, 59], [2.4, 59], [2.2, 60.4], [0, 61]], 12, M.black, { step: 99 });
      });
      for (var j = 0; j < 3; j++) for (k = 0; k < 4; k++) lathe(L - 130 + j * 7, 8, [[0, 36.4 + k * 3.1], [1.6, 36.4 + k * 3.1], [1.8, 39.4 + k * 3.1], [0, 36.8 + k * 3.1]], 12, M.ceramic, { step: 99 });
      for (k = 0; k < 8; k++) K.disc(L - 160, 9, 36.4 + k * .42, 5, .32, M.ceramic, 20);                     // a stack of plates
    }

    /* ================= the band of three stripes round the room, and the arrow it ends in ================= */
    var STR = [[46, 47.2, M.metal], [49, 52.5, M.feature], [54, 57.5, M.accent], [58.8, 60, M.metal]];
    function stripes(k, gaps, end) {
      var len = end === undefined ? WALLS[k].len : end, runs = [], u = 0;
      gaps.slice().sort(function (a, b) { return a[0] - b[0]; }).forEach(function (g) { if (g[0] > u) runs.push([u, g[0]]); u = Math.max(u, g[1]); });
      if (len > u) runs.push([u, len]);
      K.within(K.wallFrame(WALLS[k]), function () {
        runs.forEach(function (q) { STR.forEach(function (s) { plane([q[0], s[0], .3], [q[1] - q[0], 0, 0], [0, s[1] - s[0], 0], s[2], 12); }); });
      });
    }
    /* the arrow on the booth wall (wall axes, u = z): a cream lit face in an oxblood enamel box, edged in bulbs, pointing
       down the room toward the kitchen */
    function arrow() {
      var t = 312, h0 = 324, e = 356, y0 = 52, y1 = 80, ym = (y0 + y1) / 2, sy0 = ym - 6, sy1 = ym + 6;
      var outline = [[t, ym], [h0, y1], [h0, sy1], [e, sy1], [e, sy0], [h0, sy0], [h0, y0]];
      /* the face, lit, a little proud of its box */
      var tri = function (p, q, r, d, m) { surf([0, 1], [0, 1], function (s, v) { var a = [lerp(p[0], q[0], s), lerp(p[1], q[1], s)], b = [lerp(p[0], r[0], s), lerp(p[1], r[1], s)]; return [lerp(a[0], b[0], v), lerp(a[1], b[1], v), d]; }, m, { out: function () { return [0, 0, 1]; } }); };
      tri([t, ym], [h0, y1], [h0, y0], 3.6, M.shade);
      plane([h0, sy0, 3.6], [e - h0, 0, 0], [0, sy1 - sy0, 0], M.shade, 8);
      /* its box: the sides in oxblood enamel */
      for (var i = 0; i < outline.length; i++) {
        var p = outline[i], q = outline[(i + 1) % outline.length];
        surf([0, 1], [0, 1], function (s, v) { return [lerp(p[0], q[0], s), lerp(p[1], q[1], s), lerp(0, 3.6, v)]; }, M.feature, { out: function () { return [q[1] - p[1], p[0] - q[0], 0]; } });
      }
      /* the bulbs along its edge */
      for (i = 0; i < outline.length; i++) {
        p = outline[i]; q = outline[(i + 1) % outline.length];
        var n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 4.5));
        for (var k = 0; k < n; k++) K.orb(lerp(p[0], q[0], (k + .5) / n), lerp(p[1], q[1], (k + .5) / n), 3.9, .55, M.bulb, 6);
      }
      glow(W - 4, ym, (t + e) / 2, 26, .1, 'B'); line([W - 6, ym, t + 4], [W - 6, ym, e - 2], 14);
    }

    /* ================= the far end: the kitchen door's round window, a large bronze mirror, a coat rail ================= */
    function farEnd() {
      var dc = (KITCHEN[0] + KITCHEN[1]) / 2;
      ring(dc, 62, 1.9, 5.4, .7, M.metal); plate(dc, 62, 1.75, 5, M.shade);
      glow(dc, 62, 3, 7, .08, 'A');
      rbox(KITCHEN[0] + 2, 30, 1.5, KITCHEN[1] - 2, 38, 1.9, .2, M.metal, 12);                   // a kick plate at hand height
      /* one large antiqued mirror of smoky bronze glass in a slim brass frame, over the booths' end of the room: the
         room's one reflecting mirror */
      var m0 = MIR[0], m1 = MIR[1], my0 = MIR[2], my1 = MIR[3];
      box(m0 - 1.6, my0 - 1.6, 0, m1 + 1.6, my1 + 1.6, .8, M.black, 30);                                    // a dark backing, its edge set back
      [[m0 - 1.2, my0 - 1.2, m0, my1 + 1.2], [m1, my0 - 1.2, m1 + 1.2, my1 + 1.2], [m0, my0 - 1.2, m1, my0], [m0, my1, m1, my1 + 1.2]].forEach(function (q) { rbox(q[0], q[1], .6, q[2], q[3], 2.4, .3, M.metal, 30); });
      inGroup('mirror', function () { plane([m0, my0, MIR[4]], [m1 - m0, 0, 0], [0, my1 - my0, 0], M.mirror, 6); });
      /* the coat rail: a walnut board with brass hooks */
      rbox(176, 62, 0, 208, 66, 1.2, .3, M.joinery, 8);
      for (var u = 181; u < 206; u += 8) tube(function (s) { return [u, 64 - 3 * Math.sin(PI * .8 * s), 1.2 + 3.4 * s]; }, .35, 4, 5, M.metal);
    }

    /* ================= walls ================= */
    var DET = {
      A: function () { K.door(KITCHEN[0], KITCHEN[1], 84); },
      B: function () { WINS.forEach(function (w) { K.windowAt(w[0], w[1], WY[0], WY[1], 2); }); },
      C: function () { K.shopfront(W - SHOP[1], W - SHOP[0], H - 24, { door: [W - DOOR[1], W - DOOR[0]], transom: 88, m: M.joinery, riser: 18, riserM: M.feature }); },
      D: function () { }
    };
    K.walls(spec, function (k) { piece('wall', 'none'); DET[k](); }, { skirt: { A: [[KITCHEN[1] + 3.6, W]], D: [[0, L - BACK[1]]] }, step: 4 });

    /* ================= floor: cream marble, a walnut line along the counter ================= */
    K.floor(W, L, 4);
    inGroup('floor', function () {
      plane([SX + 14, .09, CTR[0] - 8], [0, 0, CTR[1] - CTR[0] + 16], [2.5, 0, 0], M.tile2, 12);
      plane([SX + 14 + 2.5, .09, CTR[1] + 8], [CX0 - SX - 16.5, 0, 0], [0, 0, -2.5], M.tile2, 12);
    });

    /* ================= furniture and fittings ================= */
    group('furn');
    piece('back-bar'); K.within(K.wallFrame(WALLS.D), backWall); BX.push([[0, 0, BACK[0]], [BD, 36, BACK[1]]]);
    piece('stripes', 'none');
    stripes('A', [[KITCHEN[0] - 4, KITCHEN[1] + 4]]);
    stripes('B', [], 310);
    stripes('C', [[W - SHOP[1] - 2, W - SHOP[0] + 2]]);
    stripes('D', [[0, L - CTR[1] - 30]]);
    piece('wood-dado', 'none');
    K.within(K.wallFrame(WALLS.B), function () { plane([0, 0, .25], [L, 0, 0], [0, STRIPE[0], 0], M.wood, 8); });
    piece('arrow', 'none'); K.within(K.wallFrame(WALLS.B), arrow);
    piece('far-end', 'none'); K.within(K.wallFrame(WALLS.A), farEnd);
    BOOTHS.forEach(booth);
    counter();
    piece('plant', 'round'); K.palm(22, 334, 8, 15, 60, 6, 23, M.pot);

    /* ================= ceiling: the lit soffit over the counter, the saucers, a few downlights ================= */
    piece('ceiling', 'none');
    K.flatCeiling(W, L, H, [[128, 80], [128, 190], [128, 300], [40, 320]], []);
    [[128, 80], [128, 190], [128, 300], [40, 320]].forEach(function (p) { glow(p[0], H - .5, p[1], 5, .3, 'ceil'); spot(p[0], H - 1, p[1], 1300); });
    piece('soffit', 'none');
    box(0, SOFFIT.y, SOFFIT.z[0], SOFFIT.x, H, SOFFIT.z[1], M.joinery, 12);            // a walnut soffit
    plane([SOFFIT.x - 8, SOFFIT.y - .05, SOFFIT.z[0] + 3], [0, 0, SOFFIT.z[1] - SOFFIT.z[0] - 6], [2, 0, 0], M.led, 30);   // one fine line of light, not a lit ceiling
    box(SOFFIT.x - 1.4, SOFFIT.y - 1, SOFFIT.z[0], SOFFIT.x, SOFFIT.y, SOFFIT.z[1], M.metal, 30);
    for (var z = SOFFIT.z[0] + 26; z < SOFFIT.z[1]; z += 52) { glow(SOFFIT.x / 2, SOFFIT.y - 2, z, 30, .08); spot(SOFFIT.x / 2, SOFFIT.y - 1, z, 650, .25, .7); }
    piece('saucers', 'none');
    BOOTHS.forEach(function (c) { saucer(W - 2 - BL / 2 - 4, c, 60); });
    return { rug: [W / 2, L / 2, W / 2, L / 2], glows: glows,
      mirror: MIRROR, finish: { art: 7, sun: .62, sunDir: [-1, -.75, .3], ao: .55, lamp: .42, soft: 220, boxes: BX, casters: [], lines: LN, blobs: BLB, spots: SP, nightFill: .04 } };
  }

  var DOORX = (DOOR[0] + DOOR[1]) / 2;
  var MC = [(MIR[0] + MIR[1]) / 2, (MIR[2] + MIR[3]) / 2];
  var MIRROR = { p: [MC[0], MC[1], MIR[4]], n: [0, 0, 1], gap: 6, wall: 'A',
    pts: [[MIR[0], MIR[2], MIR[4]], [MIR[1], MIR[2], MIR[4]], [MIR[0], MIR[3], MIR[4]], [MIR[1], MIR[3], MIR[4]], [MC[0], MC[1], MIR[4]]] };
  var spec = {
    id: 'diner', name: 'Diner', WALLS: WALLS, size: [W, L], H: H, Hc: H, make: make, styles: STYLES,
    openings: WINS.map(function (w) { return { wall: 'B', u: w, kind: 'window', cols: 2, y: WY }; }).concat([
      { wall: 'C', u: [W - SHOP[1], W - DOOR[1]], kind: 'window' }, { wall: 'C', u: [W - DOOR[0], W - SHOP[0]], kind: 'window' },
      { wall: 'C', u: [W - DOOR[1], W - DOOR[0]], kind: 'door' }, { wall: 'A', u: KITCHEN, kind: 'door' }]),
    skirt: {},
    through: ['sheer', 'daylight', 'frost'],
    emit: { daylight: [2.3, 2.4, 2.6] },
    softboxes: [
      [[.4, .41, .44], [SHOP[0], 14, L - 6], [SHOP[1] - SHOP[0], 0, 0], [0, H - 40, 0], [0, 0, -1]],
      [[.22, .225, .24], [W - 7, WY[0], WINS[0][0]], [0, 0, WINS[3][1] - WINS[0][0]], [0, WY[1] - WY[0], 0], [-1, 0, 0]],
      [[.08, .08, .082], [30, H - 3, 30], [W - 60, 0, 0], [0, 0, L - 60], [0, -1, 0]]
    ].concat(WINS.map(function (w) { return [[1.15, 1.06, .9], [W - 7, WY[0] + .5, w[0] + .5], [0, 0, w[1] - w[0] - 1], [0, WY[1] - WY[0] - 1, 0], [-.7, -.62, .3], 60]; })),
    view: {
      exposure: 1.45, balance: [1.0, .985, .965],
      start: { yaw: 214, pitch: 38, mode: 'in' }, eye: 52, centre: [W / 2, 30, L / 2],
      entry: [134, 344], look: [134, 62, 144], mirror: MIRROR,
      env: [W / 2, 60, L / 2], rug: [W / 2, L / 2, W / 2, L / 2],
      glows: []
    }
  };

  /* the page's controls: one design, so `single` hides the lists; the parts hold its finishes, one option each */
  spec.ui = {
    tab: 'Diner', title: 'Diner', single: true,
    blurb: 'An 18 by 30 ft roadside diner for twenty-four, built as a luxury one: oxblood leather booths in walnut under alabaster saucer lamps, a brass-edged marble counter with eight bronze stools, a kitchen pass framed in bronze with heat lamps and an order wheel, and a band of brass inlay with two enamel lines round the room, ending in a lit arrow.',
    strip: [['sofa', 1.2], ['paint', 1], ['accent', .8], ['joinery', .8], ['floor', 1]],
    parts: [
      { id: 'paint', name: 'Walls', note: 'Cream plaster walls and ceiling', opts: [['cream', 'Warm cream plaster', '#e0cfb3', { paint: '#e0cfb3', trim: '#e6d8c0' }]] },
      { id: 'sofa', name: 'Leather', note: 'The booths and the stool seats', opts: [['oxblood', 'Oxblood leather', '#3e1215', { sofa: '#3e1215', sheen: .2, gloss: .5 }]] },
      { id: 'joinery', name: 'Joinery', note: 'The counter front, the booth shells, the piping', opts: [['walnut', 'Walnut', '#4e3324', { joinery: '#4e3324', joineryGrain: .8 }]] },
      { id: 'accent', name: 'Enamel', note: 'The two enamel lines in the brass band', opts: [['enamel', 'Oxblood and umber enamel', ['#4a1518', '#33241a'], { feature: '#4a1518', featureGrain: 0, accent: '#33241a' }]] },
      { id: 'wood', name: 'Walnut', note: 'The walnut dado on the booth side', opts: [['walnut', 'Walnut', '#5c3b26', { wood: '#5c3b26', woodGrain: .9 }]] },
      { id: 'floor', name: 'Floor', note: 'Chequered marble, cream and oxblood, with a walnut line', opts: [['marble', 'Cream and oxblood chequer', ['#d2c1a0', '#2c1012'], { floor: '#d2c1a0', floorB: '#2c1012', floorKind: 6 }]] },
      { id: 'stone', name: 'Tops', note: 'Cream marble with a brass edge', opts: [['marble', 'Cream marble', ['#f1e9da', '#a99476'], { stone: '#f1e9da', vein: '#a99476' }]] },
      { id: 'fittings', name: 'Brass', note: 'Brass and bronze: the edges, the stools, the band, the pass', opts: [['brass', 'Brass and bronze', '#8f7046', { metal: [.42, .32, .19], rough: 2 }]] },
      { id: 'light', name: 'Lamp light', note: 'One warm lamp colour', opts: [['warm', 'Warm', '#ffe2b0', { light: 'warm' }]] }
    ],
    looks: [
      { id: 'stripe', name: 'Oxblood line', line: 'Oxblood leather booths in walnut under alabaster saucers, a brass-edged marble counter with eight bronze stools, a kitchen pass framed in bronze, and a brass band with two enamel lines ending in a lit arrow',
        set: { paint: 'cream', sofa: 'oxblood', joinery: 'walnut', accent: 'enamel', wood: 'walnut', floor: 'marble', stone: 'marble', fittings: 'brass', light: 'warm' },
        extra: { linen: '#f4ede0', ceramic: '#f6f1e6', pot: '#8a4a22', tile2: '#4e3324', onyx: '#efe2c8', mirror: '#685e53', art: ['#e2d0ad', '#4a1315', '#93622c'], shade: '#f8eedc', black: '#1c1714', mix: [1.15, .9, 1], accentLight: 'warm', night: { day: .015, lamps: 1.6, exposure: .95 }, exposure: 1.05 } }
    ]
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = spec;
  else { host.Rooms = host.Rooms || {}; host.Rooms.diner = spec; }
})(this);
