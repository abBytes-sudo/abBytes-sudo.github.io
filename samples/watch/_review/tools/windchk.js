// node windchk.js: one GPU browser at 1440x900. Wind with the button (held), drag the crown, use the keys, toggle sound;
// report the power reserve after each, and grab a frame while the loupe shows the barrel through the caseback.
const { chromium } = require('/Users/macbook16/.npm/_npx/e41f203b7505f1fb/node_modules/playwright');
const OUT = __dirname + '/../hero';
(async () => {
  const b = await chromium.launch({ args: ['--use-mock-keychain', '--password-store=basic', '--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=metal', '--autoplay-policy=no-user-gesture-required'] });
  const log = [];
  try {
    const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
    const p = await ctx.newPage(); p.on('pageerror', (e) => log.push('pageerror ' + e.message)); p.on('console', (m) => { if (m.type() === 'error') log.push('console ' + m.text().slice(0, 160)); });
    await p.goto('http://127.0.0.1:8140/samples/watch/index.html', { waitUntil: 'load' });
    await p.mouse.move(700, 450); await p.waitForTimeout(5000);
    const val = () => p.evaluate(() => ({ shown: document.getElementById('prVal').textContent, stored: localStorage.getItem('ghatika:reserve'), aria: document.getElementById('crownHit').getAttribute('aria-valuetext') }));
    log.push('start ' + JSON.stringify(await val()));
    // hold the Wind button for a second, photograph mid-hold (the loupe should be up), release
    const wb = await p.locator('#windBtn').boundingBox();
    await p.mouse.move(wb.x + wb.width / 2, wb.y + wb.height / 2); await p.mouse.down(); await p.waitForTimeout(1000);
    await p.screenshot({ path: OUT + '/wind-hold.jpg', type: 'jpeg', quality: 82 });
    await p.mouse.up(); await p.waitForTimeout(400);
    log.push('after hold ' + JSON.stringify(await val()));
    // drag the crown upward 160 px (about ten detents)
    const ch = await p.locator('#crownHit').boundingBox();
    if (ch) {
      const x = ch.x + ch.width / 2, y = ch.y + ch.height / 2; await p.mouse.move(x, y); await p.mouse.down();
      for (let i = 1; i <= 16; i++) { await p.mouse.move(x, y - i * 10); await p.waitForTimeout(30); }
      await p.screenshot({ path: OUT + '/wind-crown.jpg', type: 'jpeg', quality: 82 });
      await p.mouse.up(); await p.waitForTimeout(300);
      log.push('after crown drag ' + JSON.stringify(await val()));
    } else log.push('crown target not placed');
    // keys on the crown slider
    await p.focus('#crownHit'); for (let i = 0; i < 3; i++) await p.keyboard.press('ArrowUp'); await p.waitForTimeout(300);
    log.push('after 3x ArrowUp ' + JSON.stringify(await val()));
    // sound on, then off
    await p.click('#sndBtn'); const on = await p.getAttribute('#sndBtn', 'aria-pressed'); await p.click('#sndBtn'); const off = await p.getAttribute('#sndBtn', 'aria-pressed');
    log.push('sound toggles ' + on + ' → ' + off + ', stored ' + (await p.evaluate(() => localStorage.getItem('ghatika:sound'))));
    // reload: the reserve persists and has only decayed
    await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(1500);
    log.push('after reload ' + JSON.stringify(await val()));
    // back office: an old-seed visitor keeps the order they placed; the seeded rows get the new client book
    const s2 = await ctx.newPage(); s2.on('pageerror', (e) => log.push('staff pageerror ' + e.message));
    await s2.goto('http://127.0.0.1:8140/samples/watch/legal.html', { waitUntil: 'load' });
    await s2.evaluate(() => { localStorage.removeItem('ghatika:seedv'); localStorage.setItem('ghatika:orders', JSON.stringify([
      { id: 'GH-O-24999', at: new Date().toISOString(), customer: 'Visitor Placed This', email: 'v@example.in', phone: '', city: 'Pune', items: [{ model: 'prahar', dial: 'pichola', metal: 'steel', strap: 'cognac', qty: 1, price: 385000 }], total: 385000, status: 'paid', pay: 'UPI' },
      { id: 'GH-O-24180', at: new Date().toISOString(), customer: 'Aarav Mehta', email: 'aarav.mehta@example.in', phone: '', city: 'Mumbai', items: [{ model: 'prahar', dial: 'pichola', metal: 'steel', strap: 'cognac', qty: 1, price: 385000 }], total: 385000, status: 'paid', pay: 'UPI' }])); });
    await s2.goto('http://127.0.0.1:8140/samples/watch/staff.html', { waitUntil: 'load' }); await s2.waitForTimeout(1500);
    const st = await s2.evaluate(() => { const o = JSON.parse(localStorage.getItem('ghatika:orders') || '[]'); const all = ['orders', 'appts', 'service', 'warranty'].flatMap((k) => JSON.parse(localStorage.getItem('ghatika:' + k) || '[]').map((x) => x.customer));
      return { seedv: localStorage.getItem('ghatika:seedv'), orders: o.length, kept: o.some((x) => x.id === 'GH-O-24999'), first: o[0] && o[0].customer, seeded24180: (o.find((x) => x.id === 'GH-O-24180') || {}).customer, records: all.length, distinct: new Set(all).size, text: document.body.innerText.length }; });
    log.push('staff ' + JSON.stringify(st));
    await s2.screenshot({ path: OUT + '/staff-1440.jpg', type: 'jpeg', quality: 80 });
  } finally { await b.close(); }
  console.log(log.join('\n'));
})();
