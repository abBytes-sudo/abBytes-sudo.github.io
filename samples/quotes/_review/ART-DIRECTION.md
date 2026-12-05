# Marlow & Reed Studio OS: art direction

The Quote Desk grows into **Studio OS**, the internal system a 30-person Gurugram interiors and fit-out firm runs on. It should feel like software a team pays for and opens 40 times a day, not a demo.

## References and what each one gives us

| Reference | What we take | What we leave |
|---|---|---|
| **Linear** (linear.app) | Density: 13 px UI type, 32 px rows, hairline 1 px dividers, no card soup. Keyboard first: ⌘K palette, single-key shortcuts, instant navigation. Status shown as small glyphs, not loud chips. The product UI *is* the marketing hero. | The dark-only theme and violet glow; interiors are a warm, material business. |
| **Attio** (attio.com) | Record pages: a left column of typed attributes you edit in place, a right column of tabs (quotes, projects, invoices, activity). Tables with sticky first column, saved views and bulk actions. Calm monochrome with colour only for meaning. | Heavy chip use. |
| **Mercury** (mercury.com) | Money as typography: large serif figures, quiet labels, tabular numerals. Warm off-white paper, soft greys, generous margins on finance pages. Statements and invoices that look printable because they are. | Gradient sky imagery. |

## System

- **Paper and ink.** `--bg #F7F6F3` warm paper, white surfaces, ink `#191817`. Lines do the work of boxes: 1 px `#E8E5DF`. Shadows only on overlays (palette, menus, dialogs).
- **One accent.** Terracotta `#B3401A`, the colour of fired clay and Jaipur brick, used for the primary action, focus, selection and the brand mark. Everything else is grey.
- **Semantic colour only for state.** Green = paid / on track, amber = waiting / at risk, red = overdue / off track, blue = information / sent, violet = in review. Always paired with a glyph or word, never colour alone.
- **Type.** Inter Tight for UI (13 px base, 11 px labels in small caps tracking), Newsreader serif for page titles and money totals (the Mercury move), Caveat only for the client's typed signature.
- **Numbers.** Tabular numerals everywhere. Indian grouping (₹12,48,500), lakh/crore compaction (₹12.5 L, ₹1.2 Cr). GST shown the way an Indian CA expects: CGST + SGST inside Haryana, IGST across states.
- **Spacing** on a 4 px grid (4, 8, 12, 16, 20, 24, 32, 40, 48). **Radius** 4 px for controls, 6 px for panels, 10 px for overlays. Pills only for status.
- **Motion.** 120–200 ms, ease-out-expo, transform and opacity only. View Transitions between routes; numbers count; Gantt bars grow once. Nothing bounces. `prefers-reduced-motion` turns all of it off.

## Role-aware UI

The same product reshapes itself for four people: Owner (Ira), Project Manager (Kabir), Accounts (Rakesh) and Site Engineer (Imran). The site engineer never sees money and gets a phone-first bottom bar (Today, Log, Snags, Deliveries) with 48 px targets and a camera-first daily log.

## Documents

Quotes, GST tax invoices and purchase orders are real documents: A4 print stylesheets, letterhead, GSTIN and state code, SAC codes, amount in words in the Indian system, bank details and signatory. They print cleanly from any page.

## Product page

`product.html` is the Linear/Attio move: the real UI as the hero, then one pinned, scroll-scrubbed story where a single document becomes the next: **quote v1 → client signs → project → invoices → paid**. Everything else on the page is quiet so that moment carries it.

## Round 3: work cards (owner direction, 24 Nov)

Benchmarked against the owner's own brokerage CRM (call mode, calling queues, survey to-do, visit outcome) and the Work-card principles in BUILD-BRIEF.

- **Home is "what needs you", not a dashboard.** Filter tiles (approvals, collections due, waiting on you, site issues) sit over grouped work cards. Every card shows: kind, title, object chips, time chips ("₹20.7 L overdue 38 days"), the **last remark first** (amber callout), a progress meter ("2 of 4 stages billed"), and **one primary action** that finishes it in place (Approve, Reply, Follow up, Raise invoice).
- **Queues are objects:** Collections, Approvals, Snag walk, Quote follow-ups, each with owner, progress and a Play button.
- **Focus modes:** Collections mode mirrors call mode: queue on the left, the client card with last remark and a property grid in the middle, a dark "Ready to call" card and a "How did it go?" outcome grid on the right, then next follow-up, note for the next person, Save & next.
- **Approvals queue:** "4 of 9 reviewed this week"; quote, discount and change-order cards with margin against the floor, what changed since the last version, Approve or Return with a note inline.
- **Step flows:** the site log is 1 Site → 2 Photos → 3 Progress per trade → 4 Snags → 5 Confirm, with a closing note for the next person.
- **Safe previews:** change orders and price-list imports show "what this does" (scope, value, contract, milestones, margin) before Apply.
- **Fill gaps in place:** "+ Add GSTIN", "+ Add site contact", "+ Add email" wherever data is missing.
- **System:** 14 px base, larger titles, hairlines, object chips instead of underlined links, status steppers on quote, project and invoice, plain-language term tooltips (BOQ, CGST + SGST, IGST, TDS, UTR, retention, wastage, margin), illustrated empty states, a first-visit tour of the core loop, and a dark theme in which documents stay paper-white.

