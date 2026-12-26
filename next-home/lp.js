/* Landing pages (services/*, solutions/*): the menus, the package buttons, the 3D embed, the phone bar and the enquiry form.
   The form posts to Web3Forms; assets/track.js sees the successful POST and records enquiry_submit with the page's data-page tag.
   Ad-link values (utm_source, utm_medium, utm_campaign) are kept for the visit and sent with the enquiry. */
(function () {
  var d = document, $ = function (s, r) { return (r || d).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || d).querySelectorAll(s)); };
  var KEY = '32d1d6ab-19cf-4e28-8221-fc94f1af2625', API = 'https://api.web3forms.com/submit', MAIL = 'contact@infinitesystems.store';

  // menus: one open at a time, close on outside tap, Escape or a link
  var menus = $$('details.dd, details.menu');
  menus.forEach(function (m) {
    m.addEventListener('toggle', function () { if (m.open) menus.forEach(function (o) { if (o !== m) o.open = false; }); });
    m.addEventListener('click', function (e) { if (e.target.closest('a')) m.open = false; });
  });
  d.addEventListener('click', function (e) { menus.forEach(function (m) { if (m.open && !m.contains(e.target)) m.open = false; }); });
  d.addEventListener('keydown', function (e) { if (e.key === 'Escape') menus.forEach(function (m) { if (m.open) { m.open = false; $('summary', m).focus(); } }); });

  // ad-link values, kept for the visit
  var UTM = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'], utm = {};
  try {
    var q = new URLSearchParams(location.search), had = false;
    UTM.forEach(function (k) { var v = q.get(k); if (v) { utm[k] = v.slice(0, 120); had = true; } });
    if (had) sessionStorage.setItem('am-utm', JSON.stringify(utm)); else utm = JSON.parse(sessionStorage.getItem('am-utm') || '{}');
  } catch (e) { utm = {}; }

  // the 3D room loads only when asked
  var em = $('#embed'), go = $('#embed-go');
  if (em && go) go.addEventListener('click', function () {
    var f = d.createElement('iframe'); f.src = em.getAttribute('data-src'); f.title = 'A 3D room you can walk through'; f.setAttribute('allow', 'fullscreen');
    em.textContent = ''; em.appendChild(f); f.focus();
  });

  // the phone bar steps aside while the form is on screen
  // and stays hidden until the hero's own buttons have scrolled away
  var bar = $('.mbar'), enq = $('#enquire'), hcta = $('.hero .cta');
  if (bar && 'IntersectionObserver' in window) {
    var inEnq = false, inHero = !!hcta, set = function () { bar.classList.toggle('off', inEnq || inHero); };
    bar.classList.add('off');
    if (enq) new IntersectionObserver(function (es) { inEnq = es[0].isIntersecting; set(); }, { threshold: 0.15 }).observe(enq);
    if (hcta) new IntersectionObserver(function (es) { inHero = es[0].isIntersecting || es[0].boundingClientRect.top > 0; set(); }).observe(hcta);
    set();
  }

  // the form
  var f = $('#lf'); if (!f) return;
  var nm = $('#lf-n'), em2 = $('#lf-e'), ph = $('#lf-p'), msg = $('#lf-m'), err = $('#lf-err'), hint = $('#lf-h'), ok = $('#lf-ok'), send = $('#lf-s'), busy = false;

  // "Ask about Standard" ticks that package in the form
  $$('a[data-pkg]').forEach(function (a) {
    a.addEventListener('click', function () {
      var r = $('input[name="package"][value="' + a.getAttribute('data-pkg') + '"]', f); if (r) r.checked = true;
      setTimeout(function () { nm.focus({ preventScroll: true }); }, 450);
    });
  });

  function mailOk(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v); }
  function phoneOk(v) { return v.replace(/\D/g, '').length >= 8; }
  function bad(el, on) { if (el) el.setAttribute('aria-invalid', on ? 'true' : 'false'); }
  function check() {
    var n = nm.value.trim(), e = em2.value.trim(), p = ph.value.trim(), why = '';
    bad(nm, !n); bad(em2, e && !mailOk(e)); bad(ph, p && !phoneOk(p));
    hint.classList.remove('bad');
    if (!n) why = 'Please add your name.';
    else if (!e && !p) { why = 'Please add an email or a phone number, so I can reply.'; hint.classList.add('bad'); }
    else if (e && !mailOk(e)) why = 'That email address looks incomplete.';
    else if (p && !phoneOk(p)) why = 'That phone number looks too short.';
    return why;
  }
  function payload() {
    var needs = $$('input[name="need"]:checked', f).map(function (i) { return i.value; }), pk = $('input[name="package"]:checked', f), src = $('input[name="source"]', f).value, n = nm.value.trim(), o = {
      access_key: KEY,
      subject: 'New enquiry: ' + (needs.join(' + ') || 'Not sure yet') + (pk ? ' (' + pk.value + ')' : '') + ' from ' + n + ' · ' + src,
      from_name: n + ' via infinitesystems.in',
      name: n, email: em2.value.trim() || undefined, need: needs.join(', ') || 'Not sure yet', source: src,
      message: msg.value.trim() || '(no message)', 'sent from': location.origin + location.pathname
    };
    if (!em2.value.trim()) o['reply by'] = 'Phone or WhatsApp only (no email given)';
    if (ph.value.trim()) o.phone = ph.value.trim();
    var b = $('#lf-b').value.trim(); if (b) o.business = b;
    if (pk) o['package'] = pk.value;
    UTM.forEach(function (k) { if (utm[k]) o[k] = utm[k]; });
    if ($('input[name="botcheck"]', f).checked) o.botcheck = true;
    return o;
  }
  function mailto(o) {
    var body = o.message + '\n\n' + o.name + (o.business ? '\n' + o.business : '') + (o.phone ? '\n' + o.phone : '') + '\nNeed: ' + o.need;
    return 'mailto:' + MAIL + '?subject=' + encodeURIComponent(o.subject.replace(/ · .*$/, '')) + '&body=' + encodeURIComponent(body);
  }
  function fail(o, why) {
    err.textContent = '';
    err.appendChild(d.createTextNode((why || 'That didn’t send.') + ' Your message is still here. '));
    var a = d.createElement('a'); a.href = mailto(o); a.textContent = 'Email it to me instead'; err.appendChild(a);
    err.hidden = false;
  }
  f.addEventListener('submit', function (ev) {
    ev.preventDefault(); if (busy) return;
    var why = check(); err.hidden = true;
    if (why) { err.textContent = why; err.hidden = false; var first = $('[aria-invalid="true"]', f) || (hint.classList.contains('bad') ? em2 : nm); first.focus(); return; }
    var o = payload(); busy = true; f.classList.add('busy'); send.firstChild.textContent = 'Sending…';
    fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(o) })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok && j && j.success !== false, j: j }; }); })
      .then(function (r) {
        busy = false; f.classList.remove('busy'); send.firstChild.textContent = 'Send it';
        if (!r.ok) { fail(o, (r.j && r.j.message) ? 'That didn’t send (' + r.j.message + ').' : ''); return; }
        f.hidden = true; ok.hidden = false; ok.focus();
      }, function () { busy = false; f.classList.remove('busy'); send.firstChild.textContent = 'Send it'; fail(o, 'That didn’t send: the connection dropped.'); });
  });
})();
