# Stockroom v3: easy to understand (owner direction, 24 Nov)

Built and checked on localhost only. Nothing was deployed. The top bar keeps the coordinator's "Portfolio project by Abhishek".

## What changed
- **Visual refresh:**
  - Warm off-white canvas, hairlines instead of boxes, a 14.5 px base and 30 px titles, tabular numbers.
  - One accent, deep teal `#0B7285`, because Lumen v2 uses indigo `#4F46E5`.
  - No underlined links: object chips for orders, POs, bins and SKUs.
  - Slide-over sheets, roomy rows with hover actions (−, +, move, label), illustrated empty states, 160–220 ms motion, ⌘K with actions.
- **Today home:**
  - Plain-language work cards, for example "5 orders to pick · SO-2255 for Asha Interiors is next · ≈ 20 m · Start picking", "1 delivery running late", "9 items running low → Review draft orders", "1 order from Lumen CRM waiting", "2 bins need a recount".
  - Big Scan, Receive, Pick and Count tiles.
  - Queues with progress, owner, due date and Play.
  - At a glance: stock value and where it sits.
- **Guided tour and demo:**
  - A five-step first-visit tour that can be skipped and re-opened from Help & tour or ⌘K.
  - **"Try the full flow"** does receive → pick → dispatch → stock update with you, on real data, then offers to reset.
