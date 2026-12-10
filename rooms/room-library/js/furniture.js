/* Furniture for the library rooms, on top of js/kit.js, js/forms.js and js/fixtures.js: dining chairs,
   dining tables, cabinet fronts, sideboards and a crockery unit with glass uppers. Same conventions:
   inches, y up; wall pieces in wall axes (u along, y up, d into the room). Load after fixtures.js. */
(function (host) {
  'use strict';
  var kit = (typeof module !== 'undefined' && module.exports) ? require('./kit.js') : host.RoomKit;
  var before = kit.forms;
  kit.forms = function (K) {
    if (before) before(K);
    var M = K.M, PI = K.PI, box = K.box, rbox = K.rbox, lathe = K.lathe, tube = K.tube, plane = K.plane, surf = K.surf,
        range = K.range, lerp = K.lerp;
    var cl = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };

    /* ================= chairs ================= */
    /* A dining chair in its own frame: centred on x = 0, its back at z = 0, the front of the seat at z = d.
       o.kind: 'uph' an upholstered seat and curved back on tapered legs; 'shell' a thin moulded shell on
       pin legs; 'cane' a timber frame with a cane back and a pad; 'spindle' timber with a row of spindles.
       o.m the upholstery (or the shell), o.frameM the timber or the legs, o.seat, o.backH, o.lean, o.arch */
    function diningChair(w, d, o) {
      o = o || {};
      var kind = o.kind || 'uph', m = o.m === undefined ? M.sofa : o.m, fm = o.frameM === undefined ? M.wood : o.frameM;
      var seat = o.seat || 18.5, backH = o.backH || 34, hw = w / 2, lean = o.lean === undefined ? 2.4 : o.lean, arch = o.arch || 0;
      var zb = function (y) { return -lean * cl((y - seat) / (backH - seat)); };          // how far the back leans at height y
      var leg = function (x, z, h, dx, dz, r0, r1, mm) {
        tube(function (s) { return [x + dx * s, h * (1 - s), z + dz * s]; }, function (s) { return lerp(r0, r1, s); }, 3, 10, mm);
      };
      if (kind === 'uph' || kind === 'shell') {
        var shell = kind === 'shell', th = shell ? .7 : 2.6, sm = shell ? m : m;
        if (shell) {
          [[-hw + 2.2, d - 2.4, -.9, .9], [hw - 2.2, d - 2.4, .9, .9], [-hw + 2.4, 2.6, -.9, -1.1], [hw - 2.4, 2.6, .9, -1.1]].forEach(function (p) {
            leg(p[0], p[1], seat - 1.6, p[2], p[3], .36, .3, fm);
          });
          rbox(-hw + 2.6, seat - 2.4, 2.4, hw - 2.6, seat - 1.4, d - 2.4, .3, fm, 4);        // the frame under the shell
        } else {
          [[-hw + 1.7, d - 1.9, -.3, .5], [hw - 1.7, d - 1.9, .3, .5], [-hw + 1.8, 1.9, -.4, -1.4], [hw - 1.8, 1.9, .4, -1.4]].forEach(function (p) {
            leg(p[0], p[1], seat - 3.6, p[2], p[3], .82, .5, fm);
          });
        }
        /* the seat: a soft cushion, or a thin dished shell */
        if (shell) rbox(-hw + .6, seat - 1.4, 1.2, hw - .6, seat - .6, d, .38, sm, 2.2, function (p) {
          var u = p[0] / hw, v = (p[2] - 1.2) / (d - 1.2);
          return [p[0], p[1] + .9 * u * u * u * u + .5 * (1 - v) * (1 - v) - .35 * Math.pow(v, 6), p[2]];
        });
        else K.soft(-hw + .5, seat - 4.2, 2.2, hw - .5, seat, d, 1.8, sm, { crown: .8, seed: w * 3 });
        /* the back: wraps round a little, leans back, rounds over at the top */
        rbox(-hw + (shell ? .6 : .9), seat - (shell ? 1.4 : 2), -th / 2, hw - (shell ? .6 : .9), backH, th / 2, shell ? .34 : 1.25, sm, shell ? 2 : 2.4, function (p) {
          var u = p[0] / hw, t = cl((p[1] - seat) / (backH - seat));
          return [p[0], p[1] + arch * (1 - u * u) * t, p[2] + 2.2 * u * u * (shell ? 1.3 : 1) + zb(p[1]) + 1.4];
        });
        if (shell) surf(range(16), [0, 1], function (s, t) {                              // the fold where the back meets the seat
          var x = lerp(-hw + 1, hw - 1, s), u = x / hw;
          return [x, seat - 1.2 + 1.6 * t, 1.3 + 2.2 * u * u * 1.3 * t + (1 - t) * .2];
        }, sm, { out: function () { return [0, 1, 1]; } });
        if (!shell && o.roll) tube(function (s) { var x = lerp(-hw + 1.6, hw - 1.6, s), u = x / hw; return [x, backH + arch * (1 - u * u) - .9, 2.2 * u * u + zb(backH) + 1.9]; }, function (s) { return 1.5 - .5 * Math.pow(Math.abs(2 * s - 1), 6); }, 30, 12, sm);
        if (!shell && o.piping !== undefined) tube(function (s) { var x = lerp(-hw + 1, hw - 1, s); return [x, seat - .35, d - .1]; }, .28, 20, 6, o.piping);
        if (o.piping !== undefined) tube(function (s) { var x = lerp(-hw + 1.2, hw - 1.2, s), u = x / hw; return [x, backH + arch * (1 - u * u) - .05, 2.2 * u * u + zb(backH) + 1.4]; }, .3, 30, 6, o.piping);
        return;
      }
      /* timber chairs: back posts that lean, front legs, a seat frame, a top rail that bows back */
      var px = hw - 1.1, r = .78;
      [-px, px].forEach(function (x) {
        tube(function (s) { var y = backH * s; return [x, y, 1.1 + zb(y) + (s < .3 ? -.9 * (1 - s / .3) : 0)]; }, r, 10, 10, fm);
        leg(x * .98, d - 1.2, seat - 1.3, 0, .3, r, .62, fm);
      });
      rbox(-hw + .3, seat - 3.2, .4, hw - .3, seat - 1.3, d - .3, .3, fm, 5);                 // the seat rails
      var rail = function (y, rr) { tube(function (s) { var x = lerp(-px, px, s); return [x, y, 1.1 + zb(y) - 1.5 * Math.sin(PI * s)]; }, rr, 18, 8, fm); };
      rail(backH - 1.3, 1.05); rail(seat + 4.2, .6);
      if (kind === 'cane') {
        plane([-hw + .8, seat - 1.28, d - .9], [w - 1.6, 0, 0], [0, 0, -(d - 2)], M.cane, 2);
        [1, -1].forEach(function (side) {
          surf(range(16), range(6), function (s, t) {
            var x = lerp(-px + .6, px - .6, s), y = lerp(seat + 4.8, backH - 2.2, t);
            return [x, y, 1.1 + zb(y) - 1.5 * Math.sin(PI * (x + px) / (2 * px)) + side * .12];
          }, M.cane, { out: function () { return [0, 0, side]; } });
        });
        K.soft(-hw + 1.2, seat - 1.3, 2, hw - 1.2, seat + 1.1, d - .6, .9, m, { crown: .5, seed: w * 5 });
      } else {
        rbox(-hw + .4, seat - 1.4, .3, hw - .4, seat, d - .2, .45, fm, 3);                    // a solid seat
        var n = o.spindles || 5;
        for (var i = 0; i < n; i++) (function (k) {
          var x = lerp(-px + 1.6, px - 1.6, k), s0 = (x + px) / (2 * px);
          tube(function (s) { var y = lerp(seat + 4.6, backH - 1.8, s); return [x, y, 1.1 + zb(y) - 1.5 * Math.sin(PI * s0)]; }, .36, 6, 8, fm);
        })(i / (n - 1));
        if (o.pad) K.soft(-hw + 1.2, seat - .1, 2, hw - 1.2, seat + 1.6, d - .8, .7, m, { crown: .4, seed: w * 7 });
      }
    }

    /* A bench: a soft or timber seat on a frame, x0..x1 by z0..z1. o.m the seat, o.frameM, o.soft */
    function bench(x0, z0, x1, z1, h, o) {
      o = o || {};
      var fm = o.frameM === undefined ? M.wood : o.frameM;
      if (o.metal) {
        [x0 + 2, x1 - 3].forEach(function (x) {
          box(x, 0, z0 + 1, x + 1, h - 2, z0 + 2, fm, 6); box(x, 0, z1 - 2, x + 1, h - 2, z1 - 1, fm, 6);
          box(x, h - 3, z0 + 1, x + 1, h - 2, z1 - 1, fm, 6); box(x, 0, z0 + 1, x + 1, .8, z1 - 1, fm, 6);
        });
      } else K.legs([[x0 + 2.5, z0 + 2.5], [x1 - 2.5, z0 + 2.5], [x0 + 2.5, z1 - 2.5], [x1 - 2.5, z1 - 2.5]], h - 2.5, 'peg', fm, .95);
      if (o.soft) K.soft(x0, h - 3, z0, x1, h + .8, z1, 1.6, o.m === undefined ? M.sofa : o.m, { crown: .6, seed: 31 });
      else rbox(x0, h - 2.2, z0, x1, h, z1, .5, o.m === undefined ? M.wood : o.m, 3);
    }

    /* ================= tables ================= */
    /* A dining table round (cx, cz), lx long in x and lz deep in z, top at h.
       o.top: 'rect' | 'oval' (a superellipse of exponent o.n, 2 an ellipse) | 'round'
       o.base: 'legs' (tapered, with an apron) | 'slab' (two slab ends) | 'pedestal' | 'twin' (two pedestals) | 'frame' (a square metal frame)
       o.m the top, o.baseM the base, o.th the top's thickness, o.edge its radius */
    function diningTable(cx, cz, lx, lz, h, o) {
      o = o || {};
      var m = o.m === undefined ? M.wood : o.m, bm = o.baseM === undefined ? m : o.baseM, th = o.th || 1.6, top = o.top || 'rect', base = o.base || 'legs';
      var x0 = cx - lx / 2, x1 = cx + lx / 2, z0 = cz - lz / 2, z1 = cz + lz / 2, yb = h - th;
      if (top === 'rect') rbox(x0, yb, z0, x1, h, z1, o.edge === undefined ? .45 : o.edge, m, 3);
      else K.seSlab(cx, cz, lx / 2, lz / 2, top === 'round' ? 2 : (o.n || 2), yb, h, o.edge === undefined ? .55 : o.edge, m, 96);
      if (base === 'legs') {
        var ix = o.inset === undefined ? 3.5 : o.inset;
        rbox(x0 + ix - .6, yb - 3.6, z0 + ix - .6, x1 - ix + .6, yb, z1 - ix + .6, .25, bm, 5);
        [[x0 + ix, z0 + ix], [x1 - ix, z0 + ix], [x0 + ix, z1 - ix], [x1 - ix, z1 - ix]].forEach(function (p) {
          rbox(p[0] - 1.2, 0, p[1] - 1.2, p[0] + 1.2, yb, p[1] + 1.2, .3, bm, 4, function (q) {
            var t = 1 - q[1] / yb, k = .45 * t * t;
            return [p[0] + (q[0] - p[0]) * (1 - k), q[1], p[1] + (q[2] - p[1]) * (1 - k)];
          });
        });
      } else if (base === 'slab') {
        var ins = o.inset === undefined ? 9 : o.inset, et = o.end || 3;
        [x0 + ins, x1 - ins - et].forEach(function (x) { rbox(x, 0, z0 + 4, x + et, yb + .05, z1 - 4, .35, bm, 4); });
        rbox(x0 + ins + et - .1, yb - 4, cz - 1.2, x1 - ins - et + .1, yb - .1, cz + 1.2, .25, bm, 5);
      } else if (base === 'pedestal' || base === 'twin') {
        var ped = function (px, fr) {
          lathe(px, cz, [[0, 0], [fr, 0], [fr, .9], [fr * .9, 1.6], [fr * .45, 4.5], [3.4, 9], [2.9, yb * .5], [3.3, yb - 5], [fr * .6, yb - 1], [fr * .62, yb], [0, yb]], 48, bm, { step: 3 });
        };
        if (base === 'pedestal') ped(cx, o.foot || Math.min(lx, lz) * .3);
        else { var off = o.off || lx * .26; ped(cx - off, o.foot || lz * .3); ped(cx + off, o.foot || lz * .3); rbox(cx - off, yb - 2.6, cz - 1.4, cx + off, yb - .1, cz + 1.4, .3, bm, 5); }
      } else if (base === 'frame') {
        var f = o.inset === undefined ? 4 : o.inset, t2 = 1.25;
        [x0 + f, x1 - f - t2].forEach(function (x) {
          box(x, 0, z0 + f, x + t2, yb, z0 + f + t2, bm, 6); box(x, 0, z1 - f - t2, x + t2, yb, z1 - f, bm, 6);
          box(x, yb - 2.5, z0 + f, x + t2, yb, z1 - f, bm, 6);
        });
        box(x0 + f, yb - 2.5, z0 + f, x1 - f, yb, z0 + f + t2, bm, 6); box(x0 + f, yb - 2.5, z1 - f - t2, x1 - f, yb, z1 - f, bm, 6);
      }
    }

    /* ================= cabinets ================= */
    /* Cabinet fronts across u0..u1 at depth d (wall axes), n doors from y0 to y1.
       kind: 'flute' | 'cane' | 'panel' (a raised moulded panel) | 'rib' (wide ribs) | 'plain' (handle-less with a groove) */
    function fronts(u0, u1, y0, y1, d, n, kind, m, o) {
      o = o || {};
      var w = (u1 - u0) / n, hm = o.handleM === undefined ? M.metal : o.handleM;
      for (var i = 0; i < n; i++) {
        var a = u0 + i * w + .12, b = u0 + (i + 1) * w - .12;
        if (kind === 'flute') { rbox(a, y0, d - .3, b, y1, d + .3, .2, m, 4); K.flutes(a + .4, b - .4, y0 + .4, y1 - .4, d + .25, { pitch: 1.5, depth: .45, gap: .1, m: m }); }
        else if (kind === 'rib') { rbox(a, y0, d - .3, b, y1, d + .3, .2, m, 4); K.slats(a + .6, b - .6, y0 + .6, y1 - .6, d + .25, { w: 1.4, gap: .5, depth: .5, m: m }); }
        else if (kind === 'cane') {
          rbox(a, y0, d - .3, b, y1, d + .5, .25, m, 4);
          plane([a + 1.8, y0 + 1.8, d + .52], [b - a - 3.6, 0, 0], [0, y1 - y0 - 3.6, 0], M.cane, 2);
          [[a + 1.5, a + 1.8], [b - 1.8, b - 1.5]].forEach(function (q) { box(q[0], y0 + 1.5, d + .3, q[1], y1 - 1.5, d + .6, m, 8, 'z'); });
        } else if (kind === 'panel') {
          rbox(a, y0, d - .3, b, y1, d + .4, .2, m, 4);
          K.panel(a + 2.2, y0 + 2.2, b - 2.2, y1 - 2.2, m, d + .4, [[0, 0], [0, .25], [.45, .45], [1, .45], [1.4, .1], [1.4, 0]]);
        } else {
          rbox(a, y0, d - .3, b, y1, d + .4, .2, m, 4);
        }
        if (o.handles !== false) {
          var hu = (i % 2 === 0 && n > 1) ? b - 2 : a + 2;
          if (n === 1) hu = (a + b) / 2;
          var hy = o.handleY === undefined ? (y1 - y0 > 20 ? y0 + (y1 - y0) * .55 : (y0 + y1) / 2) : o.handleY;
          if (o.knob) K.ball(hu, hy, d + 1, .65, hm, 10);
          else tube(function (s) { return [hu, hy - 3 + 6 * s, d + 1.1]; }, .3, 4, 8, hm);
          if (!o.knob) [-1, 1].forEach(function (e) { tube(function (s) { return [hu, hy + e * 2.6, d + .4 + .7 * s]; }, .2, 2, 6, hm); });
        }
      }
      for (var j = 1; j < n; j++) box(u0 + j * w - .12, y0 + .2, d - .3, u0 + j * w + .12, y1 - .2, d + .05, M.black, 8, 'z');
    }
    /* A sideboard against a wall (wall axes) from u0 to u1, top at h, dep deep.
       o.m the carcass, o.topM the top, o.front the fronts' kind, o.n doors, o.legs 'pin' | 'peg' | 'block' | 'plinth', o.lift */
    function sideboard(u0, u1, h, dep, o) {
      o = o || {};
      var m = o.m === undefined ? M.joinery : o.m, tm = o.topM === undefined ? m : o.topM, lift = o.lift === undefined ? 7 : o.lift, tt = o.topTh || 1.4;
      rbox(u0, lift, 0, u1, h - tt, dep, .4, m, 4);
      fronts(u0 + .6, u1 - .6, lift + .6, h - tt - .6, dep, o.n || 3, o.front || 'plain', m, { handleM: o.handleM, knob: o.knob, handles: o.handles });
      rbox(u0 - .4, h - tt, -.2, u1 + .4, h, dep + .6, .3, tm, 2.5);
      var legs = o.legs || 'peg', lm = o.legM === undefined ? m : o.legM;
      if (legs === 'plinth') box(u0 + 1.2, 0, 0, u1 - 1.2, lift, dep - 2, M.black, 8, 'zY');
      else if (legs === 'pin') K.legs([[u0 + 3, 3], [u1 - 3, 3], [u0 + 3, dep - 3], [u1 - 3, dep - 3]], lift, 'pin', lm, .5);
      else if (legs === 'block') K.legs([[u0 + 3, 4], [u1 - 3, 4], [u0 + 3, dep - 4], [u1 - 3, dep - 4]], lift, 'block', lm, 1.2);
      else K.legs([[u0 + 2.6, 2.6, -.4, -.4], [u1 - 2.6, 2.6, .4, -.4], [u0 + 2.6, dep - 2.6, -.4, .4], [u1 - 2.6, dep - 2.6, .4, .4]], lift, 'peg', lm, 1);
    }
    /* things on a shelf whose top is at y (wall axes, d from the back): plates leaning on the back, a
       stack of plates, bowls, glasses, a jar. seed picks the arrangement */
    /* a plate with a well and a rim, lying flat at y */
    var PLATE = [[0, 0], [.6, 0], [.64, .06], [.7, .16], [.98, .36], [1, .44], [.96, .46], [.68, .24], [.62, .2], [0, .2]];
    function plate(cx, cz, y, r, m) { lathe(cx, cz, PLATE.map(function (p) { return [p[0] * r, y + p[1] * r * .3]; }), 36, m, { step: 99 }); }
    /* the same plate standing on its edge against the back of a shelf, its face towards +z */
    function plateOnEdge(cx, cy, d, r, m) {
      surf(range(32), range(PLATE.length - 1).map(function (i, k, a) { return k / (a.length - 1); }), function (s, t) {
        var th = s * 2 * PI, f = t * (PLATE.length - 1), i = Math.min(PLATE.length - 2, Math.floor(f)), q = f - i, P0 = PLATE[i], P1 = PLATE[i + 1];
        var rr = lerp(P0[0], P1[0], q) * r, h = lerp(P0[1], P1[1], q) * r * .3;
        return [cx + rr * Math.cos(th), cy + rr * Math.sin(th), d + h - .6 * (1 - Math.min(1, rr / r))];
      }, m, {});
    }
    function shelfThings(u0, u1, y, dmax, seed, mm) {
      K.reseed(seed);
      var u = u0 + 1.5, cer = mm || M.ceramic;
      while (u < u1 - 4) {
        var pick = Math.floor(K.rnd() * 5), w;
        if (pick === 0) {                                                   // plates standing on edge
          var r = 4 + K.rnd() * 1.5; w = 2 * r + 1; if (u + w > u1) break;
          for (var k = 0; k < 3; k++) plateOnEdge(u + r, y + r + .05, 1.6 + k * 1.1, r, cer);
        } else if (pick === 1) {                                            // a stack of plates
          var r2 = 3.6 + K.rnd(); w = 2 * r2 + 1.4; if (u + w > u1) break;
          for (var q = 0; q < 4; q++) plate(u + r2 + .7, dmax * .5, y + q * .62, r2 - q * .05, cer);
        } else if (pick === 2) {                                            // two bowls
          w = 9; if (u + w > u1) break;
          K.bowl(u + 2.5, dmax * .45, y, 2.6, 2, cer); K.bowl(u + 6.8, dmax * .55, y, 2.2, 1.7, cer);
        } else if (pick === 3) {                                            // glasses
          w = 8; if (u + w > u1) break;
          var was = K.groupNow(); K.group('clear');
          for (var g = 0; g < 3; g++) lathe(u + 1.4 + g * 2.6, dmax * (.35 + .15 * (g % 2)), [[0, y], [1.1, y], [1.1, y + .3], [.25, y + .5], [.25, y + 3.2], [1.2, y + 4], [1.3, y + 6.2], [1.15, y + 6.2], [1.05, y + 4.2], [0, y + 3.8]], 16, M.clear, { step: 99 });
          K.group(was);
        } else {                                                            // a jar or a vase
          w = 6; if (u + w > u1) break;
          K.vase(u + 3, dmax * .5, y, 6 + K.rnd() * 4, 1.8, K.rnd() < .5 ? cer : M.pot, Math.floor(K.rnd() * 3));
        }
        u += w + .8 + K.rnd() * 2;
      }
    }
    /* A crockery unit (wall axes) from u0 to u1: a base of drawers and doors with a counter, a lit back
       panel, and glass-fronted uppers with shelves of china, lit from inside.
       o: m, topM, backM, innerM, frameM, front (the base fronts' kind), n (base doors), bays (upper doors),
          baseH, dep, up [y0, y1], updep, top (the height of the whole unit), sides [w] closed towers each side */
    function crockery(u0, u1, o) {
      o = o || {};
      var m = o.m === undefined ? M.joinery : o.m, tm = o.topM === undefined ? M.stone : o.topM, bk = o.backM === undefined ? M.stone : o.backM;
      var im = o.innerM === undefined ? m : o.innerM, fm = o.frameM === undefined ? M.metal : o.frameM;
      var bh = o.baseH || 32, dep = o.dep || 18, up = o.up || [52, 92], ud = o.updep || 13, topY = o.top || up[1], sw = o.sides || 0;
      var a = u0 + sw, b = u1 - sw;
      /* the towers either side */
      if (sw) [[u0, a], [b, u1]].forEach(function (q, i) {
        rbox(q[0], 4, 0, q[1], topY, dep, .4, m, 4);
        box(q[0] + 1, 0, 0, q[1] - 1, 4, dep - 2, M.black, 8, 'zY');
        fronts(q[0] + .5, q[1] - .5, 4.6, topY - .6, dep, 1, o.front || 'plain', m, { handleM: o.handleM, knob: o.knob, handleY: bh + 4 });
      });
      /* the base */
      rbox(a, 4, 0, b, bh, dep, .3, m, 4);
      box(a + 1, 0, 0, b - 1, 4, dep - 2, M.black, 8, 'zY');
      fronts(a + .5, b - .5, 4.6, bh - .3, dep, o.n || 4, o.front || 'plain', m, { handleM: o.handleM, knob: o.knob });
      rbox(a - .3, bh, -.2, b + .3, bh + 1.4, dep + .8, .3, tm, 2.5);
      /* the back between the counter and the uppers, and the strip of light under the uppers */
      box(a, bh + 1.4, 0, b, up[0], .7, bk, 3, 'z');
      plane([a + 1.5, up[0] - .06, ud - 2.2], [b - a - 3, 0, 0], [0, 0, 1.2], M.led, 6);
      /* the uppers: a box open at the front, shelves, glass doors in thin frames */
      var y0 = up[0], y1 = up[1];
      box(a, y0, 0, a + .8, y1, ud, m, 4, 'z'); box(b - .8, y0, 0, b, y1, ud, m, 4, 'z');
      box(a, y0, 0, b, y0 + .9, ud, m, 4, 'z'); box(a, y1 - .9, 0, b, y1, ud, m, 4, 'z');
      plane([a + .8, y0 + .9, .75], [b - a - 1.6, 0, 0], [0, y1 - y0 - 1.8, 0], im, 3);
      var nb = o.bays || Math.max(2, Math.round((b - a) / 24)), bw = (b - a - 1.6) / nb;
      for (var j = 1; j < nb; j++) box(a + .8 + j * bw - .4, y0 + .9, 0, a + .8 + j * bw + .4, y1 - .9, ud - 1, m, 4, 'z');
      var sh = o.shelves || 2, gap = (y1 - y0 - 1.8) / (sh + 1);
      for (var s = 1; s <= sh; s++) box(a + .8, y0 + .9 + s * gap - .35, .7, b - .8, y0 + .9 + s * gap + .35, ud - 1.2, m, 5, 'z');
      for (s = 0; s <= sh; s++) for (j = 0; j < nb; j++) shelfThings(a + .8 + j * bw + .5, a + .8 + (j + 1) * bw - .5, y0 + .9 + s * gap + (s ? .35 : 0), ud - 2, 11 + s * 7 + j * 3, o.chinaM);
      for (j = 0; j < nb; j++) plane([a + 1.6 + j * bw, y1 - .95, ud - 2.6], [bw - 1.6, 0, 0], [0, 0, 1.1], M.led, 6);    // the strips inside, along the top
      var was = K.groupNow();
      K.group('clear');
      for (j = 0; j < nb; j++) box(a + .8 + j * bw + .25, y0 + .9, ud + .2, a + .8 + (j + 1) * bw - .25, y1 - .9, ud + .5, M.clear, 12);
      K.group(was);
      for (j = 0; j < nb; j++) {
        var c0 = a + .8 + j * bw + .25, c1 = a + .8 + (j + 1) * bw - .25, f = o.frameW || .7;
        box(c0, y0 + .9, ud, c1, y0 + .9 + f, ud + .8, fm, 6); box(c0, y1 - .9 - f, ud, c1, y1 - .9, ud + .8, fm, 6);
        box(c0, y0 + .9, ud, c0 + f, y1 - .9, ud + .8, fm, 6); box(c1 - f, y0 + .9, ud, c1, y1 - .9, ud + .8, fm, 6);
        var hu = j % 2 ? c0 + 1.6 : c1 - 1.6;
        tube(function (q) { return [hu, y0 + 3 + 6 * q, ud + 1.5]; }, .25, 4, 8, fm);
      }
      if (topY > y1) {                                                    // closed cupboards over the glass
        rbox(a, y1, 0, b, topY, dep - 2, .3, m, 4);
        fronts(a + .5, b - .5, y1 + .5, topY - .5, dep - 2, nb, 'plain', m, { handles: false });
      }
    }

    /* ================= the study ================= */
    /* A swivel desk chair in its own frame: the seat centred on x = 0, z = 0, facing +z.
       o.m the seat and back, o.frameM the base and the arms, o.backH, o.arms */
    function taskChair(o) {
      o = o || {};
      var m = o.m === undefined ? M.sofa : o.m, fm = o.frameM === undefined ? M.black : o.frameM, seat = o.seat || 19, backH = o.backH || 38;
      for (var i = 0; i < 5; i++) (function (a) {
        var c = Math.cos(a), s = Math.sin(a);
        tube(function (t) { return [11.5 * c * t, 3.4 - 1.2 * t, 11.5 * s * t]; }, function (t) { return .85 - .3 * t; }, 4, 8, fm);
        K.ball(12 * c, 1.15, 12 * s, 1.1, M.black, 10);
      })(i * 2 * PI / 5 + PI / 10);
      lathe(0, 0, [[0, 2.4], [2.4, 2.6], [1.3, 4], [1.2, 9], [.75, 9.2], [.75, seat - 4], [2.6, seat - 3.4], [0, seat - 3.2]], 20, fm, { step: 99 });
      rbox(-8, seat - 3.6, -7, 8, seat - 2.6, 8, .5, fm, 4);
      K.soft(-9.5, seat - 2.8, -8.2, 9.5, seat, 9.4, 1.8, m, { crown: .6, seed: 17 });
      tube(function (t) { return [0, lerp(seat - 3, seat + 6, t), lerp(-6.5, -10.8, t * t)]; }, .7, 6, 8, fm);
      rbox(-8.6, seat + 3, -1.1, 8.6, backH, 1.1, .9, m, 2.2, function (p) {
        var u = p[0] / 8.6, t = cl((p[1] - seat - 3) / (backH - seat - 3));
        return [p[0] * (1 - .12 * t * t), p[1], p[2] - 10.4 - 2.4 * t + 2.2 * u * u + 1.1 * Math.sin(PI * t * .8)];
      });
      if (o.arms !== false) [-1, 1].forEach(function (sd) {
        tube(function (t) { return [sd * (8.6 + .8 * t), lerp(seat - 3.2, seat + 6.4, t), lerp(-1, -2, t)]; }, .45, 5, 8, fm);
        rbox(sd * 9.4 - 1.3, seat + 6.2, -6, sd * 9.4 + 1.3, seat + 7.2, 4, .45, M.black, 3);
      });
    }
    /* A desk x0..x1 by z0..z1, top at h. o.kind 'waterfall' (slab ends) | 'frame' (metal legs) |
       'pedestal' (a slab end and a drawer pedestal on the right) ; o.m the top, o.legM, o.inlayM a leather
       inlay let into the top, o.modesty a panel at the back */
    function desk(x0, z0, x1, z1, h, o) {
      o = o || {};
      var m = o.m === undefined ? M.wood : o.m, lm = o.legM === undefined ? m : o.legM, th = o.th || 1.5, kind = o.kind || 'waterfall';
      rbox(x0, h - th, z0, x1, h, z1, .35, m, 3);
      if (o.inlayM !== undefined) rbox(x0 + 6, h - .1, z0 + 3, x1 - 6, h + .08, z1 - 6, .1, o.inlayM, 4);
      if (kind === 'frame') {
        [x0 + 2, x1 - 3.2].forEach(function (x) {
          box(x, 0, z0 + 2, x + 1.2, h - th, z0 + 3.2, lm, 6); box(x, 0, z1 - 3.2, x + 1.2, h - th, z1 - 2, lm, 6);
          box(x, h - th - 2, z0 + 2, x + 1.2, h - th, z1 - 2, lm, 6); box(x, 0, z0 + 2, x + 1.2, .9, z1 - 2, lm, 6);
        });
        box(x0 + 2, h - th - 2, z0 + 2, x1 - 2, h - th, z0 + 3.2, lm, 6);
      } else {
        rbox(x0, 0, z0, x0 + th, h - th + .05, z1, .3, lm, 4);
        if (kind === 'pedestal') {
          var px = x1 - 17;
          rbox(px, 0, z0 + 1, x1, h - th + .05, z1 - 1, .3, lm, 4);
          K.fronts(px + .4, x1 - .4, 2, h - th - .5, z1 - 1, 1, 'plain', lm, { handles: false });
          [12, 20].forEach(function (y) { box(px + .5, y - .12, z1 - 1.3, x1 - .5, y + .12, z1 - .85, M.black, 8, 'z'); });
          [7, 16, 24].forEach(function (y) { rbox(px + 6, y, z1 - .9, px + 11, y + .6, z1 - .1, .2, M.metal, 3); });
        } else rbox(x1 - th, 0, z0, x1, h - th + .05, z1, .3, lm, 4);
      }
      if (o.modesty) rbox(x0 + (kind === 'frame' ? 3 : th), h - th - 12, z0 + 1, x1 - (kind === 'pedestal' ? 17 : (kind === 'frame' ? 3 : th)), h - th, z0 + 1.8, .2, lm, 5);
    }
    /* Open shelves against a wall (wall axes) from u0 to u1: cupboards below to `base`, shelves above to
       `top`, bays `bay` wide, shelves at ys. Books, boxes and vases on the shelves; a strip of light under
       each shelf if o.lit. o.m the carcass, o.backM the back, o.front the cupboards' fronts, o.dep, o.updep */
    /* o.float: floating shelves on a lit wall (no uprights); o.doors [[bay, shelf], ...] shut cells; o.glass bays behind glass doors; o.pictureLights */
    function bookcase(u0, u1, base, top, ys, o) {
      o = o || {};
      var fl = !!o.float, m = o.m === undefined ? M.joinery : o.m, bm = o.backM === undefined ? m : o.backM, dep = o.dep || 16, ud = o.updep || 12, t = o.t || (fl ? 1.6 : 1);
      var sm = o.shelfM === undefined ? m : o.shelfM, s0 = fl ? u0 + 3 : u0, s1 = fl ? u1 - 3 : u1, out = { lights: [] };
      var nb = Math.max(1, Math.round((u1 - u0) / (o.bay || 30))), bw = (u1 - u0) / nb;
      if (base) {
        rbox(u0, 4, 0, u1, base, dep, .3, m, 4);
        box(u0 + 1, 0, 0, u1 - 1, 4, dep - 2, M.black, 8, 'zY');
        K.fronts(u0 + .5, u1 - .5, 4.6, base - .4, dep, nb * (o.doorsPerBay || 2), o.front || 'plain', m, { handleM: o.handleM, knob: o.knob, handles: o.handles });
        if (o.topM !== undefined) rbox(u0 - .3, base - .2, -.2, u1 + .3, base + 1.2, dep + .6, .3, o.topM, 3);
      }
      var y0 = base ? base + (o.topM !== undefined ? 1.2 : 0) : 0;
      plane([u0, y0, .3], [u1 - u0, 0, 0], [0, top - y0, 0], bm, 3);
      if (!fl) {
        for (var j = 0; j <= nb; j++) { var u = u0 + j * bw; box(Math.max(u0, u - t / 2), y0, 0, Math.min(u1, u + t / 2), top, ud, m, 4, 'z'); }
        box(u0, top - t, 0, u1, top, ud, m, 4, 'z');
      }
      K.reseed(o.seed || 5);
      var strip = function (y) {                            // behind a lip, so the light shows and the strip does not
        if (fl) { plane([s0 + 1, y - .08, .5], [s1 - s0 - 2, 0, 0], [0, 0, 1.1], M.led, 6); return; }   // floating: at the back, washing the wall
        box(u0, y - 1.3, ud - .9, u1, y, ud, m, 4, 'z');
        plane([u0 + 1, y - .08, ud - 2.6], [u1 - u0 - 2, 0, 0], [0, 0, .9], M.led, 6);
      };
      ys.forEach(function (y, k) {
        if (fl) rbox(s0, y - t, 0, s1, y, ud, .2, sm, 6); else box(u0, y - t, 0, u1, y, ud, m, 4, 'z');
        if (o.lit) strip(y - t);
      });
      if (o.lit && !fl) strip(top - t);
      var shut = function (b, k) { return (o.doors || []).some(function (q) { return q[0] === b && q[1] === k; }); };
      var levels = [y0].concat(ys);
      levels.forEach(function (y, k) {
        var yTop = k + 1 < levels.length ? levels[k + 1] - t : top - t;
        if (yTop - y < 8) return;
        for (var b = 0; b < nb; b++) {
          var a0 = Math.max(s0 + .3, u0 + b * bw + t / 2 + .3), a1 = Math.min(s1 - .3, u0 + (b + 1) * bw - t / 2 - .3), r = K.rnd();
          if (shut(b, k)) {                                   // a door over this bay of this shelf
            rbox(a0 - .25, y + .15, ud - .8, a1 + .25, yTop - .15, ud + .1, .15, o.doorM === undefined ? m : o.doorM, 5);
            rbox(a1 - 1.6, (y + yTop) / 2 - 2.4, ud + .1, a1 - 1, (y + yTop) / 2 + 2.4, ud + .7, .2, o.handleM === undefined ? M.metal : o.handleM, 3);
            continue;
          }
          if (r < .5) { var mid = lerp(a0, a1, .35 + K.rnd() * .3); K.bookRow(a0, mid, y, .8, ud - 1.5); if (K.rnd() < .5) K.vase((mid + a1) / 2 + .5, ud / 2, y, Math.min(8, yTop - y - 2), 2, K.rnd() < .5 ? M.ceramic : M.pot, Math.floor(K.rnd() * 3)); else K.bookStack((mid + a1) / 2 + .5, y, ud / 2, 3, 7, 5.5, .3); }
          else if (r < .8) K.bookRow(a0, a1, y, .8, ud - 1.5);
          else { K.bookStack(a0 + 5, y, ud / 2, 2 + Math.floor(K.rnd() * 3), 8, 6, -.2); K.bowl(a1 - 5, ud / 2, y, 3.2, 1.8, M.ceramic); }
        }
      });
      /* glass doors over whole bays: o.glass [bay, ...], framed in o.frameM */
      (o.glass || []).forEach(function (b) {
        var g0 = u0 + b * bw + t / 2, g1 = u0 + (b + 1) * bw - t / 2, gm = (g0 + g1) / 2, fm = o.frameM === undefined ? M.metal : o.frameM, was = K.groupNow(), f = .8;
        [[g0, gm - .08], [gm + .08, g1]].forEach(function (q, i) {
          box(q[0], y0 + .1, ud, q[1], y0 + .1 + f, ud + .6, fm, 6); box(q[0], top - t - f, ud, q[1], top - t, ud + .6, fm, 6);
          box(q[0], y0 + .1, ud, q[0] + f, top - t, ud + .6, fm, 6); box(q[1] - f, y0 + .1, ud, q[1], top - t, ud + .6, fm, 6);
          var hu = i ? q[0] + 1.7 : q[1] - 1.7;
          tube(function (s) { return [hu, lerp(y0, top, .42) + 9 * s, ud + 1.5]; }, .28, 4, 8, fm);
        });
        K.group('clear'); box(g0 + .3, y0 + .4, ud + .15, g1 - .3, top - t - .3, ud + .4, M.clear, 12); K.group(was);
      });
      /* a picture light over each bay: o.pictureLights the metal */
      if (o.pictureLights !== undefined) for (var pb = 0; pb < nb; pb++) {
        var pc = u0 + (pb + .5) * bw, pm = o.pictureLights;
        tube(function (s) { return [pc, top + .2 + 3.2 * Math.sin(s * PI / 2), ud - 1 + 5.4 * (1 - Math.cos(s * PI / 2))]; }, .28, 8, 6, pm);
        tube(function (s) { return [pc - 7 + 14 * s, top + 3.3, ud + 4.6]; }, .95, 4, 10, pm);
        plane([pc - 6.5, top + 2.42, ud + 4.2], [13, 0, 0], [0, 0, .8], M.led, 6);
        out.lights.push([pc, top + 1.5, ud + 4.6]);
      }
      return out;
    }
    /* a screen on a stand facing +z, centred on (cx, cz) at the desk's top y */
    function monitor(cx, cz, y, w, o) {
      o = o || {};
      var hgt = w * .58, y0 = y + (o.lift === undefined ? 5 : o.lift);
      rbox(cx - 4, y, cz - 3.5, cx + 4, y + .5, cz + 3, .4, M.metal, 3);
      rbox(cx - 1, y + .4, cz - 3, cx + 1, y0 + 3, cz - 2, .3, M.metal, 4);
      rbox(cx - w / 2, y0, cz - 1.4, cx + w / 2, y0 + hgt, cz - .6, .3, o.backM === undefined ? M.black : o.backM, 4);
      plane([cx - w / 2 + .3, y0 + .9, cz - .58], [w - .6, 0, 0], [0, hgt - 1.2, 0], M.screen, 6);
    }
    /* an open laptop facing +z */
    function laptop(cx, cz, y, turn, mm) {
      var c = Math.cos(turn || 0), s = Math.sin(turn || 0), a = .3, lm = mm === undefined ? M.metal : mm;    // mm: the case
      K.within(K.facing([cx, y, cz], [s, 0, c]), function () {
        rbox(-6.4, 0, -4.4, 6.4, .45, 4.4, .25, lm, 4);
        plane([-5.6, .46, 0], [11.2, 0, 0], [0, 0, -3.8], M.black, 6);
      });
      K.within(K.frameOf([cx - 4.4 * s, y + .4, cz - 4.4 * c], [c, 0, -s], [-s * Math.sin(a), Math.cos(a), -c * Math.sin(a)], [s * Math.cos(a), Math.sin(a), c * Math.cos(a)]), function () {
        rbox(-6.4, 0, -.35, 6.4, 8.6, 0, .2, lm, 4);
        plane([-5.8, .5, .02], [11.6, 0, 0], [0, 7.6, 0], M.screen, 6);
      });
    }
    /* what lives on a desk in front of a screen at (cx, cz), the sitter towards -z: a keyboard, a mouse, a notebook and a pen, a mug */
    function deskKit(cx, cz, y, o) {
      o = o || {};
      var km = o.keyM === undefined ? M.black : o.keyM;
      if (!o.noKeys) rbox(cx - 8.5, y, cz - 5.5, cx + 8.5, y + .45, cz - 1, .2, km, 4);
      if (!o.noKeys) for (var r = 0; r < 4; r++) box(cx - 7.8, y + .45, cz - 5 + r * 1.05, cx + 7.8, y + .55, cz - 4.2 + r * 1.05, km, 8, 'y');
      if (!o.noKeys) rbox(cx - 13.2, y, cz - 4.8, cx - 11, y + .7, cz - 1.2, .45, km, 3);    // the mouse, at the right hand of someone facing +z
      rbox(cx + 14, y, cz - 7, cx + 21, y + .5, cz - .5, .1, M.linen, 3);
      tube(function (s) { return [lerp(cx + 15, cx + 20, s), y + .62, lerp(cz - 1.5, cz - 6, s)]; }, .14, 4, 6, M.black);
      lathe(cx + 25, cz - 4, [[0, y], [1.4, y], [1.5, y + .2], [1.6, y + 3.4], [1.45, y + 3.4], [1.35, y + .4], [0, y + .4]], 18, o.mugM === undefined ? M.ceramic : o.mugM, { step: 99 });
      tube(function (s) { var th = s * PI; return [cx + 26.6 + .9 * Math.sin(th), y + 1.7 + 1.1 * Math.cos(th), cz - 4]; }, .2, 8, 6, o.mugM === undefined ? M.ceramic : o.mugM);
    }
    /* an angled desk lamp: a round foot, two arms, a cone head over (cx + reach, cz) */
    function deskLamp(cx, cz, y, o) {
      o = o || {};
      var m = o.m === undefined ? M.black : o.m, rx = o.reach === undefined ? 7 : o.reach, h1 = y + 13, hx = cx + rx * .4, hz = cz + rx * .9;
      lathe(cx, cz, [[0, y], [3.4, y], [3.4, y + .8], [.5, y + 1.2]], 24, m, { step: 99 });
      tube(function (s) { return [lerp(cx, hx - 1.5, s), lerp(y + 1, h1, s), lerp(cz, cz + 1.5, s)]; }, .3, 4, 8, m);
      tube(function (s) { return [lerp(hx - 1.5, hx, s), lerp(h1, h1 + 2, s), lerp(cz + 1.5, hz, s)]; }, .3, 4, 8, m);
      lathe(hx, hz, [[.9, h1 + 3], [3.1, h1 - 1.6]], 28, m, { step: 99 });
      lathe(hx, hz, [[0, h1 - 1.2], [2.9, h1 - 1.55]], 24, M.glass, { step: 99 });
      return [hx, h1 - 2, hz];
    }

    K.taskChair = taskChair; K.desk = desk; K.bookcase = bookcase; K.monitor = monitor; K.laptop = laptop; K.deskLamp = deskLamp;

    /* ================= beds ================= */
    /* Bedding for a mattress w wide and len long in its own frame: x 0..w, the head at z = 0, the foot
       at z = len, the mattress's underside at yb. o.throwM a throw across the foot, o.pillows how many,
       o.cushion a small cushion in front of them (its material) */
    function bedding(w, len, yb, o) {
      o = o || {};
      var cx = w / 2, hw = w / 2 - .4, top = yb + 8;
      rbox(.6, yb, .6, w - .6, top, len - .4, 2.4, M.linen, 5);
      var cross = K.spline([[0, cx - hw - .6, yb - 1.2], [.08, cx - hw - .2, yb + 3.4], [.15, cx - hw + .6, top - .2], [.24, cx - hw + 4.2, top + 2.8], [.5, cx, top + 3.3],
        [.76, cx + hw - 4.2, top + 2.8], [.85, cx + hw - .6, top - .2], [.92, cx + hw + .2, yb + 3.4], [1, cx + hw + .6, yb - 1.2]]);
      var cover = function (z0, z1, lift, m, rumple) {
        surf(range(48), range(30), function (s, t) {
          var q = cross(s), x = q[0], y = q[1], z = lerp(z0, z1, t), side = cl(1 - (y - yb) / 11);
          x += (s < .5 ? -1 : 1) * (side * (.7 + .5 * Math.sin(z * .29 + Math.sin(z * .12) * 2.4)) + lift * side);
          y += (1 - side) * rumple * K.wr(x * 1.3, z) + lift * (1 - side * .6);
          var end = Math.max(0, (z - (z1 - 5)) / 5);
          if (end > 0) { y = lerp(y, Math.min(y, yb + 1 + lift + .6 * Math.sin(x * .27)), Math.min(1, end * end)); z += lift * end + .3 * end * Math.sin(x * .38); }
          if (o.tuck) { y = Math.max(y, yb + 5.6 + lift * .4); x = Math.min(w - .9, Math.max(.9, x)); z = Math.min(z, len - .9); }   // tucked in: clear of rails and ladders
          return [x, y, z];
        }, m, { out: function (p) { return [(p[0] - cx) / hw, (p[1] - yb) / 12, Math.max(0, (p[2] - z1 + 8) / 8)]; } });
      };
      cover(len * .3, len + .6, 0, o.duvetM === undefined ? M.linen : o.duvetM, .4);
      if (o.throwM !== undefined) cover(len * .74, len + .9, .8, o.throwM, .3);
      tube(function (s) { var q = cross(.2 + .6 * s); return [q[0], q[1] + .8 + .3 * K.wr(q[0], 30), len * .3 + .4]; }, 1.1, 30, 10, o.duvetM === undefined ? M.linen : o.duvetM);
      var n = o.pillows || 1, pw = (w - 6) / n;
      for (var i = 0; i < n; i++) K.soft(3 + i * pw + .5, top - .2, 2.2, 3 + (i + 1) * pw - .5, top + 6.2, 14, 2.4, M.linen, { crown: 1.4, belly: 1.4, shear: -.12, seed: 11 + i * 5 + w, step: 3 });
      if (o.cushion !== undefined) K.pillow(cx, top + 6, 17.5, 7.5, 6.5, 2.6, .5, o.cushion, .08);
    }
    /* A child's bed placed by the frame F (from K.facing: x 0..w across, the head at z = 0, the foot at
       z = len), with its bedding. o.kind: 'house' a frame shaped like a house over the bed; 'bunk' one bed
       over another with a ladder; 'arch' an upholstered arched headboard on a soft base; 'cane' a timber
       bed with a cane headboard. o.m the frame, o.headM the headboard, o.drawers drawers along the open
       side, o.bed and o.top the bedding's options (o.top for a bunk's upper bed), o.bunting a material */
    function kidBed(F, w, len, o) {
      o = o || {};
      var kind = o.kind || 'house', m = o.m === undefined ? M.wood : o.m, hm = o.headM === undefined ? m : o.headM, yb = o.yb || 13;
      var lift = function (dy) { return K.frameOf([F.o[0] + F.Y[0] * dy, F.o[1] + F.Y[1] * dy, F.o[2] + F.Y[2] * dy], F.X, F.Y, F.Z); };
      var post = function (x, z, y0, y1, r) { rbox(x - r, y0, z - r, x + r, y1, z + r, .3, m, 5); };
      var rails = function (y, r) {
        rbox(-.4, y - r, -.4, w + .4, y, 1.6, .3, m, 4); rbox(-.4, y - r, len - 1.6, w + .4, y, len + .4, .3, m, 4);
        rbox(-.4, y - r, -.4, 1.6, y, len + .4, .3, m, 4); rbox(w - 1.6, y - r, -.4, w + .4, y, len + .4, .3, m, 4);
      };
      var yb2 = 46;
      K.within(F, function () {
        if (kind === 'house') {
          var ph = 52, peak = 72;
          [[.8, .8], [w - .8, .8], [.8, len - .8], [w - .8, len - .8]].forEach(function (p) { post(p[0], p[1], 0, ph, .9); });
          rails(yb, 4);
          [.8, len - .8].forEach(function (z) { [.8, w - .8].forEach(function (x) { K.rod([x, ph - .6, z], [w / 2, peak, z], .95, m, 8); }); });
          K.rod([w / 2, peak, .8], [w / 2, peak, len - .8], .95, m, 8);
          [.8, w - .8].forEach(function (x) { K.rod([x, ph, .8], [x, ph, len - .8], .8, m, 8); });
          rbox(.4, yb + 6, -.4, w - .4, yb + 20, 1.2, .3, m, 4);
          if (o.bunting !== undefined) for (var i = 0; i < 9; i++) (function (k) {
            var z = lerp(8, len - 8, k / 8), y = ph - 1.4 - 3.2 * Math.sin(PI * k / 8);
            surf([0, 1], [0, 1], function (s, t) { return [w - .5, lerp(y, y - 4.4, t), z + lerp(-1.8, 1.8, s) * (1 - t)]; }, k % 2 ? o.bunting : M.linen, { out: function () { return [1, 0, 0]; } });
            surf([0, 1], [0, 1], function (s, t) { return [w - .62, lerp(y, y - 4.4, t), z + lerp(1.8, -1.8, s) * (1 - t)]; }, k % 2 ? o.bunting : M.linen, { out: function () { return [-1, 0, 0]; } });
          })(i);
        } else if (kind === 'bunk') {
          var ph2 = 82;
          [[1, 1], [w - 1, 1], [1, len - 1], [w - 1, len - 1]].forEach(function (p) { post(p[0], p[1], 0, ph2, 1.4); });
          rails(yb, 3.6); rails(yb2, 3.6);
          rbox(-.2, yb2 + 2, -.2, w + .2, ph2 - 4, 1.8, .3, hm, 4); rbox(-.2, yb + 2, -.2, w + .2, yb + 18, 1.8, .3, hm, 4);
          rbox(-.2, yb2 + 2, len - 1.8, w + .2, ph2 - 4, len + .2, .3, hm, 4);
          var lz = len * .62 + 2;
          rbox(w - 1.4, yb2 + 2, 1.8, w + .2, yb2 + 15, lz - 1.2, .4, hm, 4);                     // a guard panel to the ladder
          rbox(w - 1.4, yb2 + 2, lz + 16.2, w + .2, yb2 + 15, len - 1.8, .4, hm, 4);              // and past it
          [lz, lz + 15].forEach(function (z) { rbox(w - .4, 0, z - .8, w + 1.4, yb2 + 13, z + .8, .3, m, 4); });
          for (var r = 1; r <= 4; r++) K.rod([w + .5, r * 11 + 2, lz], [w + .5, r * 11 + 2, lz + 15], .7, m, 8);
        } else if (kind === 'arch') {
          rbox(-.6, 4, 1.6, w + .6, yb, len + .4, 1.8, hm, 3);
          rbox(-1.6, 0, -1.6, w + 1.6, 38, 1.8, 1.4, hm, 2, function (p) {
            var u = 2 * (p[0] + 1.6) / (w + 3.2) - 1, t = cl((p[1] - 28) / 10);
            return [p[0], p[1] + 12 * Math.sqrt(Math.max(0, 1 - u * u)) * t, p[2]];
          });
          box(.8, 0, 3.2, w - .8, 4, len - 1.4, M.black, 8, 'Y');
        } else {
          [[1.1, 1.1], [w - 1.1, 1.1]].forEach(function (p) { post(p[0], p[1], 0, 40, 1.1); });
          [[1.1, len - 1.1], [w - 1.1, len - 1.1]].forEach(function (p) { post(p[0], p[1], 0, yb + 10, 1.1); });
          rails(yb, 4.5);
          rbox(1, yb + 2, -.2, w - 1, 37.6, 1.4, .3, m, 4);
          plane([3.2, yb + 4.2, 1.42], [w - 6.4, 0, 0], [0, 37.6 - yb - 6.4, 0], M.cane, 2);
          K.rod([0, 39.6, 1.1], [w, 39.6, 1.1], 1.3, m, 10);
        }
        if (o.drawers) [[len * .18, len * .52], [len * .54, len * .88]].forEach(function (q) {
          rbox(w - .6, 1.4, q[0], w + .5, yb - 4.8, q[1], .25, hm, 4);
          tube(function (s) { return [w + .9, (yb - 3.4) / 2 + 1, lerp(q[0], q[1], .5) - 3 + 6 * s]; }, .3, 4, 6, M.metal);
        });
        bedding(w, len, yb, o.bed || {});
      });
      if (kind === 'bunk') K.within(lift(yb2 - yb), function () { bedding(w, len, yb, o.top || o.bed || {}); });
    }

    K.bedding = bedding; K.kidBed = kidBed;

    /* ================= the dressing room ================= */
    /* a stack of n folded things on y (lighter than K.folded: for shelves full of them) */
    function stack(x0, z0, x1, z1, y, n, m) {
      var h = y;
      for (var i = 0; i < n; i++) { K.soft(x0 + i * .2, h, z0 + i * .1, x1 - i * .2, h + 2.2, z1 - i * .1, .9, m === undefined ? M.fabric : m, { crown: .2, seed: i * 3 + x0, step: 7 }); h += 2.2; }
      return h;
    }
    var CLOTHES = function () { return [M.fabric, M.linen, M.accent, M.sofa, M.drape, M.black, M.fabric, M.linen]; };
    /* what hangs: th thick, hw half as wide, sd the shoulders' fall, w the width at shoulder, waist and hem */
    var HUNG = {
      shirt:  { th: 1.5, hw: 8.3, sd: 2.6, w: [1, .92, .96], fold: .16 },
      jacket: { th: 2.5,  hw: 9,   sd: 2.3, w: [1, .93, .98], fold: .1 },
      dress:  { th: 1.5,  hw: 6.6, sd: 1.7, w: [1, .84, 1.42], fold: .34 },
      coat:   { th: 2.8,  hw: 9.3, sd: 2.3, w: [1, .97, 1.07], fold: .14 }
    };
    /* one garment on its hanger at u, under a rail at height y: sloped shoulders, a waist, a hem that hangs in folds */
    function garment(u, y, dc, len, kind, m, ph) {
      var q = HUNG[kind], yt = y - 2.3, uc = u + q.th / 2;
      var wide = function (t) { return t < .38 ? lerp(q.w[0], q.w[1], t / .38) : lerp(q.w[1], q.w[2], (t - .38) / .62); };
      surf(range(12), [0, .035, .09, .18, .38, .6, .8, .94, 1], function (s, t) {
        var a = s * 2 * PI, c = Math.cos(a), sn = Math.sin(a), ty = Math.min(t, .94) / .94;
        var e = Math.pow(Math.abs(sn), .55) * (sn < 0 ? -1 : 1);                       // a full, rounded section
        var thick = q.th / 2 * (ty < .09 ? .3 + .7 * Math.sqrt(ty / .09) : 1) * (1 - .22 * ty) * (t > .97 ? .12 : 1);
        var d = dc + q.hw * wide(ty) * c;
        return [uc + thick * e + q.fold * Math.sin(c * 5.5 + ph) * ty * ty * 2.2,
                yt - len * ty - q.sd * Math.pow(Math.abs(c), 1.4) * Math.max(0, 1 - ty * 6) + q.fold * .9 * Math.sin(c * 7 + ph * 2) * ty * ty * ty,
                d];
      }, m, { out: function (p) {
        var ty = Math.max(0, Math.min(1, (yt - p[1]) / len)), c = Math.max(-1, Math.min(1, (p[2] - dc) / (q.hw * wide(ty))));
        return [p[0] - uc - q.fold * Math.sin(c * 5.5 + ph) * ty * ty * 2.2, 0, (p[2] - dc) * .08];
      } });
      /* the hanger's hook over the rail */
      tube(function (s) {
        if (s < .3) return [uc, lerp(yt - .2, y - 1.1, s / .3), dc];
        var th = -PI / 2 + (s - .3) / .7 * PI * 1.45;
        return [uc, y - .3 + .8 * Math.sin(th), dc + .8 * Math.cos(th)];
      }, .13, 9, 4, M.metal);
    }
    /* garments on a rail at height y across u0..u1 (wall axes), hanging down by about `drop`, d deep at dc.
       They hang in groups of a kind and a length with a gap between; o.long for dresses and coats */
    function garments(u0, u1, y, drop, dc, seed, o) {
      o = o || {};
      K.reseed(seed);
      var P = CLOTHES(), u = u0 + 1.3 + K.rnd() * 1.2;
      tube(function (s) { return [lerp(u0, u1, s), y, dc]; }, .5, 6, 8, o.railM === undefined ? M.metal : o.railM);
      while (u < u1 - 3) {
        var kind = o.long ? (K.rnd() < .6 ? 'dress' : 'coat') : (K.rnd() < .6 ? 'shirt' : 'jacket'), q = HUNG[kind];
        var len = drop * (kind === 'dress' ? .86 + K.rnd() * .1 : kind === 'coat' ? .74 + K.rnd() * .06 : kind === 'jacket' ? .9 + K.rnd() * .04 : .8 + K.rnd() * .05);
        for (var n = 3 + Math.floor(K.rnd() * 3); n > 0 && u < u1 - q.th - 1; n--) {
          garment(u, y, dc, len * (.985 + K.rnd() * .03), kind, P[Math.floor(K.rnd() * P.length)], K.rnd() * 6);
          u += q.th + .75 + K.rnd() * .5;
        }
        u += 2 + K.rnd() * 1.6;
      }
    }
    /* shoes in pairs on a shelf at y across u0..u1 (wall axes), toes out at d. o.tilt: the shelf's slope (rise per inch back) */
    function shoes(u0, u1, y, d, seed, o) {
      o = o || {};
      K.reseed(seed);
      var P = [M.black, M.accent, M.linen, M.sofa, M.wood], u = u0 + 1, back = d - 10.5, tilt = o.tilt || 0, zs = d - 5.5, y0 = y;
      y = y0 + (d + .5 - zs) * tilt;                             // the shelf's height under the shoe's middle: each shoe turns about its own middle
      var sm = function (a, b, x) { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
      while (u < u1 - 7.6) {
        var m = P[Math.floor(K.rnd() * P.length)], hi = K.rnd() < .35, boot = !hi && K.rnd() < .2, hh = hi ? 1.5 : boot ? 5.2 : 3.2;
        [0, 3.5].forEach(function (k) {
          var xc = u + k + 1.5;
          rbox(u + k, y, back, u + k + 3, y + hh, d - .5, hi ? .6 : 1.1, m, 2.6, function (p) {
            var t = (p[2] - back) / 10, top = (p[1] - y) / hh;                          // t: 0 at the heel, 1 at the toe
            var wf = lerp(.8, 1, sm(0, .6, t)) * lerp(1, hi ? .42 : .66, sm(.72, 1, t));   // a narrow heel, a wider ball, a toe
            var h = hi ? hh * (1 - .45 * sm(.5, 1, t)) : hh * (1 - (boot ? .72 : .56) * sm(.28, .8, t));
            var lift = hi ? 3 * Math.pow(1 - sm(0, .7, t), 1.4) : 0;                   // a heeled shoe's sole climbs to the heel
            return [xc + (p[0] - xc) * wf, y + top * h + lift + (zs - p[2]) * tilt, p[2]];
          });
          if (hi) rbox(xc - .35, y + (zs - back - .7) * tilt, back + .3, xc + .35, y + 3.2 + (zs - back - .7) * tilt, back + 1.1, .15, m, 4);
          else rbox(u + k + .2, y, back + .2, u + k + 2.8, y + .5, d - .7, .2, m === M.linen ? M.wood : M.linen, 5, function (p) {
            var t = (p[2] - back) / 10, wf = lerp(.84, 1.04, sm(0, .6, t)) * lerp(1, .7, sm(.72, 1, t));
            return [xc + (p[0] - xc) * wf, p[1] + (zs - p[2]) * tilt, p[2]];
          });
        });
        u += 7.6 + K.rnd() * 1.4;
      }
    }
    /* a handbag on a shelf */
    function handbag(u, y, d, w, m) {
      rbox(u - w / 2, y, d - 3, u + w / 2, y + w * .7, d + 3, .9, m, 2.5, function (p) { var t = (p[1] - y) / (w * .7); return [u + (p[0] - u) * (1 - .12 * t), p[1], d + (p[2] - d) * (1 - .25 * t)]; });
      tube(function (s) { var a = PI * s; return [u - w * .3 + w * .6 * s, y + w * .7 + w * .32 * Math.sin(a), d]; }, .3, 10, 6, m);
    }
    /* A run of wardrobes along a wall (wall axes) from u0, h high, dep deep, split into sections
       [{w, kind}] with kind 'hang' (two rails of short things), 'long' (one rail of long things), 'shelves'
       (folded stacks and bags), 'shoes' (shelves of shoes) or 'drawers' (drawers below shelves).
       o.m the carcass, o.inM the inside, o.glass framed glass doors (o.frameM), o.lit strips of light behind a lip on each upright, o.edgeM a metal edge to the shelves */
    function wardrobeRun(u0, h, dep, sections, o) {
      o = o || {};
      var m = o.m === undefined ? M.joinery : o.m, im = o.inM === undefined ? m : o.inM, t = 1, top = h - 10, u = u0, seed = o.seed || 3;
      var total = sections.reduce(function (a, q) { return a + q.w; }, 0), u1 = u0 + total;
      box(u0, 0, 0, u1, 3.4, dep - 1.5, M.black, 8, 'zY');
      box(u0, 3.4, 0, u1, 4.4, dep, m, 4, 'z');
      box(u0, top, 0, u1, h, dep, m, 4, 'z');
      if (o.boxes !== false) K.fronts(u0 + .4, u1 - .4, top + .4, h - .4, dep, Math.max(2, Math.round(total / 22)), 'plain', m, { handles: false });
      sections.forEach(function (q, i) {
        var a = u + (i ? t / 2 : t), b = u + q.w - t / 2, ud = dep - 1.5;
        if (i === 0) box(u, 0, 0, u + t, h, dep, m, 4, 'z');
        box(u + q.w - t / 2, 0, 0, u + q.w + t / 2, h, dep, m, 4, 'z');
        plane([a, 4.4, .4], [b - a, 0, 0], [0, top - 4.4, 0], im, 3);
        if (o.lit) {                                             // strips let into the uprights, facing into the bay: the wash shows, not the strip
          [[a, a + 1.4], [b - 1.4, b]].forEach(function (q) {       // each strip on the back of a lip, facing in: the wash shows, the strip never does
            box(q[0], 6, ud - .9, q[1], top - 2, ud, m, 8, 'z');
            plane([q[0] + .15, 8, ud - .96], [0, top - 12, 0], [1.1, 0, 0], M.led, 8);
          });
        }
        else plane([a + 1, top - .06, ud - 3], [b - a - 2, 0, 0], [0, 0, 1.2], M.led, 6);
        var sh = function (y, tilt) {
          var zm = (ud + .4) / 2, up = tilt ? (ud - zm) * tilt : 0;
          rbox(a, y - .9 + up, .4, b, y + up, ud, .2, o.shelfM === undefined ? im : o.shelfM, 10, tilt ? function (p) { return [p[0], p[1] + (zm - p[2]) * tilt, p[2]]; } : null);
          if (tilt) rbox(a, y - .9, ud - .5, b, y + .8, ud, .2, o.edgeM === undefined ? (o.shelfM === undefined ? im : o.shelfM) : o.edgeM, 10);
          else if (o.edgeM !== undefined) box(a, y - .95, ud - .1, b, y + .05, ud + .12, o.edgeM, 12);
        };
        if (q.kind === 'hang') { sh(top - 12); garments(a, b, top - 14, 27, ud / 2 + .5, seed + i, {}); garments(a, b, 43, 27, ud / 2 + .5, seed + i + 9, {}); K.reseed(seed + i); handbag(lerp(a, b, .3), top - 12, ud / 2, 9, M.accent); stack(lerp(a, b, .55), 4, lerp(a, b, .9), ud - 4, top - 12, 3, M.linen); }
        else if (q.kind === 'long') { sh(top - 12); garments(a, b, top - 14, 54, ud / 2 + .5, seed + i + 4, { long: true }); stack(a + 2, 4, b - 2, ud - 4, top - 12, 2, M.fabric); }
        else if (q.kind === 'shoes') { for (var y = 10; y < top - 18; y += 11) { sh(y, .16); shoes(a, b, y, ud - .5, seed + i + y, { tilt: .16 }); } sh(top - 12); K.reseed(seed + i); handbag((a + b) / 2, top - 12, ud / 2, 10, M.sofa); }
        else if (q.kind === 'drawers') {
          rbox(a, 4.4, .4, b, 32, ud, .2, m, 4); K.fronts(a + .2, b - .2, 4.6, 31.6, ud, 1, 'plain', m, { handles: false });
          [13.4, 22.6].forEach(function (y) { box(a + .3, y - .12, ud - .2, b - .3, y + .12, ud + .05, M.black, 8, 'z'); });
          [9, 18, 27].forEach(function (y) { rbox((a + b) / 2 - 3, y, ud, (a + b) / 2 + 3, y + .5, ud + .8, .2, M.metal, 3); });
          for (var y2 = 46; y2 < top - 4; y2 += 13) { sh(y2); K.reseed(seed + y2 + i); if (K.rnd() < .5) handbag(lerp(a, b, .3 + K.rnd() * .4), y2, ud / 2, 8 + K.rnd() * 3, K.rnd() < .5 ? M.accent : M.sofa); else stack(a + 2, 4, b - 2, ud - 4, y2, 2 + Math.floor(K.rnd() * 3), K.rnd() < .5 ? M.linen : M.fabric); }
          sh(33);
        } else { for (var y3 = 18; y3 < top - 4; y3 += 13) { sh(y3); K.reseed(seed + y3 + i); stack(a + 2, 3, lerp(a, b, .48), ud - 4, y3, 2 + Math.floor(K.rnd() * 3), CLOTHES()[Math.floor(K.rnd() * 5)]); stack(lerp(a, b, .52), 3, b - 2, ud - 4, y3, 2 + Math.floor(K.rnd() * 3), CLOTHES()[Math.floor(K.rnd() * 5)]); } }
        if (o.glass) {
          var was = K.groupNow(), fm = o.frameM === undefined ? M.metal : o.frameM, n = q.w > 26 ? 2 : 1, dw = (b - a) / n;
          K.group('clear');
          for (var k = 0; k < n; k++) box(a + k * dw + .2, 4.6, dep + .1, a + (k + 1) * dw - .2, top - .2, dep + .4, M.clear, 12);
          K.group(was);
          for (k = 0; k < n; k++) {
            var c0 = a + k * dw + .15, c1 = a + (k + 1) * dw - .15, f = .8;
            box(c0, 4.5, dep, c1, 4.5 + f, dep + .7, fm, 6); box(c0, top - f, dep, c1, top, dep + .7, fm, 6);
            box(c0, 4.5, dep, c0 + f, top, dep + .7, fm, 6); box(c1 - f, 4.5, dep, c1, top, dep + .7, fm, 6);
            var hu = (n === 2 ? (k ? c0 + 1.8 : c1 - 1.8) : c1 - 1.8);
            tube(function (s) { return [hu, 40 + 14 * s, dep + 1.6]; }, .3, 4, 8, fm);
          }
        }
        u += q.w;
      });
      return u1;
    }

    K.garments = garments; K.shoes = shoes; K.handbag = handbag; K.wardrobeRun = wardrobeRun;

    K.diningChair = diningChair; K.plate = plate; K.deskKit = deskKit; K.bench = bench; K.diningTable = diningTable;
    K.fronts = fronts; K.sideboard = sideboard; K.shelfThings = shelfThings; K.crockery = crockery;
  };
})(this);
