#!/usr/bin/env python3
"""Ghatika page generator: wraps _review/src/<page>.html fragments with the shared head, header and footer,
and prerenders the lists (watches, boutiques, journal) so no section depends on a script or a scroll reveal to appear.
Each fragment starts with <!--meta {json} -->. Run: python3 _review/gen.py  (from site/samples/watch)."""
import json, os, re, glob
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
V = '11'
MONO = '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="15" fill="none" stroke="#c9ad7c" stroke-width="1.2"/><path d="M6.5 13.5h19a9.5 9.5 0 0 1-19 0z" fill="#c9ad7c"/><circle cx="16" cy="26.6" r="1.3" fill="#c9ad7c"/></svg>'
CSP = "default-src 'self'; img-src 'self' data: blob:; media-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; script-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'"
NAV = [('Collection', 'collection.html'), ('Configure', 'watch.html?m=prahar'), ('Craft', 'craft.html'), ('Boutiques', 'boutiques.html'), ('Journal', 'journal.html')]
TOPBAR = '<p class="demo">Portfolio project by <a href="../../index.html">Abhishek</a></p>'
def head(m):
    t = m['title']; d = m['desc']
    def pl(e):
        href, a = e[0], e[1]; media = f' media="{e[2]}"' if len(e) > 2 else ''
        extra = ' type="font/woff2" crossorigin' if a == 'font' else ' fetchpriority="high"' if a == 'image' else ''
        return f'<link rel="preload" href="{href}" as="{a}"{media}{extra}>\n'
    pre = ''.join(pl(e) for e in m.get('preload', []))
    motion = m.get('motion', True)
    js = []
    if motion: js += ['../assets/vendor/gsap.min.js', '../assets/vendor/ScrollTrigger.min.js', '../assets/vendor/SplitText.min.js', '../assets/vendor/lenis.min.js', '../assets/motion.js?v=1']
    js += [f'data.js?v={V}', f'app.js?v={V}'] + [f'{s}?v={V}' for s in m.get('scripts', [])] + ['../assets/back.js?v=1']
    concierge = '' if m.get('nobot') else f'<script src="concierge.js?v={V}" defer data-agent="watch" data-skin="concierge.css?v={V}" data-brand="gh" data-title="Ghatika concierge" data-sub="Replies from the atelier, Udaipur" data-label="Ask the concierge" data-nudge="watch,index,collection" data-v="{V}"></script>\n'
    css = ''.join(f'<link rel="stylesheet" href="{c}?v={V}">\n' for c in m.get('css', []))
    return f'''<!doctype html>
<html lang="en-IN"{' ' + m['htmlattr'] if m.get('htmlattr') else ''}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{t}</title>
<meta name="description" content="{d}">
<link rel="icon" type="image/svg+xml" href="favicon.svg">
<meta property="og:type" content="website"><meta property="og:site_name" content="Ghatika">
<meta property="og:title" content="{m.get('og', t)}">
<meta property="og:description" content="{d}">
<meta property="og:url" content="https://abbytes-sudo.github.io/samples/watch/{m['file']}">
<meta property="og:image" content="https://abbytes-sudo.github.io/samples/watch/og.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="A Ghatika Prahar watch with a blue guilloché dial, coming apart into its crystal, dial, movement and strap">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="{m.get('og', t)}"><meta name="twitter:description" content="{d}"><meta name="twitter:image" content="https://abbytes-sudo.github.io/samples/watch/og.jpg">
<meta name="robots" content="noindex">
<meta name="theme-color" content="#08151f">
<meta http-equiv="Content-Security-Policy" content="{CSP}">
<link rel="preload" href="fonts/prata.woff2" as="font" type="font/woff2" crossorigin>
{pre}<link rel="stylesheet" href="watch.min.css?v={V}">
{css}<link rel="stylesheet" href="../assets/back.css?v=2">
{''.join(f'<script src="{s}" defer></script>{chr(10)}' for s in js)}{concierge}</head>'''
def header(m):
    cur = m.get('nav', '')
    nav = ''.join(f'<a class="ul" href="{h}"{" aria-current=\"page\"" if l == cur else ""}>{l}</a>' for l, h in NAV)
    mnav = ''.join(f'<a href="{h}">{l}</a>' for l, h in NAV)
    return f'''<body{' class="' + m['bodyclass'] + '"' if m.get('bodyclass') else ''}>
<a class="skip" href="#main">Skip to content</a>
{TOPBAR}
<header class="hdr{' ' + m['hdr'] if m.get('hdr') else ''}">
  <a class="logo" href="index.html" aria-label="Ghatika, home">{MONO}GHATIKA</a>
  <nav class="nav" aria-label="Main">{nav}</nav>
  <div class="hdr-r">
    <a class="btn sm ghost" href="boutiques.html#book">Book a viewing</a>
    <a class="bagbtn" href="checkout.html" data-open-bag aria-label="Open your bag"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l-1.2 12H6.2z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg><span class="t">Bag</span><span class="n" data-bag-n hidden>0</span></a>
    <button class="mbtn" id="mbtn" type="button" aria-expanded="false" aria-controls="menu">Menu</button>
  </div>
</header>
<div class="menu" id="menu" hidden><nav aria-label="Mobile">{mnav}<a href="boutiques.html#book">Book a viewing</a><a href="service.html">Care and service</a></nav><p class="k">Client care</p><nav aria-label="Client care" style="display:grid"><a href="warranty.html" style="font-size:1.3rem">Register a warranty</a><a href="service.html#track" style="font-size:1.3rem">Track a service ticket</a></nav></div>
'''
# the footer ends on the caseback's own ring of engraved text (it turns slowly as the page scrolls)
TICKS = ''.join('<line x1="{:.2f}" y1="{:.2f}" x2="{:.2f}" y2="{:.2f}"{}/>'.format(200 + __import__('math').sin(i / 60 * 6.2832) * 178, 200 - __import__('math').cos(i / 60 * 6.2832) * 178, 200 + __import__('math').sin(i / 60 * 6.2832) * (190 if i % 5 == 0 else 185), 200 - __import__('math').cos(i / 60 * 6.2832) * (190 if i % 5 == 0 else 185), ' class="h"' if i % 5 == 0 else '') for i in range(60))
RING = ('<div class="ftr-ring" aria-hidden="true"><svg viewBox="0 0 400 400" focusable="false">'
        '<defs><path id="ftrPath" d="M200 200m-150 0a150 150 0 1 1 300 0a150 150 0 1 1 -300 0"/></defs>'
        '<circle class="r0" cx="200" cy="200" r="194"/><circle class="r1" cx="200" cy="200" r="178"/><circle class="r2" cx="200" cy="200" r="128"/>'
        f'<g class="tk">{TICKS}</g>'
        '<g class="spin"><text><textPath href="#ftrPath" textLength="930" lengthAdjust="spacing">GHATIKA · UDAIPUR · No. 0128 · SAPPHIRE · 5 ATM · GHATIKA · UDAIPUR · No. 0128 · SAPPHIRE · 5 ATM · </textPath></text></g>'
        '<g transform="translate(152 140) scale(3)"><path d="M6.5 13.5h19a9.5 9.5 0 0 1-19 0z" class="bowl"/><circle cx="16" cy="26.6" r="1.3" class="bowl"/></g>'
        '<text class="c1" x="200" y="252" text-anchor="middle">Udaipur · since 2019</text>'
        '</svg></div>')
