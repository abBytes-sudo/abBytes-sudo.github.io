/* The opening's room as the meeting room (meeting-room-geo.js, its own bake): RoomGeo's shape for types-room-mr.js.
   The meeting room builds its walls in world space; here every triangle of a wall group, and of the detail, glass and
   blind that sit on a wall, is copied into that wall's own axes (u along, y up, d into the room) so the opening can fold
   it. Each vertex keeps its light sample (lit). Walls in the opening's order: A the shelf wall (z 0), B the windows
   (x W), C the far wall (z L), D the panelled wall with the door (x 0). */
(function (host) {
  'use strict';
  var MG = host.MeetingGeo;
  if (!MG) return;
  var R = MG.ROOM, W = R.W, L = R.L, H = R.H;
  var WALLS = {
    A: { len: W, o: [0, 0, 0], U: [1, 0, 0], N: [0, 0, 1] },
    B: { len: L, o: [W, 0, 0], U: [0, 0, 1], N: [-1, 0, 0] },
    C: { len: W, o: [W, 0, L], U: [-1, 0, 0], N: [0, 0, -1] },
    D: { len: L, o: [0, 0, L], U: [0, 0, -1], N: [1, 0, 0] }
  };
  var OWN = { wallB: 'A', wallW: 'B', wallD: 'C', wallA: 'D' }, NEAR = { detail: 1, glass: 1, blind: 1 };
  var M = {}, k;
  for (k in MG.M) M[k] = MG.M[k];
  ['paint', 'trim', 'wood', 'gold', 'marble', 'black', 'rug', 'drape', 'throw', 'velvet', 'linen', 'mirror', 'screen', 'dark',
   'shade', 'daylight', 'sheer', 'glass', 'cove'].forEach(function (n) { if (!(n in M)) M[n] = -1; });
  function wallOf(c) {                       // the wall a point sits on, if within 10 in of it and clear of the table
    var t = R.table;
    if (c[0] > t.x0 - 6 && c[0] < t.x1 + 6 && c[2] > t.z0 - 6 && c[2] < t.z1 + 6) return null;
    var d = [[c[2], 'A'], [W - c[0], 'B'], [L - c[2], 'C'], [c[0], 'D']].sort(function (a, b) { return a[0] - b[0]; });
    return d[0][0] < 10 ? d[0][1] : null;
  }
  function build() {
    var g = MG.build({}), G = g.groups, idx = g.index, n0 = g.count;
    var out = { wallA: [], wallB: [], wallC: [], wallD: [], floor: [], furn: [], ceil: [] };
    var P = [], N = [], T = [], Mt = [], Lt = [], extra = 0;
    function local(v, w) {                   // a copy of vertex v in wall w's axes
      var p = [g.pos[v * 3], g.pos[v * 3 + 1], g.pos[v * 3 + 2]], n = [g.nrm[v * 3], g.nrm[v * 3 + 1], g.nrm[v * 3 + 2]], F = WALLS[w];
      var q = [p[0] - F.o[0], p[1], p[2] - F.o[2]];
      P.push(q[0] * F.U[0] + q[2] * F.U[2], p[1], q[0] * F.N[0] + q[2] * F.N[2]);
      N.push(n[0] * F.U[0] + n[2] * F.U[2], n[1], n[0] * F.N[0] + n[2] * F.N[2]);
      T.push(g.uv[v * 2], g.uv[v * 2 + 1]); Mt.push(g.mat[v]); Lt.push(g.lit[v * 2], g.lit[v * 2 + 1]);
      return n0 + extra++;
    }
    Object.keys(G).forEach(function (name) {
      var r = G[name];
      for (var i = r[0]; i < r[0] + r[1]; i += 3) {
        var a = idx[i], b = idx[i + 1], c = idx[i + 2], w = OWN[name] || null;
        if (!w && NEAR[name]) {
          var cen = [0, 1, 2].map(function (j) { return (g.pos[a * 3 + j] + g.pos[b * 3 + j] + g.pos[c * 3 + j]) / 3; });
          w = wallOf(cen);
        }
        if (name === 'floor' && (g.pos[a * 3 + 2] + g.pos[b * 3 + 2] + g.pos[c * 3 + 2]) / 3 > L) continue;   // the strip past the far wall
        if (w) out['wall' + w].push(local(a, w), local(b, w), local(c, w));
        else (name === 'floor' ? out.floor : name === 'ceil' ? out.ceil : out.furn).push(a, b, c);
      }
    });
    var count = n0 + extra;
    var pos = new Float32Array(count * 3), nrm = new Float32Array(count * 3), uv = new Float32Array(count * 2), lit = new Float32Array(count * 2), mat = new Uint8Array(count);
    pos.set(g.pos); pos.set(P, n0 * 3); nrm.set(g.nrm); nrm.set(N, n0 * 3); uv.set(g.uv); uv.set(T, n0 * 2); lit.set(g.lit); lit.set(Lt, n0 * 2); mat.set(g.mat); mat.set(Mt, n0);
    var order = ['wallA', 'wallB', 'wallC', 'wallD', 'floor', 'furn', 'ceil'], total = 0, groups = {};
    order.forEach(function (o) { groups[o] = [total, out[o].length]; total += out[o].length; });
    var index = new Uint32Array(total);
    order.forEach(function (o) { index.set(out[o], groups[o][0]); });
    return { count: count, pos: pos, nrm: nrm, uv: uv, mat: mat, lit: lit, index: index, groups: groups };
  }
  host.RoomGeo = { MATS: MG.MATS, M: M, WALLS: WALLS, H: H, build: build };
})(window);
