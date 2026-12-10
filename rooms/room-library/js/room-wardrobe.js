/* The walk-in wardrobe: an original design, 11 ft square under a 9 ft 6 in ceiling, the dressing room
   between a master bedroom and its bath on a builder floor. Wardrobes down both sides (long and short
   hanging, shelves of folded things, shoes, drawers), an island in the middle, a dressing table and a
   full-length mirror on the far wall, the door behind you. Four styles, one for each look.
   Built on js/kit.js, js/forms.js, js/fixtures.js and js/furniture.js. After any change here run:
   node tools/bake.js wardrobe      World: x west to east 0..132, z from the dressing table 0..132. */
(function (host) {
  'use strict';
  var PI = Math.PI;
  var W = 132, L = 132, H = 114;

  var WALLS = {
    A: { len: W, o: [0, 0, 0], U: [1, 0, 0], N: [0, 0, 1] },          // the dressing table and its mirror
    B: { len: L, o: [W, 0, 0], U: [0, 0, 1], N: [-1, 0, 0] },         // wardrobes
    C: { len: W, o: [W, 0, L], U: [-1, 0, 0], N: [0, 0, -1] },        // the door
    D: { len: L, o: [0, 0, L], U: [0, 0, -1], N: [1, 0, 0] }          // wardrobes
  };
  var STYLES = ['champagne', 'white', 'smoked', 'blush'];
  var DEP = 24, MX = 66;
  var MZ = 1.6;                                             // every mirror on the far wall lies in this plane
  /* the far wall, by look: the full-length mirror [x0, x1, y0, y1], the dressing table [x0, x1], the mirror over it */
  var FAR = {
    champagne: { tall: [28, 46, 5, 90], dress: [56, 96], over: { rect: [60, 40, 92, 84] } },
    white:     { tall: [86, 104, 5, 90], dress: [36, 76], over: { round: [56, 63, 17] } },
    smoked:    { tall: [29, 55, 4, 94], dress: [61, 97], over: null },
    blush:     { tall: [86, 104, 5, 90], dress: [36, 76], over: { round: [56, 65, 15.5] } }
  };
  var DOWN = [[36, 40], [96, 40], [36, 96], [96, 96], [66, 122]];
  var SKIRT = { A: [[24, 108]], B: [], C: [[24, 44.4], [87.6, 108]], D: [] };

  function make(K, style) {
    var M = K.M, box = K.box, rbox = K.rbox, lathe = K.lathe, tube = K.tube, plane = K.plane, surf = K.surf, range = K.range,
        lerp = K.lerp, within = K.within, facing = K.facing, piece = K.piece, group = K.group;
    var glows = [];
    var glow = function (x, y, z, r, k, tag) { glows.push([x, y, z, r, k, tag || null]); };

    /* ---------------- shared parts ---------------- */
    function wardrobes(o) {
      var was = K.groupNow();
      group('tallB');                                         // each run is cut down with its wall, so the room shows past it
      piece('wardrobe-east');
      within(K.wallFrame(WALLS.B), function () {
        K.wardrobeRun(0, H - 2, DEP, [{ w: 30, kind: 'long' }, { w: 28, kind: 'hang' }, { w: 26, kind: 'shelves' }, { w: 28, kind: 'hang' }, { w: 20, kind: 'shelves' }], { m: M.joinery, inM: o.inM, shelfM: o.shelfM, edgeM: o.edgeM, glass: o.glass, frameM: o.frameM, lit: o.lit, seed: 3 });
      });
      group('tallD');
      piece('wardrobe-west');
      within(K.wallFrame(WALLS.D), function () {
        K.wardrobeRun(0, H - 2, DEP, [{ w: 22, kind: 'shoes' }, { w: 28, kind: 'drawers' }, { w: 30, kind: 'hang' }, { w: 26, kind: 'shoes' }, { w: 26, kind: 'long' }], { m: M.joinery, inM: o.inM, shelfM: o.shelfM, edgeM: o.edgeM, glass: o.glass, frameM: o.frameM, lit: o.lit, seed: 17 });
      });
      group(was);
    }
    /* the island of drawers. o: topM; z1 where it ends (a short one leaves room for a bench); legs: it stands on
       legs; open: an open end this long, with shelves of baskets; glassCase: a glass case over the watch tray */
    function island(o) {
      piece('island');
      var x0 = 53, x1 = 79, z0 = 46, z1 = o.z1 || 94, y1 = 34, zb = z1 - (o.open || 0), yb = o.legs ? 6.5 : 3.6, short = z1 - z0 < 36;
      if (o.legs) K.legs([[x0 + 1.6, z0 + 1.6], [x1 - 1.6, z0 + 1.6], [x0 + 1.6, z1 - 1.6], [x1 - 1.6, z1 - 1.6]], yb, 'block', M.wood, 1);
      else rbox(x0 + 1, 0, z0 + 1, x1 - 1, 3.6, z1 - 1, .2, M.black, 6);
      rbox(x0, yb, z0, x1, y1, zb, .4, M.joinery, 4);
      var dy = (y1 - yb) / 3, zm = (z0 + zb) / 2, hz = short ? [zm] : [z0 + (zb - z0) * .25, z0 + (zb - z0) * .75];
      [[x0, -1], [x1, 1]].forEach(function (e) {
        [yb + dy, yb + 2 * dy].forEach(function (y) { box(e[0] - .05 * e[1] - .12, y - .12, z0 + 1, e[0] + .05 * e[1] + .12, y + .12, zb - 1, M.black, 8); });
        if (!short) box(e[0] - .1, yb + .4, zm - .12, e[0] + .1, y1 - .4, zm + .12, M.black, 8);
        hz.forEach(function (z) { [.5, 1.5, 2.5].forEach(function (k) {
          rbox(e[0] + e[1] * .1 - .3, yb + dy * k - .3, z - 3.5, e[0] + e[1] * .9 + .3, yb + dy * k + .3, z + 3.5, .2, M.metal, 3);
        }); });
      });
      if (o.open) {                                           // the open end: two shelves between corner posts, a basket on each
        [[x0, z1 - 1.5], [x1 - 1.5, z1 - 1.5]].forEach(function (q) { box(q[0], yb, q[1], q[0] + 1.5, y1, q[1] + 1.5, M.joinery, 8); });
        [yb, yb + (y1 - yb) * .5].forEach(function (y) {
          rbox(x0 + .2, y, zb - .2, x1 - .2, y + 1.1, z1 - .2, .2, M.wood, 6);
          rbox(x0 + 3.5, y + 1.1, zb + 1.6, x1 - 3.5, y + 9.6, z1 - 1.8, 1, M.linen, 3, function (p) { var t = (p[1] - y - 1.1) / 8.5, cx = (x0 + x1) / 2, cz = (zb + z1) / 2; return [cx + (p[0] - cx) * (.9 + .1 * t), p[1], cz + (p[2] - cz) * (.88 + .12 * t)]; });
          rbox(x0 + 3.2, y + 9, zb + 1.3, x1 - 3.2, y + 9.9, z1 - 1.5, .4, M.wood, 4);
        });
      }
      rbox(x0 - .8, y1, z0 - .8, x1 + .8, y1 + 1.6, z1 + .8, .35, o.topM === undefined ? M.stone : o.topM, 2.5);
      var y = y1 + 1.6;
      piece('island-things', 'none');
      K.reseed(21);
      K.tray(x0 + 5, z0 + 6, x1 - 5, z0 + 18, y, M.wood);
      [[x0 + 8, z0 + 10], [x0 + 12, z0 + 13], [x0 + 16, z0 + 10], [x0 + 20, z0 + 14]].forEach(function (p, i) {
        lathe(p[0], p[1], [[0, y + .35], [1.3, y + .35], [1.3, y + .8], [0, y + .8]], 20, i % 2 ? M.metal : M.black, { step: 99 });
      });
      if (o.glassCase) {                                      // watches and rings under glass, lit from the rim
        var c = [x0 + 4.2, z0 + 5.2, x1 - 4.2, z0 + 18.8], ch = 4.4, was = K.groupNow();
        [[c[0], c[1]], [c[2], c[1]], [c[0], c[3]], [c[2], c[3]]].forEach(function (q) { box(q[0] - .18, y, q[1] - .18, q[0] + .18, y + ch, q[1] + .18, M.metal, 8); });
        [[c[0], c[1], c[2], c[1]], [c[0], c[3], c[2], c[3]], [c[0], c[1], c[0], c[3]], [c[2], c[1], c[2], c[3]]].forEach(function (q) {
          box(q[0] - .18, y + ch - .1, q[1] - .18, q[2] + .18, y + ch + .26, q[3] + .18, M.metal, 8);
        });
        plane([c[0] + .4, y + ch - .14, c[1] + .9], [c[2] - c[0] - .8, 0, 0], [0, 0, -.5], M.led, 6);
        glow((x0 + x1) / 2, y + 2, z0 + 12, 9, .05);
        K.group('clear'); box(c[0], y + .05, c[1], c[2], y + ch, c[3], M.clear, 12, 'y'); K.group(was);
      }
      if (short) {
        K.bottle(x0 + 7, z1 - 7, y, 5, 1.4, M.ceramic, 0); K.bottle(x0 + 10, z1 - 5.5, y, 4, 1.2, M.metal, 1);
        K.vase(x1 - 7, z1 - 6, y, 9, 2.4, M.ceramic, 1); K.stems(x1 - 7, z1 - 6, y + 9, 12, 5);
      } else {
        K.bottle(x0 + 8, z1 - 10, y, 5, 1.4, M.ceramic, 0); K.bottle(x0 + 11, z1 - 8, y, 4, 1.2, M.metal, 1);
        K.vase(x1 - 8, (z0 + z1) / 2 + 4, y, 9, 2.4, M.ceramic, 1); K.stems(x1 - 8, (z0 + z1) / 2 + 4, y + 9, 12, 5);
        K.bookStack(x0 + 10, y, (z0 + z1) / 2 + 2, 3, 9, 7, .3);
      }
    }
    /* a round buttoned pouf in the island's place, with a tray of things on it */
    function pouf() {
      piece('island', 'round');
      K.drum(MX, 70, 18.5, 16.5, M.sofa, { footM: M.metal, flutes: 26, fluteDepth: .045 });
      piece('island-things', 'none');
      K.reseed(23);
      K.tray(MX - 8, 64, MX + 8, 76, 16.5, M.metal);
      K.bookStack(MX - 3.5, 16.85, 70, 3, 8, 6, .2);
      K.vase(MX + 4.5, 72, 16.85, 7, 2, M.ceramic, 1); K.stems(MX + 4.5, 72, 23.85, 10, 4);
    }
    /* the dressing table on the far wall. o: topM, front, stool 'drum' | 'ottoman' | 'tufted', legs: it stands on legs */
    function dressing(o) {
      piece('dressing');
      var x0 = F.dress[0], x1 = F.dress[1], xm = (x0 + x1) / 2;
      if (o.legs) {
        K.legs([[x0 + 2, 2.2], [x1 - 2, 2.2], [x0 + 2, 15.8], [x1 - 2, 15.8]], 24, 'pin', M.metal, .55);
        rbox(x0, 24, .4, x1, 30, 18, .4, M.joinery, 4);
        K.fronts(x0 + .4, x1 - .4, 24.3, 29.7, 18, 2, o.front || 'plain', M.joinery, { handles: false });
        [lerp(x0, x1, .25), lerp(x0, x1, .75)].forEach(function (x) { K.ball(x, 27, 18.7, .7, M.metal, 8); });
      } else {
        rbox(x0, 22, 0, x1, 30, 18, .4, M.joinery, 4);
        K.fronts(x0 + .4, x1 - .4, 22.3, 29.7, 18, 2, o.front || 'plain', M.joinery, { handles: false });
        [lerp(x0, x1, .25), lerp(x0, x1, .75)].forEach(function (x) { rbox(x - 3, 25.6, 18.3, x + 3, 26.2, 19, .2, M.metal, 3); });
        plane([x0 + 3, 21.9, 14], [x1 - x0 - 6, 0, 0], [0, 0, 1], M.led, 6);
      }
      rbox(x0 - .4, 30, -.2, x1 + .4, 31.4, 18.8, .3, o.topM === undefined ? M.stone : o.topM, 2.5);
      var y = 31.4;
      piece('dressing-things', 'none');
      K.reseed(37);
      K.tray(x0 + 4, 6, x0 + 16, 12, y, M.metal);
      K.bottle(x0 + 7, 9, y + .35, 5.4, 1.3, M.ceramic, 0); K.bottle(x0 + 11, 9.5, y + .35, 3.6, 1.5, M.metal, 2); K.bottle(x0 + 14, 8.5, y + .35, 4.4, 1, M.ceramic, 1);
      rbox(x1 - 14, y, 5, x1 - 4, y + 3.6, 12, .5, M.wood, 3);
      K.vase(x1 - 8, 9, y + 3.6, 6, 1.6, M.ceramic, 0); K.stems(x1 - 8, 9, y + 9.6, 8, 3);
      piece('stool', 'round');
      if (o.stool === 'drum') K.drum(xm, 28, 7.5, 17, M.sofa, { footM: M.metal });
      else if (o.stool === 'tufted') K.ottoman(xm - 9, 21.5, xm + 9, 34.5, 17, M.sofa, { feet: 'turned', legM: M.metal, lh: 6, legR: 1 });
      else K.ottoman(xm - 9, 22, xm + 9, 34, 17, M.sofa, { feet: 'pin', legM: M.metal, plain: true });
    }
    /* a bench with a leather seat at the island's end */
    function bench() {
      piece('bench');
      K.ottoman(55, 80, 77, 97, 17.5, M.sofa, { feet: 'block', legM: M.black, lh: 6, plain: true });
    }

    /* ---- the mirrors: every one flat on the far wall, in one plane ---- */
    function ring(cx, cy, z, R, r, m) {                       // a ring standing in the wall's plane
      surf(range(64), range(8), function (s, v) {
        var th = s * 2 * PI, ph = v * 2 * PI, k = R + r * Math.cos(ph);
        return [cx + k * Math.cos(th), cy + k * Math.sin(th), z + r * Math.sin(ph)];
      }, m, { n: function (s, v) { var th = s * 2 * PI, ph = v * 2 * PI; return [Math.cos(ph) * Math.cos(th), Math.cos(ph) * Math.sin(th), Math.sin(ph)]; } });
    }
    function disc(cx, cy, z, r0, r1, m) {
      surf(range(64), range(r0 ? 1 : 3), function (s, t) { var th = s * 2 * PI, k = lerp(r0, r1, t); return [cx + k * Math.cos(th), cy + k * Math.sin(th), z]; }, m, { n: function () { return [0, 0, 1]; } });
    }
    function mirrorGlass() {
      var t = F.tall, v = F.over;
      plane([t[0], t[2], MZ], [t[1] - t[0], 0, 0], [0, t[3] - t[2], 0], M.mirror, 4);
      if (v && v.rect) plane([v.rect[0], v.rect[1], MZ], [v.rect[2] - v.rect[0], 0, 0], [0, v.rect[3] - v.rect[1], 0], M.mirror, 4);
      if (v && v.round) disc(v.round[0], v.round[1], MZ, 0, v.round[2], M.mirror);
    }
    /* a framed mirror's frame, with a strip of light behind it all round, facing the wall: a halo */
    function rectFrame(q, fm, halo) {
      rbox(q[0] - .8, q[1] - .8, 0, q[2] + .8, q[3] + .8, 1.5, .3, fm, 4);
      if (halo === false) return;
      var a = q[0] - 2.2, b = q[2] + 2.2, c = q[1] - 2.2, d = q[3] + 2.2;
      [[a, c, b, c + 1.6], [a, d - 1.6, b, d], [a, c, a + 1.6, d], [b - 1.6, c, b, d]].forEach(function (k) {
        plane([k[0], k[1], .7], [0, k[3] - k[1], 0], [k[2] - k[0], 0, 0], M.led, 6);
      });
      glow((q[0] + q[2]) / 2, q[3] + 2, 2, 16, .04, 'A');
    }
    function mirrorFrames(o) {
      var t = F.tall, v = F.over, fm = o.frameM === undefined ? M.metal : o.frameM;
      rectFrame([t[0], t[2], t[1], t[3]], fm, o.halo);
      if (v && v.rect) rectFrame(v.rect, fm, o.halo);
      if (v && v.round) {
        var c = v.round;
        disc(c[0], c[1], .9, 0, c[2] + .2, fm);
        if (o.bulbs) {                                        // a wide rim set with bulbs, as in a dressing room
          disc(c[0], c[1], 1.3, c[2], c[2] + 4.6, fm); ring(c[0], c[1], 1.1, c[2] + 4.6, .55, fm); ring(c[0], c[1], 1.3, c[2] + .1, .45, fm);
          for (var i = 0; i < o.bulbs; i++) { var th = (i + .5) / o.bulbs * 2 * PI; K.ball(c[0] + (c[2] + 2.4) * Math.cos(th), c[1] + (c[2] + 2.4) * Math.sin(th), 2.2, 1.05, M.bulb, 8); }
          glow(c[0], c[1], 3, c[2] + 6, .07, 'A');
        } else {
          ring(c[0], c[1], 1.2, c[2] + .3, 1, fm);
          surf(range(64), [0, 1], function (s, k) { var th = s * 2 * PI, r = c[2] + 1.6 + 1.5 * k; return [c[0] + r * Math.cos(th), c[1] + r * Math.sin(th), .6]; }, M.led, { n: function () { return [0, 0, -1]; } });
          glow(c[0], c[1] + c[2], 2, 16, .04, 'A');
        }
      }
    }

    /* ================= the four styles ================= */
    var F = FAR[style] || FAR[STYLES[0]];
    var ST = {};
    /* ---- champagne glass: walnut wardrobes behind bronze-framed glass, a walnut island with a black
            marble top and a glass case of watches, a velvet stool, rings of light ---- */
    ST.champagne = {
      bands: function (k) { return k === 'A' ? [[0, H, M.feature]] : [[0, H, M.paint]]; },
      A: function () { K.panels(51, 106, 8, 104, 2, 3, M.feature); },
      furnish: function () {
        wardrobes({ glass: true, frameM: M.metal, inM: M.wood, shelfM: M.wood });
        island({ topM: M.stone, glassCase: true });
        dressing({ topM: M.stone, stool: 'drum' });
        piece('light', 'none'); K.ringLight(MX, 70, H, 29, 15, 10); glow(MX, 83, 70, 26, .07);
        piece('rug', 'rug'); K.rug(38, 30, 94, 110, false);
      },
      mirrorFrame: { frameM: M.metal }
    };
    /* ---- white and oak: open white wardrobes with oak insides lit from the uprights, an oak-topped island on
            legs with baskets in its open end, a round mirror, a linen pouf, a woven dome ---- */
    ST.white = {
      bands: function () { return [[0, H, M.paint]]; },
      A: function () { K.flutes(30, 102, 0, H, 0, { pitch: 2, depth: .5, gap: .16, m: M.feature }); },
      furnish: function () {
        wardrobes({ glass: false, inM: M.wood, shelfM: M.wood, lit: true });
        island({ topM: M.wood, legs: true, open: 13 });
        dressing({ topM: M.wood, stool: 'ottoman' });
        piece('light', 'none'); K.domeLight(MX, 70, H, 31, 13, M.linen); glow(MX, 81, 70, 24, .08);
        piece('rug', 'rug'); K.rug(38, 30, 94, 110, false);
      },
      mirrorFrame: { frameM: M.wood }
    };
    /* ---- smoked and black: charcoal wardrobes behind black-framed glass, a short black island with grey
            stone and a leather bench, a wide full-length mirror in a slatted wall, a bar of light ---- */
    ST.smoked = {
      bands: function (k) { return k === 'A' ? [[0, H, M.feature]] : [[0, H, M.paint]]; },
      skirt: { A: [], B: [], C: SKIRT.C, D: [] },
      A: function () {                                        // slats that stop short of the mirror, so its halo falls on a plain wall
        var t = F.tall, m = 3.6;
        for (var u = 28; u + 1.6 <= 104; u += 2.8) {
          if (u + 1.6 < t[0] - m || u > t[1] + m) box(u, 0, 0, u + 1.6, H, 1.2, M.wood, 7, 'zyY');
          else { if (t[2] - m > 2) box(u, 0, 0, u + 1.6, t[2] - m, 1.2, M.wood, 7, 'zy'); box(u, t[3] + m, 0, u + 1.6, H, 1.2, M.wood, 7, 'zY'); }
        }
      },
      furnish: function () {
        wardrobes({ glass: true, frameM: M.black, inM: M.feature, shelfM: M.wood, lit: true });
        island({ topM: M.stone, z1: 76 });
        bench();
        dressing({ topM: M.stone, stool: 'drum' });
        piece('light', 'none'); K.barLight(MX - 22, MX + 22, 70, H, 33, M.black); glow(MX, 79, 70, 24, .07);
        piece('rug', 'rug'); K.rug(38, 30, 94, 110, false);
      },
      mirrorFrame: { frameM: M.black }
    };
    /* ---- blush boutique: blush lacquer fronts round ivory insides, gold rails and shelf edges, a dressing table
            on gold legs under a mirror ringed with bulbs, a buttoned pouf under a chandelier ---- */
    ST.blush = {
      bands: function (k) { return k === 'A' ? [[0, H, M.trim]] : [[0, H, M.paint]]; },
      A: function () { K.panels(26, 81, 8, 104, 2, 3, M.trim); },
      furnish: function () {
        wardrobes({ glass: false, inM: M.linen, shelfM: M.linen, edgeM: M.metal, lit: false });
        pouf();
        dressing({ topM: M.stone, stool: 'tufted', front: 'panel', legs: true });
        piece('light', 'none'); K.chandelier(MX, 70, H, 34, 8, 13); glow(MX, 82, 70, 24, .08);
        piece('rug', 'rug'); K.rug(38, 30, 94, 110, false);
      },
      mirrorFrame: { frameM: M.metal, halo: false, bulbs: 14 }
    };

    var S = ST[style] || ST[STYLES[0]];

    K.walls(spec, function (k) {
      piece('wall', 'none');
      if (k === 'C') K.door(48, 84, 84);
      if (S[k]) S[k]();
      if (k === 'A') mirrorFrames(S.mirrorFrame);
    }, { cornice: false, bands: S.bands, skirt: S.skirt });

    K.floor(W, L, 2.2);
    group('furn');
    S.furnish();

    group('mirror');
    piece('mirror', 'none');
    mirrorGlass();

    K.flatCeiling(W, L, H, DOWN, [], { gap: 1 });
    /* each look's own ceiling over the aisle: a walnut panel in a bronze frame, oak slats, two beams, a moulded frame and rose */
    ({ champagne: function () { K.ceilingDetail('panel', W, L, H, { rect: [30, 24, 102, 112], m: M.feature, frameM: M.metal, downs: DOWN.concat([[MX, 70, 4.6]]) }); },
       white: function () { K.ceilingDetail('slats', W, L, H, { area: [28, 8, 104, 126], w: 2.2, gap: 1.8, m: M.wood, downs: DOWN.concat([[MX, 70, 3]]) }); },
       smoked: function () { K.ceilingDetail('beams', W, L, H, { n: 2, along: 'z', rect: [26, .5, 106, L - .5], w: 4.5, d: 5, m: M.wood }); },
       blush: function () { K.ceilingDetail('frame', W, L, H, { rect: [30, 26, 102, 114], m: M.trim, at: [MX, 70], r: 16 }); } }[style] || function () {})();
    DOWN.forEach(function (p) { glows.push([p[0], H - .5, p[1], 4.5, .3, 'ceil']); });
    return { rug: [38, 30, 94, 110], glows: glows };
  }

  var spec = {
    id: 'wardrobe', name: 'Walk-in wardrobe', WALLS: WALLS, size: [W, L], H: H, Hc: H, make: make, styles: STYLES,
    openings: [{ wall: 'C', u: [48, 84], kind: 'door' }],
    skirt: SKIRT,
    tall: { tallB: 'B', tallD: 'D' },
    emit: { downlight: [90, 70, 43] }, beam: { downlight: 7 },
    softboxes: [
      [[.30, .305, .315], [26, H - 3, 20], [80, 0, 0], [0, 0, 96], [0, -1, 0]],
      [[.12, .123, .128], [36, 20, L - 2], [60, 0, 0], [0, 64, 0], [0, 0, -1]]
    ],
    view: {
      exposure: 1.45, balance: [1.0, .985, .965],
      start: { yaw: -30, pitch: 42 }, centre: [66, 34, 66], frame: 1.2,
      entry: [34, 118], look: [92, 50, 12],
      env: [66, 54, 66], rug: [38, 30, 94, 110],
      mirror: { p: [MX, 62, MZ], n: [0, 0, 1], gap: 6, wall: 'A', pts: [[28, 5, MZ], [104, 5, MZ], [28, 92, MZ], [104, 92, MZ], [MX, 48, MZ], [40, 48, MZ], [92, 48, MZ], [MX, 84, MZ]] },
      glows: []
    }
  };

  spec.ui = {
    tab: 'Wardrobe', title: 'Walk-in wardrobe',
    blurb: 'An 11 ft square dressing room: wardrobes down both sides, an island in the middle, a dressing table and a full-length mirror.',
    strip: [['joinery', 1.6], ['inside', .8], ['paint', 1], ['stone', .6], ['stool', .6]],
    parts: [
      { id: 'joinery', name: 'Wardrobes', note: 'The wardrobes, the island and the dressing table', opts: [
        ['walnut', 'Walnut', '#5c3d29', { joinery: '#5c3d29', joineryGrain: 1 }],
        ['white', 'White lacquer', '#ebe7df', { joinery: '#ebe7df', joineryGrain: 0 }],
        ['charcoal', 'Charcoal', '#383735', { joinery: '#383735', joineryGrain: 0 }],
        ['blush', 'Blush lacquer', '#e2c3b8', { joinery: '#e2c3b8', joineryGrain: 0 }],
        ['oak', 'Oak', '#b08a5c', { joinery: '#b08a5c', joineryGrain: 1 }],
        ['sage', 'Sage lacquer', '#9fab92', { joinery: '#9fab92', joineryGrain: 0 }]
      ] },
      { id: 'inside', name: 'Inside and shelves', note: 'The backs and shelves inside', opts: [
        ['oak', 'Oak', '#b48d5f', { wood: '#b48d5f', woodGrain: 1 }],
        ['walnut', 'Walnut', '#6a4630', { wood: '#6a4630', woodGrain: 1 }],
        ['smoked', 'Smoked oak', '#4a3a2c', { wood: '#4a3a2c', woodGrain: .9 }],
        ['ash', 'Pale ash', '#cdb592', { wood: '#cdb592', woodGrain: .8 }]
      ] },
      { id: 'paint', name: 'Walls', note: 'The paint and the wall behind the mirror', opts: [
        ['greige', 'Warm greige', '#d8d0c3', { paint: '#d8d0c3', feature: '#b9ab96' }],
        ['white', 'Soft white', '#efede8', { paint: '#efede8', feature: '#c9b08b' }],
        ['grey', 'Pale grey', '#cfcdc8', { paint: '#cfcdc8', feature: '#4a4947' }],
        ['blush', 'Blush', '#ead6cd', { paint: '#ead6cd', feature: '#d9b9ad' }],
        ['taupe', 'Taupe', '#b9ab9a', { paint: '#b9ab9a', feature: '#7d6a58' }]
      ] },
      { id: 'stone', name: 'Tops', note: 'The island and the dressing table', opts: [
        ['nero', 'Black marble', ['#232221', '#d6d2ca'], { stone: '#232221', vein: '#d6d2ca' }],
        ['statuario', 'White marble', ['#ecebe6', '#8e8b86'], { stone: '#ecebe6', vein: '#8e8b86' }],
        ['grey', 'Grey stone', ['#a19d96', '#6e6a64'], { stone: '#a19d96', vein: '#6e6a64' }],
        ['travertine', 'Travertine', ['#d6c4a4', '#a88c63'], { stone: '#d6c4a4', vein: '#a88c63' }]
      ] },
      { id: 'floor', name: 'Floor', note: 'Marble, wood or tiles', opts: [
        ['botticino', 'Beige marble', ['#ddd0ba', '#ad9878'], { floor: '#ddd0ba', floorB: '#ad9878', floorKind: 0 }],
        ['statuario', 'White marble', ['#e8e6e1', '#98948d'], { floor: '#e8e6e1', floorB: '#98948d', floorKind: 0 }],
        ['oak', 'Oak planks', ['#b8946a', '#9c774f'], { floor: '#b8946a', floorB: '#9c774f', floorKind: 1 }],
        ['grey', 'Grey tiles', ['#8d8a85', '#a19e98'], { floor: '#8d8a85', floorB: '#a19e98', floorKind: 3 }]
      ] },
      { id: 'stool', name: 'Stool and rug', note: 'The velvet of the stool, and the rug', opts: [
        ['olive', 'Olive', '#6f7650', { sofa: '#6f7650', sheen: 1.2, gloss: .2, rug: ['#d8cfbe', '#a49379', '#ece6da', 0] }],
        ['rose', 'Rose', '#c98f86', { sofa: '#c98f86', sheen: 1.2, gloss: .2, rug: ['#eadcd2', '#cf9d93', '#f4ece6', 0] }],
        ['ivory', 'Ivory', '#e6dfd2', { sofa: '#e6dfd2', sheen: .3, gloss: 0, rug: ['#e5ddcf', '#c9bca6', '#f1ece2', 0] }],
        ['ink', 'Ink', '#2d3547', { sofa: '#2d3547', sheen: 1.2, gloss: .2, rug: ['#5b5955', '#45433f', '#8e8a83', 4] }]
      ] },
      { id: 'fittings', name: 'Metal', note: 'Frames, rails and handles', opts: [
        ['champagne', 'Champagne', '#b59a6e', { metal: [.42, .33, .19], rough: 1.6 }],
        ['gold', 'Brushed gold', '#c39a52', { metal: [.56, .40, .17], rough: 1.5 }],
        ['nickel', 'Brushed nickel', '#b8b6b0', { metal: [.50, .50, .48], rough: 2.2 }],
        ['black', 'Matt black', '#262626', { metal: [.035, .035, .035], rough: 3.6 }]
      ] },
      { id: 'light', name: 'Lamp light', note: 'The colour of the strips and downlights', opts: [
        ['warm', 'Warm', '#f2c98c', { light: 'warm' }],
        ['neutral', 'Neutral', '#f4dcb6', { light: 'neutral' }],
        ['white', 'Soft white', '#f1e8d8', { light: 'white' }]
      ] }
    ],
    looks: [
      { id: 'champagne', name: 'Champagne glass', line: 'Walnut behind bronze-framed glass, black marble, velvet',
        set: { joinery: 'walnut', inside: 'walnut', paint: 'greige', stone: 'nero', floor: 'botticino', stool: 'olive', fittings: 'champagne', light: 'warm' },
        extra: { trim: '#efebe4', linen: '#ede6da', fabric: '#c9b79c', accent: '#7d5a44', drape: '#3a3734', ceramic: '#e6ded0', pot: '#b9a58a', mix: [1, 1], dayExposure: 1.2, exposure: 1.04 } },
      { id: 'white', name: 'White & oak', line: 'Open white wardrobes, lit oak insides, an oak island',
        set: { joinery: 'white', inside: 'oak', paint: 'white', stone: 'statuario', floor: 'oak', stool: 'ivory', fittings: 'nickel', light: 'neutral' },
        extra: { trim: '#f0eee9', linen: '#efebe3', fabric: '#b9c3cc', accent: '#c98f86', drape: '#2f3d58', ceramic: '#ebe6dd', pot: '#d8d1c4', mix: [1, 1], exposure: 1 } },
      { id: 'smoked', name: 'Smoked & black', line: 'Charcoal behind black glass frames, grey stone, a bar light',
        set: { joinery: 'charcoal', inside: 'smoked', paint: 'grey', stone: 'grey', floor: 'grey', stool: 'ink', fittings: 'black', light: 'neutral' },
        extra: { trim: '#e9e7e2', linen: '#e3dfd8', fabric: '#9aa0a8', accent: '#8a5232', drape: '#262524', ceramic: '#e3dfd8', pot: '#3b3a38', mix: [1.05, 1.05], dayExposure: 1.25, exposure: 1.08 } },
      { id: 'blush', name: 'Blush boutique', line: 'Blush lacquer, gold rails, white marble, a chandelier',
        set: { joinery: 'blush', inside: 'ash', paint: 'blush', stone: 'statuario', floor: 'statuario', stool: 'rose', fittings: 'gold', light: 'warm' },
        extra: { trim: '#f3ede8', linen: '#f4eee8', fabric: '#e8d2c8', accent: '#9c4a52', drape: '#f0e6dc', ceramic: '#efe6de', pot: '#c99a85', mix: [1, 1], exposure: 1 } }
    ]
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = spec;
  else (host.Rooms = host.Rooms || {}).wardrobe = spec;
})(this);