FOOT = '''<footer class="ftr">
  <div class="ftr-grid">
    <div><p class="h3" style="margin-bottom:12px">Letters from the atelier</p><p class="muted" style="max-width:40ch">One letter a season: new dials, bench notes and evenings at the boutiques. Never more.</p>
      <form class="news" data-news novalidate><label class="sr" for="nl">Email address</label><input id="nl" type="email" placeholder="Your email" autocomplete="email"><button type="submit">Subscribe</button></form></div>
    <div><h2>Watches</h2><ul><li><a class="ul" href="watch.html?m=prahar">Prahar</a></li><li><a class="ul" href="watch.html?m=nimisha">Nimisha</a></li><li><a class="ul" href="watch.html?m=yantra">Yantra</a></li><li><a class="ul" href="collection.html">Compare all three</a></li></ul></div>
    <div><h2>Maison</h2><ul><li><a class="ul" href="craft.html">Craftsmanship</a></li><li><a class="ul" href="journal.html">Journal</a></li><li><a class="ul" href="boutiques.html">Boutiques</a></li></ul></div>
    <div><h2>Client care</h2><ul><li><a class="ul" href="boutiques.html#book">Book a viewing</a></li><li><a class="ul" href="warranty.html">Register a warranty</a></li><li><a class="ul" href="service.html">Service request</a></li><li><a class="ul" href="service.html#track">Track a ticket</a></li><li><a class="ul" href="legal.html">Terms, privacy, returns</a></li></ul></div>
  </div>
  ''' + RING + '''
  <div class="ftr-base"><span>© 2026 Ghatika. A portfolio project by Abhishek.</span></div>
</footer>
'''
def esc(t): return str(t).replace('&','&amp;').replace('<','&lt;').replace('>','&gt;').replace('"','&quot;')
import subprocess as _sp
DATA = json.loads(_sp.run(['node', '-e', "global.window={};require(process.argv[1]);console.log(JSON.stringify(window.GH_DATA))", os.path.join(ROOT, 'data.js')], capture_output=True, text=True, check=True).stdout)
MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December']
def dlong(d, year=True):
    y, m, dd = d.split('-'); return f"{int(dd)} {MONTHS[int(m)-1]}" + (f" {y}" if year else '')
