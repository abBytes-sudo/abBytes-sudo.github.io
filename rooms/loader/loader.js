/* abBytes · Infinite Systems. While a 3D room loads, a little room draws itself (css: loader.css).
   RoomLoader(box, name) gives first(text) for a first load (a trailing "N%" goes under the drawing), swap(text) for a
   look, light or room change (the last picture stays, a little dimmed, with a small pill, but only after 250 ms), and done(). */
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg', seen = false;
  var D = ['M60 80 104 58 60 36 16 58Z', 'M16 58V28L60 6 104 28V58M60 36V6', 'M16 51 60 73 104 51M60 80v-7', 'M75 34 89 41V29L75 22ZM82 37V25'];
  function el(t, c) { var e = document.createElement(t); if (c) e.className = c; return e; }
  window.RoomLoader = function (box, name) {
    var pill = el('div', 'rl'), s = document.createElementNS(NS, 'svg'), p = el('p'), lab = el('span'), pc = el('span', 'rl-n'), veil = el('div', 'rl-veil'), wait = 0, mode = '';
    s.setAttribute('viewBox', '0 0 120 86'); s.setAttribute('aria-hidden', 'true');
    D.forEach(function (d, i) { var q = document.createElementNS(NS, 'path'); q.setAttribute('d', d); q.setAttribute('pathLength', '1'); q.setAttribute('class', 'rl-' + i); s.appendChild(q); });
    pill.setAttribute('role', 'status'); pill.setAttribute('aria-live', 'polite'); pc.setAttribute('aria-hidden', 'true');
    p.appendChild(lab); p.appendChild(pc); pill.appendChild(s); pill.appendChild(p);
    box.appendChild(pill);
    function under() { var h = box.querySelector('.bv-hint'); box.insertBefore(veil, h && h.parentNode === box ? h : pill); }
    var api = {
      first: function (text) {
        if (seen && mode !== 'first') { api.swap(''); return; }
        var m = /^(.*?)\s*(\d+%)?$/.exec(text || '');
        clearTimeout(wait); mode = 'first';
        lab.textContent = m[1]; pc.textContent = m[2] || '';
        pill.className = 'rl on is-first'; veil.className = 'rl-veil';
      },
      swap: function (text) {
        lab.textContent = text || 'Opening the ' + name + '…'; pc.textContent = '';
        if (mode === 'swap') return;
        clearTimeout(wait); mode = 'swap';
        wait = setTimeout(function () { under(); pill.className = 'rl on is-swap'; veil.className = 'rl-veil on'; }, 250);
      },
      done: function () {
        clearTimeout(wait); if (mode) seen = true; mode = '';
        pill.classList.remove('on'); veil.className = 'rl-veil';
      }
    };
    return api;
  };
})();
