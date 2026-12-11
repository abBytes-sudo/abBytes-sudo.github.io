/* Office reception: 18 ft by 24 ft with an 11 ft ceiling, the front of an office floor, behind a glass front on a
   4 ft strip of lift lobby (so the model is 18 ft by 28 ft). The logo wall at the far (north) end with the
   reception desk 4 ft in front of it; the waiting lounge down the west wall; the glass door into the workspace,
   its card reader and a water and coffee point down the east wall; two lifts across the lobby.
   Three themes, each with its own desk, seating, lights, logo wall and ceiling:
     Stone monolith  a 13 ft desk cut as one block of dark green stone, riven and honed, floating on a line of
                     light before a lit wall of fluted fumed oak, warm umber plaster, brass lamps at people height,
                     a shaft of daylight from a slot window;
     Timber ribbon   ribbed oak up the logo wall and over a vault of oak fins from the door to the desk, a curved
                     desk faced in the same ribs, a curved bouclé sofa;
     Glass block     a floor-to-ceiling curved wall of glowing glass blocks wrapping the desk, a solid desk
                     of fluted walnut under white marble, tobacco leather cantilever chairs, bronze.
   Every piece of furniture here is built in this file. A slot on each logo wall takes the buyer's logo.
   Built on js/kit.js, js/forms.js, js/fixtures.js, js/furniture.js and js/kit-commercial.js. After any change
   here run:  node tools/overlap.js reception, then  node tools/bake.js reception <samples> <theme>
   World: x west to east 0..216, z from the logo wall 0..336 (the glass front at 288). */
