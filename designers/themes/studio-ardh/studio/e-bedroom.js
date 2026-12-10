/* The gold bedroom (sheet B-02, the room of Home's opening) as a model to turn round and walk into.
   A copy of bedroom-view.js (the blue room, B-01), changed for this room. It mounts on
   [data-bedroom-gold] (class "bv", the same inner markup), so bedroom-view.js leaves it alone.
   It reads room-geo.js and room-light.webp and changes neither: the room is RoomGeo.build(false), exactly
   as room.js and types-room.js build it, so the baked light fits vertex for vertex. Only the order of the
   triangles is changed, to put the curtains, the television and the mirror into drawing groups of their own.
   What is added is the outside of the model: wall thickness, cut edges and a base. No libraries. If WebGL2
   is missing or anything fails, the still picture stays. */
(function () {
  'use strict';

  var script = document.currentScript;
  var HERE = script && script.src ? script.src.replace(/[?#].*$/, '').replace(/[^\/]*$/, '') : '';
  var BASE = HERE.replace(/studio\/$/, '');                // the site's root: this file lives in themes/
  var VER = script && script.src ? (script.src.match(/\?[^#]*/) || [''])[0] : '';   // our own ?v=, passed on to what we fetch

  var PI = Math.PI, RAD = PI / 180;
  var W = 192, L = 156, HIGH = 132;                 // the room, in inches: x east 0..192, z south 0..156
  var THICK = 6, SLAB = 7, STUB = 5.2;              // wall, base, and how much of a wall is left when cut
  var EYE = 62;
  var START = { yaw: -36 * RAD, pitch: 37 * RAD };  // from the south-west: the bed wall and the window stand
  var FOV = 25 * RAD, ZOOMS = [1, 1.3, 1.7, 2.25];
  var CENTRE = [96, 34, 78];
  var ENTRY = [34, 124], LOOK = [150, 44, 34];      // where "Step inside" puts you (by the doors), and what you face
  var NIGHT = [14 / 255, 12 / 255, 10 / 255];

  /* everything about this room that is not geometry: as room.js and types-room.js have it (B02) */
  var VIEW = {
    exposure: 1.85, balance: [.985, .975, 1.075],
    gilt: [.66, .43, .19],
    panes: null,
    env: [96, 62, 80],
    /* the mirror is in wall C's panelling: plane, side it faces, how far off it must be seen from, points to test */
    mirror: { wall: 2, gap: 5.65, p: [65, 64, 155.65], n: [0, 0, -1], pts: [[51, 16, 155.6], [79, 16, 155.6], [51, 111, 155.6], [79, 111, 155.6], [65, 64, 155.6]] },
    /* [x, y, z, size, strength]: the two lamps, the fan, the window, then the downlights */
    glows: [[40.5, 45, 9, 30, .17], [146, 45, 9, 30, .17], [96, 104, 78, 18, .08], [186, 70, 78, 62, .10]].concat(
      [[31, 17], [75, 17], [117, 17], [161, 17], [31, 139], [75, 139], [117, 139], [161, 139], [18, 55], [18, 101], [174, 55], [174, 101]]
        .map(function (p) { return [p[0], 127, p[1], 6.5, .42]; })),
    /* where the pilasters stand on each wall (u from, u to): their cut tops are closed */
    pilasters: { A: [[180, 192]], B: [[0, 12], [144, 156]], C: [[0, 12]], D: [] },
    /* which wall ends have a skirting whose open end shows when the next wall is cut */
    skirtEnds: { A: [0], B: [], C: [], D: [0, 156] }
  };
  /* the crown moulding of room-geo.js, as [y, depth], for closing its open ends */
  var CROWN = [[122, 0], [122.3, .8], [123.4, 1.1], [124, 1], [126, 1.1], [126.3, 2], [127.4, 2.3], [128.6, 3], [129.6, 4.4], [130.2, 4.6], [131, 5.4], [132, 5.5]];
  var SKIRT = [[0, .9], [4, .9], [4.4, 1.2], [4.9, .8], [5.1, 0]];

  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var mix = function (a, b, t) { return a + (b - a) * t; };
  var mix3 = function (a, b, t) { return [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]; };
  var glide = function (v) { v = clamp(v, 0, 1); return v * v * v * (v * (v * 6 - 15) + 10); };
  var sub = function (a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; };
  var dot = function (a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; };
  var cross = function (a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; };
  var norm = function (a) { var l = Math.sqrt(dot(a, a)) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  var wrapAngle = function (a) { while (a > PI) a -= 2 * PI; while (a < -PI) a += 2 * PI; return a; };
  function times(a, b) {                                   // column-major 4x4
    var o = new Float32Array(16);
    for (var c = 0; c < 4; c++) for (var r = 0; r < 4; r++) for (var k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
    return o;
  }
  var IDENT = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);

  /* ============ the model, loaded once for the whole page ============ */
  var loading = null;
  function addScript(url, there) {
    if (there()) return Promise.resolve();
    return new Promise(function (ok, no) {
      var s = document.createElement('script');
      s.src = url;
      s.onload = function () { if (there()) ok(); else no(new Error(url)); };
      s.onerror = function () { s.remove(); no(new Error(url)); };
      document.head.appendChild(s);
    });
  }
  function image(url) {
    return new Promise(function (ok, no) { var im = new Image(); im.onload = function () { ok(im); }; im.onerror = function () { no(new Error(url)); }; im.src = url; });
  }
  /* The same build as the opening's. Its furniture group also holds the curtains (which must go with the
     window wall when it is cut) and the television (which hangs on wall C); its wall C also holds the mirror.
     Those triangles are moved into groups of their own. Vertices and their order do not change, which is
     what the light needs; only the index list is reordered. */
  function regroup(geo, G) {
    var M = G.M, pos = geo.pos, mat = geo.mat, index = geo.index, old = geo.groups;
    var lists = {};
    function put(name, i) { (lists[name] = lists[name] || []).push(index[i], index[i + 1], index[i + 2]); }
    function sort(name, pick) {
      var r = old[name];
      for (var i = r[0]; i < r[0] + r[1]; i += 3) put((pick && pick(i)) || name, i);
    }
    var xMin = function (i) { return Math.min(pos[index[i] * 3], pos[index[i + 1] * 3], pos[index[i + 2] * 3]); };
    var zAll = function (i, a, b) { for (var k = 0; k < 3; k++) { var z = pos[index[i + k] * 3 + 2]; if (z < a || z > b) return false; } return true; };
    ['wallA', 'wallB', 'wallC', 'wallD', 'floor', 'furn', 'ceil'].forEach(function (name) {
      if (!old[name]) throw new Error('the model has changed: check regroup()');
      if (name === 'wallC') sort(name, function (i) { return mat[index[i]] === M.mirror ? 'mirror' : null; });
      else if (name === 'furn') sort(name, function (i) {
        if (mat[index[i]] === M.screen) return 'tv';
        /* curtains, sheer, pelmet, tie-backs and tassels: everything in front of the window wall */
        if (xMin(i) > 178 && zAll(i, 36, 120)) return 'curtain';
        return null;
      });
      else sort(name);
    });
    var order = ['wallA', 'wallB', 'wallC', 'mirror', 'wallD', 'floor', 'furn', 'curtain', 'tv', 'ceil'], total = 0, groups = {};
    order.forEach(function (n) { if (!lists[n]) throw new Error('the model has changed: no ' + n); groups[n] = [total, lists[n].length]; total += lists[n].length; });
    if (total !== index.length) throw new Error('regroup lost triangles');
    var out = new Uint32Array(total);
    order.forEach(function (n) { out.set(lists[n], groups[n][0]); });
    geo.index = out; geo.groups = groups;
    return geo;
  }
  /* the light at the foot of the bed's sides, which the opening lends to the end of the bed once inside */
  function footLight(im, geo, G) {
    var c = document.createElement('canvas'), sum = [0, 0, 0], n = 0;
    c.width = im.naturalWidth; c.height = im.naturalHeight;
    var g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(im, 0, 0);
    var d = g.getImageData(0, 0, c.width, c.height).data;
    for (var i = 0; i < geo.count; i++) {
      if (geo.mat[i] !== G.M.linen || geo.pos[i * 3 + 1] > 20 || Math.abs(geo.pos[i * 3] - 85) < 34 || geo.pos[i * 3 + 2] < 40) continue;
      for (var k = 0; k < 3; k++) { var q = d[i * 4 + k] / 255; sum[k] += q * q * 6; }
      n++;
    }
    return [sum[0] / (n || 1), sum[1] / (n || 1), sum[2] / (n || 1)];
  }
  function load(urls) {
    if (loading) return loading;
    loading = addScript(urls.geo, function () { return !!window.RoomGeo; })
      .then(function () { return Promise.all([image(urls.light), image(urls.rug)]); })
      .then(function (got) {
        var G = window.RoomGeo;
        var geo = regroup(G.build(false), G);
        if (got[0].naturalWidth !== 512 || got[0].naturalHeight !== Math.ceil((geo.count + 1) / 512)) throw new Error('the light does not match the model');
        var R = { WALLS: G.WALLS, albedo: {}, emit: null, view: VIEW };
        var foot = [.5, .45, .38];
        try { foot = footLight(got[0], geo, G); } catch (e) { /* a guess will do */ }
        return { G: G, R: R, geo: geo, light: got[0], rug: got[1], foot: foot, walk: walkMap(geo, R), shell: shellData(R) };
      })
      .catch(function (e) { loading = null; throw e; });
    return loading;
  }

  /* ============ where a visitor can stand (the meeting room's method, for this room) ============ */
  function walkMap(geo, R) {
    var CELL = 3, BODY = 7, WALL = 13;
    var nx = Math.ceil(W / CELL), nz = Math.ceil(L / CELL), n = nx * nz;
    var hit = new Uint8Array(n), top = new Float32Array(n);
    var pos = geo.pos, index = geo.index;

    function solid(name, place) {
      var r = geo.groups[name];
      for (var i = r[0]; i < r[0] + r[1]; i += 3) {
        var p = [0, 1, 2].map(function (j) {
          var a = index[i + j] * 3, q = [pos[a], pos[a + 1], pos[a + 2]];
          return place ? place(q) : q;
        });
        var y0 = Math.min(p[0][1], p[1][1], p[2][1]), y1 = Math.max(p[0][1], p[1][1], p[2][1]);
        if (y1 < 3 || y0 > 66) continue;
        var ax = p[0][0], az = p[0][2], bx = p[1][0], bz = p[1][2], cx = p[2][0], cz = p[2][2];
        var mark = function (u, v) { if (u >= 0 && v >= 0 && u < nx && v < nz) { var k = v * nx + u; hit[k] = 1; if (y1 > top[k]) top[k] = y1; } };
        p.forEach(function (q) { mark(Math.floor(q[0] / CELL), Math.floor(q[2] / CELL)); });
        var area = (bx - ax) * (cz - az) - (cx - ax) * (bz - az);
        if (Math.abs(area) < 1e-3) continue;
        var i0 = Math.floor(Math.min(ax, bx, cx) / CELL), i1 = Math.floor(Math.max(ax, bx, cx) / CELL);
        var j0 = Math.floor(Math.min(az, bz, cz) / CELL), j1 = Math.floor(Math.max(az, bz, cz) / CELL);
        for (var v = j0; v <= j1; v++) for (var u = i0; u <= i1; u++) {
          var x = (u + .5) * CELL, z = (v + .5) * CELL;
          var w0 = ((bx - x) * (cz - z) - (cx - x) * (bz - z)) / area, w1 = ((cx - x) * (az - z) - (ax - x) * (cz - z)) / area;
          if (w0 >= 0 && w1 >= 0 && w0 + w1 <= 1) mark(u, v);
        }
      }
    }
    solid('furn'); solid('curtain'); solid('tv');

    var blocked = new Uint8Array(n), reach = Math.ceil(BODY / CELL);
    for (var v = 0; v < nz; v++) for (var u = 0; u < nx; u++) {
      var x = (u + .5) * CELL, z = (v + .5) * CELL;
      if (x < WALL || x > W - WALL || z < WALL || z > L - WALL) blocked[v * nx + u] = 1;
      if (!hit[v * nx + u]) continue;
      for (var dv = -reach; dv <= reach; dv++) for (var du = -reach; du <= reach; du++) {
        var p = u + du, q = v + dv;
        if (p >= 0 && q >= 0 && p < nx && q < nz && (du * du + dv * dv) * CELL * CELL <= BODY * BODY) blocked[q * nx + p] = 1;
      }
    }
    var cellOf = function (x, z) { return clamp(Math.floor(z / CELL), 0, nz - 1) * nx + clamp(Math.floor(x / CELL), 0, nx - 1); };
    var centre = function (k) { return [(k % nx + .5) * CELL, (Math.floor(k / nx) + .5) * CELL]; };
    /* only what can be walked to from where the visitor steps in */
    var open = new Uint8Array(n), first = cellOf(ENTRY[0], ENTRY[1]);
    for (var r = 0; blocked[first] && r < n; r++) if (!blocked[r]) first = r;
    var stack = [first]; open[first] = 1;
    while (stack.length) {
      var c = stack.pop(), cu = c % nx, cv = (c - cu) / nx;
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
        var a = cu + d[0], b = cv + d[1], k = b * nx + a;
        if (a >= 0 && b >= 0 && a < nx && b < nz && !blocked[k] && !open[k]) { open[k] = 1; stack.push(k); }
      });
    }
    var free = function (x, z) { return x >= 0 && z >= 0 && x < W && z < L && open[cellOf(x, z)] === 1; };
    function nearest(x, z) {
      if (free(x, z)) return [x, z];
      var best = null, bd = 1e18;
      for (var k = 0; k < n; k++) {
        if (!open[k]) continue;
        var p = centre(k), d = (p[0] - x) * (p[0] - x) + (p[1] - z) * (p[1] - z);
        if (d < bd) { bd = d; best = p; }
      }
      return best;
    }
    function clear(a, b) {
      var steps = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / (CELL * .5)));
      for (var s = 0; s <= steps; s++) if (!free(mix(a[0], b[0], s / steps), mix(a[1], b[1], s / steps))) return false;
      return true;
    }
    /* a route of straight legs: breadth first over the cells, then the string pulled tight */
    function path(a, b) {
      a = nearest(a[0], a[1]); b = nearest(b[0], b[1]);
      if (clear(a, b)) return [a, b];
      var from = cellOf(a[0], a[1]), to = cellOf(b[0], b[1]);
      var back = new Int32Array(n).fill(-1), queue = [from];
      back[from] = from;
      for (var h = 0; h < queue.length && back[to] < 0; h++) {
        var c = queue[h], cu = c % nx, cv = (c - cu) / nx;
        [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function (d) {
          var p = cu + d[0], q = cv + d[1], k = q * nx + p;
          if (p < 0 || q < 0 || p >= nx || q >= nz || !open[k] || back[k] >= 0) return;
          if (d[0] && d[1] && (!open[cv * nx + p] || !open[q * nx + cu])) return;
          back[k] = c; queue.push(k);
        });
      }
      if (back[to] < 0) return [a, a];
      var cells = [];
      for (var k = to; k !== from; k = back[k]) cells.push(centre(k));
      cells.reverse(); cells.pop(); cells.push(b);
      var out = [a], i = 0;
      while (i < cells.length) {
        var j = cells.length - 1;
        while (j > i && !clear(out[out.length - 1], cells[j])) j--;
        out.push(cells[j]); i = j + 1;
      }
      return out;
    }
    /* how tall the thing at this spot is, for finding what a click landed on */
    var height = function (x, z) { return top[cellOf(x, z)]; };
    return { free: free, nearest: nearest, path: path, height: height };
  }

  /* ============ the outside of the model ============
     Vertex: x y z, top (take the wall's present height), inward x z (times the overhang), normal, tone.
     Tones: 0 outer face, 1 cut edge, 2 base, 3 the end of a moulding. */
  function shellData(R) {
    var V = [], parts = {};
    function part(name, fn) { var from = V.length / 10; fn(); parts[name] = [from, V.length / 10 - from]; }
    function vert(p, n, tone) { V.push(p[0], p[1], p[2], p[3] || 0, p[4] || 0, p[5] || 0, n[0], n[1], n[2], tone); }
    function quad(a, b, c, d, n, tone) { [a, b, c, a, c, d].forEach(function (p) { vert(p, n, tone); }); }
    var UP = [0, 1, 0];
    ['A', 'B', 'C', 'D'].forEach(function (k) {
      var w = R.WALLS[k], U = w.U, N = w.N, len = w.len;
      /* a point of this wall: u along, y up (or 'top'), d into the room */
      var at = function (u, y, d, none, inD) {
        var top = y === 'top';
        return [w.o[0] + U[0] * u + N[0] * d, top ? .06 : y, w.o[2] + U[2] * u + N[2] * d, top ? 1 : 0,
          (inD || 0) * N[0], (inD || 0) * N[2]];
      };
      part('wall' + k, function () {
        quad(at(0, 0, -THICK), at(len, 0, -THICK), at(len, 'top', -THICK), at(0, 'top', -THICK), [-N[0], 0, -N[2]], 0);
        [[0, -1], [len, 1]].forEach(function (e) {
          quad(at(e[0], 0, -THICK), at(e[0], 0, 0), at(e[0], 'top', 0), at(e[0], 'top', -THICK), [U[0] * e[1], 0, U[2] * e[1]], 5);
        });
        quad(at(0, 'top', -THICK), at(len, 'top', -THICK), at(len, 'top', 0), at(0, 'top', 0), UP, 1);
        /* the edge reaches into the room far enough to close the mouldings under it */
        quad(at(0, 'top', 0), at(len, 'top', 0), at(len, 'top', 0, 0, 1), at(0, 'top', 0, 0, 1), UP, 1);
        /* the open ends of the crown and (where it reaches the corner) the skirting */
        [[0, -1], [len, 1]].forEach(function (e) {
          var n = [U[0] * e[1], 0, U[2] * e[1]], u = e[0] === 0 ? .02 : len - .02;
          for (var i = 0; i < CROWN.length - 1; i++) {
            quad(at(u, CROWN[i][0], 0), at(u, CROWN[i][0], CROWN[i][1]), at(u, CROWN[i + 1][0], CROWN[i + 1][1]), at(u, CROWN[i + 1][0], 0), n, 3);
          }
          if (VIEW.skirtEnds[k].indexOf(e[0]) < 0) return;
          for (i = 0; i < SKIRT.length - 1; i++) {
            quad(at(u, SKIRT[i][0], 0), at(u, SKIRT[i][0], SKIRT[i][1]), at(u, SKIRT[i + 1][0], SKIRT[i + 1][1]), at(u, SKIRT[i + 1][0], 0), n, 3);
          }
        });
        /* the pilasters stand further out than the edge reaches when the wall is low: close their tops */
        VIEW.pilasters[k].forEach(function (p) {
          quad(at(p[0], 'top', 0), at(p[1], 'top', 0), at(p[1], 'top', 3.2), at(p[0], 'top', 3.2), UP, 1);
        });
      });
    });
    function post(x0, z0, x1, z1) {
      var side = function (ax, az, bx, bz, n) {                 // outward faces are outside, the rest sawn
        var out = n[0] * (x0 + x1 - W) + n[2] * (z0 + z1 - L) > 0;
        quad([ax, 0, az], [bx, 0, bz], [bx, .06, bz, 1], [ax, .06, az, 1], n, out ? 0 : 5);
      };
      side(x0, z0, x1, z0, [0, 0, -1]); side(x1, z0, x1, z1, [1, 0, 0]); side(x1, z1, x0, z1, [0, 0, 1]); side(x0, z1, x0, z0, [-1, 0, 0]);
      quad([x0, .06, z0, 1], [x1, .06, z0, 1], [x1, .06, z1, 1], [x0, .06, z1, 1], UP, 1);
    }
    /* corners: A runs along z = 0, B along x = W, C along z = L, D along x = 0 */
    part('AD', function () { post(-THICK, -THICK, 0, 0); });
    part('AB', function () { post(W, -THICK, W + THICK, 0); });
    part('BC', function () { post(W, L, W + THICK, L + THICK); });
    part('CD', function () { post(-THICK, L, 0, L + THICK); });
    part('base', function () {
      var a = -THICK, b = W + THICK, c = -THICK, d = L + THICK;
      var side = function (x0, z0, x1, z1, n) { quad([x0, -SLAB, z0], [x1, -SLAB, z1], [x1, 0, z1], [x0, 0, z0], n, 2); };
      side(a, c, b, c, [0, 0, -1]); side(b, c, b, d, [1, 0, 0]); side(b, d, a, d, [0, 0, 1]); side(a, d, a, c, [-1, 0, 0]);
    });
    /* a soft pool of light on whatever the model stands on */
    part('pool', function () {
      var r = 235, y = -SLAB - .2;
      quad([W / 2 - r, y, L / 2 - r], [W / 2 + r, y, L / 2 - r], [W / 2 + r, y, L / 2 + r], [W / 2 - r, y, L / 2 + r], UP, 4);
    });
    return { data: new Float32Array(V), parts: parts };
  }

  /* ============ one view on the page ============ */
  function Bedroom(root) {
    var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var coarse = window.matchMedia('(pointer: coarse)').matches;
    var url = function (attr, fallback) { return root.getAttribute(attr) || BASE + fallback + VER; };
    var urls = {
      geo: url('data-geo', 'room-geo.js'), light: url('data-light', 'room-light.webp'), rug: url('data-rug', 'img/room/rug.webp')
    };

    var box = root.querySelector('.bv-box');
    var canvas = null, gl = null, M = null, S = null;     // the drawing surface, and the loaded model
    var main, shellProg, glowProg, vao, shellVao, quadVao, texRug, env, refl = {}, sized = '';
    var Wd = 1, Ht = 1, raf = 0, last = 0, seen = false, near = false, busy = false, broken = false, retries = 0;
    var full = false, ready = false;

    var state;
    function reset() {
      state = {
        mode: 'out', yaw: START.yaw, yawTo: START.yaw, pitch: START.pitch, zoom: 1, zoomAt: 0,
        x: ENTRY[0], z: ENTRY[1], head: 0, tilt: 0, headTo: null,
        move: null, walk: null, cut: null, keys: {}
      };
    }
    reset();

    /* ---------------- controls ---------------- */
    function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
    function button(cls, text, label, fn) {
      var b = el('button', cls, text); b.type = 'button';
      if (label) b.setAttribute('aria-label', label);
      b.addEventListener('click', fn);
      return b;
    }
    var bar = el('div', 'bv-bar'), hint = el('p', 'bv-hint'), ring = el('span', 'bv-ring'), say = el('p', 'bv-say');
    say.setAttribute('aria-live', 'polite'); hint.setAttribute('aria-hidden', 'true'); ring.setAttribute('aria-hidden', 'true');
    var inBtn = button('bv-go', 'Step inside', null, function () { stepIn(); });
    var outBtn = button('bv-go', 'See the whole room', null, function () { stepOut(); });
    var minus = button('bv-sq', '−', 'Zoom out', function () { zoom(-1); });
    var plus = button('bv-sq', '+', 'Zoom in', function () { zoom(1); });
    var fullBtn = button('bv-sq', '', 'Full screen', function () { setFull(!full); });
    fullBtn.appendChild(icon());
    [inBtn, outBtn, minus, plus, fullBtn].forEach(function (b) { bar.appendChild(b); });
    outBtn.hidden = true; bar.hidden = true;
    [hint, ring, bar, say].forEach(function (e) { box.appendChild(e); });
    function icon() {
      var NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path');
      s.setAttribute('viewBox', '0 0 20 20'); s.setAttribute('width', '18'); s.setAttribute('height', '18'); s.setAttribute('aria-hidden', 'true');
      p.setAttribute('fill', 'none'); p.setAttribute('stroke', 'currentColor'); p.setAttribute('stroke-width', '1.7');
      s.appendChild(p); s.setCorners = function (closing) {
        p.setAttribute('d', closing ? 'M7 2v5H2M13 2v5h5M18 13h-5v5M2 13h5v5' : 'M2 7V2h5M13 2h5v5M18 13v5h-5M7 18H2v-5');
      };
      s.setCorners(false);
      return s;
    }
    var hintTimer = 0, hinted = {};
    function tip(mode) {
      clearTimeout(hintTimer);
      if (hinted[mode]) { hint.classList.remove('on'); return; }
      hint.textContent = mode === 'in' ? 'Drag to look. ' + (coarse ? 'Tap' : 'Click') + ' the floor to walk' : 'Drag sideways to turn';
      hint.classList.add('on');
      hintTimer = setTimeout(function () { hint.classList.remove('on'); }, 6000);
    }
    function used() { hinted[state.mode === 'in' ? 'in' : 'out'] = true; hint.classList.remove('on'); }

    function labels() {
      var inside = state.mode === 'in' || (state.move && state.move.to === 'in');
      inBtn.hidden = inside; outBtn.hidden = !inside; minus.hidden = plus.hidden = inside;
      minus.setAttribute('aria-disabled', state.zoomAt === 0 ? 'true' : 'false');
      plus.setAttribute('aria-disabled', state.zoomAt === ZOOMS.length - 1 ? 'true' : 'false');
      if (canvas) canvas.setAttribute('aria-label', inside ?
        'Inside the gold bedroom, 3D view. Arrow keys or W A S D walk and turn, R and F look up and down, Escape goes back out.' :
        'The whole gold bedroom, 3D view. Left and right arrows turn it, plus and minus zoom, Enter steps inside.');
    }

    function zoom(d) { state.zoomAt = clamp(state.zoomAt + d, 0, ZOOMS.length - 1); if (calm) state.zoom = ZOOMS[state.zoomAt]; labels(); used(); paint(); }

    /* ---------------- cameras ---------------- */
    /* how far off the model must be so that it fits all the way round, in a frame of this shape */
    var fits = {};
    function fit(aspect, pitch) {
      var key = aspect.toFixed(2) + ':' + pitch.toFixed(2);
      if (fits[key]) return fits[key];
      var tv = Math.tan(FOV / 2), th = tv * aspect, TOP = .94, BOT = -.74;
      var measure = function (dist) {
        var x = 0, lo = 1e9, hi = -1e9;
        for (var i = 0; i < 36; i++) {
          var yaw = i * PI / 18, eye = orbitEye(yaw, pitch, dist);
          var back = norm(sub(eye, CENTRE)), right = norm(cross([0, 1, 0], back)), up = cross(back, right);
          var pts = [];
          [-THICK, W + THICK].forEach(function (px) { [-THICK, L + THICK].forEach(function (pz) { pts.push([px, -SLAB, pz], [px, STUB, pz]); }); });
          standing(eye, null).forEach(function (on, k) {
            if (!on) return;
            var w = WALLS[k];
            [0, w.len].forEach(function (u) { pts.push([w.o[0] + w.U[0] * u - w.N[0] * THICK, HIGH, w.o[2] + w.U[2] * u - w.N[2] * THICK]); });
          });
          pts.forEach(function (p) {
            var d = sub(p, eye), z = -dot(d, back);
            var sx = dot(d, right) / z / th, sy = dot(d, up) / z / tv;
            x = Math.max(x, Math.abs(sx)); lo = Math.min(lo, sy); hi = Math.max(hi, sy);
          });
        }
        return { x: x, lo: lo, hi: hi };
      };
      var a = 260, b = 2600;
      for (var it = 0; it < 22; it++) {
        var m = (a + b) / 2, r = measure(m);
        if (r.x > .96 || r.hi - r.lo > TOP - BOT) a = m; else b = m;
      }
      var got = measure(b);
      return (fits[key] = { dist: b, mid: (got.lo + got.hi) / 2, centre: (TOP + BOT) / 2 });
    }
    var WALLS = null;                                    // set when the model is in
    function orbitEye(yaw, pitch, dist) {
      return [CENTRE[0] + dist * Math.cos(pitch) * Math.sin(yaw), CENTRE[1] + dist * Math.sin(pitch), CENTRE[2] + dist * Math.cos(pitch) * Math.cos(yaw)];
    }
    function orbitCam(yaw) {
      var aspect = Wd / Ht, f = fit(aspect, state.pitch), p11 = state.zoom / Math.tan(FOV / 2);
      return { eye: orbitEye(yaw === undefined ? state.yaw : yaw, state.pitch, f.dist), at: CENTRE.slice(),
        p00: p11 / aspect, p11: p11, sx: 0, sy: f.centre - f.mid * state.zoom };
    }
    function lensIn() {
      var aspect = Wd / Ht;
      return Math.min(78 * RAD, 2 * Math.atan(Math.tan(41 * RAD) / aspect));
    }
    function insideCam() {
      var eye = [state.x, EYE, state.z], c = Math.cos(state.tilt), p11 = 1 / Math.tan(lensIn() / 2);
      return { eye: eye, at: [eye[0] + 110 * c * Math.sin(state.head), eye[1] + 110 * Math.sin(state.tilt), eye[2] + 110 * c * Math.cos(state.head)],
        p00: p11 * Ht / Wd, p11: p11, sx: 0, sy: 0 };
    }
    function camera() {
      var m = state.move;
      if (!m) return state.mode === 'in' ? insideCam() : orbitCam();
      /* go round the model to the side you will be facing from, and only then come down (and the
         other way about on the way out): otherwise the room spins under you as you cross it */
      var via = state.head + PI, into = m.to === 'in';
      var turned = into ? state.yaw + wrapAngle(via - state.yaw) * glide(m.t / .65)
        : via + wrapAngle(state.yaw - via) * glide((m.t - .35) / .65);
      var a = into ? orbitCam(turned) : insideCam(), b = into ? insideCam() : orbitCam(turned);
      var k = glide(into ? (m.t - .12) / .88 : m.t / .88), inEye = (into ? b : a).eye;
      var lift = [inEye[0], 285, inEye[2]];                  // up and over the walls, then down
      var q = 1 - k;
      var eye = [0, 1, 2].map(function (i) { return q * q * a.eye[i] + 2 * q * k * lift[i] + k * k * b.eye[i]; });
      var j = glide(clamp(into ? k * 1.1 : k * 1.1 - .1, 0, 1));
      var p11 = 1 / mix(1 / a.p11, 1 / b.p11, k);
      return { eye: eye, at: mix3(a.at, b.at, j), p00: p11 * Ht / Wd, p11: p11, sx: 0, sy: mix(a.sy, b.sy, k) };
    }

    /* which walls stand: those you look at from inside. A little give, so none flutters */
    function standing(eye, was) {
      return ['A', 'B', 'C', 'D'].map(function (n, k) {
        var w = WALLS[k], d = dot(sub(eye, w.o), w.N);
        return d > (was && !was[k] ? 12 : 3);
      });
    }

    function stepIn() {
      if (!ready || state.mode === 'in' || state.move) return;
      var at = S.walk.nearest(ENTRY[0], ENTRY[1]);
      state.x = at[0]; state.z = at[1];
      state.head = Math.atan2(LOOK[0] - at[0], LOOK[2] - at[1]);
      state.tilt = Math.atan2(LOOK[1] - EYE, Math.hypot(LOOK[0] - at[0], LOOK[2] - at[1]));
      travel('in');
      say.textContent = 'You are inside the bedroom.';
    }
    function stepOut() {
      if (!ready || state.mode !== 'in' || state.move) return;
      state.walk = null; state.keys = {};
      travel('out');
      say.textContent = 'The whole bedroom.';
    }
    function travel(to) {
      var focus = document.activeElement === inBtn || document.activeElement === outBtn;
      used();
      if (calm) { state.mode = to; arrived(); }
      else state.move = { to: to, t: 0 };
      labels();
      if (focus) (to === 'in' ? outBtn : inBtn).focus({ preventScroll: true });
      paint();
    }
    function arrived() { tip(state.mode); labels(); }

    /* ---------------- walking ---------------- */
    function walkTo(x, z) {
      var route = S.walk.path([state.x, state.z], [x, z]), len = 0, i;
      for (i = 1; i < route.length; i++) len += Math.hypot(route[i][0] - route[i - 1][0], route[i][1] - route[i - 1][1]);
      if (len < 2) return;
      state.walk = { route: route, len: len, t: 0, ms: clamp(len * 16, 500, 2600) };
      state.headTo = null;
      if (calm) { var end = route[route.length - 1], prev = route[route.length - 2]; state.x = end[0]; state.z = end[1]; state.head = Math.atan2(end[0] - prev[0], end[1] - prev[1]); settle(); state.walk = null; if (state.headTo !== null) { state.head = state.headTo; state.headTo = null; } }
      paint();
    }
    /* arriving with your nose to a wall shows nothing: turn to the room */
    function settle() {
      var dx = Math.sin(state.head), dz = Math.cos(state.head), d = 1e9;
      if (dx > 1e-4) d = Math.min(d, (W - state.x) / dx); if (dx < -1e-4) d = Math.min(d, -state.x / dx);
      if (dz > 1e-4) d = Math.min(d, (L - state.z) / dz); if (dz < -1e-4) d = Math.min(d, -state.z / dz);
      if (d < 46) state.headTo = Math.atan2(W * .45 - state.x, L * .47 - state.z);
    }
    function along(w, s) {
      var left = s * w.len, i = 1;
      for (; i < w.route.length - 1; i++) {
        var l = Math.hypot(w.route[i][0] - w.route[i - 1][0], w.route[i][1] - w.route[i - 1][1]);
        if (left <= l) break;
        left -= l;
      }
      var a = w.route[i - 1], b = w.route[i], len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, k = clamp(left / len, 0, 1);
      return { x: mix(a[0], b[0], k), z: mix(a[1], b[1], k), head: Math.atan2(b[0] - a[0], b[1] - a[1]) };
    }
    /* one step by key, sliding round what is in the way */
    function moveBy(dist, dir) {
      var tries = [0, .5, -.5, 1, -1, 1.45, -1.45];
      for (var i = 0; i < tries.length; i++) {
        var a = dir + tries[i], k = Math.cos(tries[i]);
        var x = state.x + Math.sin(a) * dist * k, z = state.z + Math.cos(a) * dist * k;
        if (S.walk.free(x, z)) { state.x = x; state.z = z; return true; }
      }
      return false;
    }
    /* what a click in the view landed on: follow the ray until it meets the floor or a thing */
    function floorAt(px, py) {
      var c = camera(), m = matrices(c), nx = px / Wd * 2 - 1, ny = 1 - py / Ht * 2;
      var vx = (nx - c.sx) / c.p00, vy = (ny - c.sy) / c.p11;
      var d = [0, 1, 2].map(function (i) { return m.right[i] * vx + m.up[i] * vy - m.back[i]; });
      d = norm(d);
      for (var s = 4; s < 420; s += 1.5) {
        var x = c.eye[0] + d[0] * s, y = c.eye[1] + d[1] * s, z = c.eye[2] + d[2] * s;
        if (y > HIGH) return null;
        if (x < 1 || x > W - 1 || z < 1 || z > L - 1 || y <= 0 || y <= S.walk.height(x, z)) return [x, z];
      }
      return null;
    }

    /* ---------------- shaders ---------------- */
    function shader(type, src) {
      var s = gl.createShader(type);
      gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    }
    function program(vs, fs, names) {
      var p = gl.createProgram();
      gl.attachShader(p, shader(gl.VERTEX_SHADER, vs)); gl.attachShader(p, shader(gl.FRAGMENT_SHADER, fs));
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      var u = {}; names.forEach(function (n) { u[n] = gl.getUniformLocation(p, n); });
      return { p: p, u: u };
    }
    /* the surfaces are shaded as room.js shades them, without the drawing */
    function programs() {
      var G = S.G, R = S.R, V = R.view, mats = G.MATS, m = G.M, n = mats.length;
      var num = function (v) { return v.toFixed(8); };
      var panes = '';                                      // this room's sheer shows no glazing bars
      if (V.panes) {
        var bars = V.panes.y.map(function (y) { return 'abs(vW.y-' + num(y) + ')'; }).reduce(function (a, b) { return 'min(' + a + ',' + b + ')'; });
        panes = 'float g=min(abs(fract((vW.z-' + num(V.panes.z) + ')/' + num(V.panes.dz) + '+.5)-.5)*' + num(V.panes.dz) + ',' + bars + ');c*=mix(.62,1.,smoothstep(.3,1.7,g));';
      }
      var VS = '#version 300 es\n' +
        'layout(location=0)in vec3 aPos;layout(location=1)in vec3 aNrm;layout(location=2)in vec2 aUv;layout(location=3)in float aMat;uniform sampler2D uLight;' +
        'uniform mat4 uVP,uModel,uMirror;uniform vec3 uFoot;out vec3 vN,vW,vG;out float vY;out vec2 vUv;flat out int vMat;' +
        'void main(){vec4 w=uModel*vec4(aPos,1.);vW=w.xyz;vY=aPos.y;vN=mat3(uModel)*aNrm;vUv=aUv;vec3 L=texelFetch(uLight,ivec2(gl_VertexID%512,gl_VertexID/512),0).rgb;vG=L*L*6.;vMat=int(aMat+.5);' +
        /* as in the opening once inside: the end of the bed is lit like its sides. Its baked light is streaked
           there, which shows plainly from above, so here it is done outside too */
        'if(aPos.z>80.&&aPos.y<31.&&(vMat==' + m.linen + '||vMat==' + m['throw'] + '))vG=max(vG,uFoot);' +
        'gl_Position=uVP*(uMirror*w);}';
      var FS = '#version 300 es\nprecision highp float;precision highp int;' +
        'in vec3 vN,vW,vG;in float vY;in vec2 vUv;flat in int vMat;' +
        'uniform vec3 uAlb[' + n + '],uEm[' + n + '],uEye;uniform sampler2D uRug,uRefl;uniform samplerCube uEnv;' +
        'uniform vec2 uRes;uniform vec4 uClip;uniform float uCut,uAlpha,uPass,uExp,uBack,uStep;out vec4 o;' +
        'float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}' +
        'float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}' +
        'float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*noise(p);p=p*2.03+17.1;a*=.5;}return s;}' +
        'vec3 env(vec3 r,float lod){vec3 c=textureLod(uEnv,r,lod).rgb;return c*c*4.;}' +
        'vec3 tone(vec3 x){x*=uExp*vec3(' + V.balance.map(num).join(',') + ');x=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14);return pow(clamp(x,0.,1.),vec3(1./2.2));}' +
        'void main(){' +
        'if(vY>uCut||dot(vW,uClip.xyz)<uClip.w)discard;' +
        'vec3 n=normalize(vN),v=normalize(uEye-vW);if(dot(n,v)<0.)n=-n;float nv=clamp(dot(n,v),0.,1.);vec3 r=reflect(-v,n);' +
        'float fres=pow(1.-nv,5.);vec3 G=vG,alb=uAlb[vMat],c;' +
        /* something near a wall, seen from the wall's side: it was baked in that wall's shadow */
        'float back=max(max(step(vW.z,20.)*-n.z,step(' + num(L - 20) + ',vW.z)*n.z),max(step(vW.x,16.)*-n.x,step(' + num(W - 18) + ',vW.x)*n.x));' +
        'if(uBack>.5)G=mix(G,max(G,vec3(.50,.43,.35)*(.8+.2*clamp(vW.y/60.,0.,1.))),smoothstep(.15,.6,back));' +
        'if(vMat==' + m.paint + '){alb*=.985+.03*noise(vW.xy*1.7+vW.z);c=alb*G+env(r,6.)*(.01+.12*fres);}' +
        'else if(vMat==' + m.trim + '||vMat==' + m.wood + '){c=alb*G+env(r,3.)*(.035+.3*fres);}' +
        'else if(vMat==' + m.gold + '){vec3 F=vec3(' + V.gilt.map(num).join(',') + ');F=mix(F,vec3(1.,.9,.7),fres);c=F*(env(r,1.2)*.72+G*.17)+F*pow(max(dot(r,normalize(vec3(-.5,.65,.4))),0.),24.)*.22*G;}' +
        'else if(vMat==' + m.marble + '||vMat==' + m.black + '){vec2 q=vW.xz/34.;vec2 warp=vec2(fbm(q*1.3),fbm(q*1.3+5.2));' +
        'float a=abs(fbm(q+warp*2.2)-.5),b=abs(fbm(q*2.6+warp*3.1+9.)-.5);float vein=smoothstep(.05,0.,a),fine=smoothstep(.022,0.,b);' +
        'if(vMat==' + m.marble + '){alb=mix(alb,vec3(.50,.40,.27),vein*.55);alb=mix(alb,vec3(.42,.38,.33),fine*.35);alb*=.94+.1*fbm(q*3.);}' +
        'else{alb=mix(alb,vec3(.36,.34,.30),vein*.55+fine*.3);}' +
        'vec2 tile=abs(fract(vW.xz/48.)-.5);float joint=smoothstep(.4965,.4995,max(tile.x,tile.y));alb*=1.-.22*joint;' +
        'vec3 rf;if(uPass<.5){vec2 s=gl_FragCoord.xy/uRes+(warp-.5)*.004;rf=textureLod(uRefl,s,1.4).rgb*.6+textureLod(uRefl,s,3.2).rgb*.4;rf=rf*rf*4.;}else rf=env(r,3.);' +
        'c=alb*G+rf*(.055+.7*fres);}' +
        'else if(vMat==' + m.rug + '){vec3 t=pow(texture(uRug,vUv).rgb,vec3(2.2));t*=.9+.2*noise(vW.xz*2.4);c=t*G*.88;}' +
        'else if(vMat==' + m.drape + '||vMat==' + m['throw'] + '){alb*=.92+.14*noise(vW.zy*vec2(3.1,.5))*noise(vW.xy*2.);c=alb*G*(1.+.55*pow(1.-nv,3.));}' +
        'else if(vMat==' + m.velvet + '){alb*=.8+.4*noise(vW.xz*1.9+vW.y*1.3)*(.6+.8*noise(vW.xy*.7+vW.z*.4));c=alb*G*(1.+2.4*pow(1.-nv,3.))+env(r,5.)*(.012+.05*fres);}' +
        'else if(vMat==' + m.linen + '){alb*=.97+.05*noise(vW.xz*2.7+vW.y);c=alb*G*(1.+.2*pow(1.-nv,3.));}' +
        'else if(vMat==' + m.mirror + '){if(uPass<.5){vec3 t=textureLod(uRefl,gl_FragCoord.xy/uRes,0.).rgb;c=t*t*4.*.86;}else c=env(r,0.)*.8;}' +
        'else if(vMat==' + m.screen + '){c=env(r,1.)*(.035+.4*fres*(1.-.93*uStep))+.002;}' +      /* inside, a dark screen from any angle */
        'else if(vMat==' + m.dark + '){c=alb*G+env(r,2.)*(.05+.4*fres);}' +
        'else if(vMat==' + m.shade + '){c=uEm[vMat]*(.42+.58*pow(nv,1.4))+alb*G*.25;c*=.86+.28*smoothstep(39.,46.,vW.y);}' +
        'else if(vMat==' + m.daylight + '||vMat==' + m.sheer + '){float f=.42+.58*pow(abs(n.x),5.);c=uEm[vMat]*f*(vMat==' + m.daylight + '?.62:1.)+alb*G*.5;' + panes + '}' +
        'else if(vMat==' + m.glass + '){c=uEm[vMat]*(.10+.30*pow(nv,2.))+env(r,1.)*(.12+.5*fres)+alb*G*.25;}' +
        'else c=uEm[vMat]*(vMat==' + m.cove + '?.55:.5)+alb*G;' +
        'if(uPass>.5){o=vec4(sqrt(clamp(c/4.,0.,1.)),1.);return;}' +
        'vec3 col=tone(c);col+=(hash(gl_FragCoord.xy)-.5)/255.;o=vec4(col*uAlpha,uAlpha);}';
      main = program(VS, FS, ['uVP', 'uModel', 'uMirror', 'uAlb', 'uEm', 'uEye', 'uRug', 'uRefl', 'uEnv', 'uRes', 'uCut', 'uAlpha', 'uPass', 'uExp', 'uLight', 'uClip', 'uBack', 'uStep', 'uFoot']);

      shellProg = program('#version 300 es\n' +
        'layout(location=0)in vec3 aPos;layout(location=1)in vec3 aEdge;layout(location=2)in vec3 aNrm;layout(location=3)in float aTone;' +
        'uniform mat4 uVP;uniform float uTop,uOver;out vec3 vW,vN;flat out int vTone;' +
        'void main(){vec3 p=aPos;if(aEdge.x>.5)p.y+=uTop;else if(aTone>2.5&&aTone<3.5)p.y=min(p.y,uTop);p.xz+=aEdge.yz*uOver;' +
        'vW=p;vN=aNrm;vTone=int(aTone+.5);gl_Position=uVP*vec4(p,1.);}',
        '#version 300 es\nprecision highp float;precision highp int;in vec3 vW,vN;flat in int vTone;out vec4 o;' +
        'float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}' +
        'void main(){' +
        'if(vTone==4){float d=length((vW.xz-vec2(' + num(W / 2) + ',' + num(L / 2) + '))/235.);float a=pow(max(0.,1.-d),2.2);o=vec4(vec3(.105,.074,.036)*a+(hash(gl_FragCoord.xy)-.5)/255.*step(.001,a),0.);return;}' +
        'float lit=max(0.,dot(vN,normalize(vec3(-.45,.8,.42))));vec3 c;' +
        'if(vTone==1)c=vec3(.775,.71,.59);' +
        'else if(vTone==3)c=vec3(.70,.64,.53);' +
        'else if(vTone==5)c=vec3(.56,.505,.41)*(.86+.24*lit);' +
        'else if(vTone==2)c=vec3(.165,.137,.112)*(.78+.45*lit);' +
        'else c=vec3(.265,.222,.178)*(.72+.5*lit)*(.86+.14*clamp(vW.y/132.,0.,1.));' +
        'o=vec4(c+(hash(gl_FragCoord.xy)-.5)/255.,1.);}', ['uVP', 'uTop', 'uOver']);

      glowProg = program('#version 300 es\nlayout(location=0)in vec2 a;uniform vec4 uRect;out vec2 q;void main(){q=a;gl_Position=vec4(uRect.xy+a*uRect.zw,0.,1.);}',
        '#version 300 es\nprecision highp float;uniform vec3 uTint;in vec2 q;out vec4 o;void main(){float d=length(q);float a=pow(max(0.,1.-d),2.4);o=vec4(uTint*a,0.);}', ['uRect', 'uTint']);

      gl.useProgram(main.p);
      var alb = [], em = [];
      mats.forEach(function (mm) { alb.push.apply(alb, R.albedo[mm.name] || mm.albedo); em.push.apply(em, R.emit && R.emit[mm.name] || mm.emit); });
      gl.uniform3fv(main.u.uAlb, alb); gl.uniform3fv(main.u.uEm, em);
      gl.uniform1i(main.u.uRug, 1); gl.uniform1i(main.u.uRefl, 2); gl.uniform1i(main.u.uEnv, 3); gl.uniform1i(main.u.uLight, 4);
      gl.uniform1f(main.u.uExp, V.exposure);
      gl.uniform3fv(main.u.uFoot, S.foot); gl.uniform1f(main.u.uStep, 0);
    }

    function buffers() {
      var geo = S.geo;
      var attr = function (i, data, size, type, stride, offset) {
        gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, size, type, false, stride || 0, offset || 0);
      };
      var buffer = function (data, target) { var b = gl.createBuffer(); gl.bindBuffer(target || gl.ARRAY_BUFFER, b); gl.bufferData(target || gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); };
      vao = gl.createVertexArray(); gl.bindVertexArray(vao);
      buffer(geo.pos); attr(0, geo.pos, 3, gl.FLOAT);
      buffer(geo.nrm); attr(1, geo.nrm, 3, gl.FLOAT);
      buffer(geo.uv); attr(2, geo.uv, 2, gl.FLOAT);
      buffer(geo.mat); attr(3, geo.mat, 1, gl.UNSIGNED_BYTE);
      buffer(geo.index, gl.ELEMENT_ARRAY_BUFFER);

      shellVao = gl.createVertexArray(); gl.bindVertexArray(shellVao);
      buffer(S.shell.data);
      attr(0, null, 3, gl.FLOAT, 40, 0); attr(1, null, 3, gl.FLOAT, 40, 12); attr(2, null, 3, gl.FLOAT, 40, 24); attr(3, null, 1, gl.FLOAT, 40, 36);

      quadVao = gl.createVertexArray(); gl.bindVertexArray(quadVao);
      buffer(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1])); attr(0, null, 2, gl.FLOAT);
      gl.bindVertexArray(null);
    }

    function textures() {
      gl.activeTexture(gl.TEXTURE1);
      texRug = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, texRug);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, S.rug);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      var an = gl.getExtension('EXT_texture_filter_anisotropic');
      if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 8);
      /* one pixel of light per vertex, kept byte for byte */
      gl.activeTexture(gl.TEXTURE4);
      var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, S.light);
      gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.BROWSER_DEFAULT_WEBGL);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    }

    function target(w, h) {
      var t = gl.createTexture(), d = gl.createRenderbuffer(), f = gl.createFramebuffer();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
      gl.bindFramebuffer(gl.FRAMEBUFFER, f);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      return { f: f, t: t, d: d, w: w, h: h };
    }

    function size() {
      if (!gl) return;
      var w = box.clientWidth || 1, h = box.clientHeight || 1;
      Wd = w; Ht = h;
      var dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(2600000 / (w * h)));
      var cw = Math.round(w * dpr), ch = Math.round(h * dpr);
      if (cw + 'x' + ch === sized) return;
      sized = cw + 'x' + ch;
      canvas.width = cw; canvas.height = ch;
      ['floor', 'mirror'].forEach(function (k) {
        if (refl[k]) { gl.deleteFramebuffer(refl[k].f); gl.deleteTexture(refl[k].t); gl.deleteRenderbuffer(refl[k].d); }
        gl.activeTexture(gl.TEXTURE2);
        refl[k] = target(Math.max(2, cw >> 1), Math.max(2, ch >> 1));
      });
      if (ready) draw();
    }

    /* ---------------- drawing ---------------- */
    function matrices(c) {
      var back = norm(sub(c.eye, c.at)), right = norm(cross([0, 1, 0], back)), up = cross(back, right), e = c.eye;
      var gap = Math.hypot(Math.max(0, -THICK - e[0], e[0] - W - THICK), Math.max(0, -SLAB - e[1], e[1] - HIGH), Math.max(0, -THICK - e[2], e[2] - L - THICK));
      var near = Math.max(2, gap * .8), far = gap + 700;
      var P = new Float32Array([c.p00, 0, 0, 0, 0, c.p11, 0, 0, -c.sx, -c.sy, (far + near) / (near - far), -1, 0, 0, 2 * far * near / (near - far), 0]);
      var V = new Float32Array([right[0], up[0], back[0], 0, right[1], up[1], back[1], 0, right[2], up[2], back[2], 0, -dot(right, e), -dot(up, e), -dot(back, e), 1]);
      return { vp: times(P, V), right: right, up: up, back: back };
    }
    function part(r) { gl.drawElements(gl.TRIANGLES, r[1], gl.UNSIGNED_INT, r[0] * 4); }
    var wallMatrix = [];
    var KEYS = ['A', 'B', 'C', 'D'];

    /* everything of the room, as seen from `eye`. o.cut: wall heights; o.ceil: how solid the ceiling is */
    function scene(vp, eye, o) {
      var u = main.u, g = S.geo.groups;
      gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniformMatrix4fv(u.uMirror, false, o.mirror || IDENT);
      gl.uniform3fv(u.uEye, eye); gl.uniform1f(u.uPass, o.pass || 0); gl.uniform1f(u.uAlpha, 1);
      gl.uniformMatrix4fv(u.uModel, false, IDENT); gl.uniform1f(u.uCut, 1e4);
      if (!o.noFloor) part(g.floor);
      part(g.furn);
      /* the curtains go down with the window wall (B), the television with its wall (C) */
      var cutB = o.cut ? o.cut[1] : HIGH, cutC = o.cut ? o.cut[2] : HIGH;
      if (cutB > STUB + 1) { gl.uniform1f(u.uCut, cutB >= HIGH ? 1e4 : (cutB - STUB) * HIGH / (HIGH - STUB)); part(g.curtain); }
      gl.uniform1f(u.uCut, cutC >= HIGH ? 1e4 : cutC); part(g.tv);
      KEYS.forEach(function (k, i) {
        var w = WALLS[i];
        gl.uniformMatrix4fv(u.uModel, false, wallMatrix[i]);
        if (o.pass !== 2 && !o.cut && dot(sub(eye, w.o), w.N) <= 0) return;      // nothing between a mirror's eye and the room
        gl.uniform1f(u.uCut, o.cut && o.cut[i] < HIGH ? o.cut[i] : 1e4);
        part(g['wall' + k]);
        if (i === S.R.view.mirror.wall && o.skip !== 'mirror') part(g.mirror);  // the mirror is in this wall's panelling
      });
      gl.uniformMatrix4fv(u.uModel, false, IDENT); gl.uniform1f(u.uCut, 1e4);
      if (o.ceil > .01) {
        var thin = o.ceil < .99;
        if (thin) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.uniform1f(u.uAlpha, o.ceil); }
        part(g.ceil);
        if (thin) { gl.disable(gl.BLEND); gl.depthMask(true); gl.uniform1f(u.uAlpha, 1); }
      }
    }

    var CUBE = [[[1, 0, 0], [0, -1, 0]], [[-1, 0, 0], [0, -1, 0]], [[0, 1, 0], [0, 0, 1]], [[0, -1, 0], [0, 0, -1]], [[0, 0, 1], [0, -1, 0]], [[0, 0, -1], [0, -1, 0]]];
    /* what gold and lacquer reflect: the room itself, seen from its middle */
    function captureEnv() {
      var px = 128, eye = S.R.view.env, depth = gl.createRenderbuffer(), fb = gl.createFramebuffer();
      var blank = gl.createTexture(), i;
      gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_CUBE_MAP, blank);
      for (i = 0; i < 6; i++) gl.texImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X + i, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([100, 80, 60, 255]));
      gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      env = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_CUBE_MAP, env);
      for (i = 0; i < 6; i++) gl.texImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X + i, 0, gl.RGBA, px, px, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.bindRenderbuffer(gl.RENDERBUFFER, depth); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, px, px);
      gl.bindTexture(gl.TEXTURE_CUBE_MAP, blank);                // never read the map being written
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
      gl.viewport(0, 0, px, px); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
      gl.useProgram(main.p); gl.bindVertexArray(vao);
      CUBE.forEach(function (face, n) {
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X + n, env, 0);
        gl.clearColor(.2, .16, .11, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        var f = face[0], up = face[1], back = [-f[0], -f[1], -f[2]], right = cross(up, back), u2 = cross(back, right);
        var P = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, -1.004, -1, 0, 0, -4.008, 0]);
        var V = new Float32Array([right[0], u2[0], back[0], 0, right[1], u2[1], back[1], 0, right[2], u2[2], back[2], 0, -dot(right, eye), -dot(u2, eye), -dot(back, eye), 1]);
        scene(times(P, V), eye, { pass: 2, ceil: 1, cut: [HIGH, HIGH, HIGH, HIGH] });
      });
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.bindTexture(gl.TEXTURE_CUBE_MAP, env);
      gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.generateMipmap(gl.TEXTURE_CUBE_MAP);
      gl.deleteFramebuffer(fb); gl.deleteRenderbuffer(depth); gl.deleteTexture(blank);
    }

    function onScreen(vp, points) {
      return points.some(function (p) {
        var w = vp[3] * p[0] + vp[7] * p[1] + vp[11] * p[2] + vp[15];
        return w > 0 && Math.abs(vp[0] * p[0] + vp[4] * p[1] + vp[8] * p[2] + vp[12]) < w * 1.15 && Math.abs(vp[1] * p[0] + vp[5] * p[1] + vp[9] * p[2] + vp[13]) < w * 1.15;
      });
    }
    function mirrorMatrix(p, n) {
      var a = n[0], b = n[1], c = n[2], d = 2 * dot(p, n);
      return new Float32Array([1 - 2 * a * a, -2 * a * b, -2 * a * c, 0, -2 * a * b, 1 - 2 * b * b, -2 * b * c, 0, -2 * a * c, -2 * b * c, 1 - 2 * c * c, 0, d * a, d * b, d * c, 1]);
    }

    function glows(m, c, ceil) {
      gl.useProgram(glowProg.p); gl.bindVertexArray(quadVao);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false);
      var vp = m.vp, tall = function (i) { return clamp((state.cut[i] - 90) / 40, 0, 1); };
      S.R.view.glows.forEach(function (g) {
        /* each glow goes when what makes it is not there */
        var k = g[4];
        if (g[1] > 100) k *= ceil;                       // downlights and the fan's light
        else if (g[0] > W - 12) k *= tall(1);            // the window, in wall B
        if (k < .005) return;
        var to = norm(sub(c.eye, [g[0], g[1], g[2]])), at = [g[0] + to[0] * 9, g[1] + to[1] * 9, g[2] + to[2] * 9];
        var x = vp[0] * at[0] + vp[4] * at[1] + vp[8] * at[2] + vp[12], y = vp[1] * at[0] + vp[5] * at[1] + vp[9] * at[2] + vp[13];
        var w = vp[3] * at[0] + vp[7] * at[1] + vp[11] * at[2] + vp[15];
        if (w < 12) return;
        gl.uniform4f(glowProg.u.uRect, x / w, y / w, g[3] * c.p00 / w, g[3] * c.p11 / w);
        gl.uniform3f(glowProg.u.uTint, k, k * .78, k * .46);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      });
      gl.disable(gl.BLEND); gl.depthMask(true);
    }

    function shell(m, eye) {
      var parts = S.shell.parts, cut = state.cut, u = shellProg.u;
      var draw1 = function (name, top) {
        gl.uniform1f(u.uTop, top);
        gl.uniform1f(u.uOver, top < HIGH - 40 ? 1.8 : 5.6);    // over the skirting low, the crown high
        gl.drawArrays(gl.TRIANGLES, parts[name][0], parts[name][1]);
      };
      KEYS.forEach(function (k, i) { draw1('wall' + k, cut[i]); });
      draw1('AB', Math.max(cut[0], cut[1])); draw1('AD', Math.max(cut[0], cut[3]));
      draw1('CD', Math.max(cut[2], cut[3])); draw1('BC', Math.max(cut[1], cut[2]));
      draw1('base', 0);
    }

    function draw() {
      if (!gl || gl.isContextLost()) return;
      var c = camera(), m = matrices(c), u = main.u, Mi = S.R.view.mirror, e = c.eye;
      if (!state.cut) state.cut = standing(e, null).map(function (on) { return on ? HIGH : STUB; });
      var inside = e[0] > 0 && e[0] < W && e[2] > 0 && e[2] < L && e[1] < HIGH;
      var ceil = e[0] > -40 && e[0] < W + 40 && e[2] > -40 && e[2] < L + 40 && e[1] < HIGH ? clamp((122 - e[1]) / 34, 0, 1) : 0;
      gl.useProgram(main.p); gl.bindVertexArray(vao);
      gl.uniform1f(u.uStep, inside ? clamp((HIGH - e[1]) / 50, 0, 1) : 0);
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, texRug);
      gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_CUBE_MAP, env);

      /* reflections first: the mirror when it is in view (and its wall is up), then the polished floor */
      var off = dot(sub(e, Mi.p), Mi.n);
      var mirrorSeen = off > Mi.gap && state.cut[Mi.wall] > 30 && onScreen(m.vp, Mi.pts);
      var pass = function (t, mat, eye, opt) {
        gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, null);
        gl.bindFramebuffer(gl.FRAMEBUFFER, t.f); gl.viewport(0, 0, t.w, t.h);
        gl.clearColor(.2, .16, .11, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        opt.mirror = mat; opt.pass = 1;
        scene(m.vp, eye, opt);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, t.t); gl.generateMipmap(gl.TEXTURE_2D);
      };
      if (mirrorSeen) {
        gl.uniform4f(u.uClip, Mi.n[0], Mi.n[1], Mi.n[2], dot(Mi.p, Mi.n));
        pass(refl.mirror, mirrorMatrix(Mi.p, Mi.n), sub(e, [2 * off * Mi.n[0], 2 * off * Mi.n[1], 2 * off * Mi.n[2]]), { skip: 'mirror', ceil: 1 });
        gl.uniform4f(u.uClip, 0, 0, 0, 0);
      }
      pass(refl.floor, new Float32Array([1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]), [e[0], -e[1], e[2]], { noFloor: true, cut: state.cut, ceil: ceil > .5 ? 1 : 0 });

      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(NIGHT[0], NIGHT[1], NIGHT[2], 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.useProgram(shellProg.p); gl.bindVertexArray(shellVao);
      gl.uniformMatrix4fv(shellProg.u.uVP, false, m.vp);
      if (!inside) {                                       // the pool of light under the model
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false);
        gl.drawArrays(gl.TRIANGLES, S.shell.parts.pool[0], S.shell.parts.pool[1]);
        gl.disable(gl.BLEND); gl.depthMask(true);
        shell(m, e);
      }
      gl.useProgram(main.p); gl.bindVertexArray(vao);
      gl.uniform2f(u.uRes, canvas.width, canvas.height);
      gl.uniform1f(u.uBack, inside ? 0 : 1);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, refl.floor.t);
      scene(m.vp, e, { cut: state.cut, ceil: ceil, skip: mirrorSeen ? 'mirror' : null });
      if (mirrorSeen) {
        gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, refl.mirror.t);
        gl.uniformMatrix4fv(u.uModel, false, wallMatrix[Mi.wall]); gl.uniform1f(u.uAlpha, 1);
        gl.uniform1f(u.uCut, state.cut[Mi.wall] < HIGH ? state.cut[Mi.wall] : 1e4);
        part(S.geo.groups.mirror);
      }
      gl.uniform1f(u.uBack, 0);
      glows(m, c, ceil);
      marker(m);
    }

    /* the ring where a walk will end */
    function marker(m) {
      var w = state.walk;
      if (!w || state.mode !== 'in') { ring.classList.remove('on'); return; }
      var p = w.route[w.route.length - 1], v = m.vp;
      var x = v[0] * p[0] + v[4] * .6 + v[8] * p[1] + v[12], y = v[1] * p[0] + v[5] * .6 + v[9] * p[1] + v[13], q = v[3] * p[0] + v[7] * .6 + v[11] * p[1] + v[15];
      if (q < 8 || Math.abs(x) > q || Math.abs(y) > q) { ring.classList.remove('on'); return; }
      ring.style.left = ((x / q + 1) * Wd / 2).toFixed(1) + 'px';
      ring.style.top = ((1 - y / q) * Ht / 2).toFixed(1) + 'px';
      ring.classList.add('on');
    }

    /* ---------------- time ---------------- */
    function advance(ms) {
      var more = false, dt = ms / 1000;
      if (state.move) {
        state.move.t = Math.min(1, state.move.t + ms / 2100);
        if (state.move.t >= 1) { state.mode = state.move.to; state.move = null; arrived(); }
        more = true;
      }
      var z = ZOOMS[state.zoomAt] - state.zoom;
      if (Math.abs(z) > .002) { state.zoom += z * (1 - Math.exp(-dt * 12)); more = true; } else state.zoom = ZOOMS[state.zoomAt];
      var y = state.yawTo - state.yaw;
      if (Math.abs(y) > .001) { state.yaw += y * (calm ? 1 : 1 - Math.exp(-dt * 14)); more = true; } else state.yaw = state.yawTo;
      if (state.mode === 'in' && !state.move) {
        var w = state.walk;
        if (w) {
          w.t = Math.min(1, w.t + ms / w.ms);
          var s = w.t * w.t * (3 - 2 * w.t), at = along(w, s), ahead = along(w, Math.min(1, s + 12 / w.len));
          state.x = at.x; state.z = at.z;
          if (!w.turned && w.t < .82) state.head += wrapAngle(ahead.head - state.head) * (1 - Math.exp(-dt * 5));
          state.tilt += (-.12 - state.tilt) * (1 - Math.exp(-dt * 2));
          if (w.t >= 1) { state.walk = null; settle(); }
          more = true;
        }
        if (state.headTo !== null) {
          var d = wrapAngle(state.headTo - state.head);
          if (Math.abs(d) < .01) { state.head = state.headTo; state.headTo = null; }
          else { state.head += d * (1 - Math.exp(-dt * 5)); more = true; }
        }
        var k = state.keys, go = (k.fwd ? 1 : 0) - (k.back ? 1 : 0), turn = (k.left ? 1 : 0) - (k.right ? 1 : 0), side = (k.sl ? 1 : 0) - (k.sr ? 1 : 0), look = (k.up ? 1 : 0) - (k.down ? 1 : 0);
        if (go || turn || side || look) {
          state.head += turn * dt * 1.7;
          state.tilt = clamp(state.tilt + look * dt * 1.1, -.62, .5);
          if (go) moveBy(46 * dt, state.head + (go < 0 ? PI : 0));
          if (side) moveBy(40 * dt, state.head + side * PI / 2);
          more = true;
        }
      }
      /* walls rise and fall as you go round */
      var want = standing(camera().eye, state.cut && state.cut.map(function (h) { return h > (HIGH + STUB) / 2; }));
      want.forEach(function (on, i) {
        var to = on ? HIGH : STUB;
        if (!state.cut) return;
        var d = to - state.cut[i];
        if (Math.abs(d) < .4 || calm) state.cut[i] = to;
        else { state.cut[i] += d * (1 - Math.exp(-dt * 13)); more = true; }
      });
      return more;
    }
    function step(now) {
      raf = 0;
      if (!ready) return;
      var ms = last ? Math.min(50, now - last) : 16;
      var more = advance(ms);
      draw();
      last = more ? now : 0;
      if (more && seen) paint();
    }
    function paint() { if (!raf && ready) raf = requestAnimationFrame(step); }

    /* ---------------- pointer and keys ---------------- */
    function wire() {
      var down = null, pointers = {}, pinch = 0;
      var where = function (ev) { var r = box.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; };
      canvas.addEventListener('pointerdown', function (ev) {
        if (ev.button > 0) return;
        pointers[ev.pointerId] = [ev.clientX, ev.clientY];
        if (Object.keys(pointers).length > 1) { down = null; pinch = 0; return; }
        down = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, yaw: state.yaw, pitch: state.pitch, head: state.head, tilt: state.tilt, drag: false, scrolls: false, t: ev.timeStamp };
      });
      canvas.addEventListener('pointermove', function (ev) {
        if (pointers[ev.pointerId]) pointers[ev.pointerId] = [ev.clientX, ev.clientY];
        var ids = Object.keys(pointers);
        if (ids.length === 2 && full && state.mode === 'out' && !state.move) {      // two fingers zoom, full screen only
          var a = pointers[ids[0]], b = pointers[ids[1]], gap = Math.hypot(a[0] - b[0], a[1] - b[1]);
          if (!pinch) pinch = gap;
          else if (gap > pinch * 1.25) { zoom(1); pinch = gap; } else if (gap < pinch * .8) { zoom(-1); pinch = gap; }
          return;
        }
        if (!down || ev.pointerId !== down.id || down.scrolls) return;
        var dx = ev.clientX - down.x, dy = ev.clientY - down.y;
        if (!down.drag) {
          if (Math.hypot(dx, dy) < 6) return;
          if (!full && ev.pointerType === 'touch' && Math.abs(dy) > Math.abs(dx)) { down.scrolls = true; return; }
          down.drag = true; used();
          try { canvas.setPointerCapture(ev.pointerId); } catch (e) { /* gone already */ }
          canvas.classList.add('is-drag');
        }
        if (state.move) return;
        if (state.mode === 'out') {
          state.yaw = state.yawTo = down.yaw - dx * 5.2 / Math.max(340, Wd);
          if (full) state.pitch = clamp(down.pitch + dy * 3 / Math.max(400, Ht), 16 * RAD, 72 * RAD);
        } else {
          /* the picture follows the hand */
          state.walk = null; state.headTo = null;
          state.head = down.head + dx * 2.2 / Math.max(340, Wd);
          if (full || ev.pointerType !== 'touch') state.tilt = clamp(down.tilt + dy * 1.4 / Math.max(260, Ht), -.62, .5);
        }
        paint();
      });
      var end = function (ev) {
        delete pointers[ev.pointerId];
        canvas.classList.remove('is-drag');
        if (!down || ev.pointerId !== down.id) return;
        var tap = ev.type === 'pointerup' && !down.drag && !down.scrolls && ev.timeStamp - down.t < 700;
        down = null;
        if (!tap || state.mode !== 'in' || state.move) return;
        var p = where(ev), at = floorAt(p[0], p[1]);
        if (at) { used(); walkTo(at[0], at[1]); }
      };
      canvas.addEventListener('pointerup', end);
      canvas.addEventListener('pointercancel', end);
      canvas.addEventListener('lostpointercapture', function (ev) { if (down && ev.pointerId === down.id) { down = null; canvas.classList.remove('is-drag'); } });
      canvas.addEventListener('pointerleave', function (ev) { if (!canvas.hasPointerCapture(ev.pointerId)) delete pointers[ev.pointerId]; });
      /* the wheel scrolls the page; only in full screen, where there is no page, does it zoom */
      var wheeled = 0;
      canvas.addEventListener('wheel', function (ev) {
        if (!full) return;
        ev.preventDefault();
        if (state.mode !== 'out' || state.move || ev.timeStamp - wheeled < 220 || Math.abs(ev.deltaY) < 4) return;
        wheeled = ev.timeStamp; zoom(ev.deltaY < 0 ? 1 : -1);
      }, { passive: false });

      var WALK = { ArrowUp: 'fwd', w: 'fwd', ArrowDown: 'back', s: 'back', ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right', q: 'sl', e: 'sr', r: 'up', f: 'down' };
      canvas.addEventListener('keydown', function (ev) {
        if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
        var key = ev.key.length === 1 ? ev.key.toLowerCase() : ev.key;
        if (state.mode === 'out' && !state.move) {
          if (key === 'ArrowLeft' || key === 'ArrowRight') { ev.preventDefault(); state.yawTo += (key === 'ArrowLeft' ? -1 : 1) * 15 * RAD; used(); paint(); }
          else if (key === '+' || key === '=') { ev.preventDefault(); zoom(1); }
          else if (key === '-' || key === '_') { ev.preventDefault(); zoom(-1); }
          else if (key === 'Enter' && !ev.repeat) { ev.preventDefault(); stepIn(); }
        } else if (state.mode === 'in' && WALK[key]) {
          ev.preventDefault(); used();
          state.walk = null; state.headTo = null; state.keys[WALK[key]] = true; paint();
        }
      });
      canvas.addEventListener('keyup', function (ev) { var key = ev.key.length === 1 ? ev.key.toLowerCase() : ev.key; if (WALK[key]) delete state.keys[WALK[key]]; });
      canvas.addEventListener('blur', function () { state.keys = {}; });
      canvas.addEventListener('webglcontextlost', function () {
        if (!canvas) return;
        release();
        if (++retries > 2) broken = true;
      });
    }
    box.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Escape') return;
      if (full) { ev.preventDefault(); setFull(false); }
      else if (state.mode === 'in') { ev.preventDefault(); stepOut(); if (canvas) canvas.focus({ preventScroll: true }); }
    });
    document.addEventListener('keydown', function (ev) { if (full && ev.key === 'Escape' && !box.contains(ev.target)) setFull(false); });

    /* full screen is a layer over the page: the same in every browser, and the frame keeps its size */
    function setFull(on) {
      if (on === full) return;
      var held = box.contains(document.activeElement) ? document.activeElement : null;
      full = on;
      (on ? document.body : root).appendChild(box);
      box.classList.toggle('is-full', on);
      document.documentElement.classList.toggle('bv-lock', on);
      fullBtn.setAttribute('aria-label', on ? 'Close full screen' : 'Full screen');
      fullBtn.firstChild.setCorners(on);
      if (on) { box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Gold bedroom, 3D view, full screen'); }
      else { box.removeAttribute('role'); box.removeAttribute('aria-modal'); box.removeAttribute('aria-label'); state.pitch = START.pitch; }
      if (held) held.focus({ preventScroll: true });
      size(); paint();
    }
    box.addEventListener('keydown', function (ev) {          // keep Tab inside the layer
      if (!full || ev.key !== 'Tab') return;
      var list = [canvas].concat(Array.prototype.slice.call(bar.querySelectorAll('button'))).filter(function (b) { return b && !b.hidden; });
      var i = list.indexOf(document.activeElement);
      ev.preventDefault();
      list[(i + (ev.shiftKey ? list.length - 1 : 1)) % list.length].focus();
    });

    /* ---------------- start and stop ---------------- */
    function start() {
      if (busy || ready || broken) return;
      busy = true;
      load(urls).then(function (got) {
        busy = false;
        if (!near && !full) return;
        S = got;
        WALLS = KEYS.map(function (k) { return S.R.WALLS[k]; });
        wallMatrix = WALLS.map(function (w) { return new Float32Array([w.U[0], 0, w.U[2], 0, 0, 1, 0, 0, w.N[0], 0, w.N[2], 0, w.o[0], 0, w.o[2], 1]); });
        canvas = el('canvas'); canvas.tabIndex = 0; canvas.setAttribute('role', 'application');
        gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
        if (!gl) throw new Error('no WebGL2');
        box.insertBefore(canvas, hint);
        programs(); buffers(); textures(); captureEnv();
        wire();
        sized = ''; size();
        ready = true;
        state.cut = null;
        draw();
        bar.hidden = false; labels();
        root.classList.add('is-ready'); box.classList.add('is-ready');
        tip('out');
        paint();
      }).catch(function (e) {
        busy = false; broken = true; release();
        if (window.console) console.warn('gold bedroom: ' + e.message);
      });
    }
    /* give the graphics back; the still picture returns, and so does the first view */
    function release() {
      if (full) setFull(false);
      if (raf) cancelAnimationFrame(raf);
      raf = 0; last = 0; ready = false;
      var had = canvas, g = gl;
      var focused = box.contains(document.activeElement);
      canvas = null; gl = null; refl = {}; sized = '';
      if (had) had.remove();
      if (g && !g.isContextLost()) { var x = g.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); }
      if (focused && document.activeElement) document.activeElement.blur();
      bar.hidden = true; hint.classList.remove('on'); ring.classList.remove('on');
      root.classList.remove('is-ready'); box.classList.remove('is-ready');
      reset(); labels();
    }

    if (window.ResizeObserver) new ResizeObserver(function () { size(); paint(); }).observe(box);
    else window.addEventListener('resize', function () { size(); paint(); });
    new IntersectionObserver(function (hit) {
      near = hit[hit.length - 1].isIntersecting;
      if (near) start();
    }, { rootMargin: '100% 0px' }).observe(root);
    new IntersectionObserver(function (hit) {
      if (!hit[hit.length - 1].isIntersecting && ready && !full) release();
    }, { rootMargin: '260% 0px' }).observe(root);
    new IntersectionObserver(function (hit) {
      seen = hit[hit.length - 1].isIntersecting;
      if (seen) { last = 0; paint(); } else { state.keys = {}; }
    }).observe(root);

    /* for checking from outside */
    root.bedroom = {
      state: function () { return state; }, ready: function () { return ready; }, camera: function () { return camera(); },
      settled: function () { return ready && !raf && !state.move && !state.walk && state.headTo === null; },
      walk: function () { return S && S.walk; }, walkTo: walkTo,
      set: function (o) { for (var k in o) state[k] = o[k]; if (o.yaw !== undefined) state.yawTo = o.yaw; if (o.snap) state.cut = null; labels(); draw(); paint(); }
    };
  }

  function boot() {
    if (!window.WebGL2RenderingContext || !window.IntersectionObserver || !window.Promise) return;
    Array.prototype.forEach.call(document.querySelectorAll('[data-bedroom-gold]'), function (root) {
      if (!root.bedroom && root.querySelector('.bv-box')) Bedroom(root);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