def ss(img, sizes): return f'src="{img}" srcset="{img[:-4]}-s.jpg 760w, {img} 1500w" sizes="{sizes}"'
def jcard(j): return (f'<article class="jcard" data-cat="{j["cat"]}"><div class="ph"><img {ss(j["img"], "(max-width: 900px) 92vw, 30vw")} alt="{esc(j["alt"])}" width="900" height="600" loading="lazy" decoding="async"></div>'
    f'<p class="k">{j["cat"]} · {dlong(j["date"], False)} · {j["read"]} min</p><h3>{j["title"]}</h3><p>{j["dek"]}</p><a class="cover" href="article-{j["id"]}.html" aria-label="Read: {esc(j["title"])}"></a></article>')
# each boutique has a drawn mark: its doorway, in a jharokha arch (hairline, champagne)
FRAME = '<path d="M12 146V60C12 31 33 13 60 8c27 5 48 23 48 52v86"/><path d="M5 146h110"/>'
DOORS = {
  'udaipur': FRAME + '<path d="M36 52h48v10H36zM41 62l4 6M79 62l-4 6M48 62v4M60 62v4M72 62v4M40 52c4-13 36-13 40 0M60 40v-6"/><path d="M42 140v-40c0-8 4-12 8-14 2-6 6-9 10-10 4 1 8 4 10 10 4 2 8 6 8 14v40M60 140v-38"/><circle cx="52" cy="112" r=".9"/><circle cx="52" cy="124" r=".9"/><circle cx="68" cy="112" r=".9"/><circle cx="68" cy="124" r=".9"/><path d="M34 140h52"/>',
  'mumbai': FRAME + '<path d="M36 140V96c0-20 10-34 24-42 14 8 24 22 24 42v44"/><path d="M42 140V98c0-16 8-28 18-36 10 8 18 20 18 36v42M42 100h36M60 140v-40"/><circle cx="60" cy="84" r="6"/><path d="M38 84l5 2M44 70l4 4M60 54v8M76 70l-4 4M82 84l-5 2M30 140h60"/>',
  'delhi': FRAME + '<path d="M30 146V50h60v96"/><path d="M30 50v-5c3-4 6-4 9 0v5M42 50v-5c3-4 6-4 9 0v5M54 50v-5c3-4 6-4 9 0v5M66 50v-5c3-4 6-4 9 0v5M78 50v-5c3-4 6-4 9 0v5"/><path d="M42 146V96c0-12 6-20 14-24l4-6 4 6c8 4 14 12 14 24v50"/><circle cx="37" cy="61" r="3"/><circle cx="83" cy="61" r="3"/><path d="M46 100h28M51 90v10M55.5 86v14M60 84v16M64.5 86v14M69 90v10"/>',
  'bengaluru': FRAME + '<path d="M22 66l38-26 38 26zM34 62l26-16 26 16M24 66h72v6H24z"/><path d="M31 72v68M37 72v68M83 72v68M89 72v68M29 76h10M81 76h10"/><path d="M48 140V98h24v42M48 98a12 12 0 0 1 24 0M60 98l-8-8M60 98V86M60 98l8-8M60 140v-40M26 140h68"/>',
}
def door(bid, cls='door'): return f'<svg class="{cls}" viewBox="0 0 120 150" aria-hidden="true" focusable="false"><g fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round">{DOORS[bid]}</g></svg>'
BQALT = {'udaipur': 'The City Palace across Lake Pichola, seen from the water', 'mumbai': 'A marble staircase and a stone plinth under a brass coffered ceiling', 'delhi': 'Looking up through the galleries of a courtyard house to the sky', 'bengaluru': 'A deep sofa, two drum lamps and a vase of delphiniums in a dark-panelled room'}
def bqcard(b): return (f'<article class="bqc"><div class="ph arch"><img {ss(b["img"], "(max-width: 900px) 92vw, 45vw")} alt="{BQALT[b["id"]]}" width="1500" height="938" loading="lazy" decoding="async"></div>'
    f'<div class="bqc-h">{door(b["id"])}<div><p class="k">{b["area"]}</p><h2>{b["city"]}<span class="nick">{b["name"]}</span></h2></div></div><p style="margin:0;color:var(--muted-p)">{b["note"]}</p>'
    f'<dl><dt>Address</dt><dd>{b["addr"]}</dd><dt>Hours</dt><dd>{b["hours"]}</dd><dt>Here</dt><dd>{" · ".join(b["services"])}</dd></dl>'
    f'<p><a class="lnk" href="?b={b["id"]}#book" data-pick="{b["id"]}">Book {b["city"]} <span class="ar" aria-hidden="true">→</span></a></p></article>')
