// node frames.js outdir query w h n fps "js-expression(f, t) returning [p,yaw,pitch,zoom]"
const { chromium } = require('/Users/macbook16/.npm/_npx/e41f203b7505f1fb/node_modules/playwright');
const [out, q, w, h, n, fps, expr] = process.argv.slice(2);
(async () => {
  const browser = await chromium.launch({ args: ['--use-mock-keychain', '--password-store=basic', '--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=metal'] });
  try {
    const ctx = await browser.newContext({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1 });
    const page = await ctx.newPage(); page.on('pageerror', (e) => console.log('ERR', e.message));
    await page.goto('http://127.0.0.1:8140/samples/watch/_review/render.html?' + q);
    await page.waitForFunction(() => document.title === 'done', null, { timeout: 60000 });
    for (let f = 0; f < +n; f++) {
      await page.evaluate(([f, fps, expr]) => { const t = f / fps; const [p, yaw, pitch, zoom] = (new Function('f', 't', 'return ' + expr))(f, t); const v = api._view; if (yaw != null) v.yaw = yaw; if (pitch != null) v.pitch = pitch; if (zoom != null) v.zoom = zoom; api.renderAt(1 + t, p, 1 / fps); }, [f, +fps, expr]);
      await page.screenshot({ path: `${out}/f${String(f).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 92 });
    }
    await ctx.close();
  } finally { await browser.close(); }
})();