## Round 4: a full studio CRM + ERP, held to the staff-screen standard (24 Nov)

A white-labelled, better-designed version of the owner's own interiors CRM/ERP. Nothing names the real studio or its clients.

**New modules**
- **CRM.** Leads by source on two tracks (Turnkey, Virtual Design) with stages, SLA hours, custom fields, assignment rules and task templates the owner edits in Settings. Leads table with saved views (Open, Mine, Hot, SLA risk, New this week, Won, Lost), sortable columns, a column chooser, bulk assign / move / mark lost, and a drag-and-drop board. Every lead opens in a slide-over first (stepper, last remark, next step, one primary action for its stage, ⋯ for the rest, property grid with "+ Add", stage tasks with SLAs), then a full page. Calls mode is a focus mode. The flow runs enquiry → site visit with measurements (floor, wall and ceiling areas) → requirement brief → design fee → quote.
- **Design.** A board per project: rooms with moodboard, palette, finish selections with SKUs from the rate library, 2D/3D render versions, numbered pins on the image and a Draft → With client → Approved stepper. The client's link (`#/d/:token`) lets them pin comments and approve or ask for changes per room. The client portal (`#/portal`) shows progress by milestone, site photos, rooms to approve, payments and documents.
- **Procurement.** Vendor bids: send BOQ lines to up to three vendors, compare rates side by side with the best per line and the delta against budget, then award with a safe preview. Awarding raises the PO.
- **Execution additions.** Project Design and Handover tabs. The handover checklist must be finished before the client signs, and the warranty register starts on that day.
- **Settings and roles.** Owner, Project manager, Designer, Accounts, Site engineer and Client, with a permission matrix. Stages, fields, sources and rules, task templates, message templates, and company and letterhead are all editable.

**Staff-screen standard, applied**
- A slim greeting line (20 px) on Home and Site, never a display headline. Page titles are 24 px sans, and tile numbers are sans too. The serif stays for documents, record titles in slide-overs, and the product page.
- KPI tiles filter, and each carries a delta against last week and a 14-day sparkline (Home and Leads).
- A now-and-next strip: today's calls, visits, deliveries and follow-ups, with the current one in brand colour.
- Work cards have one primary action. Secondary actions sit in a hover row on desktop and a ⋯ menu on touch, never as stacked full-width buttons.
- "+ New" in the top bar opens a menu (lead, quote, client, bid, daily log, snag; C key). Records open in a slide-over first.
- **A real 375 px version.** Every staff role has a bottom tab bar: Home, Leads/Boards/Collect, a centre New button, Projects/Money/Invoices, and More, which opens the sidebar. On a phone, Home is one focus card at a time with a pager, followed by an "Up next" list of compact rows. Before this change it was 11,400 px of stacked cards.
- The guided tour follows the full loop: enquiry → design → approvals → bids → build → handover → paid. It opens from the Home card, ⌘K or the palette, and no longer pops up on its own.

**Product page.** The pinned story now has seven layers: an enquiry card with SLA and remark, a design board with client pins, approval and e-sign, three vendor bids with one awarded, the Gantt, the handover checklist with warranty, and paid invoices. A new "CRM and design" section shows calls mode, a design board, vendor bids and the client's phone approval. Role tabs now cover six people.

Before and after: `before-after/r4/` (r4-after-01..18, r4-compare-1..4). Round 4's "before" is round 3's "after".

**Speed (Lighthouse 12.6, mobile, shared :8140 server without gzip):** index 93–94 across three runs, product 91–94; desktop 100 on both; accessibility 100 and best practices 100 everywhere. With gzip (:8142, as GitHub Pages serves it), index mobile is 99. How:
- The shell's skeleton is pixel-matched to the real Home, with and without web fonts, so CLS is 0.
- The core bundle is preloaded at low priority and runs after first paint.
- GSAP and the rest-bundle prefetch wait 3.5 s after load.
- The first-visit tour no longer auto-opens (its dialog had become the LCP element).
- The product page self-hosts the app's subset fonts and loads GSAP after first paint, so its hero is never held back.

## Round 5: own identity and no demo wording (24 Nov)
- The identity spec now lives in `../ART-DIRECTION.md` (folder root). Studio OS had drifted into Estate CRM's identity (warm paper, terracotta, Newsreader). It is now lacquer teal and brass on limewash, with Eczar for display and Inter Tight for UI. Newsreader files were removed.
- The product page dropped the italic-accent headlines and mono-caps eyebrows. It now has swatch tags, split section heads, a finish board in the hero, a lacquer-night dark band and a designed footer with the single allowed line.
- All visible "demo", "sample" and "fictional" wording is gone. "Reset demo data" is now "Start fresh". Payment details carry only "Portfolio project: no payment is taken." The bank and UTR prefixes are a neutral fictional bank. Interiors uses of "sample" became swatch, test panel or library photo.
- Before and after: `before-after/r5/`.
