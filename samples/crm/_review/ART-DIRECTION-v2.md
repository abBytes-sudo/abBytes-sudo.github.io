# Lumen CRM Pro — art direction v2: "quiet objects"

**The problem (owner):** "looks like older software you'd see behind the counter." The causes in v1:
- underlined links;
- 13.5 px type with flat hierarchy;
- default bright blue;
- boxed grey cards and grey table headers;
- generic badges;
- everything at the same weight.

**The idea:** records are *objects*, not text. Every person, company and deal appears as a small, recognisable object: an avatar or monogram, a name, and a stage pill with its value. They sit on a calm, warm canvas with hairlines, generous space, and one deep indigo accent used only for intent. The chrome steps back so the data can lead.

## What we took from the references (studied 24 Nov 2026; principles only, nothing copied)
| Reference | Lesson |
|---|---|
| **Twenty** | Table cells are chips: company logo tile plus name, URL in a pill, owner avatar chip. Column headers carry tiny icons. The sidebar has a workspace switcher, Favourites, then Workspace. Rows are 32–40 px with checkboxes. |
| **Folk** | Soft tinted status pills (peach "Warm", sky "Push to campaign"); monospaced amounts; hairline-bordered cards; muted line icons beside every field. |
| **Attio** | Monochrome restraint; the record page as an object with attribute rows; one accent; space instead of boxes. |
| **Linear** | Density with calm; sticky headers; keyboard hints in menus; ⌘K as the primary navigation; motion short and ease-out; slide-over panels. |

## System
- **Type:** Geist (self-hosted, variable) for UI and headings; Geist Mono for IDs, SKUs, timers and money.
  - Scale: base 14/1.5; meta 12.5; section 15/600; page title 28/600 with −0.03em tracking.
  - Tabular numbers on all figures.
- **Colour:**
  - canvas `#FAFAF7`; surface `#FFFFFF`; hairline `rgba(20,20,26,.07)`, strong hairline `.12`;
  - ink `#18181D`, ink-2 `#3D3D46`, muted `#696973`;
  - one accent, **indigo `#4F46E5`** (hover `#4338CA`, tint `#EEF0FE`), used only for the current place, primary actions, focus and selection;
  - status pills are tinted (background about 11%, text about 70% toward ink);
  - a dark theme with the same roles (canvas `#0F0F12`, surface `#16161A`, accent `#8B87FF`).
- **Objects:**
  - people: initials on a soft two-tone gradient generated from the name;
  - companies: a saturated monogram tile;
  - record references: chips (`.ochip`) with no underline and a hover tint;
  - deals: a stage pill plus a ₹ value in mono.
- **Layout:**
  - 8 px grid; page padding 28–32 px;
  - sticky page header (title, view tabs, actions);
  - sections divided by space and one hairline; cards only for real groups, with 12 px radius, hairline border and no shadow;
  - shadows only on floating layers (menus, panels, dialogs, toasts).
- **Tables:**
  - 44 px rows, sticky header with no grey fill, zebra-free;
  - checkboxes appear on hover or when selected; row actions appear on hover at the right;
  - clicking a row opens a **slide-over panel**, and the name opens the full page.
- **Sidebar:**
  - a workspace switcher at the top, then **Favourites** (pinned records), then Workspace / Records / Automation / Insights with quiet 11.5 px labels;
  - counts in quiet grey numbers; the accent badge only for "needs you" (new leads, unread conversations, tasks due);
  - collapsed state: centred 16 px icons, corner dots, and fixed-position tooltips.
- **Icons:** one line set at 1.5 px stroke, 16 px in UI.
- **Motion:**
  - 150–220 ms ease-out on hover, panels and menus;
  - FLIP when items move between groups or columns;
  - skeletons shaped like the final layout; toasts with undo;
  - nothing bounces; reduced motion is instant.
- **Empty states:** an icon composed on a soft tile with concentric hairline rings, one sentence and one action.
- **Quality details:** keyboard hints in menus; ⌘K with recents, actions and search; an accent focus ring (2 px with offset); radii 8 px for controls, 12 px for cards and panels.
