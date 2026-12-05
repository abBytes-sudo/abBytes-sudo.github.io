# Forge: art direction

**Brand.** Forge Athletic Club: a strength and HYROX club with two floors in Delhi NCR, **Saket** (a converted warehouse in South Delhi) and **Gurugram** (a rooftop turf and sled lane off Golf Course Road). The voice is short and dry, from coaches who don't shout. The club sells a weekly habit, not a transformation fantasy.

**References (techniques only, never looks):**
- **Lando Norris** (Awwwards Site of the Year 2025): type set huge, used as image; serif and grotesk mixed in one line; a hero that reacts to the cursor; marquee rows that slide in opposite directions; one hot accent on a dark field.
- **Active Theory**: the whole site feels like one continuous scene; cuts between pages are motion, not reloads.
- **Gymbox** (Site of the Day): a video-led hero and an outlined-type menu.
- **La Huella Workout Club**: GSAP microinteractions, and "inside the club" video storytelling.
- **Codrops**: kinetic type driven by scroll velocity, masked line reveals, and cross-document View Transitions with reduced-motion fallbacks.

## Palette (one accent, used sparingly). Revised: volt replaced orange to keep Forge distinct from Revv.
| Token | Hex | Use |
|---|---|---|
| Soot | `#0C0C0A` | Main background |
| Iron | `#171714` | Panels and table rows |
| Rule | `#2A2925` | 1 px rules |
| Chalk | `#ECE7DC` | Text on dark; the light "paper" sections (membership, FAQ) |
| Ash | `#9A958A` | Secondary text (6.6:1 on Soot) |
| **Volt** | `#D4FF3A` | "Timing-mat volt", the colour of race bibs, timing mats and fluoro kit. Only for live, urgent and primary things: the live dot, low spots, the hero's one loaded accent word, the primary button (Soot text on Volt, 16.9:1) and the next-class badge. Contrast is 16.9:1 on Soot. |
| Volt ink | `#4A5C00` | The accent on paper sections (6.0:1 on Chalk) |
| Error | `#FF6B5B` / `#B3261E` | Validation only (7.0:1 on Soot / 5.3:1 on Chalk). Volt never means "wrong". |

Footage stays graded down (saturation 0.82), so volt is the only saturated colour on screen. Cool teal footage plus volt reads as night-race energy, not "orange gym".

## Type
- **Archivo** (variable: width 62–125, weight 100–900). Display is uppercase at width 62–75 and weight 800–900, set 9–16 vw with 0.86 leading. The width axis is the kinetic material: letters swell toward the cursor and stretch with scroll speed.
- **The loaded accent (replaces the serif italic, 24 Nov).** The owner banned the "headline + italic serif word" tic across the portfolio. Forge's accent is now its own type at the other end of the width axis: the headline runs condensed (Archivo wdth 62–74), the accent word is loaded to full width and weight (wdth 125, 900), like the one plate on the bar that's heavier than the rest. Volt on dark heroes; on Paper sections it keeps Paper Ink with a volt bar under it. No serif italics anywhere: pull quotes are heavy condensed caps, ledes and plan tags are plain Archivo.
- **JetBrains Mono** for labels, times, spots and index numbers (`01/04`, `06:30`, `4 LEFT`). It gives the timetable and the dashboard the feel of a real instrument.
- Body text: Archivo at width 100 and weight 400, 16–18 px, 1.55 leading, with a maximum of 60 characters per line.

## Grid and layout
- 12 columns, gutter 24 px, side margins `max(20px, 4vw)`.
- Asymmetric: headings start in column 1 and body copy sits in columns 7–12. Media bleeds off one edge.
- Corners are square (2 px radius on inputs only). 1 px rules instead of boxes. No card shadows.
- Rhythm: dark, dark, then one **chalk paper** section (membership), dark, then chalk (FAQ and trial). The contrast is the pacing.
- Section labels are mono index tags: `(02) The method`.

## Motion language: "sets and reps"
- Ease `power4.out` and `expo.out` at 0.9–1.4 s. Nothing bounces. Things arrive in sets: a stagger of 0.06–0.09 s, then stillness.
- Headlines: masked line reveals (SplitText lines inside overflow masks).
- Media: clip-path wipe from the bottom with a slow 1.15 to 1 scale settle.
- Kinetic band: two rows of giant type moving in opposite directions. Scroll velocity adds speed and stretches the font **width** axis (Codrops velocity technique).
- Page transitions: cross-document **View Transitions**. The old page lifts and dims while the new page wipes up from the bottom with a clip-path. A class card's title morphs into the class page title through a shared `view-transition-name`.
- Reduced motion: every reveal is off and the pinned week becomes four stacked blocks. Video still shows its poster, and nothing is hidden.

## The signature moment
**1. Hero: "Strong is a weekly habit."** A full-bleed, 12-second training montage (ropes, a box push-up, a chalk clap, a pair box drill, a medicine ball) under a soot gradient. The headline arrives in masked lines. After that, every letter is **cursor-reactive**: weight and width swell near the pointer like muscle under load, then relax back. A **volt badge** docks beside the short "habit." line, never over the headline, at any width from 1024 to 1920. It leans magnetically toward the pointer and carries live data: "Next: HYROX Sim · 18:30 · 4 spots". On touch screens it docks top-right.

**2. Scroll set piece: "The week."** A pinned section. As you scroll, four training blocks (**Strength / Engine / HYROX / Recovery**) pass through:
- the giant block word slides across and stretches on the width axis;
- the video panel wipes in from the bottom;
- a day ticker (Mon to Sun) and a four-segment progress rule scrub with the scroll;
- each block's spec (sessions per week, minutes, intent) updates beside it.

