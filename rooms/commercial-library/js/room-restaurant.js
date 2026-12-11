/* The restaurant dining hall (28 ft by 42 ft, 12 ft ceiling, 60 covers), three looks people photograph. The
   shopfront and its double door on the south wall; a long banquette with tables for two on the west wall; six
   tables for four down the middle; three booths under the windows on the east wall; the counter with six seats at
   the north end, the pass to the kitchen and the door to the washrooms beside it; a round table for six by the
   shopfront. In every look the picture is what you see straight ahead from the door.
     columns   Flared columns: four chalk plaster columns down the middle flaring into 8 ft discs on the ceiling,
               green terrazzo, caramel leather on bronze frames, round veined marble tables. No pendants: a ring
               of light at each column's neck lights its flare.
     lantern   Lantern hall: three giant pleated paper drums down the middle under a dark ceiling, a stained
               timber dado, black lacquer chairs with spindle backs, indigo cotton, lattice screens between the booths.
     mural     Mural hall: an ink-blue hall, walls and coffered ceiling, one 30 ft abstract mural in ochre, rust and
               cream along the banquette wall under five brass picture lights, a cognac leather banquette channelled
               in brass-piped panels, marble tables on walnut, a walnut counter topped in marble.
   (The four earlier looks are parked in parked/room-restaurant-four-looks.js; the swing counter, set aside as too
   playful, in parked/room-restaurant-swing-counter.js.)
   All the furniture is this room's own; only the shell and small helpers come from the kit.
   After any change here run:  node tools/overlap.js restaurant  then  node tools/bake.js restaurant 600 <look>
   World: x west to east, z from the counter wall (0) to the shopfront (L). */
