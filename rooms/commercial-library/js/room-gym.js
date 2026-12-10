/* The gym (40 ft by 60 ft, 14 ft to the soffit): one finished design, "Iron club", a members' club gym. Along the
   north wall, one black steel rig 40 ft long holds two squat racks on lifting platforms, pull-up bars, plate storage
   and a twin cable station in a single frame, a bronze-tinted mirror on the wall behind it with oxblood lines at its
   edges, and above it, up to the soffit, a wall of fluted walnut lit from a cove at its head. In front: adjustable
   benches and a 12 ft dumbbell rack. In the middle, plate-loaded machines in black with cognac leather pads, two
   rows of five. Along the south windows (blinds down), the cardio row: six treadmills, three cross-trainers and
   three bikes. The west end: a fluted dark stone reception and juice counter under three brass pendants, with four
   stools, a retail rail, the way to the lockers, and brass sconces. The east end: a turf lane
   lit by brass sconces, with a sled, kettlebells, battle ropes and plyo boxes behind a chain-link divider, and a
   glass-fronted studio. Smoked oak floor, warm charcoal walls and soffit, brass fittings, rows of linear lights.
   Everything in it is this room's own: built here, not in the kit.
   Built on js/kit.js, js/forms.js, js/fixtures.js, js/furniture.js and js/kit-commercial.js. After any change
   here run:  node tools/bake.js gym 600 iron
   World: x west to east (60 ft), z from the north wall (0) to the south windows (40 ft). */
