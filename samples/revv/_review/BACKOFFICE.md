# Revv back office, chat and identity pass (24 Nov 2026)

Before: `backoffice-before-*` (giant "REDLINE pipeline" / "APPROVALS queue" headlines, boxed KPIs, three boxed buttons per lead,
big orange buttons per approval row, an empty week grid). After: `backoffice-after-*` at 1440 and 375.

## Dealer app (`dealer.html`, `dealer.js`, shell `bo.js` + `bo.css`)
- App shell: sidebar with counts, dealer switch, Cmd+K palette (`/` too), "+ New lead", live dot; 375 px bottom tabs.
- Today: greeting line, four clickable KPI tiles with deltas and sparklines, "Needs you now" (buyer waiting > 2 h, a ride
  within 3 h, a listing blocked on its report, finance quotes owed, chats waiting, stale stock), now-and-next strip, activity.
- Calls focus mode: "Ready to call 1 of N", last message first, outcome grid (Booked test ride with a slot picker, Wants
  finance quote, No answer = back in 2 h, Lost: price, Sold), note, Save & next. Keys 1–5, S, Enter, Esc. Undo on every save.
- Pipeline: compact board, drag between stages, one next step per card plus ⋯, source filters, board/list, lost toggle;
  lead slide-over with vehicle, chat thread + reply, finance quote calculator (send = logged + moved), timeline, notes.
- Inventory: sortable table with photos, days in stock, views, leads, lead rate, price-drop suggestions, bulk select with a
  preview dialog before price changes and Undo; cards at 375.
- Test rides: agenda and day view (time grid, now line, tap a free hour to book).
- Conversations: chats from the Revv assistant (Orbit engine, lazy-loaded) with take over / reply / hand back / resolve.
- Commission: a monthly statement (1.5% + 18% GST), statement history, Download PDF (print), record payment.

## Admin (`admin.html`, `admin.js`)
Moderation focus mode (listing preview beside 7 checks, Approve / Request changes / Reject with reason chips, then next;
A / C / R / S keys; approve is blocked with a reason until blocking checks pass), dealer KYC with five-step progress and
document previews, an inspector board (drag or Assign menu, daily capacity, city warnings), marketplace health
(tiles, leads per day by source, funnel, dealer table with reply-time flags).

## Chat assistant ("Pit crew")
`samples/assets/bots/agents/revv.js` (new file; engine untouched) + `revv/concierge.js` + `revv/concierge.css`, on all six
public pages. Rev-counter launcher (needle blips to the redline), shift-light typing LEDs, timing-screen cards.
Flows: inventory search from a sentence ("bike under 20 lakh, low km"), page-aware greeting and report Q&A on vehicle
pages, EMI, test-ride booking into the dealer's real free slots, instant valuation + free inspection booking (lands on
the admin inspector board), dealer handover. 20 FAQ entries, Hinglish ("kitne ka hai", "test ride kal subah").
Every booking lands in the dealer pipeline as a "Chat" lead with a transcript link. Screens: `chatbot-*`.

## Identity and wording
- The "WORD *italic word*" headline counter is now a telemetry readout tag (lit LED + mono channel label) on every page.
- Removed "design sample", "fictional", "(demo data)", "demo estimate", "Reset demo data" and "Book … as a buyer (demo)"
  from visible text, titles and meta. Footer credit: "© Revv. A portfolio project by Abhishek."
- Lighthouse mobile: dealer 93 / a11y 89→fixed (button name, dim-text contrast), admin 94, vehicle page 83 (LCP is the hero
  photo; the chat engine loads only on click or after 4 s idle).
