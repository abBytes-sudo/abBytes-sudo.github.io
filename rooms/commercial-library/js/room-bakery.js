/* The bakery (16 ft by 30 ft, 10 ft 6 in ceiling, eight seats): one finished design, "Bread wall", a Parisian
   pâtisserie. The shopfront and its double door on the south wall. Down the west side a counter 18 ft long in fluted
   black lacquer with a dark marble top and a brass foot rail: at the door end a jewel-box vitrine of curved glass in
   brass on a dark marble plinth, rows of small glossy pastries inside, then a straight vitrine, the till, a brass
   scale, tiered cakes under glass domes, ribboned boxes and a lamp. Behind it the bread wall: black lacquer shelving
   with slim brass rails and a warm line of light under every shelf, loaves on linen and in baskets, in a black
   lacquer boiserie with thin gilded mouldings. Ivory plaster with the same mouldings over a panelled dado on the
   other walls, a plaster cornice, a row of opal globes on brass over the counter, picture lights, lamps on the
   counter and the window table. At the back, through a glazed screen, the bakehouse: a three-deck oven in an arch of
   fluted ivory stone with a brass edge, a floured work table and a rack of trays with the peel. Three small dark
   marble tables on brass down the east wall with black lacquer chairs in velvet, an arched gilt mirror over the
   middle one (the room's one reflecting mirror), a window bench by the door. The floor: cream marble cabochon, black
   marble squares in it.
   The shelves, loaves, vitrines, pastries, chairs, tables, bench, mirror and lamps are this room's own: built here,
   not in the kit. Built on js/kit.js, js/forms.js, js/fixtures.js, js/furniture.js and js/kit-commercial.js.
   After any change here bake it (300 samples).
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
  var GX = 64, GLOBES = [150, 175, 200, 225, 250, 275, 300], GY = H - 22;  // the row of opal globes over the counter: its x, the globes by z, the bar's height
  var MIR = [186, 222, 46, 88, 18, 1.4];                               // the arched mirror on wall B: u0, u1, foot, spring, radius, its face
  var WT = [14, 104, 334, 354];                                        // the marble work table in the left window: x0, x1, z0, z1

  function make(K, style) {
    var M = K.M, box = K.box, rbox = K.rbox, tube = K.tube, lathe = K.lathe, plane = K.plane, surf = K.surf, piece = K.piece, group = K.group, put = K.put, inGroup = K.inGroup, lerp = K.lerp, nest = K.nest;
    K.finer();                                           // chamfered edges, round things at 32 sides
    var glows = [];
    var glow = function (x, y, z, r, k, tag) { glows.push([x, y, z, r, k, tag || null]); };
    var range = function (n) { var a = []; for (var i = 0; i <= n; i++) a.push(i / n); return a; };
    var GILT = [[0, 0], [0, .25], [.3, .42], [.6, .25], [.6, 0]];             // a thin gilded moulding: [across, out]

    /* ================= loaves (in a shelf's own frame: u along it, y up from the board, d out of the wall) ================= */
    function crust(k) { return k % 3 === 0 ? M.c2 : k % 3 === 1 ? M.fabric : M.accent; }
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
      if (r > 0 && r < 5) box(1, 0, 1, w - 1, .14, SD - 1.6, M.linen, 99);                       // a linen cloth on the board
      if (r === 0) for (u = u0 + 5.4; u < u1 - 4; u += 10.6) { rbox(u - 5.3, 0, 1.6, u + 5.3, 2.2, 12, 1.4, M.cane, 99); nest(K.frameOf([0, 1.2, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]), function () { boule(u, 6.8, 4.4, crust(k++)); }); }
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
      /* black lacquer cupboards under it with gilded mouldings on the doors, a dark marble top, lacquer uprights
         between the bays, a cap with the last line of light under it */
      piece('bread-wall', 'none');
      box(u0, 0, 0, u1, 3.5, 19, M.black, 30, 'z');
      box(u0, 3.5, 0, u1, 30.6, 20, M.pot, 12, 'z');
      for (var c = 0; c <= BAYS * 2; c++) {
        var cu = lerp(u0, u1, c / (BAYS * 2));
        box(cu - .15, 4, 20, cu + .15, 30.4, 20.1, M.black, 99);
        if (c < BAYS * 2) { K.panel(cu + 2.4, 7, cu + bw / 2 - 2.4, 26.6, M.metal, 20, GILT); K.rodX(cu + bw / 4 - 2.5, cu + bw / 4 + 2.5, 28.4, 20.9, .28, M.metal, 4); }
      }
      rbox(u0 - 1, 30.6, 0, u1 + 1, 32.2, 21, .3, M.stone, 30);
      for (var b = 0; b <= BAYS; b++) { var ub = lerp(u0, u1, b / BAYS); box(ub - .8, 32.2, 0, ub + .8, 114, SD + 1.5, M.pot, 30, 'z'); box(ub - .9, 32.2, SD + 1.5, ub + .9, 114, SD + 1.7, M.metal, 30); }
      box(u0 - 1, 114, 0, u1 + 1, 117.5, SD + 3, M.pot, 30, 'z');
      box(u0 - 1, 114, SD + 3, u1 + 1, 114.4, SD + 3.2, M.metal, 30);
      plane([u0, 113.9, 2], [u1 - u0, 0, 0], [0, 0, SD - 1], M.led, 30);
      ROWS.forEach(function (y, r) {
        for (b = 0; b < BAYS; b++) (function (a, z) {
          nest(K.frameOf([a, y, 0], [1, 0, 0], [0, ca, sa], [0, -sa, ca]), function () {
            box(0, -1, 0, z - a, 0, SD, M.pot, 30, 'z');                                    // the lacquer board, tilted towards the shop
            K.rodX(.4, z - a - .4, 1.5, SD - .5, .32, M.metal, 6);                           // a slim brass rail along its front
            [3, z - a - 3].forEach(function (q) { box(q - .25, 0, SD - .75, q + .25, 1.5, SD - .25, M.metal, 99); });
            plane([.5, -1.05, 1.5], [z - a - 1, 0, 0], [0, 0, 2.4], M.led, 30);            // the warm line that lights the row under it
            piece('bread', 'none'); row(r, 0, z - a); piece('bread-wall', 'none');
          });
        })(lerp(u0, u1, b / BAYS) + .8, lerp(u0, u1, (b + 1) / BAYS) - .8);
      });
      for (b = 0; b < BAYS; b++) ROWS.forEach(function (y, r) { if (r % 2 === 0) glow(10, y - 3, L - lerp(u0, u1, (b + .5) / BAYS), 22, .05, 'D'); });
    }

    /* ================= the counter and what stands on it (counter frame: x from the door end, staff at z < 0) ================= */
    /* small pastries in deep colours: 0 a tartlet with a raspberry top, 1 a macaron, 2 a chocolate dome with gold leaf,
       3 an eclair, 4 a pistachio square with a raspberry on it */
    function pastry(x, z, y, k) {
      var c = [M.feature, M.c1, M.c4, M.fabric][(k + Math.floor(k / 5)) % 4];
      if (k % 5 === 0) { K.disc(x, z, y, 1.5, .55, M.fabric, 14); K.disc(x, z, y + .55, 1.3, .3, M.feature, 14); K.orb(x, y + 1.05, z, .3, M.metal, 6); }
      else if (k % 5 === 1) { K.orb(x, y + .45, z, 1.3, c, 10, .38); K.disc(x, z, y + .85, 1.05, .25, M.linen, 12); K.orb(x, y + 1.45, z, 1.3, c, 10, .38); }
      else if (k % 5 === 2) { lathe(x, z, [[0, y], [1.6, y], [1.55, y + .6], [1.2, y + 1.4], [.6, y + 1.85], [0, y + 1.95]], 14, M.c4, { step: 99 }); K.orb(x + .3, y + 1.95, z, .35, M.metal, 6, .4); }
      else if (k % 5 === 3) { K.rodX(x - 1.5, x + 1.5, y + .6, z, .65, M.fabric, 8); K.rodX(x - 1.4, x + 1.4, y + 1.1, z, .5, M.c4, 8); }
      else { rbox(x - 1.2, y, z - 1.2, x + 1.2, y + 1.6, z + 1.2, .25, M.c1, 99); K.orb(x, y + 2, z, .5, M.feature, 8); }
    }
    /* a row of them on an ivory porcelain tray */
    function tray(x0, x1, z, y, k0) {
      rbox(x0, y, z - 2.2, x1, y + .3, z + 2.2, .2, M.ceramic, 99);
      for (var x = x0 + 2, k = k0; x < x1 - 1.5; x += 3.6, k++) pastry(x, z, y + .3, k);
    }
    /* the jewel-box vitrine: curved glass rising from the customer's edge to the back, framed in brass ribs, on a
       brass plinth (the counter under it is clad in dark marble) */
    function cakeCase(x0, x1) {
      var y0 = CH + 1.6, zc = 3, R = 19.5;
      box(x0, CH, 1.5, x1, y0, CD - 1.2, M.metal, 30);
      box(x0 + 1, y0, 2, x1 - 1, y0 + .2, CD - 2, M.black, 30);                               // the black deck
      box(x0, y0 + R - 1, 1, x1, y0 + R + .6, zc + 3.2, M.metal, 30);                           // the brass top along the back
      plane([x0 + 1, y0 + R - 1.05, zc + 3.1], [x1 - x0 - 2, 0, 0], [0, 0, -2], M.led, 30);
      [x0, x1 - 1.2].forEach(function (x) { box(x, y0, 1.5, x + 1.2, y0 + R - 1, 3, M.metal, 30); });
      [x0 + .6, (x0 + x1) / 2, x1 - .6].forEach(function (x) { tube(function (s) { var a = s * PI / 2; return [x, y0 + (R + .25) * Math.sin(a), zc + (R + .25) * Math.cos(a)]; }, .38, 10, 6, M.metal); });
      inGroup('clear', function () {
        surf(range(Math.round((x1 - x0) / 6)), range(10), function (s, t) { var a = t * PI / 2; return [lerp(x0 + 1, x1 - 1, s), y0 + R * Math.sin(a), zc + R * Math.cos(a)]; }, M.clear, { out: function (p) { return [0, p[1] - y0, p[2] - zc]; } });
        [x0 + 1, x1 - 1].forEach(function (x, e) { surf(range(8), range(1), function (s, t) { var a = s * PI / 2; return [x, y0 + R * t * Math.sin(a), zc + R * t * Math.cos(a)]; }, M.clear, { out: function () { return [e ? 1 : -1, 0, 0]; } }); });
        plane([x0 + 1, y0, 1.5], [x1 - x0 - 2, 0, 0], [0, R - 1, 0], M.clear, 30);           // the staff's sliding doors
        box(x0 + 2, y0 + 9, 2, x1 - 2, y0 + 9.4, 12, M.clear, 30);                           // a glass shelf at the back
      });
      /* three rows on the deck, two on the shelf */
      [16.5, 11].forEach(function (z, i) { tray(x0 + 3, x1 - 3, z, y0 + .2, i * 7); });
      tray(x0 + 3, x1 - 3, 5.5, y0 + .2, 3);
      [9, 4.5].forEach(function (z, i) { tray(x0 + 3, x1 - 3, z, y0 + 9.4, 11 + i * 5); });
      glow(CX0 + 14, CH + 12, BAR[1] - (x0 + x1) / 2, 18, .1);
    }
    /* a straight vitrine: a glass box in a brass frame, éclairs and tarts in rows */
    function coldCase(x0, x1) {
      var y0 = CH + 1, y1 = CH + 17;
      box(x0, CH, 2, x1, y0, CD - 1.5, M.metal, 30);
      box(x0, y1, 2, x1, y1 + 1, CD - 1.5, M.metal, 30);
      plane([x0 + 1, y1 - .05, 3], [x1 - x0 - 2, 0, 0], [0, 0, CD - 6], M.led, 30);
      [x0, x1 - .8].forEach(function (x) { box(x, y0, 2, x + .8, y1, CD - 1.5, M.metal, 30); });
      inGroup('clear', function () {
        plane([x0 + .8, y0, CD - 1.6], [x1 - x0 - 1.6, 0, 0], [0, y1 - y0, 0], M.clear, 30);
        box(x0 + 1, y0 + 7.5, 3, x1 - 1, y0 + 7.9, CD - 2.5, M.clear, 30);
      });
      [18, 12.5, 7].forEach(function (z, i) { tray(x0 + 2, x1 - 2, z, y0, 2 + i * 4); });
      [17, 10].forEach(function (z, i) { tray(x0 + 2, x1 - 2, z, y0 + 7.9, 1 + i * 3); });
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
    /* a tiered cake on a brass stand under a glass dome (y: the surface it stands on) */
    function domeCake(x, z, y, m, m2) {
      lathe(x, z, [[0, y], [2.6, y], [2.4, y + .5], [.7, y + 1.2], [.6, y + 4.6], [5.4, y + 4.8], [5.5, y + 5.3], [0, y + 5.3]], 24, M.metal, { step: 99 });
      lathe(x, z, [[0, y + 5.3], [4.1, y + 5.3], [4.1, y + 8.4], [3.7, y + 8.8], [0, y + 8.8]], 24, m, { step: 99 });
      lathe(x, z, [[0, y + 8.8], [2.8, y + 8.8], [2.8, y + 11.4], [2.5, y + 11.7], [0, y + 11.7]], 20, m2 || M.sanitary, { step: 99 });
      for (var j = 0; j < 8; j++) K.orb(x + 3.5 * Math.cos(j * PI / 4), y + 8.9, z + 3.5 * Math.sin(j * PI / 4), .42, M.metal, 6);   // a line of gold pearls
      K.orb(x, y + 12.1, z, .7, M.feature, 8);
      inGroup('clear', function () { lathe(x, z, [[5.2, y + 5.3], [5.2, y + 12.6], [4.2, y + 15.4], [1.6, y + 16.6], [0, y + 16.8]], 24, M.clear, { step: 99 }); });
      K.orb(x, y + 17.3, z, .7, M.metal, 8);
    }
    /* a cake stand: a brass foot and stem, an ivory porcelain plate, pastries on it */
    function cakeStand(x, z, y, r, h, k) {
      lathe(x, z, [[0, y], [r * .55, y], [r * .5, y + .4], [.5, y + 1], [.45, y + h - .5], [r * .3, y + h - .3], [0, y + h - .3]], 20, M.metal, { step: 99 });
      lathe(x, z, [[0, y + h - .3], [r, y + h - .3], [r, y + h + .15], [r - .3, y + h + .3], [0, y + h + .3]], 24, M.ceramic, { step: 99 });
      var n = Math.max(3, Math.round(r * 1.1));
      for (var j = 0; j < n; j++) pastry(x + (r - 1.7) * Math.cos(j * 2 * PI / n), z + (r - 1.7) * Math.sin(j * 2 * PI / n), y + h + .3, k + j);
      pastry(x, z, y + h + .3, k + n);
    }
    /* three blank boxes stacked, each tied in a black ribbon with a bow */
    function boxes(x, z, y) {
      [[7, 7, 3.4], [5.8, 5.8, 2.8], [4.4, 4.4, 2.6]].reduce(function (yy, q, i) {
        var a = (i - 1) * .18, ca = Math.cos(a), sa = Math.sin(a);
        nest(K.frameOf([x, yy, z], [ca, 0, sa], [0, 1, 0], [-sa, 0, ca]), function () {
          rbox(-q[0] / 2, 0, -q[1] / 2, q[0] / 2, q[2], q[1] / 2, .12, M.c3, 99);
          box(-.3, -.01, -q[1] / 2 - .03, .3, q[2] + .03, q[1] / 2 + .03, M.black, 99);
          box(-q[0] / 2 - .03, -.01, -.3, q[0] / 2 + .03, q[2] + .03, .3, M.black, 99);
          if (i === 2) [-1, 1].forEach(function (sd) { K.orb(sd * .8, q[2] + .5, 0, .8, M.black, 8, .5); });
        });
        return yy + q[2];
      }, y);
    }
    /* a lamp at people height: a brass column on a round foot, an opal drum shade */
    function lamp(x, z, y, h, k) {
      lathe(x, z, [[0, y], [2.6, y], [2.6, y + .6], [1.2, y + 1.2], [.5, y + 1.8]], 24, M.metal, { step: 99 });
      K.rodY(x, z, y + 1.8, y + h - 5, .45, M.metal, 10);
      lathe(x, z, [[3.2, y + h - 6.6], [4.4, y + h - 6.6], [3.9, y + h], [3, y + h]], 28, M.shade, { step: 99 });
      lathe(x, z, [[4.45, y + h - 6.7], [4.45, y + h - 6.3]], 28, M.metal, { step: 99 });
      K.orb(x, y + h + .3, z, .5, M.metal, 8);
      return [x, y + h - 3, z, k];
    }
    var LAMPAT = [];
    function counterThings(len) {
      piece('counter-things', 'none');
      cakeCase(6, 82);
      coldCase(88, 136);
      rbox(146, CH, 6, 156, CH + .5, 14, .2, M.black, 30); rbox(149.4, CH + .5, 8.4, 151, CH + 5, 9.6, .3, M.black, 30);   // the till
      rbox(144, CH + 4.2, 7.6, 158, CH + 11.6, 8.3, .25, M.black, 30); plane([157.5, CH + 4.7, 8.32], [-13, 0, 0], [0, 6.4, 0], M.screen, 30);
      scale(170, 14);
      domeCake(183, 15, CH, M.c4, M.sanitary); domeCake(196, 12, CH, M.sanitary, M.feature);
      boxes(207, 18, CH);
      var q = lamp(209, 6, CH, 20, 420);
      LAMPAT.push([CX0 + q[2], q[1], BAR[1] - q[0], q[3]]); glow(CX0 + q[2], q[1], BAR[1] - q[0], 10, .1);
    }
    function counter() {
      var len = BAR[1] - BAR[0];
      K.counter(len, { h: CH, d: CD, m: M.pot, topM: M.stone, front: 'flute', over: 2.5, topTh: 2, toe: true, rail: M.metal });
      /* under the jewel-box vitrine the counter is clad in dark marble, banded in brass */
      box(4, 4, CD, 84, CH - 2, CD + 1.3, M.stone, 8, 'z');
      [[4, 4.6], [CH - 2.8, CH - 2]].forEach(function (q) { box(3.6, q[0], CD + 1.3, 84.4, q[1], CD + 1.6, M.metal, 30); });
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
      box(cx - R - 12, 0, 0, cx - R, H, F, M.c3, 6); box(cx + R, 0, 0, Math.min(W, cx + R + 12), H, F, M.c3, 6);
      [cx - R - 11.4, cx + R + .6].forEach(function (x) { K.flutes(x, x + 10.8, 4, ys - 2.5, F, { pitch: 2.2, depth: .7, gap: .15, m: M.c3 }); });   // the piers fluted in ivory stone
      surf(A, range(3), function (s, t) { var x = lerp(cx - R, cx + R, s); return [x, lerp(ya(x), H, t), F]; }, M.c3, { out: function () { return [0, 0, 1]; } });
      surf(A, range(2), function (s, t) { var a = PI * s; return [cx + R * Math.cos(a), ys + R * Math.sin(a), lerp(F - 8, F, t)]; }, M.glass, { out: function (p) { return [cx - p[0], ys - p[1], 0]; } });
      tube(function (s) { var a = PI * s; return [cx + (R + .5) * Math.cos(a), ys + (R + .5) * Math.sin(a), F + .3]; }, .7, 40, 6, M.metal);   // a brass bead round the arch's edge
      box(cx - R, 0, 40.5, cx + R, 3, F + 3, M.stone, 30);                        // the marble hearth
      [cx - R - 12, cx + R].forEach(function (x) { box(x - .5, ys - 2, F, x + 12.5, ys, F + 1.4, M.stone, 30); });   // the imposts
      glow(cx, ys + R - 10, F + 4, 40, .1);
    }
    /* the display table in the shop window: dark marble on brass, cake stands in a group of three, a domed cake,
       branches in a black lacquer vase, ribboned boxes and a lamp */
    function windowTable() {
      var x0 = WT[0], x1 = WT[1], z0 = WT[2], z1 = WT[3], h = 35, zm = (z0 + z1) / 2;
      piece('window-table');
      [[x0 + 3, z0 + 3], [x1 - 3, z0 + 3], [x0 + 3, z1 - 3], [x1 - 3, z1 - 3]].forEach(function (q) { K.rodY(q[0], q[1], 0, h - 1.4, .7, M.metal, 10); });
      K.rodX(x0 + 3, x1 - 3, 6, z0 + 3, .35, M.metal, 6); K.rodX(x0 + 3, x1 - 3, 6, z1 - 3, .35, M.metal, 6);
      rbox(x0, h - 1.4, z0, x1, h, z1, .3, M.stone, 8);
      piece('table-things', 'none');
      cakeStand(x0 + 8, zm - 1.5, h, 4.6, 10, 0); cakeStand(x0 + 17.5, zm + 2, h, 3.8, 5.5, 3); cakeStand(x0 + 27, zm - 1, h, 5.2, 13.5, 6);
      domeCake(x0 + 42, zm, h, M.feature, M.sanitary);
      piece('arrangement', 'none');
      var vx = x0 + 60;
      lathe(vx, zm, [[0, h], [2.6, h], [3.4, h + 4], [3, h + 10], [1.6, h + 13], [1.8, h + 14], [0, h + 14]], 24, M.pot, { step: 99 });   // a tall black lacquer vase of flowering branches
      K.reseed(91);
      for (var b = 0; b < 9; b++) (function (a, l, lean) {
        tube(function (t) { return [vx + Math.cos(a) * lean * t * l, h + 13 + l * t, zm + Math.sin(a) * lean * t * l]; }, .12, 4, 3, M.bark);
        for (var f = 0; f < 3; f++) K.orb(vx + Math.cos(a) * lean * l * (1 - f * .22), h + 13 + l * (1 - f * .22) + 1, zm + Math.sin(a) * lean * l * (1 - f * .22), .9 - f * .15, (b + f) % 3 ? M.linen : M.feature, 6, .8);
      })(b * 2.4, 16 + K.rnd() * 14, .18 + K.rnd() * .2);
      boxes(x0 + 75, zm + 1.5, h);
      var q = lamp(x1 - 7, zm, h, 21, 420);
      LAMPAT.push(q); glow(q[0], q[1], q[2], 10, .1);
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
    /* a black lacquer chair: a deep velvet seat, an upholstered back pad under a bowed top rail (own frame: centred
       on x, its back at z = 0) */
    function spindleChair() {
      var m = M.pot, sy = 18;
      rbox(-8.6, sy - 1.3, 1.2, 8.6, sy, 16.6, .55, m, 99);
      rbox(-8.3, sy, 1.5, 8.3, sy + 2.8, 16.3, 1.3, M.sofa, 99);                       // a deep velvet seat
      rbox(-6.8, sy + 6, -.6, 6.8, 31.2, 1.5, 1.1, M.sofa, 99);                        // the back pad in the same velvet
      [-1, 1].forEach(function (sd) {
        tube(function (s) { return [sd * lerp(8, 7.2, s), lerp(0, 33.5, s), lerp(2.2, -.4, s)]; }, .62, 3, 6, m);       // the back legs, rising into posts
        tube(function (s) { return [sd * lerp(8, 7.2, s), lerp(0, sy - 1.3, s), lerp(16.4, 15, s)]; }, .58, 2, 6, m);
        K.rodZ(sd * 7.7, 6.5, 2, 15.6, .35, m, 5);
      });
      K.rodX(-7.8, 7.8, 8.5, 15.4, .35, m, 5);
      tube(function (s) { var x = lerp(-7.2, 7.2, s); return [x, 33.2 - .4 * Math.cos(PI * (s - .5)), -.4 - 1.6 * Math.sin(PI * s)]; }, 1, 10, 7, m);   // the bowed top rail
      K.rodX(-7.2, 7.2, sy + 2.2, 1.8, .4, m, 5);
    }
    /* a small round table: dark marble on a turned brass column with three splayed feet */
    function marbleTable(cx, cz, r) {
      var h = 30;
      for (var k = 0; k < 3; k++) (function (a) { tube(function (s) { return [cx + lerp(1.2, 11, s) * Math.cos(a), lerp(5, .6, Math.pow(s, .7)), cz + lerp(1.2, 11, s) * Math.sin(a)]; }, .7, 4, 8, M.metal); })(PI / 2 + k * 2 * PI / 3);
      lathe(cx, cz, [[0, 3], [2.2, 3], [2.4, 6], [1.4, 9], [1.1, h - 5], [1.7, h - 3.5], [3.4, h - 1.4], [0, h - 1.4]], 24, M.metal, { step: 99 });
      lathe(cx, cz, [[0, h - 1.4], [r - .4, h - 1.4], [r, h - 1], [r, h - .4], [r - .4, h], [0, h]], 30, M.stone, { step: 99 });
    }
    /* the window bench: a black lacquer box with a velvet cushion and linen cushions under the glass */
    function windowBench() {
      piece('bench');
      box(BENCH[0], 0, L - 20, BENCH[1], 3, L - 4, M.black, 30);
      rbox(BENCH[0], 3, L - 20, BENCH[1], 16, L - 3, .5, M.pot, 12);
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
      lathe(TX - 5, z + 4.5, [[0, 30], [1.4, 30], [1.6, 32], [.6, 35], [.7, 36.2], [0, 36.2]], 14, M.ceramic, { step: 99 });   // a porcelain bud vase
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
    /* the boiserie: a raised lacquer field inside a thin gilded moulding (wall axes) */
    var field = function (u0, y0, u1, y1) { rbox(u0 + 1.4, y0 + 1.4, 0, u1 - 1.4, y1 - 1.4, .55, .25, M.pot, 8); K.panel(u0, y0, u1, y1, M.metal, 0, GILT); };
    /* the ivory walls: a panelled dado with a rail, gilded mouldings above it */
    var dado = function (u0, u1) {
      rbox(u0, 36, 0, u1, 37.6, 1.5, .3, M.trim, 30);
      var n = Math.max(1, Math.round((u1 - u0) / 34)), w = (u1 - u0) / n;
      for (var i = 0; i < n; i++) K.panel(u0 + i * w + 3, 9, u0 + (i + 1) * w - 3, 31, M.trim, 0);
    };
    /* the arched mirror in a gilt frame (wall axes) */
    function mirror() {
      var u0 = MIR[0], u1 = MIR[1], y0 = MIR[2], ys = MIR[3], R = MIR[4], d = MIR[5], cu = (u0 + u1) / 2;
      box(u0 - 2.6, y0 - 2.6, 0, u1 + 2.6, ys, .9, M.black, 30);
      surf(range(16), [0, 1], function (s, t) { var a = PI * s; return [cu + (R + 2.6) * t * Math.cos(a), ys + (R + 2.6) * t * Math.sin(a), .9]; }, M.black, { n: function () { return [0, 0, 1]; } });
      /* the glass: the viewer draws the mirror group as it stands, not through the wall's frame, so it is laid in
         world terms (wall B: u is z, d is in from x = W) */
      inGroup('mirror', function () {
        plane([W - d, y0, u1], [0, 0, u0 - u1], [0, ys - y0, 0], M.mirror, 6);
        surf(range(16), [0, 1], function (s, t) { var a = PI * s; return [W - d, ys + R * t * Math.sin(a), cu + R * t * Math.cos(a)]; }, M.mirror, { n: function () { return [-1, 0, 0]; } });
      });
      var edge = function (s, o) {                                           // round the glass, o out from it: up the left, over the arch, down the right, along the foot
        var u0o = u0 - o, u1o = u1 + o, yo = y0 - o, Ro = R + o, P = 2 * (ys - yo) + PI * Ro + (u1o - u0o), q = s * P;
        if (q < ys - yo) return [u0o, yo + q];
        q -= ys - yo; if (q < PI * Ro) { var a = PI - q / Ro; return [cu + Ro * Math.cos(a), ys + Ro * Math.sin(a)]; }
        q -= PI * Ro; if (q < ys - yo) return [u1o, ys - q];
        q -= ys - yo; return [u1o - q, yo];
      };
      tube(function (s) { var e = edge(s, .6); return [e[0], e[1], d + .5]; }, 1.1, 72, 8, M.metal);
      tube(function (s) { var e = edge(s, 2.2); return [e[0], e[1], d + .1]; }, .55, 72, 6, M.metal);
      K.orb(cu, ys + R + 2.4, d + .6, 1.5, M.metal, 12, .6);                // a gilt shell at the crown
    }
    var D = {
      A: function () {
        oven(92, 176); ovenArch(92, 176);
        provingShelf(6, 70);
      },
      B: function () {
        piece('wall', 'none');
        [[100, 120], [120, 168], [168, 240], [240, 288], [288, 356]].forEach(function (q, i) { if (i > 0) K.panel(q[0] + 3, 44, q[1] - 3, 112, M.metal, 0, GILT); });
        mirror();
        [TABLES[0], TABLES[2]].forEach(function (z, i) {
          K.picture(z - 15, 52, z + 15, 86, i + 1, M.metal, 3);
          K.rodZ(z, 90, 0, 6, .3, M.metal, 6); tube(function (t) { return [z, lerp(90, 88.4, t), 6 + .5 * t]; }, .3, 3, 5, M.metal);
          K.rodX(z - 8, z + 8, 88, 6.6, .9, M.metal, 14); plane([z - 7.6, 87.2, 7.1], [15.2, 0, 0], [0, 0, -.9], M.led, 30);
        });
        piece('dado', 'none');
        dado(SCREEN + 1, L - 4);
      },
      C: function () {
        K.shopfront(W - SHOP[1], W - SHOP[0], 104, { door: [W - DOOR[1], W - DOOR[0]], transom: 86, riser: 18, riserM: M.pot, m: M.black, pane: 40, handleM: M.metal });
        K.blind(W - SHOP[1] + 1, W - DOOR[1] - 3, 104, 92, 'roller', { m: M.linen, tubeM: M.metal });
        K.blind(W - DOOR[0] + 3, W - SHOP[0] - 1, 104, 92, 'roller', { m: M.linen, tubeM: M.metal });
      },
      D: function () {
        breadWall();
        /* the boiserie either side of the bread wall: a dado field, a tall field above it */
        [[2, BW[0] - 3], [BW[1] + 3, L - SCREEN - 2]].forEach(function (q) { field(q[0], 7, q[1], 33); field(q[0], 40, q[1], 112); });
        rbox(0, 35, 0, L - SCREEN, 36.4, 1.2, .3, M.pot, 30); box(0, 36.4, .9, L - SCREEN, 36.7, 1.25, M.metal, 30);
        K.door(L - SCREEN + 24, L - SCREEN + 56, 84);
      }
    };
    var wallBand = function (k) {
      if (k === 'D') return [[0, H, M.pot, 0, L - SCREEN], [0, H, M.paint, L - SCREEN, L]];
      return [[0, H, M.paint]];
    };
    K.walls(spec, function (k) { piece('wall', 'none'); D[k](); }, { skirt: {}, step: 4, bands: wallBand });

    /* ================= floor and furniture ================= */
    /* cream marble cabochon: octagons 18 in across with small squares of black marble set on point between them, on a
       fine grout; clipped at the walls */
    (function cabochon() {
      group('floor'); piece('floor', 'none');
      var S = 18, c = 3.4, g = .09, d = c - .32, up = function () { return [0, 1, 0]; }, ox = (W % S) / 2;
      plane([0, 0, L], [W, 0, 0], [0, 0, -L], M.floor, 6);
      var tri = function (A, B, C, m) {
        var u = [B[0] - A[0], B[1] - A[1]], v = [C[0] - A[0], C[1] - A[1]];
        if (u[1] * v[0] - u[0] * v[1] < 0) { var T = B; B = C; C = T; }
        var P = [[A[0], .06, A[1]], [B[0], .06, B[1]], [C[0], .06, C[1]]];
        surf([0, 1], [0, 1], function (ss, t) { return ss ? (t ? P[2] : P[1]) : (t ? P[2] : P[0]); }, m, { n: up });
      };
      var clip = function (poly, inside, cut) {
        var out = [];
        for (var i = 0; i < poly.length; i++) { var a = poly[i], b = poly[(i + 1) % poly.length], ia = inside(a), ib = inside(b); if (ia) out.push(a); if (ia !== ib) out.push(cut(a, b)); }
        return out;
      };
      var cutX = function (x) { return function (a, b) { var t = (x - a[0]) / (b[0] - a[0]); return [x, a[1] + t * (b[1] - a[1])]; }; };
      var cutZ = function (z) { return function (a, b) { var t = (z - a[1]) / (b[1] - a[1]); return [a[0] + t * (b[0] - a[0]), z]; }; };
      var lay = function (poly, m) {
        poly = clip(poly, function (p) { return p[0] >= 0; }, cutX(0)); poly = clip(poly, function (p) { return p[0] <= W; }, cutX(W));
        poly = clip(poly, function (p) { return p[1] >= 0; }, cutZ(0)); poly = clip(poly, function (p) { return p[1] <= L; }, cutZ(L));
        for (var i = 1; i + 1 < poly.length; i++) tri(poly[0], poly[i], poly[i + 1], m);
      };
      for (var i = -1; i * S + ox < W; i++) for (var j = 0; j * S < L; j++) {
        var x0 = ox + i * S, z0 = j * S, x1 = x0 + S, z1 = z0 + S;
        lay([[x0 + c, z0 + g], [x1 - c, z0 + g], [x1 - g, z0 + c], [x1 - g, z1 - c], [x1 - c, z1 - g], [x0 + c, z1 - g], [x0 + g, z1 - c], [x0 + g, z0 + c]], M.tile);
        lay([[x0, z0 - d], [x0 + d, z0], [x0, z0 + d], [x0 - d, z0]], M.tile2);
      }
    })();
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
    /* the statement over the counter: a long brass bar on two rods, seven opal globes hung from it on short stems */
    group('furn'); piece('light', 'none');
    [GLOBES[0] + 8, GLOBES[GLOBES.length - 1] - 8].forEach(function (z) { K.disc(GX, z, H - .8, 2.4, .8, M.metal, 16); K.rodY(GX, z, GY, H - .8, .25, M.metal, 6); });
    K.rodZ(GX, GY, GLOBES[0] - 6, GLOBES[GLOBES.length - 1] + 6, .75, M.metal, 12);
    K.rodZ(GX, GY + 2.2, GLOBES[0] - 4, GLOBES[GLOBES.length - 1] + 4, .35, M.metal, 8);
    [GLOBES[0] - 6, GLOBES[GLOBES.length - 1] + 6].forEach(function (z) { K.orb(GX, GY, z, 1.1, M.metal, 10); });
    GLOBES.forEach(function (z) {
      K.rodY(GX, z, GY - 6, GY, .3, M.metal, 6);
      lathe(GX, z, [[0, GY - 5.2], [1.4, GY - 5.2], [2.4, GY - 6.6], [2.6, GY - 7.4], [0, GY - 7.4]], 20, M.metal, { step: 99 });
      K.orb(GX, GY - 12, z, 5, M.shade, 24);
      glow(GX, GY - 12, z, 14, .14);
    });
    TABLES.forEach(function (z) { bell(TX, z, 44); });
    bell(BT[0], BT[1], 46);
    DOWN.forEach(function (p) { glows.push([p[0], H - .5, p[1], 5, .3, 'ceil']); });
    /* the finish (js/view.js, as in the home rooms): each lamp a spot, contact shade under what stands on the floor, the big blocks for occlusion */
    var SP = [], LN = [], BL = [], BX = [];
    var spot = function (x, y, z, k, co, ci) { SP.push([x, y, z, k, co === undefined ? .6 : co, ci === undefined ? .88 : ci, 0]); };
    var line = function (a, b, k) { LN.push(a.concat(b, [k])); };
    var foot = function (x, z, r, k) { BL.push([x, z, r, k || .35]); };
    DOWN.forEach(function (p) { spot(p[0], H - 1, p[1], 1300); });
    GLOBES.forEach(function (z) { spot(GX, GY - 12, z, 520, .55, .9); });
    LAMPAT.forEach(function (q) { spot(q[0], q[1], q[2], q[3], .45, .9); });
    TABLES.forEach(function (z) { spot(TX, H - 46, z, 700, .5, .85); foot(TX, z, 13, .45); foot(TX, z - 21, 10); foot(TX, z + 21, 10); });
    spot(BT[0], H - 48, BT[1], 700, .5, .85); foot(BT[0], BT[1], 12, .45);
    [[WT[0] + 3, WT[2] + 3], [WT[1] - 3, WT[2] + 3], [WT[0] + 3, WT[3] - 3], [WT[1] - 3, WT[3] - 3]].forEach(function (q) { foot(q[0], q[1], 3.5, .4); });
    BX.push([[CX0, 0, BAR[0]], [CX0 + CD, CH, BAR[1]]], [[0, 0, L - BW[1]], [21, 34, L - BW[0]]], [[BENCH[0], 0, L - 20], [BENCH[1], 19, L - 3]], [[6, 0, 50], [56, 36, 86]]);
    return { rug: [W / 2, L / 2, W / 2, L / 2], glows: glows, mirror: MIRROR,
      finish: { art: 0, sun: .6, sunDir: [-.3, -.7, -1], ao: .55, lamp: .42, soft: 220, boxes: BX, casters: [], lines: LN, blobs: BL, spots: SP } };
  }

  var DOORX = (DOOR[0] + DOOR[1]) / 2;
  var MW = W - MIR[5], MC = (MIR[0] + MIR[1]) / 2, MT = MIR[3] + MIR[4];
  var MIRROR = { p: [MW, (MIR[2] + MT) / 2, MC], n: [-1, 0, 0], gap: 6, wall: 'B',
    pts: [[MW, MIR[2], MIR[0]], [MW, MIR[2], MIR[1]], [MW, MIR[3], MIR[0]], [MW, MIR[3], MIR[1]], [MW, MT, MC], [MW, (MIR[2] + MT) / 2, MC]] };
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
      entry: [DOORX, L - 30], look: [14, 66, 214], mirror: MIRROR,
      env: [W / 2, 60, L / 2], rug: [W / 2, L / 2, W / 2, L / 2],
      glows: []
    }
  };

  /* the page's controls (js/configurator.js). One design: `single` hides the theme and part-by-part lists */
  spec.ui = {
    tab: 'Bakery', title: 'Bakery', single: true,
    blurb: 'A 16 by 30 ft Parisian pâtisserie for eight, finished as one design: a bread wall of black lacquer shelving with brass rails and a warm line of light under every shelf in a black lacquer boiserie with gilded mouldings, a fluted black lacquer counter with a dark marble top and a brass foot rail, a jewel-box vitrine of curved glass in brass on dark marble, full of small glossy pastries, cakes under glass domes, a row of opal globes on brass, ivory plaster with gilded mouldings, dark marble tables on brass, black lacquer chairs in aubergine velvet, an arched gilt mirror, a cream marble cabochon floor, and the oven in black and brass in an arch of fluted stone behind glass.',
    strip: [['paint', 1], ['lacquer', 1.2], ['stone', .9], ['seats', .7], ['floor', 1.1]],
    parts: [
      { id: 'paint', name: 'Plaster', note: 'Warm ivory plaster with gilded mouldings over a panelled dado', opts: [['ivory', 'Warm ivory', '#e6dccb', { paint: '#e6dccb' }]] },
      { id: 'lacquer', name: 'Lacquer', note: 'The boiserie, the bread wall, the counter, the chairs and the bench', opts: [['black', 'Black lacquer', '#15110f', { pot: '#15110f' }]] },
      { id: 'floor', name: 'Floor', note: 'Cream marble cabochon with small black marble squares', opts: [['cabochon', 'Cream marble cabochon', ['#e9e1d1', '#161314'], { tile: '#e9e1d1', tileA: [0, [997, 997, 0, 0], '#c7baa5'], tile2: '#161314', tileB: [0, [997, 997, 0, 0], '#4d4846'], floor: '#b9ad99', floorB: '#ada18e', floorKind: 15 }]] },
      { id: 'stone', name: 'Marble', note: 'The counter top, the vitrine plinth and the table tops', opts: [['nero', 'Near-black marble, fine pale veins', ['#141213', '#4a4339'], { stone: '#141213', vein: '#4a4339' }]] },
      { id: 'fittings', name: 'Brass', note: 'The vitrine frames, the rails, the globes, the mirror frame and the mouldings', opts: [['brass', 'Brass', '#b48c45', { metal: [.54, .43, .21], rough: 1.1 }]] },
      { id: 'seats', name: 'Velvet', note: 'The chair seats and backs and the window bench', opts: [['aubergine', 'Aubergine velvet', '#36202a', { sofa: '#36202a', sheen: .25, gloss: 0 }]] },
      { id: 'accent', name: 'Crust', note: 'The darkest bake on the loaves', opts: [['crust', 'Crust brown', '#6a3518', { accent: '#6a3518' }]] },
      { id: 'light', name: 'Lamp light', note: 'The colour of the lamps', opts: [['warm', 'Warm', '#ffe3b4', { light: 'warm' }]] }
    ],
    looks: [
      { id: 'bread', name: 'Bread wall', line: 'A Parisian pâtisserie in black lacquer, ivory plaster, dark marble and brass: a lit bread wall in a gilded boiserie, a jewel-box vitrine of pastries, opal globes, aubergine velvet chairs, an arched gilt mirror and a cream marble cabochon floor',
        set: { paint: 'ivory', lacquer: 'black', floor: 'cabochon', stone: 'nero', fittings: 'brass', seats: 'aubergine', accent: 'crust', light: 'warm' },
        extra: { trim: '#ebe2d0', linen: '#eee6d6', wood: '#3a2a20', woodGrain: .5, joinery: '#2a211c', cane: '#8d6a40', ceramic: '#f0e9dc', glaze: .6,
          fabric: '#b57a3b', c2: '#93562a', feature: '#7c1830', c1: '#5f7034', c4: '#3a1f14', sanitary: '#efe4cf', black: '#070605', c3: '#d2c4aa',
          shade: '#f4e8d2', mirror: '#8a806f', art: ['#e6dccb', '#1a1716', '#a47b3c'], mix: [1.3, .7],
          night: { day: .08, lamps: 1.6, exposure: 1.12 }, exposure: 1 } }
    ]
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = spec;
  else { host.Rooms = host.Rooms || {}; host.Rooms.bakery = spec; }
})(this);
