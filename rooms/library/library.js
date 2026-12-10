(function () {
  var groups = document.getElementById('groups');
  var viewer = document.getElementById('viewer');
  var frame = document.getElementById('v-frame');
  var vName = document.getElementById('v-name');
  var vLooks = document.getElementById('v-looks');
  var vTab = document.getElementById('v-tab');
  var vLoad = document.getElementById('v-load');
  var vLoadPic = document.getElementById('v-load-pic');
  var loadTimer;
  function loaded() { clearTimeout(loadTimer); vLoad.classList.add('out'); setTimeout(function () { vLoad.hidden = true; vLoad.classList.remove('out'); }, 350); }
  frame.addEventListener('load', function () { if (frame.src !== 'about:blank' && !frame.src.endsWith('about:blank')) loaded(); });

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  }
  function withHash(url, hash) { return url.split('#')[0] + '#' + hash; }

  function open(m, hash) {
    var url = hash ? withHash(m.open, hash) : m.open;
    var samePage = viewer.hidden === false && frame.src && frame.src.split('#')[0] === new URL(url, location.href).href.split('#')[0];
    if (!samePage) {
      vLoadPic.src = m.still || '';
      vLoad.hidden = false;
      clearTimeout(loadTimer); loadTimer = setTimeout(loaded, 20000);
    }
    frame.src = url;
    vTab.href = url;
    vName.textContent = m.name;
    vLooks.textContent = '';
    (m.looks || []).forEach(function (l) {
      var b = el('button', 'chip' + (l[1] === hash ? ' on' : ''), l[0]);
      b.type = 'button';
      b.addEventListener('click', function () { open(m, l[1]); });
      vLooks.appendChild(b);
    });
    viewer.hidden = false;
    document.body.style.overflow = 'hidden';
  }
  function close() {
    viewer.hidden = true;
    vLoad.hidden = true; clearTimeout(loadTimer);
    frame.src = 'about:blank';
    document.body.style.overflow = '';
  }
  document.getElementById('v-close').addEventListener('click', close);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !viewer.hidden) close(); });

  var live = 0;
  GROUPS.forEach(function (g) {
    var list = MODELS.filter(function (m) { return m.group === g.id; });
    if (!list.length) return;
    var sec = el('section');
    var h = el('h2', null, g.name);
    var n = list.filter(function (m) { return m.open && m.status !== 'next'; }).length;
    h.appendChild(el('span', null, n + ' to try' + (list.length > n ? ', ' + (list.length - n) + ' coming' : '')));
    sec.appendChild(h);
    var grid = el('div', 'grid');
    list.forEach(function (m) {
      var card = el('article', 'card');
      var can = m.open && m.status !== 'next';
      if (can) live++;
      var pic = el(can ? 'button' : 'div', 'pic' + (m.still ? '' : ' empty'));
      if (m.still) {
        var img = el('img');
        img.src = m.still; img.alt = m.name; img.loading = 'lazy';
        img.addEventListener('error', function () { img.remove(); pic.classList.add('empty'); pic.insertBefore(el('span', null, 'Picture coming'), pic.firstChild); });
        pic.appendChild(img);
      } else {
        pic.appendChild(el('span', null, m.line && m.status !== 'building' ? '' : ''));
      }
      var tagText = { ready: 'Ready', working: 'Being improved', building: 'Being built', next: 'Coming next' }[m.status];
      if (tagText) pic.appendChild(el('span', 'tag ' + (m.status === 'building' ? 'working' : m.status), tagText));
      if (can) {
        pic.type = 'button';
        pic.appendChild(el('span', 'go', 'Try in 3D'));
        pic.addEventListener('click', function () { open(m); });
      }
      card.appendChild(pic);
      var body = el('div', 'body');
      body.appendChild(el('h3', null, m.name));
      if (m.line) body.appendChild(el('p', null, m.line));
      if (can && m.looks) {
        var chips = el('div', 'chips');
        m.looks.forEach(function (l) {
          var c = el('button', 'chip', l[0]);
          c.type = 'button';
          c.addEventListener('click', function () { open(m, l[1]); });
          chips.appendChild(c);
        });
        body.appendChild(chips);
      }
      card.appendChild(body);
      grid.appendChild(card);
    });
    sec.appendChild(grid);
    groups.appendChild(sec);
  });
  document.getElementById('count').textContent = live + ' rooms to try' + (MODELS.length > live ? ', ' + (MODELS.length - live) + ' coming' : '');
})();
