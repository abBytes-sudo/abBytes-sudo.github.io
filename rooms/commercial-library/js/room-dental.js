/* The dental clinic (18 ft by 30 ft, 9 ft 6 in ceiling): one finished design, "Aquarium calm".
   The shopfront and its double door on the south wall. The waiting room at the front: one curved sofa in taupe
   boucle and two cognac velvet tub chairs on bronze legs, turned toward the aquarium, a low oak table of
   books, stone side tables, on a wool rug; a fluted travertine reception desk with a rounded end and a bronze line on the west
   wall before a backlit onyx panel, beside a door with a blank bronze plate. Across the room a partition in deep sage holds the
   aquarium: 14 ft of water behind low-iron glass in a flush bronze frame, a natural aquascape of a few large
   smooth stones, driftwood, fine planting and one school of small silver fish, lit from a hood inside the top.
   Beside the tank a glazed door looks into the surgery: a dental chair in white and cognac, an operating light on
   an arm, a stool, a wall of flush warm-white cabinets. West of the surgery, behind a glazed screen, the small
   sterilising room.
   The sofa, chairs, tables, desk and lights are this room's own: they are built here, not in the kit.
   Built on js/kit.js, js/forms.js, js/fixtures.js, js/furniture.js and js/kit-commercial.js. After any change
   here run:  node tools/bake.js dental 600 aquarium
   World: x west to east, z from the surgery's back wall (0) to the shopfront (360). */
