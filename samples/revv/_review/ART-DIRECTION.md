# Revv — art direction

**Brand idea.** Revv is a marketplace for certified pre-owned superbikes and cars in India. Its promise is proof, not promises:
every listing has been inspected (150 points) and the report is public. The site's visual language is the
**inspection bay at night**: a dark studio, one hard key light, and an orange instrument that reads the machine.

## References and what we take (techniques, not looks)
- **Lando Norris (SOTY 2025):** a reactive, blob-shaped layer that follows the cursor and reveals a second image underneath.
  We rebuild the *mechanic* as an **inspection lens**: a liquid, lagging blob that shows the car in x-ray inside it,
  with live readings (paint depth, tread, disc wear) for the part under the pointer. Their mix of a serif and a heavy grotesk
  in one headline also informs our type pairing.
- **Igloo Inc (SOTY 2024):** every scroll step is a camera move, and the object "materialises" from line to solid.
  Our hero is pinned for three screens; scrolling dollies and orbits the camera through four shots, and the x-ray
  floods the car in the "Inspected" chapter, then drains away to reveal the paint in "Certified".
- **Savic / Zero (Awwwards):** a product on black, an option list on the left, a configurator that changes the object.
  Used on the vehicle page: drag to rotate, choose the paint, price stays in view.

## Palette (one accent)
| Token | Hex | Use |
|---|---|---|
| ink | `#0A0B0D` | page, studio |
| ink-2 / ink-3 | `#121417` / `#1B1E22` | panels, cards |
| line | `rgba(255,255,255,.12)` | 1 px rules instead of boxes |
| bone | `#EDEAE3` | light sections (listings, report card) |
| text-muted | `#9A9DA3` on ink, `#5C5F64` on bone | captions |
| **signal** | `#FF5B1F` | the only accent: the lens, live readings, primary buttons, "PASS" ticks |

## Type
- **Display:** Archivo at width 125 (expanded), weight 800, uppercase, tight leading (0.86). Motorsport stance, wide like a fairing.
- **Counter-voice:** Instrument Serif *italic*, lowercase, in the same line as the display face ("certified to the *last bolt*").
- **Data:** JetBrains Mono 11–13 px, uppercase, tracked +0.06em: specs, readings, index numbers, prices in tables.
- **Body:** Archivo width 100, 16–17 px, line-height 1.55.
- Scale: display 9–13 vw; h2 5–7 vw; body 1 rem. Big contrast, no middle sizes.

## Grid
12 columns, outer margin `clamp(16px, 4vw, 64px)`, gutter 24 px. Asymmetric splits (5/7, 4/8), images bleed off the edge,
index numbers (01, 02…) and thin rules like a spec sheet. Radius 2 px; pills only for filter chips (they mean "removable").

## Motion language
- **Camera, not fades.** The hero is a scroll-scrubbed camera path (expo-like smoothing). Elsewhere: masked line reveals,
  clip-path wipes on photos, an odometer that rolls digits for real numbers (150 points, km).
- Easing: `expo.out` / `power4.out`, 0.9–1.4 s; scrubbed motion uses a 1 s catch-up. Nothing bounces.
- The lens lags the cursor (spring), stretches with speed and wobbles at its edge; it never blocks clicks.
- View transitions between a listing card and its vehicle page (the photo morphs into the gallery).
- `prefers-reduced-motion`: no pin, no lens, a single still render, all content visible.

## The one signature moment
**The inspection lens over a live 3D car.** On the home hero a real-time, physically lit car sits in a dark studio.
Move the pointer and an orange, liquid lens x-rays the car beneath it and reads out the part you're over.
Scroll and the camera travels round the car; at "Inspected" the x-ray floods the whole frame with the 150-point
callouts, at "Certified" it drains away and the paint cycles. The same car opens on its vehicle page as a drag-to-rotate
studio with a paint configurator.

## Imagery rules
Dark, hard-lit vehicle photography (Unsplash), no people's faces in hero spots. Every badge, wordmark and number plate is
blurred (feathered patch). Model names are fictional (Tessaro, Halvard, Ishiro, Moreau, Varno, Aurex, Kestrel).
