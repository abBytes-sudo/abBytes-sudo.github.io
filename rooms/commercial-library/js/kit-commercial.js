/* The commercial kit, on top of js/kit.js, js/forms.js, js/fixtures.js and js/furniture.js: what offices,
   restaurants and shops are furnished with. Same conventions: inches, y up. Wall pieces are in wall axes
   (u along, y up, d into the room). Seating, counters and banquettes are in their own frame and are stood in
   the room with K.nest(K.facing([x, 0, z], front), fn) (K.nest works inside another frame; K.within does not).
   Everything here is light on vertices: a restaurant has sixty chairs. Load after furniture.js.
   See NOTES.md for the list of pieces and their options. */
(function (host) {
  'use strict';
  var kit = (typeof module !== 'undefined' && module.exports) ? require('./kit.js') : host.RoomKit;
  var before = kit.forms;
  kit.forms = function (K) {
    if (before) before(K);
    var M = K.M, PI = K.PI, box = K.box, rbox = K.rbox, lathe = K.lathe, tube = K.tube, plane = K.plane, surf = K.surf,
        range = K.range, lerp = K.lerp, nest = K.nest;
    var cl = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
    var def = function (v, d) { return v === undefined ? d : v; };
    function inGroup(name, fn) { var was = K.groupNow(); K.group(name); fn(); K.group(was); }
    /* stand something at (x, z) facing (fx, fz) */
    function put(x, z, fx, fz, fn) { nest(K.facing([x, 0, z], [fx, 0, fz]), fn); }

    /* ================= small parts ================= */
    /* a light ball (a lamp globe, a bulb): 104 vertices at the default */
    function orb(cx, cy, cz, r, m, seg, sq) {
      surf(range(seg || 12), range(Math.max(4, Math.round((seg || 12) * .6))), function (s, t) {
        var th = s * 2 * PI, a = (t - .5) * PI;
        return [cx + r * Math.cos(a) * Math.cos(th), cy + r * (sq || 1) * Math.sin(a), cz + r * Math.cos(a) * Math.sin(th)];
      }, m, { out: function (p) { return [p[0] - cx, p[1] - cy, p[2] - cz]; } });
    }
    function rodY(x, z, y0, y1, r, m, n) { tube(function (s) { return [x, lerp(y0, y1, s), z]; }, r, 1, n || 6, m); }
    function rodX(x0, x1, y, z, r, m, n) { tube(function (s) { return [lerp(x0, x1, s), y, z]; }, r, Math.max(1, Math.ceil((x1 - x0) / 40)), n || 6, m); }
    function rodZ(x, y, z0, z1, r, m, n) { tube(function (s) { return [x, y, lerp(z0, z1, s)]; }, r, Math.max(1, Math.ceil((z1 - z0) / 40)), n || 6, m); }
    /* a splayed leg from (x, z) on the floor up to (x + dx, y1, z + dz) */
    function legTo(x, z, y1, dx, dz, r, m) { tube(function (s) { return [x + dx * s, y1 * s, z + dz * s]; }, r, 2, 6, m); }
    /* a disc: a plate, a table top's inlay, a seat pad */
    function disc(cx, cz, y, r, th, m, seg) { lathe(cx, cz, [[0, y], [r, y], [r, y + th], [0, y + th]], seg || 16, m, { step: 99 }); }
    /* a bottle or a jar, cheap: kind 0 a wine bottle, 1 a squat jar, 2 a tall carafe */
    function bottle(x, z, y, h, r, m, kind) {
      var P = kind === 1 ? [[0, 0], [1, 0], [1, .78], [.7, .86], [.74, 1], [0, 1]] : kind === 2 ? [[0, 0], [.8, 0], [1, .3], [.5, .7], [.5, 1], [0, 1]] : [[0, 0], [1, 0], [1, .6], [.36, .8], [.36, 1], [0, 1]];
      lathe(x, z, P.map(function (q) { return [q[0] * r, y + q[1] * h]; }), 8, m === undefined ? M.black : m, { step: 99 });
    }
    function glassCup(x, z, y, h, r, m) { lathe(x, z, [[0, y + .2], [r * .7, y + .2], [r, y + h], [r * .86, y + h], [r * .6, y + .4], [0, y + .4]], 8, m === undefined ? M.clear : m, { step: 99 }); }

    /* ================= chairs ================= */
    /* A café or dining chair in its own frame: centred on x = 0, its back at z = 0, the front of the seat at z = d.
       About 350 to 650 vertices. kind:
       'timber'  a framed chair with a carved splat and a pad      'steel'   a pressed-steel stacking chair
       'cane'    a bentwood bistro chair, round cane seat, hoop back   'rattan'  a woven tub on a metal base
       'uph'     a padded seat and back on four legs (o.gloss for leather is the look's sofa gloss)
       o.m the pad or upholstery, o.frameM the frame, o.w, o.d, o.seat, o.backH, o.arms */
    function cafeChair(kind, o) {
      o = o || {};
      var w = o.w || 17.5, d = o.d || 17, seat = o.seat || 18, backH = o.backH || 33, hw = w / 2;
      var m = def(o.m, M.sofa), fm = def(o.frameM, M.wood);
      var lean = def(o.lean, 2.2), zb = function (y) { return -lean * cl((y - seat) / (backH - seat)); };
      if (kind === 'cane') {
        var r = hw - .4, cz = d / 2 + .5;
        lathe(0, cz, [[0, seat - 1.3], [r, seat - 1.3], [r + .5, seat - .6], [r, seat], [r - 1.6, seat]], 16, fm, { step: 99 });
        disc(0, cz, seat - .05, r - 1.5, .1, M.cane, 14);
        [[-1, 1], [1, 1]].forEach(function (q) { legTo(q[0] * (r - .2), cz + r * .55, seat - 1, -q[0] * 1.4, -1.2, .55, fm); });
        /* the back legs run on up into the hoop; a second, smaller hoop inside it */
        var hoop = function (k, y0) {
          return function (s) {
            var x = -Math.cos(PI * s) * (r - .6) * k, e = Math.min(s, 1 - s), y;
            if (e < .2) y = lerp(y0, seat + 1, e / .2); else y = seat + 1 + (backH * (k < 1 ? .9 : 1) - seat - 1) * Math.pow(Math.sin(PI * (e - .2) / .6), .6);
            return [x * (e < .2 && k === 1 ? 1 + .1 * (1 - e / .2) : 1), y, cz - r * .72 + zb(y) - (e < .2 && k === 1 ? 1.4 * (1 - e / .2) : 0)];
          };
        };
        tube(hoop(1, 0), .55, 24, 6, fm);
        tube(hoop(.6, seat - .5), .4, 14, 5, fm);
        return;
      }
      if (kind === 'rattan') {
        var rr = hw + 1, c0 = d / 2;
        surf(range(14), range(4), function (s, t) {                       // the woven tub: back and arms in one sweep
          var a = PI * (-.12 + 1.24 * s), top = seat + 5 + (backH - seat - 5) * Math.pow(Math.sin(PI * s), 1.5), y = lerp(seat - 1.5, top, t), k = 1 + .08 * t;
          return [-rr * k * Math.cos(a), y, c0 - (rr - 1) * k * Math.sin(a) + 2];
        }, M.cane, { out: function (p) { return [p[0], 0, p[2] - c0 - 4]; } });
        surf(range(14), range(4), function (s, t) {
          var a = PI * (-.12 + 1.24 * s), top = seat + 5 + (backH - seat - 5) * Math.pow(Math.sin(PI * s), 1.5), y = lerp(seat - 1.5, top, t), k = 1 + .08 * t;
          return [-(rr - .5) * k * Math.cos(a), y, c0 - (rr - 1.5) * k * Math.sin(a) + 2];
        }, M.cane, { out: function (p) { return [-p[0], 0, c0 + 4 - p[2]]; } });
        tube(function (s) { var a = PI * (-.12 + 1.24 * s), top = seat + 5 + (backH - seat - 5) * Math.pow(Math.sin(PI * s), 1.5); return [-rr * 1.08 * Math.cos(a), top, c0 - (rr - 1) * 1.08 * Math.sin(a) + 2]; }, .55, 14, 5, M.cane);
        lathe(0, c0 + 1, [[0, seat - 2.2], [rr - 1, seat - 2.2], [rr - .4, seat - 1.6], [rr - .8, seat - .2], [0, seat + .6]], 14, m, { step: 99 });
        [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(function (q) { legTo(q[0] * (rr - 1.5), c0 + 1 + q[1] * (rr - 2), seat - 2, -q[0] * 2.2, -q[1] * 2.2, .42, fm); });
        return;
      }
      var steel = kind === 'steel', uph = kind === 'uph', lr = steel ? .5 : uph ? .62 : .7, px = hw - 1;
      /* back posts that lean, front legs */
      [-px, px].forEach(function (x) {
        tube(function (s) { var y = backH * s; return [x * (1 + (steel ? .06 * (1 - s) : 0)), y, .9 + zb(y) - (s < .5 ? 1.6 * (1 - 2 * s) : 0)]; }, lr, 5, 6, fm);
        legTo(x * (steel ? 1.08 : 1), d - .6 + (steel ? .8 : 0), seat - 1, steel ? -x * .08 : 0, steel ? -1 : -.3, lr, fm);
      });
      if (uph) {
        rbox(-hw + .3, seat - 3.6, .6, hw - .3, seat, d, 1.3, m, 12);
        rbox(-hw + .5, seat + 1.2, -1.2, hw - .5, backH, 1.2, 1.1, m, 12, function (p) { var u = p[0] / hw; return [p[0], p[1], p[2] + zb(p[1]) + 1.5 * u * u + .9]; });
        if (o.arms) [-1, 1].forEach(function (sd) {
          tube(function (s) { return [sd * (hw - .2), seat + 6.5 - 1.2 * s * s, lerp(1 + zb(seat + 7), d - 2, s)]; }, .7, 3, 6, fm);
          rodY(sd * (hw - .2), d - 2.2, seat - 1, seat + 5.4, .55, fm);
        });
      } else {
        rbox(-hw + .2, seat - 1.5, .5, hw - .2, seat, d, steel ? .4 : .5, steel ? fm : fm, 12);
        if (!steel) rbox(-hw + 1.4, seat - .1, 1.8, hw - 1.4, seat + 1.1, d - .9, .5, m, 12);
        /* the top rail and the splat (timber: a shaped splat; steel: one pressed sheet) */
        if (steel) rbox(-px, seat + 7, -.25, px, backH + .3, .25, .2, fm, 12, function (p) { var u = p[0] / px; return [p[0], p[1], p[2] + zb(p[1]) + .9 + 1.2 * u * u]; });
        else {
          tube(function (s) { var x = lerp(-px, px, s); return [x, backH - .9, .9 + zb(backH) - 1.2 * Math.sin(PI * s)]; }, .95, 6, 6, fm);
          tube(function (s) { var x = lerp(-px, px, s); return [x, seat + 5, .9 + zb(seat + 5) - .9 * Math.sin(PI * s)]; }, .55, 4, 6, fm);
          var sw = o.splat || 5;                                           // the splat: a vase-shaped board between the rails
          surf(range(2), range(6), function (s, t) { var y = lerp(seat + 5, backH - 1, t), k = sw * (.55 + .45 * Math.sin(PI * (t * .8 + .1))) / 2; return [lerp(-k, k, s), y, .2 + zb(y)]; }, fm, { out: function () { return [0, 0, 1]; } });
          surf(range(2), range(6), function (s, t) { var y = lerp(seat + 5, backH - 1, t), k = sw * (.55 + .45 * Math.sin(PI * (t * .8 + .1))) / 2; return [lerp(-k, k, s), y, -.3 + zb(y)]; }, fm, { out: function () { return [0, 0, -1]; } });
        }
      }
    }
    /* A bar stool, centred on (0, 0), facing +z. o.seat (30 a bar, 26 a counter), o.m, o.frameM, o.back, o.kind 'round' | 'saddle' */
    function barStool(o) {
      o = o || {};
      var seat = o.seat || 30, m = def(o.m, M.sofa), fm = def(o.frameM, M.black), r = o.r || 7;
      if (o.kind === 'saddle') rbox(-r, seat - 2.4, -r + 1, r, seat, r - 1, 1, m, 12, function (p) { var u = p[0] / r; return [p[0], p[1] + .9 * u * u, p[2]]; });
      else lathe(0, 0, [[0, seat - 2.6], [r - .4, seat - 2.6], [r, seat - 1.8], [r - .2, seat - .4], [r - 1.6, seat], [0, seat]], 14, m, { step: 99 });
      [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(function (q) { legTo(q[0] * (r + 1.2), q[1] * (r + 1.2), seat - 2.4, -q[0] * 3, -q[1] * 3, .5, fm); });
      var fy = seat - 19, k = (r + 1.2) - 3 * fy / (seat - 2.4);
      tube(function (s) { var a = 2 * PI * s + PI / 4, e = Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))); return [k * Math.cos(a) / e, fy, k * Math.sin(a) / e]; }, .36, 8, 5, def(o.ringM, fm));
      if (o.back) {
        [-1, 1].forEach(function (sd) { rodY(sd * (r - 1.5), -r + .6, seat - 1, seat + o.back - 1, .4, fm); });
        rbox(-r + .6, seat + o.back - 4.5, -r + .1, r - .6, seat + o.back, -r + 1.3, .5, m, 12);
      }
    }
    /* A boardroom chair on a swivel base, the seat centred on (0, 0), facing +z. kind 'exec' (a high padded back
       with arms), 'mesh' (a slim framed back), 'shell' (an upholstered tub on a four-star base). */
    function meetingChair(kind, o) {
      o = o || {};
      var m = def(o.m, M.sofa), fm = def(o.frameM, M.black), seat = o.seat || 19, backH = o.backH || (kind === 'exec' ? 44 : 38), star = kind === 'shell' ? 4 : 5;
      for (var i = 0; i < star; i++) (function (a) {
        var c = Math.cos(a), s = Math.sin(a);
        tube(function (t) { return [11.5 * c * t, 3.6 - 1.4 * t, 11.5 * s * t]; }, function (t) { return .9 - .3 * t; }, 2, 6, fm);
        if (kind !== 'shell') orb(12 * c, 1.1, 12 * s, 1.1, M.black, 6);
      })(i * 2 * PI / star + PI / 10);
      lathe(0, 0, [[2.2, 2.6], [1.2, 4], [1.1, seat - 4], [2.6, seat - 3.2]], 8, fm, { step: 99 });
      if (kind === 'mesh') {
        rbox(-9.4, seat - 2.8, -8.4, 9.4, seat, 9, 1.4, m, 12);
        tube(function (t) { return [0, lerp(seat - 3, seat + 5, t), lerp(-6, -10.6, t * t)]; }, .8, 3, 6, fm);
        /* the frame of the back and the mesh stretched in it */
        var bk = function (u, t) { return [u * 8.6 * (1 - .1 * t * t), lerp(seat + 4, backH, t), -10.6 - 2.6 * t + 2 * u * u + 1.2 * Math.sin(PI * t * .8)]; };
        [-1, 1].forEach(function (sd) { tube(function (t) { return bk(sd, t); }, .5, 5, 6, fm); });
        [0, 1].forEach(function (t) { tube(function (s) { return bk(2 * s - 1, t); }, .5, 5, 6, fm); });
        [1, -1].forEach(function (sd) { surf(range(6), range(5), function (s, t) { var p = bk(2 * s - 1, t); return [p[0], p[1], p[2] + sd * .08]; }, def(o.backM, M.fabric), { out: function () { return [0, 0, sd]; } }); });
      } else if (kind === 'exec') {
        rbox(-10, seat - 3.6, -9, 10, seat + .4, 9.4, 1.8, m, 12);
        rbox(-9.6, seat - 1, -1.6, 9.6, backH, 1.6, 1.5, m, 8, function (p) {
          var u = p[0] / 9.6, t = cl((p[1] - seat) / (backH - seat));
          return [p[0] * (1 - .14 * t * t), p[1], p[2] - 9.4 - 3 * t + 2.4 * u * u + 1.2 * Math.sin(PI * t * .7)];
        });
        tube(function (s) { var x = lerp(-8, 8, s), u = x / 9.6; return [x * .86, backH + .2, -12.6 + 2.4 * u * u]; }, .32, 6, 5, def(o.pipeM, fm));
      } else {
        rbox(-9.6, seat - 3.4, -8.6, 9.6, seat + .3, 9, 1.8, m, 12);
        surf(range(14), range(4), function (s, t) {                        // the tub
          var a = PI * (-.1 + 1.2 * s), top = seat + 6 + (backH - seat - 6) * Math.pow(Math.sin(PI * s), 1.3), y = lerp(seat - 3, top, t);
          return [-10.6 * Math.cos(a), y, 1 - 10 * Math.sin(a) - 1.5 * t];
        }, m, { out: function (p) { return [p[0], 0, p[2] - 4]; } });
        surf(range(14), range(4), function (s, t) {
          var a = PI * (-.1 + 1.2 * s), top = seat + 6 + (backH - seat - 6) * Math.pow(Math.sin(PI * s), 1.3), y = lerp(seat - 1, top, t);
          return [-9.2 * Math.cos(a), y, 1 - 8.6 * Math.sin(a) - 1.5 * t];
        }, m, { out: function (p) { return [-p[0], .4, 4 - p[2]]; } });
        tube(function (s) { var a = PI * (-.1 + 1.2 * s), top = seat + 6 + (backH - seat - 6) * Math.pow(Math.sin(PI * s), 1.3); return [-9.9 * Math.cos(a), top, 1 - 9.3 * Math.sin(a) - 1.5]; }, .75, 14, 6, m);
      }
      if (kind !== 'shell' && o.arms !== false) [-1, 1].forEach(function (sd) {
        tube(function (t) { return [sd * (9 + 1.2 * t), lerp(seat - 3, seat + 6.6, t), lerp(-1, -2.2, t)]; }, .5, 3, 6, fm);
        rbox(sd * 10.2 - 1.3, seat + 6.4, -6.5, sd * 10.2 + 1.3, seat + 7.5, 4.5, .5, kind === 'exec' ? m : M.black, 12);
      });
    }

    /* ================= tables ================= */
    /* A café or restaurant table at (cx, cz). o.shape 'square' | 'round' | 'rect'; o.w across x, o.d across z (or o.r);
       o.h; o.m the top, o.th its thickness, o.edgeM a metal band round its edge; o.base 'pedestal' (a column on a
       round foot) | 'iron' (a cast cross foot) | 'legs' (four legs and an apron) | 'trestle' (two slab ends) |
       'pipe' (four pipe legs) | 'twin' (two cast columns, for a long top) | 'none'; o.baseM */
    function cafeTable(cx, cz, o) {
      o = o || {};
      var h = o.h || 30, th = o.th || 1.5, m = def(o.m, M.wood), bm = def(o.baseM, M.black), round = o.shape === 'round';
      var w = o.w || 30, d = o.d || w, r = o.r || w / 2, yb = h - th, base = o.base || 'pedestal';
      if (round) {
        lathe(cx, cz, [[0, yb], [r - .5, yb], [r, yb + .4], [r, h - .3], [r - .3, h], [0, h]], 24, m, { step: 99 });
        if (o.edgeM !== undefined) lathe(cx, cz, [[r + .06, yb + .15], [r + .06, h - .15]], 24, o.edgeM, { step: 99 });
      } else {
        rbox(cx - w / 2, yb, cz - d / 2, cx + w / 2, h, cz + d / 2, def(o.edge, .35), m, Math.max(w, d) / 3);
        if (o.edgeM !== undefined) [[cx - w / 2 - .08, cz - d / 2 - .08, cx + w / 2 + .08, cz - d / 2], [cx - w / 2 - .08, cz + d / 2, cx + w / 2 + .08, cz + d / 2 + .08], [cx - w / 2 - .08, cz - d / 2, cx - w / 2, cz + d / 2], [cx + w / 2, cz - d / 2, cx + w / 2 + .08, cz + d / 2]].forEach(function (q) { box(q[0], yb + .15, q[1], q[2], h - .15, q[3], o.edgeM, 60); });
      }
      var hw = (round ? r * .7 : w / 2), hd = (round ? r * .7 : d / 2);
      if (base === 'pedestal') {
        var fr = o.foot || Math.min(hw, hd) * .62;
        lathe(cx, cz, [[fr, 0], [fr, .7], [fr * .7, 1.4], [1.7, 2.4], [1.5, yb - 2], [3.2, yb - .6], [3.2, yb]], 12, bm, { step: 99 });
      } else if (base === 'iron') {
        var f = o.foot || Math.min(hw, hd) * .75;
        [[1, 0], [0, 1]].forEach(function (q) { rbox(cx - (q[0] ? f : 1.2), 0, cz - (q[1] ? f : 1.2), cx + (q[0] ? f : 1.2), 1.5, cz + (q[1] ? f : 1.2), .4, bm, 40); });
        lathe(cx, cz, [[2.4, 1.4], [1.3, 3], [1.3, yb - 3], [2.6, yb - .8], [5, yb]], 8, bm, { step: 99 });
      } else if (base === 'none') {
      } else if (base === 'twin') {                                        // two cast columns under a long top
        var tf = o.foot || Math.min(hd * .58, 9);
        [cx - w / 4, cx + w / 4].forEach(function (x) {
          rbox(x - 1.2, 0, cz - tf, x + 1.2, 1.5, cz + tf, .4, bm, 40); rbox(x - tf * .55, 0, cz - 1.2, x + tf * .55, 1.5, cz + 1.2, .4, bm, 40);
          lathe(x, cz, [[2.2, 1.4], [1.2, 3], [1.2, yb - 3], [2.4, yb - .8], [4.4, yb]], 8, bm, { step: 99 });
        });
      } else if (base === 'trestle') {
        var ins = Math.min(8, w * .18);
        [cx - w / 2 + ins, cx + w / 2 - ins - 2.4].forEach(function (x) { rbox(x, 0, cz - d / 2 + 5, x + 2.4, yb, cz + d / 2 - 5, .3, bm, 40); });
        box(cx - w / 2 + ins + 2.4, yb - 6, cz - 1, cx + w / 2 - ins - 2.4, yb - 2, cz + 1, bm, 60);
      } else {
        var ix = base === 'pipe' ? 2.6 : 2.2, lr = base === 'pipe' ? .7 : 1;
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) {
          if (base === 'pipe') rodY(cx + q[0] * (hw - ix), cz + q[1] * (hd - ix), 0, yb, lr, bm);
          else tube(function (s) { return [cx + q[0] * (hw - ix), yb * (1 - s), cz + q[1] * (hd - ix)]; }, function (s) { return lerp(1.15, .7, s); }, 2, 6, bm);
        });
        if (base !== 'pipe') [[cx - hw + ix, cz - hd + ix - .5, cx + hw - ix, cz - hd + ix + .5], [cx - hw + ix, cz + hd - ix - .5, cx + hw - ix, cz + hd - ix + .5],
          [cx - hw + ix - .5, cz - hd + ix, cx - hw + ix + .5, cz + hd - ix], [cx + hw - ix - .5, cz - hd + ix, cx + hw - ix + .5, cz + hd - ix]].forEach(function (q) { box(q[0], yb - 3, q[1], q[2], yb, q[3], bm, 60); });
        else if (o.shelf !== false) lathe(cx, cz, [[2.2, yb - .5], [2.2, yb]], 8, bm, { step: 99 });
      }
    }
    /* A long oval (or boat-shaped) table top: a superellipse a by b (half sizes) of power n (2 an ellipse, 3 to 4 a
       boat shape) from y0 to y1, meshed in rings so the light lies evenly across it. For a boardroom table. */
    function ovalSlab(cx, cz, a, b, n, y0, y1, m, o) {
      o = o || {};
      var seg = o.seg || 96, rings = o.rings || Math.max(4, Math.round(Math.min(a, b) / 4)), e = 2 / (n || 2);
      var rim = function (s, k) { var th = 2 * PI * s, c = Math.cos(th), sn = Math.sin(th); return [cx + a * k * (c < 0 ? -1 : 1) * Math.pow(Math.abs(c), e), cz + b * k * (sn < 0 ? -1 : 1) * Math.pow(Math.abs(sn), e)]; };
      surf(range(seg), range(rings), function (s, t) { var p = rim(s, t); return [p[0], y1, p[1]]; }, m, { n: function () { return [0, 1, 0]; } });
      surf(range(seg), [0, .5, 1], function (s, t) { var p = rim(s, 1); return [p[0], lerp(y1, y0, t), p[1]]; }, m, { out: function (p) { return [(p[0] - cx) / a, 0, (p[2] - cz) / b]; } });
      surf(range(seg), range(2), function (s, t) { var p = rim(s, t); return [p[0], y0, p[1]]; }, m, { n: function () { return [0, -1, 0]; } });
    }
    /* what is laid on a table for one diner at (x, z) facing (dx, dz): kind 'fine' (a charger, a plate, a napkin, a
       stemmed glass), 'casual' (a plate, a tumbler), 'bare' (nothing) */
    function cover(x, z, dx, dz, y, kind, o) {
      o = o || {};
      if (kind === 'bare') return;
      var sx = -dz, sz = dx;
      if (kind === 'fine') disc(x, z, y, 5.6, .18, def(o.chargerM, M.metal), 14);
      lathe(x, z, [[0, y + .2], [2.7, y + .2], [4.5, y + .62], [4.4, y + .8], [2.6, y + .5], [0, y + .5]], 14, M.ceramic, { step: 99 });
      box(x - sx * 7 - (dx ? 2.4 : 1.2), y, z - sz * 7 - (dz ? 2.4 : 1.2), x - sx * 7 + (dx ? 2.4 : 1.2), y + .4, z - sz * 7 + (dz ? 2.4 : 1.2), M.linen, 60);
      inGroup('clear', function () {
        var gx = x + sx * 5.6 - dx * 5, gz = z + sz * 5.6 - dz * 5;
        if (kind === 'fine') lathe(gx, gz, [[0, y], [1.4, y], [.2, y + .4], [.2, y + 3.4], [1.4, y + 4.6], [1.5, y + 7], [1.3, y + 7], [1.2, y + 4.8], [0, y + 4.2]], 8, M.clear, { step: 99 });
        else glassCup(gx, gz, y, 4.2, 1.4);
      });
    }
    /* a candle in a glass, a small vase with a stem: something for the middle of a table */
    function tableLight(x, z, y, m) {
      lathe(x, z, [[0, y], [1.5, y], [1.7, y + 3], [1.5, y + 3], [1.3, y + .3], [0, y + .3]], 8, def(m, M.glass), { step: 99 });
      orb(x, y + 1.6, z, .5, M.bulb, 6);
    }
    function budVase(x, z, y, m) {
      lathe(x, z, [[0, y], [1.1, y], [1.5, y + 2], [.5, y + 4.4], [.6, y + 5], [0, y + 5]], 8, def(m, M.ceramic), { step: 99 });
      K.leafAt([x, y + 5, z], [.2, 1, .1], 5, 1.1); K.leafAt([x, y + 5, z], [-.4, 1, -.2], 4, 1);
    }

    /* ================= banquettes and booths ================= */
    /* A banquette in its own frame: it runs along x from 0 to len, its back to the wall at z = 0, the seat's front at
       z = o.d (24). o.kind 'plain' | 'channel' (vertical channels) | 'bolster' (a low back with round bolsters) |
       'tuft' (a buttoned back); o.backH (36; 52 for a high booth); o.m the upholstery, o.baseM the plinth,
       o.capM a rail along the top; o.cushions loose cushions in the accent cloth, one every o.cushions inches */
    function banquette(len, o) {
      o = o || {};
      var d = o.d || 24, seat = o.seat || 18, backH = o.backH || 36, m = def(o.m, M.fabric), kind = o.kind || 'plain', bt = o.backT || 4.5;
      var n = Math.max(1, Math.round(len / (o.bay || 60))), sw = len / n;
      box(.6, 0, 1, len - .6, 4, d - 2.5, def(o.baseM, M.black), 60, 'y');
      rbox(0, 4, 0, len, seat - 5, d - .6, .6, def(o.frameM, m), 60);
      for (var i = 0; i < n; i++) {
        rbox(i * sw + .25, seat - 5.2, bt - .6, (i + 1) * sw - .25, seat, d, 1.6, m, 30, function (p) { var u = (p[0] - i * sw) / sw * 2 - 1, t = cl((p[1] - seat + 5.2) / 5.2); return [p[0], p[1] + .7 * t * (1 - u * u * u * u), p[2]]; });
      }
      var top = kind === 'bolster' ? Math.min(backH, seat + 12) : backH;
      if (kind === 'channel') {
        var pitch = o.pitch || 5, nc = Math.round(len / pitch), S = [];
        for (var c = 0; c <= nc * 4; c++) S.push(c / (nc * 4));
        surf(S, range(3), function (s, t) { var y = lerp(seat - 1, top, t); return [s * len, y, bt - 1.4 * (y - seat) / (top - seat) + 1.1 * Math.abs(Math.sin(PI * s * nc)) - .4]; }, m, { out: function () { return [0, .1, 1]; } });
        box(0, seat - 5, 0, len, top, bt - 2.4, def(o.frameM, m), 60, 'Z');
        tube(function (s) { return [s * len, top, bt - 2]; }, 1.1, Math.ceil(len / 30), 6, m);
      } else if (kind === 'arch') {                                         // each bay's back is a panel with a round head
        var rise = Math.min(sw / 2, (top - seat) * .62), SS = [];
        for (var q = 0; q <= 14; q++) SS.push((1 - Math.cos(PI * q / 14)) / 2);
        for (var a = 0; a < n; a++) (function (x0) {
          var head = function (s) { return top - rise + rise * Math.sqrt(Math.max(0, 1 - (2 * s - 1) * (2 * s - 1))); };
          var lean = function (y) { return bt - 1.4 * (y - seat) / (top - seat); };
          surf(SS, range(4), function (s, t) { var y = lerp(seat - 1, head(s), t); return [x0 + .3 + s * (sw - .6), y, lean(y) + .7 * Math.sin(PI * s) * Math.sin(PI * Math.min(1, t * 1.2) / 2)]; }, m, { out: function () { return [0, .1, 1]; } });
          surf(SS, [0, 1], function (s, t) { var y = head(s); return [x0 + .3 + s * (sw - .6), y, lerp(lean(y), 0, t)]; }, m, { out: function (p, s) { return [2 * s - 1, Math.sqrt(Math.max(.04, 1 - (2 * s - 1) * (2 * s - 1))), 0]; } });
        })(a * sw);
        box(0, seat - 5, 0, len, top - rise, bt - 2.6, def(o.frameM, m), 60, 'Z');
      } else {
        for (var j = 0; j < n; j++) rbox(j * sw + .2, seat - 1.5, 0, (j + 1) * sw - .2, top, bt, 1.5, m, 30, function (p) { var t = cl((p[1] - seat) / (top - seat)); return [p[0], p[1], p[2] - 1.6 * t + (p[2] > bt / 2 ? .5 * Math.sin(PI * t) : 0)]; });
        if (kind === 'tuft') for (var bx = 6; bx < len - 3; bx += 9) [seat + (top - seat) * .36, seat + (top - seat) * .72].forEach(function (y, k) { orb(bx + (k ? 4.5 : 0), y, bt - 1.4 * (y - seat) / (top - seat) + .25, .55, def(o.buttonM, m), 6); });
        if (kind === 'bolster') for (var b = 0; b < n; b++) {
          var bx0 = b * sw + 3, bx1 = (b + 1) * sw - 3;
          tube(function (s) { return [lerp(bx0, bx1, s), top + 3.2, bt - 1.2]; }, 3.6, 4, 8, def(o.bolsterM, M.accent));
          [bx0, bx1].forEach(function (x, e) { surf(range(8), [0, 1], function (s, t) { var a = 2 * PI * s; return [x, top + 3.2 + 3.6 * t * Math.sin(a), bt - 1.2 + 3.6 * t * Math.cos(a)]; }, def(o.bolsterM, M.accent), { n: function () { return [e ? 1 : -1, 0, 0]; } }); });
        }
      }
      if (o.capM !== undefined) rbox(-.3, top + (kind === 'bolster' ? 7 : .2), -.2, len + .3, top + (kind === 'bolster' ? 8.6 : 1.8), bt - (kind === 'channel' ? 2 : 1.2), .4, o.capM, 60);
      if (o.cushions) for (var x = o.cushions / 2; x < len; x += o.cushions) K.pillow(x, seat + 8.5, bt + 3.4, 7.5, 7.5, 2.4, .32, M.accent, (x % 7) * .05 - .1, 12);
    }

    /* ================= counters ================= */
    /* A service counter in its own frame: it runs along x from 0 to len; the staff stand at z < 0, the customer's
       face is at z = o.d (24). o.h (42 a bar, 36 a counter, 30 a desk); o.m the front, o.topM, o.front 'plain' |
       'flute' | 'slat' | 'panel' | 'tile' (M.tile, the look's tileA) ; o.over the top's overhang to the customer (8);
       o.rail a foot rail (its metal); o.toe a lit toe line (true) ; o.lower [x0, x1, h]: a lowered length;
       o.ends false leaves the ends open (it runs into walls) */
    function counter(len, o) {
      o = o || {};
      var d = o.d || 24, H = o.h || 42, m = def(o.m, M.joinery), tm = def(o.topM, M.stone), over = def(o.over, 8), tt = o.topTh || 1.6, toe = 4;
      var runs = o.lower ? [[0, o.lower[0], H], [o.lower[0], o.lower[1], o.lower[2]], [o.lower[1], len, H]].filter(function (q) { return q[1] - q[0] > .5; }) : [[0, len, H]];
      runs.forEach(function (q) {
        var x0 = q[0], x1 = q[1], h = q[2];
        box(x0 + (x0 ? 0 : .8), 0, 1, x1 - (x1 === len ? .8 : 0), toe, d - 1.6, M.black, 60, 'y');
        if (o.toe) plane([x0 + 1, toe - .3, d - 1.5], [x1 - x0 - 2, 0, 0], [0, 0, 1.2], M.led, 30);
        box(x0, toe, 0, x1, h - tt, d, m, 12, 'Z');
        var f = o.front || 'plain';
        if (f === 'flute') K.flutes(x0, x1, toe, h - tt, d, { pitch: o.pitch || 2.2, depth: .7, gap: .15, m: m });
        else if (f === 'slat') { plane([x0, toe, d], [x1 - x0, 0, 0], [0, h - tt - toe, 0], def(o.backM, M.black), 12); K.slats(x0 + .4, x1 - .4, toe, h - tt, d, { w: 1.6, gap: 1, depth: 1.1, m: m }); }
        else if (f === 'tile') plane([x0, toe, d], [x1 - x0, 0, 0], [0, h - tt - toe, 0], M.tile, 6);
        else {
          plane([x0, toe, d], [x1 - x0, 0, 0], [0, h - tt - toe, 0], m, 12);
          if (f === 'panel') K.panels(x0 + 3, x1 - 3, toe + 3, h - tt - 3, Math.max(1, Math.round((x1 - x0) / 30)), 3, m, d);
        }
        rbox(x0 - (x0 ? 0 : 1), h - tt, -1.5, x1 + (x1 === len ? 1 : 0), h, d + over, .4, tm, 30);
        if (o.band !== undefined) box(x0, h - tt - 1.2, d + .02, x1, h - tt, d + .5, o.band, 60);
      });
      if (o.rail !== undefined) {
        tube(function (s) { return [lerp(2, len - 2, s), 8, d + 5]; }, .75, Math.ceil(len / 30), 6, o.rail);
        for (var x = 3; x <= len - 3 + .01; x += (len - 6) / Math.max(1, Math.round(len / 48))) tube(function (s) { return [x, 8 - 2 * s, d + 5 - 5 * s]; }, .45, 1, 5, o.rail);
      }
    }
    /* A back bar against a wall (wall axes) from u0 to u1: cupboards to o.base (36) with a top, then shelves at o.ys
       with bottles and glasses, a strip of light under each. o.m, o.topM, o.backM the wall behind, o.front, o.things
       'bottles' | 'jars' | 'crockery' | 'none' */
    function backBar(u0, u1, o) {
      o = o || {};
      var m = def(o.m, M.joinery), base = o.base || 36, dep = o.dep || 20, ud = o.updep || 10, top = o.top || 96, ys = o.ys || [52, 68, 84], things = o.things || 'bottles';
      rbox(u0, 4, 0, u1, base - 1.4, dep, .3, m, 30);
      box(u0 + 1, 0, 0, u1 - 1, 4, dep - 2, M.black, 60, 'zY');
      K.fronts(u0 + .5, u1 - .5, 4.6, base - 1.8, dep, Math.max(2, Math.round((u1 - u0) / 22)), o.front || 'plain', m, { handleM: o.handleM, handles: o.handles });
      rbox(u0 - .3, base - 1.4, -.2, u1 + .3, base, dep + .8, .3, def(o.topM, M.stone), 30);
      plane([u0, base, .3], [u1 - u0, 0, 0], [0, top - base, 0], def(o.backM, m), 6);
      [u0, u1 - 1.2].forEach(function (u) { box(u, base, 0, u + 1.2, top, ud, m, 12, 'z'); });
      box(u0, top - 1.2, 0, u1, top, ud + .6, m, 12, 'z');
      K.reseed(o.seed || 11);
      ys.forEach(function (y) {
        box(u0 + 1.2, y - 1.1, 0, u1 - 1.2, y, ud, def(o.shelfM, m), 30, 'z');
        plane([u0 + 2, y - 1.16, ud - 2.2], [u1 - u0 - 4, 0, 0], [0, 0, .9], M.led, 30);
      });
      plane([u0 + 2, top - 1.26, ud - 2.2], [u1 - u0 - 4, 0, 0], [0, 0, .9], M.led, 30);
      if (things === 'none') return;
      ys.concat([base]).forEach(function (y, k) {
        for (var u = u0 + 4; u < u1 - 4; u += 3.4 + K.rnd() * 2.2) {
          var r = K.rnd();
          if (things === 'bottles' || y === base && things !== 'crockery') { if (r < .82) bottle(u, 2.5 + K.rnd() * (ud - 5), y, 9 + K.rnd() * 3.5, 1.4 + K.rnd() * .3, r < .3 ? M.black : r < .5 ? M.accent : r < .68 ? M.pot : M.ceramic, r > .7 ? 2 : 0); }
          else if (things === 'jars') { bottle(u + 1, ud / 2, y, 7 + K.rnd() * 3, 2.3, r < .4 ? M.ceramic : r < .7 ? M.pot : M.accent, 1); u += 2.5; }
          else { if (r < .5) { for (var i = 0; i < 4; i++) disc(u + 2, ud / 2, y + i * .55, 3.6, .4, M.ceramic, 10); u += 5; } else { lathe(u + 1.5, ud / 2, [[0, y + .3], [1.6, y + .3], [2.6, y + 2.6], [2.4, y + 2.6], [1.5, y + .6], [0, y + .6]], 8, r < .8 ? M.ceramic : M.pot, { step: 99 }); u += 3; } }
        }
      });
    }
    /* A glass display case standing on a counter (the current frame): x0..x1, z0..z1, from y up h. Shelves with
       cakes and loaves, a strip of light in the top. o.m the frame, o.curved a bowed front */
    function displayCase(x0, z0, x1, z1, y, h, o) {
      o = o || {};
      var m = def(o.m, M.metal);
      rbox(x0, y, z0, x1, y + 1.2, z1, .25, m, 60);
      rbox(x0, y + h - 1.4, z0, x1, y + h, z1, .25, m, 60);
      plane([x0 + 1, y + h - 1.42, z0 + 1], [x1 - x0 - 2, 0, 0], [0, 0, z1 - z0 - 2], M.led, 30);
      [[x0, z0], [x1 - .7, z0], [x0, z1 - .7], [x1 - .7, z1 - .7]].forEach(function (q) { box(q[0], y + 1.2, q[1], q[0] + .7, y + h - 1.4, q[1] + .7, m, 60, 'yY'); });
      inGroup('clear', function () {
        plane([x0 + .7, y + 1.2, z1 - .2], [x1 - x0 - 1.4, 0, 0], [0, h - 2.6, 0], M.clear, 30);
        plane([x0 + .2, y + 1.2, z0 + .7], [0, 0, z1 - z0 - 1.4], [0, h - 2.6, 0], M.clear, 30);
        plane([x1 - .2, y + 1.2, z1 - .7], [0, 0, -(z1 - z0 - 1.4)], [0, h - 2.6, 0], M.clear, 30);
        plane([x0 + .7, y + 1.2 + (h - 2.6) * .5, z0 + .8], [x1 - x0 - 1.4, 0, 0], [0, 0, z1 - z0 - 1.6], M.clear, 30);
      });
      K.reseed(o.seed || 29);
      [y + 1.2, y + 1.3 + (h - 2.6) * .5].forEach(function (yy) {
        for (var x = x0 + 5; x < x1 - 4; x += 8.5) {
          var r = K.rnd(), cz = (z0 + z1) / 2;
          disc(x, cz, yy, 3.6, .25, M.ceramic, 10);
          if (r < .4) lathe(x, cz, [[0, yy + .25], [3, yy + .25], [3, yy + 2.6], [0, yy + 2.9]], 10, r < .2 ? M.accent : M.linen, { step: 99 });
          else if (r < .75) orb(x, yy + 1.6, cz, 2.2, r < .55 ? M.pot : M.accent, 8, .62);
          else [-1.6, 0, 1.6].forEach(function (dx) { orb(x + dx, yy + 1, cz + dx * .4, 1, M.linen, 6, .8); });
        }
      });
    }
    /* a host stand or lectern at (0, 0), facing +z */
    function hostStand(o) {
      o = o || {};
      var m = def(o.m, M.joinery), h = o.h || 44, w = o.w || 24, d = o.d || 16;
      box(-w / 2 + 1, 0, -d / 2 + 1, w / 2 - 1, 3, d / 2 - 1, M.black, 60, 'y');
      rbox(-w / 2, 3, -d / 2, w / 2, h - 1.5, d / 2, .4, m, 30);
      if (o.front === 'flute') K.flutes(-w / 2 + .5, w / 2 - .5, 3.5, h - 2, d / 2, { pitch: 2, depth: .6, gap: .15, m: m });
      rbox(-w / 2 - 1, h - 1.5, -d / 2 - 1, w / 2 + 1, h, d / 2 + 1.5, .35, def(o.topM, M.stone), 30);
      box(-7, h, -4, 1, h + .6, 3, M.linen, 60);                          // the book of tables
      rodY(8, -3, h, h + 9, .25, M.metal, 5);
      lathe(8, -3, [[2.6, h + 8], [1.2, h + 11]], 10, M.shade, { step: 99 }); orb(8, h + 9, -3, .6, M.bulb, 6);
    }

    /* ================= lights that hang ================= */
    /* A pendant on a cord from the ceiling over (cx, cz), its lowest point `drop` below `ceil`. kind:
       'globe' an opal ball        'dome' a metal dome, lit under      'cone' an enamel cone
       'drum' a cloth cylinder     'paper' a paper lantern             'cage' a pierced metal lantern
       'bulb' a bare bulb on a cord. o.r, o.m (the metal or the shade's trim), o.h
       Returns [x, y, z] of its light, for a glow. */
    function pendant(cx, cz, ceil, drop, kind, o) {
      o = o || {};
      var r = o.r || 6, m = def(o.m, M.metal), y = ceil - drop, top;
      if (kind === 'globe') { orb(cx, y + r, cz, r, M.glass, 12); top = y + 2 * r; lathe(cx, cz, [[1.4, top - .6], [1.2, top + 1.2]], 8, m, { step: 99 }); top += 1.2; }
      else if (kind === 'dome' || kind === 'cone') {
        var hh = o.h || (kind === 'cone' ? r * .9 : r * .7), P = kind === 'cone' ? [[r, y], [1.2, y + hh], [1, y + hh + 1.4]] : [[r, y], [r * .92, y + hh * .45], [r * .6, y + hh * .85], [1.2, y + hh], [1, y + hh + 1.4]];
        lathe(cx, cz, P, 16, m, { step: 99 });
        lathe(cx, cz, P.slice(0, -1).map(function (q) { return [q[0] - .12, q[1] + .1]; }).reverse(), 16, def(o.inM, M.shade), { step: 99 });
        orb(cx, y + hh * .35, cz, Math.min(1.6, r * .28), M.bulb, 6);
        top = y + hh + 1.4;
      } else if (kind === 'drum') {
        var dh = o.h || r * 1.5;
        lathe(cx, cz, [[r, y], [r, y + dh]], 14, M.shade, { step: 99 });
        [y, y + dh].forEach(function (yy) { lathe(cx, cz, [[r + .12, yy - .3], [r + .12, yy + .3]], 14, m, { step: 99 }); });
        if (o.fringe) lathe(cx, cz, [[r - .1, y - o.fringe], [r, y]], 14, def(o.fringeM, M.cane), { step: 99, wave: function (th) { return 1 + .03 * Math.sin(th * 28); } });
        orb(cx, y + dh * .5, cz, 1.3, M.bulb, 6); top = y + dh;
        [0, 1, 2].forEach(function (k) { var a = k * 2 * PI / 3; tube(function (s) { return [cx + r * (1 - s) * Math.cos(a), top + 3 * s, cz + r * (1 - s) * Math.sin(a)]; }, .08, 1, 3, M.black); });
        top += 3;
      } else if (kind === 'paper') { orb(cx, y + r * .8, cz, r, M.shade, 14, .8); orb(cx, y + r * .8, cz, .9, M.bulb, 6); top = y + r * 1.6; }
      else if (kind === 'cage') {
        var ch = o.h || r * 1.9;
        lathe(cx, cz, [[r * .55, y], [r, y + ch * .22], [r, y + ch * .7], [r * .4, y + ch]], 10, M.glass, { step: 99 });
        lathe(cx, cz, [[0, y - 1.6], [r * .3, y - .8], [r * .6, y + .2]], 10, m, { step: 99 });
        lathe(cx, cz, [[r * .45, y + ch - .2], [1, y + ch + 2], [.6, y + ch + 3]], 10, m, { step: 99 });
        [.22, .46, .7].forEach(function (k) { lathe(cx, cz, [[r + .12, y + ch * k - .25], [r + .12, y + ch * k + .25]], 10, m, { step: 99 }); });
        for (var i = 0; i < 10; i++) (function (a) { tube(function (s) { var yy = lerp(y + ch * .22, y + ch * .7, s); return [cx + (r + .1) * Math.cos(a), yy, cz + (r + .1) * Math.sin(a)]; }, .14, 1, 3, m); })(i * PI / 5);
        orb(cx, y + ch * .45, cz, 1.1, M.bulb, 6); top = y + ch + 3;
      } else { orb(cx, y + 1.6, cz, 1.6, M.bulb, 8, 1.2); lathe(cx, cz, [[.8, y + 3], [.7, y + 5.4]], 6, m, { step: 99 }); top = y + 5.4; }
      tube(function (s) { return [cx, lerp(top, ceil, s), cz]; }, o.rod ? .3 : .09, 1, 4, o.rod ? m : M.black);
      if (o.canopy !== false) lathe(cx, cz, [[0, ceil - .8], [2.2, ceil - .7], [2.4, ceil]], 8, o.rod ? m : M.black, { step: 99 });
      return [cx, y + r * .5, cz];
    }
    /* a long light hung on wires: from (x0, z0) to (x1, z1) (along x or along z), lit underneath */
    function linearPendant(x0, z0, x1, z1, ceil, drop, o) {
      o = o || {};
      var y = ceil - drop, m = def(o.m, M.black), w = o.w || 1.4, alongZ = Math.abs(z1 - z0) > Math.abs(x1 - x0);
      if (alongZ) {
        rbox(x0 - w, y, z0, x0 + w, y + 2, z1, .3, m, 40);
        plane([x0 - w + .25, y - .04, z0 + .5], [2 * w - .5, 0, 0], [0, 0, z1 - z0 - 1], M.led, 12);
        [z0 + (z1 - z0) * .08, (z0 + z1) / 2, z1 - (z1 - z0) * .08].forEach(function (z) { rodY(x0, z, y + 2, ceil, .07, M.black, 3); });
      } else {
        rbox(x0, y, z0 - w, x1, y + 2, z0 + w, .3, m, 40);
        plane([x0 + .5, y - .04, z0 - w + .25], [x1 - x0 - 1, 0, 0], [0, 0, 2 * w - .5], M.led, 12);
        [x0 + (x1 - x0) * .08, (x0 + x1) / 2, x1 - (x1 - x0) * .08].forEach(function (x) { rodY(x, z0, y + 2, ceil, .07, M.black, 3); });
      }
    }
    /* a ceiling fan with a lamp: blades r long */
    function ceilingFan(cx, cz, ceil, drop, r, o) {
      o = o || {};
      var y = ceil - drop, m = def(o.m, M.metal), bm = def(o.bladeM, M.wood);
      rodY(cx, cz, y + 3, ceil, .5, m);
      lathe(cx, cz, [[0, y - 1], [3.4, y - .4], [4, y + 1.4], [2.6, y + 3], [.6, y + 3.4]], 12, m, { step: 99 });
      lathe(cx, cz, [[0, ceil - 1.4], [2.6, ceil - 1.2], [2.8, ceil]], 8, m, { step: 99 });
      for (var i = 0; i < (o.n || 4); i++) put(cx, cz, Math.sin(i * 2 * PI / (o.n || 4) + .4), Math.cos(i * 2 * PI / (o.n || 4) + .4), function () {
        rbox(-2.6, y + 1.1, 5, 2.6, y + 1.5, r, .15, bm, 40, function (p) { var t = (p[2] - 5) / (r - 5); return [p[0] * (1 + .35 * t), p[1] + .5 * p[0] * .2, p[2]]; });
        box(-.8, y + 1, 3, .8, y + 1.5, 6, m, 60);
      });
      if (o.lamp !== false) { orb(cx, y - 3.2, cz, 3.4, M.glass, 10, .8); lathe(cx, cz, [[2.4, y - 1.2], [2.2, y - .6]], 8, m, { step: 99 }); }
    }

    /* ================= ceilings ================= */
    /* a plain ceiling at H in material m (a boarded or a dark ceiling), with a hole [x0, z0, x1, z1] if given, in 'ceil' */
    function plainCeiling(W, L, H, m, hole, step) {
      inGroup('ceil', function () {
        var down = function (x0, z0, x1, z1) { if (x1 - x0 > .01 && z1 - z0 > .01) plane([x0, H, z0], [x1 - x0, 0, 0], [0, 0, z1 - z0], m, step || 6); };
        if (!hole) return down(0, 0, W, L);
        down(0, 0, W, hole[1]); down(0, hole[3], W, L); down(0, hole[1], hole[0], hole[3]); down(hole[2], hole[1], W, hole[3]);
      });
    }
    /* round downlights let into a ceiling at H: [[x, z, r], ...] */
    function downlights(list, H) {
      inGroup('ceil', function () {
        var ring = function (cx, cz, r0, r1, y, m) { surf(range(12), [0, 1], function (s, t) { var th = s * 2 * PI, r = t ? r1 : r0; return [cx + r * Math.cos(th), y, cz + r * Math.sin(th)]; }, m, { n: function () { return [0, -1, 0]; } }); };
        list.forEach(function (p) { var r = p[2] || 1.6; ring(p[0], p[1], 0, r * .62, H - .1, M.downlight); ring(p[0], p[1], r * .62, r, H - .08, M.black); ring(p[0], p[1], r, r + .45, H - .12, M.metal); });
      });
    }
    /* A raft hung under the ceiling: x0..x1 by z0..z1, its underside `drop` below H, with a strip of light round its
       top edge washing the ceiling above. o.m its underside and sides; o.slats timber slats under it (their
       material) running along z; o.frameM a frame round its edge; o.downs [[x, z]] downlights in it */
    function raft(x0, z0, x1, z1, H, drop, o) {
      o = o || {};
      var m = def(o.m, M.trim), y = H - drop, th = o.th || 4;
      inGroup('ceil', function () {
        plane([x0, y, z0], [x1 - x0, 0, 0], [0, 0, z1 - z0], o.slats !== undefined ? M.black : m, 6);
        box(x0, y, z0, x1, y + th, z1, def(o.frameM, m), 12, 'yY');
        plane([x0, y + th, z1], [x1 - x0, 0, 0], [0, 0, z0 - z1], m, 12);
        var c = 2.6;                                                      // the light: a strip lying on the raft, just inside its edge
        [[x0 + 1, z0 + 1, x1 - 1, z0 + 1 + c], [x0 + 1, z1 - 1 - c, x1 - 1, z1 - 1], [x0 + 1, z0 + 1 + c, x0 + 1 + c, z1 - 1 - c], [x1 - 1 - c, z0 + 1 + c, x1 - 1, z1 - 1 - c]].forEach(function (q) {
          plane([q[0], y + th + .15, q[3]], [q[2] - q[0], 0, 0], [0, 0, q[1] - q[3]], M.cove, 12);
        });
        [[x0 + 14, z0 + 14], [x1 - 14, z0 + 14], [x0 + 14, z1 - 14], [x1 - 14, z1 - 14], [(x0 + x1) / 2, (z0 + z1) / 2 - 20], [(x0 + x1) / 2, (z0 + z1) / 2 + 20]].forEach(function (p) { rodY(p[0], p[1], y + th, H, .35, M.black, 4); });
        if (o.slats !== undefined) {
          var sw = o.sw || 2.4, gap = o.gap || 1.6, cut = o.downs || [];
          for (var x = x0 + 1.5; x + sw <= x1 - 1.5; x += sw + gap) {
            var runs = [[z0 + 1.5, z1 - 1.5]];
            cut.forEach(function (d) {
              if (d[0] + 3 < x || d[0] - 3 > x + sw) return;
              runs = runs.reduce(function (out, r) { if (d[1] + 3 <= r[0] || d[1] - 3 >= r[1]) out.push(r); else { if (d[1] - 3 - r[0] > 1) out.push([r[0], d[1] - 3]); if (r[1] - d[1] - 3 > 1) out.push([d[1] + 3, r[1]]); } return out; }, []);
            });
            runs.forEach(function (r) { box(x, y - 1.5, r[0], x + sw, y, r[1], o.slats, 24, 'Y'); });
          }
        }
        if (o.frameM !== undefined) [[x0, z0, x1, z0 + 2.5], [x0, z1 - 2.5, x1, z1], [x0, z0 + 2.5, x0 + 2.5, z1 - 2.5], [x1 - 2.5, z0 + 2.5, x1, z1 - 2.5]].forEach(function (q) { box(q[0], y - (o.slats !== undefined ? 1.8 : .5), q[1], q[2], y, q[3], o.frameM, 24, 'Y'); });
      });
      if (o.downs) downlights(o.downs.map(function (d) { return [d[0], d[1], 1.5]; }), y - (o.slats !== undefined ? 0 : 0));
    }
    /* acoustic fins hung under the ceiling across x0..x1, one every o.pitch along z from z0 to z1 */
    function fins(x0, z0, x1, z1, H, o) {
      o = o || {};
      var m = def(o.m, M.fabric), dep = o.dep || 9, th = o.th || 1.1, pitch = o.pitch || 8;
      inGroup('ceil', function () {
        for (var z = z0; z <= z1 + .01; z += pitch) {
          var d = dep * (o.wave ? .7 + .3 * Math.sin((z - z0) / (z1 - z0) * PI * (o.wave === true ? 2 : o.wave)) : 1);
          box(x0, H - d - 1.5, z - th / 2, x1, H - 1.5, z + th / 2, m, 24, 'Y');
        }
        [x0 + 10, x1 - 10].forEach(function (x) { box(x - .4, H - 1.5, z0 - 1, x + .4, H, z1 + 1, M.black, 60, 'Y'); });
      });
    }
    /* a rooflight: a white grid of bars under panes of sky, over a hole in the ceiling (see plainCeiling) */
    function rooflight(x0, z0, x1, z1, H, nx, nz, o) {
      o = o || {};
      var up = o.up || 14, m = def(o.m, M.trim), bw = o.bar || 1.6;
      inGroup('ceil', function () {
        plane([x0, H + up, z0], [x1 - x0, 0, 0], [0, 0, z1 - z0], M.daylight, 12);
        surf([0, 1], range(2), function (s, t) { return [lerp(x0, x1, s), H + up * t, z0]; }, m, { n: function () { return [0, 0, 1]; } });
        surf([0, 1], range(2), function (s, t) { return [lerp(x0, x1, s), H + up * t, z1]; }, m, { n: function () { return [0, 0, -1]; } });
        surf([0, 1], range(2), function (s, t) { return [x0, H + up * t, lerp(z0, z1, s)]; }, m, { n: function () { return [1, 0, 0]; } });
        surf([0, 1], range(2), function (s, t) { return [x1, H + up * t, lerp(z0, z1, s)]; }, m, { n: function () { return [-1, 0, 0]; } });
        for (var i = 0; i <= nx; i++) { var x = lerp(x0, x1, i / nx); box(x - bw / 2, H - 1, z0, x + bw / 2, H + 3, z1, m, 40, 'Y'); }
        for (var j = 0; j <= nz; j++) { var z = lerp(z0, z1, j / nz); box(x0, H - 1, z - bw / 2, x1, H + 3, z + bw / 2, m, 40, 'Y'); }
      });
    }
    /* a rectangular trough hung under the ceiling, lit from inside onto the ceiling: a cove that needs no drop */
    function lightTrough(x0, z0, x1, z1, y, o) {
      o = o || {};
      var w = o.w || 5, h = o.h || 3.5, m = def(o.m, M.metal);
      inGroup('ceil', function () {
        [[x0, z0, x1, z0 + w], [x0, z1 - w, x1, z1], [x0, z0 + w, x0 + w, z1 - w], [x1 - w, z0 + w, x1, z1 - w]].forEach(function (q) {
          box(q[0], y, q[1], q[2], y + h, q[3], m, 40, 'Y');
          plane([q[0] + .8, y + h + .1, q[3] - .8], [q[2] - q[0] - 1.6, 0, 0], [0, 0, q[1] - q[3] + 1.6], M.cove, 12);
        });
      });
    }

    /* ================= walls and partitions ================= */
    /* The AV wall (wall axes): a display from u0 to u1, its sill at y0, on a dark recessed panel, a camera bar
       under it and speaker slots each side. o.m the panel, o.frameM, o.off the screen switched off */
    function avWall(u0, u1, y0, o) {
      o = o || {};
      var w = u1 - u0, h = w * 9 / 16, m = def(o.m, M.black), pad = def(o.pad, 14);
      rbox(u0 - pad, y0 - 12, 0, u1 + pad, y0 + h + 8, 1.2, .2, m, 30);
      rbox(u0, y0, 1.2, u1, y0 + h, 2.6, .3, M.black, 30);
      plane([u0 + .6, y0 + .6, 2.62], [w - 1.2, 0, 0], [0, h - 1.2, 0], M.screen, 8);
      rbox((u0 + u1) / 2 - 11, y0 - 6.5, 1.2, (u0 + u1) / 2 + 11, y0 - 3.5, 3.6, .8, M.black, 30);
      orb((u0 + u1) / 2, y0 - 5, 3.7, .8, M.clear, 6);
      [u0 - pad + 2.5, u1 + pad - 6.5].forEach(function (u) { for (var k = 0; k < 9; k++) box(u, y0 + 4 + k * (h - 8) / 9, 1.2, u + 4, y0 + 5.2 + k * (h - 8) / 9, 1.5, M.metal, 30, 'z'); });
      if (o.frameM !== undefined) K.run(K.rect(u0 - pad, y0 - 12, u1 + pad, y0 + h + 8), [[0, 0], [0, 1.9], [-1.2, 1.9], [-1.2, 0]], o.frameM, 0, false, 30);
    }
    /* A glass front across the room at z, from x0 to x1, to the height `top`, with a door opening [d0, d1] whose leaf
       stands open. o.kind 'clear' | 'band' (a frosted band at eye level) | 'fluted' (reeded glass to door height) |
       'steel' (black glazing bars and a frosted band); o.m the frame; o.H the ceiling: a bulkhead fills the gap above */
    function glassFront(x0, x1, z, top, o) {
      o = o || {};
      var m = def(o.m, M.black), kind = o.kind || 'clear', d0 = o.door[0], d1 = o.door[1], f = kind === 'steel' ? 1.6 : 1, th = .5;
      var runs = [[x0, d0], [d1, x1]].filter(function (q) { return q[1] - q[0] > 2; });
      var bar = function (xa, ya, xb, yb, dep) { box(xa, ya, z - (dep || f) / 2, xb, yb, z + (dep || f) / 2, m, 40); };
      bar(x0, top - f * 1.5, x1, top, 2.4); runs.forEach(function (q) { bar(q[0], 0, q[1], f * 1.5, 2.4); });
      [x0, d0 - f, d1, x1 - f].forEach(function (x) { bar(x, 0, x + f, top, 2.4); });
      bar(d0, 84, d1, 84 + f, 2.4);
      runs.forEach(function (q) {
        var n = kind === 'steel' ? Math.max(1, Math.round((q[1] - q[0]) / 22)) : Math.max(1, Math.round((q[1] - q[0]) / 44));
        for (var i = 1; i < n; i++) { var x = lerp(q[0], q[1], i / n); if (kind === 'steel') bar(x - f / 2, f, x + f / 2, top - f); else bar(x - .1, f, x + .1, top - f, .7); }
        if (kind === 'steel') [36, 84].forEach(function (y) { bar(q[0] + f, y, q[1] - f, y + f * .8); });
      });
      inGroup('clear', function () {
        runs.forEach(function (q) {
          box(q[0] + f, f * 1.5, z - th / 2, q[1] - f, top - f * 1.5, z + th / 2, M.clear, 30, 'xXyY');
          if (kind === 'band' || kind === 'steel') [1, -1].forEach(function (sd) { plane([sd > 0 ? q[0] + f : q[1] - f, 36 + (kind === 'steel' ? f * .8 : 0), z + sd * (th / 2 + .04)], [sd * (q[1] - q[0] - 2 * f), 0, 0], [0, kind === 'steel' ? 48 - f * .8 : 30, 0], M.frost, 30); });
          if (kind === 'fluted') [1, -1].forEach(function (sd) {
            var nfl = Math.round((q[1] - q[0] - 2 * f) / 1.5), S = []; for (var c = 0; c <= nfl * 2; c++) S.push(c / (nfl * 2));
            surf(S, [0, 1], function (s, t) { return [lerp(q[0] + f, q[1] - f, sd > 0 ? s : 1 - s), lerp(f * 1.5, 84, t), z + sd * (th / 2 + .05 + .3 * Math.abs(Math.sin(PI * s * nfl)))]; }, M.frost, { out: function () { return [0, 0, sd]; } });
          });
        });
        plane([d0, 84 + f, z], [d1 - d0, 0, 0], [0, top - 84 - 2.5 * f, 0], M.clear, 30);
      });
      /* the door leaf, standing open into the room (towards -z), hinged at d1 */
      var a = def(o.swing, 80) * PI / 180, lw = d1 - d0 - .6;
      nest(K.frameOf([d1 - .3, 0, z], [-Math.cos(a), 0, -Math.sin(a)], [0, 1, 0], [Math.sin(a), 0, -Math.cos(a)]), function () {
        box(0, 0, -.6, lw, f * 2.2, .6, m, 40); box(0, 84 - f, -.6, lw, 84, .6, m, 40); box(0, 0, -.6, f, 84, .6, m, 40); box(lw - f, 0, -.6, lw, 84, .6, m, 40);
        [-1, 1].forEach(function (sd) { rodY(lw - 4, sd * 2, 34, 50, .4, def(o.handleM, M.metal)); [35, 49].forEach(function (y) { tube(function (s) { return [lw - 4, y, sd * 2 * s]; }, .25, 1, 4, def(o.handleM, M.metal)); }); });
        inGroup('clear', function () {
          box(f, f * 2.2, -th / 2, lw - f, 84 - f, th / 2, M.clear, 30, 'xXyY');
          if (kind === 'band' || kind === 'steel') [1, -1].forEach(function (sd) { plane([sd > 0 ? f : lw - f, 36, sd * (th / 2 + .04)], [sd * (lw - 2 * f), 0, 0], [0, kind === 'steel' ? 48 : 30, 0], M.frost, 30); });
        });
      });
      if (o.H && o.H > top + .1) inGroup('ceil', function () { box(x0, top, z - 2.5, x1, o.H, z + 2.5, def(o.headM, M.trim), 12, 'Y'); });
    }
    /* A shopfront in a wall (wall axes): glazing from u0 to u1 up to y1, a double door [d0, d1] in it, a stall riser
       under the windows (o.riser high, in o.riserM), a transom at o.transom. o.m the frame */
    function shopfront(u0, u1, y1, o) {
      o = o || {};
      var m = def(o.m, M.black), d0 = o.door[0], d1 = o.door[1], riser = def(o.riser, 16), tr = o.transom || 90, f = o.f || 2.2, dep = 2.6;
      plane([u0, 0, .12], [u1 - u0, 0, 0], [0, y1, 0], M.daylight, 8);
      var bar = function (ua, ya, ub, yb, dd) { box(ua, ya, 0, ub, yb, dd || dep, m, 40, 'z'); };
      bar(u0 - f, 0, u0, y1 + f); bar(u1, 0, u1 + f, y1 + f); bar(u0, y1, u1, y1 + f); bar(u0, tr, u1, tr + f);
      [d0 - f, d1].forEach(function (u) { bar(u, 0, u + f, tr); });
      [[u0, d0 - f], [d1 + f, u1]].forEach(function (q) {
        if (riser) box(q[0], 0, 0, q[1], riser, dep + .6, def(o.riserM, m), 24, 'z');
        var n = Math.max(1, Math.round((q[1] - q[0]) / (o.pane || 48)));
        for (var i = 1; i < n; i++) { var u = lerp(q[0], q[1], i / n); bar(u - f * .35, riser, u + f * .35, tr, dep - .6); }
        if (o.grid) [riser + (tr - riser) / 3, riser + (tr - riser) * 2 / 3].forEach(function (y) { bar(q[0], y - f * .3, q[1], y + f * .3, dep - .8); });
      });
      for (var k = 1, nt = Math.max(2, Math.round((u1 - u0) / (o.pane || 48))); k < nt; k++) { var ut = lerp(u0, u1, k / nt); bar(ut - f * .35, tr + f, ut + f * .35, y1, dep - .6); }
      /* the two door leaves: a frame, a kick plate, a pull */
      var mid = (d0 + d1) / 2;
      [[d0, mid - .15], [mid + .15, d1]].forEach(function (q, i) {
        bar(q[0], 0, q[1], 9, dep - .4); bar(q[0], tr - 3, q[1], tr, dep - .4); bar(q[0], 9, q[0] + 2.6, tr - 3, dep - .4); bar(q[1] - 2.6, 9, q[1], tr - 3, dep - .4);
        var hu = i ? q[0] + 4.2 : q[1] - 4.2;
        tube(function (s) { return [hu, 34 + 16 * s, dep + 1.4]; }, .5, 1, 6, def(o.handleM, M.metal));
        [35.5, 48.5].forEach(function (y) { tube(function (s) { return [hu, y, dep - .4 + 1.8 * s]; }, .3, 1, 4, def(o.handleM, M.metal)); });
      });
    }
    /* a window blind (wall axes) over u0..u1, hung at y1, its hem at `hem`: kind 'roller' (a cloth and a tube) or
       'slat' (timber slats). o.m */
    function blind(u0, u1, y1, hem, kind, o) {
      o = o || {};
      if (kind === 'slat') {
        var sm = def(o.m, M.wood);
        box(u0 - 1, y1 - 2.2, 1.4, u1 + 1, y1, 4.4, sm, 40, 'z');
        for (var y = y1 - 3.4; y > hem; y -= 2.1) nest(K.frameOf([u0, y, 3], [1, 0, 0], [0, .82, .57], [0, -.57, .82]), function () { box(0, -.08, -1, u1 - u0, .08, 1, sm, 60); });
        box(u0, hem - 1, 2.2, u1, hem, 3.8, sm, 40);
        [u0 + 6, u1 - 6].forEach(function (u) { box(u - .25, hem, 2.9, u + .25, y1 - 2, 3.1, M.linen, 60); });
        return;
      }
      var m = def(o.m, M.drape);
      tube(function (s) { return [lerp(u0 - .6, u1 + .6, s), y1 - 1.4, 3]; }, 1.3, 2, 8, def(o.tubeM, M.metal));
      plane([u0, hem, 2.4], [u1 - u0, 0, 0], [0, y1 - 1.4 - hem, 0], m, 6);
      plane([u1, hem, 2.38], [u0 - u1, 0, 0], [0, y1 - 1.4 - hem, 0], m, 12);
      rbox(u0 - .2, hem - 1, 2, u1 + .2, hem + .2, 2.9, .3, def(o.tubeM, M.metal), 40);
    }
    /* a pair of louvred shutters at a window (wall axes) u0..u1, y0..y1, standing open at `open` degrees */
    function shutters(u0, u1, y0, y1, o) {
      o = o || {};
      var m = def(o.m, M.wood), a = def(o.open, 55) * PI / 180, lw = (u1 - u0) / 2 * def(o.part, .5), c = Math.cos(a), s = Math.sin(a);
      [[u0, 1], [u1, -1]].forEach(function (q) {
        nest(K.frameOf([q[0], 0, 2.4], [q[1] * c, 0, s], [0, 1, 0], [-q[1] * s, 0, c]), function () {
          var w = lw;
          [[0, 1.6], [w - 1.6, w]].forEach(function (e) { box(e[0], y0, -.6, e[1], y1, .6, m, 40); });
          [y0, (y0 + y1) / 2 - .8, y1 - 1.6].forEach(function (y) { box(1.6, y, -.6, w - 1.6, y + 1.6, .6, m, 60); });
          for (var y = y0 + 3; y < y1 - 2; y += 2.6) if (Math.abs(y - (y0 + y1) / 2) > 2) surf([0, 1], [0, 1], function (ss, t) { return [lerp(1.6, w - 1.6, ss), y + (t ? .9 : -.9), t ? .5 : -.5]; }, m, { n: function () { return [0, -.5, .87]; } });
        });
      });
    }
    /* a pierced stone or timber screen (wall axes): a grid of small openings, lighter than K.lattice */
    function jaali(u0, y0, u1, y1, d0, o) {
      o = o || {};
      var m = def(o.m, M.stone), cell = o.cell || 6, w = o.w || 1.1, dep = o.depth || 1.4;
      var nu = Math.round((u1 - u0) / cell), nv = Math.round((y1 - y0) / cell);
      for (var i = 0; i <= nu; i++) { var u = lerp(u0, u1, i / nu); box(u - w / 2, y0, d0, u + w / 2, y1, d0 + dep, m, 40, 'z'); }
      for (var j = 0; j <= nv; j++) { var y = lerp(y0, y1, j / nv); box(u0, y - w / 2, d0, u1, y + w / 2, d0 + dep, m, 60, 'z'); }
      if (o.star) for (var a = 0; a < nu; a++) for (var b = 0; b < nv; b++) {
        var cu = lerp(u0, u1, (a + .5) / nu), cy = lerp(y0, y1, (b + .5) / nv), k = cell * .5;
        surf([0, 1], [0, 1], function (s, t) { return [cu + (s - .5) * w * .9 + (t - .5) * 2 * k, cy + (t - .5) * 2 * k - (s - .5) * w * .9, d0 + dep * .7]; }, m, { n: function () { return [0, 0, 1]; } });
        surf([0, 1], [0, 1], function (s, t) { return [cu + (s - .5) * w * .9 - (t - .5) * 2 * k, cy + (t - .5) * 2 * k + (s - .5) * w * .9, d0 + dep * .7]; }, m, { n: function () { return [0, 0, 1]; } });
      }
    }
    /* a wall of bottles lying in a rack behind a mesh (wall axes) */
    function wineWall(u0, u1, y0, y1, o) {
      o = o || {};
      var m = def(o.m, M.black), dep = o.dep || 12;
      plane([u0, y0, .3], [u1 - u0, 0, 0], [0, y1 - y0, 0], def(o.backM, M.feature), 8);
      [u0 - 1.2, u1].forEach(function (u) { box(u, y0 - 1.2, 0, u + 1.2, y1 + 1.2, dep, m, 30, 'z'); });
      [y0 - 1.2, y1].forEach(function (y) { box(u0, y, 0, u1, y + 1.2, dep, m, 30, 'z'); });
      K.reseed(o.seed || 41);
      for (var y = y0 + 3; y < y1 - 2; y += 5.2) {
        for (var u = u0 + 3; u < u1 - 2; u += 4.6) if (K.rnd() < .86) { tube(function (s) { return [u, y, 1 + (dep - 4) * s]; }, 1.5, 1, 6, K.rnd() < .7 ? M.black : M.pot); surf(range(6), [0, 1], function (s, t) { var a = 2 * PI * s; return [u + 1.5 * t * Math.cos(a), y + 1.5 * t * Math.sin(a), dep - 3]; }, M.accent, { n: function () { return [0, 0, 1]; } }); }
        plane([u0 + 1, y - 2.2, dep - 1.6], [u1 - u0 - 2, 0, 0], [0, 0, -(dep - 2)], m, 60);
      }
      plane([u0 + 1, y1 - .1, dep - 2.4], [u1 - u0 - 2, 0, 0], [0, 0, 1], M.led, 30);
      if (o.mesh !== false) K.lattice(u0, y0, u1, y1, dep, { cell: o.cell || 5, w: .28, m: m, depth: .2, frame: false });
    }
    /* a cooker hood over a live counter: a tapering canopy from (x0, z0)-(x1, z1) at y0 up to a flue at the ceiling */
    function hood(x0, z0, x1, z1, y0, H, o) {
      o = o || {};
      var m = def(o.m, M.metal), rise = o.rise || 26, ix = (x1 - x0) * .28, iz = (z1 - z0) * .25, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
      box(x0, y0, z0, x1, y0 + 4, z1, m, 24, 'yY');
      var side = function (a, b, a2, b2) {                                // a tapering face between two edges
        surf(range(Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 12))), range(3), function (s, t) { return [lerp(lerp(a[0], b[0], s), lerp(a2[0], b2[0], s), t), y0 + 4 + rise * t, lerp(lerp(a[1], b[1], s), lerp(a2[1], b2[1], s), t)]; }, m, { out: function (p) { return [p[0] - mx, 1.5, p[2] - mz]; } });
      };
      var A = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], B = [[x0 + ix, z0 + iz], [x1 - ix, z0 + iz], [x1 - ix, z1 - iz], [x0 + ix, z1 - iz]];
      for (var i = 0; i < 4; i++) side(A[i], A[(i + 1) % 4], B[i], B[(i + 1) % 4]);
      box(x0 + ix, y0 + 4 + rise, z0 + iz, x1 - ix, H, z1 - iz, m, 24, 'yY');
      plane([x0 + 2, y0 + .1, z0 + 2], [x1 - x0 - 4, 0, 0], [0, 0, z1 - z0 - 4], M.black, 12);
      for (var x = x0 + 8; x < x1 - 4; x += 16) (function (xx) { surf(range(8), [0, 1], function (s, t) { var th = s * 2 * PI, r = t ? 1.5 : 0; return [xx + r * Math.cos(th), y0 + .02, mz + r * Math.sin(th)]; }, M.downlight, { n: function () { return [0, -1, 0]; } }); })(x);
    }
    /* ================= the coffee shop ================= */
    /* An espresso machine standing on a counter at height y, centred on (cx, cz), its working side towards -z
       (o.face 1 turns it to +z). 30 wide, 19 deep, 16 high. o.m the body, o.trimM the bright metal */
    function espresso(cx, cz, y, o) {
      o = o || {};
      var m = def(o.m, M.metal), tm = def(o.trimM, M.metal), f = o.face === 1 ? 1 : -1, w = (o.w || 30) / 2;
      var Z = function (a, b) { return f < 0 ? [cz - b, cz - a] : [cz + a, cz + b]; };   // a..b measured from the middle towards the working side
      var zz;
      [[-w + 2.5, -6], [w - 2.5, -6], [-w + 2.5, 6], [w - 2.5, 6]].forEach(function (q) { lathe(cx + q[0], cz + q[1], [[0, y], [1.1, y], [1.1, y + 1.6], [0, y + 1.6]], 8, M.black, { step: 99 }); });
      zz = Z(-9.5, 4); rbox(cx - w, y + 1.5, zz[0], cx + w, y + 16, zz[1], 1.1, m, 30);          // the body
      zz = Z(4, 9.5); rbox(cx - w, y + 9.6, zz[0], cx + w, y + 16, zz[1], .9, m, 30);            // the head over the groups
      rbox(cx - w + .8, y + 1.5, zz[0], cx + w - .8, y + 3, zz[1], .3, tm, 30);                   // the drip tray
      zz = Z(-9.6, 4.1); rbox(cx - w - .12, y + 1.5, zz[0], cx + w + .12, y + 3.1, zz[1], .3, tm, 30);   // a bright skirt round the body, a line under its top
      rbox(cx - w - .12, y + 14.2, zz[0], cx + w + .12, y + 14.9, zz[1], .2, tm, 30);
      box(cx - w + 1.5, y + 16, cz - 8, cx + w - 1.5, y + 16.5, cz + 8, tm, 60, 'y');            // the cup rail, and cups warming on it
      for (var i = 0; i < 5; i++) lathe(cx - w + 5 + i * (2 * w - 10) / 4, cz + (i % 2 ? 2.5 : -2.5), [[0, y + 16.5], [1.2, y + 16.5], [1.6, y + 18.6], [1.4, y + 18.6], [1, y + 16.9], [0, y + 16.9]], 8, M.ceramic, { step: 99 });
      [-7, 7].forEach(function (dx) {                                                             // two groups, a handle in each
        var gz = cz + f * 6.6;
        lathe(cx + dx, gz, [[0, y + 7.4], [1.7, y + 7.4], [1.9, y + 9.6], [0, y + 9.6]], 10, tm, { step: 99 });
        tube(function (s) { return [cx + dx, y + 7.7 - .8 * s, gz + f * (1.5 + 5 * s)]; }, .5, 1, 6, M.black);
      });
      [-1, 1].forEach(function (k) { tube(function (s) { return [cx + k * (w - 1.6 + .8 * s), y + 10 - 5.4 * s, cz + f * (8 + 2.4 * s)]; }, .28, 2, 5, tm); });   // the steam wands
    }
    /* a coffee grinder: a block with a clear hopper of beans */
    function grinder(cx, cz, y, m) {
      rbox(cx - 3.2, y, cz - 4, cx + 3.2, y + 9, cz + 4, .6, def(m, M.black), 30);
      lathe(cx, cz, [[0, y + 9], [2.2, y + 9], [3.2, y + 12.5], [0, y + 12.5]], 10, M.bark, { step: 99 });
      inGroup('clear', function () { lathe(cx, cz, [[2.2, y + 9], [4.2, y + 15.5], [4.2, y + 16.3]], 12, M.clear, { step: 99 }); });
      disc(cx, cz, y + 16.3, 4.3, .5, def(m, M.black), 12);
    }
    /* a paper cup with a lid, to take away */
    function paperCup(x, z, y, m, lidM) {
      lathe(x, z, [[0, y], [1.3, y], [1.75, y + 4.6], [0, y + 4.6]], 8, def(m, M.linen), { step: 99 });
      lathe(x, z, [[1.85, y + 4.5], [1.85, y + 5], [1.2, y + 5.4], [0, y + 5.4]], 8, def(lidM, M.black), { step: 99 });
    }
    /* a cup on a saucer */
    function cupSaucer(x, z, y, m) {
      disc(x, z, y, 2.7, .22, def(m, M.ceramic), 10);
      lathe(x, z, [[0, y + .22], [1.1, y + .22], [1.7, y + 2.2], [1.5, y + 2.2], [1, y + .5], [0, y + .5]], 8, def(m, M.ceramic), { step: 99 });
    }
    /* A menu board on a wall (wall axes): a board with columns of lines on it, a heading over each. No words.
       o.m the board, o.lineM the lines, o.cols, o.frameM a frame round it */
    function menuBoard(u0, y0, u1, y1, o) {
      o = o || {};
      var m = def(o.m, M.screen), lm = def(o.lineM, M.linen), cols = o.cols || 3, d = o.th || .8, pad = o.pad || 3;
      box(u0, y0, 0, u1, y1, d, m, 30, 'z');
      if (o.frameM !== undefined) [[u0 - 1, y0 - 1, u1 + 1, y0], [u0 - 1, y1, u1 + 1, y1 + 1], [u0 - 1, y0, u0, y1], [u1, y0, u1 + 1, y1]].forEach(function (q) { box(q[0], q[1], 0, q[2], q[3], d + .4, o.frameM, 60, 'z'); });
      K.reseed(o.seed || 41);
      var cw = (u1 - u0 - pad * (cols + 1)) / cols, line = function (u, y, l, h) { plane([u, y, d + .04], [l, 0, 0], [0, h, 0], lm, 99); };
      for (var c = 0; c < cols; c++) {
        var a = u0 + pad + c * (cw + pad), y = y1 - pad - 1.6;
        line(a, y, cw * (.45 + .2 * K.rnd()), 1.6);
        for (y -= 3.4; y > y0 + pad - .4; y -= 2.6) { line(a, y, cw * (.35 + .3 * K.rnd()), .8); line(a + cw - 3.2, y, 3.2, .8); }
      }
    }
    /* A sign drawn in one line on a wall (wall axes), centred on (u, y), `size` its half height: a tube of light
       (o.m M.led, the default) or of metal or black for line art. kind 'cup', 'cloud', 'leaf', 'sun', 'heart'. */
    var SIGNS = {
      cup: function () {
        var bowl = [[.52, .2], [-.52, .2]], handle = [], steam = [[], []], i, a;
        for (i = 0; i <= 14; i++) { a = PI + PI * i / 14; bowl.push([.52 * Math.cos(a), .2 + .72 * Math.sin(a)]); }
        for (i = 0; i <= 8; i++) { a = 1.2 - 2.5 * i / 8; handle.push([.52 + .27 * Math.cos(a), -.08 + .2 * Math.sin(a)]); }
        for (i = 0; i <= 10; i++) { steam[0].push([-.18 + .07 * Math.sin(2 * PI * i / 10), .36 + .5 * i / 10]); steam[1].push([.18 + .07 * Math.sin(2 * PI * i / 10), .36 + .5 * i / 10]); }
        return [bowl, handle, [[-.78, -.64], [.78, -.64]], steam[0], steam[1]];
      },
      cloud: function () {
        var p = [], i, th, sn;
        for (i = 0; i <= 48; i++) { th = 2 * PI * i / 48; sn = Math.sin(th); p.push([.94 * Math.cos(th), sn > 0 ? .38 * sn * (1 + .3 * sn) * (1 + .55 * Math.abs(Math.sin(3 * th))) : -.3 * Math.pow(-sn, .45)]); }
        return [p];
      },
      leaf: function () {
        var out = [], stem = [], i, at = function (t) { return [-.3 + .55 * t + .12 * Math.sin(PI * t), -.9 + 1.8 * t]; };
        for (i = 0; i <= 12; i++) stem.push(at(i / 12));
        out.push(stem);
        [.16, .3, .44, .58, .72, .86, 1].forEach(function (t, k) {
          var b = at(t), b2 = at(Math.min(1, t + .02)), b0 = at(t - .02), ang = Math.atan2(b2[1] - b0[1], b2[0] - b0[0]) + (t === 1 ? 0 : (k % 2 ? -1 : 1) * .95), l = t === 1 ? .34 : .46 - .16 * t, p = [], j, f;
          for (j = 0; j <= 14; j++) { f = 2 * PI * j / 14; var al = l * (1 - Math.cos(f)) / 2, ac = l * .3 * Math.sin(f); p.push([b[0] + Math.cos(ang) * al - Math.sin(ang) * ac, b[1] + Math.sin(ang) * al + Math.cos(ang) * ac]); }
          out.push(p);
        });
        return out;
      },
      sun: function () {
        var out = [[]], i, a;
        for (i = 0; i <= 24; i++) { a = 2 * PI * i / 24; out[0].push([.36 * Math.cos(a), .36 * Math.sin(a)]); }
        for (i = 0; i < 10; i++) { a = 2 * PI * i / 10; out.push([[.52 * Math.cos(a), .52 * Math.sin(a)], [(i % 2 ? .78 : .94) * Math.cos(a), (i % 2 ? .78 : .94) * Math.sin(a)]]); }
        return out;
      },
      heart: function () {
        var p = [], i, t;
        for (i = 0; i <= 32; i++) { t = 2 * PI * i / 32; p.push([Math.pow(Math.sin(t), 3) * .94, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 17 + .1]); }
        return [p];
      }
    };
    function neon(u, y, size, kind, o) {
      o = o || {};
      var m = def(o.m, M.led), r = o.r || .38, d = def(o.d, 1.3);
      SIGNS[kind]().forEach(function (pts) {
        var n = pts.length - 1;
        tube(function (s) { var k = Math.min(n - 1e-6, s * n), i = Math.floor(k), t = k - i; return [u + size * lerp(pts[i][0], pts[i + 1][0], t), y + size * lerp(pts[i][1], pts[i + 1][1], t), d]; }, r, n, 5, m);
        if (d > .8) [0, n].forEach(function (i) { tube(function (s) { return [u + size * pts[i][0], y + size * pts[i][1], d * s]; }, .14, 1, 3, M.black); });
      });
    }
    /* Fish-scale tiles on a wall (wall axes) from u0 to u1, y0 to y1, standing d0 off it: rows of round-bottomed
       tiles, each row half a tile along from the one above and lapping over the one below. o.pitch a tile's width
       (7), o.m and o.m2 the colours of alternate rows */
    function scallops(u0, u1, y0, y1, d0, o) {
      o = o || {};
      var n = Math.max(1, Math.round((u1 - u0) / (o.pitch || 7))), p = (u1 - u0) / n, h = p * .5, rows = Math.ceil((y1 - y0) / h), m = def(o.m, M.feature), m2 = def(o.m2, m);
      var ms = o.ms || [m, m2];                                   // o.ms: the rows' materials in turn (three pastels, say)
      for (var r = 0; r < rows; r++) (function (r) {
        var off = r % 2 ? .5 : 0, top = y1 - r * h, S = [0, 1], k, j, v;
        var seg = o.seg || 6;                                     // o.seg: points per arc (6; 12 for close-up tile)
        for (k = -1; k <= n; k++) for (j = 0; j < seg; j++) { v = (k + off + (1 - Math.cos(PI * j / seg)) / 2) / n; if (v > 1e-6 && v < 1 - 1e-6) S.push(v); }
        S.sort(function (a, b) { return a - b; });
        S = S.filter(function (v, i, all) { return !i || v - all[i - 1] > 1e-6; });
        surf(S, [0, 1], function (s, t) {
          var x = ((s * n - off) % 1 + 1) % 1 * 2 - 1, yb = Math.max(y0, top - h - h * .92 * Math.sqrt(Math.max(0, 1 - x * x)));
          return [lerp(u0, u1, s), lerp(top, yb, t), d0 + .12 + .5 * t];
        }, ms[r % ms.length], o.dome ? { n: function (s, t) {     // o.dome: each tile shaded as a shallow dome, so it takes its own highlight
          var x = ((s * n - off) % 1 + 1) % 1 * 2 - 1, l = Math.hypot(x * o.dome, (.5 - t) * o.dome, 1);
          return [x * o.dome / l, (.5 - t) * o.dome / l, 1 / l];
        } } : { out: function () { return [0, 0, 1]; } });
      })(r);
    }
    /* A shelf on a wall (wall axes): a board `dep` deep with its top at y, on brackets. Deep and at 42 it is a
       window counter to sit at. o.m, o.th, o.bracketM, o.every (a bracket every so many inches), o.drop */
    function wallShelf(u0, u1, y, dep, o) {
      o = o || {};
      var th = o.th || 1.4, m = def(o.m, M.wood), bm = def(o.bracketM, M.black), n = Math.max(2, Math.round((u1 - u0) / (o.every || 40)) + 1), drop = o.drop || 8;
      rbox(u0, y - th, 0, u1, y, dep, .25, m, 30);
      if (o.brackets === false) return;
      for (var i = 0; i < n; i++) (function (u) {
        box(u - .4, y - th - drop, 0, u + .4, y - th, .8, bm, 60, 'z');
        tube(function (s) { return [u, lerp(y - th - drop + .6, y - th - .3, s), lerp(.6, dep - 2, s)]; }, .4, 1, 4, bm);
      })(lerp(u0 + 4, u1 - 4, i / (n - 1)));
    }
    /* a trailing plant in a small pot standing at (x, z) on something at y: strands that fall `len` over the
       front edge (+z, or all round if `round`) */
    function trailer(x, z, y, len, sd, pot, round) {
      K.reseed(sd || 5);
      lathe(x, z, [[0, y], [2.4, y], [3.2, y + 5], [2.7, y + 5], [2.6, y + 4.2], [0, y + 4.2]], 10, def(pot, M.pot), { step: 99 });
      for (var i = 0; i < 6; i++) (function (a, l) {
        var at = function (s) { var out = 1 + 3.6 * Math.sin(Math.min(1, s * 2.4) * PI / 2); return [x + Math.cos(a) * out, y + 5 + 1.6 * Math.sin(Math.min(1, s * 3) * PI) - l * Math.max(0, s - .25) / .75, z + Math.sin(a) * out]; };
        tube(at, .12, 6, 3, M.leaf);
        for (var j = 0; j < 7; j++) { var s = .1 + .9 * j / 6, p = at(s), b = a + (j % 2 ? 1.1 : -1.1); K.leafAt(p, [Math.cos(b), -.5, Math.abs(Math.sin(b)) * (round ? Math.sin(b) < 0 ? -1 : 1 : 1)], 2.3 + K.rnd() * 1.3, 1.5); }
      })((round ? 2 * PI : PI) * (i + .5) / 6 + (K.rnd() - .5) * .3, len * (.55 + .45 * K.rnd()));
    }

    /* a hanging planter: a pot on three cords with leaves spilling over */
    function hangPlanter(cx, cz, ceil, drop, r, sd) {
      var y = ceil - drop;
      K.reseed(sd || 5);
      lathe(cx, cz, [[0, y], [r * .6, y], [r, y + r * .7], [r * .92, y + r * 1.1], [r * .8, y + r * 1.1], [0, y + r * .9]], 10, M.pot, { step: 99 });
      [0, 1, 2].forEach(function (k) { var a = k * 2 * PI / 3; tube(function (s) { return [cx + r * .9 * (1 - s) * Math.cos(a), lerp(y + r * 1.1, ceil, s), cz + r * .9 * (1 - s) * Math.sin(a)]; }, .08, 1, 3, M.black); });
      for (var i = 0; i < 16; i++) { var a = K.rnd() * 2 * PI, up = K.rnd() * .7 - .1; K.leafAt([cx + Math.cos(a) * r * .5, y + r * 1.05, cz + Math.sin(a) * r * .5], [Math.cos(a), up, Math.sin(a)], r * (1.2 + K.rnd()), r * .22 + .8); }
    }
    /* A tree for the middle of a room, in a big planter: a trunk, a handful of boughs, a full head of leaves.
       h its whole height, spread the radius of its head (h * .3) */
    function shadeTree(cx, cz, potR, potH, h, sd, pot, spread) {
      K.reseed(sd || 3);
      lathe(cx, cz, [[0, 0], [potR * .8, 0], [potR, potH], [potR - 1.2, potH], [potR - 1.2, potH - 1.6], [0, potH - 1.6]], 16, def(pot, M.pot), { step: 99 });
      var R = spread || h * .3, fork = potH + (h - potH) * .5, lx = (K.rnd() - .5) * 5, lz = (K.rnd() - .5) * 5;
      var trunk = function (s) { return [cx + lx * s * s, lerp(potH - 1.6, fork, s), cz + lz * s * s]; };
      tube(trunk, function (s) { return 1.7 - .6 * s; }, 6, 6, M.bark);
      var top = trunk(1), n = 7;
      for (var i = 0; i < n; i++) (function (a, out, up) {
        var end = [top[0] + Math.cos(a) * out, top[1] + up, top[2] + Math.sin(a) * out];
        var at = function (s) { return [lerp(top[0], end[0], s), top[1] + up * (1.3 * s - .3 * s * s), lerp(top[2], end[2], s)]; };
        tube(at, function (s) { return 1 - .75 * s; }, 4, 5, M.bark);
        for (var j = 0; j < 34; j++) {
          var s = .3 + .7 * K.rnd(), p = at(s), b = K.rnd() * 2 * PI, e = K.rnd() * 2 - .7, k = R * .32 * K.rnd();
          K.leafAt([p[0] + Math.cos(b) * k, p[1] + (K.rnd() - .35) * R * .4, p[2] + Math.sin(b) * k], [Math.cos(b), e * .6, Math.sin(b)], 5 + K.rnd() * 3.5, 2.2 + K.rnd());
        }
      })(i * 2 * PI / n + K.rnd() * .6, i === n - 1 ? R * .15 : R * (.55 + .4 * K.rnd()), (h - fork) * (i === n - 1 ? .95 : .45 + .4 * K.rnd()));
    }
    /* a palm or a banana plant in a pot: a few big arching leaves */
    function palm(cx, cz, potR, potH, h, n, sd, pot) {
      K.reseed(sd || 9);
      lathe(cx, cz, [[0, 0], [potR * .72, 0], [potR, potH * .5], [potR * .9, potH], [potR * .78, potH], [0, potH - 1]], 12, def(pot, M.pot), { step: 99 });
      for (var i = 0; i < n; i++) (function (a, lean, hh) {
        var at = function (s) { return [cx + Math.cos(a) * lean * s * s, potH - 1 + hh * (s - .28 * s * s * s), cz + Math.sin(a) * lean * s * s]; };
        tube(at, .35, 5, 4, M.leaf);
        for (var j = 0; j < 9; j++) { var s = .35 + .65 * j / 8, p = at(s), sd2 = j % 2 ? 1 : -1; K.leafAt(p, [Math.cos(a + sd2 * 1.3) + Math.cos(a) * .5, -.15 - .5 * s, Math.sin(a + sd2 * 1.3) + Math.sin(a) * .5], hh * (.2 + .12 * (1 - Math.abs(s - .6))), 1.6); }
      })(i * 2 * PI / n + K.rnd(), h * (.25 + K.rnd() * .25), h * (.75 + .25 * K.rnd()));
    }

    /* ---------- the styling kit (beauty bar 2.2): loose things, so nothing in a room is a clone ---------- */
    /* scatter: put fn at (x, z) facing (fx, fz), turned a few degrees and moved an inch at random (o.deg, o.off) */
    function scatter(x, z, fx, fz, fn, o) {
      o = o || {};
      var a = (K.rnd() - .5) * 2 * (o.deg === undefined ? 3 : o.deg) * PI / 180, off = o.off === undefined ? 1 : o.off;
      var c = Math.cos(a), sn = Math.sin(a);
      put(x + (K.rnd() - .5) * 2 * off, z + (K.rnd() - .5) * 2 * off, fx * c - fz * sn, fx * sn + fz * c, fn);
    }
    /* five vessel shapes, each turned: 0 bottle, 1 urn, 2 round belly, 3 tall cylinder, 4 gourd; h its height */
    var VES = [
      [[0, 0], [.34, 0], [.38, .08], [.4, .5], [.3, .66], [.12, .76], [.11, 1], [0, 1]],
      [[0, 0], [.22, 0], [.26, .1], [.44, .45], [.4, .7], [.26, .86], [.32, 1], [0, .97]],
      [[0, 0], [.26, 0], [.46, .22], [.5, .45], [.38, .74], [.2, .88], [.22, 1], [0, .96]],
      [[0, 0], [.26, 0], [.28, .04], [.27, .96], [.25, 1], [0, .97]],
      [[0, 0], [.24, 0], [.42, .2], [.38, .46], [.22, .58], [.28, .74], [.16, .9], [.08, 1], [0, 1]]
    ];
    function shapeVessel(x, z, y, kind, h, m) {
      lathe(x, z, VES[((kind | 0) % 5 + 5) % 5].map(function (p) { return [p[0] * h, y + p[1] * h]; }), 16, def(m, M.ceramic), { step: 99 });
    }
    /* a place setting at (x, y, z) for a diner on the side (fx, fz): plate, folded napkin, knife and fork, a glass;
       o.cup a cup and saucer in place of the glass, o.m the plate's material, o.cloth the napkin's */
    function setting(x, z, y, fx, fz, o) {
      o = o || {};
      scatter(x, z, fx, fz, function () {
        disc(0, 0, y, 5.2, .25, def(o.m, M.ceramic), 18); disc(0, 0, y + .25, 3.4, .1, def(o.m, M.ceramic), 18);
        box(-8.6, y, -3.2, -6.4, y + .5, 3.2, def(o.cloth, M.linen));
        box(6.4, y, -3, 6.8, y + .12, 3.4, M.metal); box(-6, y, -3, -5.6, y + .12, 3.4, M.metal);
        if (o.cup) cupSaucer(5.5, -5.5, y, o.m); else inGroup('clear', function () { glassCup(6, -6, y, 4.2, 1.3); });
      }, { deg: 4, off: .5 });
    }
    /* a table top dressed: o.seats settings round a round table of radius r (or along a long one, o.len),
       a bud vase or candle in the middle (o.middle 'vase' | 'candle' | 'none') */
    function dressTable(x, z, y, r, o) {
      o = o || {};
      var n = o.seats === undefined ? 2 : o.seats, mid = o.middle || 'vase';
      for (var i = 0; i < n; i++) {
        var a = (o.turn || 0) + i * 2 * PI / n, ca = Math.cos(a), sa = Math.sin(a), rr = Math.max(r - 6.5, r * .55);
        if (o.len) { var side = i % 2 ? 1 : -1, along = (Math.floor(i / 2) + .5) * o.len / Math.ceil(n / 2) - o.len / 2; setting(x + along, z + side * (r - 6.5), y, 0, side, o); }
        else setting(x + ca * rr, z + sa * rr, y, ca, sa, o);
      }
      if (mid === 'vase') budVase(x + (K.rnd() - .5), z + (K.rnd() - .5), y, o.vaseM);
      else if (mid === 'candle') K.candle(x, z, y, 3 + K.rnd(), 1.1);
    }
    /* a folded menu standing as a tent on a table */
    function menuTent(x, z, y, fx, fz, m) {
      scatter(x, z, fx, fz, function () {
        plane([-2.5, y, -.9], [0, 6, .8], [5, 0, 0], def(m, M.linen), 99); plane([2.5, y, .9], [0, 6, -.8], [-5, 0, 0], def(m, M.linen), 99);
      }, { deg: 8, off: .3 });
    }
    K.scatter = scatter; K.shapeVessel = shapeVessel; K.setting = setting; K.dressTable = dressTable; K.menuTent = menuTent;
    K.orb = orb; K.rodX = rodX; K.rodY = rodY; K.rodZ = rodZ; K.legTo = legTo; K.disc = disc; K.liteBottle = bottle; K.glassCup = glassCup; K.put = put; K.inGroup = inGroup;
    K.ovalSlab = ovalSlab; K.cafeChair = cafeChair; K.barStool = barStool; K.meetingChair = meetingChair; K.cafeTable = cafeTable; K.cover = cover; K.tableLight = tableLight; K.budVase = budVase;
    K.banquette = banquette; K.counter = counter; K.backBar = backBar; K.displayCase = displayCase; K.hostStand = hostStand;
    K.pendant = pendant; K.linearPendant = linearPendant; K.ceilingFan = ceilingFan;
    K.plainCeiling = plainCeiling; K.downlights = downlights; K.raft = raft; K.fins = fins; K.rooflight = rooflight; K.lightTrough = lightTrough;
    K.avWall = avWall; K.glassFront = glassFront; K.shopfront = shopfront; K.blind = blind; K.shutters = shutters; K.jaali = jaali; K.wineWall = wineWall; K.hood = hood;
    K.hangPlanter = hangPlanter; K.palm = palm; K.shadeTree = shadeTree;
    K.espresso = espresso; K.grinder = grinder; K.paperCup = paperCup; K.cupSaucer = cupSaucer; K.menuBoard = menuBoard; K.neon = neon; K.scallops = scallops; K.wallShelf = wallShelf; K.trailer = trailer;
  };
})(this);
