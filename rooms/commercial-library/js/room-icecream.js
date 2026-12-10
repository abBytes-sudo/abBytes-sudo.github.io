/* The ice-cream parlour (14 ft by 26 ft, 11 ft ceiling tented down to 9 ft at the sides, fourteen seats): one
   finished design, "Striped tent". A red-and-white striped tent hangs under the ceiling, its ridge down the middle
   of the room, a scalloped valance along both sides and bare round bulbs along the ridge and the seams. Across the
   back, a dipping counter faced in white tile with red grout and edged in chrome: 24 tubs in two rows under a curved
   glass sneeze screen, a rail of toppings, and the waffle-cone station at the east end. Behind it, syrup pumps on
   the back counter under a flavour board. A window ledge with six red stools on chrome posts across the shopfront,
   four two-top tables in the middle, and a takeaway hatch in the shopfront.
   The tent, counter, stools, chairs, tables and lamps are this room's own: built here, not in the kit.
   Built on js/kit.js, js/forms.js, js/fixtures.js, js/furniture.js and js/kit-commercial.js. After any change
   here run:  node tools/bake.js icecream 600 tent
   World: x west to east, z from the back wall (0) to the shopfront. */
(function (host) {
  'use strict';
  var PI = Math.PI;
  var W = 168, L = 312, H = 132, EAVE = 108, RIDGE = 129;
  var STYLES = ['tent'];
  var WALLS = {
    A: { len: W, o: [0, 0, 0], U: [1, 0, 0], N: [0, 0, 1] },          // behind the counter
    B: { len: L, o: [W, 0, 0], U: [0, 0, 1], N: [-1, 0, 0] },
    C: { len: W, o: [W, 0, L], U: [-1, 0, 0], N: [0, 0, -1] },        // the shopfront (u = W - x)
    D: { len: L, o: [0, 0, L], U: [0, 0, -1], N: [1, 0, 0] }
  };
  var BAR = [10, 158], CZ = 40, CD = 30, CH = 40;                      // the dipping counter: its run along x, staff edge (z), depth, height
  var TUBX = [14, 116], WAF = [122, 156];                              // the tubs and the waffle-cone station, along x
  var SHOP = [6, 134], DOOR = [98, 134], HATCH = [140, 164];           // the shopfront glazing, its door, the hatch (x)
  var LEDGE = [6, 95], PERCH = [13.5, 28.5, 43.5, 58.5, 73.5, 88.5];               // the window ledge and its stools, by x
  var PX = W / 2, PZ = 197.5, PR = 62;                                 // the striped centre pole, and the ring its tables stand on
  var TAB = [[PX - PR, PZ], [PX + PR, PZ], [PX, PZ - PR], [PX, PZ + PR]];   // the tables round the banquette
  var DADO = 44;                                                       // the tile stops here and the stripes come down to it
  var STRIPE = 13;                                                     // the width of a stripe of the tent

  function make(K, style) {
    var M = K.M, box = K.box, rbox = K.rbox, tube = K.tube, lathe = K.lathe, plane = K.plane, surf = K.surf, piece = K.piece, group = K.group, put = K.put, inGroup = K.inGroup, lerp = K.lerp, nest = K.nest;
    var glows = [];
    var glow = function (x, y, z, r, k, tag) { glows.push([x, y, z, r, k, tag || null]); };
    var range = function (n) { var a = []; for (var i = 0; i <= n; i++) a.push(i / n); return a; };
    var FLAVOURS = [M.linen, M.pot, M.sanitary, M.ceramic, M.feature, M.fabric];


    /* ================= the tent ================= */
    /* the cloth's height at x (straight from the ridge to the eave), less a soft sag between the seams */
    function tentY(x, z) {
      var t = Math.abs(x - W / 2) / (W / 2), y = lerp(RIDGE, EAVE, t);
      var f = ((z % STRIPE) + STRIPE) % STRIPE / STRIPE;
      return y - 1.3 * Math.sin(PI * f) * Math.sin(PI * t);
    }
    function tent() {
      group('ceil'); piece('tent', 'none');
      for (var z0 = 0, k = 0; z0 < L - .01; z0 += STRIPE, k++) (function (z0, z1, m) {
        [[0, W / 2], [W / 2, W]].forEach(function (h) {
          surf(range(6), range(4), function (s, t) { var x = lerp(h[0], h[1], s), z = lerp(z0, z1, t); return [x, tentY(x, z === z1 && z1 % STRIPE === 0 ? z1 - .001 : z), z]; }, m,
            { out: function (p) { return [p[0] > W / 2 ? .26 : -.26, -1, 0]; } });
        });
      })(z0, Math.min(L, z0 + STRIPE), k % 2 ? M.accent : M.linen);
      /* a white batten along the ridge, and the plain ceiling above the cloth */
      rbox(W / 2 - 1.6, RIDGE - 1.2, 0, W / 2 + 1.6, RIDGE + .8, L, .5, M.trim, 40);
      [[0, 1], [W - 3, -1]].forEach(function (e) { box(e[0], EAVE - 1, 0, e[0] + 3, EAVE + 1.4, L, M.trim, 40); });
      K.plainCeiling(W, L, H, M.trim);
    }
    /* small opal globes along the ridge */
    function bulbs() {
      group('furn'); piece('light', 'none');
      [W / 2].forEach(function (x, line) {
        var y0 = tentY(x, 0) - (line ? .6 : 1.4);
        K.rodZ(x, y0, 6, L - 6, .14, M.black, 4);
        for (var z = 9; z < L - 6; z += 26) {
          if (!line && Math.abs(z - PZ) < 8) continue;                  // the pole meets the ridge here
          var y = tentY(x, z) - (line ? .6 : 1.4);
          lathe(x, z, [[0, y], [.7, y], [.7, y - 1.6], [0, y - 1.6]], 8, M.black, { step: 99 });
          K.orb(x, y - 3.6, z, 2.2, M.glass, 14);
          glow(x, y - 4, z, 12, .06);
        }
      });
    }

    /* ================= the dipping counter (counter frame: x from the west end, staff at z < 0, customers at z = CD) ================= */
    function tubs() {
      var n = 12, w = (TUBX[1] - TUBX[0]) / n;
      box(TUBX[0] - 1, CH, 3.5, TUBX[1] + 1, CH + .4, 25.5, M.black, 30);                          // the well
      [7, 18].forEach(function (z, r) {
        for (var i = 0; i < n; i++) {
          var x = TUBX[0] + w * (i + .5), m = FLAVOURS[(i * 2 + r * 5) % FLAVOURS.length];
          rbox(x - w / 2 + .5, CH + .4, z - 4.8, x + w / 2 - .5, CH + 2.6, z + 4.8, .3, M.metal, 99);
          surf(range(6), range(6), function (s, t) { var a = lerp(-w / 2 + 1.1, w / 2 - 1.1, s), b = lerp(-4.2, 4.2, t), h = 2.2 * Math.max(0, 1 - Math.pow(a / (w / 2), 2) * .7 - Math.pow(b / 4.6, 2) * .7) + .4 * Math.sin(a * 2.1 + b * 1.7 + i); return [x + a, CH + 2.3 + h, z + b]; }, m, { out: function (p) { return [p[0] - x, 2.4, p[2] - z]; } });
          if ((i + r) % 3 === 0) tube(function (s) { return [x - 1 + 3 * s, CH + 4 + 5 * s, z - 2 - 3 * s]; }, .3, 1, 5, M.metal);   // a scoop left in the tub
        }
      });
      /* the rail of toppings along the staff's edge */
      for (var x = TUBX[0] + 1; x < TUBX[1] - 3; x += 6.8) {
        rbox(x, CH + .4, -.2, x + 6, CH + 3.4, 3.2, .2, M.metal, 99);
        for (var j = 0; j < 7; j++) K.orb(x + 1 + (j % 4) * 1.3, CH + 3.4, .6 + Math.floor(j / 4) * 1.4, .55, FLAVOURS[(Math.round(x) + j) % FLAVOURS.length], 5, .6);
      }
      /* the curved glass sneeze screen: up from the customers' edge, then back over the tubs */
      var zc = 15.6, yc = CH + 11, R = 13;
      inGroup('clear', function () {
        plane([TUBX[0] - 2, CH + .4, CD - 1.4], [TUBX[1] - TUBX[0] + 4, 0, 0], [0, yc - CH - .4, 0], M.clear, 30);
        surf(range(12), range(8), function (s, t) { var a = t * PI / 2; return [lerp(TUBX[0] - 2, TUBX[1] + 2, s), yc + R * Math.sin(a), zc + (CD - 1.4 - zc) * Math.cos(a)]; }, M.clear, { out: function (p) { return [0, p[1] - yc, p[2] - zc]; } });
      });
      [TUBX[0] - 2.6, TUBX[1] + 1.4].forEach(function (x) {
        tube(function (s) { var a = s < .45 ? 0 : (s - .45) / .55 * PI / 2, up = s < .45 ? s / .45 : 1; return [x + .6, s < .45 ? lerp(CH + .4, yc, up) : yc + R * Math.sin(a), s < .45 ? CD - 1.4 : zc + (CD - 1.4 - zc) * Math.cos(a)]; }, .45, 12, 6, M.metal);
      });
      K.rodX(TUBX[0] - 2.4, TUBX[1] + 2.4, yc + R, zc, .45, M.metal, 6);
      plane([TUBX[0], yc + R - .6, zc - 2], [TUBX[1] - TUBX[0], 0, 0], [0, 0, 4], M.led, 30);
      glow(CX(TUBX[0] / 2 + TUBX[1] / 2), CH + 8, CZ + 16, 30, .12);
    }
    function CX(x) { return BAR[0] + x; }
    /* the waffle-cone station: two irons, stacks of cones in a rack, a till */
    function waffles() {
      var x0 = WAF[0], x1 = WAF[1];
      [x0 + 6, x0 + 17].forEach(function (x) {
        rbox(x - 5, CH, 4, x + 5, CH + 3.2, 13, .6, M.black, 99);
        K.disc(x, 8.5, CH + 3.2, 4.4, 1.6, M.metal, 18);
        tube(function (s) { return [x, CH + 5 + 4 * s, 13 + 5 * s]; }, .4, 1, 5, M.black);
      });
      rbox(x0 + 2, CH, 17, x1 - 2, CH + 6, 27, .4, M.metal, 99);                                  // the cone rack, cones standing in it
      for (var i = 0; i < 10; i++) { var cx = x0 + 5.5 + (i % 5) * 5.6, cz = 19.5 + Math.floor(i / 5) * 5;
        for (var k = 0; k < 3; k++) lathe(cx, cz, [[0, CH + 1 + k * 1.3], [1.9, CH + 7.4 + k * 1.3], [1.6, CH + 7.4 + k * 1.3]], 10, M.cane, { step: 99 });
        if (i % 3 === 1) K.orb(cx, CH + 11, cz, 2, FLAVOURS[i % FLAVOURS.length], 10, .9);
      }
      rbox(x1 - 12, CH, 2, x1 - 2, CH + .5, 10, .2, M.black, 30); rbox(x1 - 8, CH + .5, 4, x1 - 6.4, CH + 5, 5.2, .3, M.black, 30);   // the till
      rbox(x1 - 14, CH + 4.2, 3.4, x1, CH + 11.4, 4.1, .25, M.black, 30); plane([x1 - .5, CH + 4.7, 4.12], [-13, 0, 0], [0, 6.2, 0], M.screen, 30);
    }
    function counter() {
      var len = BAR[1] - BAR[0];
      K.counter(len, { h: CH, d: CD, m: M.joinery, topM: M.stone, front: 'plain', over: 1.5, topTh: 1.8, toe: true });
      /* chrome along the front's top edge, down its corners, and a band at the kick */
      K.rodX(0, len, CH - .9, CD + 1.7, .9, M.metal, 8); K.rodX(.4, len - .4, 5.2, CD + .3, .55, M.metal, 6);
      plane([.9, 6, CD + .12], [len - 1.8, 0, 0], [0, CH - 8.2, 0], M.glass, 4);                                  // the front, lit from within
      for (var f = 6; f < len - 3; f += 6) K.rodY(f, CD + .5, 6, CH - 2.2, .32, M.metal, 4);
      [0, len].forEach(function (x) { K.rodY(x, CD + .2, 4.6, CH - 1, .8, M.metal, 8); });
      piece('counter-things', 'none');
      tubs(); waffles();
    }

    /* ================= the back wall (wall axes) ================= */
    /* syrup pumps on the back counter */
    function pumps(u0, u1) {
      for (var u = u0, k = 0; u < u1; u += 7.4, k++) {
        lathe(u, 7, [[0, 36], [2.4, 36], [2.4, 45], [2, 46], [.8, 46.4], [0, 46.4]], 12, FLAVOURS[(k * 3) % FLAVOURS.length], { step: 99 });
        K.rodY(u, 7, 46.4, 50.5, .4, M.metal, 6);
        rbox(u - 1, 50.5, 5, u + 1, 51.6, 11.5, .3, M.metal, 99);
        tube(function (s) { return [u, 51 - 2 * s, 11.5 + 1.6 * s]; }, .3, 1, 4, M.metal);
      }
    }
    /* the flavour board: a white enamel panel under a red header, blank lines with a dot of colour each */
    function board(u0, y0, u1, y1) {
      rbox(u0 - 1.5, y0 - 1.5, 0, u1 + 1.5, y1 + 1.5, 1.4, .4, M.metal, 30);
      box(u0, y0, 1.4, u1, y1 - 8, 1.6, M.trim, 30, 'z');
      box(u0, y1 - 8, 1.4, u1, y1, 1.6, M.accent, 30, 'z');
      for (var c = 0; c < 3; c++) for (var r = 0; r < 8; r++) {
        var ua = lerp(u0 + 4, u1 - 4, c / 3) + 1, y = y1 - 12 - r * ((y1 - y0 - 16) / 8);
        K.orb(ua + 1, y + .4, 1.9, .9, FLAVOURS[(c * 8 + r) % FLAVOURS.length], 8, .4);
        box(ua + 3.4, y, 1.6, ua + 3.4 + 9 + ((c + r) % 3) * 2.5, y + .7, 1.75, M.black, 30, 'z');
        box(ua + (u1 - u0 - 8) / 3 - 7, y, 1.6, ua + (u1 - u0 - 8) / 3 - 3, y + .7, 1.75, M.black, 30, 'z');
      }
    }
    function backWall() {
      piece('back-counter', 'none');
      box(4, 0, 0, W - 4, 4, 22, M.black, 30, 'z');
      box(4, 4, 0, W - 4, 34.4, 23, M.joinery, 12, 'z');
      for (var u = 4; u < W - 4; u += 20) { box(u + .15, 6, 23, u + 19.85, 33.6, 23.2, M.trim, 99); K.rodX(u + 6, u + 14, 30, 23.8, .3, M.metal, 4); }
      rbox(3, 34.4, 0, W - 3, 36, 24, .3, M.metal, 30);
      pumps(14, 74);
      /* a soft-serve machine and a blender at the east end */
      rbox(92, 36, 2, 112, 62, 20, 1.2, M.metal, 12); box(94, 52, 20, 110, 60, 20.3, M.screen, 30); rbox(93, 36, 18, 111, 37.4, 26, .3, M.black, 30); [97, 107].forEach(function (u) { K.rodY(u, 21, 44, 49, .8, M.metal, 8); rbox(u - 1.4, 49, 19, u + 1.4, 52, 22, .4, M.metal, 99); });
      lathe(126, 10, [[0, 36], [3, 36], [3.2, 42], [2.6, 43], [0, 43]], 14, M.black, { step: 99 }); inGroup('clear', function () { lathe(126, 10, [[2.4, 43], [3, 53], [0, 53.5]], 14, M.clear, { step: 99 }); });
      for (u = 136; u < 158; u += 6) { lathe(u, 10, [[0, 36], [2.4, 36], [2.6, 41], [0, 41.2]], 12, M.trim, { step: 99 }); }
      mirrorArch(W / 2 - 34, W / 2 + 34, 40);
    }

    /* ================= this room's seats and tables ================= */
    /* a red vinyl stool on a chrome post, fixed to the floor (own frame: centred) */
    function perch() {
      lathe(0, 0, [[0, 0], [5.4, 0], [5.4, .6], [1.5, 1.6], [1.1, 2.4], [0, 2.4]], 18, M.metal, { step: 99 });
      K.rodY(0, 0, 2.4, 26, 1.1, M.metal, 10);
      lathe(0, 0, [[0, 26], [3, 26], [3.2, 26.8], [0, 27]], 14, M.metal, { step: 99 });
      lathe(0, 0, [[0, 26.8], [6.2, 26.8], [6.6, 27.6], [6.6, 29.4], [6, 30.2], [0, 30.4]], 22, M.sofa, { step: 99 });
      lathe(0, 0, [[6.7, 27.2], [6.8, 28.4], [6.7, 29.6]], 22, M.metal, { step: 99 });
      tube(function (s) { var a = s * 2 * PI; return [5.2 * Math.cos(a), 11, 5.2 * Math.sin(a)]; }, .4, 20, 5, M.metal);
      [0, 1, 2].forEach(function (k) { var a = PI / 2 + k * 2 * PI / 3; tube(function (s) { return [5.2 * s * Math.cos(a), 11, 5.2 * s * Math.sin(a)]; }, .3, 1, 4, M.metal); });
    }
    /* a chrome chair with a red vinyl seat and a round back pad (own frame: centred on x, its back at z = 0) */
    function chair() {
      var sy = 18;
      [-1, 1].forEach(function (sd) {
        tube(function (s) {                                      // one loop of tube: front leg, under the seat, up into the back
          if (s < .35) { var t = s / .35; return [sd * 7.4, lerp(0, sy - 1.6, t), lerp(15.5, 15, t)]; }
          if (s < .65) { t = (s - .35) / .3; return [sd * 7.4, sy - 1.6, lerp(15, 1.6, t)]; }
          t = (s - .65) / .35; return [sd * lerp(7.4, 6.6, t), lerp(sy - 1.6, 31, t), lerp(1.6, -.6, t)];
        }, .5, 20, 6, M.metal);
        tube(function (s) { return [sd * 7.4, lerp(sy - 1.6, 0, s), lerp(2.4, 1.2, s)]; }, .5, 2, 6, M.metal);
      });
      rbox(-8.2, sy - 1.6, 1.4, 8.2, sy + 1.4, 16.6, 1.2, M.sofa, 99);
      nest(K.frameOf([0, 29, -.8], [1, 0, 0], [0, 1, 0], [0, -.1, 1]), function () {
        surf(range(32), range(1), function (s, t) { var a = s * 2 * PI; return [7.2 * t * Math.cos(a), 5 * t * Math.sin(a), 1.4]; }, M.sofa, { out: function () { return [0, 0, 1]; } });
        surf(range(32), range(1), function (s, t) { var a = s * 2 * PI; return [7.2 * Math.cos(a), 5 * Math.sin(a), lerp(-.6, 1.4, t)]; }, M.sofa, { out: function (p) { return [p[0], p[1], 0]; } });
        surf(range(32), range(1), function (s, t) { var a = -s * 2 * PI; return [7.2 * t * Math.cos(a), 5 * t * Math.sin(a), -.6]; }, M.sofa, { out: function () { return [0, 0, -1]; } });
      });
    }
    /* the walls under the tent: ivory fluted plaster from the dado to the eave between two brass rails, panel mouldings
       below, and a brass globe sconce at people height every so often (wall axes) */
    function wallFlutes(k, len, sconces) {
      piece('fluted-plaster', 'none');
      K.flutes(0, len, DADO + .8, EAVE - 1.6, .2, { pitch: 3.2, depth: .7, gap: .25, m: M.trim });
      K.rodX(0, len, DADO + .4, 1.1, .6, M.metal, 6);
      K.rodX(0, len, EAVE - 1.2, 1.1, .5, M.metal, 6);
      for (var p = 3; p + 20 < len; p += 24) { box(p, 6, 0, p + 20, 6.8, .5, M.accent, 99, 'z'); box(p, DADO - 6.8, 0, p + 20, DADO - 6, .5, M.accent, 99, 'z'); box(p, 6.8, 0, p + .8, DADO - 6.8, .5, M.accent, 99, 'z'); box(p + 19.2, 6.8, 0, p + 20, DADO - 6.8, .5, M.accent, 99, 'z'); }   // panel mouldings
      (sconces || []).forEach(function (u) { sconce(u, 64); });
    }
    /* a brass sconce with an opal globe (wall axes) */
    function sconce(u, y) {
      piece('sconce', 'none');
      nest(K.frameOf([u, y, 0], [1, 0, 0], [0, 0, 1], [0, -1, 0]), function () { lathe(0, 0, [[0, 0], [2.8, 0], [2.8, .7], [2.4, 1], [0, 1]], 16, M.metal, { step: 99 }); });
      tube(function (t) { return [u, y + 4 * t * t, .8 + 5.4 * t]; }, .35, 6, 6, M.metal);
      lathe(u, 6.2, [[0, y + 3.8], [1.4, y + 3.8], [1.6, y + 5], [0, y + 5.2]], 12, M.metal, { step: 99 });
      K.orb(u, y + 9, 6.2, 4, M.glass, 20);
    }
    /* the counter's back wall: an arched antique mirror in a brass frame, a globe sconce either side (wall axes) */
    function mirrorArch(u0, u1, y0) {
      piece('mirror-arch', 'none');
      var uc = (u0 + u1) / 2, r = (u1 - u0) / 2, ys = 88, top = function (u) { return ys + Math.sqrt(Math.max(0, r * r - (u - uc) * (u - uc))); };
      surf(range(40), range(1), function (s, t) { var u = lerp(u0, u1, s); return [u, lerp(y0, top(u), t), 1.2]; }, M.mirror, { out: function () { return [0, 0, 1]; } });
      tube(function (t) {
        var per = 2 * (ys - y0) + PI * r, d = t * per;
        if (d < ys - y0) return [u0, y0 + d, 1.7];
        d -= ys - y0; if (d < PI * r) { var a = PI - d / r; return [uc + r * Math.cos(a), ys + r * Math.sin(a), 1.7]; }
        d -= PI * r; return [u1, ys - d, 1.7];
      }, 1, 64, 8, M.metal);
      box(u0 - 2, y0 - 1.6, 0, u1 + 2, y0, 4, M.metal, 30, 'z');
      sconce(u0 - 14, 66); sconce(u1 + 14, 66);
    }
    /* the round banquette: a white base with a chrome kick, a red vinyl seat all round, a channelled back round the pole */
    function banquette() {
      piece('banquette', 'round');
      lathe(PX, PZ, [[20, 0], [37, 0], [37, 3.2], [20, 3.2]], 64, M.black, { step: 99 });
      K.tube(function (s) { var a = 2 * PI * s; return [PX + 37.6 * Math.cos(a), 3.6, PZ + 37.6 * Math.sin(a)]; }, .55, 64, 6, M.metal);
      lathe(PX, PZ, [[22, 3.2], [38.4, 3.2], [38.4, 14], [22, 14]], 64, M.joinery, { step: 99 });
      lathe(PX, PZ, [[21, 14], [39, 14], [39.8, 15.6], [39.2, 17.6], [21, 17.6]], 64, M.sofa, { step: 99 });
      lathe(PX, PZ, [[15, 14], [21.4, 14], [21.4, 17.8], [0, 17.8]], 64, M.sofa, { step: 99 });
      var back = function (y) { var t = (y - 17.6) / 21.6; return 21.6 + 1.3 * Math.sin(PI * Math.min(1, t * 1.15)); };
      surf(range(288), range(10), function (s, t) { var a = 2 * PI * s, y = lerp(17.6, 39.2, t); var rr = back(y) + .75 * Math.pow(Math.abs(Math.sin(12 * a)), .45) * Math.sin(PI * t); return [PX + rr * Math.cos(a), y, PZ + rr * Math.sin(a)]; }, M.sofa,
        { out: function (p) { return [p[0] - PX, 0, p[2] - PZ]; } });   // channel-tufted velvet, 24 channels round the pole
      lathe(PX, PZ, [[21.6, 39.2], [21.2, 40.2], [18.6, 40.6], [15, 40]], 64, M.sofa, { step: 99 });
      K.tube(function (s) { var a = 2 * PI * s; return [PX + 21.4 * Math.cos(a), 39.6, PZ + 21.4 * Math.sin(a)]; }, .45, 64, 6, M.metal);   // chrome piping round the top of the back
      lathe(PX, PZ, [[0, 40.1], [15.2, 40.1], [15, 40.8], [0, 40.8]], 40, M.trim, { step: 99 });
      /* the column: ivory, fluted, on a brass base ring, a brass capital where it meets the ridge */
      piece('column', 'none');
      lathe(PX, PZ, [[0, 40.8], [5, 40.8], [5, 42.4], [4.2, 43.4], [0, 43.4]], 32, M.metal, { step: 99 });
      lathe(PX, PZ, [[0, 43.4], [3.6, 43.4], [3.6, RIDGE - 7], [0, RIDGE - 7]], 32, M.trim, { step: 99 });
      for (var f = 0; f < 16; f++) { var fa = f * 2 * PI / 16; K.rodY(PX + 3.75 * Math.cos(fa), PZ + 3.75 * Math.sin(fa), 44.6, RIDGE - 8.2, .42, M.trim, 6); }
      lathe(PX, PZ, [[0, RIDGE - 7], [4.2, RIDGE - 7], [5.4, RIDGE - 4.6], [5.4, RIDGE - 3.4], [0, RIDGE - 3.4]], 32, M.metal, { step: 99 });
      lathe(PX, PZ, [[0, RIDGE - 3.4], [1.6, RIDGE - 3.4], [1.6, RIDGE], [0, RIDGE]], 16, M.metal, { step: 99 });
    }
    /* a two-top: a white top with a red band round its edge on a chrome column and a four-point foot */
    function table(cx, cz) {
      var h = 30, r = 13;
      for (var k = 0; k < 4; k++) (function (a) { tube(function (s) { return [cx + lerp(.8, 10, s) * Math.cos(a), lerp(1.4, .5, s), cz + lerp(.8, 10, s) * Math.sin(a)]; }, .7, 2, 6, M.metal); })(PI / 4 + k * PI / 2);
      lathe(cx, cz, [[0, .5], [2.2, .5], [1.6, 2.2], [1.3, h - 3], [3.6, h - 1.6], [0, h - 1.6]], 16, M.metal, { step: 99 });
      lathe(cx, cz, [[0, h - 1.6], [r - .2, h - 1.6], [r, h - 1.2], [r, h - .3], [0, h - .3]], 32, M.accent, { step: 99 });
      lathe(cx, cz, [[0, h - .3], [r - .8, h - .3], [r - .6, h], [0, h]], 32, M.trim, { step: 99 });
    }
    /* a sundae glass and a cone in a stand (things on a table) */
    function sundae(x, z, y, m) {
      inGroup('clear', function () { lathe(x, z, [[0, y], [1.8, y], [.4, y + .6], [.4, y + 2.6], [2.4, y + 3.6], [2.6, y + 7], [0, y + 6.6]], 14, M.clear, { step: 99 }); });
      K.orb(x, y + 7.2, z, 2.2, m, 12, .8); K.orb(x, y + 9.1, z, .55, M.accent, 6);
    }
    function twoTop(t) {
      piece('table', 'round'); table(t[0], t[1]);
      piece('table-things', 'none');
      sundae(t[0] - 4, t[1] - 3, 30, FLAVOURS[Math.round(t[0] + t[1]) % 5]);
      K.disc(t[0] + 4, t[1] + 4, 30, 2.6, .15, M.trim, 12); K.rodX(t[0] + 2, t[0] + 7, 30.3, t[1] + 4, .18, M.metal, 4);
    }
    /* the window ledge across the shopfront: a white top with a chrome edge on chrome brackets, the stools under it */
    function ledge() {
      piece('window-ledge');
      var z1 = L - 2, z0 = z1 - 13;
      rbox(LEDGE[0], 40.4, z0, LEDGE[1], 42, z1, .3, M.trim, 30);
      K.rodX(LEDGE[0], LEDGE[1], 41.2, z0 - .2, .9, M.metal, 8);
      [LEDGE[0] + 6, (LEDGE[0] + LEDGE[1]) / 2, LEDGE[1] - 6].forEach(function (x) { tube(function (s) { return [x, lerp(30, 40.3, s), lerp(z1 - .5, z0 + 3, Math.pow(s, 1.6))]; }, .55, 4, 6, M.metal); });
      piece('counter-things', 'none');
      sundae(PERCH[1] + 6, z0 + 6, 42, M.ceramic); sundae(PERCH[4] - 5, z0 + 5, 42, M.pot);
      K.disc(PERCH[2] + 7, z0 + 7, 42, 2.4, 2.6, M.trim, 12);
      PERCH.forEach(function (x) { piece('stool', 'round'); put(x, z0 - 9, 0, 1, perch); });
    }
    /* the takeaway hatch: a stainless sill inside and out, a sliding pane standing open, a small counter under it */
    function hatch() {
      piece('hatch-counter');
      box(HATCH[0] - 2, 0, L - 24, HATCH[1] + 2, 3.5, L - 2, M.black, 30);
      box(HATCH[0] - 2, 3.5, L - 24, HATCH[1] + 2, 38.4, L - 1, M.joinery, 12);
      rbox(HATCH[0] - 3, 38.4, L - 26, HATCH[1] + 3, 40, L + 6, .3, M.metal, 30);
      piece('counter-things', 'none');
      for (var i = 0; i < 3; i++) for (var k = 0; k < 4; k++) lathe(HATCH[0] + 5 + i * 6.4, L - 18, [[0, 40 + k * 1.3], [1.9, 46.4 + k * 1.3], [1.6, 46.4 + k * 1.3]], 10, M.cane, { step: 99 });
      lathe(HATCH[1] - 6, L - 16, [[0, 40], [2.6, 40], [2.6, 45], [0, 45]], 12, M.trim, { step: 99 });
    }

    /* the wall graphic: a cone of three scoops in raised relief, a red ring behind it (wall axes) */
    function scoopSign(u, y) {
      var circ = function (cu, cy, r, d, m) { surf(range(20), range(1), function (s, t) { var a = -s * 2 * PI; return [cu + r * t * Math.cos(a), cy + r * t * Math.sin(a), d]; }, m, { out: function () { return [0, 0, 1]; } }); };
      circ(u, y + 22, 21, .3, M.accent); circ(u, y + 22, 19.4, .45, M.trim);
      surf(range(1), range(6), function (s, t) { var w = lerp(6.4, .2, t); return [u + lerp(-w, w, s), lerp(y + 18, y + 1, t), .9]; }, M.cane, { out: function () { return [0, 0, 1]; } });
      for (var k = -2; k <= 2; k++) { box(u + k * 2.4 - .2, y + 4, .95, u + k * 2.4 + .2, y + 17.6, 1.05, M.pot, 99, 'z'); }
      circ(u - 3.2, y + 21.4, 5, 1.2, M.ceramic); circ(u + 3.4, y + 22, 5, 1.35, M.sanitary); circ(u, y + 28.6, 5.4, 1.5, M.linen);
      K.orb(u + 1, y + 34.6, 1.8, 1.4, M.accent, 10);
    }

    /* ================= walls ================= */
    var D = {
      A: function () { wallFlutes('A', W); piece('wall', 'none'); backWall(); },
      B: function () {
        wallFlutes('B', L, [70, 150, 230]);
        piece('wall', 'none');
      },
      C: function () {
        K.shopfront(W - SHOP[1], W - SHOP[0], 100, { door: [W - DOOR[1], W - DOOR[0]], transom: 84, riser: 26, riserM: M.accent, m: M.trim, pane: 30, handleM: M.metal });
        /* the hatch: an opening with a stainless frame, a glass pane slid aside */
        var u0 = W - HATCH[1], u1 = W - HATCH[0];
        plane([u0, 40, .12], [u1 - u0, 0, 0], [0, 44, 0], M.daylight, 8);
        [[u0 - 1.8, 38, u0, 86], [u1, 38, u1 + 1.8, 86], [u0 - 1.8, 84, u1 + 1.8, 86]].forEach(function (q) { box(q[0], q[1], 0, q[2], q[3], 3, M.metal, 30, 'z'); });
        inGroup('clear', function () { plane([u1 - 13, 41, 2.6], [12, 0, 0], [0, 42, 0], M.clear, 30); });
        box(u1 - 13.5, 40, 2.2, u1 - .5, 41, 3, M.metal, 30); box(u1 - 13.5, 83, 2.2, u1 - .5, 84, 3, M.metal, 30);
      },
      D: function () {
        wallFlutes('D', L, [40, 150, 240]);
        piece('picture', 'none');
        K.picture(66, 54, 124, 98, 41, M.metal, 3);
        piece('wall', 'none');
      }
    };
    var bands = function (k) { return k === 'C' ? [[0, EAVE, M.joinery], [EAVE, H, M.trim]] : [[0, DADO, M.accent], [DADO, H, M.trim]]; };
    K.walls(spec, function (k) { piece('wall', 'none'); D[k](); }, { skirt: {}, step: 4, bands: bands });

    /* ================= floor and furniture ================= */
    K.floor(W, L, 4);
    piece('border', 'none');
    surf(range(64), range(1), function (s, t) { var a = -s * 2 * PI, rr = lerp(45.4, 46.6, t); return [PX + rr * Math.cos(a), .07, PZ + rr * Math.sin(a)]; }, M.metal, { out: function () { return [0, 1, 0]; } });   // a brass ring let into the terrazzo
    [[8, 8, W - 8, 16], [8, L - 16, W - 8, L - 8], [8, 16, 16, L - 16], [W - 16, 16, W - 8, L - 16]].forEach(function (q) { plane([q[0], .06, q[1]], [0, 0, q[3] - q[1]], [q[2] - q[0], 0, 0], M.accent, 24); });
    group('furn');
    piece('counter');
    put(BAR[0], CZ, 0, 1, function () { nest(K.frameOf([0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]), counter); });
    banquette();
    TAB.forEach(twoTop);
    ledge();
    hatch();

    /* the sconce globes in the world: two by the mirror on the back wall, three down each long wall */
    var SCONCES = [[W / 2 - 48, 75, 6.2], [W / 2 + 48, 75, 6.2]];
    [70, 150, 230].forEach(function (u) { SCONCES.push([W - 6.2, 73, u]); });
    [40, 150, 240].forEach(function (u) { SCONCES.push([6.2, 73, L - u]); });
    /* ================= the tent and its bulbs ================= */
    tent();
    bulbs();
    /* the finish (js/view.js, as in the home rooms): each lamp a spot, contact shade under what stands on the floor, the big blocks for occlusion */
    var SP = [], LN = [], BL = [], BX = [];
    var spot = function (x, y, z, k, co, ci) { SP.push([x, y, z, k, co === undefined ? .6 : co, ci === undefined ? .88 : ci, 0]); };
    var line = function (a, b, k) { LN.push(a.concat(b, [k])); };
    var foot = function (x, z, r, k) { BL.push([x, z, r, k || .35]); };
    for (var sz = 22; sz < L; sz += 52) spot(W / 2, RIDGE - 6, sz, 320, .45, .85);
    SCONCES.forEach(function (g) { glow(g[0], g[1], g[2], 22, .1); spot(g[0], g[1], g[2], 420, .2, .7); });
    TAB.forEach(function (t) { foot(t[0], t[1], 14, .45); });
    foot(PX, PZ, 41, .5);
    PERCH.forEach(function (x) { foot(x, L - 24, 8); });
    BX.push([[BAR[0], 0, CZ], [BAR[1], CH, CZ + CD]], [[HATCH[0] - 2, 0, L - 24], [HATCH[1] + 2, 40, L - 1]]);
    return { rug: [W / 2, L / 2, W / 2, L / 2], glows: glows,
      finish: { sun: .6, sunDir: [.2, -.7, -1], ao: .55, lamp: .42, soft: 220, boxes: BX, casters: [], lines: LN, blobs: BL, spots: SP } };
  }

  var DOORX = (DOOR[0] + DOOR[1]) / 2;
  var spec = {
    id: 'icecream', name: 'Ice-cream parlour', WALLS: WALLS, size: [W, L], H: H, Hc: H, make: make, styles: STYLES,
    openings: [
      { wall: 'C', u: [W - SHOP[1], W - DOOR[1]], kind: 'window', y: [26, 100], cols: 2 }, { wall: 'C', u: [W - DOOR[0], W - SHOP[0]], kind: 'window', y: [26, 100], cols: 1 },
      { wall: 'C', u: [W - DOOR[1], W - DOOR[0]], kind: 'door' }, { wall: 'C', u: [W - HATCH[1], W - HATCH[0]], kind: 'window' }],
    skirt: {},
    through: ['sheer', 'daylight', 'frost'],
    emit: { daylight: [2.1, 2.2, 2.4] },
    softboxes: [
      [[.36, .36, .38], [SHOP[0], 14, L - 6], [HATCH[1] - SHOP[0], 0, 0], [0, 72, 0], [0, 0, -1]],
      [[.05, .05, .052], [24, EAVE - 6, 24], [W - 48, 0, 0], [0, 0, L - 48], [0, -1, 0]],
      [[1.2, 1.1, .92], [SHOP[0] + 4, 30, L - 7], [SHOP[1] - SHOP[0] - 8, 0, 0], [0, 50, 0], [.2, -.55, -.81], 80]
    ],
    view: {
      exposure: 1.4, balance: [1.0, .985, .97],
      start: { yaw: 210, pitch: 38, mode: 'in' }, eye: 52, centre: [W / 2, 30, L / 2],
      entry: [DOORX, L - 30], look: [W / 2 - 10, 62, 30],
      env: [W / 2, 60, L / 2], rug: [W / 2, L / 2, W / 2, L / 2],
      glows: []
    }
  };

  spec.ui = {
    tab: 'Ice-cream parlour', title: 'Ice-cream parlour', single: true,
    blurb: 'A 14 by 26 ft ice-cream parlour finished as one design: an oxblood and ivory striped tent under the ceiling with opal globes along its ridge, ivory fluted plaster walls between brass rails over an oxblood lacquered panelled dado, a round channel-tufted oxblood velvet seat around an ivory fluted column, a glowing counter with brass flutes and a marble top under a curved glass screen, an arched antique mirror in a brass frame behind it, brass globe sconces at people height, a framed abstract painting, brass-footed two-tops, stools at the window, and honed travertine terrazzo with a brass ring and an oxblood border.',
    strip: [['accent', 1], ['paint', 1], ['fittings', .8], ['seats', .8], ['floor', 1.2]],
    parts: [
      { id: 'paint', name: 'Walls', note: 'Ivory fluted plaster above the panelling', opts: [['tile', 'Ivory', '#ffffff', { paint: '#f6f2ea' }]] },
      { id: 'floor', name: 'Floor', note: 'Ivory terrazzo with an oxblood border', opts: [['terrazzo', 'Honed travertine terrazzo', ['#d8c8ad', '#9a7f62'], { floor: '#d8c8ad', floorB: '#9a7f62', floorKind: 4 }]] },
      { id: 'accent', name: 'Oxblood', note: 'The tent stripes, the floor border and the table bands', opts: [['red', 'Oxblood', '#4e0c16', { accent: '#4e0c16' }]] },
      { id: 'seats', name: 'Velvet', note: 'The round seat and the stools', opts: [['red', 'Oxblood velvet', '#420e18', { sofa: '#420e18', sheen: 1, gloss: 0 }]] },
      { id: 'fittings', name: 'Brass', note: 'The counter flutes, the posts, the collars and the rails', opts: [['chrome', 'Brass', '#b48c45', { metal: [.54, .43, .21], rough: .9 }]] },
      { id: 'joinery', name: 'Counter', note: 'The counter carcass and the cupboards', opts: [['white', 'Ivory', '#efe6d4', { joinery: '#efe6d4', joineryGrain: 0 }]] },
      { id: 'light', name: 'Lamp light', note: 'The ridge globes and the sconces', opts: [['warm', 'Warm', '#fff3dc', { light: 'warm' }]] }
    ],
    looks: [
      { id: 'tent', name: 'Striped tent', line: 'An oxblood and ivory striped tent over ivory fluted plaster, a tufted velvet seat round a fluted column, an arched antique mirror, globe sconces, and honed terrazzo with a brass ring',
        set: { paint: 'tile', floor: 'terrazzo', accent: 'red', seats: 'red', fittings: 'chrome', joinery: 'white', light: 'warm' },
        extra: { trim: '#efe5d3', linen: '#ece2cd', stone: '#f2ece2', vein: '#c4b2a0', pot: '#5a3626', cane: '#b07a44', sanitary: '#7f8f52', ceramic: '#7e2f3a', feature: '#a8682c', fabric: '#5c3340', mirror: '#8f877a',
          tile: '#fbfaf7', tileA: [7, [4, 4, .09, 0], '#d24a4a'], art: ['#efe6d4', '#5a1420', '#b08a52'], mix: [1.3, .7], glaze: .9,
          night: { day: .06, lamps: 1.5, exposure: 1.1, light: 'neutral' }, exposure: 1 } }
    ]
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = spec;
  else { host.Rooms = host.Rooms || {}; host.Rooms.icecream = spec; }
})(this);
