// node postchk.js: one browser. The phone hero before the 3D boots (the poster), and with reduced motion.
const { chromium } = require('/Users/macbook16/.npm/_npx/e41f203b7505f1fb/node_modules/playwright');
const OUT = __dirname + '/../hero';
(async () => {
  const b = await chromium.launch({ args: ['--use-mock-keychain', '--password-store=basic', '--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=metal'] });
  try {
    for (const [w, h, rm] of [[375, 812, false], [375, 667, false], [375, 812, true], [375, 667, true]]) {
      const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, reducedMotion: rm ? 'reduce' : 'no-preference' });
      const p = await ctx.newPage(); p.on('pageerror', (e) => console.log('ERR', e.message));
      await p.goto('http://127.0.0.1:8140/samples/watch/index.html', { waitUntil: 'load' });
      await p.waitForTimeout(900); // before the 3D boots (3.5 s on touch, or on the first touch)
      const st = await p.evaluate(() => { const po = document.querySelector('.reveal-stage .poster'); return { cls: po.className, t: po.style.transform, src: (po.currentSrc || '').split('/').pop(), live: document.getElementById('stage').className }; });
      console.log(w + 'x' + h, rm ? 'reduce' : 'motion', JSON.stringify(st));
      await p.screenshot({ path: `${OUT}/poster-${w}x${h}${rm ? '-rm' : ''}.jpg`, type: 'jpeg', quality: 80 });
      await ctx.close();
    }
  } finally { await b.close(); }
})();
