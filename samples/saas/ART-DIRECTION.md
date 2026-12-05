# Orbit Assistants: identity

**Soft tech as conversation.** Orbit sells assistants that answer customers at night, so the page itself is a conversation. The customer speaks in ink, the assistant answers in mint, and message shapes are the layout system. The page's light follows its clock: it opens at night, 11:42 pm, and turns white at 9:05 am. There is no grain and one type family is used throughout. The accent follows the business the visitor runs. It is not dark-mode SaaS, not a gradient mesh, and not the lacquer or porcelain palettes of the other product samples.

## Three adjectives
Calm, attentive, quick.

## Palette
| Token | Hex | Use |
|---|---|---|
| Canvas | `#FFFFFF` | Page background from 9:05 am onward |
| Surface | `#F3F6F4` · `#E8EEEA` | Alternate bands, cards, the inside of the phone frame |
| Ink (the customer) | `#0A110F` | Customer bubbles, headings, primary buttons |
| Mute | `#525C58` · `#5C6662` | Body copy, timestamps, captions (AA on both surfaces) |
| Line | `rgba(10,24,18,.09)` · `rgba(10,24,18,.17)` | Hairlines and card borders |
| Mint (the assistant) | `#47E3A5`, soft `#DDFBEF`, text `#08724C`, deep `#04221A` | Assistant bubbles, focus rings, live dots, the default accent |
| Night | `#0B0D10`, text `#EDEEF0`, mute `#9AA0AA`, cards `#12161B` | Every section stamped before 9:05 am: the hero, the night shift, the five jobs |

Trade accents replace mint when the visitor says what they run, and on each trade page. They are registered with `@property`, so they cross-fade rather than snap.

| Trade | Accent | Text | Soft |
|---|---|---|---|
| Clinic | `#60A5FA` | `#1D4ED8` | `#DDE8FD` |
| Salon | `#F0A5C8` | `#BE185D` | `#FCE4EF` |
| Restaurant | `#E8B04B` | `#8A5205` | `#FBEFCF` |
| Real estate | `#5EEAD4` | `#0B6B64` | `#D9F7F1` |
| Construction | `#F59E4B` | `#9A4408` | `#FDEBD6` |
| Online store | `#C8FF4D` | `#4A6000` | `#EEF8CF` |

## Type
- **Geist** (variable, self-hosted Latin and Latin Extended for ₹) for everything. Headings are 600 with tight tracking (−0.045em), and body text is 16 px at 400.
- **Geist Mono** for timestamps, slot values in the read meter and figures in tables.
- No italic and no serif anywhere. Emphasis comes from weight, and from the accent highlight on the h1 tail, used **once per page**.
- `font-display: optional` with a metric-matched Arial fallback, so text never reflows when the font arrives.

## Layout rules
- **Message shapes are the grid.** Bubbles have a 22 px radius with one 6 px "tail" corner on the speaker's side. Buttons share the tail corner, and cards use 24 px. The customer is on the right in ink; the assistant is on the left in the accent's soft tint.
- **Section heads are exchanges.** Each section opens with a customer question (an ink bubble, right, with a timestamp), and Orbit answers on the left with the h2 and the lede. The timestamps run through one night, 11:42 pm, into the next morning, 9:0x am.
- The wrap is 1240 px, sections are padded `clamp(76px, 9vw, 140px)`, and the gutter is `clamp(16px, 4vw, 40px)`.
- Every live assistant sits in a device frame, with a skeleton until the chat engine arrives.
- **The footer is the last message in the thread:** "That's everything, thanks." / "Anything else? I'm here.", with three reply chips and the trade links. There is no wordmark footer.
- At 375 the composer, chips and phones stack in one column. The floating back button tucks away while a chat composer is on screen.

## Motion rules
- **Head reveal:** the question appears, typing dots show for 420 ms, then the answer fades in over 0.5 s. This happens once per head.
- **Trade swap:** a 300 ms cross-fade on the hero, with accent colours easing over 0.6 s. Ease is `cubic-bezier(.16,1,.3,1)`, and only transform and opacity animate.
- **Nudges:** a single "try this" bubble after 20 s idle in view, shown for 8 s, once per session.
- **Load order:** the first screen paints with the page's own two stylesheets and a few small scripts. GSAP, Lenis and the pinned night-shift story load after the largest paint. The chat engine loads only when a phone comes within 320 px of the viewport, or the visitor starts typing.
- **`prefers-reduced-motion`:** no dots, no cross-fades, and a flat, fully readable story.

## Signature components (unique to Orbit)
1. **Tell it your business.** A composer in the hero asks "What do you run?" and the page answers in its own product. The headline becomes "Your Pune dental clinic, answering at 11:42 pm", the accent shifts, and the example questions, night-shift story, live assistant and brief all switch to that trade. It is remembered for the session, with a "Change" link.
2. **Read meter.** Type a message, in English or Hinglish, and watch it become chips: intent, date, time, quantity, money and language, each with a confidence bar. A three-strike dare ends in the hand-over card a real customer would see.
3. **Conversation heads and the last-message footer.** The whole page reads as one overnight thread, from the first question at 11:42 pm to "Anything else? I'm here."

On the trade pages, the **night track** (the same enquiry, frame by frame from 11:42 pm to 9:05 am) and the **back-office inbox** (take over, reply, hand back) carry the same shapes.

## References
The thread rhythm of WhatsApp Business and iMessage (timestamps, typing, read state), the restraint of Vercel's Geist and Linear, and the warmth of a front desk that answers at night. The colours come from each trade's own world (clinic blue, salon blush, restaurant turmeric), not from other software.


## 28 Nov: the night (Fable polish pass)
**The page's light follows its clock.** Orbit's promise is the hours a business is asleep, and the section timestamps already ran from 11:42 pm to 9:16 am, so the page now does too.
- **Night (11:42 pm to 11:46 pm):** the hero, the night shift and the five jobs are dark. The phone is the lit thing in the room (the chat UI stays light, with a glow in the trade's accent). Behind it the logo's orbit is drawn at the size of the room: two hairline rings and a moon in the accent that takes two minutes to go round.
- **Dawn:** a band between the five jobs and the inbox runs from night through the accent's deep, text and soft tones to the morning surface, with the orbit as the horizon, a white disc on it, and "9:05 am · <name> opens the inbox".
- **Morning (9:05 am on):** white, as before.
- **The header keeps the time.** A clock chip beside the logo shows the time of the section in view, with a crescent that becomes a full disc at 9:05 am; the header itself is dark over the night and light after it.
- On phones the hero is ordered claim, lit phone, figures.
- Reduced motion: the moon stays where it is and nothing cross-fades.
