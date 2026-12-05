# Lumen CRM Pro: art direction

## The one idea
**"Paper, ink and one cobalt light."** Lumen is a quiet, dense work surface for people who live on the phone and on WhatsApp all day. It looks like a product built by a funded team that cares about type and spacing, not like an admin template. Nothing glows, nothing bounces, and every pixel of colour means something (a stage, a source, a warning).

References and what we take from each (capabilities and principles only; no layouts, names or wording copied):

| Reference | What we take | What we refuse |
|---|---|---|
| Attio | Record pages as the centre of gravity: an attribute column, a timeline, and related records side by side. Monochrome UI where data carries the colour. | Their sidebar layout, their object names, their illustrations. |
| Linear | The product as the hero of the marketing page; calm density; keyboard-first (⌘K, G-chords); motion that is short and confident. | Dark-mode-only purple gradients, their tilted-screen hero. |
| Stripe | A living gradient behind the hero, cheap enough for phones (a tiny WebGL canvas, upscaled, paused off-screen, static on reduced motion). | Their colour story, wave shape and typography. |
| HubSpot / Zoho (features only) | Contacts, companies, deals, multiple pipelines, workflow rules (trigger, conditions, actions), stage gates, sequences, scoring, round-robin, SLA, reports. | Any UI, naming ("Blueprint" stays only as a concept in the docs; in the product it's called **Stage gates**), copy or icons. |

## App (index.html)
- **Canvas:** warm paper `#F6F6F3`; surfaces white; hairlines `#E7E6E0`. No drop shadows on cards; one soft shadow only on things that float (drawer, menus, the dragged card).
- **Ink:** `#15171C` text, `#5F636D` secondary. All body text passes 4.5:1.
- **One accent:** cobalt `#2B59FF` for the current place, the primary action and focus. Green only means *won / healthy*, amber only means *at risk*, red only means *breached / blocked*.
- **Type:** Geist (UI) and Geist Mono (IDs, SKUs, field keys, code-like values). 13.5 px base, tabular numerals everywhere, tight headings (−0.02 em). Page titles 22 px semibold; no giant type inside the app.
- **Shape:** 8 px radius on cards, 6 px on controls, pills only for stages and statuses. 1 px borders instead of boxes inside boxes.
- **Density:** 32–36 px table rows, 44 px tap targets on touch layouts. Record pages use a three-zone layout: attributes (left), timeline (centre), related (right), collapsing to tabs under 900 px.
- **Signature details:**
  - IDs and SKUs in mono with a faint chip (`D-2041`, `HS-LT-014`).
  - The **stage gate**: a locked step in the deal stepper with a small padlock and a plain-language reason ("Proposal needs the site-visit outcome"), and an inline form to satisfy it right there.
  - The **workflow canvas**: a vertical spine of When → If → Then cards joined by a 1 px line with a moving dot when a rule runs.
  - Live SLA timers that tick in mono and change colour at 50% and 100% of the target.
- **Motion:** 160–450 ms, `power3.out` / `expo.out`; FLIP for cards moving between columns and widgets being reordered; nothing loops inside the app except SLA timers. `prefers-reduced-motion` removes all transforms; state changes stay instant and visible.

## Marketing page (product.html)
- **Night version of the same brand:** ink `#0B0D12` background, paper-white type, cobalt plus a warm amber secondary only inside the shader.
- **Hero:** left-aligned headline (clamp 44–92 px, Geist 600, −0.035 em), one quiet sentence, two buttons. Below it, the **real app UI as the hero**: a full pipeline board drawn in HTML that runs by itself (cards slide between stages, values tick, a WhatsApp lead arrives and gets scored and assigned).
- **Background:** a slow cobalt-to-amber "light leak" fragment shader on a tiny canvas (about 1/6 resolution, upscaled by CSS), 30 fps cap, paused when off-screen or the tab is hidden, a static CSS gradient on reduced motion or without WebGL. No blur filters, no blend modes.
- **Pinned feature tour:** the app frame stays pinned while five chapters scroll past (Inbox → Scoring and routing → Deals and stage gates → Automations → Reports); the frame swaps panels with a short cross-fade. Under 900 px it becomes a normal stacked story.
- **India angle:** one band in plain words: WhatsApp first, calls logged in two taps, site visits as a real stage with an outcome, ₹ and lakh/crore formatting, GST on line items.
- **Footer:** giant "Lumen" wordmark, credits, the small sample notice.

## Words
Short, specific, human. "First reply in 15 minutes" beats "Supercharge your sales". No invented customer logos or fake testimonials; demo numbers are labelled demo.
