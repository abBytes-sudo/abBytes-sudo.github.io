# Portfolio "next": prototype report (24 Nov 2026, updated after the identity rules)

**URL:** http://localhost:8140/next/index.html (also served at :8148 during testing). Nothing deployed; `site/index.html` and `site/assets/*` were not touched.

## Hero moment
A glossy black cable sits tangled on paper (that is the poster, so first paint is a static image). Once the page is usable,
three.js takes over from the exact same frame and the cable **untangles itself into a clean trefoil knot**, as a wave
travelling along its length. Cobalt beads (leads) ride the cable and speed up as it gets tidier. The pointer nudges the
cable aside. **Press and hold** ("Hold to make a mess", also Space or Enter) to snap it back into a tangle; let go and it
slowly draws itself back into order. That is his line, "Every mess is a system nobody has drawn yet", as an object.
See `hero-moment-tangle-to-trefoil.jpg`.

- Source: `site-src/lab/src/samples/next-hero.js` → `site/next/hero3d.js` (143 KB gzipped, lazy).
- Loads: desktop on the first pointer move (or 5 s after load); phones on the first touch or scroll only. Renders only
  while the hero is on screen and the tab is visible.
- Reduced motion: one still frame of the finished trefoil, no hold button, no hover film; all content visible.

## Lighthouse 12.6.1 (own static server)
| | Perf | A11y | Best pr. | SEO |
|---|---|---|---|---|
| Mobile | 99 (96–98 on earlier runs under heavy machine load) | 100 | 100 | 66* |
| Desktop | 100 | 100 | 100 | 66* |

Mobile after the restyle: LCP 1.8 s, TBT 20 ms, CLS 0. Desktop: LCP 0.5 s, TBT 0, CLS 0.
\*SEO fails only `is-crawlable`: the prototype carries `noindex` on purpose. Remove the meta robots line on swap.

Mobile Lighthouse does not touch the page, so it measures the poster version; phones load the 3D on first touch or scroll.

## Identity pass (owner rules of 24 Nov)
No italic-serif accent words; no cream ground; no mono-caps eyebrows. Emphasis is a cobalt word with a drawn cable underline,
section numbers sit in the margin. Instrument Serif was removed from the page and the font folder.

## Rules checked
Self-hosted fonts (Inter Tight variable, JetBrains Mono); CSP `script-src 'self'`, no inline
script, style or handlers; no blur, blend or backdrop-filter; 375 px with no horizontal overflow; no console errors at
1440, 375 or with reduced motion. Copy comes from the current homepage only. The Entertainment platform is unnamed,
"not launched publicly", with no screens. Roofie is "not AI". No phone, `tel:` or `wa.me`.

## For the swap
- **No WhatsApp CTA.** The current page has none, and PLAN.md forbids `wa.me` and phone numbers. Contact is email (with
  Copy), LinkedIn and GitHub, as on the current page. If a WhatsApp button is wanted, PLAN.md has to change first.
- Links use `../projects/`, `../samples/` and `../lab.html`; drop the `../` when this becomes the root page.
- Wave-2 samples (estate, watch, build, resort, work/launch) are not in the index yet; add rows when they are ready.
- The index labels Constellation “Live demo · self-initiated”, copied from the current homepage. The new “no demo wording” rule targets the samples; say if you want it changed to “Live · self-initiated”.
- `site/index.html` points at `assets/ex/long/stockroom.webp`, which does not exist. The new page uses its own
  `img/stockroom.webp`.