def bqhome(b): return (f'<article class="bq" data-settle><a class="bq-ph ph arch" href="boutiques.html?b={b["id"]}#book" tabindex="-1" aria-hidden="true"><img {ss(b["img"], "(max-width: 560px) 72vw, (max-width: 900px) 44vw, 21vw")} alt="" width="1500" height="938" loading="lazy" decoding="async"></a>'
    f'<div class="bq-b"><p class="k">{door(b["id"])}<span>{b["area"]}</span></p><h3>{b["city"]}</h3><p>{b["note"]}</p><p class="k hrs">{b["hours"]}</p>'
    f'<a class="lnk" href="boutiques.html?b={b["id"]}#book">Book {b["city"]} <span class="ar" aria-hidden="true">→</span></a></div></article>')

NICK = {'prahar': 'hand-wound', 'nimisha': 'moon', 'yantra': 'GMT'}
def mcard(k, i):
    m = DATA['MODELS'][k]; sig = m['sig']; nm = {x['id']: x['name'] for x in DATA['DIALS'] + DATA['METALS'] + DATA['STRAPS']}
    lakh = '₹' + ('%g' % round(m['price'] / 1e5, 2)) + ' L'
    return (f'<article class="mcard" data-settle><div class="ph arch"><img src="{m["img"]}" alt="{m["name"]}, {nm[sig["dial"]]} · {nm[sig["metal"]]} · {nm[sig["strap"]]}" width="960" height="1200" loading="lazy" decoding="async"><span class="tag k">0{i + 1} · {m["ref"]}</span></div>'
        f'<div class="meta"><h3>{m["name"]}<span class="nick">{NICK[k]}</span></h3><span class="price">from {lakh}</span></div><p class="desc">{m["tagline"]} {m["line"]}.</p>'
        f'<a class="cover" href="watch.html?m={k}" aria-label="Configure {m["name"]}"></a></article>')
