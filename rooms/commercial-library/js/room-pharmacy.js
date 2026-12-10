/* The pharmacy (24 ft by 40 ft, ceiling 11 ft): one finished design, "Bright store". A modern chain pharmacy at
   the luxury end: warm ivory walls, walnut joinery to the ceiling, brass fittings, a honed travertine floor and warm
   lines of light in the ceiling. At the back, the hero: a long fluted travertine dispensing counter with a deep teal
   lacquer band, lit under its top, beneath a luminous ceiling panel in a brass frame and three opal pendants; behind
   it the dispensary shelves rise to the ceiling, their upper cabinets glazed in reeded glass in brass frames. Two
   walnut aisles with travertine end caps, an opal pendant at each end. A queue rail and a cognac leather bench with
   a floor lamp. Down the west wall, walnut shelving to the ceiling; down the east wall, a skincare wall of lit
   shelves, and in the back corner a consultation booth in frosted glass. At the front, a full glass shopfront, a
   pair of security gates, baskets and a small till with a lamp.
   The gondolas, end caps, pendants, counter, light panel, booth, gates, baskets and goods are this room's own: built here.
   Built on js/kit.js, js/forms.js, js/fixtures.js, js/furniture.js and js/kit-commercial.js. After any change
   here run:  node tools/bake.js pharmacy 300 bright
   World: x west to east, z from the back wall (0) to the shopfront. */