(function (host) {
  'use strict';
  var PI = Math.PI;
  var W = 216, L = 360, H = 114;
  var STYLES = ['aquarium'];
  var WALLS = {
    A: { len: W, o: [0, 0, 0], U: [1, 0, 0], N: [0, 0, 1] },          // the surgery's back wall (u = x)
    B: { len: L, o: [W, 0, 0], U: [0, 0, 1], N: [-1, 0, 0] },         // east (u = z)
    C: { len: W, o: [W, 0, L], U: [-1, 0, 0], N: [0, 0, -1] },        // the shopfront (u = W - x)
    D: { len: L, o: [0, 0, L], U: [0, 0, -1], N: [1, 0, 0] }          // west: reception, door 2, the sterilising room (u = L - z)
  };
  var PZ0 = 162, PZ1 = 190;                                            // the partition: its surgery face and its waiting-room face
  var TX0 = 6, TX1 = 174, TY0 = 24, TY1 = 79, TZ0 = 166, WL = 76.5;     // the tank: x, the glass bottom and top, its back, the water line
  var DX0 = 180, DX1 = 214, DH = 84;                                   // the glazed door into the surgery
  var SX = 60, SX1 = 64;                                               // the wall between the sterilising room and the surgery
  var SDOOR = [120, 154], VIS = [24, 100];                             // its door and its glazed screen, by z
  var ROWX = [86, 114, 142, 170], ROWZ = [274, 334];                   // the armchairs: by x, and the backs of the two rows
  var CF = 58, CB = 30, CZ0 = 250, CZ1 = 314, CR = 14;                 // the reception counter: its front, its back, its run, the round end
  var SHOP = [6, 210], DOOR = [12, 52];                                // the shopfront and its door (wall C, u = W - x)
  var D2 = [128, 162];                                                 // door 2 on wall D (u = L - z)
  var CH = [162, 96], CHF = [.45, .89];                                // the dental chair: where, and the way the patient faces
  var DOWN = [[198, 236, 1.5], [198, 312, 1.5]];
  var PANELS = [[20, 50, 44, 98]];                                     // the sterilising room's light panel
  var RAFT = [124, 268, 58, 48];                                       // the raft over the seats: centre, half sizes
  var CEIL = [SX1, 0, W, PZ0, 15, H - 9];                              // the surgery's cove: its room, the border's width, its underside
  var RAIL = 88;                                                       // the bronze picture rail

  function make(K, style) {
    var M = K.M, box = K.box, rbox = K.rbox, tube = K.tube, lathe = K.lathe, plane = K.plane, piece = K.piece, group = K.group, put = K.put, inGroup = K.inGroup, lerp = K.lerp, surf = K.surf, range = K.range;
    K.finer();                                                        // chamfered boxes, smoother turned pieces
    var glows = [];
    var glow = function (x, y, z, r, k, tag) { glows.push([x, y, z, r, k, tag || null]); };
    var frame = function (o, X, Y, Z) { return K.frameOf(o, X, Y, Z); };
    var G1 = M.bark, G2 = M.drape;                                    // the plants' two plain greens (the leaf material is patterned)
    /* the finish (js/view.js): each lamp a spot, each strip a line, contact shade under what stands on the
       floor, the big blocks for occlusion */
    var SP = [], LN = [], BL = [], BX = [];
    var spot = function (x, y, z, k, co, ci) { SP.push([x, y, z, k, co === undefined ? .6 : co, ci === undefined ? .88 : ci, 0]); };
    var line = function (a, b, k) { LN.push(a.concat(b, [k])); };
    var foot = function (x, z, r, k) { BL.push([x, z, r, k || .35]); };

    /* ================= the walls' faces, by axis ================= */
    var faceZ = function (x0, x1, y0, y1, z, sg, m) { if (sg > 0) plane([x0, y0, z], [x1 - x0, 0, 0], [0, y1 - y0, 0], m, 4); else plane([x0, y0, z], [0, y1 - y0, 0], [x1 - x0, 0, 0], m, 4); };
    var faceX = function (z0, z1, y0, y1, x, sg, m) { if (sg > 0) plane([x, y0, z0], [0, y1 - y0, 0], [0, 0, z1 - z0], m, 4); else plane([x, y0, z0], [0, 0, z1 - z0], [0, y1 - y0, 0], m, 4); };
    var faceY = function (x0, x1, z0, z1, y, sg, m, step) { if (sg > 0) plane([x0, y, z0], [0, 0, z1 - z0], [x1 - x0, 0, 0], m, step || 4); else plane([x0, y, z0], [x1 - x0, 0, 0], [0, 0, z1 - z0], m, step || 4); };

    /* ================= this room's own pieces ================= */
    /* the curved sofa in ivory boucle: built straight (u along it, d from the back to the front) and bent round
       an arc of radius SR, its curve facing the tank (own frame: the arc's centre, the sofa toward +z) */
    var SR = 118;
    function sofa(len) {
      var bend = function (k) { return function (p) { var th = p[0] / SR, r = SR - p[2], y = p[1]; if (k) { var up = Math.max(0, y - 15); r += up * k; } return [r * Math.sin(th), y, r * Math.cos(th)]; }; };
      var F = M.fabric, h = len / 2;
      rbox(-h + 4, 0, 4, h - 4, 4, 26, .5, M.black, 4, bend());                                      // the recessed plinth
      rbox(-h + 3.6, 3.6, 3.6, h - 3.6, 4, 26.4, .2, M.brushed, 4, bend());                            // a bronze line round its top
      rbox(-h, 4, 0, h, 15.5, 31, 2.8, F, 4, bend());                                               // the seat's base
      var n = 3, cw = (len - 12) / n;
      for (var i = 0; i < n; i++) rbox(-h + 6 + i * cw + .4, 15.2, 7, -h + 6 + (i + 1) * cw - .4, 19.4, 30.6, 2.2, F, 4, (function (b) { return function (p) { var q = [p[0], p[1] + .5 * Math.sin(PI * Math.min(1, Math.max(0, (p[2] - 7) / 23.6))) * (p[1] - 15.2) / 4.2, p[2]]; return b(q); }; })(bend()));
      rbox(-h, 13, 0, h, 32, 7.5, 3.4, F, 4, bend(.16));                                            // the back, leaning
      [-1, 1].forEach(function (sd) { rbox(sd > 0 ? h - 6.5 : -h, 13, 0, sd > 0 ? h : -h + 6.5, 25, 31, 3, F, 4, bend()); });
      /* three cushions in the back: teal velvet, a bronze-toned silk, teal velvet; a throw folded over the far end */
      [[-h + 14, M.sofa], [-h + 31, M.c2], [h - 16, M.sofa]].forEach(function (q, k) { rbox(q[0] - 8.5, 17, 8, q[0] + 8.5, 33, 12, 3.6, q[1], 4, function (p) { return bend()([p[0], p[1], p[2] - (p[1] - 17) * .18 + .4 * Math.sin(PI * (p[0] - q[0] + 8.5) / 17)]); }); });
      rbox(h - 27, 19.4, 9, h - 9, 20.4, 31.4, .4, M.c2, 4, function (p) { return bend()([p[0], p[1] + .4 * Math.sin(p[2] * .7), p[2]]); });
      rbox(h - 27, 9, 31.2, h - 9, 20.4, 32.3, .4, M.c2, 4, function (p) { return bend()([p[0] + .5 * Math.sin(p[1] * .9), p[1], p[2] + .3 * Math.sin(p[0] * 1.3)]); });
    }
    /* a tub chair in deep teal velvet: a round shell of back and arms round a deep seat, on four slim bronze legs
       (own frame: centred, its back at z = 0, the front of the seat at z = 28) */
    function tub() {
      var V = M.sofa, B = M.brushed;
      [[-1, 0], [1, 0], [-1, 1], [1, 1]].forEach(function (q) {
        var x = q[0] * 9.6, z = q[1] ? 23 : 5;
        tube(function (s) { return [x + q[0] * 1.4 * s, 9.6 - 9.6 * s, z + (q[1] ? 1.3 : -1.8) * s]; }, function (s) { return .5 - .22 * s; }, 3, 8, B);
      });
      rbox(-10.6, 9.4, 3.6, 10.6, 10, 24.4, .2, B, 8);
      rbox(-12.4, 10, 2.4, 12.4, 15.6, 27.6, 2.6, V, 6);
      rbox(-10.2, 15.2, 6.5, 10.2, 18.6, 27.4, 1.7, V, 5, function (p) { return [p[0], p[1] + .5 * Math.sin(PI * Math.min(1, Math.max(0, (p[2] - 6.5) / 21))) * (p[1] - 15.2) / 3.4, p[2]]; });
      rbox(-13.4, 11, 0, 13.4, 28.5, 4.8, 2.3, V, 6, function (p) { var k = Math.max(0, p[1] - 15); return [p[0], p[1], p[2] + .055 * p[0] * p[0] - k * .12]; });
      [-1, 1].forEach(function (sd) { rbox(sd > 0 ? 9.8 : -13.4, 11, 5, sd > 0 ? 13.4 : -9.8, 23, 22, 1.7, V, 6); });
    }
    /* a slim stone side table: a drum on a waisted foot */
    function sideTable(x, z, r, h) {
      lathe(x, z, [[0, 0], [r * .7, 0], [r * .72, .5], [r * .34, 2], [r * .3, h - 2], [r, h - 1.2], [r + .1, h - .6], [r, h], [0, h]], 32, M.stone, { step: 99 });
      foot(x, z, r + 3);
    }
    /* a single stem in a slim vase (the mouth at y) */
    function stem(x, z, y, h, m, sd) {
      K.reseed(sd);
      K.shapeVessel(x, z, y, 0, 8.4, m);
      var tp = [x + 1.4, y + 8 + h, z - .8];
      tube(function (s) { return [lerp(x, tp[0], s) + .8 * Math.sin(PI * s), lerp(y + 7.6, tp[1], s), lerp(z, tp[2], s)]; }, .16, 8, 5, G1);
      for (var i = 0; i < 3; i++) K.leafAt([x + .4 * i, y + 11 + i * 4, z], [Math.cos(i * 2.2), .8, Math.sin(i * 2.2)], 3 + i * .4, .9, G2);
      for (var j = 0; j < 6; j++) { var a = j * 1.05; K.orb(tp[0] + Math.cos(a) * 1.2, tp[1] + .3 * Math.sin(j * 2), tp[2] + Math.sin(a) * 1.2, .9, M.trim, 6, .45); }
    }
    /* the low table of picture books: a pebble of oak on three round legs */
    function pebbleTable(cx, cz) {
      [[-12, -4], [12, -4], [0, 6]].forEach(function (q) { lathe(cx + q[0], cz + q[1], [[0, 0], [2.4, 0], [2.4, 13], [0, 13]], 14, M.wood, { step: 99 }); });
      K.ovalSlab(cx, cz, 24, 11, 2.6, 13, 15, M.wood, { seg: 48, rings: 3 });
      K.reseed(17);
      K.bookStack(cx - 12, 15, cz + 1, 3, 9, 11, .3);
      K.bookStack(cx + 13, 15, cz - 2, 2, 11, 9, -.5);
      /* one book open, face up */
      K.within(K.facing([cx + 1, 15, cz + 2], [Math.sin(.2), 0, Math.cos(.2)]), function () {
        [-1, 1].forEach(function (sd) {
          K.seed(9 + sd, 0);
          rbox(sd > 0 ? 0 : -8.6, 0, -5.6, sd > 0 ? 8.6 : 0, .25, 5.6, .1, M.book, 6);
          rbox(sd > 0 ? .3 : -8.2, .25, -5.2, sd > 0 ? 8.2 : -.3, .7, 5.2, .1, M.linen, 6, function (p) { return [p[0], p[1] + .5 * Math.sin(PI * Math.abs(p[0]) / 8.5), p[2]]; });
        });
        K.seed(0, 0);
      });
    }
    /* the reception desk: a fluted stone front on a recessed plinth with bronze lines, a straight run and a
       half-round end; a stone ledge for the visitor, a desk behind it for the receptionist */
    var cLen = CZ1 - CZ0, cArc = PI * CR, cTot = cLen + cArc;
    function cPath(s, off) {                       // along the outline, off = out from its face
      var d = s * cTot;
      if (d <= cLen) return [CF + off, CZ0 + d, 1, 0];
      var a = (d - cLen) / CR, c = Math.cos(a), sn = Math.sin(a);
      return [(CF + CB) / 2 + (CR + off) * c, CZ1 + (CR + off) * sn, c, sn];
    }
    function reception() {
      var S = range(36);
      var skin = function (off, y0, y1, m, sg) { surf(S, [0, .5, 1], function (s, t) { var p = cPath(s, off); return [p[0], lerp(y0, y1, t), p[1]]; }, m, { out: function (p, s) { var q = cPath(s, off); return [q[2] * sg, 0, q[3] * sg]; } }); };
      var cap = function (o0, o1, y, sg, m) { surf(S, [0, 1], function (s, t) { var p = cPath(s, lerp(o0, o1, t)); return [p[0], y, p[1]]; }, m, { n: function () { return [0, sg, 0]; } }); };
      skin(-2.4, 0, 4, M.black, 1);                                                 // the recessed plinth
      surf(S, [0, 1], function (s, t) { var p = cPath(s, lerp(0, -2.4, t)); return [p[0], 4, p[1]]; }, M.black, { n: function () { return [0, -1, 0]; } });
      skin(.3, 4, 5.2, M.brushed, 1);                                                 // a bronze line along its foot
      var SF = range(Math.round(cTot / .7));                                        // the fluted stone front and the round end
      surf(SF, [0, .5, 1], function (s, t) { var f = Math.abs(Math.sin(PI * s * cTot / 2.8)), p = cPath(s, -.55 * f * f); return [p[0], lerp(5.2, 39, t), p[1]]; }, M.stone, { out: function (p, s) { var q = cPath(s, 0); return [q[2], 0, q[3]]; } });
      skin(.3, 39, 40.6, M.brushed, 1);                                               // and a bronze line under the top
      skin(-2, 4, 29, M.joinery, -1);                                               // the inside, under the desk
      skin(-12, 29.5, 40.6, M.stone, -1);                                       // the upstand behind the ledge
      cap(1.2, -12.5, 42.2, 1, M.stone); cap(1.2, -12.5, 40.6, -1, M.stone);  // the stone ledge
      skin(1.2, 40.6, 42.2, M.stone, 1); skin(-12.5, 40.6, 42.2, M.stone, -1);
      cap(0, -12, 29.5, 1, M.stone);                                            // the top of the upstand's foot, below the ledge
      /* the north end, closed */
      plane([CB, 0, CZ0], [0, 42.2, 0], [CF + 1.2 - CB, 0, 0], M.stone, 6);
      /* the desk behind, the receptionist's side */
      rbox(CB - 2, 28.4, CZ0 + 2, CF - 10, 29.6, CZ1 + 2, .5, M.trim, 10);
      rbox(CB - 1, 0, CZ0 + 2, CF - 13, 28.4, CZ0 + 20, .4, M.joinery, 8);             // a pedestal of drawers
      [8, 17, 24].forEach(function (y) { box(CB - 1.2, y, CZ0 + 3, CB - .9, y + .25, CZ0 + 19, M.black, 20); });
      piece('counter-things', 'none');
      put(CF - 18, CZ0 + 36, -1, 0, function () { K.monitor(0, 0, 29.6, 19); });
      rbox(CB + 1.5, 29.6, CZ0 + 30, CB + 6.5, 30.1, CZ0 + 43, .2, M.black, 4);           // a keyboard
      /* on the ledge, a group of three: a bronze lamp, a leather folder, an orchid */
      bronzeLamp(CF - 6, CZ0 + 9, 42.2);
      K.within(K.facing([CF - 5.5, 42.2, CZ0 + 30], [Math.sin(.14), 0, Math.cos(.14)]), function () { rbox(-4.6, 0, -6.2, 4.6, .9, 6.2, .3, M.black, 6); rbox(-4.4, .9, -6, 4.4, 1, 6, .1, M.linen, 6); });
      orchid(CF - 6, CZ1 - 4, 42.2);
      BX.push([[CB, 0, CZ0], [CF + 1, 41, CZ1 + CR]]);
    }
    /* a bronze lamp: a round foot, a slim stem, a drum shade lit from inside */
    function bronzeLamp(x, z, y) {
      lathe(x, z, [[0, y], [3.4, y], [3.4, y + .5], [.5, y + 1.2], [.4, y + 15], [0, y + 15]], 20, M.brushed, { step: 99 });
      lathe(x, z, [[4.6, y + 13], [4.4, y + 21], [4.25, y + 21], [4.45, y + 13.1]], 26, M.shade, { step: 99 });
      glow(x, y + 17, z, 12, .1); spot(x, y + 16, z, 160, .2, .7);
    }
    /* an orchid in a stone bowl: broad leaves at the base, two arching stems of white flowers */
    function orchid(x, z, y) {
      K.reseed(61);
      lathe(x, z, [[0, y], [3.2, y], [4.4, y + 3.6], [4.2, y + 4], [0, y + 3.6]], 26, M.stone, { step: 99 });
      for (var i = 0; i < 5; i++) { var a = i * 1.3; K.leafAt([x, y + 3.6, z], [Math.cos(a), .35, Math.sin(a)], 6.5, 2.4, G1); }
      [[1, -.6], [-1, 1.6]].forEach(function (q) {
        var a = q[1], P = function (s) { return [x + Math.cos(a) * 7 * s * s + q[0] * .4, y + 4 + 15 * s - 3 * s * s * s, z + Math.sin(a) * 7 * s * s]; };
        tube(P, .14, 12, 5, G1);
        for (var k = 0; k < 6; k++) { var p = P(.5 + k * .1); K.orb(p[0], p[1] - .6, p[2], 1.05, M.trim, 8, .4); K.orb(p[0], p[1] - .7, p[2], .4, M.ceramic, 5); }
      });
    }
    /* a swivel chair on five feet: the receptionist's (with a back) and the dentist's stool (without) (own frame:
       centred, facing +z) */
    function swivel(back) {
      for (var i = 0; i < 5; i++) (function (a) {
        var c = Math.cos(a), s = Math.sin(a);
        tube(function (t) { return [c * 11 * t, 3.4 - 1.2 * t, s * 11 * t]; }, .7, 2, 6, M.black);
        K.orb(c * 11, 1.1, s * 11, 1.1, M.black, 8);
      })(i * 2 * PI / 5 + .3);
      K.rodY(0, 0, 2.6, 11, 1.6, M.black, 10);
      K.rodY(0, 0, 11, back ? 17.5 : 19.5, 1, M.brushed, 10);
      var sy = back ? 17.5 : 19.5;
      lathe(0, 0, [[0, sy], [7.4, sy], [8.4, sy + 1.4], [8.2, sy + 3], [0, sy + 3.6]], 22, M.sofa, { step: 99 });
      if (back) {
        rbox(-1, sy + 1, -9.8, 1, sy + 12, -8.4, .4, M.black, 6);
        rbox(-8, sy + 9, -10.4, 8, sy + 20, -7.8, 1.6, M.sofa, 5, function (p) { return [p[0], p[1], p[2] - (p[1] - sy - 9) * .12 + .03 * p[0] * p[0] * .1]; });
      } else lathe(0, 0, [[0, 7], [6.2, 7], [6.2, 7.6], [0, 7.6]], 18, M.brushed, { step: 99 });   // a foot ring
    }
    /* the dental chair, white and sea green (own frame: the patient faces +z, the foot end) */
    function dentalChair() {
      var S = M.sanitary, U = M.sofa, ra = 56 * PI / 180, ca = Math.cos(ra), sa = Math.sin(ra), lb = Math.atan2(.32, .95);
      rbox(-12, 0, -22, 12, 1.6, 20, 1.2, S, 8);                                                     // the floor plate
      rbox(-7, 1.6, -13, 7, 12, 3, 2.6, S, 6);                                                       // the lift
      rbox(-11.5, 12, -9, 11.5, 17, 13, 2.2, S, 6);                                                  // the seat shell and its cushion
      rbox(-10.5, 17, -8, 10.5, 21.2, 13, 2.2, U, 5);
      /* the back, reclined: y up the back, z its face */
      K.nest(frame([0, 19.5, -8.5], [1, 0, 0], [0, ca, -sa], [0, sa, ca]), function () {
        rbox(-11, -1, -3.4, 11, 26, 0, 2.2, S, 6);
        rbox(-10, 0, -.2, 10, 25.5, 3.4, 2.2, U, 5);
        rbox(-1.6, 24, -2.6, 1.6, 30, -.6, .6, S, 4);
        rbox(-5.4, 28.5, -1.8, 5.4, 36, 2.8, 1.8, U, 5);
      });
      /* the leg rest, sloping down to the foot plate */
      K.nest(frame([0, 19.5, 12.5], [-1, 0, 0], [0, -Math.sin(lb), Math.cos(lb)], [0, Math.cos(lb), Math.sin(lb)]), function () {
        rbox(-10, 0, -3.4, 10, 26, 0, 2, S, 6);
        rbox(-9.2, .5, -.2, 9.2, 25, 3.2, 2, U, 5);
        rbox(-8, 25, -4, 8, 27, 4.5, .8, S, 5);
      });
      /* an arm on the patient's left */
      rbox(11, 15, -4, 13, 25, -2, .6, S, 6);
      rbox(10.6, 24.5, -7, 14.2, 27, 10, 1.2, U, 5);
      /* the water unit on the left: a white tower, a bowl, a cup filler */
      rbox(16, 1.6, -18, 25, 32, -8, 2.8, S, 6);
      rbox(16, 0, -20, 25, 1.6, -6, .6, S, 6);
      lathe(20.5, -6.5, [[0, 31], [3, 31], [5.2, 33.6], [5.5, 35.2], [4.9, 35.3], [3.1, 33.3], [0, 32.8]], 22, S, { step: 99 });
      tube(function (t) { return [18 + 3 * t, 32 + 3 * Math.sin(PI * t * .5), -10 + 1.5 * t]; }, .35, 4, 6, M.brushed);
      lathe(17.6, -13, [[0, 32], [1, 32], [1.1, 35], [0, 35]], 10, M.ceramic, { step: 99 });
      /* the instrument tray on an arm over the patient's lap, on the right */
      rbox(-19, 1.6, -6, -15, 31, -2, 1.4, S, 6);
      rbox(-19, 0, -8, -15, 1.6, 0, .5, S, 6);
      K.nest(frame([-17, 31, -4], [Math.cos(.35), 0, Math.sin(.35)], [0, 1, 0], [-Math.sin(.35), 0, Math.cos(.35)]), function () {
        rbox(-2, 0, -2, 2, 2, 16, .8, S, 6);
        rbox(-9, 2, 12, 9, 3.4, 26, 1, S, 6);
        for (var i = 0; i < 4; i++) { var x = -6 + i * 3.4; K.rodZ(x, 3.9, 14, 21, .38, i === 3 ? M.black : M.brushed, 6); K.rodZ(x, 3.9, 21, 23.5, .22, M.brushed, 4); }
        plane([-8, 3.42, 25], [16, 0, 0], [0, 0, -2.2], M.screen, 8);
      });
      K.disc(7, 24, 0, 4.2, 1.2, S, 16);                                                             // the foot control
      K.disc(7, 24, 1.2, 2.6, .4, M.black, 12);
      /* a paper bib folded on the seat, a pair of glasses for the light */
      rbox(-5, 21.2, 2, 4, 21.5, 9, .1, M.linen, 6);
    }
    /* the operating light: a ceiling mount, an arm and a white head with two lenses, lit */
    function operatingLight(mx, mz, hx, hy, hz) {
      K.disc(mx, mz, H - 1.5, 5, 1.5, M.sanitary, 18);
      K.rodY(mx, mz, 98, H - 1.5, 1.2, M.sanitary, 10);
      tube(function (s) { return [lerp(mx, hx, s), 98 + 3 * Math.sin(PI * s), lerp(mz, hz, s)]; }, 1.1, 8, 8, M.sanitary);
      K.orb(hx, 98, hz, 1.6, M.sanitary, 10);
      tube(function (s) { return [hx, lerp(98, hy + 4, s), hz]; }, .9, 3, 8, M.sanitary);
      var a = Math.atan2(mx - hx, mz - hz);
      K.within(K.frameOf([hx, hy, hz], [Math.cos(a), 0, -Math.sin(a)], [0, 1, 0], [Math.sin(a), 0, Math.cos(a)]), function () {
        rbox(-2, 2.6, -1.2, 2, 4.4, 1.2, .5, M.sanitary, 4);
        rbox(-10, -1, -4.6, 10, 3, 4.6, 2, M.sanitary, 5);
        [-5, 5].forEach(function (x) { lathe(x, 0, [[0, -1.3], [3.4, -1.3], [3.8, -1], [0, -1]], 16, M.led, { step: 99 }); });
        rbox(-13, .2, -.8, -10, 1.8, .8, .4, M.brushed, 4); rbox(10, .2, -.8, 13, 1.8, .8, .4, M.brushed, 4);      // the handles
      });
      glow(hx, hy - 3, hz, 13, .12); spot(hx, hy - 2, hz, 900, .5, .85);
    }
    /* a flush white door in a wall (in wall axes: u along, d out of the face): a slim casing, a lever, a plate */
    function flushDoor(u0, u1, h, m) {
      [[u0 - 1.6, u0, h + 1.6], [u1, u1 + 1.6, h + 1.6]].forEach(function (q) { rbox(q[0], 0, 0, q[1], q[2], .9, .2, M.brushed, 20); });
      rbox(u0, h, 0, u1, h + 1.6, .9, .2, M.brushed, 20);
      rbox(u0 + .1, 0, 0, u1 - .1, h - .1, 1.6, .25, m, 12);
      rbox(u1 - 4.6, 36, 1.6, u1 - 3, 44, 1.9, .3, M.brushed, 4);
      tube(function (s) { return [u1 - 3.8, 41, 1.9 + 1.6 * s]; }, .35, 2, 6, M.brushed);
      tube(function (s) { return [u1 - 3.8 - 4.6 * s, 41, 3.5]; }, .33, 4, 6, M.brushed);
    }
    /* ================= the aquarium ================= */
    function fish(cx, cy, cz, len, a, m, fin) {
      var f = [Math.cos(a), 0, Math.sin(a)], s = [-Math.sin(a), 0, Math.cos(a)], hh = len * .2, ww = len * .085;
      var at = function (u, ry, rz, th) { var x = (.5 - u) * len; return [cx + f[0] * x + s[0] * rz * Math.sin(th), cy + ry * Math.cos(th), cz + f[2] * x + s[2] * rz * Math.sin(th)]; };
      surf(range(8), range(8), function (u, v) { var th = v * 2 * PI, k = Math.pow(Math.sin(PI * Math.pow(Math.max(u, 1e-3), .7)), .8); return at(u, hh * k, ww * k, th); }, m, { out: function (p) { return [p[0] - cx, p[1] - cy, p[2] - cz]; } });
      var tx = -.5 * len, tail = function (u, t) { return [cx + f[0] * (tx - u * len * .32) + s[0] * .01, cy + (t - .5) * len * .5 * (.25 + u), cz + f[2] * (tx - u * len * .32) + s[2] * .01]; };
      surf([0, 1], [0, 1], tail, fin || m, { out: function () { return s; } });
    }
    /* a ribbon leaf in plain green (G1 deep, G2 lighter), its top quarter in the lighter green */
    function blade(x, z, y, h, w, lean, turn, ph, light, mm) {
      var c = Math.cos(turn), sn = Math.sin(turn);
      var at = function (s, t) {
        var sway = lean * t * t + 2.4 * Math.sin(t * 3.4 + ph) * t, ww = w * (1 - .55 * t) * (s - .5);
        return [x + ww * c + sway * Math.cos(ph), y + h * t, z + ww * sn + sway * .35 * Math.sin(ph)];
      };
      surf([0, 1], [0, .15, .3, .45, .6, .75], at, mm || (light ? G2 : G1), { out: function () { return [-sn, 0, c]; } });
      surf([0, 1], [.75, .875, 1], at, mm === M.c1 ? M.c1 : G2, { out: function () { return [-sn, 0, c]; } });
    }
    /* a pot plant of long plain leaves (G1, G2), for the reception */
    function potPlant(cx, cz, potR, potH, h, n, sd) {
      K.reseed(sd);
      lathe(cx, cz, [[0, 0], [potR * .75, 0], [potR, potH * .5], [potR * .92, potH], [potR * .82, potH], [0, potH - 1]], 28, M.sanitary, { step: 2 });
      for (var i = 0; i < n; i++) {
        var a = K.rnd() * 2 * PI, up = .55 + K.rnd() * .45, l = h * (.55 + K.rnd() * .45);
        K.leafAt([cx + Math.cos(a) * potR * .3, potH - .8, cz + Math.sin(a) * potR * .3], [Math.cos(a) * (1 - up), up, Math.sin(a) * (1 - up)], l, l * .16 + 1, i % 3 ? G1 : G2);
      }
    }
    /* a large smooth stone: a rounded, flattened boulder */
    function rock(cx, cz, y, r, h, a, seed) {
      var P = [[0, y - 2]]; for (var k = 0; k <= 12; k++) { var t = k / 12, th = t * PI / 2; P.push([r * Math.pow(Math.cos(th), .6), y - 2 + (h + 2) * Math.pow(Math.sin(th), 1.25)]); }
      P[P.length - 1][0] = 0;
      lathe(cx, cz, P, 48, M.pot, { step: 99, wave: function (th) { return 1 + .34 * Math.cos(2 * (th - a)) + .14 * Math.sin(3 * th + seed) + .08 * Math.sin(5 * th + 2 * seed) + .05 * Math.sin(7 * th + seed * 3); } });
    }
    function aquarium() {
      var S = M.brushed, top = 92, sand = function (x, z) { var k = (z - TZ0) / (PZ1 - TZ0); return TY0 + 1.6 + 4.2 * Math.pow(1 - k, 1.4) + .7 * K.wr(x * .5, z * .9); };
      /* a flush bronze frame round the glass, and below it the wall's plaster */
      piece('aquarium', 'none');
      rbox(2, TY1, PZ1 - .2, 178, TY1 + 1.6, PZ1 + .6, .15, S, 10);
      rbox(TX0 - 1.6, TY0 - .1, PZ1 - .2, TX0, TY1 + .1, PZ1 + .6, .15, S, 10);
      rbox(TX1, TY0 - .1, PZ1 - .2, TX1 + 1.6, TY1 + .1, PZ1 + .6, .15, S, 10);
      rbox(2, TY0 - 1.6, PZ1 - .2, 178, TY0, PZ1 + .6, .15, S, 10);
      faceZ(2, 178, 18.5, TY0 - 1.6, PZ1, 1, M.paint); faceZ(2, 178, TY1 + 1.6, 85, PZ1, 1, M.paint);
      faceZ(2, TX0 - 1.6, TY0 - 1.6, TY1 + 1.6, PZ1, 1, M.paint); faceZ(TX1 + 1.6, 178, TY0 - 1.6, TY1 + 1.6, PZ1, 1, M.paint);
      /* inside: the back and the ends in the water's colour, a hood over the top lit from inside */
      faceZ(TX0, TX1, TY0, top, TZ0, 1, M.tile2);
      faceX(TZ0, PZ1, TY0, top, TX0 + .2, 1, M.c3); faceX(TZ0, PZ1, TY0, top, TX1 - .2, -1, M.c3);
      faceY(TX0, TX1, TZ0, PZ1, top, -1, M.black, 8);
      faceZ(TX0, TX1, TY1, top, PZ1 - .3, -1, M.black);
      faceY(TX0, TX1, TZ0, PZ1, TY0, 1, M.linen, 8);
      plane([10, top - .6, TZ0 + 3], [TX1 - TX0 - 8, 0, 0], [0, 0, 17], M.onyx, 8);
      line([12, TY1 - 3, TZ0 + 10], [TX1 - 6, TY1 - 3, TZ0 + 10], 14);
      /* the sand, a gentle slope up to the back, and its edge behind the glass */
      surf(range(28), range(5), function (s, t) { var x = lerp(TX0 + .2, TX1 - .2, s), z = lerp(TZ0 + .2, PZ1 - .5, t); return [x, sand(x, z), z]; }, M.linen, { out: function () { return [0, 1, 0]; } });
      surf(range(28), [0, 1], function (s, t) { var x = lerp(TX0 + .2, TX1 - .2, s); return [x, lerp(TY0, sand(x, PZ1 - .5), t), PZ1 - .5]; }, M.linen, { n: function () { return [0, 0, 1]; } });
      /* a few large smooth stones */
      [[30, 175, 12, 4.4, .4], [50, 181, 7, 2.2, 1.6], [114, 174, 15, 5.6, 2.2], [136, 180, 8, 2.6, .8], [154, 175, 10.5, 3.8, 1.1], [92, 182, 5, 1.6, 2.9]].forEach(function (q, i) { rock(q[0], q[1], sand(q[0], q[1]) - .6, q[2], q[3], q[4], i * 1.7); });
      /* driftwood: one long branching piece across the middle */
      var dw = function (a, b, h0, h1, r0, n) { tube(function (s) { return [lerp(a[0], b[0], s), lerp(h0, h1, s) + 3 * Math.sin(PI * s), lerp(a[1], b[1], s) + 1.6 * Math.sin(PI * s * 1.3)]; }, function (s) { return r0 * (1 - .75 * s); }, n, 8, M.wood); };
      dw([58, 181], [100, 171], sand(58, 181) + .6, 46, 1.9, 14);
      dw([76, 177], [66, 170], sand(70, 178) + 9, 58, .9, 8);
      dw([90, 175], [112, 183], 38, 52, .7, 7);
      dw([84, 178], [78, 186], 33, 26, .6, 5);
      /* planting in three greens: tall blades only in the back corners, a few mid-height clumps placed loosely
       round the stones and the wood, a low dense carpet across the front */
      K.reseed(41);
      var GR = [G1, G2, M.c1], gr = function () { return GR[Math.floor(K.rnd() * 3)]; };
      var clump = function (cx, cz, n, sx, sz, h0, h1, w0) {
        for (var i = 0; i < n; i++) {
          var x = cx + (K.rnd() - .5) * sx, z = cz + K.rnd() * sz, top = WL - 3 - sand(x, z);
          blade(x, z, sand(x, z) - .5, top * (h0 + (h1 - h0) * K.rnd() * K.rnd()), w0 * (.7 + .6 * K.rnd()), (K.rnd() - .5) * 26, K.rnd() * PI, K.rnd() * 6, K.rnd() < .4, gr());
        }
      };
      clump(14, 168, 26, 14, 7, .55, 1, .6); clump(25, 170, 9, 8, 6, .4, .85, .55);
      clump(162, 168, 24, 16, 7, .5, 1, .6); clump(148, 170, 8, 8, 5, .35, .8, .55);
      clump(72, 169, 9, 9, 5, .22, .5, .5); clump(102, 170, 6, 7, 4, .18, .42, .5); clump(127, 177, 5, 6, 4, .15, .35, .45); clump(44, 178, 5, 6, 4, .15, .35, .45);
      for (var g = 0; g < 420; g++) {
        var gx = TX0 + 2 + K.rnd() * (TX1 - TX0 - 4), gz = 177 + K.rnd() * 11.5, gm = gr();
        for (var i2 = 0; i2 < 4; i2++) { var a2 = K.rnd() * 2 * PI; K.leafAt([gx + (K.rnd() - .5) * 1.4, sand(gx, gz) - .2, gz + (K.rnd() - .5) * 1.4], [Math.cos(a2) * .6, 1, Math.sin(a2) * .5], 1.1 + K.rnd() * 1.3, .3, gm); }
      }
      /* one school of small silver fish, turning together */
      K.reseed(13);
      for (var f = 0; f < 22; f++) {
        var u = f / 22, fx = 70 + 70 * u + (K.rnd() - .5) * 8, fy = 48 + 7 * Math.sin(u * 4.2) + (K.rnd() - .5) * 3, fz = 174 + 8 * K.rnd();
        fish(fx, fy, fz, 3 + K.rnd() * .6, PI - .1 + .35 * Math.cos(u * 4.2) + (K.rnd() - .5) * .2, M.tile, M.tile);
      }
      /* the glass, the water line */
      inGroup('clear', function () {
        plane([TX0, TY0, PZ1 + .4], [TX1 - TX0, 0, 0], [0, TY1 - TY0, 0], M.clear, 30);
        plane([TX0, WL, TZ0], [TX1 - TX0, 0, 0], [0, 0, PZ1 - TZ0], M.clear, 30);
      });
      BX.push([[0, 0, PZ1 - 4], [180, 18.5, PZ1 + .2]]);
    }

    /* ================= the partition and the inner walls ================= */
    function partition() {
      piece('aquarium-wall');
      faceZ(0, 2, 0, H, PZ1, 1, M.paint); faceZ(178, DX0, 0, H, PZ1, 1, M.paint);
      faceZ(2, 178, 0, 18.5, PZ1, 1, M.paint); faceZ(2, 178, 85, H, PZ1, 1, M.paint);
      faceZ(0, DX0, 0, H, PZ0, -1, M.feature);
      faceX(PZ0, PZ1, 0, DH, DX0, 1, M.trim);
      box(0, 0, PZ1, 178, 4.5, PZ1 + .7, M.trim, 12, 'zyY'); box(178, 0, PZ1, DX0, 4.5, PZ1 + .7, M.trim, 12, 'zyY');
      box(SX1, 0, PZ0 - .7, DX0, 4.5, PZ0, M.trim, 12, 'ZyY');
      piece('aquarium-wall');
      faceZ(DX1, W, 0, H, PZ1, 1, M.paint); faceZ(DX1, W, 0, H, PZ0, -1, M.feature); faceX(PZ0, PZ1, 0, DH, DX1, -1, M.trim);
      piece('door-head', 'none');
      faceZ(DX0, DX1, DH, H, PZ1, 1, M.paint); faceZ(DX0, DX1, DH, H, PZ0, -1, M.feature); faceY(DX0, DX1, PZ0, PZ1, DH, -1, M.trim);
      /* the glazed door, closed: a slim steel frame, low-iron glass, a frosted line at hand height, a long pull */
      piece('glazed-door', 'none');
      var zc = (PZ0 + PZ1) / 2, f = 1.6, x0 = DX0 + .3, x1 = DX1 - .3;
      [[x0, x0 + f, 0, DH - .3], [x1 - f, x1, 0, DH - .3], [x0, x1, 0, 4], [x0, x1, DH - .3 - f, DH - .3]].forEach(function (q) { box(q[0], q[2], zc - .9, q[1], q[3], zc + .9, M.brushed, 30); });
      [-1, 1].forEach(function (sd) { K.rodY(x0 + 4, zc + sd * 2.6, 30, 56, .45, M.brushed, 8); [32, 54].forEach(function (y) { K.rodZ(x0 + 4, y, Math.min(zc, zc + sd * 2.6), Math.max(zc, zc + sd * 2.6), .3, M.brushed, 6); }); });
      inGroup('clear', function () {
        plane([x0 + f, 4, zc], [x1 - x0 - 2 * f, 0, 0], [0, DH - 4.3 - f - 4, 0], M.clear, 30);
        [1, -1].forEach(function (sd) { plane([sd > 0 ? x0 + f : x1 - f, 42, zc + sd * .1], [sd * (x1 - x0 - 2 * f), 0, 0], [0, 2.2, 0], M.frost, 30); });
      });
      /* the wall between the surgery and the sterilising room: a door, and a glazed screen above a worktop's height */
      piece('inner-wall');
      [[SX, -1, M.feature], [SX1, 1, M.feature]].forEach(function (w) {
        faceX(0, VIS[0], 0, H, w[0], w[1], w[2]); faceX(VIS[1], SDOOR[0], 0, H, w[0], w[1], w[2]); faceX(SDOOR[1], PZ0, 0, H, w[0], w[1], w[2]);
        faceX(VIS[0], VIS[1], 0, 38, w[0], w[1], w[2]); faceX(VIS[0], VIS[1], 80, H, w[0], w[1], w[2]); faceX(SDOOR[0], SDOOR[1], DH, H, w[0], w[1], w[2]);
      });
      faceZ(SX, SX1, 38, 80, VIS[0], 1, M.trim); faceZ(SX, SX1, 38, 80, VIS[1], -1, M.trim); faceY(SX, SX1, VIS[0], VIS[1], 38, 1, M.trim); faceY(SX, SX1, VIS[0], VIS[1], 80, -1, M.trim);
      faceZ(SX, SX1, 0, DH, SDOOR[0], 1, M.trim); faceZ(SX, SX1, 0, DH, SDOOR[1], -1, M.trim); faceY(SX, SX1, SDOOR[0], SDOOR[1], DH, -1, M.trim);
      box(SX1, 0, 0, SX1 + .7, 4.5, VIS[0] + 2, M.trim, 12, 'xyY'); box(SX1, 0, VIS[0] + 2, SX1 + .7, 4.5, SDOOR[0], M.trim, 12, 'xyY'); box(SX1, 0, SDOOR[1], SX1 + .7, 4.5, PZ0, M.trim, 12, 'xyY');
      inGroup('clear', function () { plane([(SX + SX1) / 2, 38, VIS[0]], [0, 42, 0], [0, 0, VIS[1] - VIS[0]], M.clear, 30); });
      piece('inner-door', 'none');
      K.nest(frame([SX1, 0, SDOOR[1]], [0, 0, -1], [0, 1, 0], [1, 0, 0]), function () { flushDoor(0, SDOOR[1] - SDOOR[0], DH, M.joinery); });
      K.nest(frame([SX, 0, SDOOR[0]], [0, 0, 1], [0, 1, 0], [-1, 0, 0]), function () { flushDoor(0, SDOOR[1] - SDOOR[0], DH, M.joinery); });
    }

    /* ================= the walls ================= */
    /* a worktop (wall axes) from u0 to u1, dep deep, with a square cut of half size r round a basin at u = bu, d = 12 */
    function top(u0, u1, bu, r, dep, m) {
      rbox(u0, 33.4, 0, bu - r, 35.2, dep, .3, m, 20); rbox(bu + r, 33.4, 0, u1, 35.2, dep, .3, m, 20);
      rbox(bu - r - .5, 33.4, 0, bu + r + .5, 35.2, 12 - r, .3, m, 10); rbox(bu - r - .5, 33.4, 12 + r, bu + r + .5, 35.2, dep, .3, m, 10);
    }
    /* the flush white cabinets of the surgery (wall A, u = x): full height, a worktop recess with a basin */
    function cabinets(u0, u1) {
      var J = M.joinery, n = Math.round((u1 - u0) / 19), wd = (u1 - u0) / n, g = .14;
      box(u0, 0, 0, u1, 3.6, 21, M.black, 20, 'z');                                                  // the plinth
      for (var i = 0; i < n; i++) {
        var a = u0 + i * wd + g, b = u0 + (i + 1) * wd - g;
        if (i % 3 === 1) [[3.8, 13.5], [13.7, 23.5], [23.7, 33.2]].forEach(function (q) { rbox(a, q[0], 0, b, q[1], 22, .15, J, 8); });   // drawers
        else rbox(a, 3.8, 0, b, 33.2, 22, .15, J, 8);
        rbox(a, 54 + g, 0, b, 90, 14, .15, J, 8);
        rbox(a, 90 + g * 2, 0, b, CEIL[5] - .3, 14, .15, J, 8);
      }
      box(u0, 33.2, 0, u1, 33.4, 21.6, M.black, 40, 'z');
      var bu = u0 + 40;
      top(u0, u1, bu, 8.5, 23, M.stone);                                                             // the stone worktop, cut for the basin
      plane([u0, 35.2, .1], [u1 - u0, 0, 0], [0, 18.8, 0], M.stone, 12);                             // the stone splashback
      box(u0, 53.6, 0, u1, 54.2, 14, M.black, 40, 'z');
      plane([u0 + 2, 53.5, 3], [u1 - u0 - 4, 0, 0], [0, 0, 9], M.led, 12);                          // a strip under the wall cupboards
      lathe(bu, 12, [[0, 28], [6.5, 28], [7.5, 35.1], [7, 35.2], [6, 29], [0, 29]], 22, M.sanitary, { step: 99 });   // the basin, set in
      K.rodY(bu, 4, 35.2, 44, .55, M.brushed, 8); tube(function (s) { return [bu, 44 + 1.5 * Math.sin(PI * s * .9), 4 + 6 * s]; }, .5, 6, 8, M.brushed);
      rbox(bu + 12, 35.2, 2, bu + 17, 41, 6, .3, M.trim, 4);                                         // the soap and the gloves
      [[bu + 22, M.accent], [bu + 29, M.sofa]].forEach(function (q) { rbox(q[0], 35.2, 3, q[0] + 5.4, 38.4, 13, .3, M.trim, 4); plane([q[0] + 1.2, 37.4, 13.02], [3, 0, 0], [0, .6, 0], q[1], 4); });
      put(u1 - 30, 10, 0, 1, function () { rbox(-6, 35.2, -4, 6, 36.2, 4, .4, M.trim, 4); });
    }
    /* the sterilising room's worktop on wall D (u = L - z): cupboards, a sink, the autoclave, a washer */
    function sterile(u0, u1) {
      var J = M.joinery, n = Math.round((u1 - u0) / 20), wd = (u1 - u0) / n;
      box(u0, 0, 0, u1, 3.6, 21, M.black, 20, 'z');
      for (var i = 0; i < n; i++) { rbox(u0 + i * wd + .14, 3.8, 0, u0 + (i + 1) * wd - .14, 33.2, 22, .15, J, 8); rbox(u0 + i * wd + .14, 56, 0, u0 + (i + 1) * wd - .14, 88, 13, .15, J, 8); }
      var sk = u0 + 26;
      top(u0, u1, sk, 8.5, 24, M.sanitary);
      plane([u0, 35.2, .1], [u1 - u0, 0, 0], [0, 20.8, 0], M.sanitary, 8);
      lathe(sk, 12, [[0, 27], [7, 27], [8, 35.1], [7.5, 35.2], [6.5, 28], [0, 28]], 22, M.brushed, { step: 99 });
      K.rodY(sk, 3, 35.2, 46, .55, M.brushed, 8); tube(function (s) { return [sk, 46, 3 + 7 * s]; }, .5, 4, 8, M.brushed);
      var au = u0 + 70;                                                                              // the autoclave
      rbox(au - 10, 35.2, 2, au + 10, 52, 21, 1.4, M.sanitary, 6);
      K.within(K.frameOf([au - 1, 43.5, 21], [1, 0, 0], [0, 0, 1], [0, -1, 0]), function () { K.disc(0, 0, 0, 6.6, .5, M.brushed, 22); K.disc(0, 0, .5, 5.4, .3, M.trim, 22); });
      plane([au + 6, 47, 21.05], [3, 0, 0], [0, 3, 0], M.screen, 4);
      rbox(au + 18, 35.2, 4, au + 32, 43, 18, .8, M.brushed, 6);                                       // the ultrasonic bath
      plane([au + 19.5, 43.05, 16.5], [11, 0, 0], [0, 0, -11], M.black, 6);
      for (var k = 0; k < 3; k++) rbox(au + 40, 35.2 + k * 2.2, 4, au + 58, 37.2 + k * 2.2, 16, .4, k === 1 ? M.sofa : M.trim, 6);   // cassettes of instruments
    }
    /* a thin bronze picture rail (wall axes) at RAIL */
    var rail = function (u0, u1) { rbox(u0, RAIL - .5, 0, u1, RAIL + .5, .7, .15, M.brushed, 30); };
    var T = {
      A: function () {
        cabinets(SX1, W);
        rbox(22, 46, 0, 38, 60, 4.5, .8, M.trim, 6);                                                  // a towel dispenser in the sterilising room
      },
      B: function () {
        rbox(92, 54, 0, 124, 73, 1.4, .3, M.black, 6); plane([92.6, 54.6, 1.42], [30.8, 0, 0], [0, 17.8, 0], M.screen, 6);   // a screen for the patient
        /* the waiting room: a second large abstract in a thin bronze frame, tall shadow-gap panels in the teal */
        rbox(232, 34, 0, 316, 82, 1.6, .25, M.brushed, 10);
        surf([0, 1], [0, 1], function (s, t) { return [lerp(233.2, 314.8, s), lerp(35.2, 80.8, t), 1.65]; }, M.art, { n: function () { return [0, 0, 1]; }, uv: function (s, t) { return [177 + s * .999, t]; } });
        [214, 340].forEach(function (u) { plane([u - .3, 4, .04], [.6, 0, 0], [0, RAIL - 5, 0], M.black, 6); });
        rail(PZ1, L);
      },
      C: function () {
        K.shopfront(SHOP[0], SHOP[1], H - 20, { door: DOOR, transom: 84, riser: 14, riserM: M.paint, pane: 40, m: M.trim });
        [[DOOR[1] + 2.2, SHOP[1]]].forEach(function (q) { K.blind(q[0] + 1, q[1] - 1, H - 22, 74, 'roller', { m: M.trim, tubeM: M.trim }); });
      },
      D: function () {
        rail(0, L - 324); rail(L - 240, L - PZ1);
        /* reception: a backlit onyx panel in a deep bronze frame behind the desk, door 2 beside it */
        piece('onyx-panel', 'none');
        rbox(L - 322, 34, 0, L - 242, 108, 3, .3, M.brushed, 10);
        plane([L - 319, 37, 3.05], [74, 0, 0], [0, 68, 0], M.onyx, 10);
        flushDoor(D2[0], D2[1], DH, M.paint);
        rbox(D2[0] + 12, 58, 1.6, D2[0] + 22, 66, 1.95, .1, M.brushed, 4);                            // a blank bronze plate
        sterile(L - PZ0 + 6, L - 6);
      }
    };
    /* ---------------- walls ---------------- */
    K.walls(spec, function (k) { piece('wall', 'none'); T[k](); }, {
      skirt: { C: [[0, SHOP[0] - 2.2], [SHOP[1] + 2.2, W]], D: [[0, D2[0] - 1.8], [D2[1] + 1.8, L]] }, step: 4,
      bands: function (k) {
        if (k === 'A') return [[0, H, M.feature]];
        if (k === 'B') return [[0, H, M.feature, 0, PZ0], [0, H, M.paint, PZ0, L]];
        if (k === 'D') return [[0, H, M.paint, 0, L - PZ1], [0, H, M.feature, L - PZ1, L]];
        return [[0, H, M.paint]];
      }
    });

    /* ---------------- floor and furniture ---------------- */
    K.floor(W, L, 4);
    group('furn');
    partition();
    aquarium();
    /* the waiting room: one curved sofa in ivory boucle hugging the tank, two teal velvet tub chairs turned in
       at its ends, a stone side table by each chair, the low table of books in front */
    piece('sofa'); put(118, 322 - SR, 0, 1, function () { sofa(104); });
    foot(118, 310, 58, .3);
    BX.push([[70, 0, 294], [166, 14, 322]]);
    [[80, 262, .55, -.84], [170, 262, -.55, -.84]].forEach(function (q) {
      piece('tub-chair', 'round'); put(q[0], q[1], q[2], q[3], tub);
      foot(q[0] + q[2] * 14, q[1] + q[3] * 14, 18, .4);
    });
    [[60, 236, 8.5, 21, 11], [190, 286, 8, 20, 23]].forEach(function (t, i) {
      piece('side-table', 'round'); sideTable(t[0], t[1], t[2], t[3]);
      piece('things', 'none');
      K.reseed(t[4]); K.bookStack(t[0] - 1.8, t[3], t[1] + 1.2, 3, 8.4, 6.2, .5 + i);
      stem(t[0] + 4, t[1] - 3.2, t[3], 10 + i * 2, M.ceramic, t[4]);
    });
    piece('low-table', 'round'); pebbleTable(118, 228); foot(118, 228, 26, .35);
    piece('reception-counter'); reception();
    piece('chair', 'round'); put(15, 288, 1, 0, function () { swivel(true); }); foot(15, 288, 13);
    piece('plant', 'round');
    (function (cx, cz) {                                                                                 // a stone urn of tall branches
      K.shapeVessel(cx, cz, 0, 1, 24, M.stone);
      K.reseed(23);
      for (var b = 0; b < 6; b++) {
        var a = b * 1.05 + K.rnd() * .5, lean = .12 + K.rnd() * .16, hgt = 52 + K.rnd() * 26, P = function (t) { return [cx + Math.cos(a) * lean * hgt * t * t, 21 + hgt * t, cz + Math.sin(a) * lean * hgt * t * t]; };
        tube(P, function (t) { return .5 - .38 * t; }, 12, 6, M.wood);
        for (var k = 0; k < 14; k++) { var t = .35 + .65 * k / 14, p = P(t), d = K.rnd() * 2 * PI; K.leafAt(p, [Math.cos(d), .5 + K.rnd() * .5, Math.sin(d)], 2.4 + K.rnd() * 1.4, 1.1, k % 3 ? G1 : G2); }
      }
      foot(cx, cz, 13);
    })(16, 342);
    /* the surgery */
    piece('dental-chair'); put(CH[0], CH[1], CHF[0], CHF[1], dentalChair); foot(CH[0], CH[1], 22, .4);
    var rot = function (lx, lz) { var n = Math.hypot(CHF[0], CHF[1]), fz = [CHF[0] / n, CHF[1] / n], fx = [fz[1], -fz[0]]; return [CH[0] + fx[0] * lx + fz[0] * lz, CH[1] + fx[1] * lx + fz[1] * lz]; };
    var st = rot(-20, -34); piece('stool', 'round'); put(st[0], st[1], CHF[0], CHF[1], function () { swivel(false); }); foot(st[0], st[1], 12);
    var lh = rot(0, -22);
    piece('light', 'none'); operatingLight(150, 34, lh[0], 72, lh[1]);
    BX.push([[SX1, 0, 0], [W, 35, 22]]);
    line([SX1 + 4, 50, 8], [W - 4, 50, 8], 12);

    /* ---------------- ceiling and the lights hung from it ---------------- */
    group('furn'); piece('ceiling', 'none');
    K.flatCeiling(W, L, H, DOWN);
    inGroup('ceil', function () {
      PANELS.forEach(function (p) {
        box(p[0] - 1, H - .9, p[1] - 1, p[2] + 1, H, p[3] + 1, M.trim, 12, 'Y');
        plane([p[0], H - .95, p[1]], [p[2] - p[0], 0, 0], [0, 0, p[3] - p[1]], M.led, 6);
      });
    });
    /* the tank wall: a bronze picture rail, and at its head a shadow-gap cove, a soffit standing off the wall with
       a hidden strip in the gap washing the wall down to the tank */
    group('furn'); piece('wall-cove', 'none');
    rbox(0, RAIL - .5, PZ1, DX0 - .2, RAIL + .5, PZ1 + .7, .15, M.brushed, 30);
    inGroup('ceil', function () {
      box(0, H - 6, PZ1 + 2.6, DX0 - .2, H, PZ1 + 9, M.paint, 4, 'Y');
      plane([0, H - .5, PZ1 + 2.5], [DX0 - .2, 0, 0], [0, 0, -2.3], M.cove, 8);
    });
    line([4, H - 5, PZ1 + 1.6], [DX0 - 4, H - 5, PZ1 + 1.6], 16);
    /* the raft over the seats: a slim soft-cornered plaster slab, a cove of light on its top washing the ceiling,
       downlights let into it */
    (function () {
      var cx = RAFT[0], cz = RAFT[1], a = RAFT[2], b = RAFT[3], y = H - 9, th = 2, e = 2 / 5;
      var rim = function (s, k) { var t = 2 * PI * s, c = Math.cos(t), sn = Math.sin(t); return [cx + a * k * (c < 0 ? -1 : 1) * Math.pow(Math.abs(c), e), cz + b * k * (sn < 0 ? -1 : 1) * Math.pow(Math.abs(sn), e)]; };
      piece('raft', 'none');
      inGroup('ceil', function () {
        surf(range(72), range(5), function (s, t) { var p = rim(s, t); return [p[0], y, p[1]]; }, M.trim, { n: function () { return [0, -1, 0]; } });
        surf(range(72), [0, 1], function (s, t) { var p = rim(s, 1); return [p[0], y + th * t, p[1]]; }, M.trim, { out: function (p) { return [(p[0] - cx) / a, 0, (p[2] - cz) / b]; } });
        surf(range(72), [0, .92, 1], function (s, t) { var p = rim(s, t); return [p[0], y + th, p[1]]; }, M.trim, { n: function () { return [0, 1, 0]; } });
        surf(range(72), [0, 1], function (s, t) { var p = rim(s, lerp(.9, .95, t)); return [p[0], y + th + .2, p[1]]; }, M.cove, { n: function () { return [0, 1, 0]; } });
        [[-.7, -.6], [.7, -.6], [-.7, .6], [.7, .6]].forEach(function (q) { K.rodY(cx + q[0] * a, cz + q[1] * b, y + th, H, .12, M.brushed, 4); });
      });
      var dl = [[cx - 26, cz - 18], [cx + 26, cz - 18], [cx, cz + 22]];
      K.downlights(dl.map(function (p) { return [p[0], p[1], 1.5]; }), y);
      dl.forEach(function (p) { glows.push([p[0], y - .5, p[1], 4, .2, 'ceil']); spot(p[0], y - 1, p[1], 1100); });
    })();
    /* the surgery: a dropped border with a soft lit cove inside its lip, the middle a tray up to the ceiling */
    (function () {
      var x0 = CEIL[0], z0 = CEIL[1], x1 = CEIL[2], z1 = CEIL[3], w = CEIL[4], y = CEIL[5], lip = 3;
      piece('surgery-cove', 'none');
      inGroup('ceil', function () {
        [[x0, z0, x1, z0 + w], [x0, z1 - w, x1, z1], [x0, z0 + w, x0 + w, z1 - w], [x1 - w, z0 + w, x1, z1 - w]].forEach(function (q) { faceY(q[0], q[2], q[1], q[3], y, -1, M.trim, 8); });
        faceX(z0 + w, z1 - w, y, y + lip, x0 + w, 1, M.trim); faceX(z0 + w, z1 - w, y, y + lip, x1 - w, -1, M.trim);
        faceZ(x0 + w, x1 - w, y, y + lip, z0 + w, 1, M.trim); faceZ(x0 + w, x1 - w, y, y + lip, z1 - w, -1, M.trim);
        faceY(x0 + w - 2.5, x0 + w, z0 + w - 2.5, z1 - w + 2.5, y + lip, 1, M.trim); faceY(x1 - w, x1 - w + 2.5, z0 + w - 2.5, z1 - w + 2.5, y + lip, 1, M.trim);
        faceY(x0 + w, x1 - w, z0 + w - 2.5, z0 + w, y + lip, 1, M.trim); faceY(x0 + w, x1 - w, z1 - w, z1 - w + 2.5, y + lip, 1, M.trim);
        [[x0 + w - 2.2, z0 + w - 2.2, x0 + w - .4, z1 - w + 2.2], [x1 - w + .4, z0 + w - 2.2, x1 - w + 2.2, z1 - w + 2.2], [x0 + w, z0 + w - 2.2, x1 - w, z0 + w - .4], [x0 + w, z1 - w + .4, x1 - w, z1 - w + 2.2]].forEach(function (q) {
          plane([q[0], y + lip + .2, q[3]], [q[2] - q[0], 0, 0], [0, 0, q[1] - q[3]], M.led, 8);
        });
      });
      [[x0 + w + 3, z0 + w + 3, x1 - w - 3, z0 + w + 3], [x0 + w + 3, z1 - w - 3, x1 - w - 3, z1 - w - 3], [x0 + w + 3, z0 + w + 3, x0 + w + 3, z1 - w - 3], [x1 - w - 3, z0 + w + 3, x1 - w - 3, z1 - w - 3]].forEach(function (q) { line([q[0], y + 1, q[1]], [q[2], y + 1, q[3]], 18); });
      K.downlights([[x0 + 40, z0 + w / 2, 1.4], [x1 - 34, z0 + w / 2, 1.4], [x0 + 40, z1 - w / 2, 1.4], [x1 - 34, z1 - w / 2, 1.4]], y);
    })();
    /* three alabaster globes on bronze over the counter */
    group('furn'); piece('light', 'none');
    [[46, 268, 34, 4.6], [40, 284, 44, 3.6], [48, 298, 38, 5.2]].forEach(function (q) {
      var y = H - q[2];
      K.disc(q[0], q[1], H - .5, 2.2, .5, M.brushed, 16); K.rodY(q[0], q[1], y + q[3] + 1.6, H - .5, .1, M.brushed, 4);
      lathe(q[0], q[1], [[0, y + q[3] * .8], [q[3] * .55, y + q[3] * .8], [q[3] * .6, y + q[3] + .4], [.5, y + q[3] + 1.8], [0, y + q[3] + 1.8]], 24, M.brushed, { step: 99 });   // a bronze cap
      K.orb(q[0], y, q[1], q[3], M.shade, 28); glow(q[0], y, q[1], q[3] * 3, .1);
      spot(q[0], y - q[3], q[1], 700, .55, .85);
    });
    DOWN.forEach(function (p) { glows.push([p[0], H - .5, p[1], 4, .2, 'ceil']); spot(p[0], H - 1, p[1], 1100); });
    glow(4, 72, 282, 46, .14);
    /* lamps at people height: a bronze floor lamp beside a tub chair, a pair of bronze sconces beside the art */
    group('furn'); piece('floor-lamp', 'round'); K.floorLamp(198, 234, 56); foot(198, 234, 7, .35);
    glow(198, 56, 234, 30, .12); spot(198, 54, 234, 520, .5, .8);
    piece('sconce', 'none');
    [222, 326].forEach(function (z) {
      rbox(W - 1.2, 58, z - 2.4, W, 68, z + 2.4, .4, M.brushed, 6);
      K.rodY(W - 3, z, 62, 63, .4, M.brushed, 6);
      lathe(W - 4.6, z, [[3.2, 60], [3.6, 67.6], [3.4, 67.8], [3, 60.2]], 32, M.shade, { step: 99 });
      lathe(W - 4.6, z, [[3.24, 59.8], [3.24, 60.3]], 32, M.brushed, { step: 99 });
      glow(W - 5, 64, z, 22, .12); spot(W - 6, 64, z, 260, .45, .8);
    });
    /* a wool rug under the waiting group */
    piece('rug', 'rug'); box(66, 0, 204, 206, .35, 338, M.rug, 8, 'y');
    return { rug: [W / 2, L / 2, W / 2, L / 2], glows: glows,
      finish: { art: 0, sun: .6, sunDir: [.35, -.8, -1], ao: .55, lamp: .42, soft: 220, boxes: BX, casters: [], lines: LN, blobs: BL, spots: SP, nightFill: .03 } };
  }

  var spec = {
    id: 'dental', name: 'Dental clinic', WALLS: WALLS, size: [W, L], H: H, Hc: H, make: make, styles: STYLES,
    openings: [{ wall: 'C', u: [SHOP[0], DOOR[0]], kind: 'window', y: [14, 94], cols: 1 }, { wall: 'C', u: [DOOR[1], SHOP[1]], kind: 'window', y: [14, 94], cols: 4 },
      { wall: 'C', u: DOOR, kind: 'door' }, { wall: 'D', u: D2, kind: 'door' }],
    skirt: {},
    through: ['sheer', 'daylight', 'frost'],
    emit: { daylight: [2.0, 2.1, 2.3], onyx: [8.4, 13.4, 14.4], cove: [2.6, 2.35, 2.0], led: [10.4, 11.4, 12.4], downlight: [1.7, 1.3, .8], glass: [1.7, 1.25, .7], shade: [1.9, 1.4, .8] },
    softboxes: [
      [[.32, .32, .33], [SHOP[0], 14, L - 6], [SHOP[1] - SHOP[0], 0, 0], [0, H - 44, 0], [0, 0, -1]],
      [[.03, .03, .032], [20, H - 3, PZ1 + 10], [W - 40, 0, 0], [0, 0, L - PZ1 - 30], [0, -1, 0]],
      [[.03, .031, .033], [SX1 + 10, H - 3, 10], [W - SX1 - 20, 0, 0], [0, 0, PZ0 - 20], [0, -1, 0]]
    ],
    view: {
      exposure: 1.4, balance: [.98, 1, 1.01], pool: .4,
      start: { yaw: 28, pitch: 44, mode: 'in' }, centre: [W / 2, 30, L / 2], eye: 52,
      entry: [186, 342], look: [84, 52, 190],
      env: [120, 56, 280], rug: [W / 2, L / 2, W / 2, L / 2],
      glows: []
    }
  };

  /* the page's controls (js/configurator.js). One design: `single` hides the theme and part-by-part lists; the
     parts below hold its finishes, one option each */
  spec.ui = {
    tab: 'Dental clinic', title: 'Dental clinic', single: true,
    blurb: 'An 18 by 30 ft dental clinic, finished as one design: a waiting room in deep sage on smoked oak, with a curved taupe boucle sofa and cognac velvet tub chairs on a wool rug facing a 14 ft aquarium in a flush bronze frame, a fluted travertine reception desk before a backlit onyx panel, bronze lamps and sconces, and a surgery seen through a glazed door beside the tank.',
    strip: [['paint', 1.2], ['water', 1], ['chair', .8], ['fittings', .7], ['floor', 1.2]],
    parts: [
      { id: 'paint', name: 'Walls', note: 'Deep sage limewash in the waiting room', opts: [['sage', 'Deep sage', '#26302a', { paint: '#26302a' }]] },
      { id: 'feature', name: 'Surgery walls', note: 'A warm pale plaster behind the partition', opts: [['pale', 'Warm plaster', '#ebe5da', { feature: '#ebe5da', featureGrain: 0 }]] },
      { id: 'water', name: 'Water', note: 'The aquarium: deep blue-green, lit from above', opts: [['lagoon', 'Deep lagoon', '#03302e', { tile2: '#03302e' }]] },
      { id: 'floor', name: 'Floor', note: 'Smoked oak planks', opts: [['oak', 'Smoked oak', ['#5e4332', '#4f3728'], { floor: '#5e4332', floorB: '#4f3728', floorKind: 1 }]] },
      { id: 'solid', name: 'Solid surface', note: 'The dental chair, the worktops, the ceiling', opts: [['white', 'Warm white', '#fbf8f3', { sanitary: '#fbf8f3', trim: '#ccb691' }]] },
      { id: 'joinery', name: 'Cabinets', note: 'Flush warm-white cabinets in the surgery', opts: [['white', 'Warm white', '#e8e1d6', { joinery: '#e8e1d6', joineryGrain: 0 }]] },
      { id: 'seats', name: 'Sofa', note: 'Taupe boucle', opts: [['oat', 'Taupe boucle', '#7a6650', { fabric: '#7a6650' }]] },
      { id: 'chair', name: 'Velvet', note: 'The tub chairs, a cushion, the dental chair', opts: [['cognac', 'Cognac velvet', '#4a2414', { sofa: '#4a2414', sheen: 1.1, gloss: .15 }]] },
      { id: 'wood', name: 'Timber', note: 'The low table and the driftwood', opts: [['walnut', 'Walnut', '#4e3424', { wood: '#4e3424', woodGrain: .6 }]] },
      { id: 'fittings', name: 'Metal', note: 'Brushed bronze: the tank frame, the door frames, the legs, the pendants', opts: [['bronze', 'Brushed bronze', '#8c6a46', { metal: [.4, .27, .15], rough: 1.6 }]] },
      { id: 'light', name: 'Lamp light', note: 'Warm in the waiting room and the surgery', opts: [['warm', 'Warm white', '#f3e3c8', { light: 'warm' }]] }
    ],
    looks: [
      { id: 'aquarium', name: 'Aquarium calm', line: 'Deep sage walls, a 14 ft aquarium of stones, driftwood and silver fish in a bronze frame, a backlit onyx panel behind a fluted travertine desk, a taupe boucle sofa and cognac velvet tub chairs, walnut, smoked oak',
        set: { paint: 'sage', feature: 'pale', water: 'lagoon', floor: 'oak', solid: 'white', joinery: 'white', seats: 'oat', chair: 'cognac', wood: 'walnut', fittings: 'bronze', light: 'warm' },
        extra: { brushed: '#8a6a45', linen: '#857a60', stone: '#cdb89c', vein: '#a88f72', onyx: '#d9bc92', emit: { onyx: [.5, .36, .19] }, rug: ['#7a6248', '#5e4a36', '#d6c8ae', 0], pot: '#4b4844', ceramic: '#efe8dc', accent: '#9a7a55',
          bark: '#3d6b35', drape: '#6f9a55', tile: '#8d999f', tileA: [0, [6, 6, 0, 0], '#dfe7ea'], art: ['#d9cdb8', '#8c6a46', '#26302a'], tileB: [1, [200, 200, 0, 0], '#042a28'], c1: '#5e8a3e', c2: '#9a7450', c3: '#063a37',
          mix: [1.05, .45, .5], glaze: .35, night: { day: .02, lamps: 1.7, accent: 1.4, exposure: .4 }, exposure: 1 } }
    ]
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = spec;
  else { host.Rooms = host.Rooms || {}; host.Rooms.dental = spec; }
})(this);
