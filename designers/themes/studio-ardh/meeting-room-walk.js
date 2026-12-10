/* Where a visitor can stand in the meeting room, and how to get from one place to another.
   The plan of the floor is read off the model itself: anything between shin and head height that
   is furniture or a plant takes up its ground, plus the width of a body around it. */
(function () {
  'use strict';
  var CELL = 2.5, BODY = 7, LOW = 3, HIGH = 66;
  /* no closer to a wall than there is something to see from; the blinds hang well into the room */
  var WALL = 15, BLINDS = 24;
  var SOLID = ['furn', 'detail', 'plant1', 'plant4'];

  function make(geo, room, start) {
    var W = room.W, L = room.L;
    var nx = Math.ceil(W / CELL), nz = Math.ceil(L / CELL), n = nx * nz;
    var hit = new Uint8Array(n);
    var pos = geo.pos, index = geo.index;

    /* every triangle of the solid things, flattened onto the floor */
    SOLID.forEach(function (name) {
      var r = geo.groups[name];
      if (!r) return;
      for (var i = r[0]; i < r[0] + r[1]; i += 3) {
        var a = index[i] * 3, b = index[i + 1] * 3, c = index[i + 2] * 3;
        var y0 = Math.min(pos[a + 1], pos[b + 1], pos[c + 1]), y1 = Math.max(pos[a + 1], pos[b + 1], pos[c + 1]);
        if (y1 < LOW || y0 > HIGH) continue;
        var ax = pos[a], az = pos[a + 2], bx = pos[b], bz = pos[b + 2], cx = pos[c], cz = pos[c + 2];
        var i0 = Math.max(0, Math.floor(Math.min(ax, bx, cx) / CELL)), i1 = Math.min(nx - 1, Math.floor(Math.max(ax, bx, cx) / CELL));
        var j0 = Math.max(0, Math.floor(Math.min(az, bz, cz) / CELL)), j1 = Math.min(nz - 1, Math.floor(Math.max(az, bz, cz) / CELL));
        [[ax, az], [bx, bz], [cx, cz]].forEach(function (p) {
          var u = Math.floor(p[0] / CELL), v = Math.floor(p[1] / CELL);
          if (u >= 0 && v >= 0 && u < nx && v < nz) hit[v * nx + u] = 1;
        });
        var area = (bx - ax) * (cz - az) - (cx - ax) * (bz - az);
        if (Math.abs(area) < 1e-3) continue;
        for (var v = j0; v <= j1; v++) for (var u = i0; u <= i1; u++) {
          var x = (u + .5) * CELL, z = (v + .5) * CELL;
          var w0 = ((bx - x) * (cz - z) - (cx - x) * (bz - z)) / area, w1 = ((cx - x) * (az - z) - (ax - x) * (cz - z)) / area;
          if (w0 >= 0 && w1 >= 0 && w0 + w1 <= 1) hit[v * nx + u] = 1;
        }
      }
    });

    /* widen by a body, and keep off the walls */
    var wall = new Uint8Array(n), reach = Math.ceil(BODY / CELL);
    for (var v = 0; v < nz; v++) for (var u = 0; u < nx; u++) {
      var x = (u + .5) * CELL, z = (v + .5) * CELL;
      if (x < WALL || x > W - BLINDS || z < WALL || z > L - WALL) wall[v * nx + u] = 1;
      if (!hit[v * nx + u]) continue;
      for (var dv = -reach; dv <= reach; dv++) for (var du = -reach; du <= reach; du++) {
        var p = u + du, q = v + dv;
        if (p >= 0 && q >= 0 && p < nx && q < nz && (du * du + dv * dv) * CELL * CELL <= BODY * BODY) wall[q * nx + p] = 1;
      }
    }

    /* only what can be walked to from where the visitor steps in */
    var open = new Uint8Array(n);
    function cellOf(x, z) {
      return Math.max(0, Math.min(nz - 1, Math.floor(z / CELL))) * nx + Math.max(0, Math.min(nx - 1, Math.floor(x / CELL)));
    }
    var first = cellOf(start[0], start[1]), stack = [first];
    if (!wall[first]) open[first] = 1;
    while (stack.length) {
      var c = stack.pop(), cu = c % nx, cv = (c - cu) / nx;
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
        var p = cu + d[0], q = cv + d[1], k = q * nx + p;
        if (p >= 0 && q >= 0 && p < nx && q < nz && !wall[k] && !open[k]) { open[k] = 1; stack.push(k); }
      });
    }
    var centre = function (k) { return [(k % nx + .5) * CELL, (Math.floor(k / nx) + .5) * CELL]; };
    var free = function (x, z) { return x >= 0 && z >= 0 && x < W && z < L && open[cellOf(x, z)] === 1; };

    /* the standable place closest to a point */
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
      for (var s = 0; s <= steps; s++) if (!free(a[0] + (b[0] - a[0]) * s / steps, a[1] + (b[1] - a[1]) * s / steps)) return false;
      return true;
    }
    /* cells beside something cost a little more, so that a walk keeps to the middle of an aisle */
    var tight = new Float32Array(n);
    for (var t = 0; t < n; t++) {
      if (!open[t]) continue;
      var tu = t % nx, tv = (t - tu) / nx, m = 0;
      for (var a2 = -2; a2 <= 2; a2++) for (var b2 = -2; b2 <= 2; b2++) {
        var p2 = tu + a2, q2 = tv + b2;
        if (p2 < 0 || q2 < 0 || p2 >= nx || q2 >= nz || !open[q2 * nx + p2]) m++;
      }
      tight[t] = m / 25;
    }
    /* a route of straight legs from a to b, both standable */
    function path(a, b) {
      a = nearest(a[0], a[1]); b = nearest(b[0], b[1]);
      if (clear(a, b)) return [a, b];
      var from = cellOf(a[0], a[1]), to = cellOf(b[0], b[1]);
      var cost = new Float64Array(n).fill(Infinity), back = new Int32Array(n).fill(-1), heap = [];
      var push = function (f, k) {
        var i = heap.push([f, k]) - 1;
        while (i) { var p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; var s = heap[p]; heap[p] = heap[i]; heap[i] = s; i = p; }
      };
      var pop = function () {
        var top = heap[0], last = heap.pop();
        if (heap.length) {
          heap[0] = last;
          for (var i = 0; ;) {
            var l = 2 * i + 1, r = l + 1, m = i;
            if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
            if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
            if (m === i) break;
            var s = heap[m]; heap[m] = heap[i]; heap[i] = s; i = m;
          }
        }
        return top[1];
      };
      cost[from] = 0; push(0, from);
      var goal = centre(to);
      while (heap.length) {
        var c = pop();
        if (c === to) break;
        var cu = c % nx, cv = (c - cu) / nx;
        for (var du = -1; du <= 1; du++) for (var dv = -1; dv <= 1; dv++) {
          if (!du && !dv) continue;
          var p = cu + du, q = cv + dv, k = q * nx + p;
          if (p < 0 || q < 0 || p >= nx || q >= nz || !open[k]) continue;
          if (du && dv && (!open[cv * nx + p] || !open[q * nx + cu])) continue;
          var g = cost[c] + (du && dv ? 1.4142 : 1) * (1 + 1.5 * tight[k]);
          if (g < cost[k]) {
            cost[k] = g; back[k] = c;
            var at = centre(k);
            push(g + Math.hypot(at[0] - goal[0], at[1] - goal[1]) / CELL, k);
          }
        }
      }
      if (back[to] < 0 && to !== from) return [a, a];
      var cells = [];
      for (var k2 = to; k2 !== -1 && k2 !== from; k2 = back[k2]) cells.push(centre(k2));
      cells.reverse();
      cells.pop(); cells.push(b);
      /* pull the string tight */
      var out = [a], i = 0;
      while (i < cells.length) {
        var j = cells.length - 1;
        while (j > i && !clear(out[out.length - 1], cells[j])) j--;
        out.push(cells[j]); i = j + 1;
      }
      return out;
    }
    return { free: free, nearest: nearest, path: path, nx: nx, nz: nz, cell: CELL, open: open, hit: hit };
  }

  var api = { make: make };
  if (typeof window !== 'undefined') window.MeetingWalk = api;
  if (typeof module !== 'undefined') module.exports = api;
})();
