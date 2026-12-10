/* The bakery (16 ft by 30 ft, 10 ft 6 in ceiling, eight seats): one finished design, "Bread wall".
   The shopfront and its double door on the south wall. Down the west side a counter 18 ft long: a curved glass
   cake case at the door end, a cold case, the till, then a marble length with a brass scale, cakes under glass
   domes and a roll of brown paper. Behind it, on cream glazed brick, the bread wall: six rows of tilted birch
   shelves with a lip, every row a different bread, a warm line of light over each. At the back, through a glazed
   screen, the bakehouse: a three-deck oven, a floured work table and a rack of trays with the peel. Three small
   tables down the east wall and a window bench by the door.
   The shelves, loaves, cake case, chairs, tables, bench and lamps are this room's own: built here, not in the kit.
   Built on js/kit.js, js/forms.js, js/fixtures.js, js/furniture.js and js/kit-commercial.js. After any change
   here run:  node tools/bake.js bakery 600 bread
   World: x west to east, z from the bakehouse wall (0) to the shopfront. */
(function (host) {
  'use strict';
  var PI = Math.PI;
  var W = 192, L = 360, H = 126;
  var STYLES = ['bread'];
  var WALLS = {
    A: { len: W, o: [0, 0, 0], U: [1, 0, 0], N: [0, 0, 1] },          // the bakehouse's back wall: the oven
    B: { len: L, o: [W, 0, 0], U: [0, 0, 1], N: [-1, 0, 0] },         // the tables
    C: { len: W, o: [W, 0, L], U: [-1, 0, 0], N: [0, 0, -1] },        // the shopfront (u = W - x)
    D: { len: L, o: [0, 0, L], U: [0, 0, -1], N: [1, 0, 0] }          // the bread wall (u = L - z)
  };
  var SCREEN = 96, SDOOR = [62, 90];                                   // the glazed screen across the room, its door
  var BAR = [112, 328], CX0 = 50, CD = 26, CH = 36;                    // the counter: its run along z, its staff edge, depth, height
  var BW = [L - BAR[1] + 2, L - BAR[0] - 2];                           // the bread wall on wall D (u)
  var BAYS = 4, ROWS = [37, 51, 65, 79, 93, 107], SD = 13, TILT = .2;   // shelves: rows (y), depth, tilt (rad)
  var TABLES = [136, 204, 272], TX = 168;                               // the small tables by z, and their x
  var DOOR = [112, 148], SHOP = [6, 186];                              // the shopfront door and glazing, by x
  var BENCH = [150, 188], BT = [169, 322];                             // the window bench by x, its table
  var DOWN = [[118, 128], [118, 196], [118, 262], [118, 330], [26, 150], [26, 232], [26, 312], [52, 44], [138, 44], [104, 74]];
  var LAMPS = [[96, 152], [96, 220], [96, 288]];                       // the bells over the counter front
  var BEAMS = [20, 58, 112, 144, 176, 212, 240, 280, 304, 336];       // the birch joists across the ceiling, clear of every cord and downlight
  var WT = [14, 104, 334, 354];                                        // the marble work table in the left window: x0, x1, z0, z1

  function make(K, style) {
    var M = K.M, box = K.box, rbox = K.rbox, tube = K.tube, lathe = K.lathe, plane = K.plane, surf = K.surf, piece = K.piece, group = K.group, put = K.put, inGroup = K.inGroup, lerp = K.lerp, nest = K.nest;
    var glows = [];
    var glow = function (x, y, z, r, k, tag) { glows.push([x, y, z, r, k, tag || null]); };
    var range = function (n) { var a = []; for (var i = 0; i <= n; i++) a.push(i / n); return a; };

    /* ================= loaves (in a shelf's own frame: u along it, y up from the board, d out of the wall) ================= */
    function crust(k) { return k % 3 === 0 ? M.pot : k % 3 === 1 ? M.fabric : M.accent; }
    /* a round boule with a cross scored in it */
    function boule(u, d, r, m) {
      lathe(u, d, [[0, 0], [r * .92, 0], [r, r * .25], [r * .86, r * .62], [r * .5, r * .86], [0, r * .92]], 14, m, { step: 99 });
      box(u - r * .55, r * .84, d - .18, u + r * .55, r * .93, d + .18, M.linen, 99, 'y'); box(u - .18, r * .84, d - r * .55, u + .18, r * .93, d + r * .55, M.linen, 99, 'y');
    }
    /* a long loaf, pointed at both ends: a tube that swells in the middle, flattened on the board */
    function batard(p0, p1, r, m) {
      tube(function (s) { return [lerp(p0[0], p1[0], s), lerp(p0[1], p1[1], s), lerp(p0[2], p1[2], s)]; }, function (s) { return Math.max(.25, r * Math.pow(Math.sin(PI * s), .55)); }, 8, 7, m);
    }
    /* a plaited loaf: three strands round a line */
    function plait(u0, u1, d, r, m) {
      for (var k = 0; k < 3; k++) (function (ph) {
        tube(function (s) { var a = s * 6 * PI + ph, sw = Math.pow(Math.sin(PI * s), .5); return [lerp(u0, u1, s), r * 1.1 + r * .55 * Math.sin(a) * sw, d + r * .8 * Math.cos(a) * sw]; },
          function (s) { return Math.max(.3, r * .62 * Math.pow(Math.sin(PI * s), .45)); }, 18, 6, m);
      })(k * 2 * PI / 3);
    }
    /* a tin loaf: square sides, a domed top */
    function tin(u, d, w, m) {
      rbox(u - w / 2, 0, d - 2.6, u + w / 2, 3.6, d + 2.6, .5, m, 99);
      surf(range(5), range(4), function (s, t) { var x = lerp(-w / 2 + .2, w / 2 - .2, s), a = lerp(0, PI, t); return [u + x, 3.5 + 1.5 * Math.sin(a), d - 2.4 * Math.cos(a)]; }, m, { out: function (p) { return [0, p[1] - 3.5, p[2] - d]; } });
    }
    /* six rows, every row a different bread (u0..u1 one bay) */
    function row(r, u0, u1) {
      var u, k = 0, w = u1 - u0;
      K.reseed(300 + r * 17 + Math.round(u0));
      if (r === 0) for (u = u0 + 5.4; u < u1 - 4; u += 10.6) boule(u, 6.8, 4.6, crust(k++));
      else if (r === 1) for (u = u0 + 4.5; u < u1 - 3; u += 7.2) batard([u - 1.2, 2.2, 1.5], [u + 1.2, 2.2, 11.5], 2.6, crust(k++ + 1));
      else if (r === 2) [4, 9].forEach(function (d, i) { for (u = u0 + 1.5 + (i % 2) * 6; u + 22 < u1; u += 25) batard([u, 1.75, d], [u + 22, 1.75, d + .6], 1.85, i === 1 ? M.accent : M.fabric); });
      else if (r === 3) for (u = u0 + 2; u + 16 < u1; u += 18) plait(u, u + 16, 6.6, 2.3, (k++ % 2) ? M.fabric : M.pot);
      else if (r === 4) for (u = u0 + 5.2; u < u1 - 4; u += 9.4) tin(u, 6.6, 8.2, crust(k++ + 2));
      else for (u = u0 + 9; u < u1 - 8; u += 17) {                     // small rolls heaped in wicker baskets
        rbox(u - 7.5, 0, 1.6, u + 7.5, 3.4, 11.8, .8, M.cane, 99);
        for (var i = 0; i < 8; i++) K.orb(u - 5 + (i % 4) * 3.3, 3.6, 4.2 + Math.floor(i / 4) * 4.6, 1.75, (i + r) % 3 ? M.fabric : M.pot, 8, .72);
      }
    }

    /* ================= the bread wall (wall axes) ================= */
    function breadWall() {
      var u0 = BW[0], u1 = BW[1], bw = (u1 - u0) / BAYS, ca = Math.cos(TILT), sa = Math.sin(TILT);
      /* cupboards under it, a birch top, uprights between the bays, a cap with the last line of light under it */
      piece('bread-wall', 'none');
      box(u0, 0, 0, u1, 3.5, 19, M.black, 30, 'z');
      box(u0, 3.5, 0, u1, 30.6, 20, M.wood, 12, 'z');
      for (var c = 0; c <= BAYS * 2; c++) { var cu = lerp(u0, u1, c / (BAYS * 2)); box(cu - .15, 4, 20, cu + .15, 30.4, 20.1, M.joinery, 99); if (c < BAYS * 2) K.rodX(cu + bw / 4 - 3, cu + bw / 4 + 3, 27.6, 20.8, .3, M.metal, 4); }
      rbox(u0 - 1, 30.6, 0, u1 + 1, 32.2, 21, .3, M.wood, 30);
      for (var b = 0; b <= BAYS; b++) { var ub = lerp(u0, u1, b / BAYS); box(ub - .8, 32.2, 0, ub + .8, 114, SD + 1.5, M.wood, 30, 'z'); }
      box(u0 - 1, 114, 0, u1 + 1, 117.5, SD + 3, M.wood, 30, 'z');
      for (b = 0; b < BAYS; b++) plane([lerp(u0, u1, b / BAYS) + .8, 32.2, .25], [(u1 - u0) / BAYS - 1.6, 0, 0], [0, 81.8, 0], M.glass, 4);   // the glow behind the loaves
      plane([u0, 113.9, 2], [u1 - u0, 0, 0], [0, 0, SD - 1], M.led, 30);
      ROWS.forEach(function (y, r) {
        for (b = 0; b < BAYS; b++) (function (a, z) {
          nest(K.frameOf([a, y, 0], [1, 0, 0], [0, ca, sa], [0, -sa, ca]), function () {
            box(0, -1, 0, z - a, 0, SD, M.wood, 30, 'z');                                   // the board, tilted towards the shop
            box(0, 0, SD - .8, z - a, 1.9, SD, M.wood, 30);                                 // its lip
            plane([.5, -1.05, 1.5], [z - a - 1, 0, 0], [0, 0, 2.4], M.led, 30);            // the warm line that lights the row under it
            piece('bread', 'none'); row(r, 0, z - a); piece('bread-wall', 'none');
          });
        })(lerp(u0, u1, b / BAYS) + .8, lerp(u0, u1, (b + 1) / BAYS) - .8);
      });
      for (b = 0; b < BAYS; b++) ROWS.forEach(function (y, r) { if (r % 2 === 0) glow(10, y - 3, L - lerp(u0, u1, (b + .5) / BAYS), 22, .05, 'D'); });
    }

    /* ================= the counter and what stands on it (counter frame: x from the door end, staff at z < 0) ================= */
    /* a cake case with a curved glass front that rises from the customer's edge to the back */
    function cakeCase(x0, x1) {
      var y0 = CH + 1.6, zc = 3, R = 19.5;
      box(x0, CH, 1.5, x1, y0, CD - 1.5, M.trim, 30);
      box(x0, CH, CD - 1.5, x1, y0, CD - .9, M.metal, 30, 'y');
      box(x0, y0 + R - 1, 1, x1, y0 + R + .6, zc + 3.2, M.ceramic, 30);                    // the steel top along the back
      plane([x0 + 1, y0 + R - 1.05, zc + 3.1], [x1 - x0 - 2, 0, 0], [0, 0, -2], M.led, 30);
      [x0, x1 - 1.2].forEach(function (x) { box(x, y0, 1.5, x + 1.2, y0 + R - 1, 3, M.ceramic, 30); });
      inGroup('clear', function () {
        surf(range(Math.round((x1 - x0) / 6)), range(10), function (s, t) { var a = t * PI / 2; return [lerp(x0 + 1, x1 - 1, s), y0 + R * Math.sin(a), zc + R * Math.cos(a)]; }, M.clear, { out: function (p) { return [0, p[1] - y0, p[2] - zc]; } });
        [x0 + 1, x1 - 1].forEach(function (x, e) { surf(range(8), range(1), function (s, t) { var a = s * PI / 2; return [x, y0 + R * t * Math.sin(a), zc + R * t * Math.cos(a)]; }, M.clear, { out: function () { return [e ? 1 : -1, 0, 0]; } }); });
        plane([x0 + 1, y0, 1.5], [x1 - x0 - 2, 0, 0], [0, R - 1, 0], M.clear, 30);           // the staff's sliding doors
        box(x0 + 2, y0 + 9, 2, x1 - 2, y0 + 9.4, 11, M.clear, 30);                           // a glass shelf at the back
      });
      /* cakes on the deck, tarts on the glass shelf */
      var FROST = [M.linen, M.accent, M.feature, M.sanitary];
      for (var x = x0 + 7, k = 0; x < x1 - 5; x += 11.5, k++) {
        var r = 4.4 + (k % 2) * .6, h = 3.6 + (k % 3) * .7, m = FROST[k % 4];
        K.disc(x, 15.5, y0, r + 1.2, .25, M.trim, 18);
        lathe(x, 15.5, [[0, y0 + .25], [r, y0 + .25], [r, y0 + h], [r - .6, y0 + h + .4], [0, y0 + h + .4]], 18, m, { step: 99 });
        for (var j = 0; j < 6; j++) K.orb(x + (r - 1) * Math.cos(j * PI / 3), y0 + h + .9, 15.5 + (r - 1) * Math.sin(j * PI / 3), .55, k % 2 ? M.feature : M.linen, 6);
      }
      for (x = x0 + 5; x < x1 - 3; x += 6.5) { K.disc(x, 6.5, y0 + 9.4, 2.4, .9, M.fabric, 12); K.disc(x, 6.5, y0 + 10.3, 1.9, .35, (Math.round(x) % 2) ? M.feature : M.accent, 12); }
      glow(CX0 + 14, CH + 12, BAR[1] - (x0 + x1) / 2, 18, .1);
    }
    /* a cold case: a straight glass box with two shelves of bottles and boxed sandwiches */
    function coldCase(x0, x1) {
      var y0 = CH + 1, y1 = CH + 19;
      box(x0, CH, 2, x1, y0, CD - 1.5, M.ceramic, 30);
      box(x0, y1, 2, x1, y1 + 1.4, CD - 1.5, M.ceramic, 30);
      plane([x0 + 1, y1 - .05, 3], [x1 - x0 - 2, 0, 0], [0, 0, CD - 6], M.led, 30);
      [x0, x1 - 1].forEach(function (x) { box(x, y0, 2, x + 1, y1, CD - 1.5, M.ceramic, 30); });
      inGroup('clear', function () {
        plane([x0 + 1, y0, CD - 1.6], [x1 - x0 - 2, 0, 0], [0, y1 - y0, 0], M.clear, 30);
        box(x0 + 1, y0 + 8, 3, x1 - 1, y0 + 8.4, CD - 2.5, M.clear, 30);
        for (var x = x0 + 4; x < x1 - 3; x += 4.6) K.liteBottle(x, 8, y0 + 8.4, 6.5, 1.3, (Math.round(x) % 3) ? M.clear : M.sanitary, 1);
      });
      for (var x = x0 + 5; x < x1 - 4; x += 9) { rbox(x - 3.6, y0, 12, x + 3.6, y0 + 2.8, 19, .3, M.linen, 99); for (var q = 0; q < 4; q++) { lathe(x - 1.7 + (q % 2) * 3.4, 14.4 + Math.floor(q / 2) * 2.8, [[0, y0 + 2.8], [1.3, y0 + 2.8], [1.5, y0 + 3.9], [1.2, y0 + 4.1], [0, y0 + 4.1]], 14, M.fabric, { step: 99 }); K.orb(x - 1.7 + (q % 2) * 3.4, y0 + 4.2, 14.4 + Math.floor(q / 2) * 2.8, .55, M.feature, 8); } }
      glow(CX0 + 14, CH + 10, BAR[1] - (x0 + x1) / 2, 12, .06);
    }
    /* a brass scale: a foot, a column, a dial, a pan */
    function scale(x, z) {
      rbox(x - 5, CH, z - 4, x + 5, CH + 2.2, z + 4, .6, M.metal, 99);
      K.rodY(x, z - 2.4, CH + 2.2, CH + 8, .8, M.metal, 10);
      lathe(x, z - 2.4, [[0, CH + 8], [3.4, CH + 8], [3.6, CH + 8.6], [0, CH + 8.6]], 16, M.metal, { step: 99 });
      nest(K.frameOf([x, CH + 12.5, z - 1.4], [1, 0, 0], [0, 1, 0], [0, 0, 1]), function () {
        lathe(0, 0, [[0, -.8], [4, -.8], [4, .8], [0, .8]], 20, M.metal, { step: 99 });
      });
      K.orb(x, CH + 9.8, z + 2.2, 4.2, M.metal, 16, .28);
    }
    /* a cake on a white stand under a glass dome */
    function domeCake(x, z, m) {
      lathe(x, z, [[0, CH], [2.4, CH], [1, CH + .8], [.8, CH + 5], [5.6, CH + 5.3], [5.6, CH + 5.9], [0, CH + 5.9]], 18, M.trim, { step: 99 });
      lathe(x, z, [[0, CH + 5.9], [4, CH + 5.9], [4, CH + 9], [3.5, CH + 9.4], [0, CH + 9.4]], 18, m, { step: 99 });
      inGroup('clear', function () { lathe(x, z, [[5.3, CH + 5.9], [5.3, CH + 10], [4.2, CH + 12.6], [1.6, CH + 13.8], [0, CH + 14]], 20, M.clear, { step: 99 }); });
      K.orb(x, CH + 14.6, z, .7, M.metal, 8);
    }
    /* a roll of brown paper on a stand and a cone of string */
    function paperRoll(x, z) {
      [x - 7, x + 7].forEach(function (xx) { box(xx - .4, CH, z - 1.5, xx + .4, CH + 7, z + 1.5, M.metal, 99); });
      K.rodX(x - 6.6, x + 6.6, CH + 5, z, 2.4, M.fabric, 14);
      plane([x - 6.4, CH + 2.8, z + 2.3], [12.8, 0, 0], [0, 0, 4.5], M.fabric, 30);
      lathe(x + 11, z - 1, [[0, CH], [1.6, CH], [.9, CH + 4.5], [0, CH + 4.6]], 10, M.linen, { step: 99 });
    }
    function counterThings(len) {
      piece('counter-things', 'none');
      cakeCase(6, 82);
      coldCase(88, 136);
      rbox(146, CH, 6, 156, CH + .5, 14, .2, M.black, 30); rbox(149.4, CH + .5, 8.4, 151, CH + 5, 9.6, .3, M.black, 30);   // the till
      rbox(144, CH + 4.2, 7.6, 158, CH + 11.6, 8.3, .25, M.black, 30); plane([157.5, CH + 4.7, 8.32], [-13, 0, 0], [0, 6.4, 0], M.screen, 30);
      scale(170, 14);
      domeCake(184, 15, M.linen); domeCake(196, 12, M.accent);
      paperRoll(len - 12, 5);
      rbox(161, CH, 17, 176, CH + 3.6, 24, .8, M.cane, 99);                                // a basket of rolls at the front
      for (var i = 0; i < 6; i++) K.orb(164 + (i % 3) * 4.4, CH + 4, 19 + Math.floor(i / 3) * 3, 1.9, i % 2 ? M.pot : M.fabric, 8, .7);
    }
    function counter() {
      var len = BAR[1] - BAR[0];
      K.counter(len, { h: CH, d: CD, m: M.joinery, topM: M.stone, front: 'flute', over: 2.5, topTh: 2, toe: true });
      K.rodX(0, len, 4.4, CD + .6, .45, M.metal, 8);
      counterThings(len);
    }

    /* ================= the bakehouse behind the screen ================= */
    /* a three-deck oven against the back wall, its doors with lit windows, a flue to the ceiling */
    function oven(x0, x1) {
      var d = 40, y0 = 18, dk = 19;
      piece('oven', 'none');
      [x0 + 2, x1 - 4].forEach(function (x) { [3, d - 4].forEach(function (z) { box(x, 0, z, x + 2, y0, z + 2, M.ceramic, 30); }); });
      box(x0 + 2, 6, 3, x1 - 2, 7, d - 2, M.ceramic, 30);
      box(x0, y0, 0, x1, y0 + 3 * dk + 4, d, M.ceramic, 12);
      for (var k = 0; k < 3; k++) {
        var yb = y0 + 2 + k * dk;
        box(x0 + 3, yb + 1, d, x1 - 3, yb + dk - 2, d + 1.2, M.black, 30);
        plane([x0 + 14, yb + 5, d + 1.25], [x1 - x0 - 28, 0, 0], [0, 6.5, 0], M.screen, 30);     // dark glass
        plane([x0 + 15, yb + 5.3, d + 1.32], [x1 - x0 - 30, 0, 0], [0, 2.2, 0], M.cove, 30);      // the glow of the oven mouth low in the glass
        K.rodX(x0 + 10, x1 - 10, yb + dk - 4, d + 3, .55, M.metal, 8);
        [x0 + 10, x1 - 10].forEach(function (x) { tube(function (s) { return [x, yb + dk - 4, d + 1.2 + 1.8 * s]; }, .35, 1, 4, M.metal); });
        glow((x0 + x1) / 2, yb + 8, d + 6, 26, .14);
      }
      box(x0 + 4, y0 + 3 * dk + 4, 2, x1 - 4, y0 + 3 * dk + 12, d - 6, M.ceramic, 30);
      box((x0 + x1) / 2 - 8, y0 + 3 * dk + 12, 4, (x0 + x1) / 2 + 8, H, 18, M.ceramic, 30, 'Y');
      [12, 26].forEach(function (y) { K.orb(x1 - 6, y0 + 3 * dk + y * .2 + 1, d + .5, 1.4, M.black, 10); });   // two dials
    }
    /* the oven set in a glowing arch: tiled piers and a spandrel standing proud of the wall, a line of light round the soffit (wall axes) */
    function ovenArch(x0, x1) {
      var cx = (x0 + x1) / 2, R = (x1 - x0) / 2 + 4, ys = 70, F = 46, A = range(40);
      var ya = function (x) { return ys + Math.sqrt(Math.max(0, R * R - (x - cx) * (x - cx))); };
      piece('oven-arch', 'none');
      box(cx - R - 12, 0, 0, cx - R, H, F, M.tile2, 6); box(cx + R, 0, 0, Math.min(W, cx + R + 12), H, F, M.tile2, 6);
      surf(A, range(3), function (s, t) { var x = lerp(cx - R, cx + R, s); return [x, lerp(ya(x), H, t), F]; }, M.tile2, { out: function () { return [0, 0, 1]; } });
      surf(A, range(2), function (s, t) { var a = PI * s; return [cx + R * Math.cos(a), ys + R * Math.sin(a), lerp(F - 8, F, t)]; }, M.glass, { out: function (p) { return [cx - p[0], ys - p[1], 0]; } });
      tube(function (s) { var a = PI * s; return [cx + (R + .5) * Math.cos(a), ys + (R + .5) * Math.sin(a), F + .3]; }, .7, 40, 6, M.metal);   // a brass bead round the arch's edge
      box(cx - R, 0, 40.5, cx + R, 3, F + 3, M.stone, 30);                        // the marble hearth
      [cx - R - 12, cx + R].forEach(function (x) { box(x - .5, ys - 2, F, x + 12.5, ys, F + 1.4, M.stone, 30); });   // the imposts
      glow(cx, ys + R - 10, F + 4, 40, .1);
    }
    /* the long marble work table in the shop window, dusted with flour: dough, a cooling rack of boules, bowls and a pin */
    function windowTable() {
      var x0 = WT[0], x1 = WT[1], z0 = WT[2], z1 = WT[3], h = 35;
      piece('window-table');
      [[x0 + 3, z0 + 3], [x1 - 3, z0 + 3], [x0 + 3, z1 - 3], [x1 - 3, z1 - 3]].forEach(function (q) { K.rodY(q[0], q[1], 0, h - 1.2, .7, M.metal, 8); });
      K.rodX(x0 + 3, x1 - 3, 6, z0 + 3, .35, M.metal, 6); K.rodX(x0 + 3, x1 - 3, 6, z1 - 3, .35, M.metal, 6);
      rbox(x0, h - 1.2, z0, x1, h, z1, .3, M.stone, 8);
      piece('table-things', 'none');
      K.reseed(77);
      for (var i = 0; i < 22; i++) K.disc(x0 + 6 + K.rnd() * (x1 - x0 - 12), z0 + 3 + K.rnd() * (z1 - z0 - 6), h + i * .003, 2 + K.rnd() * 5, .04, M.trim, 14);   // flour
      rbox(x0 + 6, h, z0 + 4, x0 + 30, h + .8, z1 - 4, .3, M.wood, 99);                                               // a board, dough shaped on it
      for (i = 0; i < 6; i++) K.orb(x0 + 10 + (i % 3) * 7.5, h + 2.2, z0 + 7 + Math.floor(i / 3) * 6.5, 2.8, M.linen, 12, .62);
      K.rodX(x0 + 34, x0 + 52, h + 1.2, z1 - 5, 1.1, M.wood, 10); K.rodX(x0 + 31, x0 + 55, h + 1.2, z1 - 5, .4, M.wood, 6);
      box(x0 + 56, h, z0 + 3, x0 + 84, h + 1.6, z1 - 3, M.metal, 99);                                                 // a cooling rack, boules on it
      nest(K.frameOf([0, h + 1.6, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]), function () { [[61, 7], [70, 13], [79, 7], [64, 15], [76, 15]].forEach(function (q, k) { boule(x0 + q[0], z0 + q[1] - 3, 3.6, crust(k)); }); });
      piece('arrangement', 'none');
      lathe(x1 - 26, z0 + 10, [[0, h], [2.6, h], [3.4, h + 4], [3, h + 10], [1.6, h + 13], [1.8, h + 14], [0, h + 14]], 24, M.sofa, { step: 99 });   // a tall blue vase of wheat and branches
      K.reseed(91);
      for (var b = 0; b < 9; b++) (function (a, l, lean) {
        tube(function (t) { return [x1 - 26 + Math.cos(a) * lean * t * l, h + 13 + l * t, z0 + 10 + Math.sin(a) * lean * t * l]; }, .12, 4, 3, M.bark);
        K.orb(x1 - 26 + Math.cos(a) * lean * l, h + 13 + l + 1.6, z0 + 10 + Math.sin(a) * lean * l, .7, b % 3 ? M.fabric : M.leaf, 6, 2.4);
      })(b * 2.4, 16 + K.rnd() * 14, .18 + K.rnd() * .2);
      [[x1 - 12, z0 + 8, 5.5], [x1 - 12, z0 + 8, 4.6], [x1 - 12, z0 + 8, 3.7]].forEach(function (q, k) { lathe(q[0], q[1], [[0, h + k * 1.6], [q[2] - 1.4, h + k * 1.6], [q[2], h + 3.4 + k * 1.6], [q[2] - .4, h + 3.4 + k * 1.6], [0, h + 1 + k * 1.6]], 22, k === 1 ? M.sofa : M.trim, { step: 99 }); });
    }
    /* a floured work table: steel legs, a thick birch top, dough, a pin, a scraper */
    function workTable(x0, z0, x1, z1) {
      var h = 36;
      piece('work-table');
      [[x0 + 2, z0 + 2], [x1 - 4, z0 + 2], [x0 + 2, z1 - 4], [x1 - 4, z1 - 4]].forEach(function (q) { box(q[0], 0, q[1], q[0] + 2, h - 3, q[1] + 2, M.ceramic, 30); });
      box(x0 + 3, 7, z0 + 3, x1 - 3, 8, z1 - 3, M.ceramic, 30);
      rbox(x0, h - 3, z0, x1, h, z1, .4, M.wood, 12);
      piece('table-things', 'none');
      K.reseed(41);
      for (var i = 0; i < 18; i++) K.disc(x0 + 8 + K.rnd() * (x1 - x0 - 16), z0 + 5 + K.rnd() * (z1 - z0 - 10), h + i * .003, 4 + K.rnd() * 6, .04, M.trim, 14);   // flour
      for (i = 0; i < 6; i++) K.orb(x0 + 16 + i * 7.5, h + 1.6, z0 + 9 + (i % 2) * 3, 2.6, M.linen, 12, .62);                                        // dough balls
      K.rodX(x0 + 20, x0 + 38, h + 1.2, z1 - 8, 1.2, M.wood, 10); K.rodX(x0 + 17, x0 + 41, h + 1.2, z1 - 8, .45, M.wood, 6);
      rbox(x1 - 22, h, z1 - 12, x1 - 16, h + .2, z1 - 7, .05, M.ceramic, 99);
      lathe(x1 - 10, z0 + 10, [[0, h], [5.5, h], [6, h + 4.5], [0, h + 1]], 18, M.trim, { step: 99 });      // a bowl of dough
      K.orb(x1 - 10, h + 3.2, z0 + 10, 4.8, M.linen, 14, .4);
    }
    /* a rack of trays on castors, rolls on the trays, the peel leaning beside it */
    function rack(x0, z0, x1, z1) {
      piece('rack');
      [[x0, z0], [x1 - 1.2, z0], [x0, z1 - 1.2], [x1 - 1.2, z1 - 1.2]].forEach(function (q) { box(q[0], 2.5, q[1], q[0] + 1.2, 68, q[1] + 1.2, M.ceramic, 30); K.orb(q[0] + .6, 1.3, q[1] + .6, 1.3, M.black, 8); });
      for (var y = 10, k = 0; y < 66; y += 6.2, k++) {
        box(x0 + 1.2, y, z0 + 1, x1 - 1.2, y + .3, z1 - 1, M.ceramic, 30);
        if (k % 2 === 0) for (var i = 0; i < 6; i++) K.orb(lerp(x0 + 4, x1 - 4, (i % 2)), y + 1.6, lerp(z0 + 4, z1 - 4, Math.floor(i / 2) / 2), 1.8, (k + i) % 3 ? M.fabric : M.pot, 8, .65);
      }
      tube(function (s) { return [x0 - 3 + 1.5 * s, 2 + 70 * s, z1 - 6 + 1.2 * s]; }, .7, 3, 6, M.wood);
      nest(K.frameOf([x0 - 3, 2, z1 - 6], [0, 0, 1], [0.021, .9998, 0], [-1, 0, 0]), function () { rbox(-6.5, -1, -.4, 6.5, 13, .4, .5, M.wood, 99); });
    }
    /* proving baskets on a shelf on the back wall (wall axes) */
    function provingShelf(u0, u1) {
      piece('shelf', 'none');
      box(u0, 54, 0, u1, 55.4, 14, M.wood, 30, 'z');
      [u0 + 4, u1 - 4].forEach(function (u) { box(u - .5, 46, 0, u + .5, 54, 12, M.ceramic, 99, 'z'); });
      for (var u = u0 + 7; u < u1 - 5; u += 11) {
        lathe(u, 7, [[0, 55.4], [3.8, 55.4], [5, 59.4], [0, 58.6]], 16, M.cane, { step: 99 });
        for (var y = 56.5; y < 59.5; y += 1) lathe(u, 7, [[3.9 + (y - 55.4) * .3, y], [4 + (y - 55.4) * .3, y + .3]], 16, M.fabric, { step: 99 });
      }
      for (u = u0 + 6; u < u1 - 10; u += 17) { rbox(u, 55.4, 2, u + 13, 56.2, 12, .1, M.ceramic, 99); }
    }

    /* ================= this room's seats, tables and lamps ================= */
    /* a birch chair with three spindles under a bowed top rail (own frame: centred on x, its back at z = 0) */
    function spindleChair() {
      var m = M.black, sy = 18;
      rbox(-8.6, sy - 1.3, 1.2, 8.6, sy, 16.6, .55, m, 99);
      rbox(-8.2, sy, 1.6, 8.2, sy + 2.2, 16.2, 1.1, M.sofa, 99);                       // a buttoned blue velvet seat
      [-1, 1].forEach(function (sd) {
        tube(function (s) { return [sd * lerp(8, 7.2, s), lerp(0, 33.5, s), lerp(2.2, -.4, s)]; }, .62, 3, 6, m);       // the back legs, rising into posts
        tube(function (s) { return [sd * lerp(8, 7.2, s), lerp(0, sy - 1.3, s), lerp(16.4, 15, s)]; }, .58, 2, 6, m);
        K.rodZ(sd * 7.7, 6.5, 2, 15.6, .35, m, 5);
      });
      K.rodX(-7.8, 7.8, 8.5, 15.4, .35, m, 5);
      tube(function (s) { var x = lerp(-7.2, 7.2, s); return [x, 33.2 - .4 * Math.cos(PI * (s - .5)), -.4 - 1.6 * Math.sin(PI * s)]; }, 1, 10, 7, m);   // the bowed top rail
      [-3.4, 0, 3.4].forEach(function (x) { tube(function (s) { return [x, lerp(sy, 32.4, s), lerp(2.4, -.4 - 1.6 * Math.sin(PI * (x + 7.2) / 14.4), s)]; }, .32, 2, 5, m); });
      K.rodX(-7.2, 7.2, sy + 2.2, 1.8, .4, m, 5);
    }
    /* a small round table: white marble on a turned birch column with three splayed feet */
    function marbleTable(cx, cz, r) {
      var h = 30;
      for (var k = 0; k < 3; k++) (function (a) { tube(function (s) { return [cx + lerp(1.2, 11, s) * Math.cos(a), lerp(5, .6, Math.pow(s, .7)), cz + lerp(1.2, 11, s) * Math.sin(a)]; }, .9, 4, 6, M.wood); })(PI / 2 + k * 2 * PI / 3);
      lathe(cx, cz, [[0, 3], [2.2, 3], [2.4, 6], [1.4, 9], [1.3, h - 5], [1.9, h - 3.5], [3.4, h - 1.4], [0, h - 1.4]], 16, M.wood, { step: 99 });
      lathe(cx, cz, [[0, h - 1.4], [r - .4, h - 1.4], [r, h - 1], [r, h - .4], [r - .4, h], [0, h]], 30, M.stone, { step: 99 });
    }
    /* the window bench: a birch box with a cushion and a back board under the glass */
    function windowBench() {
      piece('bench');
      box(BENCH[0], 0, L - 20, BENCH[1], 3, L - 4, M.black, 30);
      rbox(BENCH[0], 3, L - 20, BENCH[1], 16, L - 3, .5, M.wood, 12);
      rbox(BENCH[0] + 1, 16, L - 19, BENCH[1] - 1, 19.5, L - 4, 1.6, M.sofa, 8);
      [BENCH[0] + 10, BENCH[1] - 10].forEach(function (x) { rbox(x - 7, 19.5, L - 7, x + 7, 31, L - 3.5, 2.2, M.linen, 8); });
    }
    function tableSet(z) {
      piece('table', 'round'); marbleTable(TX, z, 12);
      var a = (z % 3 - 1) * .12 + .08;
      piece('chair'); put(TX + 1.5, z - 29, Math.sin(a), Math.cos(a), spindleChair);
      piece('chair'); put(TX - 1.5, z + 29, Math.sin(-a * .7), -Math.cos(a * .7), spindleChair);
      piece('table-things', 'none');
      K.cupSaucer(TX - 3.5, z - 5, 30, M.trim); K.cupSaucer(TX + 3, z + 5, 30, M.trim);
      K.disc(TX + 4.5, z - 3.5, 30, 3.2, .2, M.trim, 14);
      K.orb(TX + 4.5, 30.9, z - 3.5, 2.1, M.fabric, 10, .55);                                                         // a pastry on the plate
      lathe(TX - 5, z + 4.5, [[0, 30], [1.4, 30], [1.6, 32], [.6, 35], [.7, 36.2], [0, 36.2]], 14, M.sofa, { step: 99 });   // a bud vase
      K.rodY(TX - 5, z + 4.5, 35, 41, .12, M.bark || M.wood, 4); K.orb(TX - 5, 41.3, z + 4.5, .9, M.feature, 8);
    }
    /* a brass bell on a cord, a brass cap, the lamp in its mouth */
    function bell(x, z, drop) {
      var y = H - drop;
      K.rodY(x, z, y + 9, H - .5, .2, M.black, 4); K.disc(x, z, H - .7, 1.8, .7, M.metal, 10);
      lathe(x, z, [[0, y + 10.4], [1.6, y + 10.4], [1.8, y + 9], [3.2, y + 7.6], [6.4, y + 3.4], [7.6, y + .6], [8, y]], 22, M.metal, { step: 99 });
      lathe(x, z, [[7.7, y + .1], [7.3, y + .6], [6.1, y + 3.3], [3, y + 7.3], [0, y + 8]], 22, M.shade, { step: 99 });
      K.orb(x, y + 9.6, z, 1.6, M.metal, 10);
      K.orb(x, y + 2.2, z, 2, M.bulb, 10);
      glow(x, y - 2, z, 16, .12);
    }

    /* ================= walls ================= */
    var D = {
      A: function () {
        oven(92, 176); ovenArch(92, 176);
        provingShelf(6, 70);
      },
      B: function () {
        TABLES.forEach(function (z, i) {
          piece('wall', 'none'); K.picture(z - 15, 50, z + 15, 84, i + 1, M.wood, 3);
          K.rodZ(z, 88, 0, 6, .3, M.metal, 6); tube(function (t) { return [z, lerp(88, 86.4, t), 6 + .5 * t]; }, .3, 3, 5, M.metal);
          K.rodX(z - 8, z + 8, 86, 6.6, .9, M.metal, 14); plane([z - 7.6, 85.2, 7.1], [15.2, 0, 0], [0, 0, -.9], M.led, 30);
        });
        piece('dado', 'none');
        for (var v = SCREEN + 1; v < L - 4; v += 4) box(v, 0, 0, v + 3.8, 40, .55, M.wood, 99, 'z');
        rbox(SCREEN + 1, 40, 0, L - 4, 41.6, 1.6, .3, M.wood, 30);
        piece('plate-shelf', 'none');
        rbox(112, 94, 0, 292, 95.4, 7.5, .3, M.wood, 30);
        [124, 172, 220, 268].forEach(function (u) { box(u - .6, 88, 0, u + .6, 94, 5, M.wood, 99); });
        for (var g = 0; g < 6; g++) (function (u) {
          lathe(u - 8, 4, [[0, 95.4], [2.6, 95.4], [3, 101], [2.4, 104], [2.6, 105], [0, 105]], 18, M.trim, { step: 99 });
          lathe(u, 4, [[0, 95.4], [2, 95.4], [2.6, 98], [1.2, 103], [1.4, 104.4], [0, 104.4]], 18, M.sofa, { step: 99 });
          lathe(u + 7, 4.2, [[0, 95.4], [3.2, 95.4], [3.6, 99.6], [0, 99.6]], 18, M.pot, { step: 99 });
        })(124 + g * 30);
        /* by the door: a birch rail with brown paper bags clipped to it */
        box(296, 74, 0, 336, 75.4, 3, M.wood, 30, 'z');
        for (var u = 300; u < 334; u += 8) { rbox(u, 56, 1.2, u + 6.6, 73.5, 4, .2, M.fabric, 99); box(u + 2.6, 72.5, 4, u + 4, 75.2, 4.4, M.metal, 99); }
      },
      C: function () {
        K.shopfront(W - SHOP[1], W - SHOP[0], 104, { door: [W - DOOR[1], W - DOOR[0]], transom: 86, riser: 18, riserM: M.wood, m: M.black, pane: 40, handleM: M.metal });
        K.blind(W - SHOP[1] + 1, W - DOOR[1] - 3, 104, 92, 'roller', { m: M.linen, tubeM: M.metal });
        K.blind(W - DOOR[0] + 3, W - SHOP[0] - 1, 104, 92, 'roller', { m: M.linen, tubeM: M.metal });
      },
      D: function () {
        breadWall();
        K.door(L - SCREEN + 24, L - SCREEN + 56, 84);
      }
    };
    var tileBand = function (k) {
      if (k === 'D') return [[0, H, M.paint, 0, BW[0] - 4], [0, H, M.tile, BW[0] - 4, BW[1] + 4], [0, H, M.paint, BW[1] + 4, L]];
      if (k === 'A') return [[0, H, M.tile2]];
      return [[0, H, M.paint]];
    };
    K.walls(spec, function (k) { piece('wall', 'none'); D[k](); }, { skirt: {}, step: 4, bands: tileBand });

    /* ================= floor and furniture ================= */
    K.floor(W, L, 4);
    group('furn');
    piece('screen');
    K.glassFront(0, W, SCREEN, 96, { kind: 'clear', door: SDOOR, H: H, m: M.black, swing: 70 });
    workTable(6, 50, 56, 86); rack(168, 52, 186, 92);
    windowTable();
    piece('counter');
    put(CX0, BAR[1], 1, 0, counter);
    TABLES.forEach(tableSet);
    windowBench();
    piece('table', 'round'); marbleTable(BT[0], BT[1], 11);
    piece('table-things', 'none'); K.cupSaucer(BT[0] - 2, BT[1] - 3, 30, M.trim); K.disc(BT[0] + 4, BT[1] + 3, 30, 3, .2, M.trim, 14); K.orb(BT[0] + 4, 31.3, BT[1] + 3, 1.9, M.fabric, 8, .6);
    K.leafFine = true;
    piece('plant', 'round'); K.bush(185, 238, 0, 5.5, 12, 30, 14, 34, M.pot);
    K.leafFine = false;

    /* ================= ceiling and the lamps ================= */
    group('furn'); piece('ceiling', 'none');
    K.flatCeiling(W, L, H, DOWN, []);
    piece('beams', 'none');
    BEAMS.forEach(function (z) { rbox(0, H - 6.5, z - 1.8, W, H - .2, z + 1.8, .25, M.wood, 30); });
    group('furn'); piece('light', 'none');
    LAMPS.forEach(function (q) { bell(q[0], q[1], 40); });
    TABLES.forEach(function (z) { bell(TX, z, 44); });
    bell(BT[0], BT[1], 46);
    DOWN.forEach(function (p) { glows.push([p[0], H - .5, p[1], 5, .3, 'ceil']); });
    /* the finish (js/view.js, as in the home rooms): each lamp a spot, contact shade under what stands on the floor, the big blocks for occlusion */
    var SP = [], LN = [], BL = [], BX = [];
    var spot = function (x, y, z, k, co, ci) { SP.push([x, y, z, k, co === undefined ? .6 : co, ci === undefined ? .88 : ci, 0]); };
    var line = function (a, b, k) { LN.push(a.concat(b, [k])); };
    var foot = function (x, z, r, k) { BL.push([x, z, r, k || .35]); };
    DOWN.forEach(function (p) { spot(p[0], H - 1, p[1], 1300); });
    LAMPS.forEach(function (q) { spot(q[0], H - 42, q[1], 700, .5, .85); });
    TABLES.forEach(function (z) { spot(TX, H - 46, z, 700, .5, .85); foot(TX, z, 13, .45); foot(TX, z - 21, 10); foot(TX, z + 21, 10); });
    spot(BT[0], H - 48, BT[1], 700, .5, .85); foot(BT[0], BT[1], 12, .45);
    [[WT[0] + 3, WT[2] + 3], [WT[1] - 3, WT[2] + 3], [WT[0] + 3, WT[3] - 3], [WT[1] - 3, WT[3] - 3]].forEach(function (q) { foot(q[0], q[1], 3.5, .4); });
    BX.push([[CX0, 0, BAR[0]], [CX0 + CD, CH, BAR[1]]], [[0, 0, L - BW[1]], [21, 34, L - BW[0]]], [[BENCH[0], 0, L - 20], [BENCH[1], 19, L - 3]], [[6, 0, 50], [56, 36, 86]]);
    return { rug: [W / 2, L / 2, W / 2, L / 2], glows: glows,
      finish: { art: 0, sun: .6, sunDir: [-.3, -.7, -1], ao: .55, lamp: .42, soft: 220, boxes: BX, casters: [], lines: LN, blobs: BL, spots: SP } };
  }

  var DOORX = (DOOR[0] + DOOR[1]) / 2;
  var spec = {
    id: 'bakery', name: 'Bakery', WALLS: WALLS, size: [W, L], H: H, Hc: H, make: make, styles: STYLES,
    openings: [
      { wall: 'C', u: [W - SHOP[1], W - DOOR[1]], kind: 'window', y: [18, 104], cols: 2 }, { wall: 'C', u: [W - DOOR[0], W - SHOP[0]], kind: 'window', y: [18, 104], cols: 1 },
      { wall: 'C', u: [W - DOOR[1], W - DOOR[0]], kind: 'door' }, { wall: 'D', u: [L - SCREEN + 24, L - SCREEN + 56], kind: 'door' }],
    skirt: {},
    through: ['sheer', 'daylight', 'frost'],
    emit: { daylight: [2.1, 2.2, 2.4] },
    softboxes: [
      [[.36, .36, .38], [SHOP[0], 14, L - 6], [SHOP[1] - SHOP[0], 0, 0], [0, 76, 0], [0, 0, -1]],
      [[.06, .06, .062], [30, H - 3, 30], [W - 60, 0, 0], [0, 0, L - 60], [0, -1, 0]],
      [[1.25, 1.12, .9], [SHOP[0] + 4, 20, L - 7], [SHOP[1] - SHOP[0] - 8, 0, 0], [0, 56, 0], [-.42, -.5, -.76], 80]   // morning sun across the loaves
    ],
    view: {
      exposure: 1.4, balance: [1.0, .985, .96],
      start: { yaw: 30, pitch: 38, mode: 'in' }, eye: 52, centre: [W / 2, 30, L / 2],
      entry: [DOORX, L - 30], look: [14, 66, 214],
      env: [W / 2, 60, L / 2], rug: [W / 2, L / 2, W / 2, L / 2],
      glows: []
    }
  };

  /* the page's controls (js/configurator.js). One design: `single` hides the theme and part-by-part lists */
  spec.ui = {
    tab: 'Bakery', title: 'Bakery', single: true,
    blurb: 'A 16 by 30 ft bakery for eight, finished as one design: a backlit wall of birch shelves with a row of loaves on each, a fluted birch counter with a marble top, a brass foot rail and a curved glass case of tarts and cakes, limewash walls with picture lights, ebonised chairs with blue velvet seats, a window work table, and the oven set in a blue-tiled arch behind glass.',
    strip: [['paint', 1], ['wood', 1], ['stone', .8], ['accent', .8], ['floor', 1.2]],
    parts: [
      { id: 'paint', name: 'Walls', note: 'The paint on the walls', opts: [['oat', 'Limewash', '#efe7d8', { paint: '#efe7d8' }]] },
      { id: 'floor', name: 'Floor', note: 'Oat terrazzo', opts: [['terrazzo', 'Oat terrazzo', ['#e4d9c6', '#b9986c'], { floor: '#e4d9c6', floorB: '#b9986c', floorKind: 4 }]] },
      { id: 'wood', name: 'Birch', note: 'The bread wall and the window bench', opts: [['birch', 'Pale birch', '#e3cfa8', { wood: '#e3cfa8', woodGrain: .5 }]] },
      { id: 'joinery', name: 'Counter', note: 'The counter carcass and the cupboards', opts: [['birch', 'Birch', '#dcc59c', { joinery: '#dcc59c', joineryGrain: .4 }]] },
      { id: 'stone', name: 'Marble', note: 'The counter top and the table tops', opts: [['marble', 'White marble', ['#f4f1ea', '#cdc3b4'], { stone: '#f4f1ea', vein: '#cdc3b4' }]] },
      { id: 'fittings', name: 'Brass', note: 'The scale, the handles and the lamp caps', opts: [['brass', 'Brass', '#b48c45', { metal: [.54, .43, .21], rough: 1.2 }]] },
      { id: 'accent', name: 'Crust', note: 'The darkest bake on the loaves', opts: [['crust', 'Crust brown', '#8a4b2a', { accent: '#6f3a20' }]] },
      { id: 'seats', name: 'Velvet', note: 'The chair seats and the window bench', opts: [['oat', 'Blue velvet', '#2d5f78', { sofa: '#2d5f78', sheen: .3, gloss: 0 }]] },
      { id: 'light', name: 'Lamp light', note: 'The colour of the lamps', opts: [['warm', 'Warm', '#ffe3b4', { light: 'warm' }]] }
    ],
    looks: [
      { id: 'bread', name: 'Bread wall', line: 'A backlit birch bread wall, a fluted counter with a curved cake case, limewash and brass, blue velvet chairs, oat terrazzo, and the oven in a blue-tiled arch behind glass',
        set: { paint: 'oat', floor: 'terrazzo', wood: 'birch', joinery: 'birch', stone: 'marble', fittings: 'brass', accent: 'crust', seats: 'oat', light: 'warm' },
        extra: { trim: '#efe4cf', linen: '#f2ebdd', pot: '#a8703a', cane: '#c99a5b', ceramic: '#b7bbbd', sanitary: '#efe6d2', fabric: '#c8914f', feature: '#6e1f30',
          tile: '#f3ede0', tileA: [6, [8.5, 2.9, .42, .5], '#ded3c0'], tile2: '#2d5f78', tileB: [2, [4.2, 4.2, .22, 0], '#3d7390'], art: ['#e9e0cf', '#c99a5b', '#8a4b2a'], mix: [1.3, .7], glaze: .2,
          night: { day: .08, lamps: 1.6, exposure: 1.12 }, exposure: 1 } }
    ]
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = spec;
  else { host.Rooms = host.Rooms || {}; host.Rooms.bakery = spec; }
})(this);