(function (host) {
  'use strict';
  var PI = Math.PI;
  var STYLES = ['columns', 'lantern', 'mural'];
  var W = 336, L = 504, H = 144, WT = H - 36;
  var WALLS = {
    A: { len: W, o: [0, 0, 0], U: [1, 0, 0], N: [0, 0, 1] },          // the counter wall
    B: { len: L, o: [W, 0, 0], U: [0, 0, 1], N: [-1, 0, 0] },         // the windows (u = z)
    C: { len: W, o: [W, 0, L], U: [-1, 0, 0], N: [0, 0, -1] },        // the shopfront (u = W - x)
    D: { len: L, o: [0, 0, L], U: [0, 0, -1], N: [1, 0, 0] }          // the banquette wall (u = L - z)
  };
  var P = {
    banq: [72, 432], twos: [102, 162, 222, 282, 342, 402],
    fours: [[132, 156], [132, 252], [132, 348], [221, 156], [221, 252], [221, 348]],
    booths: [182, 264, 346], win: [[154, 210], [236, 292], [318, 374]],
    bar: [84, 252], seats: [98, 126, 154, 182, 210, 238], round: [262, 450], host: [96, 462],
    door: [138, 198], shop: [24, 312], wc: [12, 48], pass: [262, 318]
  };
  var CX = 176.5;                                                      // the centre line, between the two rows of tables
  var COLZ = [108, 204, 300, 396];                                     // the columns, by z
  var LANZ = [156, 252, 348];                                          // the lanterns, by z
  var CTR = { z0: 30, d: 26, h: 40 };                                  // the counter: its back edge, depth, height
  var DOOR = (P.door[0] + P.door[1]) / 2;

  function make(K, style) {
    var M = K.M, box = K.box, rbox = K.rbox, tube = K.tube, lathe = K.lathe, plane = K.plane, surf = K.surf, piece = K.piece, group = K.group, put = K.put, inGroup = K.inGroup, lerp = K.lerp;
    var glows = [];
    var glow = function (x, y, z, r, k, tag) { glows.push([x, y, z, r, k, tag || null]); };
    var S = style === 'lantern' || style === 'mural' ? style : 'columns';
    K.finer({ seg: 24 });                                              // chamfered edges, smoother turned pieces
    /* the finish (js/view.js, as in the home rooms): each lamp a spot, each strip a line, contact shade under
       what stands on the floor, the big blocks for occlusion */
    var SP = [], LN = [], BL = [], BX = [];
    var spot = function (x, y, z, k, co, ci) { SP.push([x, y, z, k, co === undefined ? .6 : co, ci === undefined ? .88 : ci, 0]); };
    var line = function (a, b, k) { LN.push(a.concat(b, [k])); };
    var foot = function (x, z, r, k) { BL.push([x, z, r, k || .35]); };
    K.reseed(S === 'columns' ? 3 : S === 'lantern' ? 5 : 9);

    /* ================= small things on the tables ================= */
    function setting(x, z, ox, oz) {                                   // a plate, a folded napkin, a glass; (ox, oz) out to the diner
      K.disc(x, z, 0, 5, .35, M.ceramic, 16);
      rbox(x + oz * 7 - 1.4, .35, z - ox * 7 - 3, x + oz * 7 + 1.4, .7, z - ox * 7 + 3, .3, M.linen, 8);
      inGroup('clear', function () { K.glassCup(x - oz * 5.5 - ox * 4, z + ox * 5.5 - oz * 4, 0, 4.4, 1.3); });
    }
    function settings(cx, cz, y, list) { K.nest(K.frameOf([0, y, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]), function () { list.forEach(function (q) { setting(cx + q[0], cz + q[1], q[2], q[3]); }); }); }
    /* a small table lamp: a cylinder of light on a dark foot (columns), a paper cube (lantern), a brass lamp with a pleated shade (mural) */
    function tableLamp(x, z, y) {
      if (S === 'columns') { lathe(x, z, [[0, y], [1.8, y], [1.8, y + .6], [0, y + .6]], 12, M.black, { step: 99 }); lathe(x, z, [[0, y + .6], [1.6, y + .6], [1.6, y + 5.6], [0, y + 5.6]], 12, M.shade, { step: 99 }); glow(x, y + 3.5, z, 5, .1); spot(x, y + 6, z, 160, .15, .6); }
      else if (S === 'lantern') { box(x - 2, y, z - 2, x + 2, y + .5, z + 2, M.black, 8); box(x - 1.7, y + .5, z - 1.7, x + 1.7, y + 6, z + 1.7, M.shade, 8); glow(x, y + 3.5, z, 5, .1); spot(x, y + 6.5, z, 160, .15, .6); }
      else {
        lathe(x, z, [[0, y], [1.8, y], [1.8, y + .4], [.35, y + .9], [.35, y + 6.6], [0, y + 6.6]], 20, M.metal, { step: 99 });
        lathe(x, z, [[2.9, y + 6.2], [1.7, y + 9.4]], 24, M.shade, { step: 99 });
        glow(x, y + 7.5, z, 6, .1); spot(x, y + 7, z, 160, .2, .6);
      }
    }

    /* ================= chairs and stools ================= */
    /* (own frame: centred, facing +z, the seat at 18) */
    function chair() {
      if (S === 'columns') {                                            // caramel leather on a thin black frame, a curved back
        [[-8, -7], [8, -7], [-8, 7.5], [8, 7.5]].forEach(function (q) { K.rodY(q[0], q[1], 0, 17, .38, M.metal, 6); });
        K.rodX(-8, 8, 6, 7.5, .28, M.metal, 5); K.rodX(-8, 8, 6, -7, .28, M.metal, 5);
        K.soft(-9.2, 16.4, -8.6, 9.2, 20.4, 9.2, 1.8, M.sofa, { crown: .45 });                    // an upholstered seat
        K.soft(-8.8, 20.4, -9.6, 8.8, 32, -6.4, 1.6, M.sofa, { crown: .4 });                      // an upholstered back
        [-1, 1].forEach(function (sg) { K.rodY(sg * 8, -7.2, 17, 25, .32, M.metal, 6); });
      } else if (S === 'lantern') {                                     // black lacquer, five spindles, an indigo pad
        [[-8, -7.5], [8, -7.5], [-7.5, 7.5], [7.5, 7.5]].forEach(function (q) { box(q[0] - .6, 0, q[1] - .6, q[0] + .6, 17, q[1] + .6, M.black, 12); });
        [-7.5, 7.5].forEach(function (z) { box(-8, 7, z - .4, 8, 7.8, z + .4, M.black, 12); });
        rbox(-9, 17, -8.5, 9, 18.2, 8.5, .4, M.black, 8);
        rbox(-8, 18.2, -7.5, 8, 19.6, 7.5, 1, M.fabric, 8);
        [-1, 1].forEach(function (sg) { box(sg * 8 - .6, 17, -8.1, sg * 8 + .6, 33, -6.9, M.black, 12); });
        box(-8.6, 31, -8.4, 8.6, 33.4, -6.6, M.black, 12);
        for (var k = -2; k <= 2; k++) K.rodY(k * 2.9, -7.5, 18.2, 31, .32, M.black, 5);
      } else {                                                          // walnut, a hoop back, a round saffron velvet pad
        [[-7.5, -7], [7.5, -7], [-7.5, 7], [7.5, 7]].forEach(function (q) { K.legTo(q[0] * .94, q[1] * .94, 17, q[0] * .06, q[1] * .06, .75, M.wood); });
        lathe(0, 0, [[0, 16.6], [9.4, 16.6], [9.6, 17.8], [0, 18]], 24, M.wood, { step: 99 });
        lathe(0, .5, [[0, 18], [8, 18], [8.2, 19.2], [7.2, 20.2], [0, 20.4]], 22, M.accent, { step: 99 });
        tube(function (s) { var a = lerp(-1.25, 1.25, s); return [8.5 * Math.sin(a), 30 - 9 * Math.pow(Math.abs(Math.sin(a)), 3), -7.4 * Math.cos(a)]; }, .55, 18, 6, M.wood);
        [-1, 1].forEach(function (sg) { K.rodY(sg * 8.1, -2.4, 17.8, 21.5, .5, M.wood, 6); });
        K.rodY(0, -7.6, 17.8, 30, .5, M.wood, 6);
      }
    }
    function chairAt(x, z, fx, fz) {                                   // a few degrees off square, so no two sit alike
      var a = (K.rnd() - .5) * .16, c = Math.cos(a), sn = Math.sin(a);
      piece('chair'); put(x, z, fx * c - fz * sn, fx * sn + fz * c, chair); foot(x, z, 11);
    }
    /* a counter seat (own frame: facing +z, toward the counter) */
    function stool() {
      if (S !== 'lantern') {
        lathe(0, 0, [[0, 0], [7, 0], [7, .6], [1, 1.1], [1, 28], [0, 28]], 24, M.metal, { step: 99 });
        tube(function (s) { var a = 2 * PI * s; return [6.6 * Math.cos(a), 9, 6.6 * Math.sin(a)]; }, .35, 24, 6, M.metal);
        [0, 1, 2].forEach(function (k) { var a = k * 2 * PI / 3; tube(function (s) { return [6.6 * s * Math.cos(a), 9, 6.6 * s * Math.sin(a)]; }, .3, 1, 5, M.metal); });
        lathe(0, 0, [[0, 27.6], [8, 27.6], [8.4, 29], [7.6, 30.2], [0, 30.4]], 22, M.sofa, { step: 99 });
      } else {
        lathe(0, 0, [[0, 0], [8, 0], [8, .8], [0, 1]], 18, M.black, { step: 99 });
        [0, 1, 2, 3].forEach(function (k) { var a = PI / 4 + k * PI / 2; K.legTo(7.2 * Math.cos(a), 7.2 * Math.sin(a), 28, -2.4 * Math.cos(a), -2.4 * Math.sin(a), .6, M.black); });
        tube(function (s) { var a = 2 * PI * s; return [6.4 * Math.cos(a), 10, 6.4 * Math.sin(a)]; }, .4, 20, 5, M.black);
        lathe(0, 0, [[0, 27.6], [7.8, 27.6], [7.8, 28.8], [0, 28.8]], 22, M.black, { step: 99 });
        lathe(0, 0, [[0, 28.8], [7.4, 28.8], [7.6, 30], [6.8, 30.8], [0, 31]], 22, M.fabric, { step: 99 });
      }
    }

    /* ================= tables ================= */
    function tableTop(cx, cz, w, d, kind) {
      piece('table', kind === 'six' || S === 'columns' ? 'round' : 'box');
      if (S === 'columns') {                                            // round white stone on one plaster drum
        var r = kind === 'six' ? 28 : kind === 'two' ? 13.5 : kind === 'four' ? 23 : 22;
        lathe(cx, cz, [[0, 0], [r * .45, 0], [r * .45, .6], [r * .38, 1.4], [r * .3, 26], [r * .36, 27.8], [0, 27.8]], 26, M.paint, { step: 99 });
        lathe(cx, cz, [[0, 27.8], [r, 27.8], [r + .3, 28.6], [r, 29.6], [0, 29.6]], 36, M.stone, { step: 99 });
      } else if (S === 'lantern') {                                     // a pale timber top on a black lacquer frame
        if (kind === 'six') {
          lathe(cx, cz, [[0, 0], [12, 0], [12, 1.5], [3.4, 2.4], [3.4, 27.6], [0, 27.6]], 20, M.black, { step: 99 });
          lathe(cx, cz, [[0, 27.6], [w / 2, 27.6], [w / 2, 29.6], [0, 29.6]], 40, M.joinery, { step: 99 });
        } else {
          [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) { var x = cx + q[0] * (w / 2 - 2.5), z = cz + q[1] * (d / 2 - 2.5); box(x - .8, 0, z - .8, x + .8, 27, z + .8, M.black, 12); });
          box(cx - w / 2 + 1.5, 24.5, cz - d / 2 + 1.5, cx + w / 2 - 1.5, 27, cz + d / 2 - 1.5, M.black, 12);
          rbox(cx - w / 2, 27, cz - d / 2, cx + w / 2, 29.6, cz + d / 2, .4, M.joinery, 8);
        }
      } else {                                                          // a white top on a pale oak pedestal with a cross foot
        if (kind === 'six' || kind === 'two') {
          var rr = kind === 'six' ? w / 2 : 14;
          lathe(cx, cz, [[0, 0], [2.4, 0], [2.2, 27.6], [0, 27.6]], 14, M.wood, { step: 99 });
          [0, 1].forEach(function (k) { var a = k * PI / 2; K.nest(K.frameOf([cx, 0, cz], [Math.cos(a), 0, Math.sin(a)], [0, 1, 0], [-Math.sin(a), 0, Math.cos(a)]), function () { rbox(-rr * .6, 0, -1.4, rr * .6, 2.6, 1.4, .8, M.wood, 8); }); });
          lathe(cx, cz, [[0, 27.6], [rr, 27.6], [rr + .3, 28.6], [rr, 29.6], [0, 29.6]], 40, M.stone, { step: 99 });
        } else {
          [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) { K.legTo(cx + q[0] * (w / 2 - 3.5), cz + q[1] * (d / 2 - 3.5), 27.4, q[0] * 1, q[1] * 1, .9, M.wood); });
          rbox(cx - w / 2, 27.4, cz - d / 2, cx + w / 2, 29.6, cz + d / 2, 1, M.stone, 8);
          rbox(cx - w / 2 - .2, 27.2, cz - d / 2 - .2, cx + w / 2 + .2, 27.6, cz + d / 2 + .2, .2, M.metal, 8);
        }
      }
    }
    function two(z) {
      var cx = 44; foot(cx, z, 12);
      tableTop(cx, z, 26, 26, 'two'); chairAt(cx + 27, z, -1, 0);
      piece('table-things', 'none'); settings(cx, z, 29.6, [[-6, 0, -1, 0], [6, 0, 1, 0]]); tableLamp(cx, z + 8.5, 29.6);
    }
    function four(cx, cz) {
      foot(cx, cz, 18);
      tableTop(cx, cz, 44, 30, 'four');
      [-11, 11].forEach(function (dx) { chairAt(cx + dx, cz - 29, 0, 1); chairAt(cx + dx, cz + 29, 0, -1); });
      piece('table-things', 'none');
      settings(cx, cz, 29.6, [[-10, -9, 0, -1], [10, -9, 0, -1], [-10, 9, 0, 1], [10, 9, 0, 1]]); tableLamp(cx, cz, 29.6);
    }
    function six(cx, cz) {
      foot(cx, cz, 22);
      tableTop(cx, cz, 56, 56, 'six');
      var k, a, L6 = [];
      for (k = 0; k < 6; k++) { a = k * PI / 3 + PI / 6; chairAt(cx + 42 * Math.sin(a), cz + 42 * Math.cos(a), -Math.sin(a), -Math.cos(a)); L6.push([19 * Math.sin(a), 19 * Math.cos(a), Math.sin(a), Math.cos(a)]); }
      piece('table-things', 'none'); settings(cx, cz, 29.6, L6); tableLamp(cx, cz, 29.6);
    }

    /* ================= seats along the walls ================= */
    /* a bench (own frame: along x from 0 to len, the seat's front at z = 0, its back at -d), in this look's dress */
    function bench(len, low) {
      var d = 24, sh = 18, bh = low ? 32 : (S === 'lantern' ? 36 : 44);
      if (S === 'columns') {                                            // cream upholstery, caramel piping
        rbox(0, 0, -d + 1, len, 4, -1, .5, M.black, 8);
        K.soft(0, 4, -d, len, sh, 0, 2.2, M.fabric, { crown: .3 });
        K.soft(0, sh, -d, len, bh, -d + 7, 2.6, M.fabric, { crown: .4 });
        tube(function (s) { return [lerp(.6, len - .6, s), sh - .2, .15]; }, .45, Math.ceil(len / 20), 5, M.sofa);
        tube(function (s) { return [lerp(.6, len - .6, s), bh - .4, -d + 3.5]; }, .45, Math.ceil(len / 20), 5, M.sofa);
      } else if (S === 'lantern') {                                     // a low indigo back on a black base
        rbox(0, 0, -d, len, 12, -1, .4, M.black, 8);
        K.soft(0, 12, -d, len, sh, 0, 1.6, M.fabric, { crown: .3 });
        K.soft(0, sh, -d, len, bh, -d + 6, 2, M.fabric, { crown: .3 });
      } else {                                                          // a walnut plinth, cognac leather in deep vertical channels, brass piping
        rbox(0, 0, -d, len, 8, -1.5, .5, M.wood, 8);
        K.soft(0, 8, -d, len, sh, 0, 2.2, M.sofa, { crown: .4 });
        tube(function (s) { return [lerp(.6, len - .6, s), sh - .3, .2]; }, .3, Math.ceil(len / 20), 6, M.metal);
        rbox(0, sh, -d, len, bh + 2, -d + 3, .5, M.wood, 8);
        var n = Math.max(2, Math.round(len / 9)), cw = len / n;
        for (var i = 0; i < n; i++) K.soft(i * cw + .25, sh, -d + 3, (i + 1) * cw - .25, bh, -d + 8, 2.4, M.sofa, { crown: .5 });
        tube(function (s) { return [lerp(.6, len - .6, s), bh + 2.1, -d + 1.5]; }, .3, Math.ceil(len / 20), 6, M.metal);
        plane([len - 1, 7.6, -.6], [2 - len, 0, 0], [0, 0, -1.2], M.led, 30);                          // a line of light under the seat
      }
    }
    function banquette() {
      piece('banquette'); BX.push([[0, 0, P.banq[0]], [26, 40, P.banq[1]]]);
      if (S === 'mural') line([30, 6, P.banq[0] + 4], [30, 6, P.banq[1] - 4], 18);
      K.nest(K.frameOf([26, 0, P.banq[1]], [0, 0, -1], [0, 1, 0], [1, 0, 0]), function () { bench(P.banq[1] - P.banq[0]); });
      /* the end of the banquette: a low arm */
      [P.banq[0] - 3, P.banq[1]].forEach(function (z) { rbox(0, 0, z, 26, 24, z + 3, 1, S === 'columns' ? M.sofa : S === 'lantern' ? M.black : M.wood, 8); });
    }
    /* a booth for four on the window wall: two benches, a table between; in the lantern hall a lattice screen
       stands on the backs */
    function booth(zc) {
      var len = 46;
      piece('booth-seat'); K.nest(K.frameOf([W - 2, 0, zc - 15], [-1, 0, 0], [0, 1, 0], [0, 0, 1]), function () { bench(len); });
      piece('booth-seat'); K.nest(K.frameOf([W - 2 - len, 0, zc + 15], [1, 0, 0], [0, 1, 0], [0, 0, -1]), function () { bench(len); });
      tableTop(W - 25, zc, 40, 28, 'booth'); foot(W - 25, zc, 14);
      BX.push([[W - 50, 0, zc - 39], [W - 2, 46, zc - 15]], [[W - 50, 0, zc + 15], [W - 2, 46, zc + 39]]);
      piece('table-things', 'none'); settings(W - 25, zc, 29.6, [[-9, -8, 0, -1], [9, -8, 0, -1], [-9, 8, 0, 1], [9, 8, 0, 1]]); tableLamp(W - 10, zc, 29.6);
    }
    /* the lattice screen over the back of a booth (lantern hall): a black lattice with paper behind, lit from within */
    function screenAt(z) {
      var x0 = W - 50, x1 = W - 2, y0 = 36, y1 = 96;
      piece('screen', 'none');
      box(x0, y0, z - 1.6, x1, y0 + 1.5, z + 1.6, M.black, 12); box(x0, y1 - 1.5, z - 1.6, x1, y1, z + 1.6, M.black, 12);
      box(x0, y0, z - 1.6, x0 + 1.5, y1, z + 1.6, M.black, 12);
      plane([x0 + 1.5, y0 + 1.5, z - .2], [x1 - x0 - 1.5, 0, 0], [0, y1 - y0 - 3, 0], M.shade, 6);
      plane([x1, y0 + 1.5, z + .2], [x0 + 1.5 - x1, 0, 0], [0, y1 - y0 - 3, 0], M.shade, 6);
      for (var x = x0 + 7; x < x1 - 1; x += 6) [-1, 1].forEach(function (sg) { box(x - .4, y0 + 1.5, z + sg * .9 - .45, x + .4, y1 - 1.5, z + sg * .9 + .45, M.black, 30); });
      for (var y = y0 + 7.5; y < y1 - 3; y += 6) [-1, 1].forEach(function (sg) { box(x0 + 1.5, y - .4, z + sg * .9 - .45, x1, y + .4, z + sg * .9 + .45, M.black, 30); });
      glow((x0 + x1) / 2, (y0 + y1) / 2, z, 22, .05);
    }

    /* ================= the counter ================= */
    /* a block with half-round ends (own frame: along x from 0 to len, the staff side at z = 0, the guests' at d) */
    function counter(len) {
      var d = CTR.d, h = CTR.h, r = d / 2, bodyM = S === 'columns' ? M.paint : S === 'lantern' ? M.black : M.joinery, topM = S === 'columns' ? M.feature : S === 'lantern' ? M.joinery : M.stone;
      var outline = function (s, ins) {                                  // the plan outline: s 0..1 round the block
        var straight = len - 2 * r, per = 2 * straight + 2 * PI * r, q = s * per, rr = r - ins;
        if (q < straight) return [r + q, d - ins];
        q -= straight; if (q < PI * r) { var a = q / r; return [len - r + rr * Math.sin(a), r + rr * Math.cos(a)]; }
        q -= PI * r; if (q < straight) return [len - r - q, ins];
        q -= straight; var b = q / r; return [r - rr * Math.sin(b), r - rr * Math.cos(b)];
      };
      var SS = K.range(80);
      surf(SS, [0, 1], function (s, t) { var p = outline(s, 1.2); return [p[0], lerp(0, 3, t), p[1]]; }, M.black, { out: function (p) { return [p[0] - len / 2, 0, p[2] - r]; } });
      surf(SS, [0, 1], function (s, t) { var p = outline(s, 0); return [p[0], lerp(3, h - 1.6, t), p[1]]; }, bodyM, { out: function (p) { return [p[0] - len / 2, 0, p[2] - r]; } });
      surf(SS, [0, 1], function (s, t) { var p = outline(s, -.8); return [p[0], lerp(h - 1.6, h, t), p[1]]; }, topM, { out: function (p) { return [p[0] - len / 2, 0, p[2] - r]; } });
      surf(SS, [0, 1], function (s, t) { var p = outline(s, -.8), c = [len / 2 + (p[0] - len / 2) * (1 - t), h, r + (p[1] - r) * (1 - t)]; return c; }, topM, { out: function () { return [0, 1, 0]; } });
      if (S === 'lantern') for (var x = r; x < len - r; x += 4) box(x, 5, d - .1, x + 2.2, h - 4, d + .5, M.black, 30);       // reeds on the front
      if (S === 'mural') { plane([len - r, h - 1.7, d + .7], [2 * r - len, 0, 0], [0, 0, -1], M.led, 30); box(r, h - 2.2, d + .3, len - r, h - 1.7, d + .9, M.metal, 30); }   // a brass edge, a line of light under the top
      if (S === 'columns') box(r, 2.5, d + .05, len - r, 3, d + .3, M.feature, 30);
    }
    /* behind the counter on wall A (wall axes): a back counter and the shelves above */
    function backWall() {
      var u0 = P.bar[0] - 6, u1 = P.bar[1] + 2;
      rbox(u0, 0, 0, u1, 34, 16, .5, S === 'columns' ? M.paint : S === 'lantern' ? M.black : M.joinery, 8);
      rbox(u0 - .5, 34, 0, u1 + .5, 36, 17, .4, S === 'columns' ? M.feature : S === 'lantern' ? M.joinery : M.ceramic, 8);
      K.reseed(13);
      var shelf = function (y, m) {
        box(u0, y - 1.4, 0, u1, y, 9, m, 12);
        for (var u = u0 + 6; u < u1 - 5; u += 5 + K.rnd() * 3) {
          var k = Math.floor(K.rnd() * 4), h = 6 + K.rnd() * 5;
          if (k === 0) lathe(u, 4.5, [[0, y], [2.2, y], [2.4, y + h * .6], [1, y + h], [0, y + h]], 12, M.ceramic, { step: 99 });
          else if (k === 1) lathe(u, 4.5, [[0, y], [1.4, y], [1.4, y + h * .7], [.5, y + h * .85], [.5, y + h * 1.2], [0, y + h * 1.2]], 8, S === 'lantern' ? M.fabric : M.accent, { step: 99 });
          else if (k === 2) for (var j = 0; j < 4; j++) K.disc(u, 4.5, y + j * .5, 3.4, .4, M.ceramic, 12);
          else inGroup('clear', function () { K.glassCup(u, 4.5, y, 4.4, 1.4); });
        }
      };
      if (S === 'columns') {                                            // two plaster shelves with rounded ends, a niche between
        shelf(60, M.paint); shelf(80, M.paint);
      } else if (S === 'lantern') {                                     // black shelves on a rice-paper panel lit from behind
        plane([u0 + 4, 46, .3], [u1 - u0 - 8, 0, 0], [0, 50, 0], M.shade, 6);
        [u0 + 2, u1 - 4].forEach(function (u) { box(u, 44, 0, u + 2, 98, 9.5, M.black, 12); });
        shelf(62, M.black); shelf(82, M.black);
        glow((u0 + u1) / 2, 70, 3, 40, .04);
      } else {                                                          // a bronze-tinted mirror behind two walnut shelves
        inGroup('mirror', function () { plane([u0 + 4, 40, .3], [u1 - u0 - 8, 0, 0], [0, 62, 0], M.mirror, 6); });
        [[40, 41.2], [100.8, 102]].forEach(function (q) { box(u0 + 3, q[0], 0, u1 - 3, q[1], 1, M.metal, 30); });
        shelf(60, M.wood); shelf(82, M.wood);
      }
    }
    /* the pass and the washroom door (wall axes) */
    function passAndDoor() {
      var u0 = P.pass[0], u1 = P.pass[1], fm = S === 'lantern' ? M.black : S === 'mural' ? M.wood : M.paint;
      rbox(u0 - 4, 36, 0, u1 + 4, 88, 2.6, .5, fm, 8);
      plane([u0, 40, 2.65], [u1 - u0, 0, 0], [0, 42, 0], M.black, 6);                 // the kitchen beyond, in shadow
      plane([u0 + 1, 81.4, 2.7], [u1 - u0 - 2, 0, 0], [0, 0, 1.6], M.led, 30);        // a warm line along the pass's head
      line([u0 + 4, 79, 5], [u1 - 4, 79, 5], 14);
      rbox(u0 - 5, 38, 0, u1 + 5, 40, 12, .3, S === 'lantern' ? M.joinery : M.ceramic, 8);
      [u0 + 14, u1 - 14].forEach(function (u) {
        K.rodY(u, 7, 70, 82, .25, M.black, 4);
        lathe(u, 7, [[3.2, 66], [1, 69.4], [.6, 70.2], [0, 70.3]], 12, M.black, { step: 99 });
        K.orb(u, 67, 7, .8, M.bulb, 6); glow(u, 66, 8, 6, .1, 'A'); spot(u, 65, 8, 300, .5, .85);
        for (var k = 0; k < 2; k++) K.disc(u, 7, 40 + k * .5, 4.6, .35, M.ceramic, 12);
      });
      K.door(P.wc[0], P.wc[1], 84);
    }

    /* ================= the signatures ================= */
    /* a flared column: 14 in at the floor, one smooth curve out to an 8 ft disc on the ceiling; a hidden ring of
       light at its neck washes the flare */
    function column(z) {
      piece('column', 'round');
      var P2 = [[0, 0], [7.6, 0], [7.6, 3.5], [7, 4]];
      for (var i = 0; i <= 64; i++) { var t = i / 64, y = lerp(4, H, t), r = 7 + 39 * Math.pow(Math.max(0, (y - 70) / (H - 70)), 2.6); P2.push([r, y]); }
      lathe(CX, z, P2, 56, M.c1, { step: 99 });                        // open at the top: a lid there would sit in the ceiling's shadow
      var ny = 86;                                                       // the neck: a slim ledge holding the light
      lathe(CX, z, [[0, ny - 2], [10.4, ny - 2], [10.4, ny], [7.7, ny + .2]], 32, M.c1, { step: 99 });
      lathe(CX, z, [[8, ny + .05], [10, ny + .05], [10, ny + .1], [8, ny + .1]], 32, M.led, { step: 99 });
      glow(CX, H - 4, z, 40, .06, 'ceil');
      line([CX - 9, ny + 2, z], [CX + 9, ny + 2, z], 14); line([CX, ny + 2, z - 9], [CX, ny + 2, z + 9], 14);
      foot(CX, z, 12, .3);
    }
    /* a giant pleated paper drum lantern, 6 ft across and 4 ft tall, bottom at 7 ft 6 in */
    function lantern(z) {
      piece('lantern', 'none');
      var x = CX, y0 = 90, y1 = 138, R = 36, N = 60;
      surf(K.range(N * 4), K.range(6), function (s, t) { var a = 2 * PI * s, r = R + 1.1 * Math.abs(Math.sin(N * PI * s)); return [x + r * Math.cos(a), lerp(y0, y1, t), z + r * Math.sin(a)]; }, M.shade, { out: function (p) { return [p[0] - x, 0, p[2] - z]; } });
      [y0, y1].forEach(function (y) { tube(function (s) { var a = 2 * PI * s; return [x + (R + 1.5) * Math.cos(a), y, z + (R + 1.5) * Math.sin(a)]; }, .9, 64, 6, M.black); });
      lathe(x, z, [[0, y0 + .5], [R, y0 + .5], [R, y0 + .7], [0, y0 + .7]], 48, M.shade, { step: 99 });
      [0, 1, 2, 3].forEach(function (k) { var a = k * PI / 2 + PI / 4; K.rodY(x + (R + 1.5) * Math.cos(a) * .4, z + (R + 1.5) * Math.sin(a) * .4, y1, H, .2, M.black, 4); tube(function (s) { return [x + (R + 1.5) * Math.cos(a) * lerp(.4, 1, s), y1 + 1, z + (R + 1.5) * Math.sin(a) * lerp(.4, 1, s)]; }, .25, 2, 4, M.black); });
      glow(x, (y0 + y1) / 2, z, 70, .14); spot(x, y0 - 1, z, 900, .15, .55);
    }
    /* ================= the mural (wall D's axes, u = L - z): 30 ft of abstract painting in ochre, rust and cream on
       the ink-blue wall, held between two thin brass lines, under five brass picture lights ================= */
    function mural() {
      var u0 = L - P.banq[1], u1 = L - P.banq[0], y0 = 50, y1 = 124;
      var shape = function (d, m, f, n) { surf(K.range(n || 48), [0, 1], function (s, t) { var p = f(s); return [lerp(p[0], p[2], t), lerp(p[1], p[3], t), d]; }, m, { out: function () { return [0, 0, 1]; } }); };
      var arc = function (cu, cy, r0, r1, a0, a1, d, m) { shape(d, m, function (s) { var a = lerp(a0, a1, s); return [cu + r0 * Math.cos(a), cy + r0 * Math.sin(a), cu + r1 * Math.cos(a), cy + r1 * Math.sin(a)]; }, 40); };
      var band = function (yb, h, amp, ph, k, d, m) { shape(d, m, function (s) { var u = lerp(u0, u1, s), y = yb + amp * Math.sin(k * s * 2 * PI + ph); return [u, y, u, y + h * (.7 + .3 * Math.cos(k * s * 2 * PI))]; }, 96); };
      /* the ground's deeper field, then the shapes, nearest last */
      plane([u0, y0, .25], [u1 - u0, 0, 0], [0, y1 - y0, 0], M.c4, 8);
      band(56, 16, 6, .3, 1.5, .4, M.c1);                                // a long ochre tide
      arc(u0 + 86, y0, 0, 58, 0, PI, .5, M.c2);                         // a rust sunrise
      arc(u0 + 86, y0, 30, 34, 0, PI, .55, M.c3);                       // a cream line in it
      arc(u0 + 232, y1, 0, 44, PI, 2 * PI, .5, M.c3);                   // a cream moon from the top
      arc(u0 + 300, y0, 22, 52, 0, PI, .6, M.c1);                       // an ochre arch
      arc(u0 + 300, y0, 0, 14, 0, PI, .62, M.c2);
      band(96, 2.2, 9, 1.7, 2.2, .7, M.c3);                             // a thin cream thread
      arc(u0 + 168, 92, 0, 11, 0, 2 * PI, .75, M.c2);                   // a rust dot
      /* the two brass lines */
      [y0 - 1.2, y1].forEach(function (y) { box(u0, y, 0, u1, y + 1.2, .9, M.metal, 30); });
      /* the picture lights */
      for (var k = 0; k < 5; k++) {
        var u = lerp(u0 + 36, u1 - 36, k / 4), y = y1 + 6;
        rbox(u - 2, y - 2, 0, u + 2, y + 2, .6, .4, M.metal, 8);
        tube(function (s) { return [u, y + 1.5 * Math.sin(PI * .5 * s), .6 + 5.4 * s]; }, .35, 4, 6, M.metal);
        tube(function (s) { return [lerp(u - 9, u + 9, s), y + 1.5, 6.4]; }, 1.3, 4, 16, M.metal);
        plane([u + 8.5, y + .3, 6.4], [-17, 0, 0], [0, 0, -1.4], M.led, 30);
        line([7, y - 2, L - u + 8], [7, y - 2, L - u - 8], 16);
        glow(5, y - 1, L - u, 10, .08, 'D');
      }
    }

    /* ================= the host stand ================= */
    function hostStand() {
      piece('host');
      put(P.host[0], P.host[1], 0, 1, function () {
        var bm = S === 'columns' ? M.paint : S === 'lantern' ? M.black : M.joinery;
        lathe(0, 0, [[0, 0], [9, 0], [9, 38], [0, 38]], 28, bm, { step: 99 });
        lathe(0, 0, [[0, 38], [11, 38], [11, 40], [0, 40]], 28, S === 'columns' ? M.feature : S === 'lantern' ? M.joinery : M.ceramic, { step: 99 });
        rbox(-5, 40, -3, 5, 40.4, 5, .2, M.linen, 30);
        tableLamp(6, -4, 40);
      });
    }

    /* ================= walls ================= */
    var T = {
      A: function () { },
      B: function () { P.win.forEach(function (w) { K.windowAt(w[0], w[1], 36, WT, 2); }); },
      C: function () { K.shopfront(W - P.shop[1], W - P.shop[0], H - 26, { door: [W - P.door[1], W - P.door[0]], transom: 90, m: S === 'lantern' ? M.black : S === 'mural' ? M.wood : M.black, riser: 14, riserM: S === 'lantern' ? M.wood : M.paint }); },
      D: function () { }
    };
    K.walls(spec, function (k) { piece('wall', 'none'); T[k](); }, { skirt: S === 'lantern' ? { D: [] } : {}, step: 4 });

    /* ================= floor and furniture ================= */
    K.floor(W, L, 4);
    group('furn');
    /* the fittings on the walls are built here, standing against them (a group change inside a wall drops its axes) */
    piece('back-wall'); K.within(K.wallFrame(WALLS.A), backWall);
    piece('pass'); K.within(K.wallFrame(WALLS.A), passAndDoor);
    if (S === 'lantern') {                                              // the stained timber dado all round
      piece('dado', 'none');
      ['A', 'B', 'C', 'D'].forEach(function (k) {
        K.within(K.wallFrame(WALLS[k]), function () {
          var len = WALLS[k].len, gaps = k === 'A' ? [P.wc, [P.pass[0] - 4, P.pass[1] + 4]] : k === 'C' ? [[W - P.shop[1] - 3, W - P.shop[0] + 3]] : k === 'B' ? P.win.map(function (w) { return [w[0] - 3, w[1] + 3]; }) : [];
          var runs = [], u = 0; gaps.slice().sort(function (a, b) { return a[0] - b[0]; }).forEach(function (g) { runs.push([u, g[0]]); u = g[1]; }); runs.push([u, len]);
          runs.forEach(function (q) { if (q[1] - q[0] < 2) return; plane([q[0], 0, .25], [q[1] - q[0], 0, 0], [0, 36, 0], M.wood, 8); box(q[0], 35, 0, q[1], 38, 1.6, M.wood, 30, 'z'); });
        });
      });
    }
    banquette();
    P.twos.forEach(two);
    P.fours.forEach(function (t) { four(t[0], t[1]); });
    P.booths.forEach(booth);
    if (S === 'lantern') [P.booths[0] - 41, P.booths[0] + 41, P.booths[1] + 41, P.booths[2] + 41].forEach(screenAt);
    six(P.round[0], P.round[1]);
    BX.push([[P.bar[0], 0, CTR.z0], [P.bar[1], CTR.h, CTR.z0 + CTR.d]], [[P.bar[0] - 6, 0, 0], [P.bar[1] + 2, 36, 17]]);
    if (S === 'mural') line([P.bar[0] + 14, CTR.h - 3, CTR.z0 + CTR.d + 4], [P.bar[1] - 14, CTR.h - 3, CTR.z0 + CTR.d + 4], 20);
    piece('counter'); K.nest(K.frameOf([P.bar[0], 0, CTR.z0], [1, 0, 0], [0, 1, 0], [0, 0, 1]), function () { counter(P.bar[1] - P.bar[0]); });
    P.seats.forEach(function (x) { piece('stool', 'round'); put(x, CTR.z0 + CTR.d + 13, 0, -1, stool); foot(x, CTR.z0 + CTR.d + 13, 9); });
    piece('counter-things', 'none');
    P.seats.forEach(function (x, i) { settings(x, CTR.z0 + CTR.d - 6, CTR.h, [[0, 0, 0, 1]]); if (i % 2 === 0) tableLamp(x + 13, CTR.z0 + 6, CTR.h); });
    hostStand();
    piece('plants', 'none');
    K.palm(22, 482, 9, 16, 68, 7, 13, M.pot); K.palm(314, 482, 9, 16, 64, 7, 5, M.pot);
    if (S === 'columns') COLZ.forEach(column);
    if (S === 'lantern') LANZ.forEach(lantern);

    /* ================= art over the banquette: three big canvases, so the long wall is not one blank plane ================= */
    piece('art', 'none');
    if (S === 'mural') K.within(K.wallFrame(WALLS.D), mural);
    else K.within(K.wallFrame(WALLS.D), function () {
      [[L - 404, L - 316], [L - 296, L - 208], [L - 188, L - 100]].forEach(function (q, i) {
        K.picture(q[0], 58, q[1], 116, i * 2 + (S === 'lantern' ? 1 : 0), M.black, S === 'columns' ? 4 : 0);
        if (S !== 'columns') { line([q[0] + 6, 120, 6], [q[1] - 6, 120, 6], 10); }
      });
    });
    /* ================= the ceiling's layer (in the ceiling's group, so the overview lifts it away with the ceiling) ================= */
    group('ceil');
    if (S === 'lantern') {                                                // dark timber beams across, between the lanterns
      piece('beams', 'none');
      [108, 204, 300, 396].forEach(function (z) { rbox(0, H - 8, z - 3.5, W, H, z + 3.5, .4, M.wood, 12); });
      box(0, H - 3, 0, W, H, 6, M.wood, 12); box(0, H - 3, L - 6, W, H, L, M.wood, 12);
    } else if (S === 'mural') {                                           // a coffered ceiling in the same ink: walnut ribs both ways
      piece('coffers', 'none');
      for (var bz = 72; bz < L - 20; bz += 72) rbox(0, H - 5, bz - 1.5, W, H, bz + 1.5, .3, M.wood, 30);
      for (var bx = 84; bx < W - 20; bx += 84) rbox(bx - 1.5, H - 5, 0, bx + 1.5, H, L, .3, M.wood, 30);
      for (var gx = 42; gx < W; gx += 84) for (var gz = 36; gz < L; gz += 72) glow(gx, H - 1, gz, 34, .035, 'ceil');
    }

    /* ================= ceiling ================= */
    piece('ceiling', 'none');
    var downs = S === 'columns' ? [[44, 140], [44, 280], [44, 420], [W - 25, 182], [W - 25, 264], [W - 25, 346], [262, 450], [P.host[0], P.host[1]], [168, 50]]
      : S === 'lantern' ? [[44, 132], [44, 252], [44, 372], [262, 450], [168, 50], [P.host[0], P.host[1]]]
      : [[44, 132], [44, 252], [44, 372], [132, 204], [221, 204], [132, 300], [221, 300], [W - 25, 182], [W - 25, 264], [W - 25, 346], [262, 450], [P.host[0], P.host[1]]];
    K.flatCeiling(W, L, H, downs, []);
    downs.forEach(function (p) { glows.push([p[0], H - .5, p[1], 5, .3, 'ceil']); spot(p[0], H - 1, p[1], 1300); });
    return { rug: [W / 2, L / 2, W / 2, L / 2], glows: glows, look: S === 'mural' ? [30, 84, 236] : [CX, 60, 40],
      finish: { sun: S === 'lantern' ? .5 : .62, sunDir: [-1, -.75, .3], ao: .55, lamp: .42, soft: 220, boxes: BX, casters: [], lines: LN, blobs: BL, spots: SP, nightFill: .04 } };
  }

  var spec = {
    id: 'restaurant', name: 'Restaurant dining hall', WALLS: WALLS, size: [W, L], H: H, Hc: H, make: make, styles: STYLES,
    openings: P.win.map(function (w) { return { wall: 'B', u: w, kind: 'window', cols: 2, y: [36, WT] }; }).concat([
      { wall: 'C', u: [W - P.shop[1], W - P.door[1]], kind: 'window' }, { wall: 'C', u: [W - P.door[0], W - P.shop[0]], kind: 'window' },
      { wall: 'C', u: [W - P.door[1], W - P.door[0]], kind: 'door' }, { wall: 'A', u: P.wc, kind: 'door' }]),
    skirt: {},
    through: ['sheer', 'daylight', 'frost'],
    emit: { daylight: [2.1, 2.2, 2.4] },
    softboxes: [
      [[.34, .35, .38], [P.shop[0], 14, L - 6], [P.shop[1] - P.shop[0], 0, 0], [0, H - 44, 0], [0, 0, -1]],
      [[.2, .207, .22], [W - 7, 30, P.win[0][0] - 10], [0, 0, P.win[2][1] - P.win[0][0] + 20], [0, WT - 30, 0], [-1, 0, 0]],
      [[.07, .07, .072], [40, H - 3, 40], [W - 80, 0, 0], [0, 0, L - 80], [0, -1, 0]]
    ].concat(P.win.map(function (w) { return [[1.2, 1.1, .92], [W - 7, 36.5, w[0] + .5], [0, 0, w[1] - w[0] - 1], [0, 44, 0], [-.6, -.76, .25], 80]; })),
    view: {
      exposure: 1.45, balance: [1.0, .985, .965],
      start: { yaw: 214, pitch: 36, mode: 'in' }, eye: 58, centre: [W / 2, 30, L / 2],
      entry: [DOOR - 4, L - 30], look: [CX, 60, 40],
      env: [W / 2, 60, L / 2], rug: [W / 2, L / 2, W / 2, L / 2],
      glows: []
    }
  };

  /* the controls: each part holds one option per look; a look sets them all */
  var opt = function (id, label, chip, v) { return [id, label, chip, v]; };
  spec.ui = {
    tab: 'Restaurant', title: 'Restaurant dining hall',
    blurb: 'A 28 by 42 ft dining hall for sixty, in three looks made to be photographed from the door: flared plaster columns, giant paper lanterns, or an ink-blue hall with a 30 ft mural. A long banquette, six tables for four, three booths under the windows, six counter seats and a round table for six.',
    strip: [['paint', 1.2], ['floor', 1.2], ['seats', 1], ['accent', .8], ['wood', .8]],
    parts: [
      { id: 'paint', name: 'Walls', note: 'The plaster', opts: [
        opt('chalk', 'Warm stone limewash, chalk columns', ['#d8cbb6', '#f4f0e8'], { paint: '#d8cbb6', trim: '#e6dccb', c1: '#f4f0e8' }),
        opt('rice', 'Rice-white plaster', '#efe8da', { paint: '#efe8da', trim: '#2a2420' }),
        opt('ink', 'Ink-blue plaster, walls and ceiling', '#1b2131', { paint: '#1b2131', trim: '#1b2131' })] },
      { id: 'floor', name: 'Floor', note: 'Terrazzo or stained boards', opts: [
        opt('green', 'Green terrazzo', ['#3a5246', '#b9b2a0'], { floor: '#3a5246', floorB: '#b9b2a0', floorKind: 4 }),
        opt('boards', 'Stained timber', ['#3a2a20', '#2a1e17'], { floor: '#3a2a20', floorB: '#2a1e17', floorKind: 1 }),
        opt('walnut', 'Walnut boards', ['#5e4030', '#4a3226'], { floor: '#5e4030', floorB: '#4a3226', floorKind: 1 })] },
      { id: 'seats', name: 'Leather and velvet', note: 'The chairs, the piping, the velvet rolls', opts: [
        opt('caramel', 'Caramel leather', '#8e5a34', { sofa: '#8e5a34', sheen: .2, gloss: .4 }),
        opt('indigo', 'Indigo cotton', '#2b3a5c', { sofa: '#2b3a5c', sheen: .4, gloss: 0 }),
        opt('cognac', 'Cognac leather', '#5a321a', { sofa: '#5a321a', sheen: .15, gloss: .45 })] },
      { id: 'fabric', name: 'Banquette', note: 'The banquette and the seat pads', opts: [
        opt('cream', 'Cream', '#ece4d4', { fabric: '#ece4d4' }),
        opt('indigo', 'Indigo cotton', '#2b3a5c', { fabric: '#2b3a5c' }),
        opt('cognac', 'Cognac', '#55301a', { fabric: '#55301a' })] },
      { id: 'accent', name: 'Accent', note: 'The green stone, the black lacquer, or the rust velvet and walnut', opts: [
        opt('green', 'Green stone', '#2f4a3f', { feature: '#2f4a3f', featureGrain: 0, accent: '#2f4a3f' }),
        opt('lacquer', 'Black lacquer', '#141210', { black: '#141210', accent: '#7a2a1e' }),
        opt('rust', 'Rust velvet, walnut', '#4e2016', { accent: '#4e2016', joinery: '#4e3324', joineryGrain: .8 })] },
      { id: 'wood', name: 'Timber', note: 'The dado, the tables, the beam', opts: [
        opt('none', 'Black frames', '#151515', { black: '#151515' }),
        opt('stained', 'Stained timber, pale tops', '#3a2a20', { wood: '#3a2a20', joinery: '#d8c3a0', joineryGrain: .5 }),
        opt('walnut', 'Walnut', '#5a3a26', { wood: '#5a3a26', woodGrain: .8 })] },
      { id: 'light', name: 'Lamp light', note: 'One lamp colour per look', opts: [
        opt('warm', 'Warm', '#ffe6c0', { light: 'warm' }),
        opt('amber', 'Amber', '#ffd9a0', { light: 'amber' }),
        opt('soft', 'Warm white', '#fff1dc', { light: 'warm' })] }
    ],
    looks: [
      { id: 'columns', name: 'Flared columns', line: 'Four chalk plaster columns flaring into 8 ft discs on the ceiling, green terrazzo, caramel leather on bronze frames and round veined marble tables; at night a ring of light at each column\'s neck',
        set: { paint: 'chalk', floor: 'green', seats: 'caramel', fabric: 'cream', accent: 'green', wood: 'none', light: 'warm' },
        extra: { stone: '#f1ede6', vein: '#a8a093', metal: [.5, .36, .2], ceramic: '#f6f2ea', linen: '#efe8dc', shade: '#fff0d6', art: ['#efe9df', '#b5713e', '#2f4a3f'], mix: [1.1, .85, 1.1], accentLight: 'warm', night: { day: .03, lamps: 3, exposure: 1.3 }, exposure: 1 } },
      { id: 'lantern', name: 'Lantern hall', line: 'Three giant pleated paper drums down the middle under a dark ceiling, a stained timber dado, black lacquer chairs with spindle backs, indigo cotton and glowing lattice screens',
        set: { paint: 'rice', floor: 'boards', seats: 'indigo', fabric: 'indigo', accent: 'lacquer', wood: 'stained', light: 'amber' },
        extra: { ceramic: '#efe8dc', linen: '#e9e0cf', shade: '#f6e3bf', art: ['#e9e0cf', '#2b3a5c', '#151210'], joinery: '#c4a27a', joineryGrain: .8, mix: [1.1, .55, .8], accentLight: 'amber', night: { day: .02, lamps: 2.4, exposure: 1.1 }, exposure: 1 } },
      { id: 'mural', name: 'Mural hall', line: 'An ink-blue hall with one 30 ft abstract mural in ochre, rust and cream under brass picture lights, a cognac leather banquette, marble tables on walnut and a coffered ceiling',
        set: { paint: 'ink', floor: 'walnut', seats: 'cognac', fabric: 'cognac', accent: 'rust', wood: 'walnut', light: 'soft' },
        extra: { ceramic: '#f6f1e8', linen: '#efe6d6', stone: '#efe9df', vein: '#9e968a', black: '#16181f', shade: '#fff0d8', metal: [.66, .5, .26], mirror: '#8a7458', c1: '#87642e', c2: '#62291b', c3: '#c4b698', c4: '#1d2433', art: ['#eadfc8', '#c98a2b', '#9a3f22'], mix: [1, .85, 1.2], accentLight: 'warm', night: { day: .02, lamps: 2.8, exposure: 1.25 }, exposure: 1.05 } }
    ]
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = spec;
  else { host.Rooms = host.Rooms || {}; host.Rooms.restaurant = spec; }
})(this);