(function (host) {
  'use strict';
  var PI = Math.PI;
  var W = 216, L = 336, RL = 288, H = 132;

  var WALLS = {
    A: { len: W, o: [0, 0, 0], U: [1, 0, 0], N: [0, 0, 1] },          // the logo wall
    B: { len: L, o: [W, 0, 0], U: [0, 0, 1], N: [-1, 0, 0] },         // the workspace door and the coffee point (u = z)
    C: { len: W, o: [W, 0, L], U: [-1, 0, 0], N: [0, 0, -1] },        // the lifts, across the lobby (u = W - x)
    D: { len: L, o: [0, 0, L], U: [0, 0, -1], N: [1, 0, 0] }          // the lounge (u = L - z)
  };
  var STYLES = ['stone', 'ribbon', 'glassblock'];
  var DX0 = 54, DX1 = 162, DZ0 = 48, DZ1 = 84, DXC = 108;             // the desk: its run in x, its staff and visitor faces
  var DOOR = [84, 132];                                               // the double door in the glass front, in x
  var WSD = [118, 166];                                               // the workspace door on wall B, in z
  var NICHE = [206, 278];                                             // the water and coffee point on wall B, in z
  var LZ = 166;                                                       // the middle of the lounge, in z
  var LIFTS = [[36, 84], [132, 180]];                                 // the lift doors on wall C, in u
  var WINW = [298, 326], WSILL = 14, WHEAD = 98;                      // a tall slot window on wall D by the logo wall (u), its sill and head
  var current = STYLES[0];

  function make(K, style) {
    var M = K.M, box = K.box, rbox = K.rbox, tube = K.tube, lathe = K.lathe, plane = K.plane, surf = K.surf, piece = K.piece, group = K.group,
      put = K.put, inGroup = K.inGroup, lerp = K.lerp, range = K.range;
    var glows = [];
    var glow = function (x, y, z, r, k, tag) { glows.push([x, y, z, r, k, tag || null]); };
    var def = function (v, d) { return v === undefined ? d : v; };
    current = STYLES.indexOf(style) < 0 ? STYLES[0] : style;
    DX0 = current === 'stone' ? 30 : 54; DX1 = current === 'stone' ? 186 : 162;     // the stone block is 13 ft long
    K.finer();                                                        // chamfered edges, round things at 32 sides
    /* the finish (js/view.js, as in the home rooms): each lamp a spot, each strip a line, contact shade under
       what stands on the floor, the big blocks for occlusion */
    var SP = [], LN = [], BL = [], BX = [];
    var spot = function (x, y, z, k, co, ci) { SP.push([x, y, z, k, co === undefined ? .6 : co, ci === undefined ? .88 : ci, 0]); };
    var line = function (a, b, k) { LN.push(a.concat(b, [k])); };
    var foot = function (x, z, r, k) { BL.push([x, z, r, k || .35]); };

    /* ================= parts every theme has, in its own finish ================= */

    /* a staff chair behind the desk, built facing +z with the seat's middle at the origin: a five-star base,
       a gas column, a seat, and a back whose shape belongs to the theme ('high' leather, 'shell' oak, 'ring' chrome) */
    function staffChair(o) {
      var m = def(o.m, M.sofa), fm = def(o.frameM, M.black);
      for (var k = 0; k < 5; k++) {
        var a = k * 2 * PI / 5 + .3, cx = Math.cos(a), cz = Math.sin(a);
        tube(function (s) { return [cx * 12 * s, 3.2 - .8 * s, cz * 12 * s]; }, .55, 2, 6, fm);
        K.orb(cx * 12, 1.2, cz * 12, 1.2, M.black, 8);
      }
      K.rodY(0, 0, 3, 16, 1.1, fm, 8);
      rbox(-9.5, 16, -9, 9.5, 19, 9.5, 1.4, m, 6);
      if (o.back === 'high') {
        rbox(-9, 21, -12, 9, 40, -9, 1.6, m, 6, function (p) { return [p[0], p[1], p[2] - .08 * (p[1] - 21)]; });
        rbox(-1.4, 16.5, -11.5, 1.4, 22, -9.4, .4, fm, 6);
        [-1, 1].forEach(function (sd) { rbox(sd * 9.2 - 1, 19, -6, sd * 9.2 + 1, 26, 6, .5, fm, 6); });
      } else if (o.back === 'shell') {
        surf(range(14), range(6), function (s, t) { var a = (s - .5) * 1.9, r = 9.5 + .6 * t; return [r * Math.sin(a), 19 + 16 * t, -6 - r * Math.cos(a) * .45 - 2.6 * t]; }, def(o.shellM, M.wood), { out: function (p) { return [-p[0], 0, -p[2] - 10]; } });
        surf(range(14), range(6), function (s, t) { var a = (s - .5) * 1.9, r = 10.1 + .6 * t; return [r * Math.sin(a), 19 + 16 * t, -6.6 - r * Math.cos(a) * .45 - 2.6 * t]; }, def(o.shellM, M.wood), { out: function (p) { return [p[0], 0, p[2] + 10]; } });
        tube(function (s) { var a = (s - .5) * 1.9, r = 9.8 + .6; return [r * Math.sin(a), 35, -6.3 - r * Math.cos(a) * .45 - 2.6]; }, .32, 14, 6, def(o.shellM, M.wood));
      } else {
        tube(function (s) { var a = (s - .5) * 2.2; return [10 * Math.sin(a), 30 + 3.6 * Math.cos(a), -9 - 2.4 * Math.cos(a)]; }, .5, 14, 6, fm);
        [-1, 1].forEach(function (sd) { tube(function (s) { return [sd * 8.9, lerp(18.5, 31.5, s), lerp(-3, -9.5, s)]; }, .5, 3, 6, fm); });
        rbox(-8, 24, -10.6, 8, 31, -8.4, 1, m, 6);
      }
    }
    /* the staff side of the desk: two screens, a keyboard, a phone, a pad, the two chairs */
    function staffThings(y, o) {
      piece('desk-things', 'none');
      [DXC - 24, DXC + 24].forEach(function (x) {
        if (o.screens !== false) {
          rbox(x - 11, y + 6, DZ0 + 6, x + 11, y + 19, DZ0 + 7, .3, M.black, 12);
          plane([x - 10.4, y + 6.6, DZ0 + 7.02], [20.8, 0, 0], [0, 11.8, 0], M.screen, 8);
          K.rodY(x, DZ0 + 5.4, y, y + 8, .6, def(o.metal, M.metal));
          rbox(x - 4, y, DZ0 + 3, x + 4, y + .5, DZ0 + 8, .2, def(o.metal, M.metal), 12);
        }
        rbox(x - 8, y, DZ0 + 13, x + 8, y + .7, DZ0 + 18, .25, M.trim, 12);
      });
      rbox(DXC + 44, y, DZ0 + 6, DXC + 52, y + 2.2, DZ0 + 13, .5, M.black, 12);
      box(DXC - 52, y, DZ0 + 8, DXC - 42, y + .4, DZ0 + 16, M.linen, 12, 'y');
      tube(function (s) { return [DXC - 40.6, y + .3, DZ0 + 9 + 6 * s]; }, .16, 1, 3, M.black);
      piece('staff-chair'); put(DXC - 24, DZ0 - 15, 0, 1, function () { staffChair(o); });
      piece('staff-chair'); put(DXC + 24, DZ0 - 15, 0, 1, function () { staffChair(o); });
    }
    /* the logo slot (wall axes): a generic emblem the buyer's logo replaces, standing off the wall */
    function emblem(u, y, d, m, lit) {
      piece('logo', 'none');
      tube(function (s) { var a = s * 2 * PI; return [u + 12 * Math.cos(a), y + 12 * Math.sin(a), d + 1.6]; }, 1.5, 48, 12, M.brushed);
      tube(function (s) { var a = s * 2 * PI; return [u + 8.6 * Math.cos(a), y + 8.6 * Math.sin(a), d + 1]; }, .45, 40, 8, M.brushed);
      if (lit) plane([u - 15, y - 15, d + .05], [30, 0, 0], [0, 30, 0], M.cove, 6);
    }
    /* the workspace door on wall B (wall axes): a frame, one leaf of `glass` ('frost' | 'fluted' | 'clear'), a pull,
       a card reader beside it */
    function workDoor(m, glass, readerM) {
      var u0 = WSD[0], u1 = WSD[1], f = 2;
      plane([u0, 0, .1], [u1 - u0, 0, 0], [0, 86, 0], M.black, 12);
      [[u0 - f, 0, u0, 88], [u1, 0, u1 + f, 88], [u0 - f, 86, u1 + f, 88]].forEach(function (q) { box(q[0], q[1], 0, q[2], q[3], 2.6, m, 24, 'z'); });
      box(u0, 0, .6, u1, 2.6, 1.8, m, 24, 'z'); box(u0, 83.4, .6, u1, 86, 1.8, m, 24, 'z');
      box(u0, 2.6, .6, u0 + 2.2, 83.4, 1.8, m, 24, 'z'); box(u1 - 2.2, 2.6, .6, u1, 83.4, 1.8, m, 24, 'z');
      inGroup('glassB', function () {
        if (glass === 'fluted') {
          var nfl = Math.round((u1 - u0 - 4.4) / 1.4), S = []; for (var c = 0; c <= nfl * 2; c++) S.push(c / (nfl * 2));
          surf(S, [0, 1], function (s, t) { return [lerp(u0 + 2.2, u1 - 2.2, s), lerp(2.6, 83.4, t), 1.2 + .3 * Math.abs(Math.sin(PI * s * nfl))]; }, M.frost, { out: function () { return [0, 0, 1]; } });
        } else plane([u0 + 2.2, 2.6, 1.2], [u1 - u0 - 4.4, 0, 0], [0, 80.8, 0], glass === 'clear' ? M.clear : M.frost, 12);
      });
      tube(function (s) { return [u0 + 5, 32 + 18 * s, 3.2]; }, .55, 1, 8, def(readerM, M.metal));
      [32, 50].forEach(function (y) { tube(function (s) { return [u0 + 5, y, 1.8 + 1.4 * s]; }, .3, 1, 6, def(readerM, M.metal)); });
      piece('card-reader', 'none');
      rbox(u1 + 6, 44, 0, u1 + 10, 51, 1.4, .4, M.black, 12);
      plane([u1 + 6.8, 49, 1.42], [2.4, 0, 0], [0, .6, 0], M.led, 4);
    }
    /* the water and coffee point on wall B (wall axes): a recess lined in `backM`, a cupboard under a worktop, a
       shelf of cups, a water dispenser and a coffee machine */
    function coffeePoint(o) {
      var u0 = NICHE[0], u1 = NICHE[1], top = 36;
      piece('coffee-point');
      plane([u0, 0, .1], [u1 - u0, 0, 0], [0, 96, 0], o.backM, 8);
      [[u0 - 3, u0], [u1, u1 + 3]].forEach(function (q) { box(q[0], 0, 0, q[1], 100, 4, def(o.frameM, M.trim), 24, 'z'); });
      box(u0 - 3, 96, 0, u1 + 3, 100, 4, def(o.frameM, M.trim), 24, 'z');
      box(u0 + .5, 4, 0, u1 - .5, top - 1.4, 22, o.cabM, 12, 'z');
      box(u0 + 1, 0, 0, u1 - 1, 4, 20, M.black, 24, 'z');
      [u0 + (u1 - u0) / 3, u0 + 2 * (u1 - u0) / 3].forEach(function (u) { box(u - .2, 5, 22, u + .2, top - 2, 22.2, M.black, 24, 'z'); });
      box(u0, top - 1.4, 0, u1, top, 23.5, o.topM, 12, 'z');
      plane([u0 + 1, 95.9, 3], [u1 - u0 - 2, 0, 0], [0, 0, 1.2], M.led, 12);
      box(u0 + 4, 64, 0, u1 - 4, 65.2, 10, o.cabM, 12, 'z');
      piece('coffee-things', 'none');
      [0, 1, 2, 3, 4, 5].forEach(function (c) { var u = u0 + 10 + c * 5.5; K.lathe(u, 5, [[0, 65.2], [1.6, 65.2], [2, 68.8], [1.8, 68.8], [1.5, 65.5], [0, 65.5]], 8, M.ceramic, { step: 99 }); });
      inGroup('glassB', function () { [0, 1, 2, 3].forEach(function (c) { K.glassCup(u0 + 46 + c * 4.6, 5, 65.2, 4.6, 1.4); }); });
      /* the water dispenser and the coffee machine on the worktop */
      rbox(u0 + 6, top, 6, u0 + 18, top + 16, 18, .8, def(o.machineM, M.metal), 8);
      box(u0 + 9, top + 5, 18, u0 + 15, top + 6, 19.2, M.black, 12, 'z');
      inGroup('glassB', function () { lathe(u0 + 12, 12, [[0, top + 16], [5, top + 16], [5.4, top + 26], [4, top + 29], [0, top + 29.5]], 12, M.clear, { step: 3 }); });
      rbox(u1 - 22, top, 5, u1 - 8, top + 17, 18, .7, M.black, 8);
      box(u1 - 19, top + 3, 18, u1 - 11, top + 4, 19.4, def(o.machineM, M.metal), 12, 'z');
      [[u1 - 30, 14], [u1 - 27, 9]].forEach(function (p) { K.lathe(p[0], p[1], [[0, top], [1.4, top], [1.8, top + 3.4], [1.6, top + 3.4], [1.3, top + .3], [0, top + .3]], 8, M.ceramic, { step: 99 }); });
    }
    /* the lobby: two lifts in steel frames on wall C, a call button between them */
    function lobby(m) {
      K.within(K.wallFrame(WALLS.C), function () {
        piece('lifts', 'none');
        LIFTS.forEach(function (q) {
          box(q[0] - 4, 0, 0, q[0], 92, 2.4, m, 24, 'z'); box(q[1], 0, 0, q[1] + 4, 92, 2.4, m, 24, 'z'); box(q[0] - 4, 88, 0, q[1] + 4, 92, 2.4, m, 24, 'z');
          var mid = (q[0] + q[1]) / 2;
          box(q[0], 0, .3, mid - .15, 88, 1.1, M.metal, 12, 'z'); box(mid + .15, 0, .3, q[1], 88, 1.1, M.metal, 12, 'z');
          rbox(mid - 5, 96, 0, mid + 5, 100, .8, .3, M.black, 12);
          plane([mid - 3, 97.4, .82], [6, 0, 0], [0, 1.2, 0], M.led, 4);
        });
        rbox(104, 40, 0, 112, 54, 1, .4, m, 12);
        [44, 50].forEach(function (y) { K.orb(108, y, 1.1, .9, M.led, 8); });
      });
    }

    /* ================= the three themes ================= */
    var ST = {};

    /* ---- Stone monolith: one block of honed grey-veined stone floating on a line of light, before fumed oak
            panels grazed from above; large stone tiles; a tight-back leather sofa, two low club chairs, a bronze
            drum table, one large canvas, a cluster of bronze pendants over the lounge ---- */
    /* the club chair: a low deep chair, a seat cushion between thick rounded arms and a low back, built facing +z */
    function clubChair(m) {
      rbox(-15, 2.5, -14, 15, 15, 15, 2.4, m, 6);
      rbox(-11.5, 14, -9, 11.5, 18.5, 14.5, 2.2, m, 6, function (p) { return [p[0], p[1] + .9 * (1 - Math.pow(p[0] / 11.5, 2)) * (p[1] > 16 ? 1 : 0), p[2]]; });
      rbox(-15, 2.5, -14, -11.4, 24, 15, 1.8, m, 6); rbox(11.4, 2.5, -14, 15, 24, 15, 1.8, m, 6);
      rbox(-15, 2.5, -14, 15, 28, -8.5, 2.2, m, 6, function (p) { return [p[0], p[1], p[2] - .06 * Math.max(0, p[1] - 14)]; });
      [[-12, -11], [12, -11], [-12, 12], [12, 12]].forEach(function (q) { K.rodY(q[0], q[1], 0, 2.6, .7, M.metal, 8); });
    }
    /* the tight-back sofa: a crisp box frame, three seat cushions, a tight back, slim bronze legs, built facing +z,
       its back at z = 0, centred on x = 0 */
    function tightSofa(len, m) {
      var hl = len / 2;
      rbox(-hl, 5, 0, hl, 16, 34, 1.2, m, 6);
      rbox(-hl, 5, 0, hl, 31, 7.5, 1.2, m, 6);
      [-1, 1].forEach(function (sd) { rbox(sd > 0 ? hl - 6 : -hl, 5, 0, sd > 0 ? hl : -hl + 6, 25, 34, 1.2, m, 6); });
      var n = 3, cw = (len - 12) / n;
      for (var i = 0; i < n; i++) rbox(-hl + 6 + i * cw + .25, 16, 7.5, -hl + 6 + (i + 1) * cw - .25, 20.5, 33.5, 1.6, m, 6);
      [[-hl + 3, 3], [hl - 3, 3], [-hl + 3, 31], [hl - 3, 31]].forEach(function (q) { K.rodY(q[0], q[1], 0, 5, .6, M.metal, 8); });
    }
    /* a riven face: a split-stone relief of about half an inch, the same everywhere for the same point */
    var riv = function (a, b) { return .32 * Math.sin(a * .9 + Math.sin(b * .7) * 2) * Math.sin(b * 1.3 + a * .2) + .17 * Math.sin(a * 2.7 - b * 2.1) + .09 * Math.sin(a * 6.1 + b * 5.3); };
    ST.stone = {
      bands: function (k) { return k === 'B' ? [[0, H, M.feature]] : [[0, H, M.paint]]; },
      A: function () {
        /* the logo wall fluted in fumed oak from floor to a cove, a brass line at the desk's height, light washing
           down the flutes from the cove */
        piece('flutes', 'none');
        for (var u = 1.5; u < W - 2; u += 3) rbox(u, 0, 0, u + 2.5, H - 7, 2, 1, M.feature, 12);
        box(0, 42, 0, W, 42.8, 2.6, M.metal, 24, 'z');
        box(0, H - 7, 0, W, H - 5, 7, M.paint, 12, 'z');
        plane([1, H - 7.05, 2.2], [W - 2, 0, 0], [0, 0, 4], M.led, 20);
        emblem(DXC, 86, 2.4, M.metal, false);
      },
      east: function () {
        /* fumed oak panels down the whole wall, joints every 2 ft, round the door and the coffee point */
        piece('panel-joints', 'none');
        for (var u = 12; u < RL; u += 24) if ((u < WSD[0] - 4 || u > WSD[1] + 4) && (u < NICHE[0] - 5 || u > NICHE[1] + 5)) box(u - .3, 0, 0, u + .3, H, .5, M.black, 24, 'z');
        box(0, 4, 0, RL, 4.6, .6, M.black, 24, 'z');
        workDoor(M.metal, 'frost', M.metal);
        coffeePoint({ backM: M.mirror, cabM: M.feature, topM: M.stone, frameM: M.feature, machineM: M.metal });
      },
      C: function () {},
      D: function () {
        /* the canvas over the sofa, the magazine ledge by the glass front */
        piece('canvas', 'none'); K.picture(L - LZ - 40, 48, L - LZ + 40, 98, 1, M.black, 0);
        piece('ledge'); box(L - 270, 30, 0, L - 222, 32, 11, M.feature, 12, 'z'); box(L - 270, 0, 0, L - 222, 30, 10, M.feature, 12, 'z');
        piece('magazines', 'none');
        [[L - 266, .5], [L - 252, -.3], [L - 238, .2]].forEach(function (q, i) { K.nest(K.frameOf([q[0] + 5, 32, 5.5], [Math.cos(q[1]), 0, Math.sin(q[1])], [0, 1, 0], [-Math.sin(q[1]), 0, Math.cos(q[1])]), function () { box(-4.5, 0, -6, 4.5, .5, 6, i === 1 ? M.accent : M.linen, 12); box(-4.3, .5, -5.8, 4.3, .8, 5.8, M.linen, 12); }); });
      },
      slots: [[6, 5, W - 6, 9, 4], [DX0 - 6, 60, DX1 + 6, 72, 3]],
      desk: function () {
        /* the block: 13 ft of dark green veined stone, riven on its faces, honed flat on top, hovering 7 in over a
           black plinth set 9 in back, with a strip of light under the overhang all round the visitor side */
        var Y0 = 7, TOP = 42, TT = TOP - 1.6;
        piece('desk');
        box(DX0 + 9, 0, DZ0 + 6, DX1 - 9, Y0, DZ1 - 9, M.black, 12);
        box(DX0, Y0, DZ0 + 18, DX1, TT, DZ1, M.stone, 12);
        box(DX0, Y0, DZ0, DX0 + 6, TT, DZ0 + 18, M.stone, 12); box(DX1 - 6, Y0, DZ0, DX1, TT, DZ0 + 18, M.stone, 12);
        box(DX0 + 6, Y0, DZ0, DX1 - 6, 29, DZ0 + 18, M.stone, 12);
        box(DX0 + 6, 29, DZ0, DX1 - 6, 30, DZ0 + 17.6, M.wood, 12);
        plane([DX0, Y0 - .02, DZ0], [DX1 - DX0, 0, 0], [0, 0, DZ1 - DZ0], M.stone, 12);
        /* the riven faces, the front and both ends */
        surf(range(80), range(18), function (s, t) { var x = lerp(DX0, DX1, s), y = lerp(Y0, TT, t); return [x, y, DZ1 + .5 + riv(x, y)]; }, M.stone, { out: function () { return [0, 0, 1]; } });
        [[DX0, -1], [DX1, 1]].forEach(function (e) {
          surf(range(18), range(18), function (s, t) { var z = lerp(DZ0, DZ1 + .5, s), y = lerp(Y0, TT, t); return [e[0] + e[1] * (.5 + riv(z + e[0], y)), y, z]; }, M.stone, { out: function () { return [e[1], 0, 0]; } });
        });
        /* the honed top, its edge a little proud of the riven faces */
        rbox(DX0 - 1, TT, DZ0 + 18, DX1 + 1, TOP, DZ1 + 1.5, .25, M.stone, 6);
        rbox(DX0 - 1, TT, DZ0 - .6, DX0 + 6, TOP, DZ0 + 18, .25, M.stone, 6); rbox(DX1 - 6, TT, DZ0 - .6, DX1 + 1, TOP, DZ0 + 18, .25, M.stone, 6);
        /* the light under it, facing the floor */
        piece('desk-light', 'none');
        plane([DX0 + 3, Y0 - .15, DZ1 - 8.5], [DX1 - DX0 - 6, 0, 0], [0, 0, 2.4], M.led, 8);
        plane([DX0 + 6, Y0 - .15, DZ0 + 4], [2.4, 0, 0], [0, 0, DZ1 - DZ0 - 13], M.led, 8);
        plane([DX1 - 8.4, Y0 - .15, DZ0 + 4], [2.4, 0, 0], [0, 0, DZ1 - DZ0 - 13], M.led, 8);
        plane([DX0 + 9, 5.2, DZ1 - 8.98], [DX1 - DX0 - 18, 0, 0], [0, 1.4, 0], M.led, 8);
        glow(DXC, 1, DZ1 + 4, 70, .3);
        line([DX0 + 4, 1.5, DZ1 + 1.5], [DX1 - 4, 1.5, DZ1 + 1.5], 26);
        line([DX0 - 1.5, 1.5, DZ0 + 6], [DX0 - 1.5, 1.5, DZ1], 18); line([DX1 + 1.5, 1.5, DZ0 + 6], [DX1 + 1.5, 1.5, DZ1], 18);
        BX.push([[DX0, 0, DZ0], [DX1, TOP, DZ1 + 1]]);
        staffThings(30, { back: 'high', m: M.sofa, frameM: M.black, metal: M.metal, screens: false });
        /* on the top: a bronze vase with branches, a stone bowl and two books at one end, a bronze sphere on a
           block at the other */
        piece('desk-top-things', 'none');
        K.vase(DX1 - 20, 74, TOP, 15, 2.8, M.metal, 1);
        [[-.5, .3], [.2, -.4], [.6, .5]].forEach(function (q) { tube(function (s) { return [DX1 - 20 + q[0] * 9 * s, TOP + 13 + 26 * s, 74 + q[1] * 7 * s * s]; }, .16, 4, 4, M.bark); });
        K.bowl(DX1 - 36, 77, TOP, 5, 2.4, M.ceramic);
        K.bookStack(DX1 - 52, TOP, 74, 2, 9, 7, .3);
        piece('desk-lamp', 'none');
        K.tableLamp(DX0 + 16, 72, TOP, .9); glow(DX0 + 16, TOP + 19, 72, 26, .14); spot(DX0 + 16, TOP + 18, 72, 420, .5, .8);
        piece('desk-top-things', 'none');
        rbox(DXC - 6, TOP, 72, DXC + 6, TOP + .6, 79, .2, M.metal, 12);
      },
      lounge: function () {
        piece('sofa'); put(1, LZ, 1, 0, function () { tightSofa(88, M.sofa); });
        piece('chair'); put(98, LZ - 30, -.94, .34, function () { clubChair(M.sofa); });
        piece('chair'); put(98, LZ + 30, -.94, -.34, function () { clubChair(M.sofa); });
        piece('table', 'round'); lathe(60, LZ, [[0, 0], [15, 0], [15, 15.4], [14.6, 15.8], [0, 15.8]], 32, M.metal, { step: 4 });
        box(42.2, 15.8, LZ - 1, 77.8, 16, LZ + 1, M.black, 24);
        piece('side-table'); rbox(4, 0, LZ + 50, 20, 20, LZ + 66, .4, M.stone, 6);
        piece('table-things', 'none');
        K.bookStack(56, 15.8, LZ - 4, 3, 9, 7, .3); K.bowl(66, LZ + 6, 15.8, 4.5, 2.4, M.ceramic);
        K.orb(52, 17.8, LZ + 8, 2, M.stone, 16);
        piece('lamps', 'none');
        K.tableLamp(12, LZ + 58, 20, .9); glow(12, 38, LZ + 58, 26, .14); spot(12, 37, LZ + 58, 420, .5, .8);
        K.floorLamp(16, LZ - 58, 58); glow(16, 62, LZ - 58, 30, .14); spot(16, 60, LZ - 58, 480, .5, .8);
        piece('rug', 'rug'); box(30, 0, LZ - 52, 116, .3, LZ + 52, M.rug, 8, 'y');
        piece('plant', 'round'); K.bush(24, 279, 0, 8, 20, 40, 15, 41, M.pot);
        foot(18, LZ, 34, .4); foot(98, LZ - 30, 17); foot(98, LZ + 30, 17); foot(60, LZ, 16, .45); foot(12, LZ + 58, 9); foot(16, LZ - 58, 9, .4); foot(24, 279, 9, .4);
        BX.push([[1, 0, LZ - 44], [35, 31, LZ + 44]]);
      },
      ceiling: function () {
        /* a raft of fumed oak fins over the lounge, and through it the bronze cluster: seven cylinders at different
           drops, a glowing disc under each */
        K.fins(4, LZ - 64, 126, LZ + 64, H, { m: M.feature, dep: 5, th: 1.2, pitch: 5 });
        piece('pendants', 'none');
        [[60, LZ, 40], [50, LZ - 14, 30], [70, LZ - 10, 48], [68, LZ + 14, 34], [48, LZ + 10, 44], [60, LZ - 24, 52], [58, LZ + 24, 50]].forEach(function (p) {
          var y = H - p[2];
          K.rodY(p[0], p[1], y + 8, H, .12, M.black, 4);
          lathe(p[0], p[1], [[0, y], [2.8, y], [3.1, y + .4], [3.1, y + 8], [0, y + 8]], 16, M.metal, { step: 3 });
          lathe(p[0], p[1], [[0, y + .2], [2.6, y + .2], [2.6, y + .3], [0, y + .3]], 16, M.bulb, { step: 99 });
          glow(p[0], y, p[1], 10, .35);
          spot(p[0], y, p[1], 260, .45, .8);
        });
        K.rodY(60, LZ, H - 6.4, H - 5, 9, M.metal, 16);
      },
      downs: [[192, 100], [192, 182], [192, 242], [150, 230], [40, 270], [176, 270], [60, 312], [156, 312]]
    };

    /* ---- Timber ribbon: ribbed pale oak covers the logo wall and rises into a vault of oak fins on black felt
            over the whole route from the door to the desk, lit by coves along both walls; the curved desk is faced
            in the same ribs under a stone top; a curved bouclé sofa, two round ottomans, an oak slat bench by the
            door, a tall fiddle-leaf fig ---- */
    var RD = 2, PITCH = 1.6;                                          // the ribs: off the wall, their pitch
    var rib = function (u) { return .9 * Math.pow(Math.abs(Math.sin(PI * u / PITCH)), .7); };
    var ribS = function (w) { var n = Math.round(w / PITCH) * 4, a = []; for (var i = 0; i <= n; i++) a.push(i / n); return a; };
    var SPR = 96, CR = H - 3, VH = W / 2 + 2;                         // the vault: where it springs, its crown, its half span
    var vy = function (x) { var q = (x - W / 2) / VH; return SPR + (CR - SPR) * Math.sqrt(Math.max(0, 1 - q * q)); };
    var vd = function (x) { var q = (x - W / 2) / VH; return -(CR - SPR) * q / (VH * Math.sqrt(Math.max(.02, 1 - q * q))); };
    var vn = function (x) { var d = vd(x), l = Math.hypot(d, 1); return [d / l, -1 / l, 0]; };
    function vault() {
      piece('vault', 'none');
      group('ceil');                                                  // cut away with the ceiling in the view from above
      var X = function (s) { return lerp(.5, W - .5, s); };
      /* the black felt behind the fins */
      surf(range(40), range(28), function (s, t) { var x = X(s); return [x, vy(x), lerp(0, RL - 1, t)]; }, M.black, { n: function (s) { return vn(X(s)); } });
      /* the fins: 1.4 in oak, 4.5 in deep, every 5 in from the logo wall to the glass front */
      for (var z = 3; z < RL - 2; z += 5) (function (z) {
        var dep = 4.5, th = .7;
        surf(range(40), [0, 1], function (s, t) { var x = X(s); return [x, vy(x) - dep * t, z - th]; }, M.feature, { n: function () { return [0, 0, -1]; } });
        surf(range(40), [0, 1], function (s, t) { var x = X(s); return [x, vy(x) - dep * t, z + th]; }, M.feature, { n: function () { return [0, 0, 1]; } });
        surf(range(40), [0, 1], function (s, t) { var x = X(s); return [x, vy(x) - dep, lerp(z - th, z + th, t)]; }, M.feature, { n: function (s) { return vn(X(s)); } });
      })(z);
      group('furn');
      /* the logo wall in vertical ribs, up into the vault */
      surf(ribS(W), range(14), function (s, t) { var x = s * W, k = 1.4 + rib(x); return [x, t * vy(Math.min(W - .5, Math.max(.5, x))), RD + k]; }, M.feature, { out: function () { return [0, 0, 1]; } });
      /* the coves: an oak ledge along each side wall at 7 ft 6 in, a strip of light on top washing the vault */
      piece('cove-ledge', 'none');
      [[0, 1, [[44, RL - 2]]], [W, -1, [[2, NICHE[0] - 4], [NICHE[1] + 4, RL - 2]]]].forEach(function (w) {
        w[2].forEach(function (q) {
          var xa = Math.min(w[0], w[0] + 5 * w[1]), xb = Math.max(w[0], w[0] + 5 * w[1]);
          box(xa, 88, q[0], xb, 90, q[1], M.feature, 24);
          plane([xa + .5, 90.1, q[0] + .5], [0, 0, q[1] - q[0] - 1], [xb - xa - 1, 0, 0], M.cove, 12);
          line([w[0] + 6 * w[1], 95, q[0] + 4], [w[0] + 6 * w[1], 95, q[1] - 4], 18);
          glow(w[0] + 8 * w[1], 100, (q[0] + q[1]) / 2, 60, .08, 'ceil');
        });
      });
      /* small downlights between the fins down the crown */
      [44, 104, 164, 234].forEach(function (z) {
        surf(range(12), [0, 1], function (s, t) { var a = s * 2 * PI, r = t * 1.2; return [DXC + r * Math.cos(a), CR - .3, z + .5 + r * Math.sin(a)]; }, M.downlight, { n: function () { return [0, -1, 0]; } });
        glows.push([DXC, CR - 2, z, 6, .3, 'ceil']);
        spot(DXC, CR - 1, z, 900);
      });
    }
    /* the curved desk: its front an arc bowing towards the door, faced in the band's ribs, a stone top, oak ends,
       the staff worktop behind at 30 */
    var arcZ = function (x) { var q = (x - DXC) / ((DX1 - DX0) / 2); return DZ1 - 6 + 9 * (1 - q * q); };
    function curvedDesk() {
      piece('desk');
      var w = DX1 - DX0;
      surf(ribS(w + 8), range(7), function (s, t) { var x = DX0 + s * w, z = arcZ(x), q = (x - DXC) / (w / 2), nx = 18 * q / (w / 2), nl = Math.sqrt(1 + nx * nx), k = rib(s * (w + 8)); return [x + nx / nl * k, 3 + t * 37.5, z + k / nl]; }, M.feature, { out: function (p) { return [-(18 * (p[0] - DXC) / Math.pow(w / 2, 2)), 0, 1]; } });
      box(DX0 + 2, 0, DZ0 + 4, DX1 - 2, 3, DZ1 - 8, M.black, 12);
      /* the stone top following the arc, and its edge */
      surf(range(24), [0, 1], function (s, t) { var x = DX0 - 1 + s * (w + 2); return [x, 42, lerp(DZ0 + 18, arcZ(Math.min(DX1, Math.max(DX0, x))) + 1.4, t)]; }, M.stone, { n: function () { return [0, 1, 0]; } });
      surf(range(24), [0, 1], function (s, t) { var x = DX0 - 1 + s * (w + 2); return [x, 40.5 + 1.5 * t, arcZ(Math.min(DX1, Math.max(DX0, x))) + 1.4]; }, M.stone, { out: function (p) { return [0, 0, 1]; } });
      surf(range(24), [0, 1], function (s, t) { var x = DX0 - 1 + s * (w + 2); return [x, 40.5, lerp(DZ0 + 18, arcZ(Math.min(DX1, Math.max(DX0, x))) + 1.4, t)]; }, M.stone, { n: function () { return [0, -1, 0]; } });
      box(DX0 - 1, 40.5, DZ0 + 17, DX1 + 1, 42, DZ0 + 18, M.stone, 12, 'Z');
      /* the oak ends and the staff side */
      [[DX0 - 1, DX0 + 2], [DX1 - 2, DX1 + 1]].forEach(function (q) { box(q[0], 0, DZ0, q[1], 40.5, arcZ(DX0) + .4, M.wood, 6); });
      box(DX0 + 2, 28.5, DZ0, DX1 - 2, 30, DZ0 + 20, M.wood, 12);
      box(DX0 + 2, 30, DZ0 + 17, DX1 - 2, 40.5, DZ0 + 18, M.wood, 12);
      staffThings(30, { back: 'shell', m: M.linen, frameM: M.black, shellM: M.wood, metal: M.black });
      piece('desk-top-things', 'none');
      inGroup('clear', function () { K.glassCup(DX1 - 14, 76, 42, 7, 2); });
      tube(function (s) { var a = s * 1.2 - .6; return [DX1 - 14 + 4 * Math.sin(a), 48 + 6 * s, 76 + 2 * Math.cos(a)]; }, .14, 3, 4, M.leaf);
    }
    /* the curved sofa: an arc whose middle is against the wall, its two ends reaching into the room, in bouclé */
    function curvedSofa(cx, cz, R, half, m) {
      piece('sofa');
      var A = function (s) { return PI + (s - .5) * 2 * half; };
      var at = function (s, r, y) { var a = A(s); return [cx + r * Math.cos(a), y, cz + r * Math.sin(a)]; };
      var S = range(28);
      var ring = function (r0, r1, y0, y1, mm) {
        surf(S, [0, 1], function (s, t) { return at(s, r1, lerp(y0, y1, t)); }, mm, { out: function (p) { return [p[0] - cx, 0, p[2] - cz]; } });
        surf(S, [0, 1], function (s, t) { return at(s, r0, lerp(y0, y1, t)); }, mm, { out: function (p) { return [cx - p[0], 0, cz - p[2]]; } });
        surf(S, [0, 1], function (s, t) { return at(s, lerp(r0, r1, t), y1); }, mm, { n: function () { return [0, 1, 0]; } });
        [0, 1].forEach(function (e) { surf([0, 1], [0, 1], function (s, t) { return at(e, lerp(r0, r1, s), lerp(y0, y1, t)); }, mm, { out: function () { var a = A(e) + (e ? 1 : -1) * PI / 2; return [Math.cos(a), 0, Math.sin(a)]; } }); });
      };
      ring(R - 33, R, 2, 15, M.black);
      ring(R - 33, R - 7.5, 15, 20, m);
      ring(R - 8, R, 2, 32, m);
      surf(S, range(4), function (s, t) { var a = t * PI; return at(s, R - 4 - 4 * Math.cos(a), 32 + 2.4 * Math.sin(a), 0); }, m, { out: function (p) { return [0, 1, 0]; } });
    }
    /* the fiddle-leaf fig: a slim trunk, broad leaves in tiers, a tall pot */
    function fiddle(cx, cz, h, m) {
      piece('plant', 'round');
      lathe(cx, cz, [[0, 0], [7, 0], [8.5, 15], [8.2, 17], [0, 16.4]], 24, m, { step: 3 });
      K.reseed(61);
      tube(function (s) { return [cx + 1.5 * Math.sin(s * 3), 16 + s * (h - 16), cz + 1.2 * Math.cos(s * 2.4)]; }, .7, 6, 6, M.bark);
      for (var i = 0; i < 22; i++) {
        var y = 34 + (h - 36) * Math.pow(i / 21, .8), a = i * 2.4, r = 3 + 9 * (1 - i / 22) * .6 + 3;
        var o = [cx + 1.5 * Math.sin((y - 16) / (h - 16) * 3), y, cz + 1.2 * Math.cos((y - 16) / (h - 16) * 2.4)];
        var dir = [Math.cos(a), .35 + K.rnd() * .35, Math.sin(a)], side = [-Math.sin(a), 0, Math.cos(a)], ll = 9 + K.rnd() * 3, ww = 5.4 + K.rnd() * 1.4;
        (function (o, dir, side, ll, ww, r) {
          surf(range(5), range(3), function (s, t) {
            var along = r * .4 + s * ll, wd = ww * Math.sin(PI * Math.pow(s, .8)) * (t - .5), cup = .8 * Math.pow(t - .5, 2) * 4;
            return [o[0] + dir[0] * along + side[0] * wd, o[1] + dir[1] * along - .06 * along * along / ll + cup, o[2] + dir[2] * along + side[2] * wd];
          }, M.leaf, { out: function () { return [0, 1, 0]; } });
        })(o, dir, side, ll, ww, r);
      }
    }
    ST.ribbon = {
      bands: function () { return [[0, H, M.paint]]; },
      A: function () { emblem(DXC, 84, RD + 2.4, M.black, false); },
      east: function () {
        workDoor(M.wood, 'fluted', M.black);
        coffeePoint({ backM: M.feature, cabM: M.feature, topM: M.stone, frameM: M.paint, machineM: M.black });
      },
      C: function () {},
      D: function () {
        piece('ledge'); box(L - 276, 34, 0, L - 228, 35.4, 10, M.feature, 12, 'z');
        [L - 272, L - 232].forEach(function (u) { box(u - .6, 26, 0, u + .6, 34, 8, M.black, 12, 'z'); });
        piece('ledge-things', 'none'); K.vase(L - 262, 5, 35.4, 10, 3, M.ceramic, 0); K.bookStack(L - 248, 35.4, 5, 4, 9, 7, -.2);
          piece('prints', 'none'); K.picture(L - LZ - 32, 38, L - LZ + 32, 102, 3, M.wood, 3);
      },
      desk: function () { vault(); curvedDesk(); BX.push([[DX0, 0, DZ0], [DX1, 42, DZ1 + 4]]); line([DX0 + 6, 1.5, DZ1 + 6], [DX1 - 6, 1.5, DZ1 + 6], 6); },
      lounge: function () {
        curvedSofa(96, LZ, 84, .5, M.sofa);
        [[64, LZ - 18], [70, LZ + 16]].forEach(function (p, i) {
          piece('ottoman', 'round');
          lathe(p[0], p[1], [[0, 0], [i ? 10 : 12, 0], [i ? 10.6 : 12.6, 1], [i ? 10.6 : 12.6, 14], [i ? 9.6 : 11.6, 16.4], [0, 16.8]], 28, M.accent, { step: 3 });
        });
        piece('table', 'round');
        lathe(96, LZ - 50, [[0, 0], [9, 0], [9, 20], [0, 20]], 24, M.wood, { step: 4 });
        lathe(96, LZ - 50, [[0, 20], [11, 20], [11, 21.2], [0, 21.2]], 28, M.stone, { step: 99 });
        piece('table-things', 'none'); K.bowl(96, LZ - 50, 21.2, 4, 2.4, M.ceramic);
        piece('bench');
        box(14, 16, RL - 18, 78, 17.4, RL - 4, M.wood, 12);
        for (var x = 15; x < 78; x += 2.4) box(x, 17.4, RL - 18, x + 1.6, 18.2, RL - 4, M.wood, 24);
        rbox(16, 18.2, RL - 17.4, 76, 21.4, RL - 4.6, 1.4, M.sofa, 6);
        [[16, RL - 16], [76, RL - 16], [16, RL - 6], [76, RL - 6]].forEach(function (q) { box(q[0] - 1, 0, q[1] - 1, q[0] + 1, 16, q[1] + 1, M.wood, 12); });
        fiddle(178, RL - 20, 78, M.ceramic);
        /* an arc floor lamp: a stone foot behind the sofa's end, an oak arm, a linen drum over the ottomans */
        piece('arc-lamp', 'round');
        lathe(20, LZ + 58, [[0, 0], [9, 0], [9, 2.4], [6, 3], [0, 3]], 18, M.stone, { step: 99 });
        tube(function (s) { var a = s * 1.9; return [20 + 46 * (1 - Math.cos(a)) * .62, 3 + 74 * Math.sin(Math.min(a, 1.57)) + (a > 1.57 ? 6 * Math.sin(a - 1.57) : 0), LZ + 58 - 26 * s]; }, .55, 20, 6, M.wood);
        piece('arc-shade', 'none');
        lathe(20 + 46 * (1 - Math.cos(1.9)) * .62, LZ + 32, [[7.5, 68], [7.5, 77], [1, 77.4], [.4, 79]], 18, M.shade, { step: 99 });
        K.orb(20 + 46 * (1 - Math.cos(1.9)) * .62, 72, LZ + 32, 1.6, M.bulb, 6);
        glow(20 + 46 * (1 - Math.cos(1.9)) * .62, 66, LZ + 32, 46, .1);
        spot(20 + 46 * (1 - Math.cos(1.9)) * .62, 68, LZ + 32, 180, .4, .75);
        foot(70, LZ, 46, .35); foot(64, LZ - 18, 13, .45); foot(70, LZ + 16, 11, .45); foot(96, LZ - 50, 12, .45); foot(46, RL - 11, 20, .3); foot(178, RL - 20, 9, .4); foot(20, LZ + 58, 10, .4);
        BX.push([[12, 0, LZ - 70], [50, 32, LZ + 70]]);
        piece('table-things', 'none'); K.bookStack(92, 21.2, LZ - 56, 2, 8, 6, .4); K.vase(100, LZ - 44, 21.2, 9, 2, M.accent, 0);
        piece('bench-things', 'none'); rbox(20, 21.4, RL - 15, 32, 31, RL - 9, 2.4, M.accent, 6); K.bookStack(62, 21.4, RL - 12, 3, 9, 7, -.3);
        piece('rug', 'rug'); lathe(76, LZ, [[0, 0], [52, 0], [52, .3], [0, .3]], 40, M.rug, { step: 99 });
      },
      ceiling: function () {},
      slots: [],
      downs: [[60, 312], [156, 312]]
    };

    /* ---- Glass block: a curved wall of glowing glass blocks, floor to ceiling, wrapping round behind the desk,
            glowing one even white; dark terrazzo and an ink shell round it; a solid desk of fluted walnut under
            white marble on a bronze foot; tobacco leather cantilever chairs; a low white sofa on bronze tubes; a chrome coat stand; a curved line of light in the ceiling following the wall ---- */
    var GB = { x0: 10, x1: 206, sag: 56, rows: 16 }, GBK = H / GB.rows;
    var GR = (Math.pow((GB.x1 - GB.x0) / 2, 2) + GB.sag * GB.sag) / (2 * GB.sag), GCZ = 4 + GR, GA = Math.asin((GB.x1 - GB.x0) / 2 / GR);
    var gbAt = function (a, r, y) { return [DXC + r * Math.sin(a), y, GCZ - r * Math.cos(a)]; };
    var gbIn = function (p) { return [DXC - p[0], 0, GCZ - p[2]]; };
    function glassBlocks() {
      piece('block-wall', 'none');
      var n = Math.round(2 * GA * GR / 8), da = 2 * GA / n;
      K.reseed(17);
      for (var i = 0; i < n; i++) for (var j = 0; j < GB.rows; j++) {
        var a0 = -GA + i * da + .0035, a1 = -GA + (i + 1) * da - .0035, y0 = j * GBK + .3, y1 = (j + 1) * GBK - .3, p = j / (GB.rows - 1);
        (function (a0, a1, y0, y1, m) {
          surf(range(3), range(3), function (s, t) { var a = lerp(a0, a1, s), bulge = .35 * Math.sin(PI * s) * Math.sin(PI * t); return gbAt(a, GR - .2 - bulge, lerp(y0, y1, t)); }, m, { out: gbIn });
        })(a0, a1, y0, y1, M.cove);
      }
      /* the white joints: a band at each course and a line between blocks, the reveals going back, a cap at the
         ceiling, a back skin, the two ends */
      var A = []; for (var k = 0; k <= n * 2; k++) A.push(k / (n * 2));
      var bend = function (y0, y1, m) { surf(A, [0, 1], function (s, t) { return gbAt(lerp(-GA, GA, s), GR, lerp(y0, y1, t)); }, m, { out: gbIn }); };
      for (var j2 = 0; j2 <= GB.rows; j2++) {
        var yj = j2 * GBK;
        bend(Math.max(0, yj - .3), Math.min(H, yj + .3), M.linen);
        if (j2 > 0 && j2 < GB.rows) {
          surf(A, [0, 1], function (s, t) { return gbAt(lerp(-GA, GA, s), GR + 3.8 * t, yj + .3); }, M.linen, { n: function () { return [0, 1, 0]; } });
          surf(A, [0, 1], function (s, t) { return gbAt(lerp(-GA, GA, s), GR + 3.8 * t, yj - .3); }, M.linen, { n: function () { return [0, -1, 0]; } });
        }
      }
      for (var i2 = 0; i2 <= n; i2++) {
        var aj = -GA + i2 * da;
        surf([0, 1], [0, 1], function (s, t) { return gbAt(aj + lerp(-.0035, .0035, s), GR, t * H); }, M.linen, { out: gbIn });
      }
      surf(A, [0, 1], function (s, t) { return gbAt(lerp(-GA, GA, s), GR + 3.8 * t, H - .05); }, M.linen, { n: function () { return [0, 1, 0]; } });
      surf(A, range(8), function (s, t) { return gbAt(lerp(-GA, GA, s), GR + 3.8, t * H); }, M.linen, { out: function (p) { return [p[0] - DXC, 0, p[2] - GCZ]; } });
      [[-GA, -1], [GA, 1]].forEach(function (e) { surf([0, 1], range(8), function (s, t) { return gbAt(e[0], GR + 3.8 * s, t * H); }, M.linen, { out: function () { return [e[1] * Math.cos(e[0]), 0, e[1] * Math.sin(e[0])]; } }); });
      glow(DXC, 60, 30, 80, .25);
      for (var q = 0; q < 6; q++) { var pa = gbAt(lerp(-GA, GA, q / 6), GR - 6, 66), pb = gbAt(lerp(-GA, GA, (q + 1) / 6), GR - 6, 66); line(pa, pb, 30); }
      /* the logo slot on the blocks, in bronze */
      emblem(DXC, 84, 4.6, M.mirror, false);
    }
    /* the desk: a solid block, fluted walnut on the front and both ends, a white marble top and visitor ledge, a
       recessed bronze foot; the staff side a walnut worktop at 30 */
    function blockDesk() {
      piece('desk');
      var LZ0 = 70, TOP = 42;
      box(DX0 + 2, 0, LZ0 + 1, DX1 - 2, 3, DZ1 - 1.4, M.brushed, 24);
      box(DX0, 3, LZ0, DX1, TOP - 1.6, DZ1 - 1, M.c1, 12);
      for (var x = DX0 + .4; x < DX1 - 1; x += 2.6) rbox(x, 3.4, DZ1 - 1.4, x + 2, TOP - 2, DZ1 + .4, .9, M.c1, 12);
      [[DX0, -1], [DX1, 1]].forEach(function (e) { for (var z = LZ0 + .6; z < DZ1 - 2; z += 2.6) rbox(e[0] + (e[1] > 0 ? -1 : -.8), 3.4, z, e[0] + (e[1] > 0 ? .8 : 1), TOP - 2, z + 2, .9, M.c1, 12); });
      rbox(DX0 - 1.4, TOP - 1.6, LZ0 - 4, DX1 + 1.4, TOP, DZ1 + 2, .3, M.stone, 6);
      box(DX0 + 2, 0, DZ0, DX0 + 4, 29.4, LZ0, M.c1, 12); box(DX1 - 4, 0, DZ0, DX1 - 2, 29.4, LZ0, M.c1, 12);
      rbox(DX0, 29.4, DZ0, DX1, 30.6, LZ0, .3, M.c1, 6);
      plane([DX0 + 3, TOP - 1.7, LZ0 - 3.6], [DX1 - DX0 - 6, 0, 0], [0, 0, 2.4], M.led, 8);
      line([DX0 + 2, 1, DZ1 + 2], [DX1 - 2, 1, DZ1 + 2], 8);
      BX.push([[DX0, 0, DZ0], [DX1, TOP, DZ1 + 2]]);
      staffThings(30.6, { back: 'ring', m: M.accent, frameM: M.metal, metal: M.metal, screens: false });
      piece('desk-top-things', 'none');
      K.shapeVessel(DX1 - 12, 78, TOP, 1, 13, M.ceramic);
      K.bookStack(DX1 - 28, TOP, 79, 2, 8, 6, -.2); K.bowl(DX1 - 40, 80, TOP, 4, 2, M.brushed);
      K.orb(DX0 + 14, TOP + 3.2, 79, 3.2, M.brushed, 24);
    }
    /* the cantilever chair: one bent tube on each side, a leather seat and back, built facing +z */
    function cantilever(m) {
      [-1, 1].forEach(function (sd) {
        var x = sd * 9.6, P = [[x, 0, 12], [x, 0, -8], [x, 14, -6], [x, 17, 9], [x, 17.5, -8.6], [x, 33, -11]];
        tube(function (s) { var k = s * (P.length - 1), i = Math.min(P.length - 2, Math.floor(k)), f = k - i; return [lerp(P[i][0], P[i + 1][0], f), lerp(P[i][1], P[i + 1][1], f), lerp(P[i][2], P[i + 1][2], f)]; }, .55, 20, 8, M.metal);
      });
      tube(function (s) { return [lerp(-9.6, 9.6, s), 0, 12]; }, .55, 2, 8, M.metal);
      rbox(-10.2, 16.4, -8, 10.2, 18.6, 9.4, .9, m, 6);
      rbox(-10.2, 19, -11.4, 10.2, 33, -9.2, .9, m, 6, function (p) { return [p[0], p[1], p[2] - .12 * (p[1] - 19)]; });
    }
    /* the low sofa on chrome tubes: a white seat and back on a rail frame, built facing +z, centred on x = 0 */
    function railSofa(len, m) {
      var hl = len / 2;
      [-hl + 1, hl - 1].forEach(function (x) {
        tube(function (s) { return [x, 9, lerp(2, 30, s)]; }, .7, 3, 8, M.metal);
        [2, 30].forEach(function (z) { K.rodY(x, z, 0, 9, .7, M.metal, 8); });
        K.rodY(x, 2, 9, 30, .7, M.metal, 8);
        tube(function (s) { return [x, 22, lerp(2, 30, s)]; }, .7, 3, 8, M.metal);
      });
      tube(function (s) { return [lerp(-hl + 1, hl - 1, s), 9, 2]; }, .7, 4, 8, M.metal);
      tube(function (s) { return [lerp(-hl + 1, hl - 1, s), 9, 30]; }, .7, 4, 8, M.metal);
      var n = 3, cw = (len - 4) / n;
      for (var i = 0; i < n; i++) {
        rbox(-hl + 2 + i * cw + .2, 9.6, 3, -hl + 2 + (i + 1) * cw - .2, 16, 30, 1.8, m, 6);
        rbox(-hl + 2 + i * cw + .2, 15, 2.2, -hl + 2 + (i + 1) * cw - .2, 31, 8.5, 1.8, m, 6, function (p) { return [p[0], p[1], p[2] - .1 * (p[1] - 15)]; });
      }
    }
    ST.glassblock = {
      bands: function () { return [[0, H, M.paint]]; },
      A: function () {},
      east: function () {
        workDoor(M.metal, 'clear', M.metal);
        coffeePoint({ backM: M.mirror, cabM: M.black, topM: M.stone, frameM: M.mirror, machineM: M.metal });
      },
      C: function () {},
      D: function () {
        piece('prints', 'none');
        K.picture(L - LZ - 34, 56, L - LZ - 4, 96, 0, M.metal, 2); K.picture(L - LZ + 4, 56, L - LZ + 34, 96, 2, M.metal, 2);
        piece('ledge'); box(L - 276, 28, 0, L - 226, 29.2, 12, M.trim, 12, 'z');
        [L - 272, L - 230].forEach(function (u) { K.nest(K.frameOf([u, 0, 6], [1, 0, 0], [0, 1, 0], [0, 0, 1]), function () { tube(function (s) { return [0, 28 * s, -5 + 0 * s]; }, .5, 2, 8, M.metal); }); });
        piece('ledge-things', 'none'); K.vase(L - 262, 6, 29.2, 9, 2.6, M.accent, 2); K.bookStack(L - 244, 29.2, 6, 3, 9, 7, .2);
      },
      slots: [],
      desk: function () { glassBlocks(); blockDesk(); },
      lounge: function () {
        piece('sofa'); put(3, LZ, 1, 0, function () { railSofa(84, M.sofa); });
        piece('chair'); put(96, LZ - 28, -.9, .43, function () { cantilever(M.accent); });
        piece('chair'); put(96, LZ + 28, -.9, -.43, function () { cantilever(M.accent); });
        piece('table', 'round');
        [0, 1, 2, 3].forEach(function (k) { var a = k * PI / 2 + PI / 4; tube(function (s) { return [58 + 13 * Math.cos(a) * s, 15 - 15 * s, LZ + 13 * Math.sin(a) * s]; }, .55, 3, 8, M.metal); });
        K.rodY(58, LZ, 0, 15.2, .55, M.metal, 8);
        inGroup('clear', function () { lathe(58, LZ, [[0, 15.2], [17, 15.2], [17, 15.9], [0, 15.9]], 32, M.clear, { step: 99 }); });
        piece('table-things', 'none'); K.bowl(54, LZ + 4, 15.9, 4.4, 2.2, M.accent); K.bookStack(62, 15.9, LZ - 6, 2, 9, 7, .5);
        piece('side-table', 'round'); K.rodY(14, LZ + 54, 0, 20, .6, M.metal, 8); lathe(14, LZ + 54, [[0, 0], [7, 0], [7, .6], [0, .6]], 20, M.metal, { step: 99 });
        inGroup('clear', function () { lathe(14, LZ + 54, [[0, 20], [8, 20], [8, 20.6], [0, 20.6]], 20, M.clear, { step: 99 }); });
        piece('coat-stand', 'round');
        lathe(186, RL - 18, [[0, 0], [9, 0], [9, .8], [0, .8]], 20, M.metal, { step: 99 }); K.rodY(186, RL - 18, .8, 68, .7, M.metal, 8);
        [0, 1, 2, 3].forEach(function (k) { var a = k * PI / 2; tube(function (s) { return [186 + 5 * Math.cos(a) * Math.sin(s * PI / 2), 62 + 6 * s, RL - 18 + 5 * Math.sin(a) * Math.sin(s * PI / 2)]; }, .45, 3, 6, M.metal); K.orb(186 + 5 * Math.cos(a), 68, RL - 18 + 5 * Math.sin(a), .9, M.metal, 8); });
        piece('rug', 'rug'); box(30, 0, LZ - 48, 112, .3, LZ + 48, M.rug, 8, 'y');
        piece('plant', 'round'); K.bush(20, RL - 22, 0, 8, 22, 34, 14, 52, M.accent);
        foot(24, LZ, 40, .35); foot(96, LZ - 28, 13); foot(96, LZ + 28, 13); foot(58, LZ, 16, .4); foot(14, LZ + 54, 8); foot(186, RL - 18, 9); foot(20, RL - 22, 9, .4);
        BX.push([[3, 0, LZ - 42], [33, 31, LZ + 42]]);
      },
      ceiling: function () {
        /* a line of light let into the ceiling following the curve of the block wall, and three opal globes on
           chrome stems over the lounge */
        piece('ceiling-line', 'none');
        inGroup('ceil', function () {
          surf(range(30), [0, 1], function (s, t) { return gbAt(lerp(-GA, GA, s) * .92, GR - 26 - 3 * t, H - .2); }, M.led, { n: function () { return [0, -1, 0]; } });
        });
        glows.push([DXC, H - 2, 50, 40, .1, 'ceil']);
        piece('globes', 'none');
        [LZ - 28, LZ, LZ + 28].forEach(function (z, i) {
          var y = H - 30 - (i === 1 ? 8 : 0);
          K.rodY(58, z, y + 6, H, .35, M.metal, 6);
          lathe(58, z, [[0, y + 5.6], [2.2, y + 5.6], [2.2, y + 7], [0, y + 7]], 12, M.metal, { step: 99 });
          K.orb(58, y, z, 6.5, M.glass, 16);
          glow(58, y, z, 18, .4);
          spot(58, y, z, 420, .4, .8);
        });
      },
      downs: [[192, 182], [192, 242], [130, 230], [40, 270], [176, 270], [60, 312], [156, 312], [108, 150]]
    };

    var S = ST[current];

    /* ---------------- walls ---------------- */
    K.walls(spec, function (k) {
      piece('wall', 'none');
      if (k === 'D') {
        /* the slot window by the logo wall: a deep reveal in the wall colour, a stone sill */
        piece('window', 'none'); K.windowAt(WINW[0], WINW[1], WSILL, WHEAD, 1);
        box(WINW[0] - 3, WSILL - 1.6, 0, WINW[1] + 3, WSILL, 5, M.stone, 12, 'z');
        piece('wall', 'none');
      }
      if (S[k]) S[k]();
    }, { skirt: {}, cornice: false, bands: S.bands, step: 4 });
    /* wall B's door and coffee point use the glass group, so they are built in the room with the wall's axes */
    group('tallB'); K.within(K.wallFrame(WALLS.B), S.east);

    /* ---------------- floor, desk, lounge, the glass front and the lobby ---------------- */
    K.floor(W, L, 4);
    group('furn');
    S.desk();
    group('furn');
    S.lounge();
    group('furn');
    piece('glass-front', 'none');
    K.glassFront(0, W, RL, 108, { kind: current === 'stone' ? 'band' : current === 'ribbon' ? 'clear' : 'fluted', door: DOOR, m: current === 'ribbon' ? M.wood : current === 'glassblock' ? M.brushed : M.metal, H: H, swing: 78 });
    group('tallC');
    lobby(current === 'ribbon' ? M.wood : M.metal);
    group('furn'); piece('tablet', 'round');
    K.rodY(170, RL - 40, 0, 40, .8, M.metal, 8); lathe(170, RL - 40, [[0, 0], [6, 0], [6, .6], [0, .6]], 16, M.metal, { step: 99 });
    K.within(K.frameOf([170, 40, RL - 40], [1, 0, 0], [0, .8, -.6], [0, .6, .8]), function () { rbox(-5.4, -3.8, -.4, 5.4, 3.8, .4, .3, M.black, 12); plane([-4.9, -3.3, .42], [9.8, 0, 0], [0, 6.6, 0], M.screen, 6); });

    /* ---------------- ceiling ---------------- */
    K.flatCeiling(W, L, H, S.downs, S.slots);
    group('furn');
    S.ceiling();
    S.downs.forEach(function (p) { glows.push([p[0], H - .5, p[1], 5, .3, 'ceil']); spot(p[0], H - 1, p[1], 1100); });
    S.slots.forEach(function (q) { glows.push([(q[0] + q[2]) / 2, H - 1, (q[1] + q[3]) / 2, 30, .12, 'ceil']); line([q[0] + 3, H - 5, (q[1] + q[3]) / 2], [q[2] - 3, H - 5, (q[1] + q[3]) / 2], 14); });
    var CAM = { stone: [[DXC + 34, 196], [DXC - 6, 34, 40]], ribbon: [[DXC + 6, 226], [DXC, 60, 0]], glassblock: [[DXC + 24, 196], [DXC, 52, 10]] }[current];
    return { rug: [70, LZ, 70, LZ], glows: glows, entry: CAM[0], look: CAM[1], eye: 52,
      finish: { sun: current === 'glassblock' ? .45 : .7, sunDir: [.68, -.5, .54], ao: .6, lamp: .45, soft: 220, boxes: BX, casters: [], lines: LN, blobs: BL, spots: SP } };
  }

  var BOXES = {
    all: [
      [[.12, .122, .13], [24, H - 2, 24], [W - 48, 0, 0], [0, 0, RL - 48], [0, -1, 0]],
      [[.1, .1, .104], [20, H - 4, RL + 8], [W - 40, 0, 0], [0, 0, 36], [0, -1, 0]],
      [[.09, .09, .095], [12, 20, RL - 4], [W - 24, 0, 0], [0, 70, 0], [0, 0, -1]],
      /* the slot window: its sky, and a narrow lobe of sun */
      [[.36, .37, .4], [5, WSILL, L - WINW[1]], [0, 0, WINW[1] - WINW[0]], [0, WHEAD - WSILL, 0], [1, 0, 0]],
      [[1.6, 1.45, 1.18], [6, WSILL + .5, L - WINW[1] + .5], [0, 0, WINW[1] - WINW[0] - 1], [0, WHEAD - WSILL - 1, 0], [.68, -.5, .54], 80]
    ],
    ribbon: [[[.08, .08, .085], [30, 6, 120], [W - 60, 0, 0], [0, 0, 120], [0, 1, 0]]]
  };
  var EMIT = { all: { daylight: [2.1, 2.2, 2.4] }, glassblock: { onyx: [1.05, .6, .26] } };

  var spec = {
    id: 'reception', name: 'Office reception', WALLS: WALLS, size: [W, L], H: H, Hc: H, make: make, styles: STYLES,
    openings: [{ wall: 'D', u: WINW, kind: 'window', y: [WSILL, WHEAD], cols: 1 }, { wall: 'B', u: WSD, kind: 'door' }, { wall: 'C', u: LIFTS[0], kind: 'door' }, { wall: 'C', u: LIFTS[1], kind: 'door' }],
    skirt: {},
    tall: { tallB: 'B', tallC: 'C' }, glassCut: { glassB: 'B' },
    through: ['sheer', 'daylight', 'frost'],
    view: {
      exposure: 1.45, balance: [1.0, .985, .965],
      start: { yaw: 34, pitch: 36, mode: 'in' }, centre: [W / 2, 30, 160],
      entry: [DXC + 34, 196], look: [DXC - 6, 34, 40], eye: 52,
      env: [W / 2, 56, 150], rug: [70, LZ, 70, LZ],
      glows: []
    }
  };
  /* the fill lights depend on the theme: the glass-block wall gets a soft one behind it, as daylight does */
  Object.defineProperty(spec, 'softboxes', { enumerable: true, get: function () { return BOXES.all.concat(BOXES[current] || []); } });
  Object.defineProperty(spec, 'emit', { enumerable: true, get: function () { var e = {}, k; for (k in EMIT.all) e[k] = EMIT.all[k]; for (k in EMIT[current] || {}) e[k] = EMIT[current][k]; return e; } });

  spec.ui = {
    tab: 'Reception', title: 'Office reception',
    blurb: 'An 18 by 24 ft office reception behind a glass front: a logo wall with a slot for your logo, the desk before it, a lounge for six, the door into the workspace and a water and coffee point, in three looks that each bring their own desk, seating, lights and walls.',
    strip: [['feature', 1.2], ['stone', 1], ['sofa', .9], ['floor', 1], ['fittings', .6]],
    parts: [
      { id: 'paint', name: 'Walls', note: 'The plaster on the walls', opts: [
        ['warm', 'Warm white', '#efe9df', { paint: '#efe9df' }],
        ['plaster', 'White plaster', '#f6f3ee', { paint: '#f6f3ee' }],
        ['charcoal', 'Charcoal plaster', '#2c2a28', { paint: '#2c2a28' }],
        ['ink', 'Ink', '#262b33', { paint: '#262b33' }],
        ['clay', 'Soft clay', '#d9c8b4', { paint: '#d9c8b4' }],
        ['limewash', 'Ivory limewash', '#e6dac6', { paint: '#e6dac6' }],
        ['umber', 'Warm umber plaster', '#3b312a', { paint: '#3b312a' }]
      ] },
      { id: 'feature', name: 'Feature timber', note: 'The logo wall panels, the ribbed band and the joinery', opts: [
        ['fumed', 'Fumed oak', '#3a2e26', { feature: '#3a2e26', featureGrain: 1 }],
        ['pale', 'Pale oak', '#c8a476', { feature: '#c8a476', featureGrain: 1 }],
        ['walnut', 'Walnut', '#6b4a33', { feature: '#6b4a33', featureGrain: 1 }],
        ['ash', 'White ash', '#ddd0b8', { feature: '#ddd0b8', featureGrain: .8 }],
        ['green', 'Deep green', '#2f4b3c', { feature: '#2f4b3c', featureGrain: 0 }]
      ] },
      { id: 'stone', name: 'Stone', note: 'The desk stone and the worktops', opts: [
        ['green', 'Dark green veined', ['#22352b', '#8fa898'], { stone: '#22352b', vein: '#8fa898' }],
        ['travertine', 'Travertine', ['#d6c4a4', '#a88c63'], { stone: '#d6c4a4', vein: '#a88c63' }],
        ['white', 'White marble', ['#e9e7e2', '#8e8b86'], { stone: '#e9e7e2', vein: '#8e8b86' }],
        ['nero', 'Black marble', ['#232221', '#d6d2ca'], { stone: '#232221', vein: '#d6d2ca' }],
        ['terrazzo', 'Pale terrazzo', ['#ece8e0', '#b8aea0'], { stone: '#ece8e0', vein: '#b8aea0' }]
      ] },
      { id: 'floor', name: 'Floor', note: 'Stone, microcement or terrazzo', opts: [
        ['dark', 'Dark honed stone', ['#3d3b38', '#33312e'], { floor: '#3d3b38', floorB: '#33312e', floorKind: 2 }],
        ['honed', 'Warm honed limestone', ['#cdbb9f', '#bfac8f'], { floor: '#cdbb9f', floorB: '#bfac8f', floorKind: 2 }],
        ['micro', 'Pale microcement', ['#efe9df', '#e4ddd1'], { floor: '#efe9df', floorB: '#e4ddd1', floorKind: 9 }],
        ['terrazzo', 'Pale terrazzo', ['#eceadf', '#b8aea0'], { floor: '#eceadf', floorB: '#b8aea0', floorKind: 4 }],
        ['darkterrazzo', 'Dark terrazzo', ['#3a393b', '#9a948b'], { floor: '#3a393b', floorB: '#9a948b', floorKind: 4 }],
        ['oak', 'Oak planks', ['#a7845c', '#8c6a45'], { floor: '#a7845c', floorB: '#8c6a45', floorKind: 1 }],
        ['warmdark', 'Warm dark limestone slabs', ['#4a4139', '#3f3730'], { floor: '#4a4139', floorB: '#3f3730', floorKind: 3 }],
        ['smoked', 'Smoked oak', ['#5a4330', '#4c3828'], { floor: '#5a4330', floorB: '#4c3828', floorKind: 1 }]
      ] },
      { id: 'sofa', name: 'Lounge upholstery', note: 'The sofa and the chairs in the lounge', opts: [
        ['cognac', 'Cognac leather', '#5e331d', { sofa: '#5e331d', sheen: .5, gloss: .5 }],
        ['boucle', 'Cream bouclé', '#e9e2d4', { sofa: '#e9e2d4', sheen: .3, gloss: 0 }],
        ['white', 'White leather', '#efece6', { sofa: '#efece6', sheen: .4, gloss: .35 }],
        ['charcoal', 'Charcoal wool', '#3d3f43', { sofa: '#3d3f43', sheen: .4, gloss: 0 }],
        ['sage', 'Sage wool', '#7c8b6f', { sofa: '#7c8b6f', sheen: .5, gloss: 0 }],
        ['deepcognac', 'Deep cognac leather', '#3a2216', { sofa: '#3a2216', sheen: .25, gloss: .4 }]
      ] },
      { id: 'accent', name: 'Accent', note: 'The ottomans, the cantilever chairs and the staff chairs', opts: [
        ['green', 'Deep green', '#2f4b3c', { accent: '#2f4b3c' }],
        ['cognac', 'Tobacco leather', '#3b2418', { accent: '#3b2418' }],
        ['deepcognac', 'Deep cognac leather', '#2c1a10', { accent: '#2c1a10' }],
        ['bronze', 'Bronze', '#9a7b4f', { accent: '#9a7b4f' }],
        ['ink', 'Ink blue', '#1f3550', { accent: '#1f3550' }],
        ['ochre', 'Ochre', '#c98a2e', { accent: '#c98a2e' }]
      ] },
      { id: 'fittings', name: 'Metal', note: 'The pendants, the frames, the lifts and the handles', opts: [
        ['bronze', 'Bronze', '#9a7b4f', { metal: [.30, .21, .11], rough: 1.8 }],
        ['chrome', 'Chrome', '#d9dadc', { metal: [.62, .62, .62], rough: .8 }],
        ['black', 'Matt black', '#262626', { metal: [.035, .035, .035], rough: 3.6 }],
        ['steel', 'Brushed steel', '#b8b6b0', { metal: [.50, .50, .49], rough: 2.2 }],
        ['brass', 'Antique brass', '#8f7445', { metal: [.38, .27, .12], rough: 1.7 }]
      ] },
      { id: 'light', name: 'Lamp light', note: 'The colour of the lamps, the downlights and the cove', opts: [
        ['warm', 'Warm', '#f2c98c', { light: 'warm' }],
        ['neutral', 'Neutral', '#f4dcb6', { light: 'neutral' }],
        ['white', 'Cool white', '#f1e8d8', { light: 'white' }]
      ] }
    ],
    looks: [
      { id: 'stone', name: 'Stone monolith', line: 'A 13 ft block of dark green veined stone, riven on its faces and honed on top, floating on a line of light before a lit wall of fluted fumed oak, warm umber plaster, dark limestone slabs, brass, deep cognac leather, brass lamps',
        set: { paint: 'umber', feature: 'fumed', stone: 'green', floor: 'warmdark', sofa: 'deepcognac', accent: 'bronze', fittings: 'brass', light: 'warm' },
        extra: { brushed: '#8a6a45', trim: '#2c2a28', linen: '#ece8e1', ceramic: '#e6e2dc', pot: '#6a5a48', rug: ['#5c4a3a', '#3a2e24', '#b0884f', 0], mirror: '#8a6e4c', tile: '#8c8a86', art: ['#3a3835', '#b0884f', '#d8cfc0'],
          mix: [1.75, .5, 1.3], night: { day: .02, lamps: 2.6, accent: 2.4 }, dayExposure: 1.3, exposure: 1.05 } },
      { id: 'ribbon', name: 'Timber ribbon', line: 'Ribbed pale oak up the logo wall and over a vault of oak fins on black felt from the door to the desk, lit from coves along both walls, ivory limewash on warm honed limestone, a curved ribbed desk, cream bouclé and deep green',
        set: { paint: 'limewash', feature: 'pale', stone: 'white', floor: 'smoked', sofa: 'boucle', accent: 'green', fittings: 'black', light: 'warm' },
        extra: { brushed: '#8a6a45', trim: '#efe6d6', linen: '#efe9df', ceramic: '#ede8df', pot: '#e9e3d6', rug: ['#d9cfbf', '#c4b7a3', '#efe6d6', 0], tile: '#c8a476', art: ['#f6f3ee', '#2f4b3c', '#c8a476'],
          mix: [1.2, .5, .9], night: { day: .02, lamps: 3.2, accent: 2.6 }, dayExposure: 1.5, exposure: 1.0 } },
      { id: 'glassblock', name: 'Glass block', line: 'A curved wall of glowing glass blocks from floor to ceiling wrapping the desk, in an ink room on dark terrazzo, a solid desk of fluted walnut under white marble, tobacco leather cantilever chairs, bronze and fluted glass',
        set: { paint: 'ink', feature: 'ash', stone: 'white', floor: 'darkterrazzo', sofa: 'white', accent: 'deepcognac', fittings: 'bronze', light: 'warm' },
        extra: { c1: '#4a3022', brushed: '#8a6a45', trim: '#262b33', linen: '#f4f1ea', ceramic: '#efede8', pot: '#6b5642', rug: ['#3a3f48', '#262b33', '#8a6a45', 0], tile: '#8a6e4c', mirror: '#8a6e4c', sheen: .5, gloss: .45, art: ['#262b33', '#8a4a2c', '#e8d2a6'],
          mix: [1.1, .9, 1.1], night: { day: .02, lamps: 2.6, accent: 2.4 }, exposure: 1.02 } }
    ]
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = spec;
  else (host.Rooms = host.Rooms || {}).reception = spec;
})(this);
