# Lumen CRM Pro — build report (round 2: depth)

Localhost only; nothing deployed. Files: `site/samples/crm/` plus one build helper, `site-src/lab/src/samples/crm-pro-build.sh`.

## URLs
- App: http://localhost:8140/samples/crm/ (production path: static shell → `loader.js` → `app.min.js`). Add `?dev=1` to load the readable sources.
- Product page: http://localhost:8140/samples/crm/product.html
- Good starting points: `#/deals/D-2044` (stage gate), `#/contacts/P-318` (record page), `#/quotes` (open a sent quote), `#/conversations`, `#/calendar`, `#/settings/users` ("View as" Kabir to see an Agent's world), `#/settings/audit`.

## What's in it
**Records (HubSpot/Zoho-style pages).** Contacts, companies and deals each have:
- **Left:** typed properties edited inline (text, number, ₹ currency, date, dropdown, multi-select, user, phone, email), each change with an undo toast and an audit entry.
- **Centre:** Activity (composer plus a timeline filterable by type) and History (field-level audit).
- **Right:** related lists: associations, deals, tasks with reminders, upcoming events, tickets, quotes, notes, files and sequences.
- **Associations:** many-to-many links between contacts, companies and deals, with labels such as Approver, Finance or Referring architect, set from an "add association" dialog.

**Lists.**
- Saved views and filters, including custom fields.
- Sortable columns and inline cell editing (owner, lifecycle).
- Selection plus a bulk bar: assign, tag, lifecycle, enrol in sequence, export, delete (all with undo).
- CSV export of any filtered view.

**Import.** A three-step wizard: upload or paste, map columns (custom fields included), then review duplicates by email or phone and choose merge, skip or create.

**Deals.**
- Two pipelines on a drag-and-drop kanban. Stage gates show on the board, in the stepper and in an inline dialog.
- Halden Supply line items use Stockroom's 20 SKUs verbatim. Stock comes live from `demo-bridge:stock`, refreshing on the `storage` event.
- When a deal is won it is written to `demo-bridge:won-deals` (an upsert by deal id).

**Quotes.**
- Built from a deal's line items. The discount is capped by role.
- GST is split by place of supply: CGST+SGST inside Haryana, IGST otherwise. HSN/SAC codes are shown, with the amount in Indian words.
- A printable, PDF-style document.
- Statuses run draft → sent → accepted/declined/expired. Revisions mark the old quote superseded. Accepting offers to mark the deal won.

**Tickets.** An after-sales service desk: priority, status, owner, internal notes, WhatsApp replies, and links to the project's items.

**Conversations** (built by a fork of this session).
- A shared WhatsApp and email inbox with threads, assign-to, open/pending/closed, snooze and canned replies (the shared templates).
- "Log to record", create-contact from an unknown number, and first-reply timers.
- Keyboard: j, k, e, a, r.

**Calendar** (built by a fork of this session).
- A week view with business-hours shading and a now-line.
- Create from a slot or from any record ("Schedule"). Details panel with mark done (outcome logged, can satisfy the site-visit gate), reschedule, cancel with undo, and drag or Shift+arrows to move.
- An agenda list on phones.

**Automation (from round 1).**
- **Workflow builder:** When → If → Then, with a dry-run tester and a run history.
- **Stage gates.**
- **Sequences:** simulated sends.
- **Scoring and routing:** scoring rules, round-robin, and SLA timers, which now count business hours only.

**Settings.**
- **Users and roles:** an Admin/Manager/Agent permission matrix, enforced across lists, record pages, the board, bulk actions, import/export, quote discounts, automation and reports. "View as" switches user.
- **Editors:** pipelines and stages; custom fields, which appear on records, filters, import and export.
- **Lead sources:** with monthly spend, which feeds source ROI.
- **Business hours:** with a live SLA example.
- **Templates:** with merge fields and a preview.
- **Global audit log:** with filters and export.

**Everywhere.**
- ⌘K search across contacts, companies, deals, notes, quotes, tickets, conversations and events.
- A notification bell: assigned to you, task due, SLA breach, deal won.
- Skeleton states on the first visit to heavy views, and empty states that say what to do.
- A dark theme (T or the moon icon). The design-system tokens are documented at the top of `pro.css`.

**Seed data.** 4 users and 15 companies; 63 contacts; 46 deals (39 Sales, 7 Partnerships); 27 extra associations; 34 quote versions and 12 tickets; 16 conversations and 26 events; 6 workflows with run history; 3 sequences with enrolments; 260+ activities and 130+ audit entries.

**Consistency.** A call logged on a deal appears on the deal, its contact and its company. It also counts in Reports activity and lands in the audit and history tabs. Role scope applies to every list, badge and search result.

## Round 3: v2 design ("quiet objects") and Tasks
**Design v2.** See `ART-DIRECTION-v2.md`. Self-hosted Geist (OFL), 14 px base, warm `#FAFAF7` canvas, hairlines, deep indigo `#4F46E5` used only for intent, tinted pills, object chips (avatar or monogram plus name), gradient avatars, no underlined links. The sidebar has a workspace switcher and Favourites, and when collapsed it shows centred icons, corner badges and fixed tooltips. Page headers are sticky. Clicking a contact, company or deal row (or a board card) opens a slide-over panel with inline editing. ⌘K shows recent records. Applied to every screen and to `product.html`. Before and after pairs are in `before-after/`.

**Tasks (`tasks.js`, `tasks.css`).**
- **Summary strip:**
  - overdue count, with a per-owner breakdown on hover or focus;
  - due today;
  - done today, with a day streak;
  - SLA at risk (links to routing);
  - "Start call queue" with a count.
- **Groups:**
  - Overdue (with "Snooze all"), Today, Tomorrow, This week, Later, No date, and a collapsible "Done today";
  - a task due earlier today reads "2 h late" in amber, and older ones read "3 days late" in red;
  - when nothing is due today, the Today group shows an "inbox zero" state.
- **Rows:**
  - type icon (call, WhatsApp, email, site visit, to-do), priority flag, title;
  - a linked record chip with the lead status or deal stage and the ₹ value;
  - relative due chip and assignee avatar;
  - on hover, a checkbox plus snooze, reassign and open. Snooze offers 1 hour, tomorrow at 10 am, next Monday, or a date you pick;
  - completing a call asks for the outcome in one click (or keys 1–4), then logs it.
- **Views:**
  - My tasks, Team, or one person; filters for type, priority and related record (lead, deal, contact, company); search;
  - List, Board (by due bucket, with drag to reschedule, or by status) and a week Calendar;
  - saved views, including three seeded ones.
- **Bulk actions:** complete, snooze and reassign. Every change has undo and is audited, and reassigning notifies the new owner.
- **Keyboard:** J/K move, X complete, S snooze, A assign, Enter open. These are listed in the ? help.
- **Motion:** the check draws, the title strikes through, then the row collapses, with an undo toast.
- **Phones:**
  - swipe right to complete, swipe left to snooze until tomorrow at 10 am;
  - a full-screen call queue with large outcome buttons pinned to the bottom.
- **Call queue:** a full-screen mode over today's calls and WhatsApps, ordered by priority then due time ("4 of 13").
  - **Shown:** the contact card, the deal stage, value and probability (or lead status, budget and score), the last 3 timeline items, and a call script or the matching WhatsApp template filled in for that person.
  - **Outcomes:** Connected, Not reachable, Call back later, or Not interested, plus a quick note (N).
  - **What an outcome does:**
    - logs the activity to the record's timeline;
    - completes the task and writes the audit entry;
    - creates the follow-up: tomorrow for Connected or Call back later, in 2 hours for Not reachable;
    - moves the lead's status (New → Contacted, or Lost for Not interested);
    - can optionally advance the deal to the next stage, which goes through the same stage gate dialog as the board.
  - **Keys:** 1–4 log an outcome, N opens the note, → skips, ← goes back, Esc exits. Focus stays inside the queue, and a summary appears at the end.
- Screenshots: `tasks-desktop-list`, `tasks-call-queue`, `tasks-mobile`, `tasks-mobile-call-queue`, `tasks-board`, `tasks-calendar`, `tasks-snooze-menu`, `tasks-bulk`, `tasks-overdue-hover`, `dark-tasks-*`.

## Round 4: platform, Marketing & tracking, work cards
**Marketing & tracking** (`mkt.js`, `mkt.css`; sidebar group of the same name). Everything is simulated and labelled "Demo".
- **Overview:**
  - health cards for Pixel (with "last event N s ago"), CAPI, Search Console and UTM capture;
  - Event Match Quality, with what would raise it;
  - the Pixel ↔ CAPI dedup rate and a setup checklist.
- **Meta Pixel:** a live stream from the website (PageView, ViewContent, Search, Contact, Lead) and a Pixel inspector panel.
  - Each event expands to show its params, `event_id`, `fbp`/`fbc`, URL and device.
  - **Simulate a visitor:** ad click with fbclid → landing → search → form → Lead. This creates a real lead in the inbox carrying utm, fbclid, fbc and fbp, and sends a CAPI Lead with the same `event_id` (deduplicated).
- **Conversions API:**
  - **Event mapping:** CRM trigger → Meta event, with a toggle per mapping (Lead, Contact, Schedule, QualifiedLead (custom), Purchase with ₹ value, DisqualifiedLead).
  - **Delivery log:** 200 / 400 status, `fbtrace_id`, retries and latency.
  - **Payload view:**
    - real SHA-256 hashing, shown raw → normalised → hash;
    - `action_source` is `website` or `system_generated`;
    - `event_source_url` and `user_data`, with each field's contribution to match quality;
    - a copyable JSON payload.
  - **Test events:** a test-events mode with its own test code.
  - **Live loop:** marking a deal Won anywhere sends a Purchase into the log, and a toast confirms it.
- **Attribution:**
  - campaign → ad set → ad, with spend, leads, CPL, site visits, cost per visit, won deals, revenue and ROAS (joined on `utm_campaign` and `utm_content`);
  - weekly charts of Meta leads and revenue;
  - the lead record's Source block now shows `utm_content`, landing page, fbclid, fbc, fbp and gclid.
- **Search Console:**
  - 28 or 90 days against the previous period; the queries table never sums to more than the total;
  - top queries, and organic leads by landing page joined from the CRM;
  - page indexing broken down by reason, and sitemaps;
  - URL Inspection with a "Request indexing" queue;
  - Core Web Vitals.

**Platform** (`platform.js`, `builder.js`, `platform.css`):
- **Workspaces from templates:** Services (Lumen Homes), B2B sales (Northwind Cloud, B2B SaaS, seeded) and Agency. Each workspace has its own storage key, pipelines, fields, products and records. Create one from Settings → Workspace or the workspace menu.
- **Objects:** products and price books (Standard, Partner, Annual prepay, USD) and campaigns (members, budget, cost, ROI).
- **Custom-object builder:** fields, plus a relationship to a company, contact or deal. Each object gets a list page, a record page, a sidebar item, search, a related list on its parent record, and appears in the report builder. Seeded objects: Site surveys in Lumen Homes, Subscriptions in Northwind Cloud.
- **Lead conversion:** one dialog creates or matches the company, contact (with a duplicate check, merge or create) and deal.
- **Page layout editor:** drag fields between sections or use the arrow buttons. Two record types, each with its own pipeline and layout.
- **Workflows as a visual flow:** trigger → decision (Yes/No) → actions.
- **Approval processes:** a discount above a role's cap is sent for approval with a reason. The manager approves up to 15% and the admin above that. There is an Approvals inbox with a badge, and both the requester and the approver are notified and audited.
- **Forecast:** by rep or territory, per quarter (closed, commit, best case, pipeline against quota), with forecast-category overrides per deal. Territories and quotas are in Settings.
- **Report builder:** object, columns, filters, group-by and sum/avg/count, shown as a bar, donut or table, then saved.
- **Dashboard builder:** add, remove and reorder widgets made from saved reports.
- **Integrations marketplace:** 12 apps, all simulated.
- **"+ New" menu** in the top bar.

**Work cards** (`work.js` plus the call queue in `tasks.js`):
- **Home** opens with "Needs your attention" (one-line reasons, one action each) and "Now and next".
- **Records** (deal, contact, company) show the **last remark** first.
- **Tasks:**
  - **Queues** are objects with a type (Auto or Campaign), assignees, progress, due date, status and a Play button.
  - **Call focus mode:** a list of everything in the queue, the last-remark callout, a property grid with "+ Add" for missing fields, a dark "Ready to dial" card and an 8-way outcome grid (Connected, No answer, Busy, Switched off, Wrong number, Call back later, Not interested, Visit booked).
  - Each outcome suggests the next step and creates the follow-up.
  - The header shows "Call 1 of 17", "≈ 68 m left", "aim ≈ 4 m", a per-call timer and Pause. At the end there is a hand-over note for the next person.
- **CSV import** previews "What this import does to the CRM" (new, matched, to review, skipped) before **Apply** or **Apply including review**.

**Product page:** positioned as a horizontal CRM platform for any B2B or service business. Lumen Homes remains as one demo workspace. A new animated section, "Every lead tied to the ad or search that brought it", shows the Pixel → CAPI → CRM → Purchase loop.

**Scores:**
- **Lighthouse:**
  - app: mobile 94/100/100/91, desktop 94/100/100/91;
  - product: mobile 93/100/100/91 (90–94 across runs), desktop 100/100/100/91.
- **axe:** clean on every new screen, light and dark (WCAG A/AA).

**Known issue:** opening a deal record by deep link on a 375 px emulated phone leaves the layout viewport at 407 px. Navigating to a deal inside the app is fine at 375 px.

## Round 5: website assistant, Conversations, no demo wording, identity
**Lumen's own assistant:** `samples/assets/bots/agents/lumen.js`, a new agent file; the engine, `ui.js` and `bots.css` are untouched. This is the Lumen Homes design desk.
- **Flows:**
  - price a kitchen, wardrobes, full home, bathroom or painting (scope → size → finish → a range card with GST and a timeline);
  - book a free site visit (area → day → real slots, with taken slots shown as taken → name → phone);
  - show finished homes, filtered by type and budget;
  - look up a project by its LH number.
- **Language:** a knowledge base of 16 answers, plus Hinglish ("kitna lagega", "kal shaam", "ghar aao").
- **Hand-over:** to a person.
- **Leads:** every completed flow calls `bot.lead()`.

**In the CRM** (`chat.js`; hooks in `convos.js` and `bot.js`):
- **Loading and seeding:** the Orbit engine and the agent load on demand. Six real transcripts are seeded by running the agent headless across web chat, Instagram and WhatsApp.
- **Conversations** is now omnichannel (Web chat, WhatsApp, Instagram, Email) and mirrors `Orbit.convos.list()`. The assistant's messages show its cards and quick replies.
- **Thread bar:** shows who is handling the chat. It offers Take over, Hand back to the assistant, Resolve, and Create lead, or a link to the existing lead plus Create deal (the full conversion dialog).
- **Canned replies:** work on every chat channel.
- **Leads:** `Orbit.leads.list()` (agent `lumen`) becomes CRM leads with "from chat" and a transcript link. Several leads from one chat merge into one CRM lead.
- **Chatbot manager → Website assistant:** the agent as a read-only tree (greeting → buttons → flows → each question → result), with intents, the knowledge base and results.

**product.html:**
- **New section:** "A website assistant that books the visit, not just the chat".
- **Launcher:** an indigo light-ring launcher with a dialog panel. The engine loads on first click, or after the first interaction plus idle time.
- **Panel:** a WhatsApp-skin toggle, a single 20-second nudge per session, Esc closes and focus returns to the launcher, and it is full-screen at 375 px.
- **Panel note:** "Scripted assistant · nothing you type leaves this browser".

**No demo wording:**
- Every visible "demo", "simulated", "sample", "fictional" and "design sample" is gone from the app and product.html. Exceptions: the shared top bar, code comments, storage keys, and the hidden `#/integrations-v1` before-shot route.
- "Reset demo data" is now "Start fresh".
- The footer reads "© Lumen. A portfolio project by Abhishek."
- In the B2B template, the sales stage formerly called "Demo" is now "Walkthrough".

**Identity** (`ART-DIRECTION.md`):
- **Type:** Geist, which is shared with Stockroom, the estate CRM and Launch, is replaced by Hanken Grotesk + IBM Plex Mono (OFL, self-hosted).
- **Canvas:** cool porcelain `#F6F7F9` instead of a warm off-white.
- **Product page:** mono-caps eyebrows are now sentence-case indigo labels with a rule. There are no italic-serif accent words.

**Scores:**
- Lighthouse, app: mobile 95–96/100/100/91, desktop 100/100/100/91.
- Lighthouse, product page: mobile 93–95/100/100/91, desktop 100/100/100/91.
- axe: clean on Conversations, the Chatbot page and the product page with the chat open.

## Round 6: finishing pass (25 Nov)
- **Checked:** all 49 routes load with no console errors and no overflow at 1440 and 375, in both the Lumen Homes and Northwind workspaces.
- **Home:** the four KPI tiles open the matching list. "Needs your attention" and "Now and next" come first, followed by a real activity feed (the duplicate "Needs attention" card is gone). The greeting follows the signed-in user, and a dismissible tip points to the workspace template picker.
- **Phones:** a bottom tab bar (Home, Leads, Tasks, Chats, More). One rule (`#view{position:relative}`) stops hidden helper text from stretching the document. That fixes the Tasks page scrolling into blank space and the deal deep link that opened at 407 px, so the earlier "known issue" is closed.
- **Lists:** a "Columns" menu on contacts, companies, deals, leads, quotes, tickets, products and campaigns. The choice is remembered for each list.
- **Approvals:** the "big deals need an admin before Won" rule is now enforced, with a ₹20 L default that can be edited in Settings. Non-admins get a request dialog, a banner appears on the deal, and the admin's Approve closes the deal automatically when its stage gate allows it. A pending request is seeded.
- **Workspaces:** the website assistant and its chats appear only in the Services workspace. Host names and the quote seller follow the active workspace, and the breadcrumb shows the workspace name.
- **Fixed on phones:** the approvals filter, the sitemap and record-type tables, and the threshold sentence now fit at 375 px.
- **Left:**
  - territories are assigned per rep, not yet matched by city;
  - the Marketing campaign, page and query names in the non-Services workspaces are still the interiors ones;
  - reports have no CSV export;
  - layouts are editable only for deals.

## System flow
WhatsApp or website lead → score → round-robin assignment → business-hours SLA timer → workflows (first reply, task, sequence) → conversation → contact and deal → site visit (calendar) unlocks Proposal → quote with GST → accepted → Won (token-advance gate) → stock reserved in Stockroom.

## Lighthouse (localhost; Python's server doesn't gzip)
| Page | Mobile perf / a11y / BP / SEO | Desktop |
|---|---|---|
| App (v2 + Tasks, bundle v14) | 97 / 100 / 100 / 91 | 100 / 100 / 100 / 91 |
| product.html (v2) | 94 / 100 / 100 / 91 (89–94 across runs) | 100 / 100 / 100 / 91 |

axe-core also reports Tasks clean (list, board, calendar and call queue; light and dark; 1440 px and 375 px), apart from the site-wide `region` rule on the portfolio bar.
SEO 91 is only the site-level `robots.txt`. No headless browsers were left running.

## Screenshots (`_review/`)
- **Desktop:** `desktop-01-deals-board`, `02-stage-gate`, `03-contact-record`, `04-quote`, `05-roles-permissions`, `06-conversations`, `07-calendar`, `08-workflow-builder`, `09-reports`, `10-dark-deal`, `11-contacts-bulk`.
- **Mobile:** `mobile-01-deal`, `02-lead-call`, `03-conversations`, `04-tasks`.
- **Product page:** `product-*` (from the fork).

## Notes
- **Rebuild:** after editing any app source, run `bash site-src/lab/src/samples/crm-pro-build.sh`. The file order comes from `SRC`/`CSS` in `loader.js`.
- **The shared :8140 server drops connections in bursts.** Python's `http.server` has a backlog of 5, so dev mode (24 files) or several sessions at once get resets and spurious 404s. The production path loads only 2 files and is fine. If something looks unstyled or missing, reload.
- **Demo state** lives in `lumen-crm-demo-v1` as `S.pro` (v2). Reset demo data reseeds everything except the bridge keys.
- **Not done:**
  - real email/WhatsApp sending, and a backend;
  - month view and recurring events in the calendar;
  - snoozed conversations don't reopen automatically.
- **Possible next steps:** per-team pipelines, field-level permissions, and approval flows for discounts over a role's cap.