(function (host) {
  'use strict';
  var PI = Math.PI;
  var W = 288, L = 480, H = 132;
  var STYLES = ['bright'];
  var WALLS = {
    A: { len: W, o: [0, 0, 0], U: [1, 0, 0], N: [0, 0, 1] },          // the back wall: the prescription counter
    B: { len: L, o: [W, 0, 0], U: [0, 0, 1], N: [-1, 0, 0] },         // the skincare wall (u = z, d = W - x)
    C: { len: W, o: [W, 0, L], U: [-1, 0, 0], N: [0, 0, -1] },        // the shopfront (u = W - x)
    D: { len: L, o: [0, 0, L], U: [0, 0, -1], N: [1, 0, 0] }          // the west shelving (u = L - z, d = x)
  };
  var GON = [[84, 116], [172, 204]], GZ = [160, 340], GH = 54;         // the two gondolas: x spans, their run along z, height
  var RX = [16, 204], RZ = 40, RD = 26, RH = 40;                       // the prescription counter: x run, its back (z), depth, height
  var HEAD = [10, 210, 64];                                            // the header bulkhead over it: x run and its front (z)
  var BOOTH = [216, 104], BDOOR = [226, 258];                          // the consultation booth: its west wall (x) and front (z); its door (x)
  var WEST = [150, 420], SKIN = [140, 360];                            // the west shelving and the skincare wall (z)
  var SHOP = [8, 280], DOOR = [120, 168];                              // the shopfront glazing and its door (x)
  var GATES = [112, 176], GATEZ = 450;                                 // the security gate pair
  var TILL = [236, 372, 432];                                          // the till: its front (x) and run along z
  var SLOTS = [[50, 74, 54, 450], [142, 74, 146, 450], [234, 74, 238, 450]];   // the linear lights let into the ceiling
  var DOWN = [[262, 150], [262, 200], [262, 250], [262, 300], [262, 350], [252, 50]];

  function make(K, style) {
    var M = K.M, box = K.box, rbox = K.rbox, tube = K.tube, lathe = K.lathe, plane = K.plane, piece = K.piece, group = K.group, put = K.put, rnd = K.rnd;
    var glows = [];
    var glow = function (x, y, z, r, k, tag) { glows.push([x, y, z, r, k, tag || null]); };
    var GOODS = [M.linen, M.c1, M.c2, M.c3, M.c1, M.accent, M.c4, M.sanitary, M.c2, M.c3];
    var APO = [M.c1, M.c1, M.c1, M.c1, M.c2, M.c3, M.c4];                 // the apothecary jars: mostly amber
    /* a pendant: a drum of opal glass with brass rims, hung on a rod (y: its foot) */
    function lantern(x, z, y) {
      piece('pendant', 'none');
      K.rodY(x, z, y + 14, H, .15, M.brushed, 4);
      lathe(x, z, [[0, y + .2], [8.2, y + .2], [8.2, y + 1.2], [0, y + 1.2]], 40, M.shade, { step: 99 });
      lathe(x, z, [[8, y + 1], [8, y + 12.6]], 40, M.shade, { step: 99 });
      lathe(x, z, [[8.5, y], [8.5, y + 1.2]], 40, M.brushed, { step: 99 });
      lathe(x, z, [[8.5, y + 12.4], [8.5, y + 13.6], [1.2, y + 14.2], [0, y + 14.2]], 40, M.brushed, { step: 99 });
      glow(x, y + 6, z, 36, .14);
      return [x, y + 4, z];
    }
    var LAMPS = [];
    K.reseed(11);

    /* ================= goods: neat facings of boxes and bottles along a shelf ================= */
    /* along axis 'z' (the goods' face at x = f, the shelf back at x = b) or 'x' (face at z = f, back at z = b), from
       a0 to a1 with the shelf top at y. Facings of 3 to 6 alike, a gap between facings. */
    function goods(axis, a0, a1, y, f, b, hMax, kind) {
      var a = a0 + .6;
      while (a < a1 - 3) {
        var n = 3 + Math.floor(rnd() * 4), w = 2.6 + rnd() * 2.2, h = Math.min(hMax, hMax * (.62 + rnd() * .34)), m = GOODS[Math.floor(rnd() * GOODS.length)];
        if (kind === 'apoth') m = APO[Math.floor(rnd() * APO.length)];
        var bottle = kind === 'apoth' ? rnd() < .88 : kind === 'skin' ? rnd() < .65 : rnd() < .22, dp = Math.min(Math.abs(f - b) - 1, 5 + rnd() * 4);
        var s = f > b ? -1 : 1;                                   // from the face back into the shelf
        for (var i = 0; i < n && a + w < a1 - .5; i++) {
          var c = a + w / 2, fz = f + s * .6;
          if (bottle) {
            var r = Math.min(w, dp) / 2 - .1, bh = h * .85;
            var px = axis === 'z' ? fz + s * r : c, pz = axis === 'z' ? c : fz + s * r;
            lathe(px, pz, [[0, y], [r, y], [r, y + bh * .72], [r * .45, y + bh * .86], [r * .45, y + bh], [0, y + bh]], 10, m, { step: 99 });
            if (kind === 'skin' || kind === 'apoth') lathe(px, pz, [[0, y + bh], [r * .5, y + bh], [r * .5, y + bh + 1.1], [0, y + bh + 1.1]], 8, rnd() < .5 ? M.brushed : M.sanitary, { step: 99 });
          } else if (axis === 'z') box(Math.min(fz, fz + s * dp), y, a, Math.max(fz, fz + s * dp), y + h, a + w, m, 30);
          else box(a, y, Math.min(fz, fz + s * dp), a + w, y + h, Math.max(fz, fz + s * dp), m, 30);
          a += w + .25;
        }
        a += .6;
      }
    }

    /* ================= a gondola: double-sided, white, low; coral end caps ================= */
    function gondola(x0, x1) {
      var xm = (x0 + x1) / 2, z0 = GZ[0], z1 = GZ[1];
      piece('gondola', 'none');
      box(x0 + 1, 0, z0, x1 - 1, 4, z1, M.brushed, 30);                              // the plinth
      box(xm - 1, 4, z0, xm + 1, GH, z1, M.joinery, 20);                             // the spine
      [x0, x1].forEach(function (xf) {
        var s = xf < xm ? 1 : -1;
        [4, 17, 30, 43].forEach(function (y, i) {
          box(Math.min(xf, xm), i ? y - 1 : 4, z0 + .5, Math.max(xf, xm), y, z1 - .5, M.joinery, 20);
          if (i) box(xf - .4, y - 2.4, z0 + .5, xf + .4, y, z1 - .5, M.brushed, 30);    // the price edge
          goods('z', z0 + 1, z1 - 1, y, xf + s * .5, xm - s, 10.5, i === 3 ? 'skin' : null);
        });
      });
      rbox(x0, GH, z0, x1, GH + 1.2, z1, .3, M.joinery, 20);                        // the cap
      /* the end caps: coral sides and header, three shelves of goods, facing out along z */
      [[z0, -1], [z1, 1]].forEach(function (e) {
        var ze = e[0], s = e[1], zo = ze + s * 16, za = Math.min(ze, zo), zb = Math.max(ze, zo);
        piece('end-cap', 'none');
        box(x0, 0, za, x1, 4, zb, M.brushed, 30);
        box(x0, 4, za, x0 + 1.2, GH + 8, zb, M.accent, 20);
        box(x1 - 1.2, 4, za, x1, GH + 8, zb, M.accent, 20);
        box(x0, GH + 1, za, x1, GH + 8, zb, M.accent, 20);
        box(x0 + 1.2, 4, ze - s * .2 - .4, x1 - 1.2, GH + 1, ze - s * .2 + .4, M.wood, 20);   // a pale oak back to the end cap
        plane([x0 + 2, GH + .9, za + 1], [x1 - x0 - 4, 0, 0], [0, 0, 14], M.led, 20);   // a light under the header
        [4, 20, 36].forEach(function (y) {
          box(x0 + 1.2, y - 1, za, x1 - 1.2, y, zb, M.wood, 20);
          goods('x', x0 + 1.4, x1 - 1.4, y, zo - s * .4, ze, 12, y > 30 ? 'skin' : null);
        });
        glow(xm, GH, zo + s * 4, 22, .06);
      });
    }

    /* ================= a sign hung over the head of an aisle: a coral panel, a white lit symbol each side ================= */
    function aisleSign(xm, z, kind) {
      piece('sign', 'none');
      var y0 = 92, y1 = 106, hw = 22;
      [-14, 14].forEach(function (dx) { K.rodY(xm + dx, z, y1, H, .25, M.brushed, 6); });
      rbox(xm - hw, y0, z - 1.4, xm + hw, y1, z + 1.4, .5, M.accent, 30);
      [-1, 1].forEach(function (s) {
        var zf = z + s * 1.5, cx = xm, cy = (y0 + y1) / 2, r = 4.2;
        var at = function (u, v) { return [cx + u, cy + v, zf]; };
        if (kind === 'cross') {
          box(cx - r, cy - 1.1, zf - .15, cx + r, cy + 1.1, zf + .15, M.led, 30); box(cx - 1.1, cy - r, zf - .15, cx + 1.1, cy + r, zf + .15, M.led, 30);
        } else if (kind === 'leaf') {
          tube(function (t) { return at(-r + 2 * r * t, Math.sin(t * PI) * 2.6); }, .5, 10, 5, M.led);
          tube(function (t) { return at(-r + 2 * r * t, -Math.sin(t * PI) * 2.6); }, .5, 10, 5, M.led);
          tube(function (t) { return at(-r - 1.2 + (2 * r + 1.2) * t, 0); }, .3, 4, 5, M.led);
        } else if (kind === 'drop') {
          tube(function (t) { var a = -PI / 2 + t * 2 * PI, k = Math.sin(a) > 0 ? 1 + .8 * Math.sin(a) : 1; return at(Math.cos(a) * 3 / k, -1 + Math.sin(a) * 3 * k); }, .5, 24, 5, M.led);
        } else {                                                    // a heart
          tube(function (t) { var a = t * 2 * PI; return at(.27 * 16 * Math.pow(Math.sin(a), 3), .27 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))); }, .5, 32, 5, M.led);
        }
        box(cx + 7, cy - .5, zf - .15, cx + hw - 3, cy + .5, zf + .15, M.led, 30);    // a lit line either side, as a word would sit
        box(cx - hw + 3, cy - .5, zf - .15, cx - 7, cy + .5, zf + .15, M.led, 30);
      });
      glow(xm, y0 - 2, z, 26, .05);
    }

    /* ================= the prescription counter, its header and the dispensary shelves behind ================= */
    function dispensary() {
      piece('dispensary-shelves', 'none');
      var x0 = RX[0] + 4, x1 = RX[1] - 4, bw = (x1 - x0) / 6;
      box(x0, 0, 0, x1, 4, 15, M.brushed, 30);
      box(x0, 4, 0, x1, 120, 1.5, M.joinery, 20);
      for (var x = x0; x <= x1 + .1; x += bw) box(x - .7, 4, 0, x + .7, 120, 15, M.joinery, 20);
      [4, 20, 36, 52, 68, 86, 103].forEach(function (y) {
        box(x0, y - 1, 1.5, x1, y, 15, M.joinery, 20);
        if (y > 4) plane([x0 + 1, y - 1.05, 2], [x1 - x0 - 2, 0, 0], [0, 0, 1.2], M.led, 20);
        for (var b = 0; b < 6; b++) goods('x', x0 + 1 + b * bw, x0 + b * bw + bw - 1, y, 14, 2, 12, y > 60 ? 'skin' : null);
      });
      box(x0 - 2, 120, 0, x1 + 2, H, 17, M.joinery, 20);                           // the cornice, up to the ceiling
      box(x0 - 2, 119, 15, x1 + 2, 120.4, 17.4, M.brushed, 30);
      /* the upper cabinets glazed in reeded glass in brass frames */
      for (var bx = 0; bx < 6; bx++) {
        var a0 = x0 + bx * bw + .7, a1 = a0 + bw - 1.4;
        box(a0, 84, 15, a1, 119, 15.4, M.frost, 20);
        for (var rx = a0 + 1.2; rx < a1 - .6; rx += 1.2) box(rx - .25, 84.4, 15.4, rx + .25, 118.6, 15.7, M.frost, 20);
        box(a0, 84, 15.4, a1, 84.8, 16, M.brushed, 30); box(a0, 118.2, 15.4, a1, 119, 16, M.brushed, 30);
        box(a0, 84, 15.4, a0 + .8, 119, 16, M.brushed, 30); box(a1 - .8, 84, 15.4, a1, 119, 16, M.brushed, 30);
      }
      for (var gx2 = x0 + bw / 2; gx2 < x1; gx2 += bw) { glow(gx2, 30, 8, 26, .08); glow(gx2, 62, 8, 26, .08); }
      /* a luminous ceiling over the counter: a lit panel in a brass frame */
      piece('light-panel', 'none');
      K.inGroup('ceil', function () {
        box(RX[0] - 2, H - 1.2, 18, RX[1] + 2, H, 84, M.brushed, 12, 'Y');
        plane([RX[0], H - 1.25, 20], [RX[1] - RX[0], 0, 0], [0, 0, 62], M.led, 12);
      });
      for (var lp = RX[0] + 20; lp < RX[1]; lp += 40) glow(lp, H - 2, 50, 60, .1, 'ceil');
      piece('counter');
      put(RX[0], RZ, 0, 1, function () { K.counter(RX[1] - RX[0], { d: RD, h: RH, m: M.stone, topM: M.stone, front: 'flute', pitch: 2.4, band: M.feature, over: 2, toe: true }); });
      box(RX[0] - .4, 31, RZ + RD - .2, RX[1] + .4, 37.6, RZ + RD + 1.1, M.feature, 20);                     // the deep teal lacquer band
      box(RX[0] - .4, 30.4, RZ + RD - .2, RX[1] + .4, 31, RZ + RD + 1.3, M.brushed, 30);                  // a brass line under it
      plane([RX[0] + 2, RH - 1.7, RZ + RD + .4], [RX[1] - RX[0] - 4, 0, 0], [0, 0, 1.2], M.led, 20);   // a line of light under the top
      for (var cg = RX[0] + 20; cg < RX[1]; cg += 40) { glow(cg, 20, RZ + RD + 4, 30, .08); }
      /* two screens and their keyboards on the counter */
      piece('counter-things', 'none');
      [48, 120].forEach(function (p) {
        var x = RX[0] + p;
        box(x - .6, RH, RZ + 8, x + .6, RH + 6, RZ + 9, M.brushed, 30);
        K.within(K.frameOf([x, RH + 6, RZ + 8.5], [1, 0, 0], [0, .96, .26], [0, -.26, .96]), function () { rbox(-8, 0, -.5, 8, 10, .5, .2, M.black, 20); plane([-7.4, .6, .52], [14.8, 0, 0], [0, 8.8, 0], M.screen, 20); });
        rbox(x - 5, RH, RZ + 14, x + 5, RH + .5, RZ + 20, .2, M.black, 20);
      });
    }

    /* ================= the queue rail and the waiting bench ================= */
    function queue() {
      piece('queue-rail', 'none');
      [36, 74].forEach(function (x) {
        var zs = [RZ + RD + 18, RZ + RD + 48, RZ + RD + 78];
        zs.forEach(function (z) { lathe(x, z, [[0, 0], [6, 0], [6, .8], [1, 1.6], [.7, 38], [1.1, 38.4], [1.1, 40], [0, 40]], 16, M.brushed, { step: 99 }); });
        for (var i = 0; i < zs.length - 1; i++) box(x - .15, 35.2, zs[i] + 1, x + .15, 37.8, zs[i + 1] - 1, M.accent, 30);
      });
      piece('bench', 'none');
      var z0 = 96, z1 = 150;
      [z0 + 4, z1 - 4].forEach(function (z) { box(6, 0, z - 1, 8, 16, z + 1, M.brushed, 30); box(20, 0, z - 1, 22, 16, z + 1, M.brushed, 30); box(6, 14.5, z - 1, 22, 16, z + 1, M.brushed, 30); });
      rbox(4, 16, z0, 24, 20, z1, 1.4, M.sofa, 20);
      rbox(1, 20, z0, 5, 36, z1, 1.4, M.sofa, 20);
    }

    /* ================= the west shelving and the skincare wall ================= */
    function westShelves() {
      piece('west-shelves', 'none');
      var z0 = WEST[0], z1 = WEST[1], d = 16;
      box(0, 0, z0, d - 1, 4, z1, M.brushed, 30);
      box(0, 4, z0, 1.5, 120, z1, M.joinery, 20);
      for (var z = z0; z <= z1 + .1; z += (z1 - z0) / 6) box(0, 4, z - .7, d, 120, z + .7, M.joinery, 20);
      [4, 19, 34, 49, 64].forEach(function (y) {
        box(1.5, y - 1, z0, d, y, z1, M.joinery, 20);
        box(d - .4, y - 2.4, z0, d + .4, y, z1, M.brushed, 30);
        goods('z', z0 + 1, z1 - 1, y, d - .4, 2, 11, y === 64 ? 'skin' : null);
      });
      box(0, 78, z0, d + 1, 79.5, z1, M.joinery, 20);                                   // the walnut shelves rise to the ceiling,
      box(d + .4, 77, z0, d + 1.8, 78.4, z1, M.brushed, 30);                            // a brass rail at the change,
      [79.5, 96, 112].forEach(function (y) {                                            // and three shelves of jars above
        box(1.5, y - 1, z0, d, y, z1, M.joinery, 20);
        plane([2, y - 1.05, z0 + 1], [d - 2, 0, 0], [0, 0, z1 - z0 - 2], M.led, 20);
        goods('z', z0 + 1, z1 - 1, y, d - .4, 2, 12, 'skin');
      });
      box(0, 120, z0, d + 2, H, z1, M.joinery, 20);
      box(d + .4, 119, z0, d + 2.4, 120.4, z1, M.brushed, 30);
      for (var gz = z0 + 30; gz < z1; gz += 60) glow(d, 74, gz, 30, .05);
    }
    function skincare() {
      piece('skincare-wall', 'none');
      var z0 = SKIN[0], z1 = SKIN[1], xb = W, d = 14, xf = W - d, bay = (z1 - z0) / 5;
      box(xf + 1, 0, z0, xb, 30, z1, M.joinery, 20);                                   // a white base of drawers
      for (var z = z0; z < z1 - 1; z += bay) plane([xf + .98, 2, z + .5], [0, 0, bay - 1], [0, 27, 0], M.trim, 20);
      rbox(xf - 1, 30, z0 - 1, xb, 31.6, z1 + 1, .3, M.stone, 20);
      for (var zz = z0; zz <= z1 + .1; zz += bay) box(xf + 4, 31.6, zz - .6, xb, 90, zz + .6, M.joinery, 20);
      [44, 58, 72].forEach(function (y) {
        box(xf + 4, y - .8, z0, xb, y, z1, M.joinery, 20);
        plane([xf + 4.6, y - .85, z0 + 1], [1.2, 0, 0], [0, 0, z1 - z0 - 2], M.led, 20);
        goods('z', z0 + 1, z1 - 1, y, xf + 4.6, xb - 1, 9, 'skin');
      });
      goods('z', z0 + 1, z1 - 1, 31.6, xf + 2, xb - 1, 8, 'skin');
      box(xf, 90, z0 - 1, xb, 100, z1 + 1, M.joinery, 20);
      box(xf - .3, 91.5, z0 + 20, xf, 98.5, z1 - 20, M.accent, 30);
      for (var gz = z0 + 20; gz < z1; gz += 40) glow(xf + 6, 60, gz, 22, .05);
    }

    /* ================= the consultation booth: frosted glass in a white frame, a table and two chairs ================= */
    function booth() {
      piece('booth', 'none');
      var x0 = BOOTH[0], zf = BOOTH[1], top = 92, zb = RZ + RD + 4;
      box(x0 - .5, 2, zb, x0 + .5, top, zf, M.frost, 20); box(x0 - 1.2, 0, zb, x0 + 1.2, 2, zf, M.brushed, 30);
      [[x0, BDOOR[0]], [BDOOR[1], W]].forEach(function (q) { box(q[0], 2, zf - .5, q[1], top, zf + .5, M.frost, 20); box(q[0], 0, zf - 1.2, q[1], 2, zf + 1.2, M.brushed, 30); });
      K.inGroup('ceil', function () {                                                // a white bulkhead over the glass
        box(x0 - 1.4, top, zb - 2, x0 + 1.4, H, zf + 1.4, M.joinery, 20);           // a walnut bulkhead over the glass
        box(x0 - 1.4, top, zf - 1.4, W, H, zf + 1.4, M.joinery, 20);
      });
      [[x0, zb], [x0, zf], [BDOOR[0], zf], [BDOOR[1], zf]].forEach(function (p) { box(p[0] - 1, 0, p[1] - 1, p[0] + 1, top, p[1] + 1, M.brushed, 30); });
      box(x0 - 1.4, top + 8, zf + 1.4, W, top + 9.4, zf + 2, M.brushed, 30);            // a brass line along the bulkhead
      piece('booth-table', 'round');
      K.cafeTable(254, 52, { shape: 'round', r: 13, h: 29, m: M.stone, base: 'pedestal', baseM: M.brushed });
      piece('booth-chair'); put(254, 30, 0, 1, function () { K.meetingChair('shell', { m: M.sofa, frameM: M.brushed }); });
      piece('booth-chair'); put(254, 76, 0, -1, function () { K.meetingChair('shell', { m: M.sofa, frameM: M.brushed }); });
      piece('bp-monitor', 'none');
      box(274, 0, 14, 286, 30, 30, M.joinery, 20); box(275, 30, 18, 285, 34, 28, M.sanitary, 30);
      glow(254, 70, 52, 40, .05);
    }

    /* ================= the front: gates, baskets, the till ================= */
    function front() {
      piece('gates', 'none');
      GATES.forEach(function (x) {
        rbox(x - 7, 0, GATEZ - 2.4, x + 7, 1.2, GATEZ + 2.4, .4, M.brushed, 20);
        box(x - 6, 1.2, GATEZ - .4, x + 6, 62, GATEZ + .4, M.clear, 20);
        box(x - 6.6, 1.2, GATEZ - .9, x - 5.4, 62, GATEZ + .9, M.accent, 30); box(x + 5.4, 1.2, GATEZ - .9, x + 6.6, 62, GATEZ + .9, M.accent, 30);
        box(x - 6.6, 62, GATEZ - .9, x + 6.6, 63.2, GATEZ + .9, M.accent, 30);
        box(x - .3, 4, GATEZ - .5, x + .3, 60, GATEZ + .5, M.led, 30);
      });
      piece('baskets', 'none');
      var bx = 78, bz = 446;
      box(bx - 9, 0, bz - 6, bx + 9, 6, bz + 6, M.brushed, 30);
      for (var i = 0; i < 5; i++) {
        var y = 6 + i * 1.9, w = 8, d = 5.6, h = 8;
        box(bx - w, y, bz - d, bx + w, y + .4, bz + d, M.accent, 30);
        box(bx - w, y, bz - d, bx + w, y + h, bz - d + .4, M.accent, 30); box(bx - w, y, bz + d - .4, bx + w, y + h, bz + d, M.accent, 30);
        box(bx - w, y, bz - d, bx - w + .4, y + h, bz + d, M.accent, 30); box(bx + w - .4, y, bz - d, bx + w, y + h, bz + d, M.accent, 30);
      }
      [-1, 1].forEach(function (s) { tube(function (t) { return [bx + s * 3.5, 6 + 4 * 1.9 + 8 + Math.sin(t * PI) * 4, bz - 5 + 10 * t]; }, .3, 8, 5, M.brushed); });
      piece('till');
      put(TILL[0] + 24, TILL[1], -1, 0, function () { K.counter(TILL[2] - TILL[1], { d: 24, h: 38, m: M.wood, topM: M.stone, front: 'flute', pitch: 2.4, band: M.accent, over: 2 }); });
      piece('till-things', 'none');
      var tz = TILL[1] + 20;
      box(TILL[0] + 10, 38, tz - .6, TILL[0] + 11.2, 44, tz + .6, M.brushed, 30);
      K.within(K.frameOf([TILL[0] + 10.6, 44, tz], [0, 0, 1], [0, 1, 0], [-1, 0, 0]), function () { rbox(-7, 0, -.5, 7, 9, .5, .2, M.black, 20); plane([-6.4, .6, .52], [12.8, 0, 0], [0, 7.8, 0], M.screen, 20); });
      rbox(TILL[0] + 2, 38, TILL[1] + 34, TILL[0] + 14, 38.6, TILL[1] + 50, .2, M.c4, 20);
    }

    /* ================= walls ================= */
    var D = {
      A: function () {},
      B: function () {},
      C: function () {
        K.shopfront(W - SHOP[1], W - SHOP[0], 112, { door: [W - DOOR[1], W - DOOR[0]], transom: 96, riser: 4, riserM: M.brushed, m: M.brushed, pane: 48, handleM: M.brushed });
      },
      D: function () {}
    };
    K.walls(spec, function (k) { piece('wall', 'none'); D[k](); }, { skirt: {}, step: 4, bands: function () { return [[0, H, M.paint]]; } });

    /* ================= floor and furniture ================= */
    K.floor(W, L, 4);
    group('furn');
    GON.forEach(function (g) { gondola(g[0], g[1]); });
    /* brass lanterns over the heads of the aisles and over the prescription counter */
    GON.forEach(function (g) { var xm = (g[0] + g[1]) / 2; LAMPS.push(lantern(xm, GZ[1] + 22, 84), lantern(xm, GZ[0] - 22, 84)); });
    [52, 110, 168].forEach(function (x) { LAMPS.push(lantern(x, RZ + RD / 2, 78)); });
    /* lamps at people height: a pair on the prescription counter, one on the till, a floor lamp by the bench */
    piece('lamps', 'none');
    [[RX[0] + 10, RZ + 14, RH], [RX[1] - 10, RZ + 14, RH], [TILL[0] + 12, TILL[2] - 10, 38]].forEach(function (q) { K.tableLamp(q[0], q[1], q[2], .8); glow(q[0], q[2] + 16, q[1], 22, .12); LAMPS.push([q[0], q[2] + 16, q[1]]); });
    piece('floor-lamp', 'round'); K.floorLamp(12, 84, 56); glow(12, 56, 84, 26, .12); LAMPS.push([12, 54, 84]);
    dispensary();
    queue();
    westShelves();
    skincare();
    booth();
    front();
    K.leafFine = true;
    piece('plant', 'round'); K.bush(268, 452, 0, 8, 18, 44, 30, 52, M.sanitary);
    K.leafFine = false;

    /* ================= the ceiling and its lines of cool light ================= */
    group('furn'); piece('ceiling', 'none');
    K.flatCeiling(W, L, H, DOWN, SLOTS.map(function (q) { return q.concat([2.5]); }), { step: 24 });
    SLOTS.forEach(function (q) { for (var z = q[1] + 30; z < q[3]; z += 60) glow((q[0] + q[2]) / 2, H - 6, z, 70, .08, 'ceil'); });
    DOWN.forEach(function (p) { glows.push([p[0], H - .5, p[1], 5, .3, 'ceil']); });

    /* the finish (js/view.js): the light lines and lamps as spots, contact shade under what stands, blocks for occlusion */
    var SP = [], LN = [], BL = [], BX = [];
    var spot = function (x, y, z, k, co, ci) { SP.push([x, y, z, k, co === undefined ? .6 : co, ci === undefined ? .88 : ci, 0]); };
    var line = function (a, b, k) { LN.push(a.concat(b, [k])); };
    var foot = function (x, z, r, k) { BL.push([x, z, r, k || .35]); };
    DOWN.forEach(function (p) { spot(p[0], H - 1, p[1], 1100); });
    SLOTS.forEach(function (q) { line([(q[0] + q[2]) / 2, H - 1, q[1]], [(q[0] + q[2]) / 2, H - 1, q[3]], 14); });
    line([RX[0] + 4, H - 2, 50], [RX[1] - 4, H - 2, 50], 18);
    LAMPS.forEach(function (p) { spot(p[0], p[1], p[2], 520, .5, .82); });
    foot(12, 84, 7);
    GATES.forEach(function (x) { foot(x, GATEZ, 8, .3); });
    foot(78, 446, 11); foot(254, 52, 14, .4); foot(14, 123, 18, .3); foot(268, 452, 9);
    BX.push([[RX[0], 0, RZ], [RX[1], RH, RZ + RD]], [[RX[0], 0, 0], [RX[1], H, 17]], [[0, 0, WEST[0]], [18, H, WEST[1]]], [[W - 14, 0, SKIN[0]], [W, 100, SKIN[1]]],
      [[TILL[0], 0, TILL[1]], [TILL[0] + 24, 38, TILL[2]]]);
    GON.forEach(function (g) { BX.push([[g[0], 0, GZ[0] - 16], [g[1], GH + 8, GZ[1] + 16]]); });
    return { rug: [W / 2, L / 2, W / 2, L / 2], glows: glows,
      finish: { art: 0, sun: .7, sunDir: [-.3, -.6, -1], ao: .45, lamp: .38, soft: 260, boxes: BX, casters: [], lines: LN, blobs: BL, spots: SP } };
  }

  var spec = {
    id: 'pharmacy', name: 'Pharmacy', WALLS: WALLS, size: [W, L], H: H, Hc: H, make: make, styles: STYLES,
    openings: [
      { wall: 'C', u: [W - SHOP[1], W - DOOR[1]], kind: 'window', y: [4, 112], cols: 3 }, { wall: 'C', u: [W - DOOR[0], W - SHOP[0]], kind: 'window', y: [4, 112], cols: 3 },
      { wall: 'C', u: [W - DOOR[1], W - DOOR[0]], kind: 'door' }],
    skirt: {},
    through: ['sheer', 'daylight', 'frost'],
    emit: { daylight: [2.2, 2.3, 2.5] },
    softboxes: [
      [[.4, .42, .45], [SHOP[0], 6, L - 4], [SHOP[1] - SHOP[0], 0, 0], [0, 100, 0], [0, 0, -1]],
      [[.12, .125, .13], [24, H - 3, 24], [W - 48, 0, 0], [0, 0, L - 48], [0, -1, 0]],
      [[.8, .85, .92], [SHOP[0] + 4, 10, L - 5], [SHOP[1] - SHOP[0] - 8, 0, 0], [0, 90, 0], [-.3, -.4, -.87], 80]   // daylight in through the front
    ],
    view: {
      exposure: 1.25, balance: [.99, 1.0, 1.0],
      start: { yaw: 200, pitch: 38, mode: 'in' }, eye: 52, centre: [W / 2, 30, L / 2],
      entry: [144, 300], look: [112, 44, 0],
      env: [W / 2, 60, L / 2], rug: [W / 2, L / 2, W / 2, L / 2],
      glows: []
    }
  };

  /* the page's controls (js/configurator.js). One design: `single` hides the theme and part-by-part lists */
  spec.ui = {
    tab: 'Pharmacy', title: 'Pharmacy', single: true,
    blurb: 'A 24 by 40 ft pharmacy finished as one design, a bright luxury chain store: warm ivory walls, walnut shelving to the ceiling with reeded-glass upper cabinets in brass, a long fluted travertine dispensing counter with a deep teal lacquer band, lit under its top and beneath a luminous ceiling, walnut aisles with travertine end caps under opal pendants, a cognac leather bench, a skincare wall, a frosted-glass consultation booth, warm honed travertine underfoot and a glass shopfront.',
    strip: [['paint', 1.4], ['accent', .6], ['wood', .6], ['floor', 1.2], ['fittings', .4]],
    parts: [
      { id: 'paint', name: 'Walls', note: 'Warm ivory walls, walnut joinery', opts: [['ivory', 'Warm ivory', '#ece4d6', { paint: '#ece4d6', joinery: '#6a4a32', joineryGrain: .6 }]] },
      { id: 'accent', name: 'End caps', note: 'Travertine-toned lacquer on the end caps, the gate posts and the baskets', opts: [['travertine', 'Travertine', '#d6c6aa', { accent: '#d6c6aa' }]] },
      { id: 'feature', name: 'Counter band', note: 'A deep teal lacquer band along the dispensing counter', opts: [['teal', 'Deep teal', '#0c2a31', { feature: '#0c2a31', featureGrain: 0 }]] },
      { id: 'floor', name: 'Floor', note: 'Large slabs of warm honed travertine', opts: [['travertine', 'Honed travertine', ['#c4ab86', '#b39872'], { floor: '#c4ab86', floorB: '#b39872', floorKind: 3 }]] },
      { id: 'stone', name: 'Travertine', note: 'Honed travertine: the dispensing counter, its top and the skincare top', opts: [['travertine', 'Honed travertine', ['#d8c5a6', '#b39a78'], { stone: '#d8c5a6', vein: '#b39a78' }]] },
      { id: 'wood', name: 'Walnut', note: 'The till front and the end-cap shelves', opts: [['walnut', 'Walnut', '#5e4030', { wood: '#4e3424', woodGrain: .6 }]] },
      { id: 'fittings', name: 'Brass', note: 'The rails, lanterns, plinths, posts and price edges', opts: [['brass', 'Brushed brass', '#a8874e', { metal: [.6, .45, .22], rough: 1.2, brushed: '#a8874e' }]] },
      { id: 'light', name: 'Lamp light', note: 'Warm white', opts: [['warm', 'Warm white', '#f3e3c8', { light: 'warm' }]] }
    ],
    looks: [
      { id: 'bright', name: 'Bright store', line: 'A bright luxury chain pharmacy in warm ivory, walnut and brass: a lit, fluted travertine dispensing counter with a deep teal band under a luminous ceiling, walnut shelving to the ceiling with reeded-glass cabinets, travertine end caps, opal pendants, a honed travertine floor',
        set: { paint: 'ivory', accent: 'travertine', feature: 'teal', floor: 'travertine', stone: 'travertine', wood: 'walnut', fittings: 'brass', light: 'warm' },
        extra: { trim: '#f1ebe0', linen: '#e6dccb', sanitary: '#f6f2ea', pot: '#5a4a3a', ceramic: '#e9dcc4', c1: '#f1ece2', c2: '#d9cbb4', c3: '#1d4a52', c4: '#18283a',
          sofa: '#5a2e18', sheen: .5, gloss: .4,  black: '#2a2b2d', mirror: '#c9cfd2', leaf: '#3f5a37', frost: '#f7f9fa', art: ['#ece4d6', '#14363f', '#d8c5a6'], mix: [1.2, 1.1], glaze: .6,
          exposure: .82 } }
    ]
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = spec;
  else { host.Rooms = host.Rooms || {}; host.Rooms.pharmacy = spec; }
})(this);