## Copy rules
Short, specific and plausible. Prices in rupees, times in 24-hour format, two branches. Transformations carry consent wording and avoid weight-loss promises. All demo data is labelled "demo".

## Second pass (depth and craft)
- **Design system** is documented at the top of `forge.css`: colour tokens, type scale, a 4 px spacing scale, radius rules and motion tokens.
- **New home sections:**
  - (04) Classes: a list of 11 classes. On desktop, a photo follows the cursor; on phones, rows show thumbnails.
  - (06) Two floors: the Saket warehouse and the Gurugram rooftop, each with a parallax photo and a "timetable for this floor" shortcut.
- **Depth:**
  - 6 coaches and 11 classes, each with its own detail page.
  - 4 plans, including Off-Peak.
  - 76 sessions a week across both floors.
  - A dashboard with 15 seeded leads, 8 renewals, at-risk members and lead sources.
- **Craft:**
  - a sliding indicator on every segmented control;
  - chips with a volt dot;
  - press feedback on buttons;
  - a volt underline that draws on input focus;
  - an animated checkbox tick;
  - human inline validation ("That’s 5 digits. An Indian mobile number has 10.");
  - skeleton rows on every timetable change;
  - empty states that offer a way forward;
  - Cancel and waitlist on bookings;
  - FAQ panels that animate open;
  - a header that hides while scrolling down;
  - a footer wordmark that stretches on scroll.
- **Phones:**
  - a sticky Free trial / Timetable bar, hidden over the hero, the pinned week and the trial form;
  - swipe rails for coaches, plans, members and the staff board;
  - scrollable day and filter chips;
  - a "breath" sweep through the hero letters instead of the cursor effect;
  - earlier sessions collapsed in today's timetable.
- **Pinned week, reworked in beats:** each block holds still before the next transition, and snap points land on the settled frames. The old word clears before the new one lands.

## Wave 2: a real gym's web product
- **Second signature moment, "The bar" (section 04):** a three.js Olympic barbell built from primitives, with true-size bumper plates whose canvas-drawn faces carry competition colour codes, Forge branding round the rim and weight numerals.
  - Scrolling loads one pair of plates per training block (20 → 70 → 110 → 140 → 160 kg). A kinetic kg counter stretches on each change.
  - Volt collars snap on, then the bar drops onto the J-hooks with a damped whip in the shaft (a vertex shader).
  - It renders on demand only, the bundle loads when the section is near, and a real render serves as the poster. Under reduced motion it's a static poster with everything loaded.
- **Pages:**
  - two branch pages (floor tour, SVG floor plan linked to the zone list, equipment, hours and a busy-times chart, parking, metro and an SVG map, today's classes, coaches);
  - HYROX prep (8 stations, a pace calculator, a 12-week block, a saved race-day checklist);
  - a journal with 3 articles;
  - corporate, careers and legal (DPDP 2023);
  - membership (a compare table plus a 6-step sign-up: plan → details → PAR-Q → start date → labelled demo payment → welcome with a QR pass).
- **Member app (`member.html`):** a device frame on desktop, full-screen on phones. It covers the QR check-in pass, bookings with waitlists, a PR log with an SVG chart, the HYROX plan, freeze, GST invoices and referrals.
- **Back office:** queues with Play, a focus-mode renewals call with the last remark first and an outcome grid, sign-ups, freeze approvals, waitlist promotion, 1:1 requests and an inbox. KPI tiles are links.
- **Build:** `bash site-src/lab/src/samples/forge-build.sh` (esbuild for the bar, plus `forge-pages.py` for pages and critical CSS).

## Three adjectives, and what is deliberately kept
**Raw, loaded, honest.** Two house tics the brief flags are kept on purpose and only here: (1) the numbered section index, "(02) The method", because Forge is a training log and every block is numbered like a session sheet; (2) the eyebrow-to-heading rhythm on content pages, which mirrors a programme card (block, lift, sets). Both are mono, both are small, neither is a pill or a cream page.

## Wave 2b: the front-desk app and the chat
- **Forge Ops (`staff.html`, `forge-ops.css/js`).** The same brand at app density: 14 px base, 38–44 px rows, hairline `#2A2925` borders, one volt accent, condensed caps only for titles and big numbers. A 228 px sidebar (Today, Trials, Members, Check-in, Classes, Renewals, 1:1s, Messages, Reports, Settings), a 60 px top bar with branch switch, ⌘K palette and "+ New". At 375 px it becomes a front-desk phone: bottom tabs (Today, Check-in, Trials, Classes, More) and a More sheet.
- **Work cards.** The call queue is a dark focus card: "Ready to call · 1 of 7 · ≈ 21 min left", the last remark first as a volt-ruled callout, one big Call and a WhatsApp button, then a five-tile outcome grid (Booked trial, No answer, Call back later, Not interested, Joined; keys 1–5). One tap logs, moves on and offers Undo. Renewals reuse it with their own outcomes and a "3 of 8 done" meter with time chips.
- **Safe bulk.** Every bulk action opens a preview that lists who changes and who is skipped and why, before anything is applied; Apply always ends in an Undo toast.
- **The chat launcher is a loaded bumper plate**: soot face, volt rim and hub, four bolts and a tiny "20". It rolls in from the left on entrance, turns a quarter on hover, and becomes a volt collar-× when open. On the home page it waits until the hero's next-class chip has scrolled away. The panel is iron with a 64 px volt rule; the typing indicator is three plates sliding onto a bar; cards are greyed class photos with a volt load bar. Voice: a coach at the desk, short sentences, Hinglish understood ("kal shaam trial chahiye").
