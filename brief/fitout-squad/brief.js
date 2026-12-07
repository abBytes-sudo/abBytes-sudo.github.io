/* ============================================================================
   PRICING — AGREED 4 Dec 2026. These are the real figures.
   Every figure on the page comes from this object and nowhere else.
   The offer is one number for one scope: AED 18,500 all in, or AED 12,500
   for the site alone with the page programme added later.
   ============================================================================ */
var PRICING = {
  confirmed: true,
  currency: 'AED',
  coreSite: 12500,         // the site, deployment, CMS, chatbot, forms, support
  locationBase: 6000,      // the whole page programme, as one item
  perLocationPage: 0,      // not charged per page: the programme is one price
  maxLocationPages: 300,
  perProjectPage: 0,       // project pages are included
  contentAdmin: 0,         // the CMS is included
  seoMonthly: 0,           // no retainer is offered
  seoMinMonths: 0,
  rangeLow: 1,             // the low end of the range is the actual price
  rangeHigh: 1.1,          // the high end allows for scope found on the call
  roundTo: 50,
  /* scope facts */
  corePages: 20,
  blogPosts: 5,
  supportMonths: 6,
  projectPages: { 'None ready yet': 0, '1 to 5': 5, '6 to 20': 20, 'More than 20': 30 },
  weeksCore: [4, 5],
  weeksProgrammeExtra: [3, 3]
};

/* ============================================================================
   CLIENT — who this brief is for. This page is a template. To reuse it for the
   next prospect, change (1) this block, (2) the PRICING block above, (3) the
   lines in calc() below marked OFFER COPY, and (4) every block in index.html
   marked with a "CLIENT" comment. The full checklist is at the top of index.html.
   ============================================================================ */
var CLIENT = {
  name: 'Fitout Squad',     // as it reads in the email subject line
  slug: 'fitout-squad',     // key for answers saved on the visitor's device: unique per prospect, same as the folder name
  zone: 'Dubai time',       // how their time zone reads in the WhatsApp message: "a good time for me, Dubai time"
  utcOffset: 4,             // their hours ahead of UTC. It decides which day counts as "tomorrow" in the call picker
  // Must equal the value="" of the answer in the "How far should the site reach?" question
  // that adds the page programme. If that answer changes in index.html, change it here too.
  programmeAnswer: 'Core site plus a page for each service in each emirate'
};

/* ============================================================================
   LOCAL — the shape of the local-SEO page programme, used only to count and name
   pages on this page. It changes no price. From the deal file's sitemap estimate:
   a page for each service in each emirate, and for the main services in each
   business district.
   ============================================================================ */
var LOCAL = {
  districtServices: 5,                                         // district pages are built for this many of the services
  districts: { 'Dubai': 15, 'Abu Dhabi': 6, 'Sharjah': 4 },    // business districts worth a page, by the value="" of the emirate
  districtsElsewhere: 2,                                       // any other place
  sampleDistrict: 'Business Bay',                              // named in an example when they pick no area of their own
  sampleIn: 'Dubai',                                           // ...and only if this place is among their picks
  titles: { 'Restaurant and café': 'Restaurant and café fit-out' }   // a service whose page title needs more than its answer
};

