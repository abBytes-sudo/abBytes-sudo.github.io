# Concept C · Horizon

**URL:** http://localhost:8140/next-concepts/c/ (the earlier concept C, "The Line", is set aside in `../c-line/`)

## The idea
His black hole, taken as far as it goes: it is no longer an object in the hero, it is the site. The hole is the one system that pulls everything in. Outside it, the mess is in orbit: "missed call", "follow up??", "leads_FINAL_v7". You can name your own mess and throw it in. Scroll is gravity. Each project swings to the front, and as you move on it is stretched and pulled into the hole. At the end you fall through the horizon yourself, the screen cuts to white, and inside everything that fell in is laid out in order, including whatever you threw.

## Why it fits him
- He likes his black hole. This keeps his signature and his gold-to-magenta light, and changes its job from decoration to story.
- "Every mess is a system nobody has drawn yet": the mess orbits outside; the system is what is past the horizon.
- The live hero already counts "leads captured". Here the visitor does the capturing, with their own mess, and it follows them to the contact link.

## Jaw-drop moments
1. **A real lensed black hole.** One fragment shader marches each ray of light along a bent path (Schwarzschild, rs = 1), so the disk wraps over the top of the shadow and the stars smear around it. Not a sprite, not a video.
2. **Throw a mess in.** Type it and press Enter, or drag across the hero to fling one. Chips follow Newtonian orbits with a little drag, spiral in and are counted. Yours shows up inside ("You threw in ... It has a place in here now") and becomes the subject of the email link.
3. **Scroll is gravity.** 23 projects on an inward spiral; the one in front is lit and captioned, the one you just passed is spaghettified into the hole.
4. **Through the horizon.** The camera dives, the shadow swallows the screen, and a white disc opens from its centre into the ordered half of the site.

## Identity
- **Palette:** void `#050408`, light `#F4F1EA`, accretion gold `#F4B556` to magenta `#FF4FD8` (his own mark's colours), and plain white with ink `#0E0C12` inside.
- **Type:** Bricolage Grotesque (display), Jost (text).
- **Motion:** orbital outside (nothing moves in straight lines), still and gridded inside. One hard cut between them.

## The project browser
Outside: the orbit (arrow keys, the caption's buttons, or click any card to bring it to the front). Inside: a plain grid of all 23 with filters, which is also the keyboard, screen-reader, no-WebGL and reduced-motion path.

## Performance and fallbacks
- No libraries: one script and one shader; cards and chips are ordinary DOM elements moved with transforms.
- The shader renders to a capped pixel count (about 460k on desktop, 300k on phones) and drops resolution by itself if frames run slow. It stops when the section is off screen or the tab is hidden.
- First paint is HTML over a poster of the first frame.
- Reduced motion or no WebGL: the poster stays as a still, the fall is removed and the grid is the index.

## References (for the mechanic only)
- His own black hole on the current homepage (the starting point, not the look).
- Igloo Inc: scroll as a camera move, ending somewhere new.
- Bruno Simon: physics you can play with before you read anything.

## Not verified
- Frame rate on real phones and integrated graphics (130 ray steps per pixel is the cost; the resolution cap is the safety valve).
- Dragging to fling is mouse-only; on touch the button does it.
