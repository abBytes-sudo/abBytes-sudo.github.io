# Portfolio "next": art direction

**Idea.** His line is "Every mess is a system nobody has drawn yet." So the hero object *is* that sentence: one glossy black
cable, tangled, that untangles itself into a clean trefoil knot while leads (small cobalt beads) start flowing
along it. Press and hold to make a mess again; let go and watch it put itself back in order. It is small, his own, and it
says what he does without a word of copy. (References used for the *mechanic*, not the look: Messenger by abeto — one small
3D object carries the page; Bruno Simon — the object is a toy you want to touch; Igloo — a material transition.)

**Palette.** Steel paper `#ECEEF1` and ink `#0E0E10`, one signal colour, cobalt `#2741FF`, for the beads, links and focus.
Deliberately cool, so the portfolio doesn't share the cream/bone ground of Northlane, Aaranya or Sthira; the dark sample
screenshots sit on it like prints on a light table.

**Type.** Inter Tight (variable, self-hosted) for everything, tight tracking on display (-0.05em); JetBrains Mono only for
figures and dates. **No italic-serif accent word.** The one emphasis device is the hero's own: the word is set in cobalt with
a drawn cable under it (a small loop that runs out straight), so every heading quietly repeats the untangling idea.
Section numbers sit in the margin as a short label under a cobalt rule, not as mono-caps eyebrows. Nothing under 12 px.

**Signature devices (all of them his own, none borrowed from a sample).**
1. *The cable.* One glossy black cable, tangled, that untangles into a clean trefoil while cobalt leads flow along it;
   press and hold to make a mess. The headline answers: while you hold, the cable under "drawn" goes to a scribble.
2. *The signal rail.* On wide screens a hairline runs down the left margin with a cobalt bead at your scroll position and a
   tick per section: the same cable, continuing through the whole page.
3. *Palette chips.* Every row of the case index carries two chips, the build's own ground and accent, so the index reads
   as sixteen identities side by side; the floating hover window takes that accent as its edge.
4. *The case index.* One row per build with a floating window that scrolls through the real site on hover (desktop) and a
   small scrolling thumbnail on phones. Client work comes first and is labelled with its dates; own builds say "Own build".

**Identity registry entry.** Portfolio: *switchboard*. Steel paper `#ECEEF1`, ink `#0E0E10`, cobalt `#2741FF`; Inter Tight
only; the cable as the one emphasis device; hairlines and a 2 px radius. Not cream, not italic-serif, not mono-caps eyebrows.

**Grid.** 12 columns, 4vw outer margin, 1 px rules instead of boxes, radius 2 px (pills only for filters).

**Motion.** Expo-out, 0.6–1.2 s. The only scroll-linked thing is a gentle parallax of the hero object; everything else
reveals once. Index rows show a floating window that scrolls through the real site on hover (desktop) or in place (phone).
No full-screen blur, blend modes or backdrop-filter. Reduced motion: a still poster of the untangled loop, no hover film.

**Performance.** HTML + CSS first paint with a poster of the tangled cable; three.js takes over from that exact frame
after first paint (first pointer move or 5 s on desktop, first touch or scroll on phones) and only renders while the
hero is on screen. Poster and canvas share a fixed 6:5 box so the hand-over doesn't jump.