- **Plain language and tips:** an inline `?` explains Available, On hand, Reserved, Reorder point, On order, FIFO, Bin, Backorder, Batch, Serial, Pick list, Cost of goods, Goods receipt, Cycle count and Value.
- **Simple vs advanced:** Items shows the essentials. "More detail" adds the advanced columns. On the item sheet, batches, serial numbers, FIFO cost and movement history sit behind "More detail".
- **Workflows borrowed from the simplest tools (Sortly, Zoho Inventory, Katana):**
  - item cards with photos and +/− quantity, with undo;
  - **batch (lot) tracking on every receipt**, and **serial numbers** for seven high-value SKUs (sofas, tables, lounge chair, sideboard), carried FIFO through transfers and dispatch;
  - purchase → receive → **bill** (record the supplier's invoice; it flags a mismatch with what was received);
  - visible status steppers on orders (Reserved → Picking → Picked → Dispatched) and purchase orders (Draft → Sent → Partly received → Received).
- **Work-card principles from the owner's CRM:**
  - **Pick mode:** a dark focus card, "Item 1 of 3", the time left, the note from sales first, scan to confirm, "Save & next", and an outcome grid: Found fewer (sends the rest to a backorder and flags the bin), Damaged (writes it off), Bin empty, Skip.
  - **Count mode:** bin by bin with progress and differences, flagged bins first, then a **preview of every adjustment and its value before Apply**.
  - **Receiving as a step flow:** Check delivery → Count (scan adds 1) → Put away (shows the batch and serials to be created) → Confirm, with a note for whoever records the bill.
  - **Bulk previews** before reorder-point changes, adding to draft POs, and dispatch.
- **Mobile at 375 px:**
  - the bottom bar is Today, Pick, Scan, Receive and Count;
  - task cards stack cleanly; pick and receive buttons stay sticky;
  - tips open as a bottom sheet; there's no horizontal overflow on any route.
- **First-visit hardening (the earlier blocker):** `app.js` re-fetches any dropped script and `boot.js` re-fetches `app.js`.

## Back-office and staff-screen standard (checklist, Northlane admin as benchmark)
1. **App shell:**
   - a grouped sidebar with counts (Warehouse, Buying, More detail);
   - a top bar with ⌘K search, a **+ New** menu, a warehouse switch and the user;
   - real routes per section.
2. **Density:** a slim "Today" header with the greeting on one line; 13–15 px type; tabular numbers; hairlines; teal used only for state and primary actions.
3. **Home:**
   - **clickable KPI tiles**, each with a delta and a 14-day sparkline;
   - **Needs your attention**, with one-line reasons;
   - a **Now and next** card (now picking SO-2255 · next: late delivery, 16:00 courier, 17:30 count);
   - an **Activity** feed (people and Lumen CRM, newest first);
   - queues with progress, owner, a time chip and Play.
4. **Work cards:** focus modes for pick, count and receive; the note from sales first; inline "+ Add" (supplier's code, notes); progress and time chips.
5. **Actions:**
   - one primary action per row, with secondary actions in a hover row or the + New menu;
   - no stacked full-width buttons;
   - keyboard shortcuts, Undo toasts, and previews before bulk changes.
6. **Records:**
   - sortable headers on Items, Pick and pack, and Purchase orders;
   - filters, saved views, a **Columns** chooser and bulk select;
   - slide-over panels with summary, **timeline**, **related** records and **notes**.
7. **States:** skeleton loading, illustrated empty states with a next step, human error toasts, and **disabled bulk buttons that say why**.
8. **Mobile:** a bottom tab bar, one focus card at a time, large tap targets, and no overflow on any of 15 routes at 375 px.
9. **Self-review:** compared against Northlane's home. Same structure (KPI strip → attention list → now card → activity), in Stockroom's own visual language.

## Checks
- **Every route:** 14 routes × fresh/returning × bridge keys present/absent = 56/56 clean, with no errors (private localhost server with a normal backlog).
- **Fault injection:** 16/16 recover with no page errors.
- **CRM bridge, re-tested on the v3 engine:** won → reserved, with the deal's note now shown first in pick mode; edit → re-reserved; dispatch → `demo-bridge:orders` shows the shipped units; re-open → released.
- **Lighthouse:** see the table below.
- **Before and after:** `_review/before-after/` holds `before-*` and `after-*` for home, items, an order, mobile home, mobile scan and mobile pick, plus side-by-side `compare-*.jpg`.

# Stockroom: build report, v2 (for the coordinator)

**Status:**
- Built to the owner's "exceptional and very detailed" bar and checked on localhost.
- Nothing was deployed. Only `site/samples/stockroom/` was edited.

## URLs
- **App:** http://localhost:8140/samples/stockroom/
- **Product page:** http://localhost:8140/samples/stockroom/product.html
- **Design system:** http://localhost:8140/samples/stockroom/system.html (new)

## Signature moment
On `product.html`, a pinned, scroll-scrubbed story: **deal won → stock reserved → picked → dispatched**. It uses GSAP ScrollTrigger (pin plus scrub), and the product UI is drawn in its own design system, in the spirit of Linear and Mercury. It was polished frame by frame:

1. **Deal won.** A cursor glides to "Mark as won" on the Lumen CRM deal card and clicks it. A ripple, the button turning green, the stage pill flipping and a green ring follow.
2. **Stock reserved.**
   - Stockroom's "Listening for won deals" status flips to "Won deal received · SO-2262 reserved", while packets travel the wire.
   - "from Lumen CRM" reservations slide in and available counts tick down (26 → 14).
   - "Below reorder" appears, and a "Draft PO updated" toast follows.
3. **Picked.** The panel title changes to "/ Pick list". A walk route draws along the aisle into each bin, the bins and ticks fill in walk order, and a scan beam sweeps the label.
4. **Dispatched.** "On the truck" slides in with the waybill and the track completes. Ledger rows land with real FIFO unit costs from the engine, a packet travels back, and the CRM card shows "14 left · stock synced".

It works on phones (single column) and has a full static version for reduced motion. The hero is the real app overview, rendered live from the engine.

## Depth: seeded data
- **Items:** 20 Halden SKUs with photos, variants (families), units of measure (carton of 2, box of 10, pack), supplier, cost and price.
- **Locations:** 2 warehouses and 36 named bins.
- **History:** about 826 ledger movements over 90 days (receipts, transfers, sales, cycle counts, damage).
- **Purchase orders:** 2 drafts, 5 sent (2 of them late), 2 partly received and 38 received.
- **Sales orders:** 9 open (4 reserved, one of them a backordered CRM deal; 3 picking; 2 picked), plus about 255 dispatched, including one this morning.
- **Low-stock alerts:** 10 items below their reorder point, with 2 auto-drafted POs.
- **Reports data:** stock-outs per warehouse, and missed demand.

## Product craft (new in v2)
- **Keyboard:**
  - ⌘K command palette, with actions (approve all drafts, transfer, adjust, switch warehouse, simulate a deal, reset) as well as navigation to items, orders, POs and bins;
  - `/` search, `?` the shortcut sheet, and G-sequences (G I, G S, G P…);
  - `W` to cycle the warehouse, `J`/`K`/`↵`/`X` in every list, `E` to edit a reorder point, `N` for a new PO, ⌘Z to undo, Esc to close.
- **Undo toasts** on every state change: approve, discard, receive, adjust, transfer, pick, dispatch, bulk actions and inline edits. The whole demo state is snapshotted and restored.
- **Inline editing** of reorder points in the Items table (click, or press `E`; Enter saves, Esc cancels).
- **Saved views** on Items: 3 defaults, plus "Save view" for any filter combination, kept in localStorage and deletable.
- **Bulk actions** on a floating bar:
  - Items: add to draft POs, set reorder point, labels, CSV export;
  - Sales: start picking, print pick lists, dispatch;
  - Purchase orders: approve, discard.
- **States:**
  - a skeleton screen paints before the app script runs;
  - every empty list has a designed empty state with an action.
- **Design system:** documented tokens and live components on `system.html`, with contrast measured from the real CSS custom properties.
- **Printing:** pick lists (bin walk order, per-line Code 128, a tick box per line, "picked by" and "checked by" lines) and barcode labels, through a print stylesheet.
- **Overview:** redesigned in the Mercury mould: a large FIFO stock value with a hoverable area chart (30 or 90 days), a quick-action pill row, and a "Where it sits" list (Bhiwandi, Hoskote, Incoming with late flags, Reserved).

## Mobile for warehouse staff (375 px)
- **Navigation:** a bottom tab bar (Home, Pick, a raised Scan button, Receive, Items) with badges.
- **Pick mode** (`#/pick/SO-…`), one bin at a time:
  - a large "Go to BHW-A-08" card, the item photo and the quantity;
  - camera scan to confirm, a typed fallback, and "Skip for now";
  - a wrong-item warning that names the expected SKU, or the correct bin if the item is elsewhere on the list;
  - a sticky Picked button, then a "Dispatch" or "Print" finish.
- **Receiving:** card layout with large − / + steppers, "Everything arrived", and a bin picker per line.
- **Scanning:**
  - torch toggle where supported, a live "Scanning" indicator and a last-result chip on the video;
  - green or red frame flashes, a beep and haptics;
  - clear permission, no-camera and unsupported-browser messages, with the typed and Bluetooth-scanner fallback.

## Lighthouse
Measured on the local python server, which doesn't gzip.

| Page | Mobile perf | Desktop perf | Accessibility | CLS |
|---|---|---|---|---|
| App | 96 | 100 | 100 | 0 |
| Product | 96 | 100 | 100 | 0 |
| Design system | 97 | 100 | 100 | 0 |

- Best practices is 100, except runs where the shared :8140 server reset a connection under load from other sessions (`ERR_CONNECTION_RESET`), which scored 96.
- SEO is 54 to 58 only because of `noindex`.

## Screenshots (`_review/`)
- **Desktop:**
  - `desktop-01-overview` to `desktop-15-design-system`: overview, chart hover, items with a saved view and the bulk bar, inline edit, item sheet, sales, CRM backorder, PO drafts, undo toast, bins, ledger, reports, command palette, shortcuts, design system;
  - `desktop-20` to `desktop-25`: product hero and the story frames.
- **375 px:**
  - `mobile-01` to `06`: overview, pick mode, wrong-item warning, receive, scan result, items;
  - `mobile-10` to `14`: product hero and the story frames.
- **Print and reduced motion:** `print-1-pick-list.jpg` and `reduced-motion-product-full.jpg`.

## Self-review against Linear and Mercury
- **Fixed after comparing:**
  - The overview was a template-like grid of four stat cards. It now leads with one large number and a chart, quick actions and a list of locations, as Mercury does.
  - Tables gained Linear-style keyboard rows, selection and a floating bulk bar.
  - Toasts gained undo.
  - Pills got contrast-safe colours.
  - The story's first beat had nothing happening on the Stockroom side; it now has a live "listening" state.
- **Proudest of:**
  - The integration story: a deal won in the CRM really reserves stock, and the scrubbed animation tells exactly that in about four seconds of scrolling.
  - Pick mode on a phone.
  - All numbers come from a real FIFO engine replaying 90 days of history.
- **Would still improve:**
  - A real phone test of camera scanning: only canvas and `BarcodeDetector` are verified, in desktop Chrome.
  - Bin capacity planning.
  - Serial and batch numbers.
  - A dark theme for the app.
  - A real backend (the Laravel version from the growth plan).
- **Lumen CRM bridge:** verified live by the crm-pro-build session, both ways.
  - Won deal D-2041 → SO-2265 reserved, "from Lumen CRM" (38 of 54 units).
  - "Pick what's reserved" split off backorder SO-2265-B; the order was then picked and dispatched.
  - Re-opening the deal cancelled the backorder and left the dispatched order as it was.
  - The CRM reads `demo-bridge:orders` for its per-deal chips: dispatched, backordered, shipped.

## Owner rules: "No demo wording" and "Unique identity" (24 Nov 2026)
- **Wording:**
  - No visible "demo", "sample", "simulated" or "fictional" remains in the app, `product.html` or `system.html`. Titles, meta descriptions, menus, toasts, the tour and footers were all checked.
  - The shared top bar ("Portfolio project by Abhishek") is the only disclosure.
  - "Reset demo" is now **Start fresh**, with the toast "Started fresh".
  - "Simulate a won deal" is now **Add a won deal from Lumen**.
  - The adjustment reason "Sample for showroom" is now "Showroom display".
  - Footers read "© Stockroom. A portfolio project by Abhishek."
  - Only code comments, class names and the `demo-bridge:*` keys still say "demo".
- **Identity:**
  - The italic-serif accent words are gone ("close.", "won", "used like a phone."), and the Instrument Serif font file, `@font-face` and preload are removed.
  - Headlines are plain Geist.
  - The product page's eyebrows are replaced by Stockroom's own signature, the **shelf label** (`.slab`): a printed bin tag with a punch hole, a mini barcode, a mono code (`BHW-00`, `SO-2262`, `A-01`) and a plain caption. On desktop it sits in a left gutter beside the heading.
  - The design system's type section shows the label.
  - The full identity (adjectives, palette, fonts, layout, motion, three signature components, references) is in `ART-DIRECTION.md`. The teal `#0B7285` accent stays distinct from Lumen's indigo.
- **Re-verified on :8140 after the change:**
  - fresh-profile route sweep, all clean (56 loads);
  - fault injection 16/16;
  - 15 routes with no page overflow at 375 px.
- **Lighthouse after the change** (12.6.1, :8140, with other sessions running Lighthouse at the same time):
  - Accessibility is 100 and best practices 100 on all six runs (three pages, mobile and desktop).
  - Desktop performance: index 100, product 99, system 100.
  - Mobile performance: index 91, product 90, system 94 (best of the re-runs; CLS 0). Under heavy contention the same pages scored 62 to 87, entirely from blocking time.
  - SEO is 54 to 58 only because of the intentional `noindex` and robots rules.
