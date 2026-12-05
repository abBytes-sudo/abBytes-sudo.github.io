// node herochk.js gpu|nogpu W1xH1 W2xH2 ...: one browser; the home hero at load (scroll 0) and once the stage is stuck (scrolled to the reveal)
const { chromium } = require('/Users/macbook16/.npm/_npx/e41f203b7505f1fb/node_modules/playwright');
const fs = require('fs');
const [mode, ...sizes] = process.argv.slice(2);
const OUT = __dirname + '/../hero'; fs.mkdirSync(OUT, { recursive: true });
const args = ['--use-mock-keychain', '--password-store=basic'].concat(mode === 'gpu' ? ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=metal'] : ['--disable-gpu', '--use-angle=swiftshader']);
(async () => {
  const b = await chromium.launch({ args });
  try {
    for (const sz of sizes) {
      const [W, H] = sz.split('x').map(Number), mob = W < 500;
      const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, isMobile: mob, hasTouch: mob });
      const p = await ctx.newPage(); p.on('pageerror', (e) => console.log('ERR', e.message));
      await p.goto('http://127.0.0.1:8140/samples/watch/index.html', { waitUntil: 'load' });
      await p.mouse.move(W / 2, H / 2); await p.waitForTimeout(mode === 'gpu' ? 4500 : 3500);
      await p.screenshot({ path: `${OUT}/${mode}-${sz}-load.jpg`, type: 'jpeg', quality: 80 });
      await p.evaluate(() => scrollTo(0, document.getElementById('reveal').offsetTop)); await p.waitForTimeout(1500);
      await p.screenshot({ path: `${OUT}/${mode}-${sz}-stuck.jpg`, type: 'jpeg', quality: 80 });
      await ctx.close();
    }
  } finally { await b.close(); }
  console.log('done', mode);
})();