def fill(body):
    J = DATA['JOURNAL']; lead = J[0]
    body = body.replace('<!--BQ-->', ''.join(bqcard(b) for b in DATA['BOUTIQUES']))
    body = body.replace('<!--BQHOME-->', ''.join(bqhome(b) for b in DATA['BOUTIQUES']))
    body = body.replace('<!--MODELS-->', ''.join(mcard(k, i) for i, k in enumerate(DATA['MODELS'])))
    body = body.replace('<!--JHOME-->', ''.join(jcard(j).replace('<article class="jcard"', '<article class="jcard" data-settle') for j in J[:3]))
    body = body.replace('<!--JLEAD-->', f'<div class="ph" data-clip><img {ss(lead["img"], "(max-width: 900px) 92vw, 62vw")} alt="{esc(lead["alt"])}" width="1500" height="1000" decoding="async" fetchpriority="high"></div><div class="txt"><p class="k br">Latest · {lead["cat"]}</p><h2>{lead["title"]}</h2><p style="color:var(--muted-p)">{lead["dek"]}</p><a class="lnk" href="article-{lead["id"]}.html">Read the story <span class="ar" aria-hidden="true">→</span></a></div>')
    cats = ['All'] + list(dict.fromkeys(j['cat'] for j in J))
    body = body.replace('<!--JF-->', ''.join(f'<button type="button" aria-pressed="{"true" if c == "All" else "false"}">{c}</button>' for c in cats))
    body = body.replace('<!--JLIST-->', ''.join(jcard(j) for j in J))
    return body
def articles():
    tpl = open(os.path.join(HERE, 'src', '_article.tpl')).read(); J = DATA['JOURNAL']; out = []
    for i, a in enumerate(J):
        mm = re.match(r'<!--meta (\{.*?\}) -->\n', tpl, re.S); m = json.loads(mm.group(1)); body = tpl[mm.end():]
        m.update(title=f'{a["title"]} · Ghatika journal', og=a['title'], desc=f'{a["dek"]} From the journal of Ghatika, Udaipur.', file=f'article-{a["id"]}.html')
        prose = ''.join(f'<p>{x[1]}</p>' if x[0] == 'p' else f'<h2>{x[1]}</h2>' if x[0] == 'h2' else f'<blockquote>“{x[1]}”</blockquote>' for x in a['body'])
        nxt = ''.join(jcard(J[(i + k) % len(J)]) for k in (1, 2, 3))
        rep = {'{CAT}': a['cat'], '{TITLE}': a['title'], '{DEK}': a['dek'], '{META}': f'{dlong(a["date"])} · {a["read"]} minute read', '{IMGS}': a['img'][:-4] + '-s.jpg', '{IMG}': a['img'], '{ALT}': esc(a['alt']), '{PROSE}': prose, '{NEXT}': nxt}
        for k, v in rep.items(): body = body.replace(k, v)
        open(os.path.join(ROOT, m['file']), 'w').write(head(m) + '\n' + header(m) + body + FOOT + '</body>\n</html>\n'); out.append(m['file'])
    # the old query-string URL now forwards to the journal
    open(os.path.join(ROOT, 'article.html'), 'w').write('<!doctype html><html lang="en-IN"><head><meta charset="utf-8"><title>Journal · Ghatika</title><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0; url=journal.html"><link rel="canonical" href="journal.html"></head><body>' + TOPBAR + '<p><a href="journal.html">The journal has moved: read the stories here.</a></p></body></html>\n')
    return out
def build(path):
    src = open(path).read()
    mm = re.match(r'<!--meta (\{.*?\}) -->\n', src, re.S)
    m = json.loads(mm.group(1)); body = fill(src[mm.end():])
    name = os.path.basename(path); m['file'] = '' if name == 'index.html' else name
    out = head(m) + '\n' + header(m) + body + ('' if m.get('nofooter') else FOOT) + '</body>\n</html>\n'
    open(os.path.join(ROOT, name), 'w').write(out)
    return name
if __name__ == '__main__':
    import subprocess; subprocess.run(['npx', 'esbuild', os.path.join(ROOT, 'watch.css'), '--minify', '--log-level=warning', '--outfile=' + os.path.join(ROOT, 'watch.min.css')], cwd='/Users/macbook16/Personal/Cyberpunk Repo/site-src/lab', check=True)
    print(' '.join(build(p) for p in sorted(glob.glob(os.path.join(HERE, 'src', '*.html')))), ' '.join(articles()))