(function (host) {
  'use strict';
  var PI = Math.PI;
  var W = 720, L = 480, H = 168;
  var STYLES = ['iron'];
  var WALLS = {
    A: { len: W, o: [0, 0, 0], U: [1, 0, 0], N: [0, 0, 1] },          // the free-weights wall
    B: { len: L, o: [W, 0, 0], U: [0, 0, 1], N: [-1, 0, 0] },         // the east end (u = z)
    C: { len: W, o: [W, 0, L], U: [-1, 0, 0], N: [0, 0, -1] },        // the south windows (u = W - x)
    D: { len: L, o: [0, 0, L], U: [0, 0, -1], N: [1, 0, 0] }          // the west end: entry, retail, lockers (u = L - z)
  };
  var RIG = [150, 630], BAY = 80, RZ = [8, 54], RTOP = 112;            // the rig along x, its bay, its posts (z), its top
  var PLAT = [1, 4];                                                   // the bays with squat racks on platforms
  var CABLE = 3;                                                       // the bay with the cable station
  var MIR = [156, 516, 8, 104];                                        // the mirror on the north wall: x0, x1, y0, y1
  var DB = [262, 406, 182];                                            // the dumbbell rack: x0, x1, its centre line (z)
  var BENCH = [[190, 92], [334, 94], [372, 94], [590, 92]];            // the benches (x, z of the seat end)
  var MX = [200, 280, 360, 440, 520], MZ = [250, 322];                 // the machines: columns and rows
  var CARDIO = [150, 540], CZ = 420;                                   // the cardio row along x, its centre line
  var LANE = [642, 716, 10, 252];                                      // the turf lane: x0, x1, z0, z1
  var STU = [552, 720, 264, 480];                                      // the studio
  var REC = [24, 144, 96];                                             // the reception counter: x0, x1, its back (z)
  var DOOR = [170, 206], LOCK = [390, 426];                            // the entry and the lockers passage on the west wall (z)
  var WIN = [[12, 160], [172, 320], [332, 480], [492, 640], [652, 708]], SILL = 30, WT = 132;   // south windows (u)
  var LINES = [140, 250, 345];
  var DOWN = [];
  for (var dx = RIG[0] + 40; dx < RIG[1]; dx += 80) DOWN.push([dx, 76]);
  MZ.forEach(function (z) { MX.forEach(function (x) { DOWN.push([x, z]); }); });
  for (dx = 180; dx < 540; dx += 60) DOWN.push([dx, 424]);
  DOWN.push([50, 60], [110, 60], [679, 60], [679, 140], [679, 220]);                                         // the linear lights (z)

  function make(K, style) {
    var M = K.M, box = K.box, rbox = K.rbox, tube = K.tube, lathe = K.lathe, plane = K.plane, piece = K.piece, group = K.group, put = K.put, inGroup = K.inGroup, lerp = K.lerp, nest = K.nest;
    var glows = [];
    var glow = function (x, y, z, r, k, tag) { glows.push([x, y, z, r, k, tag || null]); };
    K.reseed(11);
    var post = function (x, z, y0, y1, s) { s = s || 1.5; box(x - s, y0, z - s, x + s, y1, z + s, M.black, 30); };
    var beamX = function (x0, x1, y, z, s) { s = s || 1.5; box(x0, y - s, z - s, x1, y + s, z + s, M.black, 30); };
    var beamZ = function (x, y, z0, z1, s) { s = s || 1.5; box(x - s, y - s, z0, x + s, y + s, z1, M.black, 30); };
    /* a cast-iron plate, its hole on the axis 'x' or 'z' through (x, y, z) */
    function plate(x, y, z, r, th, axis) {
      var F = axis === 'x' ? K.frameOf([x - th / 2, y, z], [0, 1, 0], [1, 0, 0], [0, 0, -1]) : K.frameOf([x, y, z - th / 2], [1, 0, 0], [0, 0, 1], [0, -1, 0]);
      nest(F, function () { lathe(0, 0, [[1.1, 0], [r - .55, 0], [r - .55, th], [1.1, th], [1.1, 0]], 22, M.black, { step: 99 }); lathe(0, 0, [[r - .55, 0], [r - .2, .1], [r, .3], [r, th - .3], [r - .2, th - .1], [r - .55, th], [r - .55, 0]], 22, M.metal, { step: 99 }); });   // black plate, thin bronze rim
    }
    /* an Olympic bar along x, plates on both sleeves */
    function barbell(x0, x1, y, z, plates) {
      K.rodX(x0 + 10, x1 - 10, y, z, .6, M.metal, 8);
      [[x0, x0 + 10, -1], [x1 - 10, x1, 1]].forEach(function (s) {
        K.rodX(s[0], s[1], y, z, 1, M.metal, 10);
        (plates || [8.8, 8.8]).forEach(function (r, i) { plate(s[2] > 0 ? s[0] + 1.6 + i * 2.2 : s[1] - 1.6 - i * 2.2, y, z, r, 2, 'x'); });
      });
    }

    /* ================= the rig ================= */
    function rig() {
      group('furn'); piece('rig', 'none');
      var n = Math.round((RIG[1] - RIG[0]) / BAY);
      for (var i = 0; i <= n; i++) {
        var x = RIG[0] + i * BAY;
        RZ.forEach(function (z) { post(x, z, 0, RTOP); box(x - 4, 0, z - 4, x + 4, .8, z + 4, M.black, 30); });
        beamZ(x, RTOP - 1.5, RZ[0] - 1.5, RZ[1] + 1.5);
        beamZ(x, 8, RZ[0], RZ[1], 1);
        /* holes up the front posts, read as a row of dots */
        for (var y = 14; y < RTOP - 6; y += 4) box(x - .6, y, RZ[1] + 1.5, x + .6, y + 1.2, RZ[1] + 1.56, M.metal, 99, 'z');
      }
      RZ.forEach(function (z) { beamX(RIG[0] - 1.5, RIG[1] + 1.5, RTOP - 1.5, z); });
      /* the hard line of light: one black channel over the whole rig, a strip of light under it */
      box(RIG[0] - 6, RTOP + 12, 24, RIG[1] + 6, RTOP + 16, 40, M.black, 30);
      plane([RIG[0] - 5, RTOP + 11.9, 25], [RIG[1] - RIG[0] + 10, 0, 0], [0, 0, 14], M.led, 30);
      for (var x = RIG[0]; x <= RIG[1]; x += 120) K.rodY(x, 32, RTOP + 16, H, .25, M.metal, 4);
      for (x = RIG[0] + 40; x < RIG[1]; x += 80) glow(x, RTOP + 6, 32, 70, .16);
      for (i = 0; i < n; i++) bay(i, RIG[0] + i * BAY, RIG[0] + (i + 1) * BAY);
    }
    function bay(i, x0, x1) {
      var xm = (x0 + x1) / 2;
      if (PLAT.indexOf(i) >= 0) {
        /* a squat rack: a lifting platform, J-hooks and safety arms on the front posts, a loaded bar */
        piece('platform');
        box(x0 - 6, 0, 0, x1 + 6, 1.4, 112, M.black, 20);
        box(xm - 24, 1.4, 4, xm + 24, 1.6, 108, M.c1, 20);
        piece('rig', 'none');
        [x0, x1].forEach(function (x, s) {
          var sd = s ? -1 : 1;
          box(x + sd * 1.5 - (sd < 0 ? 2.2 : 0), 50, RZ[1] - 1, x + sd * 1.5 + (sd > 0 ? 2.2 : 0), 54, RZ[1] + 4.5, M.metal, 99);
          box(x - 1, 30, RZ[1] + 1.5, x + 1, 32.4, RZ[1] + 22, M.metal, 99);
        });
        barbell(x0 - 8, x1 + 8, 55.6, RZ[1] + 3, [8.8, 8.8, 6]);
        K.rodX(x0, x1, RTOP - 8, RZ[1] + 6, .7, M.metal, 8);
        [x0, x1].forEach(function (x) { box(x - 1.2, RTOP - 9, RZ[1] + 1.5, x + 1.2, RTOP - 7, RZ[1] + 7, M.black, 99); });
        /* chalk bowl on the back posts */
        lathe(x0 + 6, RZ[0] + 4, [[0, 40], [4, 40], [5, 44], [4.6, 44], [3.6, 41], [0, 41]], 14, M.metal, { step: 99 });
        lathe(x0 + 6, RZ[0] + 4, [[0, 41], [3.6, 41], [4, 43], [0, 43]], 14, M.linen, { step: 99 });
      } else if (i === CABLE) {
        /* the cable station: two weight stacks on the back posts, a pulley on a sliding carriage up each front post */
        piece('rig', 'none');
        [x0 + 18, x1 - 18].forEach(function (x) {
          box(x - 7, 0, RZ[0] + 2, x + 7, 4, RZ[0] + 14, M.black, 30);
          for (var k = 0; k < 14; k++) rbox(x - 6, 4.2 + k * 2, RZ[0] + 4, x + 6, 5.8 + k * 2, RZ[0] + 12, .2, M.black, 99);
          [-4.5, 4.5].forEach(function (dx) { K.rodY(x + dx, RZ[0] + 8, 4, 96, .4, M.metal, 6); });
          box(x - 8, 92, RZ[0] + 1, x + 8, 100, RZ[0] + 15, M.sofa, 30);
          K.rodY(x, RZ[0] + 8, 33, 92, .25, M.metal, 4);
        });
        [x0, x1].forEach(function (x, s) {
          var sd = s ? -1 : 1, y = 70;
          box(x + sd * 1.5 - (sd < 0 ? 4 : 0), y - 4, RZ[1] - 2.5, x + sd * 1.5 + (sd > 0 ? 4 : 0), y + 4, RZ[1] + 2.5, M.sofa, 99);
          lathe(x + sd * 6, RZ[1] + 2, [[0, y - 4], [2.6, y - 4], [2.6, y - 2], [0, y - 2]], 14, M.metal, { step: 99 });
          tube(function (t) { return [lerp(x + sd * 6, xm + sd * 6, t), lerp(y - 4, 44, t), RZ[1] + 2 + 18 * Math.sin(PI * t * .5)]; }, .2, 8, 4, M.black);
          K.rodX(xm + sd * 6 - 3, xm + sd * 6 + 3, 44, RZ[1] + 20, .6, M.black, 6);
        });
      } else if (i === 2) {
        /* pull-up bay: a bar at two heights and a pair of gymnastic rings */
        piece('rig', 'none');
        K.rodX(x0, x1, RTOP - 3, RZ[1] + 1, .65, M.metal, 8);
        K.rodX(x0, x1, RTOP - 3, RZ[0] - 1, .65, M.metal, 8);
        [xm - 10, xm + 10].forEach(function (x) {
          tube(function (t) { return [x, lerp(RTOP - 3, 70, t), (RZ[0] + RZ[1]) / 2]; }, .5, 1, 5, M.sofa);
          tube(function (t) { var a = t * 2 * PI; return [x, 66 + 4.4 * Math.cos(a), (RZ[0] + RZ[1]) / 2 + 4.4 * Math.sin(a)]; }, .7, 16, 6, M.wood);
        });
      } else {
        /* plate storage: horns on a spine between the posts, cast-iron plates in stacks */
        piece('rig', 'none');
        var z = (RZ[0] + RZ[1]) / 2;
        beamX(x0, x1, 46, z, 1.2);
        [x0 + 16, x0 + 40, x0 + 64].forEach(function (x, k) {
          [-1, 1].forEach(function (sd) {
            K.rodZ(x, 30 + k % 2 * 18, z, z + sd * 12, 1, M.metal, 8);
            var r = [8.8, 6, 4.4][k], cnt = [4, 5, 6][k];
            for (var p = 0; p < cnt; p++) plate(x, 30 + k % 2 * 18, z + sd * (3 + p * 1.9), r, 1.7, 'z');
          });
          K.rodY(x, z, 0, 46, 1.2, M.black, 8);
        });
        K.rodX(x0, x1, RTOP - 3, RZ[1] + 1, .65, M.metal, 8);
      }
    }
    /* the mirror behind the rig, and a red line along its top and foot */
    function mirror() {
      group('furn'); piece('mirror', 'none');
      inGroup('mirror', function () { K.within(K.wallFrame(WALLS.A), function () { plane([MIR[0], MIR[2], .8], [MIR[1] - MIR[0], 0, 0], [0, MIR[3] - MIR[2], 0], M.mirror, 4); }); });
      [MIR[2] - 1.4, MIR[3]].forEach(function (y) { box(MIR[0] - 2, y, .4, MIR[1] + 2, y + 1.4, 1.2, M.accent, 30); });
      [MIR[0] - 2, MIR[1]].forEach(function (x) { box(x, MIR[2] - 1.4, .4, x + 2, MIR[3] + 1.4, 1.2, M.black, 30); });
    }

    /* ================= free weights ================= */
    /* an adjustable bench: black frame, a red seat and a back raised a little (own frame: the seat end at z = 0) */
    function bench() {
      box(-6, 0, -2, 6, 3, 2, M.black, 30); box(-8, 0, 40, 8, 3, 44, M.black, 30);
      box(-1.6, 3, -1, 1.6, 6, 44, M.black, 30);
      box(-1.4, 6, 4, 1.4, 15, 8, M.black, 30); box(-1.4, 6, 22, 1.4, 15, 25, M.black, 30);
      rbox(-5.5, 15, 0, 5.5, 17.6, 13, 1, M.sofa, 30);
      nest(K.frameOf([0, 16.4, 14], [1, 0, 0], [0, .34, .94], [0, .94, -.34]), function () { rbox(-5.5, 0, -1.3, 5.5, 30, 1.3, 1, M.sofa, 30); box(-1.4, 2, -3.2, 1.4, 26, -1.3, M.black, 30); });
      K.rodX(-7, 7, 3, 42, 1.2, M.sofa, 8);
    }
    function dumbbellRack() {
      piece('dumbbells');
      var x0 = DB[0], x1 = DB[1], z = DB[2];
      [x0, (x0 + x1) / 2, x1].forEach(function (x) { box(x - 1.5, 0, z - 12, x + 1.5, 32, z - 9, M.black, 30); box(x - 1.5, 0, z + 9, x + 1.5, 24, z + 12, M.black, 30); box(x - 1.5, 0, z - 12, x + 1.5, 2.4, z + 12, M.black, 30); });
      [[22, z + 5, 10.5], [32, z - 7, 8]].forEach(function (t, r) {
        box(x0, t[0] - 2, t[1] - 5, x1, t[0], t[1] + 5, M.black, 30);
        box(x0, t[0], t[1] - 5, x1, t[0] + .5, t[1] - 4, M.accent, 30);
        var nPair = 10;
        for (var k = 0; k < nPair; k++) {
          var cx = lerp(x0 + 8, x1 - 8, k / (nPair - 1)), hr = lerp(r ? 2.2 : 3.2, r ? 3 : 4.6, k / (nPair - 1)), hl = lerp(2.6, 4.4, k / (nPair - 1));
          [-1, 1].forEach(function (sd) {
            var zz = t[1] + sd * (2.6 + hl / 2);
            nest(K.frameOf([cx, t[0] + hr, zz - hl / 2], [1, 0, 0], [0, 0, 1], [0, -1, 0]), function () { lathe(0, 0, [[0, 0], [hr, 0], [hr, hl], [0, hl]], 6, M.black, { step: 99 }); });
          });
          K.rodZ(cx, t[0] + hr, t[1] - 2.6, t[1] + 2.6, .55, M.metal, 6);
        }
      });
    }

    /* ================= plate-loaded machines: black frames, red pads (own frame: centred, the user faces +z) ================= */
    function machine(kind) {
      box(-20, 0, -6, 20, 2.4, 50, M.black, 30);
      if (kind === 0) {                               // seated chest press
        box(-2, 2.4, 2, 2, 16, 6, M.black, 30);
        rbox(-8, 16, -2, 8, 19, 14, 1, M.sofa, 30);
        nest(K.frameOf([0, 19, -2], [1, 0, 0], [0, .96, -.26], [0, .26, .96]), function () { rbox(-8, 0, -3, 8, 30, 0, 1, M.sofa, 30); });
        box(-2, 2.4, -6, 2, 64, -2, M.black, 30);
        [-1, 1].forEach(function (sd) {
          tube(function (t) { return [sd * lerp(4, 15, t), lerp(62, 44, t), lerp(-4, 22, t)]; }, 1.2, 6, 6, M.black);
          tube(function (t) { return [sd * 15, 44, lerp(22, 26, t)]; }, .9, 1, 6, M.metal);
          K.rodX(sd > 0 ? 15 : -21, sd > 0 ? 21 : -15, 52, -2, 1, M.metal, 8);
          plate(sd * 18, 52, -2, 8.8, 1.7, 'x');
        });
      } else if (kind === 1) {                        // seated leg press
        rbox(-9, 14, 0, 9, 17, 18, 1, M.sofa, 30);
        nest(K.frameOf([0, 17, 0], [1, 0, 0], [0, .87, -.5], [0, .5, .87]), function () { rbox(-9, 0, -3, 9, 26, 0, 1, M.sofa, 30); });
        box(-3, 2.4, 2, 3, 14, 16, M.black, 30);
        tube(function (t) { return [0, lerp(4, 18, t), lerp(20, 44, t)]; }, 2, 4, 6, M.black);
        nest(K.frameOf([0, 18, 44], [1, 0, 0], [0, .94, .34], [0, -.34, .94]), function () { box(-12, 0, -1, 12, 20, 1, M.black, 30); });
        [-1, 1].forEach(function (sd) { K.rodX(sd > 0 ? 12 : -22, sd > 0 ? 22 : -12, 24, 40, 1, M.metal, 8); plate(sd * 16, 24, 40, 8.8, 1.7, 'x'); plate(sd * 18.4, 24, 40, 8.8, 1.7, 'x'); });
        box(-14, 2.4, 2, -12, 26, 4, M.black, 30); box(12, 2.4, 2, 14, 26, 4, M.black, 30); K.rodX(-14, -10, 24, 3, .9, M.metal, 6); K.rodX(10, 14, 24, 3, .9, M.metal, 6);
      } else {                                        // lat pulldown with plate horns
        rbox(-8, 17, 6, 8, 20, 20, 1, M.sofa, 30);
        box(-2, 2.4, 10, 2, 17, 16, M.black, 30);
        box(-2, 2.4, 40, 2, 84, 44, M.black, 30);
        [-1, 1].forEach(function (sd) {
          tube(function (t) { return [sd * lerp(2, 16, t), lerp(84, 70, t), lerp(42, 8, t)]; }, 1.2, 8, 6, M.black);
          K.rodY(sd * 16, 8, 56, 70, .9, M.metal, 6);
          rbox(sd * 16 - 1.4, 54, 6, sd * 16 + 1.4, 58, 10, .6, M.black, 30);
          K.rodX(sd > 0 ? 2 : -10, sd > 0 ? 10 : -2, 74, 30, 1, M.metal, 8); plate(sd * 6, 74, 30, 8.8, 1.7, 'x');
        });
        K.rodX(-7, 7, 28, 14, 2.4, M.sofa, 10);                      // the thigh pad
        box(-2, 2.4, 14, 2, 28, 16, M.black, 30);
      }
    }

    /* ================= cardio (own frame: centred, the user faces +z, to the windows) ================= */
    function treadmill() {
      box(-15, 0, -36, 15, 7, 34, M.black, 30);
      box(-11, 7, -34, 11, 7.4, 30, M.black, 99);
      box(-11, 7.4, -34, 11, 7.6, 30, M.fabric, 99);
      [-1, 1].forEach(function (sd) {
        box(sd * 13 - 2, 7, -36, sd * 13 + 2, 7.6, 32, M.black, 30);
        tube(function (t) { return [sd * 14, lerp(7, 56, t), lerp(28, 34, t)]; }, 1.2, 4, 6, M.black);
        tube(function (t) { return [sd * 14, lerp(48, 46, t), lerp(34, 12, t)]; }, .7, 4, 6, M.black);
      });
      rbox(-16, 52, 28, 16, 60, 38, 1.4, M.black, 30);
      plane([10, 53.4, 28.1], [-20, 0, 0], [0, 5.4, -1.4], M.screen, 30);
      box(-14.5, 7, 30, 14.5, 9, 35, M.accent, 30);
    }
    function crossTrainer() {
      box(-9, 0, -28, 9, 3, 30, M.black, 30);
      rbox(-11, 0, 18, 11, 26, 34, 3, M.black, 30);
      box(-11.2, 10, 22, 11.2, 12, 30, M.accent, 30);
      [-1, 1].forEach(function (sd) {
        box(sd * 6 - 3, 6, -14 + sd * 6, sd * 6 + 3, 8, 2 + sd * 6, M.black, 30);
        tube(function (t) { return [sd * 8, lerp(6, 62, t), lerp(-2 + sd * 6, 18, t)]; }, .8, 6, 6, M.metal);
        tube(function (t) { return [sd * 8, lerp(62, 66, t), lerp(18, 14, t)]; }, .9, 2, 6, M.black);
      });
      K.rodY(0, 30, 26, 52, 1.4, M.black, 8);
      rbox(-7, 52, 26, 7, 58, 32, 1, M.black, 30);
      plane([5, 53, 25.9], [-10, 0, 0], [0, 4, 0], M.screen, 30);
    }
    function bike() {
      box(-8, 0, -16, 8, 2, 30, M.black, 30);
      rbox(-4, 2, 4, 4, 24, 26, 3, M.black, 30);
      box(-4.2, 10, 10, 4.2, 12, 24, M.accent, 30);
      tube(function (t) { return [0, lerp(18, 32, t), lerp(-2, -8, t)]; }, 1.2, 3, 6, M.black);
      rbox(-5, 32, -14, 5, 35, -2, 1.4, M.sofa, 30);
      tube(function (t) { return [0, lerp(22, 46, t), lerp(22, 24, t)]; }, 1.2, 3, 6, M.black);
      tube(function (t) { var a = (t - .5) * PI; return [9 * Math.sin(a), 46, 24 + 3 * Math.cos(a)]; }, .7, 6, 6, M.metal);
      rbox(-5, 46, 22, 5, 52, 26, 1, M.black, 30);
      [-1, 1].forEach(function (sd) { box(sd * 6 - 1, 10, 12, sd * 6 + 1, 12, 16, M.metal, 30); });
    }

    /* ================= the reception and juice counter ================= */
    function stool() {
      for (var k = 0; k < 3; k++) (function (a) { tube(function (t) { return [lerp(1, 7.4, t) * Math.cos(a), lerp(29, 0, t), lerp(1, 7.4, t) * Math.sin(a)]; }, .65, 1, 6, M.black); })(PI / 2 + k * 2 * PI / 3);
      tube(function (t) { var a = t * 2 * PI; return [5.6 * Math.cos(a), 9, 5.6 * Math.sin(a)]; }, .45, 18, 5, M.metal);
      lathe(0, 0, [[0, 29], [7.2, 29], [7.6, 30], [7.6, 31.6], [7, 32.2], [0, 32.4]], 20, M.sofa, { step: 99 });
    }
    function reception() {
      var len = REC[1] - REC[0];
      K.counter(len, { h: 42, d: 26, m: M.stone, topM: M.stone, front: 'flute', over: 2, topTh: 2.2, toe: true });
      piece('counter-things', 'none');
      K.rodX(0, len, 4.6, 26.4, .35, M.metal, 6);                                                       // a bronze line at its foot
      var k;
      rbox(len - 30, 42, 6, len - 14, 42.5, 16, .3, M.black, 30);
      rbox(len - 28, 42.5, 10, len - 16, 50, 10.8, .3, M.black, 30); plane([len - 16.5, 43.2, 10.82], [-11, 0, 0], [0, 6.2, 0], M.screen, 30);
      for (k = 0; k < 4; k++) { lathe(20 + k * 4.2, 14, [[0, 42], [1.4, 42], [1.6, 48], [1.2, 49], [0, 49]], 10, k % 2 ? M.feature : M.accent, { step: 99 }); }
      K.orb(52, 44, 12, 3.6, M.cane, 12, .6);
    }
    /* the juice counter on the north wall behind (wall A axes) */
    function juiceBar(u0, u1) {
      piece('back-counter', 'none');
      box(u0, 0, 0, u1, 4, 22, M.black, 30, 'z');
      box(u0, 4, 0, u1, 34.4, 23, M.black, 12, 'z');
      for (var u = u0; u < u1 - 1; u += (u1 - u0) / 5) box(u + .2, 6, 23, u + (u1 - u0) / 5 - .2, 33.6, 23.3, M.stone, 30);
      rbox(u0 - 1, 34.4, 0, u1 + 1, 36, 24, .3, M.black, 30);
      [u0 + 16, u0 + 30].forEach(function (u) { rbox(u - 4, 36, 6, u + 4, 42, 14, 1, M.black, 30); inGroup('clear', function () { lathe(u, 10, [[2.4, 42], [3.4, 52], [0, 52.4]], 12, M.clear, { step: 99 }); }); });
      for (var i = 0; i < 3; i++) { lathe(u0 + 50 + i * 12, 12, [[0, 36], [4.6, 36], [5, 39], [0, 38.6]], 16, M.linen, { step: 99 }); for (var k = 0; k < 4; k++) K.orb(u0 + 48 + i * 12 + (k % 2) * 3, 39.6 + Math.floor(k / 2) * 1.6, 11 + (k % 2) * 2, 1.6, [M.accent, M.feature, M.leaf][i], 8); }
      /* shelves above with tubs, and the logo plate */
      [56, 70].forEach(function (y) { box(u0 + 4, y, 0, u0 + 70, y + 1.4, 10, M.metal, 30, 'z'); for (var u = u0 + 8; u < u0 + 66; u += 7) lathe(u, 5, [[0, y + 1.4], [2.8, y + 1.4], [3, y + 8.4], [0, y + 8.6]], 12, (u + y) % 3 ? M.black : M.linen, { step: 99 }); });
      lathe(u0 + 104, .1, [[0, 0], [16, 0], [16, 1.2], [0, 1.4]], 40, M.metal, { step: 99 });
    }

    /* ================= the turf lane and the studio ================= */
    function lane() {
      piece('lane', 'none');
      var x0 = LANE[0], x1 = LANE[1], z0 = LANE[2], z1 = LANE[3];
      box(x0, 0, z0, x1, .7, z1, M.leaf, 20);
      for (var z = z0 + 36; z < z1; z += 36) box(x0 + 2, .7, z - .7, x1 - 2, .8, z + .7, M.linen, 30);
      [x0 + 2, x1 - 2].forEach(function (x) { box(x - .7, .7, z0, x + .7, .8, z1, M.linen, 30); });
      /* the chain-link divider on the lane's west side: a black frame and wire in a diamond mesh */
      var cx = x0 - 4, cz0 = 110, cz1 = z1, top = 84;
      K.rodY(cx, cz0, 0, top, 1, M.black, 8); K.rodY(cx, cz1, 0, top, 1, M.black, 8); K.rodY(cx, (cz0 + cz1) / 2, 0, top, 1, M.black, 8);
      K.rodZ(cx, top, cz0, cz1, .8, M.black, 8); K.rodZ(cx, 4, cz0, cz1, .8, M.black, 8);
      var p = 5;
      for (var s = -top; s < cz1 - cz0; s += p) {
        [1, -1].forEach(function (dir) {
          var za = cz0 + s, ya = dir > 0 ? 4 : top;
          var t0 = Math.max(0, -s), t1 = Math.min(top - 4, cz1 - cz0 - s);
          if (t1 <= t0) return;
          tube(function (t) { var q = lerp(t0, t1, t); return [cx, dir > 0 ? 4 + q : top - q, za + q]; }, .09, 1, 3, M.metal);
        });
      }
      /* the sled with plates, kettlebells in a row, battle ropes, three plyo boxes */
      piece('sled', 'none');
      var sx = (x0 + x1) / 2, sz = z0 + 40;
      [-8, 8].forEach(function (dx) { tube(function (t) { return [sx + dx, t < .2 ? lerp(5, 1, t / .2) : 1, lerp(sz - 18, sz + 18, t)]; }, 1, 6, 6, M.black); });
      box(sx - 9, 1, sz - 10, sx + 9, 3, sz + 10, M.black, 30);
      K.rodY(sx, sz, 3, 24, 1.1, M.black, 8);
      for (var k = 0; k < 3; k++) { lathe(sx, sz, [[1.4, 4 + k * 2], [8.8, 4 + k * 2], [8.8, 5.8 + k * 2], [1.4, 5.8 + k * 2]], 22, M.black, { step: 99 }); }
      K.rodX(sx - 9, sx + 9, 30, sz - 18, .8, M.black, 6); [-8, 8].forEach(function (dx) { tube(function (t) { return [sx + dx, lerp(1, 30, t), lerp(sz - 10, sz - 18, t)]; }, .8, 2, 6, M.black); });
      for (k = 0; k < 6; k++) {
        var kz = z0 + 92 + k * 9, r = 3 + k * .4;
        K.orb(x1 - 8, r * 1.05, kz, r, M.black, 12, .9);
        tube(function (t) { var a = t * PI; return [x1 - 8, r * 1.9 + r * .9 * Math.sin(a), kz + r * .8 * Math.cos(a)]; }, .55, 8, 6, M.black);
      }
      K.rodY(sx, z1 - 6, 0, 14, 2, M.black, 10);
      [-1, 1].forEach(function (sd) { tube(function (t) { var z = lerp(z1 - 8, z0 + 110, t); return [sx + sd * (2 + 7 * t) + sd * 3 * Math.sin(t * PI * 5), 1.3, z]; }, 1.1, 40, 6, M.black); });
      piece('plyo', 'none');
      [[x0 + 10, 30, 24], [x0 + 10, 20, 20], [x0 + 10, 12, 16]].forEach(function (b, k) { var bz = z0 + 150 + k * 30; rbox(b[0], 0, bz, b[0] + b[2], b[1], bz + b[2], 1.2, k === 1 ? M.accent : M.black, 30); });
    }
    function studio() {
      group('furn'); piece('studio');
      var x0 = STU[0], x1 = STU[1], z0 = STU[2], z1 = STU[3];
      box(x0 - 3, 0, z0, x0, H, z1, M.paint, 12);
      K.glassFront(x0, x1, z0, H - 8, { kind: 'band', door: [x0 + 8, x0 + 44], H: H, m: M.black, swing: 60 });
      box(x0 - 3, H - 8, z0 - 1.5, x1, H, z0 + 1.5, M.black, 20);
      piece('studio-things', 'none');
      box(x0, 0, z0 + 2, x1 - 2, .6, z1 - 2, M.wood, 20);
      for (var k = 0; k < 6; k++) { var mx = x0 + 30 + (k % 3) * 44, mz = z0 + 50 + Math.floor(k / 3) * 90; rbox(mx - 12, .6, mz - 34, mx + 12, 1.2, mz + 34, .3, k % 2 ? M.accent : M.black, 30); }
      for (k = 0; k < 5; k++) rbox(x1 - 30, .6 + k * 4.2, z1 - 70, x1 - 4, 4.6 + k * 4.2, z1 - 20, .8, M.black, 30);
      K.orb(x1 - 50, 13, z1 - 30, 12.5, M.accent, 18);
      rbox(x1 - 16, 0, z0 + 20, x1 - 4, 40, z0 + 32, 1, M.black, 30);
      box(x1 - 1.2, 10, z0 + 60, x1, 96, z1 - 90, M.screen, 20);
    }

    /* ================= walls ================= */
    function windows(o) {
      WIN.forEach(function (w) {
        var u0 = w[0], u1 = w[1], f = 2;
        plane([u0, SILL, .12], [u1 - u0, 0, 0], [0, WT - SILL, 0], M.daylight, 5);
        [[u0 - f, SILL - f, u1 + f, SILL], [u0 - f, WT, u1 + f, WT + f], [u0 - f, SILL, u0, WT], [u1, SILL, u1 + f, WT]].forEach(function (q) { box(q[0], q[1], 0, q[2], q[3], 2.4, M.black, 6, 'z'); });
        for (var u = u0 + 37; u < u1 - 10; u += 37) box(u - 1, SILL, 0, u + 1, WT, 2.4, M.black, 6, 'z');
        rbox(u0 - 4, SILL - f - 1.4, 0, u1 + 4, SILL - f, 5, .3, M.metal, 12);
        K.blind(u0, u1, WT + 6, 100, 'roller', { m: M.fabric, tubeM: M.black });
      });
    }
    /* the wall of chalk marks: loose white strokes and circles (wall D axes) */
    function chalk(u0, u1, y0, y1) {
      for (var k = 0; k < 46; k++) {
        var cu = lerp(u0 + 10, u1 - 10, K.rnd()), cy = lerp(y0 + 8, y1 - 8, K.rnd()), kind = Math.floor(K.rnd() * 4), sz = 4 + K.rnd() * 9, a = K.rnd() * PI;
        if (kind === 0) tube(function (t) { return [cu + sz * Math.cos(a) * (t - .5) * 2, cy + sz * Math.sin(a) * (t - .5) * 2, .2]; }, .35, 1, 3, M.paint);
        else if (kind === 1) tube(function (t) { var b = t * 2 * PI * .92; return [cu + sz * .6 * Math.cos(b), cy + sz * .6 * Math.sin(b), .2]; }, .3, 14, 3, M.paint);
        else if (kind === 2) { for (var j = 0; j < 4; j++) (function (j) { tube(function (t) { return [cu - 4 + j * 2.4, cy - 4 + 8 * t, .2]; }, .3, 1, 3, M.paint); })(j); tube(function (t) { return [cu - 5 + 11 * t, cy + 3 - 6 * t, .2]; }, .3, 1, 3, M.paint); }
        else tube(function (t) { return [cu - sz + 2 * sz * t, cy + 2 * Math.sin(t * PI * 3), .2]; }, .3, 8, 3, M.paint);
      }
    }
    /* a black steel door in a black frame, a vision strip and a steel pull (wall axes) */
    function steelDoor(u0, u1, h) {
      [[u0 - 3, 0, u0, h + 3], [u1, 0, u1 + 3, h + 3], [u0, h, u1, h + 3]].forEach(function (q) { box(q[0], q[1], 0, q[2], q[3], 2.4, M.black, 30, 'z'); });
      box(u0 + .2, 0, 0, u1 - .2, h - .2, 1.6, M.black, 12, 'z');
      inGroup('clear', function () { plane([u0 + 6, 46, 1.62], [5, 0, 0], [0, 30, 0], M.clear, 30); });
      K.rodY(u1 - 5, 2.6, 30, 56, .55, M.metal, 8);
      [34, 52].forEach(function (y) { tube(function (t) { return [u1 - 5, y, 1.6 + t]; }, .4, 1, 5, M.metal); });
      box(u0 + .2, 0, 1.6, u1 - .2, 8, 1.8, M.metal, 30, 'z');
    }
    var D = {
      A: function () {
        juiceBar(6, 150);
        /* over the rig, from the mirror's head to the soffit: fluted walnut, lit from a cove at the top */
        piece('fluted-wall', 'none');
        box(150, 106, 0, 640, 108, 2.6, M.metal, 30, 'z');
        for (var fu = 152; fu < 638; fu += 3) rbox(fu, 108, 0, fu + 2.5, H - 8, 2, 1, M.wood, 12);
        for (fu = MIR[1] + 4; fu < 638; fu += 3) rbox(fu, 0, 0, fu + 2.5, 106, 2, 1, M.wood, 12);   // and down beside the mirror
        box(146, H - 8, 0, 644, H - 6, 7, M.paint, 12, 'z');
        plane([148, H - 8.05, 2.2], [494, 0, 0], [0, 0, 4], M.led, 20);
      },
      B: function () {},
      C: function () { windows(); },
      D: function () {
        var u = function (z) { return L - z; };
        steelDoor(u(DOOR[1]), u(DOOR[0]), 86);
        steelDoor(u(LOCK[1]), u(LOCK[0]), 86);
        box(u(LOCK[1]) + 6, 90, 0, u(LOCK[0]) - 6, 96, .8, M.accent, 30, 'z');
        /* the retail rail: tees on hangers, tubs on a shelf above */
        var r0 = u(330), r1 = u(232);
        K.rodX(r0, r1, 62, 10, .6, M.metal, 8); [r0, r1].forEach(function (x) { tube(function (t) { return [x, 62, 10 * t]; }, .5, 1, 5, M.metal); });
        for (var x = r0 + 5; x < r1 - 4; x += 5.2) { tube(function (t) { var a = t * PI; return [x, 61 + 1.2 * Math.sin(a), 10 - 1.4 * Math.cos(a)]; }, .15, 4, 3, M.metal); rbox(x - 1, 34, 2, x + 1, 60, 18, .6, Math.floor(x) % 3 ? M.black : M.accent, 99); }
        box(r0, 74, 0, r1, 75.4, 12, M.metal, 30, 'z');
        for (x = r0 + 5; x < r1 - 4; x += 8) lathe(x, 6, [[0, 75.4], [3.2, 75.4], [3.4, 84], [0, 84.2]], 12, Math.floor(x) % 2 ? M.black : M.linen, { step: 99 });
        chalk(u(380), u(220), 96, 150);
        /* by the reception: oak shelves of rolled towels over an oxblood leather bench */
        piece('towels', 'none');
        var t0 = u(166), t1 = u(122);
        rbox(t0, 0, 0, t1, 3, 15, .3, M.black, 30); rbox(t0, 3, 0, t1, 15, 16, .6, M.wood, 30); rbox(t0 + .5, 15, .5, t1 - .5, 18.5, 16.5, 1.4, M.sofa, 12);
        [44, 60, 76].forEach(function (y) {
          rbox(t0, y, 0, t1, y + 1.2, 11, .2, M.wood, 30);
          for (var x = t0 + 3.4; x < t1 - 3; x += 6.6) { K.rodZ(x, y + 4, 1, 10, 2.8, M.linen, 12); K.rodZ(x + 3.3, y + 9.6, 1, 10, 2.8, (Math.round(x) % 3) ? M.linen : M.fabric, 12); }
        });
        [t0, t1 - 1.2].forEach(function (x) { box(x, 40, 0, x + 1.2, 86, 11, M.wood, 30); });
      }
    };
    K.walls(spec, function (k) { piece('wall', 'none'); D[k](); }, { skirt: {}, step: 8 });

    /* ================= floor and furniture ================= */
    K.floor(W, L, 8);
    group('furn');
    rig();
    mirror();
    group('furn');
    BENCH.forEach(function (b) { piece('bench'); put(b[0], b[1], 0, 1, bench); });
    dumbbellRack();
    MZ.forEach(function (z, r) { MX.forEach(function (x, c) { piece('machine'); put(x, r ? z - 22 : z + 8, 0, r ? 1 : -1, function () { machine((c + r * 2) % 3); }); }); });
    /* the cardio row: six treadmills, three cross-trainers, three bikes, facing the windows */
    var row = [], kinds = [['t', 34], ['t', 34], ['t', 34], ['t', 34], ['t', 34], ['t', 34], ['c', 26], ['c', 26], ['c', 26], ['b', 20], ['b', 20], ['b', 20]];
    var gap = (CARDIO[1] - CARDIO[0] - kinds.reduce(function (s, k) { return s + k[1]; }, 0)) / (kinds.length - 1), cx = CARDIO[0];
    kinds.forEach(function (k) { piece('cardio'); var x = cx + k[1] / 2; put(x, CZ, 0, 1, k[0] === 't' ? treadmill : k[0] === 'c' ? crossTrainer : bike); cx += k[1] + gap; });
    piece('reception');
    put(REC[0], REC[2], 0, 1, reception);
    [40, 70, 100, 130].forEach(function (x) { piece('stool', 'round'); put(x, REC[2] + 40, 0, 1, stool); });
    lane();
    studio();
    /* lamps at people height: brass sconces down the west wall and along the turf lane, brass pendants over the counter */
    piece('sconces', 'none');
    var LAMPS = [];
    [[0, 140, 1], [0, 226, 1], [0, 346, 1], [W, 70, -1], [W, 160, -1], [W, 240, -1]].forEach(function (q) {
      var x = q[0], z = q[1], n = q[2], xc = x + n * 5.4;
      box(Math.min(x, x + n * 1.2), 60, z - 2.6, Math.max(x, x + n * 1.2), 72, z + 2.6, M.metal, 30);
      K.rodX(Math.min(x + n * 1.2, xc), Math.max(x + n * 1.2, xc), 66, z, .35, M.metal, 6);
      lathe(xc, z, [[3.4, 62], [4, 71], [3.8, 71.2], [3.2, 62.2]], 32, M.shade, { step: 99 });
      lathe(xc, z, [[3.44, 61.8], [3.44, 62.4]], 32, M.metal, { step: 99 });
      glow(xc, 66, z, 26, .14); LAMPS.push([xc, 66, z]);
    });
    piece('pendants', 'none');
    [50, 90, 130].forEach(function (x) {
      var y = 84, z = 112;
      K.rodY(x, z, y + 9, H, .15, M.metal, 4);
      lathe(x, z, [[0, y + 9], [1.4, y + 9], [8, y + .4], [7.6, y], [.8, y + 8.4]], 40, M.metal, { step: 99 });
      lathe(x, z, [[0, y + 1], [6.4, y + .3], [0, y]], 20, M.shade, { step: 99 });
      glow(x, y - 4, z, 34, .12); LAMPS.push([x, y - 2, z]);
    });
    K.leafFine = true;
    piece('plant', 'round'); K.bush(18, 220, 0, 8.5, 17, 48, 34, 50, M.black);
    K.leafFine = false;

    /* ================= the soffit and the linear lights ================= */
    group('furn'); piece('ceiling', 'none');
    K.flatCeiling(W, L, H, DOWN, [], { step: 24 });
    group('furn'); piece('light', 'none');
    LINES.forEach(function (z) {
      [[RIG[0], 400], [404, W - 20]].forEach(function (s) {
        box(s[0], H - 26, z - 2, s[1], H - 22, z + 2, M.black, 30);
        plane([s[0] + 1, H - 26.1, z - 1.6], [s[1] - s[0] - 2, 0, 0], [0, 0, 3.2], M.led, 30);
        [s[0] + 10, s[1] - 10].forEach(function (x) { K.rodY(x, z, H - 22, H, .2, M.metal, 4); });
        for (var x = s[0] + 40; x < s[1]; x += 90) glow(x, H - 30, z, 70, .07);
      });
    });
    /* over the reception: three short bars across */
    [30, 70, 110].forEach(function (x) { box(x - 2, H - 40, 40, x + 2, H - 36, 140, M.black, 30); plane([x - 1.6, H - 40.1, 41], [3.2, 0, 0], [0, 0, 98], M.led, 30); K.rodY(x, 90, H - 36, H, .2, M.metal, 4); glow(x, H - 44, 90, 50, .06); });
    /* in the studio: a ring of light */
    lathe((STU[0] + STU[1]) / 2, (STU[2] + STU[3]) / 2, [[50, H - 30], [54, H - 30], [54, H - 28], [50, H - 28]], 40, M.led, { step: 99 });
    glow((STU[0] + STU[1]) / 2, H - 40, (STU[2] + STU[3]) / 2, 80, .08);
    DOWN.forEach(function (p) { glows.push([p[0], H - .5, p[1], 5, .3, 'ceil']); });
    /* the finish (js/view.js, as in the home rooms): each lamp a spot, contact shade under what stands on the floor, the big blocks for occlusion */
    var SP = [], LN = [], BL = [], BX = [];
    var spot = function (x, y, z, k, co, ci) { SP.push([x, y, z, k, co === undefined ? .6 : co, ci === undefined ? .88 : ci, 0]); };
    var line = function (a, b, k) { LN.push(a.concat(b, [k])); };
    var foot = function (x, z, r, k) { BL.push([x, z, r, k || .35]); };
    DOWN.forEach(function (p) { spot(p[0], H - 1, p[1], 1300); });
    LAMPS.forEach(function (p) { spot(p[0], p[1], p[2], 480, .5, .8); });
    line([150, H - 9, 4], [640, H - 9, 4], 14);
    LINES.forEach(function (z) { line([RIG[0], H - 30, z], [W - 20, H - 30, z], 18); });
    BENCH.forEach(function (b) { foot(b[0], b[1] + 20, 12); });
    MZ.forEach(function (z, r) { MX.forEach(function (x) { foot(x, r ? z - 2 : z - 12, 22, .4); }); });
    [40, 70, 100, 130].forEach(function (x) { foot(x, REC[2] + 40, 7); });
    BX.push([[REC[0], 0, REC[2]], [REC[1], 42, REC[2] + 26]], [[DB[0], 0, DB[2] - 14], [DB[1], 34, DB[2] + 14]], [[CARDIO[0], 0, CZ - 36], [CARDIO[1], 10, CZ + 34]]);
    return { rug: [W / 2, L / 2, W / 2, L / 2], glows: glows, mirror: MIRROR,
      finish: { sun: .6, sunDir: [.25, -.5, -1], ao: .55, lamp: .42, soft: 220, boxes: BX, casters: [], lines: LN, blobs: BL, spots: SP } };
  }

  var MIRROR = { p: [(MIR[0] + MIR[1]) / 2, 56, .8], n: [0, 0, 1], gap: 6, wall: 'A', pts: [[MIR[0], MIR[2], .8], [MIR[1], MIR[2], .8], [MIR[0], MIR[3], .8], [MIR[1], MIR[3], .8], [(MIR[0] + MIR[1]) / 2, 56, .8]] };
  var spec = {
    id: 'gym', name: 'Gym', WALLS: WALLS, size: [W, L], H: H, Hc: H, make: make, styles: STYLES,
    openings: WIN.map(function (w) { return { wall: 'C', u: w, kind: 'window', y: [SILL, WT], cols: 3 }; }).concat([
      { wall: 'D', u: [L - DOOR[1], L - DOOR[0]], kind: 'door' }, { wall: 'D', u: [L - LOCK[1], L - LOCK[0]], kind: 'door' }]),
    skirt: {},
    through: ['sheer', 'daylight', 'frost'],
    emit: { daylight: [1.6, 1.7, 1.9] },
    softboxes: [
      [[.6, .6, .62], [8, SILL, L - 8], [W - 16, 0, 0], [0, 100 - SILL, 0], [0, 0, -1]],
      [[.9, .86, .78], [12, SILL + 2, L - 7], [W - 24, 0, 0], [0, 62, 0], [.25, -.36, -.9], 80],   // low sun past the blinds onto the cardio row
      [[.03, .03, .032], [60, H - 4, 60], [W - 120, 0, 0], [0, 0, L - 120], [0, -1, 0]]
    ],
    view: {
      exposure: 1.5, balance: [1.0, .99, .975],
      start: { yaw: 200, pitch: 40, mode: 'in' }, eye: 52, centre: [W / 2, 40, L / 2],
      entry: [390, 250], look: [390, 60, 0],
      env: [W / 2, 70, L / 2], rug: [W / 2, L / 2, W / 2, L / 2],
      mirror: MIRROR,
      glows: []
    }
  };

  /* the page's controls (js/configurator.js). One design: `single` hides the theme and part-by-part lists */
  spec.ui = {
    tab: 'Gym', title: 'Gym', single: true,
    blurb: 'A 40 by 60 ft gym finished as one design, a members\' club: one black steel rig 40 ft long with squat racks, pull-up bars, plate storage and a cable station against a bronze-tinted mirror, under a wall of fluted walnut lit from a cove, black plate-loaded machines with cognac leather pads, a cardio row at the windows, a forest-green turf lane lit by brass sconces, a glass-fronted studio, and a fluted dark stone reception under brass pendants with walnut towel shelves over a leather bench, on smoked oak.',
    strip: [['floor', 1.2], ['paint', 1], ['fittings', .8], ['accent', .8], ['seats', .6]],
    parts: [
      { id: 'paint', name: 'Walls', note: 'Warm charcoal walls and soffit', opts: [['charcoal', 'Warm charcoal', '#2b2724', { paint: '#2b2724' }]] },
      { id: 'floor', name: 'Floor', note: 'Smoked oak planks', opts: [['oak', 'Smoked oak', ['#261b13', '#1f160f'], { floor: '#261b13', floorB: '#1f160f', floorKind: 1 }]] },
      { id: 'fittings', name: 'Brass', note: 'Brushed brass: the bars, the mesh, the rails, the lamps', opts: [['brass', 'Brushed brass', '#a8874e', { metal: [.58, .43, .22], rough: 1.0 }]] },
      { id: 'accent', name: 'Oxblood', note: 'The trims, the plyo boxes and the mirror lines', opts: [['red', 'Oxblood', '#260a0c', { accent: '#260a0c' }]] },
      { id: 'seats', name: 'Pads', note: 'The pads on the machines and the benches', opts: [['cognac', 'Cognac leather', '#2a1208', { sofa: '#2a1208', sheen: .6, gloss: .45 }]] },
      { id: 'stone', name: 'Stone', note: 'The fluted reception front and top', opts: [['dark', 'Dark veined stone', ['#1f1d1c', '#6a5640'], { stone: '#1f1d1c', vein: '#6a5640' }]] },
      { id: 'wood', name: 'Walnut', note: 'The fluted feature wall, the platform inserts, the towel shelves and the studio floor', opts: [['walnut', 'Walnut', '#5a3c28', { wood: '#5a3c28', woodGrain: .55 }]] },
      { id: 'light', name: 'Lamp light', note: 'Warm white', opts: [['warm', 'Warm white', '#f3e3c8', { light: 'warm' }]] }
    ],
    looks: [
      { id: 'iron', name: 'Iron club', line: 'A members\' club gym: one 40 ft black steel rig before a bronze mirror under a lit wall of fluted walnut, cognac leather pads, brass, brass sconces and pendants, fluted dark stone, smoked oak',
        set: { paint: 'charcoal', floor: 'oak', fittings: 'brass', accent: 'red', seats: 'cognac', stone: 'dark', wood: 'walnut', light: 'warm' },
        extra: { trim: '#2a2b2e', linen: '#d9d6cf', fabric: '#2a2b2e', joinery: '#1d1e21', feature: '#7a5a34', cane: '#c79a4d', ceramic: '#9aa0a6', pot: '#2a2b2e', sanitary: '#e9e7e2',
          stone: '#1f1d1c', vein: '#6a5640', mirror: '#9a7c58', black: '#0b0b0c', leaf: '#0f2219', c1: '#2e2018', art: ['#232427', '#d2232a', '#8e9399'], mix: [1.2, 1.25],
          night: { day: .04, lamps: 2.4, exposure: 1.15 }, exposure: 1, dayExposure: 1.8 } }
    ]
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = spec;
  else { host.Rooms = host.Rooms || {}; host.Rooms.gym = spec; }
})(this);
