// node cap2.js <width> <height> <outdir> [gpu|nogpu|reduce]  (round 3: adds the Prahar tooltip, the Yantra city, and a reduced-motion pass)
// One browser launch, a fixed list of views, closed at the end. Scrolls in steps so scroll-driven reveals fire.
const { chromium } = require('/Users/macbook16/.npm/_npx/e41f203b7505f1fb/node_modules/playwright');
const fs = require('fs');
const [W, H, OUT, MODE = 'gpu'] = process.argv.slice(2);
const B = 'http://127.0.0.1:8140/samples/watch/';
const mobile = +W < 500;
const args = ['--use-mock-keychain', '--password-store=basic'];
if (MODE !== 'nogpu') args.push('--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=metal');
else args.push('--disable-gpu', '--use-angle=swiftshader');
fs.mkdirSync(OUT, { recursive: true });
const SHOTS = [
  ['01-home-hero', 'index.html', { reveal: 0 }],
  ['02-home-explode', 'index.html', { reveal: 0.33 }],
  ['03-home-movement', 'index.html', { reveal: 0.72 }],
  ['04-home-closed', 'index.html', { reveal: 0.995 }],
  ['05-home-ghati', 'index.html', { sel: '#ghati' }],
  ['06-home-collection', 'index.html', { sel: '#col-h', off: -140 }],
  ['07-home-craft', 'index.html', { sel: '.craft-band' }],
  ['08-home-boutiques', 'index.html', { sel: '#bq-h', off: -140 }],
  ['09-home-journal', 'index.html', { sel: '#j-h', off: -140 }],
  ['10-home-footer', 'index.html', { end: true }],
  ['11-watch', 'watch.html?m=nimisha', { wait: 7500 }],
  ['12-collection', 'collection.html', {}],
  ['13-boutiques', 'boutiques.html', {}],
  ['14-checkout', 'checkout.html', { bag: true }],
  ['15-watch-prahar-tip', 'watch.html?m=prahar', { wait: 7500, js: "var q=document.querySelector('.qm'); if (q) q.click();" }],
  ['16-watch-yantra', 'watch.html?m=yantra', { wait: 7500 }],
];
const RM = [['01-home-hero', 'index.html', {}], ['02-home-chapters', 'index.html', { sel: '#revealList', off: -40 }], ['03-home-chapters-b', 'index.html', { sel: '#revealList > li:nth-child(4)', off: -40 }]];
(async () => {
  const b = await chromium.launch({ args });
  try {
    const ctx = await b.newContext({ viewport: { width: +W, height: +H }, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile, reducedMotion: MODE === 'reduce' ? 'reduce' : 'no-preference' });
    const errs = [];
    const ONLY = (process.env.ONLY || '').split(',').filter(Boolean);
    for (const [name, url, o] of (MODE === 'reduce' ? RM : SHOTS).filter((x) => !ONLY.length || ONLY.some((k) => x[0].startsWith(k)))) {
      const p = await ctx.newPage();
      p.on('pageerror', (e) => errs.push(name + ': ' + e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(name + ' console: ' + m.text().slice(0, 160)); });
      if (o.bag) await p.addInitScript(() => { try { localStorage.setItem('ghatika:bag', JSON.stringify([{ id: 'b1', model: 'prahar', dial: 'pichola', metal: 'steel', strap: 'cognac', engraving: '', qty: 1, price: 385000 }])); } catch (e) {} });
      await p.goto(B + url, { waitUntil: 'load' });
      await p.mouse.move(Math.round(+W / 2), Math.round(+H / 2));
      await p.waitForTimeout(o.wait || 1800);
      const target = await p.evaluate((o) => {
        if (o.reveal != null) { const r = document.getElementById('reveal'); return r ? r.offsetTop + (r.offsetHeight - innerHeight) * o.reveal : 0; }
        if (o.sel) { const el = document.querySelector(o.sel); return el ? el.getBoundingClientRect().top + scrollY + (o.off || 0) : 0; }
        if (o.end) return document.documentElement.scrollHeight - innerHeight;
        return 0;
      }, o);
      // step there, so ScrollTrigger and IntersectionObserver reveals fire on the way
      let y = 0; const step = Math.max(200, Math.round(+H * 0.6));
      while (y < target) { y = Math.min(target, y + step); await p.evaluate((y) => window.scrollTo(0, y), y); await p.waitForTimeout(110); }
      await p.waitForTimeout(o.reveal != null ? 2600 : 1600);
      if (o.js) { await p.evaluate(o.js); await p.waitForTimeout(500); }
      await p.screenshot({ path: `${OUT}/${name}.jpg`, type: 'jpeg', quality: 78 });
      await p.close();
    }
    if (errs.length) console.log('ERRORS', errs.slice(0, 8));
    await ctx.close();
  } finally { await b.close(); }
  console.log('done', W);
})();
