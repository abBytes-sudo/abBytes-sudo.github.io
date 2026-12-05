# Studio OS (Marlow & Reed): identity

**Lacquer and limewash.** This is the software of an interiors studio, so it borrows from the studio's own material board: a lacquered joinery colour, brushed brass hardware, smoked oak, a limewashed wall and terrazzo. It is not cream paper, not terracotta (Estate CRM's) and not porcelain-and-indigo (Lumen's).

## Three adjectives
Tactile, precise, unhurried.

## Palette
| Token | Hex | Use |
|---|---|---|
| Limewash (canvas) | `#EEF0EC` | App and product background: cool grey-green, never cream |
| Surface | `#FFFFFF` / `#F6F7F4` | Panels, cards, documents |
| Ink | `#141C1A` · `#36403D` · `#57615D` · `#5F6965` | Text, from headings to hints (all AA on both canvases) |
| Line | `#DCE0DA` · `#CDD3CB` | Hairlines |
| Lacquer teal (brand) | `#0E5C57`, hover `#0A4743`, tint `#E1EEEB` | Primary actions, focus, selected states |
| Brushed brass | `#B07D2A`, text `#7A5512`, tint `#F4ECDD` | Section numbers, swatch tags, details. Never a button. |
| Lacquer night | `#0F2B28` | Product page dark band and footer |
| Smoked oak / slate / fired clay | `#6E5038` · `#4B5A57` · `#9C5B3E` | Swatches only |
| State | ok `#1E7346`, warn `#875600`, bad `#AE271E`, info `#2A5A90`, review `#5E449C` | Always with a word or glyph |
| Dark theme | canvas `#0F1615`, surface `#151D1B`, accent `#5CC3B6`, buttons `#11706A` | Documents stay paper-white with the light brand |

## Type
- **Inter Tight** (variable, self-hosted subset with ₹) for all UI: 14 px base, 24 px / 600 page titles, tabular figures.
- **Eczar** (Rosetta, OFL, variable 400–800, self-hosted Latin plus Latin Extended for ₹) for display: product headlines at 600, document titles, record names in slide-overs and money totals on documents. It is used upright only. There is **no italic accent word anywhere**, and emphasis comes from weight and size.

## Layout rules
- App: a 244 px sidebar, a 56 px top bar, a content grid of `minmax(0,1fr) 340px`, a 4 px spacing grid and 8/12 px radii. Phone: a bottom tab bar and one focus card.
- Product page: **split section heads** (heading left, intro right) instead of eyebrow, heading, paragraph, grid. A 1200 px wrap. Screenshots are cropped to the content area when they are small and never show the sidebar at thumbnail size.
- One dark band (lacquer night) near the end and a lacquer footer. Everything else sits on limewash.

## Motion rules
- 120–200 ms with ease-out-expo, transform and opacity only. Nothing bounces except stamps (Paid, Accepted, Awarded, Handed over), which land once.
- The product page loads GSAP only after the first paint. The pinned seven-stage story scrubs with the scroll. There is no hero intro animation, so the first screen is never held back.
- `prefers-reduced-motion` gives a static, fully readable stack.

## Signature components (unique to Studio OS)
1. **Swatch tag:** a material chip, a brass section number and a sentence-case label. It replaces mono-caps eyebrows on the product page.
2. **Finish board:** the hero's list of finishes with codes (LQ-01 Lacquer teal … TZ-05 Terrazzo). On a phone it becomes swatch chips. The footer repeats it as a seven-colour band.
3. **Room-by-room approval:** renders with numbered client pins and a Draft → With client → Approved stepper per room. It is the product's own UI and shows up in the app, the client link and the story.

## References
The joinery and finish boards of Delhi NCR design-build studios, Linear's density for the app, and Attio's slide-over records. The colour comes from lacquered cabinetry and brass hardware, not from other software.
