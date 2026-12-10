/* Other layouts of the short page's "Rooms and price" section, to compare in place.
   ?rooms=a|b|c|d picks one; with ?rooms in the address a small "Section look" switcher floats on the page.
   Without it the section stays as it is. Everything runs on window.SCOPE (page.js): same rooms, prices, scope and viewer. */
(function () {
  'use strict';
  var w = window, d = document, S = w.SCOPE;
  var sec = d.getElementById('build'); if (!S || !sec) return;
  var q = new URLSearchParams(location.search), has = q.has('rooms');
  var mode = /^[abcde]$/.test(q.get('rooms') || '') ? q.get('rooms') : q.get('rooms') === 'now' ? '' : 'e';   /* E is the default */
  var NAMES = { e: 'E', '': 'Old', a: 'A', b: 'B', c: 'C', d: 'D' };
  var FEATURED = ['Living room, seven looks', 'Bedroom, seven looks', 'Island kitchen with breakfast table', 'Master bathroom', 'Dining room for six', 'Home office'];
  var esc = S.esc, money = S.money;
  var box = d.createElement('div'); box.className = 'alt'; box.setAttribute('data-alt', '');
  var build = sec.querySelector('.build'); build.parentNode.insertBefore(box, build.nextSibling);
  var keep = [sec.querySelector('.lcust'), sec.querySelector('.lx')];         /* the custom-3D line and the extras travel with the layout */
  var keepHome = keep.map(function (e) { return e && { p: e.parentNode, n: e.nextSibling }; });
  var cur = '', pkg = '', ui = { lim: 0 }, chg = '';

  function live() {
    var all = S.rooms(), f = FEATURED.map(function (n) { return all.filter(function (r) { return r.name === n; })[0]; }).filter(Boolean);
    return f.concat(all.filter(function (r) { return f.indexOf(r) < 0; }));
  }
  function nextAdd() { var m = S.count(); return S.sitePrice(m + 1) - S.sitePrice(m); }
  function sub(r) { return r.one ? 'One look now, more coming' : r.lookList.length > 1 ? r.lookList.length + ' looks, day and night' : r.line; }
  function receipt(title) {
    var L = S.last();
    return '<div class="rv-rc"><span class="rv-k">' + (title || 'Your scope') + '</span><ul>' + L.lines.map(function (l) {
      return '<li><span>' + esc(l[0]) + '</span><b>' + (l[2] ? 'from ' : '') + (l[4] || money(l[1])) + '</b></li>'; }).join('') + '</ul>' +
      '<div class="rv-tot"><small>Total, one time</small><b>' + (L.from ? 'from ' : '') + money(L.total) + '</b></div>' +
      '<a class="pill w" href="#enquiry">Send my pick</a></div>';
  }
  function tag(r) { var a = S.sel(r); return a.length > 1 ? 'Configurator · ' + a.length : '1 look'; }
  function thumb(r, attr, extra) {
    return '<button type="button" class="rv-th' + (S.has(r.name) ? ' on' : '') + (extra || '') + '" ' + attr + '="' + esc(r.name) + '"><img src="' + esc(S.still(r)) + '" alt="" loading="lazy" width="700" height="525"><span>' + esc(r.short) + '</span>' + (S.has(r.name) ? '<em class="rv-tag">' + tag(r) + '</em>' : '') + '</button>';
  }

  /* A. one room at a time */
  function A() { var m = showcase('✓ Added · Remove'); return m ? '<div class="rv-a">' + m + receipt() + '</div>' : ''; }
  function showcase(onLabel) {
    var rs = live(); if (!cur || !rs.some(function (r) { return r.name === cur; })) cur = rs[0] && rs[0].name; var r = rs.filter(function (x) { return x.name === cur; })[0]; if (!r) return '';
    var on = S.has(r.name), sel = S.sel(r), k = S.lk(r.name);
    var n = r.lookList.length, full = sel.length > 1, pl = S.perLook(), cap = S.capOf(r.name), xs = S.looksCost(r.name), anim = chg === r.name ? ' chg' : ''; chg = '';
    var looks = n > 1 ? '<div class="rv-mode' + anim + '" role="group" aria-label="How the ' + esc(r.short.toLowerCase()) + ' goes on your site">' +
      '<button type="button" data-a-mode="one" aria-pressed="' + !full + '"><b>Single look</b><span>One look, fixed on your site · included</span></button>' +
      '<button type="button" data-a-mode="full" aria-pressed="' + full + '"><b>Full configurator</b><span>+' + money(cap) + ' · all ' + n + ' looks live</span><i>' + (S.pos(r.name) < 3 ? 'Flat price, rooms 1–3' : 'Flat price from the 4th room') + '</i></button></div>' +
      '<div class="rv-sw' + (full ? ' multi' : '') + '">' + r.lookList.map(function (l, i) {
        return '<button type="button" data-a-look="' + i + '" aria-pressed="' + (sel.indexOf(i) >= 0) + '"><i style="' + S.dot(l) + '"></i>' + esc(l[0]) + '</button>'; }).join('') + '</div>' +
      '<p class="rv-note">' + (full ? 'Your visitors switch between these live. Drop looks you don\u2019t want; below the cap, each extra look is ' + money(pl) + '. <b>' + sel.length + ' looks · +' + money(xs) + '</b>' : 'Pick the one look that goes on your site.') + '</p>' : '';
    return '<div class="rv-main"><div class="rv-big"><img src="' + esc(S.still(r).replace(/-700\.webp/, '-1400.webp')) + '" data-fb="' + esc(r.pic) + '" alt="' + esc(r.short) + '" width="1400" height="1050">' +
      (r.open ? '<button class="pill w s" type="button" data-v3d="' + esc(r.name) + '">View in 3D <i aria-hidden="true">⤢</i></button>' : '') + '</div>' +
      '<div class="rv-head"><div><h3>' + esc(r.short) + '</h3><span>' + esc(sub(r)) + '</span></div>' +
      (on ? '<button class="pill l rv-add on" type="button" data-a-add>' + onLabel + '</button>' : '<button class="pill w rv-add" type="button" data-a-add>Add to your scope · +' + money(nextAdd() + xs) + '</button>') + '</div>' + looks +
      '<div class="rv-strip" data-keep-x="a">' + rs.map(function (x) { return thumb(x, 'data-a-room', x.name === cur ? ' cur' : ''); }).join('') + '</div></div>';
  }
  /* B. packages first */
  var PK = [{ id: 's', name: 'Starter', n: 0, say: 'Your site, no 3D' }, { id: 'g', name: 'Signature', n: 2, say: 'Your site with 2 rooms in 3D', top: 1 }, { id: 'x', name: 'Showcase', n: 4, say: 'Your site with 4 rooms in 3D' }];
  function B() {
    var m = S.count(); if (!pkg) pkg = m === 0 ? 's' : m === 2 ? 'g' : m === 4 ? 'x' : m ? 'own' : '';
    var cards = PK.map(function (p) {
      return '<button type="button" class="rv-pk' + (pkg === p.id ? ' on' : '') + '" data-b-pk="' + p.id + '">' + (p.top ? '<em>Most picked</em>' : '') + '<b>' + p.name + '</b><strong>' + money(S.sitePrice(p.n)) + '</strong><span>' + p.say + '</span><i>' + (pkg === p.id ? '✓ Chosen' : 'Choose') + '</i></button>'; }).join('');
    var p = PK.filter(function (x) { return x.id === pkg; })[0], lim = p ? p.n : 0, own = pkg === 'own';
    var pick = (lim || own) ? '<div class="rv-ch"><p><b>' + (own ? 'Pick any rooms.' : 'Pick your ' + lim + ' rooms.') + '</b> <span>' + m + (own ? ' picked' : ' of ' + lim + ' picked') + ' · tap to swap</span></p><div class="rv-grid">' +
      live().map(function (r) { return thumb(r, 'data-b-room'); }).join('') + '</div></div>' : '';
    return '<div class="rv-b"><div class="rv-pks">' + cards + '</div><p class="rv-own">' + (own ? 'Building your own. ' : '') + '<button type="button" data-b-own>' + (own ? 'Back to the packages' : 'Build your own ›') + '</button> Full configurator +₹3,000 a room, +₹2,000 from the 4th.</p>' + pick +
      '<div class="rv-tb"><span>' + esc(S.last().lines[0][0]) + '</span><b>' + money(S.last().total) + '</b><a class="pill w s" href="#enquiry">Send my pick</a></div></div>';
  }
  /* E. packages, then one room at a time */
  var PE = [{ id: 's', name: 'Starter', say: 'Your site, no 3D', rooms: [] },
    { id: 'g', name: 'Signature', say: 'Living room and bedroom in 3D', rooms: FEATURED.slice(0, 2), top: 1 },
    { id: 'x', name: 'Showcase', say: 'Living room, bedroom, island kitchen and master bathroom in 3D', rooms: FEATURED.slice(0, 4) }];
  function pkOf() {
    var pk = S.rooms().filter(function (r) { return S.has(r.name); }); if (pk.some(function (r) { return S.sel(r).length > 1; })) return 'own';
    var on = pk.map(function (r) { return r.name; }).sort().join('|');
    var p = PE.filter(function (x) { return x.rooms.slice().sort().join('|') === on; })[0]; return p ? p.id : 'own';
  }
  function E() {
    var at = pkOf(), main = showcase('✓ In your scope · Remove'); if (!main) return '';
    var tiles = PE.map(function (p) {
      return '<button type="button" class="rv-pk' + (at === p.id ? ' on' : '') + '" data-e-pk="' + p.id + '" aria-pressed="' + (at === p.id) + '">' + (p.top ? '<em>Most picked</em>' : '') + '<b>' + p.name + '</b><strong>' + money(S.sitePrice(p.rooms.length)) + '</strong><span>' + p.say + '</span></button>'; }).join('') +
      '<button type="button" class="rv-pk own' + (at === 'own' ? ' on' : '') + '" data-e-own aria-pressed="' + (at === 'own') + '"><b>Build your own</b><span>Any rooms, any looks. Pick them below.</span></button>';
    var L = S.last();
    return '<div class="rv-pks e4">' + tiles + '</div><p class="rv-own rv-cfg">Make any room a full configurator: +₹3,000 a room, +₹2,000 from the 4th.</p><div class="rv-a rv-e">' + main + receipt() + '</div>' +
      '<div class="rv-tb rv-stick rv-eb"><span>' + esc(L.lines[0][0]) + (S.count() ? ' · ' + S.count() + ' 3D room' + (S.count() > 1 ? 's' : '') : '') + '</span><b>' + (L.from ? 'from ' : '') + money(L.total) + '</b><a class="pill w s" href="#enquiry">Send my pick</a></div>';
  }
  /* C. the menu */
  function C() {
    var add = nextAdd();
    return '<div class="rv-c"><ul class="rv-ls">' + live().map(function (r) {
      var on = S.has(r.name);
      return '<li class="' + (on ? 'on' : '') + '"><img src="' + esc(S.still(r)) + '" alt="" loading="lazy" width="700" height="525"><div><b>' + esc(r.short) + '</b><span>' + esc(sub(r)) + '</span></div>' +
        (r.open ? '<button class="rv-3d" type="button" data-v3d="' + esc(r.name) + '" aria-label="View the ' + esc(r.short.toLowerCase()) + ' in 3D">3D</button>' : '<i></i>') +
        '<button class="rv-tg" type="button" data-c-room="' + esc(r.name) + '" aria-pressed="' + on + '">' + (on ? '✓ Added' : '+' + money(add)) + '</button></li>'; }).join('') + '</ul>' +
      '<div class="rv-tb rv-stick"><span>' + esc(S.last().lines[0][0]) + '</span><b>' + money(S.last().total) + '</b><a class="pill w s" href="#enquiry">Send my pick</a></div></div>';
  }
  /* D. how many rooms */
  function D() {
    var m = S.count(), L = S.last(), rail = [0, 1, 2, 3, 4, 5, 6].map(function (n) {
      return '<li class="' + (n === Math.min(m, 6) ? 'on' : n < m ? 'past' : '') + '"><i></i><b>' + (n === 6 ? '6+' : n) + '</b><span>' + money(S.sitePrice(n)) + '</span></li>'; }).join('');
    return '<div class="rv-d"><div class="rv-st"><div><span class="rv-k">How many 3D rooms?</span><div class="rv-step"><button type="button" data-dstep="-1" aria-label="One room fewer"' + (m ? '' : ' disabled') + '>−</button><output>' + m + '</output><button type="button" data-dstep="1" aria-label="One room more">+</button></div></div>' +
      '<div class="rv-big2"><small>Total, one time</small><b>' + (L.from ? 'from ' : '') + money(L.total) + '</b><a class="pill w s" href="#enquiry">Send my pick</a></div></div>' +
      '<ol class="rv-rail">' + rail + '</ol><p class="rv-note">' + (m ? 'Your rooms: ' + esc(L.rooms.join(', ')) + '. Tap below to swap.' : 'Add a room and the first one is picked for you. Tap below to choose which.') + '</p>' +
      '<div class="rv-strip" data-keep-x="d">' + live().map(function (r) { return thumb(r, 'data-d-room'); }).join('') + '</div></div>';
  }

  function draw() {
    if (!mode) return;
    var xs = {}; box.querySelectorAll('[data-keep-x]').forEach(function (e) { xs[e.getAttribute('data-keep-x')] = e.scrollLeft; });
    box.innerHTML = '<div class="rv rv-' + mode + '-wrap">' + { a: A, b: B, c: C, d: D, e: E }[mode]() + '</div><div class="rv-keep"></div>';
    var k = box.querySelector('.rv-keep'); keep.forEach(function (e) { if (e) k.appendChild(e); });
    box.querySelectorAll('[data-keep-x]').forEach(function (e) { var x = xs[e.getAttribute('data-keep-x')]; if (x) e.scrollLeft = x; });
  }
  function setMode(m) {
    mode = m; sec.classList.toggle('alt-on', !!m); box.hidden = !m;
    if (!m) { keep.forEach(function (e, i) { var h = keepHome[i]; if (e && h) h.p.insertBefore(e, h.n); }); box.innerHTML = ''; }
    if (has) { var u = new URL(location.href); u.searchParams.set('rooms', m || 'now'); history.replaceState(history.state, '', u); }
    d.querySelectorAll('[data-rv-sw]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-rv-sw') === m ? 'true' : 'false'); });
    draw();
  }

  box.addEventListener('click', function (e) {
    var t = e.target, b;
    if ((b = t.closest('[data-a-room]'))) { cur = b.getAttribute('data-a-room'); draw(); return; }
    if ((b = t.closest('[data-e-pk]'))) { var pe = PE.filter(function (p) { return p.id === b.getAttribute('data-e-pk'); })[0]; if (pe.rooms[0]) cur = pe.rooms[0]; S.rooms().forEach(function (r) { if (pe.rooms.indexOf(r.name) >= 0 && S.sel(r).length > 1) S.setSel(r.name, [S.lk(r.name)]); }); S.setMany(pe.rooms); return; }
    if (t.closest('[data-e-own]')) { var mn = box.querySelector('.rv-main'); if (mn) mn.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    if (t.closest('[data-a-add]')) { S.set(cur, !S.has(cur)); return; }
    if ((b = t.closest('[data-a-mode]'))) { var rr = S.rooms().filter(function (x) { return x.name === cur; })[0]; if (!rr) return; chg = cur;
      if (b.getAttribute('data-a-mode') === 'full') S.setSel(cur, rr.lookList.map(function (l, i) { return i; })); else S.setSel(cur, [S.lk(cur)]); return; }
    if ((b = t.closest('[data-a-look]'))) { var i = +b.getAttribute('data-a-look'), rm = S.rooms().filter(function (x) { return x.name === cur; })[0], a = S.sel(rm).slice();
      if (a.length < 2) { S.setSel(cur, [i]); S.setLook(cur, i); return; }                         /* single look: pick one */
      var at = a.indexOf(i); if (at >= 0) { if (a.length <= 2) { b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); return; } a.splice(at, 1); } else a.push(i);
      S.setSel(cur, a.sort(function (x, y) { return x - y; })); if (at < 0) S.setLook(cur, i); return; }
    if ((b = t.closest('[data-b-pk]'))) {
      pkg = b.getAttribute('data-b-pk'); var n = PK.filter(function (p) { return p.id === pkg; })[0].n;
      var now = live().filter(function (r) { return S.has(r.name); }).map(function (r) { return r.name; });
      var fill = live().map(function (r) { return r.name; }).filter(function (x) { return now.indexOf(x) < 0; });
      S.setMany(now.concat(fill).slice(0, n)); return;
    }
    if (t.closest('[data-b-own]')) { pkg = pkg === 'own' ? '' : 'own'; if (!pkg) { var m = S.count(); pkg = m === 0 ? 's' : m === 2 ? 'g' : m === 4 ? 'x' : 'own'; } draw(); return; }
    if ((b = t.closest('[data-b-room]'))) {
      var nm = b.getAttribute('data-b-room'), lim = (PK.filter(function (p) { return p.id === pkg; })[0] || {}).n;
      if (S.has(nm)) { S.set(nm, false); return; }
      if (lim && S.count() >= lim) {                                  /* a package: swap out the oldest pick */
        var gone = S.last().rooms[0], first = S.rooms().filter(function (r) { return r.short === gone && S.has(r.name); })[0];
        if (first) { var keepN = S.rooms().filter(function (r) { return S.has(r.name) && r !== first; }).map(function (r) { return r.name; }); S.setMany(keepN.concat([nm])); return; }
      }
      S.set(nm, true); return;
    }
    if ((b = t.closest('[data-c-room]'))) { var c = b.getAttribute('data-c-room'); S.set(c, !S.has(c)); return; }
    if ((b = t.closest('[data-dstep]'))) {
      var dir = +b.getAttribute('data-dstep'), pk = S.rooms().filter(function (r) { return S.has(r.name); });
      if (dir > 0) { var nx = live().filter(function (r) { return !S.has(r.name); })[0]; if (nx) S.set(nx.name, true); }
      else if (pk.length) { var lastShort = S.last().rooms[S.last().rooms.length - 1], drop = pk.filter(function (r) { return r.short === lastShort; })[0] || pk[pk.length - 1]; S.set(drop.name, false); }
      return;
    }
    if ((b = t.closest('[data-d-room]'))) { var dn = b.getAttribute('data-d-room'); S.set(dn, !S.has(dn)); }
  });
  d.addEventListener('scope:change', function () { if (mode === 'b') { var m = S.count(), p = PK.filter(function (x) { return x.id === pkg; })[0]; if (p && p.n !== m && pkg !== 'own') pkg = m === 0 ? 's' : m === 2 ? 'g' : m === 4 ? 'x' : 'own'; } draw(); });

  /* C keeps its own total bar; the phone bar steps aside while the list is on screen */
  if ('IntersectionObserver' in w) new IntersectionObserver(function (es) { d.documentElement.classList.toggle('rv-c-in', (mode === 'c' || mode === 'e') && es[0].isIntersecting); }).observe(sec);

  if (has) {
    var sw = d.createElement('div'); sw.className = 'rv-sw-bar'; sw.setAttribute('role', 'group'); sw.setAttribute('aria-label', 'Section look');
    sw.innerHTML = '<span>Section look</span>' + ['e', '', 'a', 'b', 'c', 'd'].map(function (k) { return '<button type="button" data-rv-sw="' + k + '">' + NAMES[k] + '</button>'; }).join('');
    sw.addEventListener('click', function (e) { var b = e.target.closest('[data-rv-sw]'); if (!b) return; setMode(b.getAttribute('data-rv-sw')); sec.scrollIntoView({ block: 'start' }); });
    d.body.appendChild(sw);
  }
  setMode(mode);
})();
