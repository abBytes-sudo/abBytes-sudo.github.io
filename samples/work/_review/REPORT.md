# Ordwell — W5 white-label work OS (report)

## URLs (localhost:8140)
- App: http://localhost:8140/samples/work/ (deep links in the hand-over note)
- Product page: http://localhost:8140/samples/work/product.html
- Pricing: /samples/work/pricing.html · Templates: /samples/work/templates.html · Legal: /samples/work/legal.html
- Staff back office: /samples/work/staff.html · Public client form: /samples/work/form.html?f=fm1

## Signature moment
The "shape-shift" on product.html: the hero app frame pins, and scrolling morphs the same 10 Coorg Ember tasks
board → list → timeline (dependency arrows, one red late blocker) → calendar → table (₹ budget + formula column).
Technique: Linear's "product UI as hero" + Apple-style pinned scrub (GSAP ScrollTrigger, label snapping, numbered stops).
Inside the app the same idea runs on the real data: switching views uses View Transitions, so cards fly into bars/rows.
Second moment: "Make it yours" — typing a brand name and picking an accent re-brands the whole page live, then
opens the demo as that product. 20 s capture: `_review/reel.mp4`.

## System flows
1. Client form (form.html) → task in CEW → automation "Route new client briefs" assigns Meera, sets High, tags intake,
   notifies the owner → Inbox → reply / done / snooze in place.
2. Status → Approved in the social retainer → automation moves it to Delivered archive and notifies the owner (run log).
3. Pricing "Book a walkthrough" → staff.html work cards (note on top, one-tap outcomes, Save & next) → "Provision a
   branded workspace" brands the demo app for that company.

## Lighthouse (local python server, no gzip; machine load average 50–140 from parallel sessions)
- App: mobile 89–90 / 100 / 100 / 91 (LCP is the JS-rendered greeting; 336 KB bundle is ~80 KB gzipped on Pages) · desktop 100 / 100 / 100 / 91
- Pricing: mobile 98 / 98 / 100 / 91 · desktop 100 / 98 / 100 / 91
- Templates: mobile 92 / 98 / 100 / 91 · desktop 97 / 98 / 100 / 91
- Product: mobile 98 / 100 / 100 / 91 · desktop 100 / 100 / 100 / 91
- SEO 91 everywhere is the shared site-level robots.txt audit.

## Screenshots
desktop-app-board/timeline/table/task/dashboard/home/focus/automation/branding.png, desktop-product-hero/morph-*.png,
mobile-375-app-home/board/task.png, mobile-375-product-hero/timeline.png, mobile-375-pricing.png

## Round 2 — owner rules (24 Nov)
- **Identity:** `ART-DIRECTION.md` ("Crisp product UI"): cool snow/graphite palette with one persimmon accent, Inter Tight only,
  no italic-serif accent words, no mono-caps eyebrows. Sections are now panels with a sticky ⌘K command rail. The fictional
  agency strip is replaced by a live run-log ticker, and the footer wordmark ends in a blinking cursor. The app tokens moved
  to the same cool neutrals.
- **No demo wording:** every visible "demo / sample / fictional" is gone from the HTML and JS (including meta, og, toasts and
  empty states). "Reset demo data" is now "Start fresh". Footers read "© 2026 Ordwell. A portfolio project by Abhishek."
- **Assistants** (`samples/assets/bots/agents/work.js`, new; engine untouched):
  - `work` (staff, in the app, ⌘J or the Ask button): what's overdue / plan my day / due this week, summarise a project,
    create a task ("for Riya due Friday" fuzzy-matches Priya), move Done tasks to the archive with a preview and Undo,
    what's blocked, waiting on clients, who's overloaded, find, log time, start/stop timer, mentions, 16 how-to answers,
    and Hinglish ("kya overdue hai", "kal tak"). Every answer is real task cards; every change is an undoable commit.
  - `work-sales` (customer, on product/pricing/templates via `work/concierge.js` + `concierge.css`, a ⌘ keycap launcher):
    plan picker, template fit, rupee quote, walkthrough booking with a day/time picker ("kal subah", "11 am"), request
    status, 16 FAQ entries, fallback, 20 s nudge, WhatsApp skin. Bookings land in staff.html as "from chat", with a
    transcript link into a new Conversations tab (Orbit.console, restyled and filtered to Ordwell's chats).
- **Staff-screen standard (app):** My work now has a slim greeting with one primary action ("Start my day"), a now/next
  strip, KPI tiles with deltas and sparklines, and a "Needs you now" list where each row has a one-line reason and one
  action (Reply, Reschedule, Review, Start timer). Page titles are 20 px, there's a "+ New" menu, and phones get a bottom
  tab bar (My work, Inbox, Tasks, Ask, More).
- Before/after screenshots: `desktop-app-home.png` → `after-app-home.png`, `mobile-375-app-home.png` → `after-mobile-375-home.png`,
  `desktop-product-hero.png` → `after-product-hero.png`; new `after-app-assistant*.png`, `after-product-assistant.png`,
  `after-staff-conversations.png`, `after-mobile-375-assistant.png`.
- Not mine to fix: the shared engine's WhatsApp skin shows its own "demo assistant" line, and the console shows a
  "Simulate customer reply" button.
