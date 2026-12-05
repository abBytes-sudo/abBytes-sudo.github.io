// node func.js gpu|nogpu: functional checks, one browser per call.
//  gpu:   (a) wind by dragging the crown with a finger at 375 (CDP touch events), loupe mid-drag, page must not scroll
//         (b) the launcher tucks while scrolling down at 375 and comes back after a pause
//         (c) the concierge nudge at 1440: shows once on a key page, hides by itself after 8 s, never again on reload
//  nogpu: (d) the configurator's stacked stills follow dial, metal and strap choices; flip shows the caseback; zoom scales
const { chromium } = require('/Users/macbook16/.npm/_npx/e41f203b7505f1fb/node_modules/playwright');
const MODE = process.argv[2] || 'gpu';
const B = 'http://127.0.0.1:8140/samples/watch/';
const OUT = __dirname + '/../hero';
const log = (...a) => console.log(...a);
(async () => {
  const args = ['--use-mock-keychain', '--password-store=basic'].concat(MODE === 'gpu' ? ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=metal'] : ['--disable-gpu', '--use-angle=swiftshader']);
  const b = await chromium.launch({ args });
  try {
    if (MODE === 'gpu') {
      // (a) touch winding at 375
      let ctx = await b.newContext({ viewport: { width: 375, height: 812 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
      let p = await ctx.newPage(); p.on('pageerror', (e) => log('pageerror', e.message));
      const cdp = await ctx.newCDPSession(p);
      await p.goto(B + 'index.html', { waitUntil: 'load' });
      await p.evaluate(() => scrollTo(0, 8)); await p.waitForTimeout(100); await p.evaluate(() => scrollTo(0, 0)); // a scroll boots the 3D on phones
      await p.waitForFunction(() => document.getElementById('stage').classList.contains('live') && document.getElementById('crownHit').dataset.placed, null, { timeout: 60000 });
      await p.waitForTimeout(600);
      const ch = await p.locator('#crownHit').boundingBox(), x = ch.x + ch.width / 2, y = ch.y + ch.height / 2;
      const before = await p.evaluate(() => [document.getElementById('prVal').textContent, scrollY]);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
      for (let i = 1; i <= 16; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y - i * 10 }] }); await p.waitForTimeout(25); }
      await p.screenshot({ path: OUT + '/touch-wind-375.jpg', type: 'jpeg', quality: 82 });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await p.waitForTimeout(300);
      const after = await p.evaluate(() => [document.getElementById('prVal').textContent, scrollY, document.getElementById('crownHit').getAttribute('aria-valuetext')]);
      log('(a) touch crown drag at 375: before', JSON.stringify(before), 'after', JSON.stringify(after));
      // (b) the launcher tucks while scrolling down, returns after a pause
      for (let yy = 60; yy <= 900; yy += 60) { await p.evaluate((v) => scrollTo(0, v), yy); await p.waitForTimeout(40); }
      const tucked = await p.evaluate(() => document.body.classList.contains('cg-tuck'));
      await p.waitForTimeout(1400);
      const back = await p.evaluate(() => document.body.classList.contains('cg-tuck'));
      log('(b) launcher tucked while scrolling:', tucked, '· back after a pause:', !back);
      await ctx.close();
      // (c) the nudge at 1440
      ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
      p = await ctx.newPage(); p.on('pageerror', (e) => log('pageerror', e.message));
      await p.goto(B + 'index.html', { waitUntil: 'load' });
      const state = () => p.evaluate(() => { const n = document.querySelector('.cg-nudge'); return { shown: !!n && !n.hidden && document.querySelector('.cg').classList.contains('cg-nudging'), text: n ? n.textContent.trim().slice(0, 70) : '', seen: localStorage.getItem('cg-nudge-watch') }; });
      await p.waitForTimeout(21500); const s1 = await state();
      await p.waitForTimeout(9000); const s2 = await state();
      await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(22000); const s3 = await state();
      log('(c) nudge at 21 s:', JSON.stringify(s1), '| 9 s later:', JSON.stringify(s2), '| after reload + 22 s:', JSON.stringify(s3));
      await ctx.close();
    } else {
      // (d) the configurator without a graphics card
      const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
      const p = await ctx.newPage(); p.on('pageerror', (e) => log('pageerror', e.message));
      await p.goto(B + 'watch.html?m=prahar', { waitUntil: 'load' });
      await p.mouse.move(400, 400); // boots (stills here)
      await p.waitForFunction(() => document.querySelector('.layers') && document.getElementById('stage').classList.contains('live'), null, { timeout: 30000 });
      const layers = () => p.evaluate(() => [...document.querySelectorAll('.layers .ly')].map((i) => (i.hidden ? '-' : (i.getAttribute('src') || '').split('/').pop() + (i.naturalWidth ? '' : ' (not loaded)'))).join(' | ') + ' · ' + document.querySelector('.layers').getAttribute('aria-label') + ' · z=' + (document.querySelector('.layers').style.getPropertyValue('--z') || '1'));
      log('(d) start:', await layers(), '· label:', await p.textContent('#cLbl'), '· modes:', await p.evaluate(() => [...document.querySelectorAll('.modes button')].filter((x) => getComputedStyle(x).display !== 'none').map((x) => x.textContent).join('/')));
      await p.click('#o-dial button[data-v="ivory"]'); await p.waitForTimeout(900); log('    dial ivory:', await layers());
      await p.click('#o-metal button[data-v="rose"]'); await p.waitForTimeout(900); log('    case rose:', await layers(), '· bracelet disabled:', await p.isDisabled('#o-strap button[data-v="bracelet"]'));
      await p.click('#o-strap button[data-v="sand"]'); await p.waitForTimeout(900); log('    strap sand:', await layers());
      await p.click('#flip'); await p.waitForTimeout(900); log('    flipped:', await layers(), '· engr note:', await p.textContent('#engrN'));
      await p.click('#zin'); await p.waitForTimeout(700); log('    zoom in:', await layers());
      await p.screenshot({ path: OUT + '/nogpu-config-1440.jpg', type: 'jpeg', quality: 82 });
      log('    url:', p.url().split('?')[1]);
      await ctx.close();
    }
  } finally { await b.close(); }
})();