(function () {
  'use strict';
  /* Yours: the same for every prospect */
  // Web3Forms key, replaced 5 Dec 2026. The old key delivered to the owner's personal address,
  // not to contact.abbytes@gmail.com, so submissions returned 200 and were never seen. This one
  // has contact.abbytes@gmail.com set as a recipient on the form itself. The portfolio's contact
  // form (site/next-home/contact.js) uses the same key: change both together or neither.
  var KEY = '32d1d6ab-19cf-4e28-8221-fc94f1af2625';
  var API = 'https://api.web3forms.com/submit';
  var MAIL = 'contact.abbytes@gmail.com';
  var STORE = 'brief-' + CLIENT.slug;
  var PROGRAMME = CLIENT.programmeAnswer;
  var NONE = 'Skipped';
  var CALL_DAYS = 5;                                              // the call picker offers this many days, starting tomorrow in the client's zone
  var WORDS = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];

  var d = document;
  function $(s, r) { return (r || d).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || d).querySelectorAll(s)); }
  function el(tag, text, cls) { var n = d.createElement(tag); if (text) n.textContent = text; if (cls) n.className = cls; return n; }

  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var stepper = $('#stepper'), qs = $$('.q', stepper), back = $('#q-back'), next = $('#q-next'), skip = $('#q-skip'), qerr = $('#q-err');
  var estimate = $('#estimate'), live = $('#live'), form = $('#send'), done = $('#done');
  var at = 0, timer = null, busy = false, lastLive = '';
  // the brief sends itself once. tried: this page has made its one automatic attempt. sent: what went, and when
  var tried = false, trouble = null, sent = { at: 0, sig: '', rows: [], n: 0 }, when = { day: '' };

  function values(name) { return $$('input[name="' + name + '"]:checked').map(function (i) { return i.value; }); }
  function one(name) { return values(name)[0] || ''; }
  function answered() { return qs.some(function (q) { return $('input:checked', q); }); }

  /* ---- keeping answers on this device, so a closed tab does not lose them ---- */
  function picks() { return $$('input[type=radio]:checked, input[type=checkbox]:checked').filter(function (i) { return i.name !== 'botcheck'; }).map(function (i) { return [i.name, i.value]; }); }
  function sig() { return JSON.stringify(picks()); }
  function save() {
    try {
      var o = { at: at, picks: picks(), text: {}, when: when, sent: sent.at ? sent : null };
      localStorage.setItem(STORE, JSON.stringify(o));
    } catch (e) { /* private window or blocked storage: the page works without it */ }
  }
  function restore() {
    try {
      var o = JSON.parse(localStorage.getItem(STORE) || 'null'); if (!o) return;
      (o.picks || []).forEach(function (p) { $$('input[name="' + p[0] + '"]').forEach(function (i) { if (i.value === p[1]) i.checked = true; }); });
      at = Math.min(Math.max(o.at | 0, 0), qs.length - 1);
      if (o.when) when = { day: String(o.when.day || '') };
      // a brief already sent from this device stays sent: reloading the page must not send it again
      if (o.sent && o.sent.at) sent = { at: +o.sent.at, sig: String(o.sent.sig || ''), rows: o.sent.rows || [], n: o.sent.n | 0 };
    } catch (e) { at = 0; }
  }

  /* ---- the estimate ---- */
  function num(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function ends(total) { var r = PRICING.roundTo; return [Math.round(total * PRICING.rangeLow / r) * r, Math.round(total * PRICING.rangeHigh / r) * r]; }
  function money(n) { return PRICING.currency + ' ' + num(n); }
  function range(total) { var e = ends(total); return money(e[0]) + ' – ' + num(e[1]); }
  function plural(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }

  /* How many local pages the reader's own picks make: services x emirates, plus the main services
     in each business district of those emirates. Counts only; the price does not come from here. */
  function local() {
    var s = values('services'), e = values('emirates');
    var se = s.length * e.length;
    var d = e.reduce(function (n, x) { return n + (LOCAL.districts[x] !== undefined ? LOCAL.districts[x] : LOCAL.districtsElsewhere); }, 0);
    var ds = Math.min(s.length, LOCAL.districtServices), sd = ds * d;
    return { s: s, e: e, se: se, d: d, ds: ds, sd: sd, all: Math.min(se + sd, PRICING.maxLocationPages), capped: se + sd > PRICING.maxLocationPages };
  }
  function pageTitle(service, place) { return (LOCAL.titles[service] || service) + ' in ' + place; }
  /* Question 4 says what the local-SEO answer means with the reader's own numbers and page names. */
  function reach() {
    var L = local(), count = $('#q4-count'), ex = $('#q4-ex');
    $$('[data-n="core"]').forEach(function (n) { n.textContent = PRICING.corePages; });
    if (!count || !ex) return;
    ex.textContent = '';
    // before they have picked, the examples come from the first answers on offer, so the idea is visible from the start
    var S = L.s.length ? L.s : $$('input[name="services"]').map(function (i) { return i.value; });
    var E = L.e.length ? L.e : $$('input[name="emirates"]').map(function (i) { return i.value; });
    count.textContent = '';
    if (!L.se) {
      count.appendChild(d.createTextNode('Being found by people searching in a particular place. The core site, plus a page for each of your services in each emirate and business district you work in. Pick your services and emirates in questions 2 and 3 to see your own number.'));
    } else {
    count.appendChild(d.createTextNode('Being found by people searching in a particular place. The core site, plus '));
    count.appendChild(el('b', 'about ' + num(L.all) + ' pages'));
    count.appendChild(d.createTextNode(': ' + num(L.se) + ' from the ' + plural(L.s.length, 'service') + ' and ' + plural(L.e.length, 'emirate') + ' you just chose' +
      (L.sd ? ', and about ' + num(L.all - L.se) + ' more for the business districts inside ' + (L.e.length === 1 ? 'it' : 'them') + ', which I would recommend covering.' : '.')));
    }
    // three example pages from their own answers: two emirates, then a district
    var areas = values('areas'), names = [], n = S.length, m = E.length;
    names.push(pageTitle(S[0], E[m > 2 ? 2 : m - 1]));
    if (n > 1 || m > 1) names.push(pageTitle(S[n > 1 ? 1 : 0], E[m > 2 ? 1 : 0]));
    var district = areas[0] || (E.indexOf(LOCAL.sampleIn) > -1 ? LOCAL.sampleDistrict : '');
    if (district) names.push(pageTitle(S[n > 2 ? 2 : 0], district.split(' / ')[0]));
    ex.appendChild(el('i', L.se ? 'Pages you would have' : 'Pages like these'));
    names.forEach(function (t) { ex.appendChild(el('b', t)); });
    var q = names[0]; q = /^[A-Z]{2,}/.test(q) ? q : q.charAt(0).toLowerCase() + q.slice(1);
    ex.appendChild(el('u', 'Someone searches “' + q + '”. You have a page that answers exactly that. A firm without one has only its homepage.'));
    ex.hidden = false;
  }

  function calc() {
    var services = values('services'), emirates = values('emirates'), scope = one('scope'), logins = one('logins'), seo = one('seo');
    var programme = scope === PROGRAMME;
    var total = PRICING.coreSite, inc = [], later = [], weeks = PRICING.weeksCore.slice();

    /* OFFER COPY: every quoted line from here to the end of calc() describes what is being sold.
       Read each one against the offer for a new prospect. The answer values tested here
       ('To add projects and posts ourselves', 'Not sure, advise me' and so on) must match index.html. */

    /* The list is in four groups, so it reads as a system and not only a website. Each line is
       [what, the detail under it]; put() files it under its group. Nothing here changes the figure. */
    var site = [], system = [], found = [], launch = [];

    site.push(['A new flagship website', 'About ' + PRICING.corePages + ' pages, built to a 2026 standard and designed for phones first, in the design you choose']);
    site.push(['Every page written for you', 'I write the words; you read them through and correct what only you know']);

    system.push(['An estimate form for your own clients', 'Like the one you just used: taps, not typing, with budget, scope, timing and emirate on every enquiry']);
    system.push(['Every enquiry checked, saved and sent to you', 'Kept in one list your team can see, with a copy to WhatsApp and email']);
    system.push(['An assistant that answers out of hours', 'It answers the common questions, takes the enquiry and saves it as a lead, at any hour']);

    found.push(['SEO built in from the first page', 'Fast pages, plain addresses and every page labelled, so Google can read what you do and where you do it']);
    found.push(['Found by ChatGPT and Gemini, not only by Google', 'More and more people ask ChatGPT or Google Gemini for a fit-out company instead of typing it into a search box, and the assistant browses the web to answer. The site is written, structured and labelled so it can be read and quoted by one, and your company put forward by name. Part of the SEO, at no extra cost']);
    found.push(['Search setup', 'Google Search Console, Business Profile, analytics and Bing, set up and connected']);

    var pp = PRICING.projectPages[one('projects')] || 0;
    if (programme) {
      var pages = Math.min(services.length * emirates.length, PRICING.maxLocationPages);
      total += PRICING.locationBase + pages * PRICING.perLocationPage;
      weeks = [weeks[0] + PRICING.weeksProgrammeExtra[0], weeks[1] + PRICING.weeksProgrammeExtra[1]];
      // the maths, from their own picks: where the number comes from, and why it is worth having
      var L = local(), sitemap = PRICING.corePages + L.all + pp + PRICING.blogPosts;
      // the areas they ticked in question 3 are named as the first of those districts
      var picked = function () {
        var a = values('areas').map(function (x) { return x.split(' / ')[0]; });
        if (!a.length) return '';
        return ', starting with ' + (a.length === 1 ? a[0] : a.length === 2 ? a[0] + ' and ' + a[1] : a[0] + ', ' + a[1] + ' and the ' + (a.length === 3 ? 'other' : 'others') + ' you picked') + (a.length < 3 ? ', which you picked' : '');
      };
      found.push(L.se
        // the ceiling is named either way: the programme is one flat price up to maxLocationPages, so a
        // reader who has ticked one service and one emirate sees how much of it is still unused
        ? [L.capped ? 'Local SEO: ' + num(PRICING.maxLocationPages) + ' pages, one for each search'
            : 'Local SEO: about ' + num(L.all) + ' of up to ' + num(PRICING.maxLocationPages) + ' pages, one for each search',
           'From your answers: ' + plural(L.s.length, 'service') + ' × ' + plural(L.e.length, 'emirate') + ' = ' + num(L.se) + ' pages. ' +
           // the district pages are counted from LOCAL, not from anything the reader chose: the line says so
           (L.sd ? 'From my side: about ' + num(L.all - L.se) + ' more for business districts, ' +
             (L.ds < L.s.length ? L.ds + ' of your services' : L.ds === 1 ? 'your service' : 'your ' + L.ds + ' services') + ' in each of the ' + L.d + ' districts I would cover in ' +
             (L.e.length === 1 ? 'that emirate' : 'those emirates') + picked() + '. That part is my recommendation, and we agree the list on the call' : '') +
           (L.capped ? ' (counted up to ' + num(PRICING.maxLocationPages) + ' pages)' : '') +
           (L.sd ? '. ' : '') + 'With the core site' + (pp ? ', your projects' : '') + ' and the first posts, about ' + num(sitemap) + ' pages in all: ' + PRICING.corePages + ' that a visitor ever clicks through, and the rest so Google and AI assistants have an exact page to answer with' +
           (L.capped ? '.' : '. The programme covers up to ' + num(PRICING.maxLocationPages) + ' of these pages at the one price, so the more of your services and places you want found, the more of it you use.')]
        : ['Local SEO: up to ' + num(PRICING.maxLocationPages) + ' pages, one for each search', 'Choose services and emirates above to count yours']);
      system.push(['A brochure that brings in enquiries', 'Readers leave their details to download it, and it rebuilds itself from the site so it never goes out of date']);
    }
    found.push([plural(PRICING.blogPosts, 'blog post') + ' to start the blog', 'Written for you, on the questions your clients ask before they call']);

    if (pp) {
      total += pp * PRICING.perProjectPage;
      site.push(['Up to ' + pp + ' project pages', 'Photographs, sector, emirate and a short story for each']);
    } else if (one('projects')) {
      site.push(['A projects section ready to fill', 'Add pages as your photographs are ready']);
    }
    var admin = programme || logins === 'To add projects and posts ourselves' || logins === 'To add content and follow up enquiries';
    if (admin && !programme) total += PRICING.contentAdmin;
    // the content screen is listed whenever it costs nothing extra, or the answers have added it
    if (admin || !PRICING.contentAdmin) system.push(['Your own screen for projects and blog posts', 'Add a project or publish a post yourself, with headings and pictures you can edit']);

    launch.push(['Tested the way your clients will use it', 'On real phones as well as desktop, on a slow mobile connection, and with every form sent for real to check it arrives']);
    launch.push(['Deployment: the day it goes live', 'Hosting set up, your domain connected, a security certificate, and your old addresses redirected so no visitor meets a dead link']);
    launch.push(['Handed over properly', 'Every account in your name, and a walk-through of adding a project or a post yourself']);
    launch.push([plural(PRICING.supportMonths, 'month') + ' of support', 'Covers bugs and breakages; new features are quoted separately']);

    function put(group, rows) { rows.forEach(function (r) { inc.push([r[0], r[1], group]); }); }
    put('The site', site); put('The system behind it', system); put('Being found', found); put('Launch and after', launch);

    if (logins === 'To add content and follow up enquiries') later.push(['A team area for following up enquiries', 'Scoped on its own, after I understand how your team works']);
    if (scope === 'A focused core site') later.push(['Local SEO pages for each service and place, and the brochure', 'A second phase you can add after launch']);
    if (scope === 'Not sure, advise me') later.push(['Local SEO: pages for each service and place', 'I will recommend how far to go on the call']);

    return {
      build: range(total),                                                      // the whole range, as it goes in the email
      from: money(ends(total)[0]),                                              // the two ends, as the page sets them: the low end leads
      to: ends(total)[1] > ends(total)[0] ? money(ends(total)[1]) : '',
      monthly: (seo === 'Monthly SEO' && PRICING.seoMonthly) ? range(PRICING.seoMonthly) + ' a month' : '',
      weeks: weeks[0] + ' to ' + weeks[1] + ' weeks',
      inc: inc, later: later, programme: programme
    };
  }

  function list(ul, items) {
    ul.textContent = '';
    items.forEach(function (x) { var li = el('li', x[0]); if (x[1]) li.appendChild(el('small', x[1])); ul.appendChild(li); });
  }
  /* The included list, in its groups: a heading, then that group's lines. */
  function grouped(box, items) {
    box.textContent = '';
    var ul = null, last = null;
    items.forEach(function (x) {
      if (!ul || x[2] !== last) {
        last = x[2];
        var g = el('div', '', 'inc-g');
        if (last) g.appendChild(el('h4', last));
        ul = el('ul', '', 'inc'); g.appendChild(ul); box.appendChild(g);
      }
      var li = el('li', x[0]); if (x[1]) li.appendChild(el('small', x[1])); ul.appendChild(li);
    });
  }
  /* Counts the numbers in a figure from what was showing to the new value. Display only:
     the last frame writes the exact string it was given, and nothing here feeds the payload. */
  var NUMS = /\d[\d,]*/g, runs = 0;
  function tween(node, text) {
    var from = node.textContent, id = ++runs;
    node._run = id;
    var a = from.match(NUMS), b = text.match(NUMS);
    if (reduce || !from || from === text || !a || !b || a.length !== b.length || !window.requestAnimationFrame) { node.textContent = text; return; }
    a = a.map(function (x) { return +x.replace(/,/g, ''); }); b = b.map(function (x) { return +x.replace(/,/g, ''); });
    var t0 = null, D = 420;
    function frame(t) {
      if (node._run !== id) return;
      if (t0 === null) t0 = t;
      var k = Math.min((t - t0) / D, 1), e = 1 - Math.pow(1 - k, 3), i = 0;
      if (k >= 1) { node.textContent = text; return; }
      // each frame is snapped to PRICING.roundTo, so a paused or screenshotted count never shows a figure the estimate could not produce
      node.textContent = text.replace(NUMS, function () { var v = a[i] + (b[i] - a[i]) * e, r = PRICING.roundTo || 1; i++; return num(Math.round(v / r) * r); });
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }
  function render() {
    var c = calc();
    tween($('#est-build'), c.from);
    $('#est-from').hidden = !c.to;            // with no range there is no "from": the figure stands alone
    $('#est-up-w').hidden = !c.to;
    tween($('#est-up'), c.to);
    $('#est-month-w').hidden = !c.monthly;
    $('#est-month').textContent = c.monthly;
    $('#est-month-s').textContent = 'Minimum ' + PRICING.seoMinMonths + ' months';
    $('#est-time').textContent = c.weeks;
    grouped($('#est-inc'), c.inc);
    list($('#est-later'), c.later);
    reach();
    $('#est-later-w').hidden = !c.later.length;
    $('#sample').hidden = PRICING.confirmed;
    live.hidden = !answered();
    $('#live-k').textContent = PRICING.confirmed ? 'Indicative estimate' : 'Sample estimate';
    var v = $('#live-v'), text = (c.to ? 'From ' : '') + c.from + (c.monthly ? ' + SEO' : '');
    tween(v, text);
    if (lastLive && lastLive !== text) { v.classList.remove('bump'); void v.offsetWidth; v.classList.add('bump'); }
    lastLive = text;
    if (window.Blackhole) window.Blackhole.refresh();   // the list above was rebuilt: the black hole measures its letters again
  }

  /* ---- the stepper ---- */
  function toTop(node) {
    var t = node.getBoundingClientRect().top, y = t + pageYOffset - 76;
    if (t < 64) {
      // the reader had scrolled down a long question. The next one starts at its top at once, in the same
      // frame as the change of question, so the card and its buttons are never seen travelling
      try { scrollTo({ top: y, behavior: 'instant' }); } catch (e) { scrollTo(0, y); }
    } else if (t > innerHeight * 0.35) scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
  }
  function show(i, move) {
    clearTimeout(timer);
    at = i;
    qs.forEach(function (q, n) { q.hidden = n !== i; });
    $('#prog-t').textContent = 'Question ' + (i + 1) + ' of ' + qs.length;
    $('#prog-b').style.transform = 'scaleX(' + ((i + 1) / qs.length) + ')';
    back.disabled = i === 0;
    next.textContent = i === qs.length - 1 ? 'See estimate →' : 'Next →';
    qerr.hidden = true;
    if (move) {
      if (!reduce) { qs[i].classList.remove('enter'); void qs[i].offsetWidth; qs[i].classList.add('enter'); }
      $('legend', qs[i]).focus({ preventScroll: true }); toTop(stepper);
    }
    save();
  }
  function forward() {
    if (at < qs.length - 1) { show(at + 1, true); return; }
    estimate.hidden = false;
    finish();
    estimate.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  }
  next.addEventListener('click', function () {
    if (!$('input:checked', qs[at])) {
      qerr.textContent = 'Pick an answer, or tap Skip.';
      qerr.hidden = false; return;
    }
    forward();
  });
  skip.addEventListener('click', forward);
  back.addEventListener('click', function () { if (at > 0) show(at - 1, true); });

  // A tap on a single-choice answer moves on by itself. Keyboard users keep control (their clicks have no detail).
  $$('.q input[type=radio]').forEach(function (input) {
    input.parentNode.addEventListener('click', function (e) {
      if (!e.detail) return;
      clearTimeout(timer);
      var here = at;
      timer = setTimeout(function () { if (at === here) forward(); }, 320);
    });
  });
  $('#all-emirates').addEventListener('click', function () {
    var boxes = $$('input[name="emirates"]'), all = boxes.every(function (b) { return b.checked; });
    boxes.forEach(function (b) { b.checked = !all; });
    changed({ target: boxes[0] });
  });

  /* ---- one height for the card: the tallest question sets it, so nothing under the questions moves ---- */
  var steadying = 0;
  function steady(grow) {
    // grow: an answer changed the wording of a question. The card may get taller for it, never shorter,
    // so it does not twitch while the reader is choosing. A resize measures afresh.
    var max = grow === true ? parseFloat(stepper.style.getPropertyValue('--qh')) || 0 : 0;
    stepper.style.setProperty('--qh', '0px');
    qs.forEach(function (q) { var was = q.hidden; q.hidden = false; max = Math.max(max, q.offsetHeight); q.hidden = was; });
    stepper.style.setProperty('--qh', Math.ceil(max) + 'px');
  }
  function steadySoon(grow) { clearTimeout(steadying); steadying = setTimeout(function () { steady(grow === true); }, 120); }
  window.addEventListener('resize', steadySoon);
  if (d.fonts && d.fonts.ready) d.fonts.ready.then(steadySoon);

  /* ---- reacting to any answer ---- */
  function direction() {
    var v = one('direction'), p = $('#picked');
    p.textContent = '';
    if (!v) return;
    p.appendChild(d.createTextNode((v.indexOf('Not sure') === 0 ? 'Noted: I will suggest one. ' : v + ' it is. ')));
    var a = el('a', 'On to the brief ↓'); a.href = '#brief'; p.appendChild(a);
  }
  /* ---- a day for the call: optional, one tap, written into the WhatsApp message. The time is
     settled in the chat, so this asks for the day only ---- */
  /* The days are the client's days, not the visitor's device's: "tomorrow" is counted in CLIENT.utcOffset,
     so nothing in the past is ever offered, and today never is. Dates are handled as UTC midnights. */
  var DAYN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var MONN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var whenFor = '';
  function zoneToday() { var n = new Date(Date.now() + CLIENT.utcOffset * 3600000); return Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate()); }
  function iso(ms) { return new Date(ms).toISOString().slice(0, 10); }
  function dayWords(day) { var x = new Date(day + 'T00:00:00Z'); return DAYN[x.getUTCDay()] + ' ' + x.getUTCDate() + ' ' + MONN[x.getUTCMonth()]; }
  function chip(row, key, value, label, small, say) {
    var b = el('button'); b.type = 'button'; b.className = 'chip'; b._key = key; b._v = value;
    if (small) b.appendChild(el('small', small));
    b.appendChild(d.createTextNode(label));
    b.setAttribute('aria-label', say);
    b.addEventListener('click', function () { when[key] = when[key] === value ? '' : value; paintWhen(); whatsapp(); save(); });   // a second tap takes it back
    row.appendChild(b);
  }
  function paintWhen() { $$('#when .chip').forEach(function (b) { b.setAttribute('aria-pressed', when[b._key] === b._v ? 'true' : 'false'); }); }
  function buildWhen() {
    var box = $('#when'); if (!box) return;
    var t0 = zoneToday(); if (iso(t0) === whenFor) return;      // built for this day already
    whenFor = iso(t0);
    var rowD = $('#when-d'), days = [], months = [];
    for (var i = 1; i <= CALL_DAYS; i++) days.push(iso(t0 + i * 86400000));
    if (days.indexOf(when.day) < 0) when.day = '';              // a saved day that has passed is dropped
    rowD.textContent = '';
    days.forEach(function (day) {
      var x = new Date(day + 'T00:00:00Z'), m = MONN[x.getUTCMonth()];
      if (months.indexOf(m) < 0) months.push(m);
      chip(rowD, 'day', day, String(x.getUTCDate()), DAYN[x.getUTCDay()].slice(0, 3), dayWords(day));
    });
    $('#when-z').textContent = months.join(' and ');
    paintWhen();
    box.hidden = false;
  }
  // a page left open overnight offers the right days when it is looked at again
  function freshWhen() { if (!d.hidden) { buildWhen(); whatsapp(); } }
  d.addEventListener('visibilitychange', freshWhen);
  window.addEventListener('focus', freshWhen);

  /* The WhatsApp message is in the reader's voice, because it sends from their phone: their firm,
     the design they chose, whether the brief has gone, and the day they picked, counted in their
     own time zone. The message always ends on a colon, because the time is theirs to name. The
     number is read from the link itself, so it is written nowhere in this file. */
  function whatsapp() {
    var dir = one('direction'), D = when.day ? dayWords(when.day) : '';
    var ask = D ? 'Could we do a Google Meet on ' + D + '? A good time for me, ' + CLIENT.zone + ', would be:'
      : 'A good day and time for a Google Meet would be:';
    var text = 'Hi Abhishek, this is ' + CLIENT.name + '. ' + (sent.at ? 'I have sent you my brief.' : 'I have been through the brief and the three designs.') +
      (dir && dir.indexOf('Not sure') !== 0 ? ' The design I like is ' + dir + '.' : '') + ' ' + ask;
    $$('a[data-wa]').forEach(function (a) { a.href = a.href.split('?')[0] + '?text=' + encodeURIComponent(text); });
    var say = $('#wa-say'), chat = 'WhatsApp opens the chat we already have, ';
    if (say) say.textContent = D ? chat + 'asking for ' + D + ': just add a time.'
      : chat + 'with the message ready: just add a day and a time.';
  }
  function changed(e) {
    var t = e.target;
    if (t.name === 'botcheck') return;
    if (t.name === 'direction') direction();
    if ($('input:checked', qs[at])) qerr.hidden = true;
    var places = $$('input[name="emirates"]');
    $('#all-emirates').textContent = places.every(function (b) { return b.checked; }) ? 'Clear all' : 'Select all ' + (WORDS[places.length] || places.length);
    if (answered()) estimate.hidden = false;
    render(); save(); whatsapp(); strip();
    if (t.name === 'services' || t.name === 'emirates' || t.name === 'areas') steadySoon(true);   // question 4's text has changed length
  }
  // An answer marked data-exclusive stands alone in its group ("Not sure", "None of these"):
  // ticking it clears the others, and ticking any other clears it. Works for any checkbox question.
  d.addEventListener('change', function (e) {
    var t = e.target;
    if (t.type !== 'checkbox' || !t.checked || !t.name) return;
    $$('input[type=checkbox][name="' + t.name + '"]').forEach(function (i) {
      if (i !== t && (t.hasAttribute('data-exclusive') || i.hasAttribute('data-exclusive'))) i.checked = false;
    });
  });
  d.addEventListener('change', changed);

  live.addEventListener('click', function (e) {
    e.preventDefault();
    estimate.hidden = false;
    estimate.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  });

  /* ---- sending ---- */
  /* The brief sends itself when the last question is answered: nothing to fill in, nothing to press.
     - Once. finish() sends only if this page has not tried and nothing has gone before; what was sent is
       kept on the device, so going back and forth, or reloading, never sends a second copy.
     - It says so. strip() writes what happened across the top of the ticket, where the reader lands.
     - A change after sending is not sent by itself: the strip offers "Send the update" instead.
     Nothing is required: a brief with a question skipped, or no design chosen, still arrives, and the
     strip lists what was left open. */
  function gaps() {
    var g = [];
    if (!one('direction')) g.push(['A design', function () { $('#directions').scrollIntoView(); $('input[name="direction"]').focus({ preventScroll: true }); }]);
    qs.forEach(function (q, i) {
      if (q.hasAttribute('data-required') && !$('input:checked', q)) g.push([q.getAttribute('data-label'), function () { show(i, true); }]);
    });
    return g;
  }
  function answers() {
    return qs.map(function (q) {
      var key = q.getAttribute('data-key'), v = values(key).join(', ');
      return [q.getAttribute('data-label'), v || NONE];
    });
  }
  function payload(update) {
    var c = calc(), dir = one('direction');
    var o = {
      access_key: KEY,
      subject: CLIENT.name + ' brief' + (update ? ' (updated)' : '') + ': ' + (dir || 'no design chosen yet'),
      from_name: CLIENT.name + ' brief',
      name: CLIENT.name,          // nobody is asked to type who they are: the page was sent to this firm
      'Design direction': dir || 'Not chosen yet'
    };
    answers().forEach(function (a, i) { o[(i + 1 < 10 ? '0' : '') + (i + 1) + '. ' + a[0]] = a[1]; });
    o['Areas that matter'] = values('areas').join(', ') || NONE;
    o['Estimate shown, one-off'] = c.build;
    o['Estimate shown, monthly'] = c.monthly || 'Not included';
    o['Estimate shown, included'] = c.inc.map(function (x) { return x[0]; }).join('; ');
    o['Estimate shown, to talk through'] = c.later.map(function (x) { return x[0]; }).join('; ') || 'Nothing';
    if (!PRICING.confirmed) o['WARNING'] = 'The figures shown were PLACEHOLDERS, not real prices.';
    return o;
  }
  /* What actually goes on the wire. Web3Forms rejected the brief as twenty separate top-level fields
     with HTTP 400, "Could not submit this form for security reasons" (checked against the live page,
     5 Dec 2026); the identical content sent as one `message` is accepted. The structured object above
     is kept as it was, because the receipt, the signature and the mailto fallback are all built from
     it — only the shape that leaves the page is flattened. Do not spread the answers back out. */
  function wire(o) {
    var head = { access_key: 1, subject: 1, from_name: 1, name: 1 };
    return {
      access_key: o.access_key, subject: o.subject, from_name: o.from_name, name: o.name,
      message: Object.keys(o).filter(function (k) { return !head[k]; })
        .map(function (k) { return k + ': ' + o[k]; }).join('\n')
    };
  }
  function stamp(ms) {
    var x = new Date(ms), h = x.getHours(), m = x.getMinutes();
    return x.getDate() + ' ' + MONN[x.getMonth()] + ' at ' + (h % 12 || 12) + ':' + (m < 10 ? '0' : '') + m + (h < 12 ? ' am' : ' pm');
  }
  /* What the strip says. One of: idle (nothing sent), sending, sent, changed (sent, then an answer moved), failed. */
  function strip() {
    var s = busy ? 'sending' : trouble !== null ? 'failed' : !sent.at ? 'idle' : sig() !== sent.sig ? 'changed' : 'sent';
    var T = {
      idle: ['Not sent yet', 'Your brief sends itself when you answer the last question. It comes straight to me and is not shared.', 'Send it now'],
      sending: ['Sending your brief…', '', ''],
      sent: [sent.n > 1 ? 'Your update has been sent.' : 'Your brief has been sent.', 'Nothing else is needed from you. Sent ' + stamp(sent.at) + '.', ''],
      changed: ['You have changed an answer since it was sent.', 'I have the earlier version. Send the update if you want me to have this one.', 'Send the update'],
      failed: ['That did not send.', (trouble ? trouble + ' ' : '') + 'Your answers are still here: try again, or email them to me.', 'Try again']
    }[s];
    form.setAttribute('data-state', s);
    if ($('#st-h').textContent !== T[0]) $('#st-h').textContent = T[0];     // written only when it changes, so it is read out once
    if ($('#st-p').textContent !== T[1]) $('#st-p').textContent = T[1];
    var go = $('#submit'), ed = $('#edit'), open = $('#missing');
    go.hidden = !T[2]; if (T[2]) go.textContent = T[2];
    ed.hidden = s !== 'sent';
    $('#st-acts').hidden = go.hidden && ed.hidden;
    $('#fail').hidden = s !== 'failed';
    open.textContent = '';
    if (s === 'sent') {
      var g = gaps();
      if (g.length) {
        open.appendChild(d.createTextNode('Left open, if you want to add it: '));
        g.forEach(function (x) { var b = el('button', x[0] + ' →'); b.type = 'button'; b.addEventListener('click', x[1]); open.appendChild(b); });
      }
    }
    open.hidden = !open.firstChild;
    done.hidden = !sent.at;
  }
  function receipt() {
    var dl = $('#done-sum'); dl.textContent = '';
    sent.rows.forEach(function (r) { dl.appendChild(el('dt', r[0])); dl.appendChild(el('dd', r[1])); });
  }
  function succeeded(o, was) {
    var rows = [];
    function row(k, v) { if (v && v !== NONE) rows.push([k, v]); }
    row('Design', o['Design direction']);
    Object.keys(o).forEach(function (k) { if (/^\d\d\. /.test(k)) row(k.slice(4), o[k]); });
    row('Estimate shown', o['Estimate shown, one-off'] + (o['Estimate shown, monthly'] === 'Not included' ? '' : ', plus ' + o['Estimate shown, monthly']));
    sent = { at: Date.now(), sig: was, rows: rows, n: sent.n + 1 };
    trouble = null;
    receipt(); save(); whatsapp(); strip();
  }
  function failed(why, o) {
    var box = $('#fail'); box.textContent = '';
    var body = Object.keys(o).filter(function (k) { return ['access_key', 'subject', 'from_name'].indexOf(k) < 0; }).map(function (k) { return k + ': ' + o[k]; }).join('\n');
    var a = el('a', 'Email it instead');
    a.href = 'mailto:' + MAIL + '?subject=' + encodeURIComponent(o.subject) + '&body=' + encodeURIComponent(body.slice(0, 1800));
    box.appendChild(a);
    trouble = why || '';
    strip();
  }
  function send() {
    if (busy) return;                                   // one at a time: a second press while it is going does nothing
    var o = payload(!!sent.at), was = sig();            // was: exactly what is being sent, so a change made while it travels still shows as a change
    tried = true; trouble = null;
    if (form.elements.botcheck.checked) { succeeded(o, was); return; }   // honeypot: a bot. Thank it, send nothing
    busy = true; strip();
    var ctl = window.AbortController ? new AbortController() : null;
    var timeout = setTimeout(function () { if (ctl) ctl.abort(); }, 20000);
    fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(wire(o)), signal: ctl ? ctl.signal : undefined })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok && j && j.success, status: r.status }; }); })
      .then(function (r) {
        clearTimeout(timeout); busy = false;
        if (r.ok) succeeded(o, was);
        else failed(r.status === 429 ? 'Too many tries in a short while.' : '', o);
      })
      .catch(function (err) {
        clearTimeout(timeout); busy = false;
        failed(navigator.onLine === false ? 'You seem to be offline.' : err && err.name === 'AbortError' ? 'It took too long.' : '', o);
      });
  }
  /* The last question has been answered (or passed). The one automatic send: never a second,
     never after a brief has already gone, and never an empty one. */
  function finish() {
    if (!tried && !sent.at && answered()) send();
    else strip();
  }
  form.addEventListener('submit', function (e) { e.preventDefault(); send(); });   // by hand: before the end, an update, or a second try
  $('#edit').addEventListener('click', function () { show(0, true); });
  $('details', done).addEventListener('toggle', function () { $('#call').classList.toggle('unstick', this.open); });

  /* ---- reveal on scroll ---- */
  function reveals() {
    if (reduce || !('IntersectionObserver' in window)) return;
    var nodes = $$('.sec-h, .obs li, .pc, .built-note, .sub, .sys, .tile, .model, .path-w, .device, .dir, .dir-none').filter(function (n) { return n.getBoundingClientRect().top > innerHeight; });
    if (!nodes.length) return;
    function showAll() { nodes.forEach(function (n) { n.classList.add('in'); }); }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -10% 0px' });
    nodes.forEach(function (n) {
      // stagger siblings (the observations, the sample sites, the three designs) by 45ms each, as the portfolio does
      var i = n.parentNode ? Array.prototype.indexOf.call(n.parentNode.children, n) : 0;
      if (/^(LI|A|LABEL)$/.test(n.tagName) || n.classList.contains('dir')) n.style.setProperty('--i', Math.min(i, 3));
      n.classList.add('rv'); io.observe(n);
    });
    setTimeout(showAll, 4000);
  }

  /* ---- the 3D model plays in place. Nothing of it is fetched until the button is pressed:
     it is about 7 MB, and the press is the consent. The button is hidden in the HTML and shown here,
     so without JavaScript the reader gets the still and the new-tab link, and no dead control. ---- */
  (function () {
    var box = $('#model-box'), play = $('#model-play'), go = $('#model-load');
    if (!box || !play || !go) return;
    play.hidden = false;
    go.addEventListener('click', function () {
      var f = d.createElement('iframe');
      f.className = 'model-f';
      f.title = 'Interactive 3D model of a building';
      f.setAttribute('allowfullscreen', '');      // the model's own Fullscreen button needs this
      f.setAttribute('loading', 'lazy');
      f.src = go.getAttribute('data-src');
      box.textContent = '';
      box.appendChild(f);
      f.focus({ preventScroll: true });
    });
  })();

  /* ---- the opening scene: one empty room, fitted out three ways ----
     A wireframe room drawn on a canvas. It opens as loose points and lines (the portfolio's constellation)
     that assemble into the room; the three buttons refit it, the lights come on last, and a drag turns it.
     Nothing here is needed to read or use the page: without JavaScript the stage stays hidden and the
     static constellation shows instead; with reduced motion the room is drawn once and only moves when dragged.
     CLIENT 3b · the three fit-outs are three of this prospect's own services. For another trade,
     change the three buttons in index.html and the three scene functions below. */
  (function () {
    var host = $('.open'), stage = $('#stage'), cv = $('#room');
    if (!host || !stage || !cv || !cv.getContext) return;
    var ctx = cv.getContext('2d'), btns = $$('.refit button', stage);
    var RW = 8, RD = 6, RH = 3, TAU = Math.PI * 2;

    /* A scene is a list of line segments [x1,y1,z1, x2,y2,z2, kind] in metres (x across, y up, z back)
       and a list of lamps [x,y,z, strength]. The shell comes first and is the same in every scene. */
    function scene(build) {
      var a = [], lamps = [], i;
      var g = {
        seg: function (x1, y1, z1, x2, y2, z2, k) { a.push([x1, y1, z1, x2, y2, z2, k || 1]); },
        rect: function (x, z, w, dp, y, k) { var X = x + w, Z = z + dp; g.seg(x, y, z, X, y, z, k); g.seg(X, y, z, X, y, Z, k); g.seg(X, y, Z, x, y, Z, k); g.seg(x, y, Z, x, y, z, k); },
        box: function (x, z, w, dp, y0, y1, k) { g.rect(x, z, w, dp, y0, k); g.rect(x, z, w, dp, y1, k); [[x, z], [x + w, z], [x + w, z + dp], [x, z + dp]].forEach(function (c) { g.seg(c[0], y0, c[1], c[0], y1, c[1], k); }); },
        table: function (x, z, w, dp, y, k) { g.rect(x, z, w, dp, y, k); [[x, z], [x + w, z], [x + w, z + dp], [x, z + dp]].forEach(function (c) { g.seg(c[0], 0, c[1], c[0], y, c[1], k); }); },
        ring: function (cx, cz, r, y, n, k) { for (var j = 0; j < n; j++) { var p = j / n * TAU, q = (j + 1) / n * TAU; g.seg(cx + r * Math.cos(p), y, cz + r * Math.sin(p), cx + r * Math.cos(q), y, cz + r * Math.sin(q), k); } },
        round: function (cx, cz, r, y, k) { g.ring(cx, cz, r, y, 10, k); g.seg(cx, 0, cz, cx, y, cz, k); g.ring(cx, cz, r * .45, 0, 5, k); },
        seat: function (cx, cz, k) { g.ring(cx, cz, .19, .46, 5, k); g.seg(cx, 0, cz, cx, .46, cz, k); },
        lamp: function (x, z, y, r) { g.seg(x, RH, z, x, y, z, 2); g.ring(x, z, r || .2, y, 6, 2); lamps.push([x, y, z, 1]); },
        back: function (x1, x2, y1, y2, k) { g.seg(x1, y1, RD, x2, y1, RD, k); g.seg(x2, y1, RD, x2, y2, RD, k); g.seg(x2, y2, RD, x1, y2, RD, k); g.seg(x1, y2, RD, x1, y1, RD, k); },
        arch: function (x1, x2, y, k) { var r = (x2 - x1) / 2, cx = x1 + r; g.seg(x1, 0, RD, x1, y, RD, k); g.seg(x2, 0, RD, x2, y, RD, k); for (var j = 0; j < 8; j++) { var p = Math.PI * j / 8, q = Math.PI * (j + 1) / 8; g.seg(cx - r * Math.cos(p), y + r * Math.sin(p), RD, cx - r * Math.cos(q), y + r * Math.sin(q), RD, k); } },
        lamps: lamps
      };
      g.rect(0, 0, RW, RD, 0, 6);
      g.seg(0, RH, RD, RW, RH, RD, 6); g.seg(0, 0, RD, 0, RH, RD, 6); g.seg(RW, 0, RD, RW, RH, RD, 6); g.seg(0, RH, 0, 0, RH, RD, 6); g.seg(0, 0, 0, 0, RH, 0, 6);
      for (i = 1; i < RW; i++) g.seg(i, 0, 0, i, 0, RD, 5);
      for (i = 1; i < RD; i++) g.seg(0, 0, i, RW, 0, i, 5);
      var shell = a.length;
      build(g);
      // beyond the shell, order the lines across the room so a refit moves each one a short way
      var rest = a.splice(shell).sort(function (p, q) { return (p[0] + p[3]) + (p[2] + p[5]) * .6 - (q[0] + q[3]) - (q[2] + q[5]) * .6; });
      return { s: a.concat(rest), l: lamps, n0: shell };
    }

    var SCENES = [
      scene(function (g) {                                   // office
        var z;
        g.back(.8, 4.2, 1, 2.4, 3); g.seg(1.93, 1, RD, 1.93, 2.4, RD, 3); g.seg(3.07, 1, RD, 3.07, 2.4, RD, 3);          // window band
        g.seg(5, 0, 3.3, 5, 2.6, 3.3, 3); g.seg(5, 2.6, 3.3, 5, 2.6, RD, 3); g.seg(5, 2.6, 3.3, RW, 2.6, 3.3, 3); g.seg(RW, 0, 3.3, RW, 2.6, 3.3, 3);   // glass meeting room
        g.seg(5, 0, 3.3, 5, 0, RD, 3); g.seg(5, 0, 3.3, RW, 0, 3.3, 3);
        g.seg(5, 0, 4.2, 5, 2.6, 4.2, 3); g.seg(5, 0, 5.1, 5, 2.6, 5.1, 3); g.seg(6, 0, 3.3, 6, 2.6, 3.3, 3); g.seg(7, 0, 3.3, 7, 2.6, 3.3, 3);
        g.table(5.75, 4.15, 1.6, 1, .75, 1);
        g.seat(6.15, 3.8, 1); g.seat(6.95, 3.8, 1); g.seat(6.15, 5.5, 1); g.seat(6.95, 5.5, 1);
        g.lamp(6.55, 4.65, 2, .3);
        g.table(1.2, 1.1, 2.6, 1.5, .74, 1); g.seg(1.2, .74, 1.85, 3.8, .74, 1.85, 1);                                     // a bench of four desks
        g.seg(1.2, 1.16, 1.85, 3.8, 1.16, 1.85, 4); g.seg(1.2, .74, 1.85, 1.2, 1.16, 1.85, 4); g.seg(3.8, .74, 1.85, 3.8, 1.16, 1.85, 4); g.seg(2.5, .74, 1.85, 2.5, 1.16, 1.85, 4);
        g.seat(1.85, .75, 1); g.seat(3.15, .75, 1); g.seat(1.85, 2.95, 1); g.seat(3.15, 2.95, 1);
        g.lamp(1.85, 1.85, 2.1); g.lamp(3.15, 1.85, 2.1);
        g.box(0, 3.7, .45, 1.9, 0, 2.1, 1);                                                                                // storage wall
        for (z = .7; z < 2; z += .7) g.seg(.45, z, 3.7, .45, z, 5.6, 1);
        g.seg(.45, 0, 4.65, .45, 2.1, 4.65, 1);
        g.rect(5.1, .6, 2.4, 1.7, 0, 4);                                                                                   // a rug and a sofa by the door
        g.box(5.45, .85, 1.7, .62, 0, .42, 1); g.seg(5.45, .42, .85, 5.45, .82, .85, 1); g.seg(7.15, .42, .85, 7.15, .82, .85, 1); g.seg(5.45, .82, .85, 7.15, .82, .85, 1);
        g.round(6.3, 1.85, .3, .38, 1);
        g.lamp(6.3, 1.5, 2.2, .24);
      }),
      scene(function (g) {                                   // restaurant and cafe
        var z;
        g.arch(1.1, 2.5, 1.5, 2); g.arch(2.9, 4.3, 1.5, 2);                                                                // two arched niches
        g.seg(1.1, .95, RD, 2.5, .95, RD, 1); g.seg(2.9, .95, RD, 4.3, .95, RD, 1); g.seg(1.1, 1.5, RD, 2.5, 1.5, RD, 1); g.seg(2.9, 1.5, RD, 4.3, 1.5, RD, 1);
        g.box(4.8, 5.4, 2.9, .6, 0, .45, 3);                                                                               // the banquette
        g.seg(4.8, .45, RD, 4.8, 1.1, RD, 3); g.seg(4.8, 1.1, RD, 7.7, 1.1, RD, 3); g.seg(7.7, .45, RD, 7.7, 1.1, RD, 3); g.seg(6.25, .45, RD, 6.25, 1.1, RD, 3);
        g.round(5.5, 4.85, .36, .74, 1); g.round(7, 4.85, .36, .74, 1); g.seat(5.5, 4.2, 1); g.seat(7, 4.2, 1);
        g.lamp(5.5, 4.85, 1.9, .22); g.lamp(7, 4.85, 1.9, .22);
        g.box(.95, 1, .7, 3.4, 0, 1.1, 1);                                                                                 // the bar
        g.seg(0, 1.5, 1, 0, 1.5, 4.4, 1); g.seg(0, 2.05, 1, 0, 2.05, 4.4, 1);
        for (z = 1.3; z < 4.3; z += .42) g.seg(0, 1.5, z, 0, 1.8, z, 4);
        for (z = 1.5; z < 4.2; z += .8) { g.ring(2.05, z, .17, .78, 6, 1); g.seg(2.05, 0, z, 2.05, .78, z, 1); }
        g.lamp(1.3, 1.6, 2.05, .15); g.lamp(1.3, 2.7, 2.05, .15); g.lamp(1.3, 3.8, 2.05, .15);
        g.round(4.2, 1.5, .45, .74, 1); g.seat(3.45, 1.5, 1); g.seat(4.95, 1.5, 1);                                         // tables on the floor
        g.round(6.5, 2.3, .45, .74, 1); g.seat(5.75, 2.3, 1); g.seat(7.25, 2.3, 1);
        g.round(4.1, 3.5, .45, .74, 1); g.seat(4.1, 2.78, 1); g.seat(4.1, 4.22, 1);
        g.lamp(4.2, 1.5, 1.85, .26); g.lamp(6.5, 2.3, 1.85, .26); g.lamp(4.1, 3.5, 1.85, .26);
      }),
      scene(function (g) {                                   // retail
        var x, z;
        [[.6, 3.5], [4.5, 7.4]].forEach(function (b) {                                                                    // wall shelving, two bays
          g.back(b[0], b[1], .15, 2.3, 1);
          g.seg(b[0], .85, RD, b[1], .85, RD, 1); g.seg(b[0], 1.55, RD, b[1], 1.55, RD, 1);
          g.seg((b[0] + b[1]) / 2, .15, RD, (b[0] + b[1]) / 2, 2.3, RD, 1);
          for (x = b[0] + .3; x < b[1] - .1; x += .52) g.seg(x, 1.55, RD, x, 1.86, RD, 2);
        });
        g.back(3.72, 4.28, .2, 2.2, 3);                                                                                    // a mirror between them
        g.seg(.38, 1.72, 1, .38, 1.72, 4.7, 1); g.seg(0, 1.72, 1, .38, 1.72, 1, 1); g.seg(0, 1.72, 4.7, .38, 1.72, 4.7, 1);  // a hanging rail
        for (z = 1.45; z < 4.5; z += .58) { g.seg(.38, 1.72, z, .38, 1.6, z, 4); g.seg(.38, 1.6, z - .16, .38, 1.6, z + .16, 4); g.seg(.38, 1.6, z - .16, .38, .9, z - .16, 4); g.seg(.38, 1.6, z + .16, .38, .9, z + .16, 4); g.seg(.38, .9, z - .16, .38, .9, z + .16, 4); }
        g.box(2.5, 1.9, 1.8, .95, 0, .82, 1); g.box(2.95, 2.15, .9, .45, .82, 1.14, 4);                                     // display tables
        g.box(5, 3, 1.15, 1.15, 0, .45, 1); g.box(5.28, 3.28, .6, .6, .45, 1, 1);
        g.box(6.15, .7, 1.45, .65, 0, 1, 3); g.seg(6.15, 1, .7, 6.15, 1.18, .7, 3); g.seg(6.15, 1.18, .7, 6.7, 1.18, .7, 3); g.seg(6.7, 1.18, .7, 6.7, 1, .7, 3);   // the cash desk
        g.seg(1, 2.86, 2.6, 7, 2.86, 2.6, 2);                                                                              // track lighting
        for (x = 1.6; x < 7; x += 1.3) { g.seg(x, 2.86, 2.6, x, 2.62, 2.72, 2); g.ring(x, 2.72, .1, 2.62, 5, 2); g.lamps.push([x, 2.62, 2.72, .8]); }
      })
    ];

    // every scene the same length, so any one can turn into any other line by line
    var N = Math.max.apply(null, SCENES.map(function (s) { return s.s.length; })), NL = Math.max.apply(null, SCENES.map(function (s) { return s.l.length; }));
    SCENES.forEach(function (sc) {
      var n = sc.s.length, i = 0, p;
      while (sc.s.length < N) { p = sc.s[sc.n0 + (i++ * 7) % (n - sc.n0)]; sc.s.push([p[3], p[4], p[5], p[3], p[4], p[5], p[6]]); }
      while (sc.l.length < NL) { p = sc.l[sc.l.length - 1]; sc.l.push([p[0], p[1], p[2], 0]); }
    });
    // the opening: the same lines, loose, like the portfolio's constellation
    var seed = 7;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    var LOOSE = { s: SCENES[0].s.map(function (s) {
      var x = -5 + rnd() * 18, y = -2 + rnd() * 7.5, z = -4 + rnd() * 14, a = rnd() * TAU, b = (rnd() - .5) * 2, l = .5 + rnd() * 2.2;
      return [x, y, z, x + Math.cos(a) * l, y + b * l * .6, z + Math.sin(a) * l, s[6]];
    }), l: SCENES[0].l.map(function (l) { return [l[0], l[1], l[2], 0]; }) };

    var COL = [null, ['244,241,234', .8, 1.1], ['244,181,86', .98, 1.5], ['75,227,193', .9, 1.3], ['168,153,255', .95, 1.3], ['244,241,234', .1, 1], ['244,241,234', .46, 1.2]];
    var W = 0, H = 0, dpr = 1, sc = 1, ox = 0, oy = 0, cy = 1, sy = 0, cp = Math.cos(.5), sp = Math.sin(.5), F = 30;
    var from = LOOSE, to = SCENES[0], at = 0, t0 = 0, dur = 2600, first = true, auto = !reduce, raf = 0, seen = true;
    var user = 0, hover = 0, hoverT = 0, dragging = false, lastX = 0, born = 0;

    function P(x, y, z) {
      var X = x - RW / 2, Y = y - RH * .42, Z = z - RD / 2;
      var xr = X * cy - Z * sy, zr = X * sy + Z * cy, up = Y * cp + zr * sp, zd = zr * cp - Y * sp, k = F / (F + zd);
      return [ox + xr * sc * k, oy - up * sc * k, zd];
    }
    function ease(t) { return t < 0 ? 0 : t > 1 ? 1 : t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
    function size() {
      var w = cv.clientWidth, h = cv.clientHeight;
      if (!w || !h) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = cv.width = Math.round(w * dpr); H = cv.height = Math.round(h * dpr);
      sc = Math.min(W / 11.6, H / 8.2); ox = W / 2; oy = H / 2 + .1 * sc;
      kick();
    }
    function snapshot(T) {       // where every line and lamp is right now, as a scene of its own
      return { s: to.s.map(function (b, i) { var a = from.s[i], e = ease((T - i / N * .45) / .55), o = []; for (var j = 0; j < 6; j++) o[j] = a[j] + (b[j] - a[j]) * e; o[6] = e < .5 ? a[6] : b[6]; return o; }),
        l: to.l.map(function (b, i) { var a = from.l[i], e = ease(T); return [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e, a[2] + (b[2] - a[2]) * e, a[3] + (b[3] - a[3]) * e]; }) };
    }
    function go(i, now) {
      var T = Math.min(1, ((now || performance.now()) - t0) / dur);
      from = T < 1 ? snapshot(T) : to; to = SCENES[i]; at = i; first = false;
      t0 = reduce ? -1e6 : (now || performance.now()); dur = 1700;
      btns.forEach(function (b, j) { b.setAttribute('aria-pressed', j === i ? 'true' : 'false'); });
      kick();
    }
    function frame(now) {
      raf = 0;
      if (!W) return;
      if (!born) born = t0 = now + (reduce ? -1e6 : 250);
      var T = Math.max(0, Math.min(1, (now - t0) / dur)), i, a, b, e, j, p, q, k, c, al, v = [0, 0, 0, 0, 0, 0];
      hover += (hoverT - hover) * .06;
      var yaw = -.62 + (reduce ? 0 : .15 * Math.sin((now - born) / 4300)) + user + hover;
      cy = Math.cos(yaw); sy = Math.sin(yaw);
      ctx.clearRect(0, 0, W, H);
      var built = first ? ease((T - .55) / .45) : 1, glow = first ? ease((T - .78) / .22) : 1 - .55 * Math.sin(Math.PI * T);

      // the floor: a faint slab, and a pool of violet under it
      p = P(RW / 2, 0, RD / 2);
      c = ctx.createRadialGradient(p[0], p[1] + sc * .4, 0, p[0], p[1] + sc * .4, sc * 6.2);
      c.addColorStop(0, 'rgba(106,61,240,' + (.2 * built) + ')'); c.addColorStop(1, 'rgba(106,61,240,0)');
      ctx.fillStyle = c; ctx.fillRect(0, 0, W, H);
      ctx.beginPath();
      [[0, 0], [RW, 0], [RW, RD], [0, RD]].forEach(function (f, n) { var r = P(f[0], 0, f[1]); if (n) ctx.lineTo(r[0], r[1]); else ctx.moveTo(r[0], r[1]); });
      ctx.closePath(); ctx.fillStyle = 'rgba(244,241,234,' + (.045 * built) + ')'; ctx.fill();
      [[[0, 0, RD], [RW, 0, RD], [RW, RH, RD], [0, RH, RD]], [[0, 0, 0], [0, 0, RD], [0, RH, RD], [0, RH, 0]]].forEach(function (w, m) {
        ctx.beginPath();
        w.forEach(function (f, n) { var r = P(f[0], f[1], f[2]); if (n) ctx.lineTo(r[0], r[1]); else ctx.moveTo(r[0], r[1]); });
        ctx.closePath(); ctx.fillStyle = 'rgba(157,140,255,' + ((m ? .035 : .055) * built) + ')'; ctx.fill();
      });

      // light on the floor under each lamp
      for (i = 0; i < NL; i++) {
        a = from.l[i]; b = to.l[i]; e = ease(T); k = (a[3] + (b[3] - a[3]) * e) * glow;
        if (k < .01) continue;
        p = P(a[0] + (b[0] - a[0]) * e, 0, a[2] + (b[2] - a[2]) * e);
        ctx.save(); ctx.translate(p[0], p[1]); ctx.scale(1, sp + .08);
        c = ctx.createRadialGradient(0, 0, 0, 0, 0, sc * 1.25);
        c.addColorStop(0, 'rgba(244,181,86,' + (.3 * k) + ')'); c.addColorStop(1, 'rgba(244,181,86,0)');
        ctx.fillStyle = c; ctx.beginPath(); ctx.arc(0, 0, sc * 1.25, 0, TAU); ctx.fill(); ctx.restore();
      }

      // the lines
      ctx.lineCap = 'round';
      for (i = 0; i < N; i++) {
        a = from.s[i]; b = to.s[i]; e = ease((T - i / N * .45) / .55);
        for (j = 0; j < 6; j++) v[j] = a[j] + (b[j] - a[j]) * e;
        k = e < .5 ? a[6] : b[6]; c = COL[k];
        p = P(v[0], v[1], v[2]); q = P(v[3], v[4], v[5]);
        al = c[1] * (1 - .5 * Math.max(0, Math.min(1, ((p[2] + q[2]) / 2 + 5.5) / 11)));
        if (a[6] !== b[6]) al *= Math.abs(1 - 2 * e);
        if (first) al *= .45 + .55 * e;
        ctx.strokeStyle = 'rgba(' + c[0] + ',' + al + ')'; ctx.lineWidth = c[2] * dpr;
        ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke();
        if (k !== 5) { ctx.fillStyle = 'rgba(' + c[0] + ',' + Math.min(1, al * (first ? 1.5 - .7 * e : .8)) + ')'; j = (first ? 1.5 - .5 * e : 1) * dpr; ctx.fillRect(p[0] - j, p[1] - j, j * 2, j * 2); }
      }

      // the lamps themselves
      ctx.globalCompositeOperation = 'lighter';
      for (i = 0; i < NL; i++) {
        a = from.l[i]; b = to.l[i]; e = ease(T); k = (a[3] + (b[3] - a[3]) * e) * glow;
        if (k < .01) continue;
        p = P(a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e - .06, a[2] + (b[2] - a[2]) * e);
        c = ctx.createRadialGradient(p[0], p[1], 0, p[0], p[1], sc * .62);
        c.addColorStop(0, 'rgba(255,214,140,' + (.85 * k) + ')'); c.addColorStop(.18, 'rgba(244,181,86,' + (.36 * k) + ')'); c.addColorStop(1, 'rgba(244,181,86,0)');
        ctx.fillStyle = c; ctx.beginPath(); ctx.arc(p[0], p[1], sc * .62, 0, TAU); ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';

      if (auto && !dragging && now - t0 > dur + 6200) go((at + 1) % SCENES.length, now);
      if (!reduce && seen && !d.hidden) raf = requestAnimationFrame(frame);
    }
    function kick() { if (!raf) raf = requestAnimationFrame(frame); }

    btns.forEach(function (b, i) { b.addEventListener('click', function () { auto = false; go(i); }); });
    cv.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button) return;
      dragging = true; lastX = e.clientX;
      try { cv.setPointerCapture(e.pointerId); } catch (x) { /* older Safari */ }
    });
    cv.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      user = Math.max(-1.15, Math.min(1.15, user + (e.clientX - lastX) * .007)); lastX = e.clientX; kick();
    });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (n) { cv.addEventListener(n, function () { dragging = false; }); });
    if (!reduce) host.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse' && !dragging) hoverT = (e.clientX / innerWidth - .5) * .46; });
    d.addEventListener('visibilitychange', function () { if (!d.hidden) kick(); });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { seen = es[0].isIntersecting; if (seen) kick(); }).observe(cv);
    if ('ResizeObserver' in window) new ResizeObserver(size).observe(cv); else window.addEventListener('resize', size);

    stage.hidden = false; host.classList.add('staged');
    size();
  })();

  /* ---- the three phones only scroll their screens while they are on screen ---- */
  (function () {
    var box = $('#dirs');
    if (!box || reduce || !('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { e.target.classList.toggle('on', e.isIntersecting); }); }, { rootMargin: '80px 0px' });
    box.classList.add('io');
    $$('.dir', box).forEach(function (n) { io.observe(n); });
  })();

  /* ---- the top bar is clear over the opening and solid once the page has moved ---- */
  var bar = $('#top');
  function barState() { if (bar) bar.classList.toggle('clear', (window.pageYOffset || 0) <= 24); }
  window.addEventListener('scroll', barState, { passive: true });
  barState();

  /* ---- start ---- */
  restore();
  stepper.hidden = false;
  show(at, false);
  direction();
  render();
  buildWhen();
  whatsapp();
  receipt();
  strip();
  steady();
  if (answered()) estimate.hidden = false;
  reveals();
})();
