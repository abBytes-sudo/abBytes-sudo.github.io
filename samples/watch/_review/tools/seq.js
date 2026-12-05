// node seq.js <set: land|port> <n> [q] [only: comma list of indices]
// Renders the exploded sequence from the real scene (enamel backdrop baked in) and records the callout anchors per frame.
const { chromium } = require('/Users/macbook16/.npm/_npx/e41f203b7505f1fb/node_modules/playwright');
const fs = require('fs'), path = require('path');
const [set, N = '120', Q = '0.72', only] = process.argv.slice(2);
const size = set === 'port' ? [750, 1400] : [1440, 900];
const OUT = '/Users/macbook16/Personal/Cyberpunk Repo/site/samples/watch/img/seq/' + set;
const META = '/private/tmp/claude-501/-Users-macbook16-Personal-Cyberpunk-Repo/25ad229c-eed8-41e8-956c-c73c4bfade48/scratchpad/seq-' + set + '.json';
fs.mkdirSync(OUT, { recursive: true });
const TMP = '/private/tmp/claude-501/-Users-macbook16-Personal-Cyberpunk-Repo/25ad229c-eed8-41e8-956c-c73c4bfade48/scratchpad/seqpng-' + set; fs.mkdirSync(TMP, { recursive: true });
(async () => {
  const b = await chromium.launch({ args: ['--use-mock-keychain', '--password-store=basic', '--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=metal'] });
  const meta = fs.existsSync(META) ? JSON.parse(fs.readFileSync(META)) : { a: [], macro: [], mmPx: [] };
  try {
    const ctx = await b.newContext({ viewport: { width: size[0], height: size[1] }, deviceScaleFactor: 1 });
    const p = await ctx.newPage(); p.on('pageerror', (e) => console.log('ERR', e.message));
    await p.goto('http://127.0.0.1:8140/samples/watch/_review/render.html?mode=explode&bd=1&p=0', { waitUntil: 'load' });
    await p.waitForFunction(() => document.title === 'done', null, { timeout: 90000 });
    const n = +N, list = only ? only.split(',').map(Number) : [...Array(n).keys()];
    for (const i of list) {
      const pr = i / (n - 1);
      const r = await p.evaluate(([pr, t]) => window.R.frame(pr, t, 'image/png'), [pr, 1 + i * 0.05]);
      const png = path.join(TMP, 'f' + String(i).padStart(3, '0') + '.png'); fs.writeFileSync(png, Buffer.from(r.img.split(',')[1], 'base64'));
      require('child_process').execFileSync('/opt/homebrew/bin/cwebp', ['-quiet', '-q', String(Math.round(+Q * 100)), '-m', '6', '-sharp_yuv', png, '-o', path.join(OUT, 'f' + String(i).padStart(3, '0') + '.webp')]);
      meta.a[i] = r.a; meta.macro[i] = r.macro; meta.mmPx[i] = r.mmPx;
    }
    fs.writeFileSync(META, JSON.stringify(meta));
  } finally { await b.close(); }
  console.log('done', set);
})();
