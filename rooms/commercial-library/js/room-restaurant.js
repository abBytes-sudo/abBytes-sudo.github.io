/* The restaurant dining hall (28 ft by 42 ft, 12 ft ceiling, 60 covers) and its smaller sister the bistro
   (20 ft by 28 ft, 11 ft ceiling, 24 covers): one builder, two plans, four themes. The shopfront and its double
   door on the south wall, a long banquette with tables for two on the west wall, tables for four down the
   middle, booths (or window tables) on the east wall under the windows, the bar or live counter at the north end
   with the pass to the kitchen and the door to the washrooms.
   Built on js/kit.js, js/forms.js, js/fixtures.js, js/furniture.js and js/kit-commercial.js. After any change
   here run:  node tools/bake.js restaurant   and   node tools/bake.js bistro
   World: x west to east, z from the bar wall (0) to the shopfront. */
(function (host) {
  'use strict';
  var PI = Math.PI;
  var STYLES = ['haveli', 'coastal', 'ember', 'conservatory'];

  /* the two plans: every number a theme needs to lay the room out */
  var PLANS = {
    restaurant: {
      id: 'restaurant', name: 'Restaurant dining hall', W: 336, L: 504, H: 144,
      banq: [72, 432], twos: [102, 162, 222, 282, 342, 402],                      // the banquette along the west wall and its tables, by z
      fours: [[132, 156], [132, 252], [132, 348], [221, 156], [221, 252], [221, 348]],
      booths: [182, 264, 346], sides: [], win: [[154, 210], [236, 292], [318, 374]],
      bar: [84, 252], stools: [98, 126, 154, 182, 210, 238],
      round: [262, 450], host: [104, 466],
      door: [138, 198], shop: [24, 312], wc: [12, 48], pass: [258, 318], station: [22, 86], wine: [8, 64],
      roof: { x: [87.5, 265.5], nx: 4, z: [108, 396], nz: 6 }, tree: [176.5, 204],
      fans: [[100, 147], [236, 147], [100, 273], [236, 273], [100, 399], [236, 399]], strings: [40, 168, 296],
      plants: [[22, 480], [314, 482], [74, 488]], palm: 72,
      blurb: 'A 28 by 42 ft dining hall for sixty: a long banquette, tables for four down the middle, three booths under the windows, a bar with six stools and a round table by the shopfront.'
    },
    bistro: {
      id: 'bistro', name: 'Bistro', W: 240, L: 336, H: 132,
      banq: [84, 300], twos: [111, 165, 219, 273],
      fours: [[140, 150], [140, 246]],
      booths: [], sides: [150, 246], win: [[122, 178], [218, 274]],
      bar: [72, 192], stools: [90, 118, 146, 174],
      round: null, host: null,
      door: [96, 144], shop: [20, 220], wc: [10, 46], pass: [198, 234], station: null, wine: [10, 76],
      roof: { x: [96, 184], nx: 2, z: [102, 294], nz: 4 }, tree: [140, 198],
      fans: [[78, 105], [172, 105], [78, 231], [172, 231]], strings: [30, 125, 216],
      plants: [[24, 322], [222, 318], [72, 324]], palm: 50,
      blurb: 'A 20 by 28 ft bistro for twenty-four: a banquette with four tables for two, two tables for four, two window tables and a counter with four stools.'
    }
  };

  function room(P) {
    var W = P.W, L = P.L, H = P.H, WT = H - 36;                         // WT: the head of the windows
    var WALLS = {
      A: { len: W, o: [0, 0, 0], U: [1, 0, 0], N: [0, 0, 1] },          // the bar wall
      B: { len: L, o: [W, 0, 0], U: [0, 0, 1], N: [-1, 0, 0] },         // the windows
      C: { len: W, o: [W, 0, L], U: [-1, 0, 0], N: [0, 0, -1] },        // the shopfront (u = W - x)
      D: { len: L, o: [0, 0, L], U: [0, 0, -1], N: [1, 0, 0] }          // the banquette wall (u = L - z)
    };
    var BAR = (P.bar[0] + P.bar[1]) / 2, DOOR = (P.door[0] + P.door[1]) / 2;
    /* every table's middle: where a light hangs or a spot points */
    var TABLES = P.fours.concat(P.round ? [P.round] : []);

    function make(K, style) {
      var M = K.M, box = K.box, rbox = K.rbox, tube = K.tube, lathe = K.lathe, plane = K.plane, piece = K.piece, group = K.group, put = K.put, inGroup = K.inGroup, lerp = K.lerp;
      var glows = [];
      var glow = function (x, y, z, r, k, tag) { glows.push([x, y, z, r, k, tag || null]); };
      var T;

      /* ---------------- the tables and who sits at them ---------------- */
      function chairAt(x, z, fx, fz) { piece('chair'); put(x, z, fx, fz, T.chair); }
      function lay(x, z, ox, oz) { K.cover(x, z, ox, oz, 30, T.cover, T.coverO); }          // (ox, oz): from the table out to the diner
      /* a table for two on the banquette */
      function two(z) {
        var cx = T.bx + 37.5;
        piece('table'); T.top(cx, z, 24, 30, 'two'); chairAt(cx + 26, z, -1, 0);
        piece('table-things', 'none'); lay(cx - 5.5, z, -1, 0); lay(cx + 5.5, z, 1, 0); T.mid(cx, z + 10.5);
      }
      /* a table for four: 44 by 30, two chairs each long side */
      function four(cx, cz) {
        piece('table'); T.top(cx, cz, 44, 30, 'four');
        [-11, 11].forEach(function (dx) { chairAt(cx + dx, cz - 29, 0, 1); chairAt(cx + dx, cz + 29, 0, -1); });
        piece('table-things', 'none');
        [-11, 11].forEach(function (dx) { lay(cx + dx, cz - 8, 0, -1); lay(cx + dx, cz + 8, 0, 1); });
        T.mid(cx, cz);
      }
      /* the round table for six */
      function six(cx, cz) {
        piece('table', 'round'); T.top(cx, cz, 54, 54, 'six');
        var k, a;
        for (k = 0; k < 6; k++) { a = k * PI / 3 + PI / 6; chairAt(cx + 41 * Math.sin(a), cz + 41 * Math.cos(a), -Math.sin(a), -Math.cos(a)); }
        piece('table-things', 'none');
        for (k = 0; k < 6; k++) { a = k * PI / 3 + PI / 6; lay(cx + 19.5 * Math.sin(a), cz + 19.5 * Math.cos(a), Math.sin(a), Math.cos(a)); }
        T.mid(cx, cz);
      }
      /* a booth for four on the window wall: two benches back to back with the next booth, a table between */
      function booth(zc) {
        piece('booth-seat'); put(W - 48, zc - 39, 0, 1, function () { K.banquette(46, T.booth); });
        piece('booth-seat'); put(W - 2, zc + 39, 0, -1, function () { K.banquette(46, T.booth); });
        piece('table'); T.top(W - 24.5, zc, 44, 30, 'booth');
        piece('table-things', 'none');
        [-11, 11].forEach(function (dx) { lay(W - 24.5 + dx, zc - 8, 0, -1); lay(W - 24.5 + dx, zc + 8, 0, 1); });
        T.mid(W - 24.5, zc);
      }
      /* a window table for two (the bistro) */
      function side(zc) {
        var cx = W - 17.5;
        piece('table'); T.top(cx, zc, 30, 24, 'side'); chairAt(cx, zc - 26, 0, 1); chairAt(cx, zc + 26, 0, -1);
        piece('table-things', 'none'); lay(cx, zc - 5.5, 0, -1); lay(cx, zc + 5.5, 0, 1); T.mid(cx + 10, zc);
      }

      /* ---------------- shared parts of the walls ---------------- */
      /* the pass to the kitchen (wall axes): a dark opening, a shelf, heat lamps, plates waiting */
      function pass(fm, shelfM) {
        var u0 = P.pass[0], u1 = P.pass[1];
        plane([u0, 40, .2], [u1 - u0, 0, 0], [0, 42, 0], M.black, 6);
        [[u0 - 3, u0], [u1, u1 + 3]].forEach(function (q) { box(q[0], 36, 0, q[1], 85, 2.4, fm, 12, 'z'); });
        box(u0, 82, 0, u1, 85, 2.4, fm, 12, 'z');
        rbox(u0 - 4, 38, 0, u1 + 4, 40, 11, .3, shelfM, 30);
        for (var u = u0 + 9; u < u1 - 4; u += (u1 - u0 - 18) / 2) {
          tube(function (s) { return [u, 82 - 14 * s, 6.5]; }, .25, 1, 4, M.metal);
          lathe(u, 6.5, [[3.4, 64.5], [1, 67.6], [.7, 68.4]], 10, M.metal, { step: 99 }); K.orb(u, 65.6, 6.5, .8, M.bulb, 6);
          glow(u, 64, 7, 6, .1, 'A');
        }
        [u0 + 12, u1 - 14].forEach(function (c) { for (var k = 0; k < 2; k++) K.disc(c, 5.4, 40 + k * .5, 4.6, .35, M.ceramic, 12); });
        K.liteBottle((u0 + u1) / 2, 5, 40, 2.6, 3, M.metal, 1);                      // the bell
      }
      function doorAndPass(fm, shelfM) { K.door(P.wc[0], P.wc[1], 84); pass(fm, shelfM); }
      function shop(o) { o.door = [W - P.door[1], W - P.door[0]]; o.transom = 90; K.shopfront(W - P.shop[1], W - P.shop[0], H - 26, o); }
      function windows() { P.win.forEach(function (w) { K.windowAt(w[0], w[1], 36, WT, 2); }); }
      /* the piers of the window wall: between the windows and beside the first and the last */
      function piers() {
        var out = [P.win[0][0] - 17];
        for (var i = 1; i < P.win.length; i++) out.push((P.win[i - 1][1] + P.win[i][0]) / 2);
        out.push(P.win[P.win.length - 1][1] + 17);
        return out;
      }
      /* the service station on the window wall: a sideboard with plates, carafes and a tray of glasses */
      function station(o) {
        if (!P.station) return;
        var u0 = P.station[0], u1 = P.station[1];
        piece('station');
        K.within(K.wallFrame(WALLS.B), function () {
          K.sideboard(u0, u1, 36, 18, o);
          piece('station-things', 'none');
          [0, 1].forEach(function (i) { for (var k = 0; k < 6; k++) K.disc(u0 + 9 + i * 11, 9, 36 + k * .5, 4.6, .36, M.ceramic, 12); });
          K.liteBottle(u1 - 8, 6, 36, 11, 2, M.ceramic, 2); K.liteBottle(u1 - 14, 11, 36, 10, 1.8, M.ceramic, 2);
          K.tray(u0 + 30, 4, u0 + 47, 14, 36, o.trayM === undefined ? M.metal : o.trayM);
          inGroup('clear', function () { for (var a = 0; a < 3; a++) for (var b = 0; b < 2; b++) K.glassCup(u0 + 33.5 + a * 5, 6.5 + b * 5, 36.35, 4.2, 1.3); });
        });
      }
      /* a hurricane lantern standing on something */
      function hurricane(x, z, y) {
        lathe(x, z, [[0, y], [2.4, y], [2.6, y + .8], [1, y + 1.6], [.9, y + 2.4]], 10, M.metal, { step: 99 });
        lathe(x, z, [[1.6, y + 2.2], [2.5, y + 5], [2.2, y + 8.5], [1.4, y + 11]], 10, M.glass, { step: 99 });
        K.orb(x, y + 4.6, z, .7, M.bulb, 6);
      }
      /* a light over every table for four and the round table; fn(x, z, i) hangs it */
      function overTables(fn) { TABLES.forEach(function (t, i) { fn(t[0], t[1], i); }); }

      /* ================= the four themes ================= */
      var ST = {};

      /* ---- haveli courtyard: sandstone arches with a glow in each, a carved screen, chequered marble and
              Kota, sheesham tables edged in brass, carved chairs, a bolstered banquette, pierced lanterns ---- */
      ST.haveli = {
        bx: 7.5, cover: 'fine', coverO: {}, skirt: { D: [] },
        chair: function () { K.cafeChair('timber', { m: M.accent, frameM: M.wood, backH: 35, splat: 6 }); },
        stool: function () { K.barStool({ m: M.accent, frameM: M.wood, ringM: M.metal, back: 9 }); },
        top: function (cx, cz, w, d, kind) {
          if (kind === 'six') K.cafeTable(cx, cz, { shape: 'round', r: w / 2, m: M.wood, edgeM: M.metal, base: 'pedestal', baseM: M.wood, foot: 15, th: 1.8 });
          else K.cafeTable(cx, cz, { shape: 'rect', w: w, d: d, m: M.wood, edgeM: M.metal, base: kind === 'four' ? 'legs' : 'pedestal', baseM: M.wood, th: 1.8 });
        },
        mid: function (x, z) { K.tableLight(x, z, 30); },
        banq: { kind: 'bolster', d: 23, m: M.sofa, bolsterM: M.accent, baseM: M.wood, capM: M.wood },
        booth: { kind: 'bolster', d: 22, m: M.sofa, bolsterM: M.accent, baseM: M.wood, capM: M.wood },
        host: { m: M.joinery, topM: M.ceramic, front: 'flute' },
        station: { front: 'panel', n: 3, legs: 'block', topM: M.ceramic, lift: 5 },
        A: function () {
          K.backBar(P.bar[0], P.bar[1], { m: M.joinery, topM: M.ceramic, backM: M.feature, front: 'panel', things: 'bottles', top: 98, ys: [54, 70, 85], handleM: M.metal });
          doorAndPass(M.wood, M.ceramic);
        },
        B: function () {
          P.win.forEach(function (w) { K.windowAt(w[0], w[1], 36, WT, 2); K.jaali(w[0], WT - 25, w[1], WT, 1.2, { m: M.stone, cell: 6.2, w: 1, depth: 1.3 }); });
          piers().forEach(function (u) { K.sconce(u, 82); glow(W - 6, 82, u, 9, .1, 'B'); });
        },
        C: function () { shop({ m: M.wood, riser: 18, riserM: M.stone, pane: 48 }); },
        D: function () {
          /* the arcade: a sandstone wall with a cusped niche behind every table for two, a brass pot and a glow in each */
          K.nicheWall(0, L, H, 6, M.stone, P.twos.map(function (z) { return { u0: L - z - 21, u1: L - z + 21, y0: 46, spring: 84, rise: 22, cusps: 5, cuspDepth: .1, tip: 4, backM: M.feature, lit: true }; }));
          P.twos.forEach(function (z, i) { K.vase(L - z, 3.2, 46, i % 2 ? 9 : 12, 3, M.metal, i % 2 ? 0 : 1); glow(6, 78, z, 14, .08, 'D'); });
          /* the carved screen at the far end, and a band of stone over the arcade */
          var j0 = L - P.banq[0] + 10, j1 = L - 8;
          plane([j0, 28, 6.05], [j1 - j0, 0, 0], [0, 84, 0], M.feature, 6);
          K.jaali(j0, 28, j1, 112, 6.1, { m: M.stone, cell: 6, w: 1.1, depth: 1.4, star: true });
          box(0, 116, 6, L, 119, 7.2, M.stone, 12, 'z');
        },
        ceiling: function () {
          K.flatCeiling(W, L, H, [], []);
          K.ceilingDetail('beams', W, L, H, { n: Math.round(L / 78), m: M.wood, w: 6, d: 7 });
          group('furn'); piece('light', 'none');
          overTables(function (x, z) { var g = K.pendant(x, z, H, H - 76, 'cage', { r: 6.5, m: M.metal }); glow(g[0], g[1] + 4, g[2], 15, .1); });
          [-1, 0, 1].forEach(function (k) { var g = K.pendant(BAR + k * (P.bar[1] - P.bar[0]) * .3, 70, H, H - 82, 'cage', { r: 4.6, m: M.metal }); glow(g[0], g[1] + 3, g[2], 11, .1); });
        },
        counter: function (len) {
          K.counter(len, { h: 42, m: M.metal, topM: M.ceramic, front: 'panel', over: 8, rail: M.metal });
          K.tray(len - 30, 4, len - 12, 16, 42, M.metal);
          [[len - 25, 8], [len - 18, 11]].forEach(function (q) { K.liteBottle(q[0], q[1], 42.35, 8, 2, M.metal, 2); });
          hurricane(14, 10, 42); glow(P.bar[0] + 14, 48, 64, 8, .1);
        },
        decor: function () {
          piece('plant', 'round'); K.palm(P.plants[0][0], P.plants[0][1], 10, 16, P.palm, 7, 5, M.metal);
          piece('plant', 'round'); K.palm(P.plants[1][0], P.plants[1][1], 10, 16, P.palm - 6, 7, 9, M.metal);
          /* a brass bowl of water on a stand by the door */
          piece('urli', 'round');
          lathe(P.plants[2][0], P.plants[2][1], [[0, 0], [6, 0], [6.6, 1.6], [2.6, 3.4], [2.4, 14], [11, 19], [11.8, 21], [10.8, 21], [2, 16.6], [0, 16.6]], 16, M.metal, { step: 99 });
          K.disc(P.plants[2][0], P.plants[2][1], 20, 10.4, .1, M.ceramic, 16);
        }
      };

      /* ---- coastal verandah: whitewash over a boarded dado, patterned cement tile, teak rafters under a
              boarded ceiling, louvred shutters, bentwood and cane, a tiled counter, fans with lamps ---- */
      ST.coastal = {
        bx: 1.5, cover: 'casual', coverO: {},
        bands: function () { return [[0, 40, M.feature], [40, H, M.paint]]; },
        chair: function () { K.cafeChair('cane', { frameM: M.wood, backH: 34 }); },
        stool: function () { K.barStool({ m: M.cane, frameM: M.wood, ringM: M.metal }); },
        top: function (cx, cz, w, d, kind) {
          if (kind === 'six') K.cafeTable(cx, cz, { shape: 'round', r: w / 2, m: M.wood, base: 'pedestal', baseM: M.wood, foot: 15 });
          else if (kind === 'two' || kind === 'side') K.cafeTable(cx, cz, { shape: 'round', r: 13.5, m: M.wood, base: 'iron', baseM: M.black });
          else K.cafeTable(cx, cz, { shape: 'rect', w: w, d: d, m: M.wood, base: kind === 'four' ? 'legs' : 'pedestal', baseM: M.wood });
        },
        mid: function (x, z) { K.budVase(x, z, 30, M.ceramic); },
        banq: { kind: 'plain', d: 23, m: M.sofa, baseM: M.feature, capM: M.wood, cushions: 30 },
        booth: { kind: 'plain', d: 22, m: M.sofa, baseM: M.feature, capM: M.wood, cushions: 23 },
        host: { m: M.feature, topM: M.wood },
        station: { front: 'panel', n: 3, legs: 'peg', topM: M.wood, lift: 7, trayM: M.wood },
        A: function () {
          K.backBar(P.bar[0], P.bar[1], { m: M.joinery, topM: M.wood, backM: M.tile, front: 'panel', things: 'jars', top: 98, ys: [54, 70, 85], shelfM: M.wood });
          doorAndPass(M.wood, M.wood);
          K.rail(P.pass[1] + 5, W, 40, M.trim);
        },
        B: function () {
          windows(); K.rail(0, L, 40, M.trim);
          P.win.forEach(function (w) { K.shutters(w[0], w[1], 36, WT, { m: M.feature, open: 64, part: .5 }); });
        },
        C: function () { shop({ m: M.trim, riser: 20, riserM: M.feature, pane: 40, grid: true }); },
        D: function () {
          K.rail(0, L, 40, M.trim);
          P.twos.forEach(function (z, i) { if (i % 2 === 0 && i + 1 < P.twos.length) { var c = L - (z + P.twos[i + 1]) / 2; K.picture(c - 19, 54, c + 19, 98, i / 2 % 3, M.wood, 3.4); } });
        },
        ceiling: function () {
          K.plainCeiling(W, L, H, M.trim, null, 6);
          K.ceilingDetail('beams', W, L, H, { n: Math.round(L / 42) - 1, m: M.wood, w: 3.5, d: 8 });
          group('furn'); piece('light', 'none');
          P.fans.forEach(function (f) { K.ceilingFan(f[0], f[1], H, 24, 27, { m: M.metal, bladeM: M.wood }); glow(f[0], H - 27, f[1], 10, .12); });
          /* strings of bulbs looped from rafter to rafter */
          var n = Math.round(L / 42);
          P.strings.forEach(function (x, k) {
            tube(function (s) { var t = s * n; return [x, H - 8.4 - 3.4 * Math.sin(PI * (t - Math.floor(t))), 8 + (L - 16) * s]; }, .09, n * 6, 3, M.black);
            for (var i = 0; i < n * 3; i++) { var s = (i + .5) / (n * 3), t = s * n; K.orb(x, H - 9.6 - 3.4 * Math.sin(PI * (t - Math.floor(t))), 8 + (L - 16) * s, .85, M.bulb, 6); }
            for (var j = 0; j < 4; j++) glow(x, H - 12, L * (j + .5) / 4, 22, .035);
          });
        },
        counter: function (len) {
          K.counter(len, { h: 42, m: M.joinery, topM: M.wood, front: 'tile', over: 8, rail: M.metal });
          [[16, 9], [len - 16, 9]].forEach(function (q) { hurricane(q[0], q[1], 42); glow(P.bar[0] + q[0], 48, 54 + q[1], 8, .1); });
          /* glass jars with something in them */
          [len * .36, len * .36 + 8, len * .36 + 16].forEach(function (x, i) {
            K.liteBottle(x, 8, 42, 5 + i, 2.4, [M.pot, M.accent, M.linen][i], 1);
            inGroup('clear', function () { K.liteBottle(x, 8, 42, 9, 2.8, M.clear, 1); });
          });
        },
        decor: function () {
          P.plants.slice(0, 2).forEach(function (p, i) { piece('plant', 'round'); K.palm(p[0], p[1], 9 - i, 15, P.palm + 4 - i * 10, 7, 5 + i * 6, M.pot); });
          piece('plant', 'round'); K.palm(20, 30, 9, 15, P.palm - 4, 7, 23, M.pot);
        }
      };

      /* ---- smoke and ember: charred timber cladding, blackened steel, oxblood leather in channels, polished
              concrete, a live-fire counter under a copper hood, a wine wall behind mesh, a spot on every table ---- */
      ST.ember = {
        bx: 1.5, cover: 'fine', coverO: { chargerM: M.black }, cornice: false, skirt: { A: [], D: [] },
        bands: function (k) { return k === 'A' || k === 'D' ? [[0, H, M.feature]] : [[0, H, M.paint]]; },
        chair: function () { K.cafeChair('uph', { m: M.fabric, frameM: M.black, backH: 32 }); },
        stool: function () { K.barStool({ kind: 'saddle', m: M.sofa, frameM: M.black, ringM: M.metal, back: 8 }); },
        top: function (cx, cz, w, d, kind) {
          if (kind === 'six') K.cafeTable(cx, cz, { shape: 'round', r: w / 2, m: M.wood, base: 'pedestal', baseM: M.black, foot: 16, th: 2.8 });
          else K.cafeTable(cx, cz, { shape: 'rect', w: w, d: d, m: M.wood, base: kind === 'four' ? 'trestle' : 'pedestal', baseM: M.black, th: 2.8, edge: .25 });
        },
        mid: function (x, z) { K.tableLight(x, z, 30); },
        banq: { kind: 'channel', d: 24, backH: 46, m: M.sofa, baseM: M.black, capM: M.metal, pitch: 6 },
        booth: { kind: 'channel', d: 22, backH: 56, m: M.sofa, baseM: M.black, capM: M.metal, pitch: 5.75 },
        host: { m: M.feature, topM: M.stone },
        station: { front: 'plain', n: 3, legs: 'plinth', topM: M.stone, lift: 4, handles: false, trayM: M.black },
        A: function () {
          K.backBar(P.bar[0], P.bar[1], { m: M.joinery, topM: M.stone, backM: M.tile, front: 'plain', things: 'crockery', top: 80, ys: [58], updep: 9, handles: false, shelfM: M.black, seed: 17 });
          doorAndPass(M.black, M.stone);
          /* firewood stacked under the pass */
          var u0 = P.pass[0], u1 = P.pass[1], n = Math.floor((u1 - u0 - 2) / 6.2);
          for (var r = 0; r < 5; r++) for (var i = 0; i < n - (r % 2); i++) (function (u, y) {
            tube(function (s) { return [u, y, 1 + 13 * s]; }, 2.9, 1, 7, M.wood);
            K.surf(K.range(7), [0, 1], function (s, t) { var a = 2 * PI * s; return [u + 2.9 * t * Math.cos(a), y + 2.9 * t * Math.sin(a), 14]; }, M.linen, { n: function () { return [0, 0, 1]; } });
          })(u0 + 4.2 + i * 6.2 + (r % 2) * 3.1, 3 + r * 5.4);
          [[u0 - 1, u0], [u1, u1 + 1]].forEach(function (q) { box(q[0], 0, 0, q[1], 31, 15, M.black, 30, 'z'); });
          [0, 48, 96, 144, 192, 240, 288].forEach(function (u) { if (u > 1 && u < W - 1 && (u < P.bar[0] - 2 || u > P.bar[1] + 2) && (u < P.pass[0] - 4 || u > P.pass[1] + 4) && (u < P.wc[0] - 5 || u > P.wc[1] + 5)) box(u - .25, 0, 0, u + .25, H, .5, M.black, 30, 'z'); });
        },
        B: function () { windows(); },
        C: function () { shop({ m: M.black, riser: 0, pane: 36, grid: true }); },
        D: function () {
          K.wineWall(L - P.wine[1], L - P.wine[0], 16, 122, { m: M.black, backM: M.joinery, cell: 6.5 });
          /* a copper light on the cladding between every two tables */
          for (var i = 0; i < P.twos.length - 1; i++) {
            var u = L - (P.twos[i] + P.twos[i + 1]) / 2, y = 78;
            box(u - 2, y - 8, 0, u + 2, y + 8, .6, M.black, 30, 'z');
            tube(function (s) { return [u, lerp(y - 7, y + 7, s), 2.4]; }, 1.7, 1, 8, M.metal);
            plane([u - 1.2, y + 7.05, 3.6], [2.4, 0, 0], [0, 0, -2.4], M.led, 12); plane([u - 1.2, y - 7.05, 1.2], [2.4, 0, 0], [0, 0, 2.4], M.led, 12);
            glow(4, y, L - u, 12, .09, 'D');
          }
          for (var b = 48; b < L - P.wine[1] - 4; b += 48) box(b - .25, 0, 0, b + .25, H, .5, M.black, 30, 'z');
        },
        ceiling: function () {
          K.plainCeiling(W, L, H, M.feature, null, 6);
          K.lightTrough(30, 30, W - 30, L - 30, H - 10, { m: M.metal, w: 6, h: 4 });
          var spots = TABLES.map(function (t) { return [t[0], t[1], 1.4]; });
          P.twos.forEach(function (z) { spots.push([39, z, 1.4]); });
          P.booths.forEach(function (z) { spots.push([W - 24.5, z, 1.4]); });
          P.sides.forEach(function (z) { spots.push([W - 17.5, z, 1.4]); });
          P.stools.forEach(function (x, i) { if (i % 2 === 0) spots.push([x + 14, 84, 1.4]); });
          spots.push([DOOR, L - 40, 1.4]);
          K.downlights(spots, H);
          spots.forEach(function (p) { glows.push([p[0], H - .5, p[1], 4, .28, 'ceil']); });
          /* the hood over the fire */
          group('furn'); piece('hood', 'none');
          K.hood(BAR - 34, 31, BAR + 34, 55, 88, H, { m: M.metal, rise: 24 });
        },
        counter: function (len) {
          K.counter(len, { h: 42, m: M.feature, backM: M.black, topM: M.stone, front: 'slat', rail: M.metal, toe: true, over: 9 });
          var c = len / 2;
          rbox(c - 30, 0, -20, c + 30, 35, -2.4, .4, M.black, 30);                   // the grill: a steel box, a bed of embers, a grate
          plane([c - 28, 35.3, -4], [56, 0, 0], [0, 0, -14.4], M.onyx, 5);
          for (var x = c - 27; x <= c + 27.01; x += 3) box(x - .18, 35.9, -19, x + .18, 36.3, -3.4, M.black, 60);
          [[-16, -9, .4], [2, -12, -.3], [15, -8, .2]].forEach(function (q) { tube(function (s) { return [c + q[0] - 5 + 10 * s, 37.6, q[1] + q[2] * 10 * (s - .5)]; }, 1.3, 1, 6, M.black); });
          glow(P.bar[0] + c, 44, 54 - 11, 30, .09); glow(P.bar[0] + c - 16, 39, 54 - 11, 12, .12); glow(P.bar[0] + c + 16, 39, 54 - 11, 12, .12);
          K.tray(8, 5, 28, 17, 42, M.metal);
          [[13, 9], [19, 12], [24, 8]].forEach(function (q) { K.liteBottle(q[0], q[1], 42.35, 9.5, 1.5, M.black, 0); });
        },
        decor: function () {
          /* two tall steel planters of dry branches by the door */
          [P.plants[0], P.plants[1]].forEach(function (p, i) {
            piece('planter');
            rbox(p[0] - 8, 0, p[1] - 8, p[0] + 8, 30, p[1] + 8, .4, M.black, 30);
            K.reseed(51 + i);
            for (var k = 0; k < 9; k++) (function (a, l, h) { tube(function (s) { return [p[0] + Math.cos(a) * l * s * s, 30 + h * s, p[1] + Math.sin(a) * l * s * s]; }, function (s) { return .5 - .35 * s; }, 4, 4, M.bark); })(K.rnd() * 2 * PI, 6 + K.rnd() * 14, 34 + K.rnd() * 26);
          });
        }
      };

      /* ---- garden conservatory: a white steel and glass roof over the middle, sage panelling to dado height,
              pale terrazzo, marble tables on iron, rattan chairs, a velvet banquette, a patisserie counter with a
              glass case, a tree at the centre, globes at three heights ---- */
      ST.conservatory = {
        bx: 1.5, cover: 'casual', coverO: {},
        bands: function () { return [[0, 42, M.feature], [42, H, M.paint]]; },
        chair: function () { K.cafeChair('rattan', { m: M.accent, frameM: M.black }); },
        stool: function () { K.barStool({ m: M.accent, frameM: M.metal, ringM: M.metal, back: 7 }); },
        top: function (cx, cz, w, d, kind) {
          if (kind === 'six') K.cafeTable(cx, cz, { shape: 'round', r: w / 2, m: M.stone, base: 'iron', baseM: M.black, foot: 17 });
          else if (kind === 'two' || kind === 'side') K.cafeTable(cx, cz, { shape: 'round', r: 13.5, m: M.stone, base: 'iron', baseM: M.black });
          else K.cafeTable(cx, cz, { shape: 'rect', w: w, d: d, m: M.stone, base: kind === 'four' ? 'twin' : 'pedestal', baseM: M.black });
        },
        mid: function (x, z) { K.budVase(x, z, 30, M.pot); },
        banq: { kind: 'channel', d: 24, backH: 40, m: M.sofa, baseM: M.feature, capM: M.metal, pitch: 5 },
        booth: { kind: 'channel', d: 22, backH: 44, m: M.sofa, baseM: M.feature, capM: M.metal, pitch: 5.75 },
        host: { m: M.feature, topM: M.stone, front: 'flute' },
        station: { front: 'panel', n: 3, legs: 'plinth', topM: M.stone, lift: 4 },
        A: function () {
          K.backBar(P.bar[0], P.bar[1], { m: M.joinery, topM: M.stone, backM: M.tile, front: 'panel', things: 'crockery', top: 98, ys: [54, 70, 85], handleM: M.metal, seed: 23 });
          doorAndPass(M.trim, M.stone);
          K.rail(P.pass[1] + 5, W, 42, M.feature);
        },
        B: function () { windows(); K.rail(0, L, 42, M.feature); K.panels(5, P.win[0][0] - 12, 7, 37, Math.max(1, Math.round((P.win[0][0] - 17) / 40)), 4, M.feature); },
        C: function () { shop({ m: M.trim, riser: 22, riserM: M.feature, pane: 32, grid: true }); },
        D: function () {
          K.rail(0, L, 42, M.feature);
          K.panels(5, L - 5, 7, 37, Math.round(L / 46), 4, M.feature);
          /* white trellis over the banquette, a climber finding its way up each */
          var u0 = L - P.banq[1] + 8, u1 = L - P.banq[0] - 8, n = Math.round((u1 - u0) / 110), w = (u1 - u0 - (n - 1) * 14) / n;
          for (var i = 0; i < n; i++) {
            var a = u0 + i * (w + 14);
            K.lattice(a, 52, a + w, 118, .3, { cell: 9, w: .9, m: M.trim, depth: .7, frameM: M.trim });
            K.reseed(61 + i);
            for (var k = 0; k < 46; k++) { var t = K.rnd(), u = a + w * (.5 + (K.rnd() - .5) * (.25 + .7 * t)), y = 52 + 62 * t * (.6 + .4 * K.rnd()); K.leafAt([u, y, 1.4], [K.rnd() - .5, .2 + K.rnd() * .5, .5], 4 + K.rnd() * 3, 2); }
            tube(function (s) { return [a + w * (.5 + .12 * Math.sin(s * 7)), 44 + 62 * s, 1.3]; }, .3, 8, 4, M.bark);
          }
        },
        ceiling: function () {
          var R = P.roof;
          K.plainCeiling(W, L, H, M.trim, [R.x[0], R.z[0], R.x[1], R.z[1]], 6);
          K.rooflight(R.x[0], R.z[0], R.x[1], R.z[1], H, R.nx, R.nz, { m: M.trim, up: 18 });
          group('furn'); piece('light', 'none');
          var drops = [.30, .38, .46], n = 0;
          var globe = function (x, z, r) { var g = K.pendant(x, z, H, Math.round(H * drops[n++ % 3]), 'globe', { r: r || 5.5, m: M.metal }); glow(g[0], g[1] + 2, g[2], 14, .1); };
          overTables(function (x, z) { globe(x, z); });
          P.twos.forEach(function (z) { globe(39, z, 4.6); });
          P.booths.concat(P.sides).forEach(function (z) { globe(W - 24, z, 4.6); });
          [-1, 0, 1].forEach(function (k) { globe(BAR + k * (P.bar[1] - P.bar[0]) * .3, 68, 4.6); });
          piece('hanging-plants', 'none');
          [.17, .5, .83].forEach(function (t, i) { K.hangPlanter(R.x[0] - 13, lerp(R.z[0], R.z[1], t), H, 26 + (i % 2) * 6, 5, 71 + i); K.hangPlanter(R.x[1] + 13, lerp(R.z[0], R.z[1], t), H, 30 - (i % 2) * 6, 5, 81 + i); });
        },
        counter: function (len) {
          K.counter(len, { h: 38, m: M.joinery, topM: M.stone, front: 'panel', over: 6, band: M.metal });
          var c1 = Math.round(len * .58);
          K.displayCase(8, 3, c1, 21, 38, 17, { m: M.metal });
          /* cake stands under glass domes on the rest of the counter */
          [c1 + 16, c1 + 34].forEach(function (x, i) {
            if (x > len - 10) return;
            lathe(x, 11, [[0, 38], [3, 38], [.8, 39], [.8, 42 + i * 2], [6, 43 + i * 2], [6, 43.5 + i * 2], [0, 43.5 + i * 2]], 12, M.ceramic, { step: 99 });
            lathe(x, 11, [[4, 43.5 + i * 2], [4, 46.2 + i * 2], [0, 46.2 + i * 2]], 12, i ? M.accent : M.linen, { step: 99 });
            inGroup('clear', function () { K.orb(x, 44 + i * 2, 11, 5.6, M.clear, 12, 1.1); });
          });
        },
        decor: function () {
          piece('tree', 'round'); K.shadeTree(P.tree[0], P.tree[1], 11, 18, Math.min(112, H - 30), 5, M.pot, P.W > 300 ? 30 : 24);
          [0, 1, 2].forEach(function (k) { var a = k * 2 * PI / 3 + .5; plane([P.tree[0] + 6 * Math.cos(a) - 1, 16.8, P.tree[1] + 6 * Math.sin(a) + 1], [2, 0, 0], [0, 0, -2], M.led, 12); });
          glow(P.tree[0], 30, P.tree[1], 24, .06);
          piece('plant', 'round'); K.bush(P.plants[0][0], P.plants[0][1], 0, 9, 18, 40, 16, 33, M.pot);
          piece('plant', 'round'); K.palm(P.plants[1][0], P.plants[1][1], 9, 16, P.palm - 4, 7, 13, M.pot);
          piece('plant', 'round'); K.bush(P.plants[2][0], P.plants[2][1], 0, 7, 14, 28, 12, 37, M.pot);
        }
      };

      T = ST[style] || ST[STYLES[0]];

      /* ---------------- walls ---------------- */
      K.walls(spec, function (k) { piece('wall', 'none'); T[k](); }, { skirt: T.skirt || {}, cornice: T.cornice, bands: T.bands, step: 4 });

      /* ---------------- floor and furniture ---------------- */
      K.floor(W, L, 4);
      group('furn');
      piece('banquette');
      put(T.bx, P.banq[1], 1, 0, function () { K.banquette(P.banq[1] - P.banq[0], T.banq); });
      P.twos.forEach(two);
      P.fours.forEach(function (t) { four(t[0], t[1]); });
      P.booths.forEach(booth);
      P.sides.forEach(side);
      if (P.round) six(P.round[0], P.round[1]);
      /* the bar: the counter with its staff side to the wall, the stools in front */
      piece('counter');
      put(P.bar[0], 54, 0, 1, function () { T.counter(P.bar[1] - P.bar[0]); });
      P.stools.forEach(function (x) { piece('stool', 'round'); put(x, 94, 0, -1, T.stool); });
      if (P.host) { piece('host'); put(P.host[0], P.host[1], 0, 1, function () { K.hostStand(T.host); }); glow(P.host[0] + 8, 54, P.host[1] - 3, 7, .1); }
      station(T.station);
      T.decor();

      /* ---------------- ceiling and the lights hung from it ---------------- */
      group('furn'); piece('ceiling', 'none');
      T.ceiling();
      return { rug: [W / 2, L / 2, W / 2, L / 2], glows: glows };
    }

    var spec = {
      id: P.id, name: P.name, WALLS: WALLS, size: [W, L], H: H, Hc: H, make: make, styles: STYLES,
      openings: P.win.map(function (w) { return { wall: 'B', u: w, kind: 'window' }; }).concat([
        { wall: 'C', u: [W - P.shop[1], W - P.door[1]], kind: 'window' }, { wall: 'C', u: [W - P.door[0], W - P.shop[0]], kind: 'window' },
        { wall: 'C', u: [W - P.door[1], W - P.door[0]], kind: 'door' }, { wall: 'A', u: P.wc, kind: 'door' }]),
      skirt: {},
      through: ['sheer', 'daylight', 'frost'],
      emit: { daylight: [2.1, 2.2, 2.4], onyx: [7, 2.6, .7] },
      softboxes: [
        [[.34, .35, .38], [P.shop[0], 14, L - 6], [P.shop[1] - P.shop[0], 0, 0], [0, H - 44, 0], [0, 0, -1]],
        [[.2, .207, .22], [W - 7, 30, P.win[0][0] - 10], [0, 0, P.win[P.win.length - 1][1] - P.win[0][0] + 20], [0, WT - 30, 0], [-1, 0, 0]],
        [[.06, .06, .062], [40, H - 3, 40], [W - 80, 0, 0], [0, 0, L - 80], [0, -1, 0]]
      ].concat(P.win.map(function (w) { return [[1.2, 1.1, .92], [W - 7, 36.5, w[0] + .5], [0, 0, w[1] - w[0] - 1], [0, 44, 0], [-.6, -.76, .25], 80]; })),
      view: {
        exposure: 1.45, balance: [1.0, .985, .965],
        start: { yaw: 34, pitch: 38 }, centre: [W / 2, 30, L / 2],
        entry: [DOOR, L - 38], look: [W / 2 - 6, 50, 70],
        env: [W / 2, 60, L / 2], rug: [W / 2, L / 2, W / 2, L / 2],
        glows: []
      }
    };

    /* the controls (js/configurator.js): parts with their options, and the four themes */
    spec.ui = {
      tab: P.name === 'Bistro' ? 'Bistro' : 'Restaurant', title: P.name, blurb: P.blurb,
      strip: [['paint', 1], ['feature', 1], ['wood', 1], ['seats', .8], ['floor', 1.2]],
      parts: [
        { id: 'paint', name: 'Walls', note: 'The plaster on the walls', opts: [
          ['lime', 'Lime plaster', '#f3e7d3', { paint: '#f3e7d3' }],
          ['white', 'Whitewash', '#f4f1e8', { paint: '#f4f1e8' }],
          ['smoke', 'Smoked plaster', '#2e2b29', { paint: '#2e2b29' }],
          ['cream', 'Garden cream', '#eef0e6', { paint: '#eef0e6' }],
          ['blush', 'Blush', '#ead2c3', { paint: '#ead2c3' }],
          ['stone', 'Warm stone', '#d9d0c0', { paint: '#d9d0c0' }]
        ] },
        { id: 'feature', name: 'Wall treatment', note: 'The niches, the dado and shutters, the cladding or the panelling', opts: [
          ['rose', 'Rose plaster', '#cf9c7c', { feature: '#cf9c7c', featureGrain: 0 }],
          ['teal', 'Sea teal', '#2f6f6a', { feature: '#2f6f6a', featureGrain: 0 }],
          ['char', 'Charred timber', '#2a2623', { feature: '#2a2623', featureGrain: 1 }],
          ['sage', 'Sage', '#8fa58a', { feature: '#8fa58a', featureGrain: 0 }],
          ['indigo', 'Indigo', '#33466b', { feature: '#33466b', featureGrain: 0 }],
          ['ochre', 'Ochre', '#c99a4a', { feature: '#c99a4a', featureGrain: 0 }]
        ] },
        { id: 'floor', name: 'Floor', note: 'Chequered stone, patterned tile, concrete or terrazzo', opts: [
          ['chequer', 'Marble & Kota chequer', ['#f1ece2', '#8d9287'], { floor: '#f1ece2', floorB: '#8d9287', floorKind: 6 }],
          ['cement', 'Patterned cement tile', ['#f1ede2', '#2f6f6a'], { floor: '#f1ede2', floorB: '#2f6f6a', floorKind: 7 }],
          ['concrete', 'Polished concrete', ['#5f5c58', '#4c4a47'], { floor: '#5f5c58', floorB: '#4c4a47', floorKind: 9 }],
          ['terrazzo', 'Pale terrazzo', ['#e0ddd0', '#a9a392'], { floor: '#e0ddd0', floorB: '#a9a392', floorKind: 4 }],
          ['planks', 'Oak planks', ['#a7845c', '#8c6a45'], { floor: '#a7845c', floorB: '#8c6a45', floorKind: 1 }],
          ['kota', 'Kota stone', ['#8f9486', '#767b6e'], { floor: '#8f9486', floorB: '#767b6e', floorKind: 2 }]
        ] },
        { id: 'wood', name: 'Tables and chairs', note: 'The timber of the tables, the chairs and the beams', opts: [
          ['sheesham', 'Sheesham', '#6b3f22', { wood: '#6b3f22', woodGrain: 1 }],
          ['teak', 'Teak', '#9a6a3a', { wood: '#9a6a3a', woodGrain: 1 }],
          ['smoked', 'Smoked oak', '#3a2b21', { wood: '#3a2b21', woodGrain: .8 }],
          ['ash', 'Pale ash', '#d2c1a3', { wood: '#d2c1a3', woodGrain: .8 }],
          ['walnut', 'Walnut', '#5a3a26', { wood: '#5a3a26', woodGrain: 1 }]
        ] },
        { id: 'seats', name: 'Banquette', note: 'The banquette and the booths', opts: [
          ['print', 'Block-print cream', '#e6d2b0', { sofa: '#e6d2b0', sheen: .3, gloss: 0 }],
          ['canvas', 'Sailcloth', '#e9e2d0', { sofa: '#e9e2d0', sheen: .3, gloss: 0 }],
          ['oxblood', 'Oxblood leather', '#571714', { sofa: '#571714', sheen: .5, gloss: .55 }],
          ['velvet', 'Forest velvet', '#35604f', { sofa: '#35604f', sheen: 1, gloss: 0 }],
          ['tan', 'Tan leather', '#a8642f', { sofa: '#a8642f', sheen: .5, gloss: .5 }],
          ['ink', 'Ink velvet', '#27344f', { sofa: '#27344f', sheen: 1, gloss: 0 }]
        ] },
        { id: 'accent', name: 'Cushions and seat pads', note: 'The bolsters, the cushions and the pads on the chairs', opts: [
          ['madder', 'Madder red', '#9b2d20', { accent: '#9b2d20' }],
          ['mustard', 'Mustard', '#e2b23c', { accent: '#e2b23c' }],
          ['ember', 'Ember', '#8a2a22', { accent: '#8a2a22' }],
          ['terracotta', 'Terracotta', '#d9826a', { accent: '#d9826a' }],
          ['indigo', 'Indigo', '#33466b', { accent: '#33466b' }],
          ['olive', 'Olive', '#7b7a45', { accent: '#7b7a45' }]
        ] },
        { id: 'joinery', name: 'Counter and back bar', note: 'The counter, the shelves behind it and the service station', opts: [
          ['sheesham', 'Sheesham', '#5f3a22', { joinery: '#5f3a22', joineryGrain: 1 }],
          ['white', 'White paint', '#ece8dc', { joinery: '#ece8dc', joineryGrain: 0 }],
          ['black', 'Blackened oak', '#1f1d1c', { joinery: '#1f1d1c', joineryGrain: .5 }],
          ['sage', 'Sage paint', '#8fa58a', { joinery: '#8fa58a', joineryGrain: 0 }],
          ['teak', 'Teak', '#8a6440', { joinery: '#8a6440', joineryGrain: 1 }]
        ] },
        { id: 'stone', name: 'Stone', note: 'The arches, the counter top and the stone table tops', opts: [
          ['sandstone', 'Pink-buff sandstone', ['#e4c9a8', '#d5b692'], { stone: '#e4c9a8', vein: '#d5b692' }],
          ['white', 'White marble', ['#f2f0ea', '#9a9a94'], { stone: '#f2f0ea', vein: '#9a9a94' }],
          ['soapstone', 'Soapstone', ['#2b2a29', '#6b655e'], { stone: '#2b2a29', vein: '#6b655e' }],
          ['kota', 'Kota green', ['#8d9287', '#767b6e'], { stone: '#8d9287', vein: '#767b6e' }],
          ['travertine', 'Travertine', ['#d6c4a4', '#a88c63'], { stone: '#d6c4a4', vein: '#a88c63' }]
        ] },
        { id: 'fittings', name: 'Metal', note: 'The lights, the rails, the edges and the hood', opts: [
          ['brass', 'Brass', '#c39a52', { metal: [.56, .40, .17], rough: 1.5 }],
          ['iron', 'Black iron', '#2a2a2a', { metal: [.05, .05, .05], rough: 3.2 }],
          ['copper', 'Hammered copper', '#c4703a', { metal: [.56, .25, .12], rough: 1.7 }],
          ['soft', 'Soft brass', '#b89a5a', { metal: [.46, .35, .16], rough: 1.9 }],
          ['nickel', 'Nickel', '#b8b6b0', { metal: [.5, .5, .49], rough: 2 }]
        ] },
        { id: 'light', name: 'Lamp light', note: 'The colour of the lamps and the lanterns', opts: [
          ['warm', 'Warm', '#f2c98c', { light: 'warm' }],
          ['neutral', 'Neutral', '#f4dcb6', { light: 'neutral' }],
          ['white', 'Cool white', '#f1e8d8', { light: 'white' }]
        ] }
      ],
      looks: [
        { id: 'haveli', name: 'Haveli courtyard', line: 'Sandstone arches, chequered marble and Kota, sheesham and brass, pierced lanterns',
          set: { paint: 'lime', feature: 'rose', floor: 'chequer', wood: 'sheesham', seats: 'print', accent: 'madder', joinery: 'sheesham', stone: 'sandstone', fittings: 'brass', light: 'warm' },
          extra: { trim: '#f3ead9', linen: '#f1e9da', ceramic: '#f0ece3', pot: '#a8573a', cane: '#c4a679', fabric: '#e6d2b0', tile: '#e4c9a8', art: ['#e7d6b8', '#9b2d20', '#3b2a20'], mix: [1.5, .7], night: { day: .03, lamps: 2.6 }, exposure: 1 } },
        { id: 'coastal', name: 'Coastal verandah', line: 'Whitewash, patterned cement tile, teak rafters, shutters, cane and fans',
          set: { paint: 'white', feature: 'teal', floor: 'cement', wood: 'teak', seats: 'canvas', accent: 'mustard', joinery: 'white', stone: 'white', fittings: 'iron', light: 'neutral' },
          extra: { trim: '#f6f3ea', linen: '#f1ede2', ceramic: '#f0ede4', pot: '#b9694a', cane: '#d0b07c', fabric: '#e9e2d0', tile: '#3c8a84', tileA: [2, [4, 4, .06, 0], '#2f6f6a'], art: ['#f1ede2', '#2f6f6a', '#e2b23c'], mix: [1.6, .55], night: { day: .03, lamps: 2.1 }, exposure: 1.02 } },
        { id: 'ember', name: 'Smoke & ember', line: 'Charred timber, oxblood leather, concrete, a live fire under a copper hood',
          set: { paint: 'smoke', feature: 'char', floor: 'concrete', wood: 'smoked', seats: 'oxblood', accent: 'ember', joinery: 'black', stone: 'soapstone', fittings: 'copper', light: 'warm' },
          extra: { trim: '#2a2725', linen: '#d9cdb8', ceramic: '#cfc8bb', pot: '#3a2f29', cane: '#8a6a45', fabric: '#27221f', tile: '#1d1c1b', tileA: [2, [3, 6, .05, .5], '#2b2927'], art: ['#2a2623', '#c4703a', '#6e1f1b'], mix: [.75, 1.4], night: { day: .02, lamps: 3, exposure: 2 }, dayExposure: 1.12, exposure: 1.08 } },
        { id: 'conservatory', name: 'Garden conservatory', line: 'A glass roof, sage panelling, marble and rattan, a tree, globes at three heights',
          set: { paint: 'cream', feature: 'sage', floor: 'terrazzo', wood: 'ash', seats: 'velvet', accent: 'terracotta', joinery: 'sage', stone: 'white', fittings: 'soft', light: 'neutral' },
          extra: { trim: '#f6f6f0', linen: '#f3f1e8', ceramic: '#f2efe7', pot: '#c97f62', cane: '#d9b48a', fabric: '#5f7a66', tile: '#f1efe8', tileA: [2, [3, 6, .05, .5], '#e2dfd4'], art: ['#eef0e6', '#8fa58a', '#d9826a'], mix: [1.05, .6], night: { day: .03, lamps: 3 }, exposure: 1 } }
      ]
    };
    return spec;
  }

  var restaurant = room(PLANS.restaurant);      /* the bistro has its own file and its own themes: js/room-bistro.js */
  if (typeof module !== 'undefined' && module.exports) module.exports = restaurant;
  else { host.Rooms = host.Rooms || {}; host.Rooms.restaurant = restaurant; }
})(this);
