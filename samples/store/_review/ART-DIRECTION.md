# Northlane — art direction (storefront + back office)

Northlane is a small Indian clothing and accessories label: three family workshops (Jaipur leather, Ludhiana knits, Tiruppur cotton), a studio and warehouse in Jaipur, and one online store. It sells to people who buy fewer, better things. Two surfaces, one brand:

| | Storefront (`store/`) | Back office (`orders/admin.html`) |
|---|---|---|
| Who | Customers browsing on a phone at night | Ananya (founder) and Kabir (ops) running the day |
| Mood | Editorial, slow, warm paper | Calm, exact, quiet confidence |
| References | Print fashion magazines; the existing AW26 hero film | Linear (density, keyboard-first, hairlines), Mercury (calm, generous whitespace, soft neutrals) |
| Motion | Expo/power4, 1–1.6 s, masked line reveals | 120–240 ms, ease-out, nothing decorative except the Journey view |

## Shared tokens
- **Ink** `#13110F`, **paper** `#F5F2EC`, **rust accent** `#9C4A2B`. Rust is the only accent on both surfaces and is used sparingly: primary action, progress, the moving parcel.
- **Serif** Cormorant Garamond (display, product names, greetings). **Sans** Hanken Grotesk (UI, body). **Mono** JetBrains Mono (AWB numbers, SKUs, keyboard hints) in the admin only.
- Money is Indian rupees with Indian digit grouping (`₹12,450`), prices inclusive of GST. Dates read like a person wrote them: "Tue, 24 Nov · 4:12 pm".

## Storefront
- Keep the AW26 system as it is: square corners, 1 px rules instead of boxes, giant serif display against 12 px tracked uppercase labels, images that bleed.
- New pages (account, checkout steps, search) use the same language: no cards with shadows, no pills. Steps are numbered like magazine sections ("01 Delivery").
- Stock and urgency are honest and quiet: "2 left in M", never countdown timers.
- Demo labelling is explicit but small: a thin "Demo payment — nothing is charged" rule above the pay step, "simulated" on messages.
- 375 px is designed, not shrunk: sticky bottom buy bar, single-column checkout with a collapsible summary, 48 px tap targets.

## Back office
- **Canvas** `#F7F6F3` (light) / `#111110` (dark), **surface** white / `#191918`, hairline borders `rgba(19,17,15,.09)`. 6 px radius on controls and panels, 4 px on badges. No gradients, no glass, no heavy shadows: one soft shadow for floating layers (palette, menus, modals).
- **Layout**: a 232 px sidebar (sections + saved views + shortcuts), a 52 px top bar (search / ⌘K, theme, "Open store"), content at a 1200 px measure. On phones the sidebar becomes a sheet and tables become stacked rows.
- **Type scale**: 12 / 13 / 14 / 16 / 20 / 28 px, sans 450–550 weights, tabular numerals everywhere numbers line up. The serif appears only for the greeting, product names in the CMS and the Journey view headline.
- **Status language** is one system: a 7 px dot plus a word. Unfulfilled (amber), Partially fulfilled (amber, half dot), Fulfilled (ink), In transit (rust), Delivered (green), Cancelled (grey), Return requested (violet). Payment: Paid, Pending, COD due, Partially refunded, Refunded.
- **Craft**: every list has a skeleton, an empty state with one useful action, keyboard shortcuts (`⌘K`, `g o`, `j/k`, `x`, `e` to fulfil), bulk actions, saved views, an audit log, and undo on destructive or inline edits.

## Signature moment: the order journey
A dark, full-bleed map of India drawn only from city lights (about 90 cities projected from real coordinates, no borders drawn). The camera (SVG viewBox) eases from the Jaipur studio to the carrier hub and on to the customer's city while a rust parcel travels a glowing arc; the last mile drops into a street grid and a van reaches the door. A synchronised timeline on the right ticks off scans with timestamps. Play, pause, scrub, 1×/2× and "live" modes; reduced motion shows the final frame with the full timeline.
