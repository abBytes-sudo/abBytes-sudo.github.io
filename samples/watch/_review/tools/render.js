// node render.js out.png "query" w h [omitBg=1]
const { chromium } = require('/Users/macbook16/.npm/_npx/e41f203b7505f1fb/node_modules/playwright');
(async () => {
  const jobs = []; const a = process.argv.slice(2); for (let i = 0; i < a.length; i += 4) jobs.push(a.slice(i, i + 4));
  const browser = await chromium.launch({ args: ['--use-mock-keychain', '--password-store=basic', '--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=metal'] });
  try {
    for (const [out, q, w, h] of jobs) {
      const ctx = await browser.newContext({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1 });
      const page = await ctx.newPage(); page.on('pageerror', (e) => console.log('ERR', e.message));
      await page.goto('http://127.0.0.1:8140/samples/watch/_review/render.html?' + q);
      await page.waitForFunction(() => document.title === 'done', null, { timeout: 60000 });
      await page.waitForTimeout(300);
      await page.screenshot({ path: out, omitBackground: !q.includes('bg=1') });
      await ctx.close(); console.log('ok', out);
    }
  } finally { await browser.close(); }
})();
