# PCC build history

> Moved here UNEDITED from `README.md` on 2026-11-26 (Gate 6.3). Every phase and gate write-up: what was decided and why. README.md is now the short user guide.

## What's built (Phase 1 — Foundation, Phase 2 — Portfolio, Phase 3 — Documents, Phase 4 — Daily Log,
Phase 5 — Risk Register, Phase 6 — Meetings, Phase 7 — RFI / Technical Query Management,
Phase 8 — Change Management, Phase 9 — Basic Reporting, Phase 10 — Backup & Recovery,
Phase 11 — Photos on Daily Log, Phase 12 — Blobs-only IndexedDB migration — Tier 1 complete)

**Project assignment is mandatory everywhere it applies** (Documents, Daily Log, Risk Register) — no
"Unassigned" option anywhere anymore. Started as a Risk Register fix, then applied consistently across
every module rather than left as a one-off, since an entry with nowhere to surface defeats the point of
a tracker.

- App shell: sidebar, title-block header, footer
- Light/dark theme, persisted
- Toast notification system
- Hash-based routing (`#/dashboard`, `#/settings`, etc. — necessary since there's no server for real
  path-based routing under `file://`)
- Data layer: single JS object → localStorage autosave → export/import to one JSON file, with schema
  migration so older exported files upgrade cleanly (now at schema v4)
- Settings page: company name, data export/import/reset
- **Portfolio**: full project CRUD — add, edit, archive/unarchive, search, filter by status, all 19
  spec'd fields, plus an expandable Details panel per project showing every field
- Dashboard shows real portfolio health (active/on-track/at-risk/critical counts) and a recent projects
  list
- **Documents**: upload a document, attach it to a project (or leave unassigned), categorize it. All
  three formats extract client-side, no internet needed:
  - **Excel** (.xlsx/.xls) — SheetJS reads the sheet, previewed as a table, saved as structured rows
  - **Word** (.docx) — mammoth.js extracts the raw text
  - **PDF** — pdf.js extracts text per page (won't work on scanned/image-only PDFs — no text layer to
    read; that would need OCR, a different and heavier problem)
  - **The original file itself is stored**, not just referenced — as a base64 data URI alongside the
    extracted data, in the same JSON that autosaves and exports. An **Open File** button on every
    document reconstructs and opens/downloads the exact original (PDFs render inline in a new tab;
    Word/Excel typically download, since browsers don't render those natively — normal, not a bug)
  - Saved documents have a **View/Hide** toggle to see the extracted data/text again later
  - **Delete** removes a document, its stored file, and its extracted data — with a
    confirmation prompt, matching every other register's delete pattern. Also cleans up
    the id from the parent project's `attachments` array so nothing goes stale.
  - **Portfolio's Details panel** lists a project's attached documents with their own Open File buttons,
    so you can see and open what's attached without leaving the project view
  - **Export Archive**: one click (per project, from its Details panel, or "Export Document Archive" in
    Settings for everything at once) downloads a real `.zip` with a folder per project, containing the
    actual attached files — unzip it onto your pen drive for a browsable, organized document archive
    outside the app, or as a growing portfolio over time
- **Daily Log**: one entry per project per day — weather, manpower, equipment on site, visitors,
  deliveries, activities, safety notes, incidents, general notes. Incident badge on the card so you can
  scan for days with problems without opening each entry. Search across activities/notes/weather, filter
  by project, edit, delete. **Photos aren't attached here yet** — deferred rather than rushed; when
  added it'll reuse the same file-storage pattern already built and tested for Documents.
- **Risk Register**: unified Risk / Issue / Opportunity register (one shape, distinguished by type,
  rather than three near-identical modules). Probability × impact **heat map** using the standard 3×3
  risk matrix — click a cell to filter the list to that combination. Severity (Low/Medium/High) is
  derived automatically from probability and impact, not entered by hand. Owner, mitigation/response,
  status (Open/Mitigating/Closed — closed items hidden by default so the working list stays relevant),
  search, filter by type/status/project. **Project assignment is required**, not optional — an
  unassigned entry has nowhere to surface and defeats the point of a tracker; this was flagged after the
  first version shipped with an "Unassigned" option, matching Documents' pattern, which didn't fit here.
  Portfolio's Details panel shows a project's open risks/issues (closed ones excluded there on purpose)
  with a working View All link.
- **Meetings is now a hub for the modules that already exist.** "+ Add Risk / Issue / Opportunity" and
  "+ Attach Document" buttons in a meeting's Details panel jump to Risk Register / Documents with the
  project and meeting already pre-linked — no re-selecting anything. Both relationships are
  bidirectional: a risk raised in a meeting shows "Raised in meeting: [title]" with a link back; a
  document attached from a meeting shows "From meeting: [title]" the same way; the meeting itself lists
  everything raised or attached from it. **Recordings are reference-only, by deliberate choice**: the
  app tracks filename/duration/uploaded-by, but never embeds the actual audio/video file — a single MP3
  can be several MB and an MP4 can be hundreds, which would blow past the entire ~5-10MB browser storage
  budget on its own. The real recording file has to be placed in `/files` manually, same as any file
  the app doesn't store. **Not yet wired in:** "Add RFI," "Add Technical Query," and "Add Change
  Request" — those modules don't exist yet. The plan is to build the meeting-link into each one as it's
  built (RFI/TQ next), not stub out links to nothing now.
- **Meetings**: minutes, agenda, attendees, and a dynamic **action items** list per meeting — each with
  its own owner, due date, and status. **Overdue is computed automatically** at render time (open +
  past due date), never stored as a stale flag, so it's always correct relative to today. An "Overdue
  Action Items" panel at the top of the page aggregates every overdue item across all meetings and
  projects, sorted soonest-first. Portfolio's Details panel shows a project's meetings with an overdue
  count badge, and a working View All link — built in from the start, same as Risk Register.
  **Portfolio's Details panel now also shows a project's Daily Logs** (date + incident status, up to 5
  most recent, "View All" jumps to Daily Log pre-filtered to that project) — added after the first
  version shipped without it and that gap was reported, same as Attachments getting added earlier.
- **RFI / Technical Query Management**: a unified register (schema v10) — one shape distinguished by
  `type` (RFI / Technical Query), same "one shape, not two near-identical modules" pattern already
  established by Risk Register, rather than two separate CRUD screens for what's structurally the same
  workflow. Auto-numbered per type (`RFI-001`, `TQ-001`, ...) from the highest existing number of that
  type, so a deleted entry never causes a number to be reused. Workflow is **Open → Answered → Closed**;
  marking an entry Answered auto-stamps `date_answered` if it wasn't already set. Cost Impact and
  Schedule Impact are tracked as explicit yes/no flags per entry, common fields on real RFI logs.
  **Overdue is computed the same way Meetings does it** — open + past "Response Required By" date,
  derived at render time rather than stored, plus an aggregated "Overdue RFIs / Technical Queries" panel
  at the top of the page. **Revision history** is a separate append-only log per entry (date/author/note)
  distinct from the current Question/Response fields — the "what happened and when" thread underneath
  the current state, e.g. "sent to structural engineer for clarification," not a diff of field changes.
  **Project assignment is mandatory**, same as every other register. **Wired into the Meetings hub**,
  completing the cross-linking pattern started in Phase 6: a "+ Add RFI / Technical Query" quick action
  in a meeting's Details panel jumps to this module with project and meeting pre-linked; the relationship
  is bidirectional — an RFI raised in a meeting shows "Raised in meeting: [title]" with a working link
  back, and the meeting lists everything raised from it under "RFI / TQ RAISED." **Portfolio's Details
  panel** shows a project's open RFIs/TQs with overdue badges and a working View All link, matching the
  Risk Register and Meetings sections already there. A pre-existing cosmetic gap was also fixed in
  passing: `status-badge--info` (used by Risk Register's "Open" status badge since Phase 5) was
  referenced in code but never defined in `styles.css`, so open risks rendered with no badge color —
  fixed for both modules, not introduced by this phase.
- **Documents now has a Delete button** (was missing entirely through Phase 6/7 — reported after
  RFI/TQ shipped). Confirms before deleting, removes the stored file and extracted data, and cleans up
  the id from the parent project's `attachments` array. No schema change — pure UI/behavior fix.
- **Change Management** (schema v11): a Change Order register, deliberately kept as **a log only** — a
  project-owner decision made explicitly before building this phase, not a default. Cost Impact and
  Schedule Impact are tracked per entry for reference and reporting, but **never write back to a
  project's `contract_value` in Portfolio** — approving a Change Order here does not silently move
  budget numbers; that reconciliation stays a deliberate, separate act. Verified in testing: creating,
  editing, and approving Change Orders leaves `contract_value` untouched in every case. Workflow is
  **Pending → Approved / Rejected → Closed**; moving out of Pending auto-stamps `date_decided` if not
  already set. Auto-numbered `CO-001`, `CO-002`, ... using the same non-reuse-after-delete logic as
  RFI/TQ. Each entry has its own **Approval / Decision History** log (date/author/note), separate from
  Meetings/RFI's system — same pattern, own instance, since a Change Order's approval trail is a
  different thing from an RFI's Q&A trail even though both are append-only logs. **Project assignment
  is mandatory**, same as every other register.
  **Optional source links**, independent of each other: a Change Order can (but doesn't have to) point
  back to the RFI/TQ or Risk/Issue that triggered it, and separately can be raised directly from a
  Meeting. All three relationships are bidirectional, matching the pattern already established:
  - **RFI/TQ details** get a "+ Raise Change Order from this Entry" button; the created Change Order
    carries `source_rfi_id`; the RFI/TQ's own details then list it under "CHANGE ORDERS RAISED."
  - **Risk/Issue details** get the same, via `source_risk_id` and its own "CHANGE ORDERS RAISED" list —
    this also meant adding an `expandRisk()` export to `risks.js`, which didn't exist yet (Risk Register
    was the source of the meetings-hub pattern but had never itself been a link *target* before).
  - **Meetings' Details panel** gets a "+ Add Change Order" quick action alongside the existing Risk/
    Document/RFI ones, via `source_meeting_id`, and lists what a meeting raised under "CHANGE ORDERS
    RAISED" — completing the quick-action set the original spec sketched out for the Meetings hub.
  **Portfolio's Details panel** shows a project's open Change Orders (Pending/Approved, excluding
  Closed/Rejected) with status badges and a working View All link, matching every other register's
  section there.
- **Basic Reporting** — two report types, both decided before building rather than assumed:
  - **Project Status Report**: overview (status, progress, contract value, dates, PM) plus a live pull
    from every other module for the selected project — open Risks/Issues/Opportunities with severity,
    open RFI/TQs with overdue flagged, open Change Orders with their cost/schedule impact totaled,
    recent Meetings with open action-item counts, recent Daily Log entries with incidents called out,
    and a document count by category.
  - **Portfolio Summary Report**: every active project with status/progress/contract value, aggregate
    contract value, a status breakdown, and portfolio-wide open counts for Risks/Issues/Opportunities,
    RFI/TQs (with overdue), and Change Orders (with pending).
  - **Output is a printable HTML view, not a generated PDF file** — a project-owner decision made
    explicitly before building this phase: `window.print()` (browser's native Print / Save-as-PDF)
    rather than bundling a PDF-generation library, which would have added real weight to the single
    `index.html` file for something the browser already does. A new `@media print` stylesheet block
    hides the sidebar, title bar, footer, and the report's own toolbar when printing, and gives the
    report itself light, high-contrast, ink-friendly styling regardless of which theme (dark/light) was
    active on screen — a printed report should look the same on paper either way.
  - Both report types read live from the store — nothing is cached or snapshotted, so the report always
    reflects the data as of the moment you open Reports.
- **Backup & Recovery** (schema v12) — scoped from two real gaps found by reading the existing
  export/import code, not from a generic "backups are good" starting point: import had zero
  confirmation before overwriting all data, and a corrupted/unparseable localStorage value on load
  silently reset to empty with nothing but a console log. Both fixed, plus a proactive reminder:
  - **Import now confirms before overwriting.** Same pattern Reset All already used, extended to
    Import: a warning naming the file and stating this can't be undone, with a cancel path. Declining
    leaves existing data completely untouched — verified directly, not assumed.
  - **A corrupted load no longer silently destroys data.** If `JSON.parse` fails on the stored data,
    the raw unreadable string is immediately copied to its own separate localStorage key (never the
    key normal saves use, so a future autosave can never overwrite it) *before* anything else happens
    — recoverable regardless of what the person does next, including if they miss the banner entirely.
    A prominent banner appears that session with a one-click "Download Raw Backup," and every such
    snapshot — there can be more than one, one per corruption event — is also listed permanently under
    **Settings → Data Recovery** with its own Download/Delete, so the recovery path survives a missed
    or dismissed banner. Snapshots are never auto-pruned; only explicit deletion removes them.
  - **A recurring "time to back up" nudge** — a project-owner decision made explicitly before building
    this phase: active and dismissible, not passive, and dismissing snoozes rather than silences
    permanently (re-appears after another `backup_reminder_days`, default 7, configurable in Settings
    down to 0 to disable). Tracks `meta.last_exported_at`, stamped on every export. Re-evaluated on
    export, import, reset, and hourly for long-running sessions, so it can't show a stale day-count.
  - The pre-existing "Export data file" and "Export Document Archive" buttons, and Reset All, were
    left as they were apart from wiring the new nudge/confirmation logic through them — no unrelated
    behavior changed.
- **Photos on Daily Log** (schema v13) — the last Tier 1 item. Each Daily Log entry now has a `photos`
  array; each photo is stored as a base64 data URI in `file_data`, the same approach Documents already
  uses, not a reference to an external `/files` folder — no dependency introduced, survives the JSON
  export/import round trip byte-for-byte. Managed from a log entry's expanded Details panel rather than
  the Add/Edit form, matching how Risk/RFI/Change-Order revision logs already work in this codebase:
  each photo add or remove is its own direct `store.update()`, not staged form state that could be lost
  by cancelling. Multiple photos can be selected and added in one go; each gets an editable caption
  (saved independently per photo) and a thumbnail that links to the full-size image in a new tab.
  Removing a photo asks for confirmation, same as every other delete in this app. A soft warning (not a
  block, since storage size isn't a constraint here) appears if a photo is unusually large. The card
  view now shows a photo-count badge alongside the existing incident badge when a log entry has any.
  Deleting a log entry removes its photos with it automatically — they're nested inside the entry, not
  a separate array requiring cleanup, so there's no orphan-reference risk the way Documents' `file_data`
  needed the `attachments`-array fix for.
  - **Two bugs found on-device after this shipped, both fixed same-session**: (1) "view full size" used
    a raw `data:` URI as a link target, which Chrome (especially on Android) blocks as a top-level
    navigation for security — showed as `about:blank#blocked`. Fixed by reusing the `Blob` +
    `URL.createObjectURL()` pattern Documents' "Open File" already used correctly; photos never had a
    reason to do this differently. (2) `persistToLocalStorage()` was stamping `meta.last_saved_at` even
    when the write failed, so the exact moment autosave broke was also the moment Settings would have
    shown a fresh "just saved" timestamp — fixed to only stamp on confirmed success. Neither bug lost
    data: `data` in memory is only ever mutated by `store.update()`, never by the save attempt itself,
    so a failed autosave leaves the in-memory state intact — confirmed directly in testing, not assumed.
  - **The real problem underneath both bug reports**: two 1.8MB photos was enough to hit the browser's
    `localStorage` quota (commonly 5–10MB per origin, often less on mobile/WebView) and trigger the
    "could not autosave" error. This is a genuine ceiling that photos exposed sooner than Documents
    would have, not a bug — `localStorage` has no relationship to the device's actual free disk space.
    **Decided (Aditya, 2026-08-07): the correct fix is moving photo/document storage off `localStorage`
    onto IndexedDB** (much higher quota, no compression needed). Built same day — see Phase 12 below.

## Phase 12 — Blobs-only IndexedDB migration (2026-08-07)

Scoped explicitly before building, same as every architecture-level phase in this project: **blobs
only** move to IndexedDB (photo/document `file_data`), not the whole app. Every other module — Portfolio,
Risks, Meetings, RFI/TQ, Change Orders, Reports — is completely untouched and still fully synchronous
against `localStorage`; only code that actually touches a photo or document's file bytes needed to
become async-aware. Considered and rejected: migrating everything to IndexedDB, which would have meant
every module needing a startup loading state and re-verifying work already confirmed across 11 prior
phases, to solve a problem (file size) that only photos/documents actually have.

- **New `blobStore.js`**: a small Promise-based IndexedDB wrapper (`putBlob`, `getBlob`, `deleteBlob`,
  `listBlobIds`, and `resolve(id, inlineFileData)` — the dual-path lookup that lets old inline records
  and new IndexedDB-backed ones coexist without a blocking, all-or-nothing migration at startup).
- **Documents and Daily Log photos**: saving now writes the blob to IndexedDB *first*, and only commits
  the metadata record if that succeeds — deliberately, so a failed blob write can never leave a document
  or photo entry pointing at a file that doesn't actually exist anywhere. Deleting does the reverse:
  metadata removed first, blob delete is best-effort after (a failed blob delete just leaves an orphaned
  blob sitting harmlessly in IndexedDB, rather than blocking the delete the person actually asked for).
- **Export still produces one self-contained, portable JSON file**, per Aditya's explicit call — it
  gathers every blob from IndexedDB (or uses it inline for any not-yet-migrated legacy record) into a
  deep-cloned copy of the data, embeds them, and downloads that. The live in-memory/`localStorage` copy
  is never mutated by this — it stays blob-free throughout. Export and Import both became async as a
  result (blob reads/writes take a moment), so both export buttons now show a brief "Preparing…"/disabled
  state instead of assuming the old synchronous instant-download behavior.
- **Import** does the mirror operation: an imported file still carries blobs inline (that's what
  portability requires), so each one gets written to IndexedDB and nulled out of the record before being
  committed — otherwise import would immediately re-inflate `localStorage` right back to the size problem
  this phase exists to fix.
- **One-time legacy migration**, run automatically at startup (`app.js`, non-blocking — the app is fully
  usable immediately either way): finds any document/photo still carrying its file bytes inline from
  before this migration existed, writes each to IndexedDB, and nulls the field once that succeeds,
  shrinking what autosave has to write from then on. Verified idempotent — safe if it somehow ran twice.
- **No `localStorage`-vs-`IndexedDB` split risk left unhandled**: the corruption-recovery banner and
  Data Recovery panel from Phase 10 still operate correctly on the (now much smaller) primary JSON:
  worth knowing as a real, documented limitation, though — if `localStorage` itself gets corrupted, the
  *metadata* resets to empty via Phase 10's existing recovery path, while any blobs already sitting in
  IndexedDB become orphaned (referenced by nothing). The blobs aren't lost, but nothing in the UI
  currently surfaces "here are some orphaned files with no metadata" — that's a real gap, just an
  intentionally out-of-scope one for this phase, since blobs-only was chosen specifically to keep this
  change small and contained rather than solving every edge case in one pass.
- **Three real bugs found and fixed while building this, all the same class**: "Open File" in
  Documents, the equivalent buttons in Meetings' and Portfolio's linked-document lists, and the JSZip
  Document Archive export all either gated visibility on `doc.file_data` being truthy or read it
  directly — every one of which is now `null` by design for any document saved after this migration.
  Left as originally written, all three would have silently broken (a vanished "Open File" button, and
  documents silently missing from ZIP archives) for every single document or photo saved from this point
  forward. Caught and fixed in the same session, before delivery — not discovered after shipping.

## On document upload + data extraction

All three formats extract client-side, fully offline, **and** the original file is stored and can be
reopened exactly as uploaded — so nothing depends on the extraction being perfect; it's a convenience
layer on top of the real, unmodified file. What extraction still can't do: know that a particular number
in a contract *is* "the contract value" versus any other number. That kind of field-level understanding
needs an AI model and therefore internet access for that one feature specifically. Worth deciding
explicitly later if you want it; not built now.

**Storage tradeoff, worth understanding clearly:** storing full files means the browser's own storage
cap matters now, not just your pen drive's. `localStorage` typically caps around 5–10MB total per site
across all browsers — a handful of PDFs or Word docs can hit that well before your pen drive would ever
notice. The app warns you in the UI when a selected file is large, and already has handling for when
autosave fails due to storage limits (a toast telling you to export immediately). **Practical habit:**
export your data regularly once you're attaching real files — the exported JSON itself has no such
limit, only the live in-browser copy does.

## What's NOT built yet

**Tier 1 is complete**, including the IndexedDB migration (Phase 12) that resolves the storage-ceiling
issue found in real on-device testing. One known, documented, out-of-scope-by-design limitation remains:
if `localStorage` itself gets corrupted, Phase 10's existing recovery path restores the metadata to
empty, but any photo/document blobs already in IndexedDB at that point become orphaned (not lost, just
not currently surfaced anywhere in the UI). Tier 2 (Schedule/CPM, Cost/EVM, Resources) is next.

## On "just save files to a real folder per project automatically"

Not possible from a page opened locally — browsers block a webpage from creating folders or writing
files to arbitrary disk locations on its own, on every platform, for security reasons. The one API that
allows it (File System Access API) is desktop Chrome/Edge only — no Firefox, no Safari, **no Android or
iOS at all** — and generally needs the page served over `https://`, not opened as a file. Using it would
mean giving up either phone access or the no-server requirement, both of which were explicit asks. Export
Archive (above) is the realistic alternative: same organized-folder outcome, achieved through a normal
file download instead of direct disk access, and it works identically everywhere this app already does.

## Tested before delivery

- All source JS passes Node syntax checking
- A headless DOM test (jsdom) runs the actual bundled `index.html` end to end. Phases 1–6 were verified
  in earlier sessions (shell/nav/theme/settings; full Portfolio CRUD, Details panel, schema migration;
  Documents extraction/storage/archive; Daily Log; Risk Register heat map and CRUD; Meetings actions,
  overdue tracking, and the meetings-as-hub cross-linking). This session ran a fresh **40-check** jsdom
  suite scoped to Phase 7 (RFI / Technical Query Management) plus a route-level smoke test across every
  page, since this delivered zip didn't include the earlier test file to extend:
  - Schema: `schema_version` is 10, `rfis` array present, a simulated v9 file migrates cleanly to v10
    with an empty `rfis` array added
  - CRUD: add via the real form (not just the store), mandatory Subject/Question/Project validation,
    auto-numbering (`RFI-001`, `RFI-002`, ...), numbers not reused after deleting an entry, RFI and
    Technical Query numbered independently (`RFI-001` / `TQ-001` don't collide)
  - Workflow: overdue detection (open + past "Response Required By") and the aggregated overdue panel
    render correctly
  - Revision history: a note can be added and renders in the expanded details panel
  - Mandatory project assignment: the "+ Add RFI / TQ" button is disabled with no active projects,
    matching every other register
  - Meetings hub linking, both directions: "+ Add RFI / Technical Query" from a meeting pre-links
    project + meeting, the created entry carries `source_meeting_id`, the meeting's Details panel lists
    it under "RFI / TQ RAISED," and the entry's own details show "Raised in meeting" with a working
    link back
  - Portfolio's Details panel shows a project's open RFIs/TQs
  - Route smoke test: every page (including the new `rfis` route) renders without throwing

What this session's suite does **not** re-verify: Phases 1–6 in this exact zip. Nothing in those
modules was touched except the two additive hub-linking edits called out above (a button + a details
section in `meetings.js`, a details section in `portfolio.js`), and the CSS badge-color fix, so the risk
is low — but it's still a scope gap worth knowing rather than assuming away, since this environment has
no browser or device to confirm on either.

- **Documents delete** (7 checks, fresh session): delete button appears on every document card, deleting
  removes it from `data.documents` and cleans the id out of the owning project's `attachments`, the
  empty state renders correctly once the last document is gone, and declining the confirm dialog leaves
  the document untouched.
- **Change Management** (Phase 8, 43 checks, fresh session, first run passed clean):
  - Schema: `schema_version` is 11, `change_orders` array present, a simulated v10 file migrates to v11
    with an empty `change_orders` array added
  - CRUD via the real form: mandatory Title/Description/Project validation, auto-numbering (`CO-001`,
    `CO-002`, ...) with the same non-reuse-after-delete behavior as RFI/TQ
  - **The core design constraint, verified directly**: creating a Change Order, editing it, and moving
    it through Pending → Approved never changes `projects[].contract_value` — checked after each of
    those three operations, not assumed from the code reading correctly
  - Workflow: approving/rejecting from Pending auto-stamps `date_decided` if not already set
  - Approval / Decision History: a note can be added and renders in the expanded details panel, under
    its own heading, separate from RFI/TQ's revision log despite the identical underlying shape
  - Mandatory project assignment: "+ Add Change Order" is disabled with no active projects
  - **All three source links, each direction**: raising a Change Order from an RFI/TQ's details carries
    `source_rfi_id` and shows up under that RFI's own "CHANGE ORDERS RAISED"; same for Risk/Issue via
    `source_risk_id` (which also required adding `expandRisk()` to `risks.js` — didn't exist before this
    phase); same for a Meeting's "+ Add Change Order" quick action via `source_meeting_id`
  - Portfolio's Details panel shows a project's open Change Orders (Pending/Approved only)
  - Route smoke test: every page, including the new `changeOrders` route, renders without throwing
- **Basic Reporting** (Phase 9, 28 checks, fresh session): seeded a dataset spanning every module for
  two projects, then verified —
  - Project Status Report pulls real data correctly: contract value formats and totals right, open
    Risks/Issues show while closed ones are excluded, an overdue RFI is flagged as OVERDUE in the table,
    a Change Order's cost impact appears in both the section total and its own row, a meeting and a
    Daily Log incident both surface, document counts group by category
  - Switching the project selector actually swaps report content (checked against the report body only,
    not the dropdown's own option list, after an early version of this exact test caught itself on that)
  - Portfolio Summary Report aggregates correctly across both seeded projects: total contract value sums
    right, open-risk/overdue-RFI/pending-CO counts are portfolio-wide, and the project selector correctly
    hides itself since this report type doesn't need one
  - **Print button calls `window.print()`** — confirmed directly by stubbing it and checking it fired,
    not inferred from the button existing
  - The bundled `index.html` actually contains the `@media print` block and the sidebar-hiding rule,
    checked in the built output, not just the source file
  - Reports page with zero projects renders without throwing
- **Backup & Recovery** (Phase 10, 46 checks across four scenarios, fresh session):
  - **Fresh load + import/export/nudge** (26 checks): schema is 12 with the new fields correctly
    defaulted; import declined at the confirm dialog leaves existing data byte-for-byte untouched
    (checked directly, not inferred); import accepted actually replaces data; `exportToFile()` stamps
    `last_exported_at`; the nudge banner appears when overdue and hides when not; **dismissing snoozes
    rather than silences** — forced the dismissal timestamp back to the same age as the reminder
    threshold and confirmed the banner reappears, since a reminder that a single click turns off forever
    isn't a reminder; "Export Now" from inside the banner clears it; setting the reminder to 0 disables
    it entirely; Settings renders the new "Last exported" line and reminder-days input
  - **Corruption recovery in isolation** (8 checks): pre-seeded genuinely unparseable JSON into
    localStorage, loaded `store.js` standalone, and confirmed the fallback to empty data happens *and*
    the raw corrupted string survives — under its own key, retrievable via `listRecoveryBackups()`,
    deletable on request
  - **Corruption banner in the full built app** (8 checks): same corrupted-load scenario but through
    the actual bundled `index.html`, confirming the banner renders, is visible, names what happened, and
    offers a working download — and that Settings → Data Recovery lists the same snapshot with its own
    Download/Delete, so the recovery path doesn't depend on catching the one-time banner
  - **Migration** (4 checks): a simulated v11 file migrates to v12 with all three new fields
    (`last_exported_at`, `backup_reminder_days`, `backup_nudge_dismissed_at`) correctly defaulted
  - Route smoke test: every page renders without throwing, including after all of the above
- **Photos on Daily Log** (Phase 11, 28 checks, fresh session, first run passed clean):
  - Schema: `schema_version` is 13, a new Daily Log entry starts with an empty `photos` array
  - Adding two photos through the real file input (with a stubbed `FileReader`, since jsdom doesn't
    implement `readAsDataURL`) actually lands both in the store with filename, `file_data` as a proper
    `data:` URI, file size, and an empty starting caption — checked on the store, not assumed from the
    UI alone
  - The card view picks up a "2 photos" badge, the Details panel shows both thumbnails as real `<img>`
    elements with correct `src`, and each thumbnail is wrapped in a link to view full size
  - Editing a caption saves it to the correct photo, not just "a" photo
  - Removing a photo (with confirm) drops it from the store and the UI count updates to match
  - Deleting the whole log entry removes its photos with it, with nothing left orphaned
  - Migration: a simulated v12 file with a Daily Log entry that predates the `photos` field migrates
    to v13 with an empty `photos` array added to that existing entry
  - Route smoke test: every page renders without throwing
- **Same-session bug fixes** (9 checks, fresh session): simulated a real `localStorage.setItem` failure
  (not a mocked function replacement — jsdom's `Storage` object doesn't allow that, so the test
  replaces `window.localStorage` itself via `Object.defineProperty`, closer to how a real quota error
  actually surfaces) and confirmed: the error toast fires, `last_saved_at` is NOT updated on the failed
  attempt, in-memory data survives untouched, and a subsequent successful save correctly updates
  `last_saved_at` again once storage recovers. Separately confirmed the photo full-size link no longer
  points at a raw `data:` URI, has no `target=_blank` pointed straight at one, and clicking it opens a
  `blob:` URL via `window.open()` instead — the exact failure mode reported was `data:` URI navigation,
  so the test checks the fix at that level, not just that "a link exists."
- **Phase 12 — blobs-only IndexedDB migration** (38 checks across 8 scenarios, fresh session, using
  `fake-indexeddb` since jsdom doesn't implement IndexedDB natively — final run passed clean, 0 failed):
  - **Document blob → IndexedDB** (4 checks): saving a document leaves `file_data: null` in the store,
    confirms the actual blob bytes are absent from the raw `localStorage` JSON string (checked directly
    against the stored string, not inferred from the code), and confirms the blob IS retrievable from
    IndexedDB by the document's id
  - **Open File button** (6 checks): confirmed it still renders even though `file_data` is `null` — the
    exact bug this phase found and fixed — and that clicking it resolves the blob and opens a real
    `blob:` URL, not a broken reference
  - **Daily Log photos, full real-UI flow** (16 checks): add via the actual file input, confirm the blob
    lands in IndexedDB and not inline, confirm the thumbnail's `<img>` resolves its `src` asynchronously
    after starting from a placeholder, open full-size, remove — and confirm the blob is actually deleted
    from IndexedDB afterward, not just the metadata
  - **Export embeds blobs** (3 checks): captured the actual generated file content and confirmed the
    real blob bytes are embedded in the downloaded JSON — export still produces one self-contained,
    portable file despite blobs living in IndexedDB day-to-day, per Aditya's explicit requirement
  - **Import writes blobs to IndexedDB** (5 checks): an imported file with an inline blob gets that blob
    written to IndexedDB and nulled out of the record before being committed, confirmed against the raw
    `localStorage` string afterward so `localStorage` doesn't silently re-inflate on every import
  - **Legacy migration** (10 checks, the highest-risk part since it runs against every existing user's
    data on their very next load): seeded a record with old-style inline blobs, ran the migration,
    confirmed both the document and the photo were moved and correctly nulled, confirmed the blobs
    landed in IndexedDB byte-for-byte intact, confirmed `localStorage` no longer contains the old inline
    bytes, and explicitly **confirmed idempotency** — running the migration a second time is a no-op,
    not a duplicate-write or an error, in case it somehow gets triggered twice
  - **Document Archive resolves blobs** (2 checks): confirmed the archive-building step actually reaches
    the real JSZip file-add call and that a document with `file_data: null` gets included, not silently
    skipped — the exact class of bug found in `archive.js`, `meetings.js`, and `portfolio.js` during this
    phase (all three either gated visibility on `doc.file_data` being truthy or read it directly; all
    three would have silently broken for every document/photo saved after this migration if left as
    originally written — caught by grepping the whole codebase for `.file_data` after the main work
    looked done, not by luck)
  - Route smoke test: every page still renders without throwing after all of the above
- A **separate standalone test** (6 more checks) verifies the archive-building algorithm itself —
  folder-per-project naming, invalid-character sanitization, filename deduplication, and byte-exact
  content — against Node's real `jszip` runtime, replicating `archive.js`'s exact logic line-for-line.
  This exists because JSZip's async zip generation hangs specifically when run inside jsdom-in-Node (a
  known friction point for browser-oriented libraries in that hybrid environment) — not evidence of a
  problem in an actual browser, but I wasn't willing to just assert that without verifying the algorithm
  some other way. The in-browser test still confirms the Export Archive buttons exist and don't throw.
- Three real bugs were caught by this process and fixed before delivery:
  1. Portfolio's archive/unarchive toast text was inverted — fixed, pinned by regression tests.
  2. **The bundler was silently corrupting the build** via a `String.replace()` `$`-pattern collision
     with SheetJS's own source (`$&` in SheetJS was interpreted as a replacement directive). Fixed by
     switching to function replacers; verified with byte-for-byte comparison between source and bundle
     for all four vendor libraries now embedded.
  3. **A find-and-replace slip while adding the text-preview feature deleted a function's own
     declaration line**, which `node --check` caught immediately — worth mentioning because it's a
     reminder that even small edits get verified here, not assumed correct.
- pdf.js's "fake worker" (main-thread) fallback is used deliberately instead of a real Worker thread —
  simpler, avoids ~1.5MB of base64 Blob-Worker bundling, and works identically here to in a browser. The
  worker script just loads as a plain script alongside the rest of the bundle.

What I have **not** been able to test in this environment: actually opening this on your phone or laptop
(no browser or device available here). Tell me what you see and I'll fix it.

## Gate 4 — Schedule Baselines (2026-08-11)

Adds baseline capture and baseline-vs-current comparison on top of Gates 1–3's CPM engine. This section
predates the phase numbering above (this zip's README wasn't kept in sync with the schedule Gates —
see the note at the top of `store.js`'s schema history if the phase numbers below look out of order).

**What changed and why:**

- **Baseline storage is its own IndexedDB database** (`scheduleBaselineStore.js`, `pcc_schedule_baselines_v1`),
  not a new object store inside `blobStore.js`'s existing DB. `blobStore.js`'s own header is explicit that
  it's deliberately scoped to binary blobs only, specifically so every other module keeps its synchronous
  `store.get()` assumption. Adding structured JSON baseline snapshots there would've quietly reversed that
  decision. The live schedule (Activities/Relationships/WBS) is untouched — still synchronous, still in the
  main `localStorage` JSON, still what the CPM engine reads.
- **Baseline records are split the same way documents/photos are**: a thin index row (`schedule_baselines`
  in the main store — name, captured date, counts) for anything that lists baselines, and the full frozen
  WBS/Activity/Relationship payload in IndexedDB, loaded only when a comparison is actually run.
- **Snapshots are trimmed, not full record copies** — only fields that matter for schedule comparison
  (dates, duration, float, WBS/relationship structure). Notes, contractor, responsible person, actuals,
  and status are left out on purpose; they don't affect variance and would just bloat every snapshot.
- **Matching across a re-import uses `external_id` first, falling back to `id`.** Comparing a baseline
  against a later *re-imported* revision — not just hand-edits to the same schedule — is the common case,
  and re-imports mint fresh activity ids. Without this, every re-imported schedule's comparison would show
  100% added + 100% removed instead of the real variance.
- **Variance uses calculated dates (`early_start`/`early_finish`) when available, falling back to planned
  dates**, and flags (`mixed_date_sources`) when one side of a comparison is calculated and the other is
  only planned, rather than silently comparing the two as if they meant the same thing.
- Baselines list is scoped to the **project**, not the currently selected schedule, since the point is
  comparing across revisions — the "Compare to Current" action always compares against whatever schedule
  is selected in the toolbar, regardless of which revision the baseline itself came from.

**New files:** `scheduleBaselineStore.js` (IndexedDB), `scheduleBaselineEngine.js` (snapshot build +
compare, pure logic, no DOM/store writes — same separation `scheduleCpmEngine.js` keeps).
**Changed:** `store.js` (schema 17→18, `schedule_baselines` index + `newScheduleBaseline()`),
`schedule.js` (Save Baseline button, Baselines tab, compare view), `build.js` (bundle order).

**Tested before delivery (45 checks across 4 files, fresh session, all passed clean):**
- **Engine, pure logic** (13 checks): snapshot field trimming; variance math; calculated-vs-planned date
  precedence; `mixed_date_sources` flagging; not-comparable handling when neither side has usable dates;
  `external_id` matching surviving an id change across a simulated re-import (and confirming that *without*
  `external_id`, a changed id correctly shows as added+removed rather than a false match); added/removed
  activity detection; criticality-flip detection (and confirming unknown-vs-known float never registers as
  a change); relationship logic diffing via matched activity key, not raw relationship id; project-level
  overall finish variance.
- **IndexedDB round-trip** (9 checks, `fake-indexeddb`): put/get round-trips the exact object; missing id
  resolves `null` not an error; empty id short-circuits without touching IndexedDB; put rejects with no id;
  overwrite-on-put; delete then get resolves null; delete on a never-stored id doesn't throw; `listSnapshotIds`;
  multiple snapshots under different ids don't clobber each other.
- **Schema migration** (4 checks): a v17 dataset gets `schedule_baselines: []` added, lands on schema 18,
  and — the actual regression risk — existing projects/schedules/activities from before this migration
  survive untouched; a minimal legacy (no `schema_version` at all) dataset runs the *entire* migration
  chain through to 18 without throwing; a brand-new install starts clean; `newScheduleBaseline()` produces
  unique ids.
- **End-to-end against the actual bundled `index.html`** (19 checks, jsdom + `fake-indexeddb`, not a
  reimplementation): app boots clean; seeded project/schedule/activity; schedule route renders; clicking
  the real "Save Baseline" button writes both the index row and the matching IndexedDB snapshot; Baselines
  tab lists it; clicking "Compare to Current" with no changes reports no variance; editing the activity's
  planned finish by 5 days and re-comparing correctly reports "+5 day(s)"; every other route (dashboard,
  portfolio, documents, daily log, risks, meetings, RFIs, change orders, reports, settings) still renders
  without throwing after the schema bump.

**What I have not tested:** this on your actual device. Per the usual gate discipline, treat this as
built-and-verified-in-this-environment, not confirmed — same standard as every prior gate.

## Gate 5 — Gantt Chart View (2026-08-11)

Completes the Tier 2 line item "Schedule import + CPM/float engine + Gantt" — Gates 1-4 built
manual entry, Excel import, CPM calculation, and baselines, but there was no visual timeline of
any of it until now.

**What changed and why:**

- **Visualization only, deliberately** — no drag-to-reschedule, no inline editing. Activities are
  still edited through the existing Activities tab form; the chart is a read view built on data
  the CPM engine and Activities tab already produce, not a new editing surface. Folding in
  drag-to-reschedule would be a separate, later decision.
- **New pure module `scheduleGanttLayout.js`** — same "calculation only, no DOM" separation
  `scheduleCpmEngine.js` and `scheduleBaselineEngine.js` already keep. It turns a schedule's
  activities into plain row/date data (`computeLayout()`); `schedule.js`'s new Gantt tab is the
  only place that turns that into SVG.
- **Date precedence matches Gate 4's `scheduleBaselineEngine.js`**: calculated (`early_start`/
  `early_finish`) dates win when both are present, falling back to planned dates, so a schedule
  that hasn't been through "Calculate Schedule" yet still draws something meaningful instead of an
  empty chart — planned-only bars render with a dashed border to mark them as not-yet-calculated.
- **Critical-path activities** (`total_float <= 0`) render in red, matching the Activities tab's
  existing "Critical" badge color. Milestones render as diamonds rather than bars. Activities with
  no calculated or planned dates at all are called out by name below the chart rather than
  silently omitted.
- **The schedule's Data Date renders as a marker line** on the chart when set, using the same
  amber accent as the rest of the app's signal color.
- **No calendar/working-days awareness**, matching `scheduleCpmEngine.js`'s own documented scope —
  a bar's width is calendar days between its two dates, nothing fancier.
- Rendered with plain SVG (`createElementNS`), no charting library — consistent with the app
  having zero npm dependencies for anything shipped to the browser.

**New file:** `scheduleGanttLayout.js` (pure layout/date logic, no DOM).
**Changed:** `schedule.js` (new Gantt tab between Activities and WBS), `build.js` (bundle order).

**Tested before delivery (13 + 19 checks across 2 files, fresh session, all passed clean):**

- **Layout, pure logic** (13 checks): calculated-vs-planned date precedence (matching
  `scheduleBaselineEngine.js`'s own precedence); a milestone with only one date becomes a
  zero-width point, calculated or planned; an activity with no dates at all is excluded from the
  date range and reported separately; `isCritical` true only when `total_float` is 0 or negative,
  false (not true) when float hasn't been calculated yet; dated rows sort by start date ascending
  with undated rows appended after, sorted by name; `rangeStart`/`rangeEnd` span the earliest
  start to the latest finish; a Data Date outside the activity span still extends the range;
  `diffDays`/`addDays` round-trip correctly.
- **End-to-end against the actual bundled `index.html`** (19 checks, jsdom + `fake-indexeddb`,
  not a reimplementation): seeded a two-task critical chain (Design → Build), an isolated
  milestone, and a genuinely undated activity; before calculation, planned-only bars render
  dashed, the milestone renders as a `<path>` diamond (not a bar), and the undated activity is
  named in a "no dates" callout; clicking "Calculate Schedule" and then checking the **actual
  store values** (not a hardcoded assumption about CPM's internals) confirms each bar's fill color
  matches its real calculated `total_float`; the Data Date renders as a dashed marker line;
  switching to a schedule with zero activities shows the correct empty state; every other route
  still renders without throwing after the change.
- **Real-browser verification** (Chromium via Playwright, this environment's one way to check
  beyond jsdom — see the Testing conventions note below): seeded the same scenario through the
  live UI, screenshotted before and after "Calculate Schedule." Confirmed visually: dashed
  planned-only bars, the two critical activities turning solid red after calculation, the isolated
  milestone staying its non-critical amber diamond, the data-date marker and legend rendering
  correctly, and zero console/page errors throughout.
- While verifying, also found and fixed two stale doc issues from earlier gates (not part of this
  feature, caught in passing): all four `tests/*.js` files referenced a nonexistent `pcc/`
  subdirectory for `store.js`/`scheduleBaselineEngine.js`/`scheduleBaselineStore.js`/
  `index.html`, so `npm test` failed outright (0 passed, 4 failed) from a clean checkout — fixed
  to point at the real paths. The Schedule page's on-screen note still said Excel import and
  critical-path calculation "are not built yet" despite both shipping in Gates 2-3 — fixed to
  describe what's actually there.

**What I have not tested:** this on your actual device. Per the usual gate discipline, treat this
as built-and-verified-in-this-environment, not confirmed — same standard as every prior gate.

## Gate 6 — Cost Tracking (2026-08-11)

The next Tier 2 line item after Gantt: budget line items vs. actual costs incurred, per project.
**Scope decided explicitly before building** (Aditya, this session): budget-vs-actual variance
only — no EVM (Planned Value / Earned Value / CPI / SPI), that's its own separate, later gate per
the locked Tier 2 order.

**What changed and why:**

- **Schema v18 → v19** (`store.js`): two new arrays, `cost_budget_items` and `cost_actuals`.
  Deliberately **two separate shapes, not one distinguished by a `type` field** — unlike Risk/
  Issue/Opportunity or RFI/TQ, a budget line item and an actual cost entry genuinely aren't the
  same shape (date, vendor, invoice ref only make sense on an actual; a budget item is just a
  planned amount against a category). Applying the "one shape" pattern where the shapes actually
  differ would have forced awkward always-empty fields on one side or the other.
- **No automatic link to a project's `contract_value` or to Change Orders' `cost_impact_amount`**
  — the exact same "reconciliation stays a manual, deliberate act" decision already made for
  Change Orders (Aditya, 2026-08-06), applied consistently here rather than re-litigated.
- **New page `cost.js`** (route `#/cost`, sidebar "Cost Tracking"), three tabs:
  - **Budget** — line items (Project *, Category *, Name/Scope *, Planned Amount *, Notes).
    Standard construction categories: Labor, Materials, Equipment, Subcontractor, Permits/Fees,
    Other.
  - **Actuals** — a cost log (Project *, Category *, Description *, Amount *, Date *, optional
    Vendor/Invoice Ref/Notes) with an **optional** link to a Budget tab line item via "Against
    Budget Item" — logging an unbudgeted/miscellaneous cost is still worth doing even with nothing
    to link it to.
  - **Summary** — portfolio-wide stat tiles (Total Budgeted / Total Actual / Variance, scoped to
    active projects, same convention Reports' Portfolio Summary Report uses) plus a per-project
    budget-vs-actual-vs-variance table.
  - **Project assignment is mandatory** on both Budget and Actuals, same as every other register
    — "+ Add Budget Item" / "+ Log Actual Cost" are disabled with zero active projects.
- **Deleting a budget item unlinks rather than orphans its actual cost entries** — any actual
  referencing the deleted item has `budget_item_id` cleared, matching the pattern Documents'
  delete already established for cleaning up references rather than leaving stale ids around.
- **Portfolio's Details panel gets a Cost Tracking section**, right after Change Orders, matching
  the pattern every other register already has there: budgeted/actual/variance for the project
  plus a working "View All" link into the Cost page filtered to it.

**New file:** `cost.js`. **Changed:** `store.js` (schema 18→19, `newCostBudgetItem()`/
`newCostActual()`/`COST_CATEGORIES`), `portfolio.js` (Cost Tracking details section),
`layout.js`/`app.js`/`build.js` (new route/nav/bundle entry).

**Tested before delivery (7 + 28 checks across 2 files, fresh session, all passed clean):**

- **Schema migration** (`test_store_schema_v19_migration.js`, 7 checks; replaces the prior
  gate's migration-chain test file, same "one canonical full-chain test targeting latest" pattern
  as before): a v18 dataset gets both new arrays added and lands on schema 19 with existing
  projects/schedules/activities/baselines untouched; a minimal legacy (no `schema_version` at
  all) dataset runs the entire chain through to 19; a brand-new install starts clean;
  `newCostBudgetItem()`/`newCostActual()` factory defaults (category defaults to "other",
  `budget_item_id` defaults to unlinked, date defaults to today); `COST_CATEGORIES` has the
  expected six categories.
- **End-to-end against the actual bundled `index.html`** (`test_cost_e2e.js`, 28 checks, not a
  reimplementation): added a budget item and an actual cost through the **real forms**, confirmed
  the "Against Budget Item" dropdown offers the just-created item and the link is stored
  correctly; logged a second, deliberately unlinked actual and confirmed `budget_item_id` stays
  empty; edited a budget item through the real form; the Summary tab's totals matched hand-checked
  arithmetic across both actuals; **deleting the linked budget item left both actuals intact with
  the link cleared** (the specific "unlink, don't orphan" behavior, checked against the store
  directly); deleting an actual cost entry removed only that entry; Portfolio's Details panel
  shows the Cost Tracking section with correct numbers and a working View All link; mandatory
  project assignment confirmed by archiving the only project and checking both "+" buttons
  disable; every other route still renders without throwing after the schema bump.
- **Real-browser verification** (Chromium via Playwright): added a budget item and a linked
  actual cost through the live UI, confirmed the Summary tab's stat tiles and per-project table
  render correctly, and confirmed the Cost Tracking section appears in Portfolio's Details panel
  in the right place (after Change Orders) with the right numbers — zero console/page errors
  throughout.

**What I have not tested:** this on your actual device. Per the usual gate discipline, treat this
as built-and-verified-in-this-environment, not confirmed — same standard as every prior gate.

## UI/UX Design Pass (2026-08-11)

Not a numbered Gate — a design-only pass, no schema change, no new feature. **Scope decided
explicitly first** (Aditya, this session): keep the existing industrial/blueprint-navy + amber-
accent identity and title-block header exactly as designed, refine within it. Priorities named
up front: general polish, density/clutter, navigation/findability, and mobile/small-screen.

**What changed and why:**

- **Found and fixed a real mobile layout bug, not a cosmetic one**: below the 780px breakpoint,
  `#app-shell` never switched from a row flexbox to a column one, so the sidebar's "become a
  horizontal strip at the top" CSS was fighting the parent's row layout — on an actual phone
  viewport the sidebar and page content were squeezed side-by-side into two narrow columns
  instead of stacking, both nearly unusable. This is exactly the class of bug the README's own
  Testing conventions note says jsdom structurally can't catch (no real viewport) and every prior
  gate could only flag as "not tested on your actual device" — caught here specifically because
  this pass took real Chromium screenshots at a 375px phone viewport for the first time, not just
  the 1280px desktop width every previous verification pass used.
- **Found and fixed a second real bug**: `.detail-card` — used for every row in Schedule's
  Activities/WBS/Relationships/Baselines tabs and Cost Tracking's Budget/Actuals/Summary lists (8
  call sites) — had **no CSS rule defined at all**. Those rows have rendered as bare unstyled
  `<div>`s (no background, border, padding, or spacing) since Schedule's Gate 1, invisible in every
  jsdom test because jsdom doesn't render CSS, only DOM structure. Added a `.detail-card` rule
  matching `.project-card`'s established visual language.
- **Design tokens**: added a spacing scale (`--space-1` … `--space-6`), elevation shadows
  (`--shadow-sm`/`--shadow-md`, tuned separately per theme), and transition tokens — additive to
  the existing token set, nothing renamed or removed.
- **Button/control states that were simply missing**: `:disabled` had no visual treatment at all
  (a disabled "+ Add Entry" button looked identical to an enabled one except for the cursor);
  `:focus-visible` outlines existed on form fields but not on buttons or links, a real keyboard-
  accessibility gap. Both fixed app-wide via the shared `.btn`/`.icon-btn` rules, not per-page.
- **Sidebar grouped into sections** (Overview / Registers / Planning / Output) now that it holds
  13 items — directly addresses the navigation/findability priority. Purely a presentation
  grouping in `layout.js`'s `NAV_GROUPS`; routing and `PAGE_TITLES` are untouched flat maps.
- **Tabs get their own visual language**: Schedule's and Cost Tracking's tab bars
  (Activities/Gantt/WBS/… and Budget/Actuals/Summary) previously reused the same `.btn`/
  `.btn--primary` classes as toolbar filter and action buttons, so a page's primary navigation
  looked identical to an unrelated "+ Add" button. New `.tab-bar`/`.tab-btn`/`.tab-btn--active`
  classes give tabs an underline style instead, applied in both `schedule.js` and `cost.js`.
- **Density/polish**: heat map cells and cards get hover feedback (they were `cursor: pointer`
  with zero visual response); toasts get a subtle entrance animation; empty states get a dashed
  border to read as "nothing here yet" rather than a regular content panel; meta text (the
  `·`-separated fact lines used throughout every register) gets `line-height: 1.5` instead of the
  browser default, since several facts packed onto one line were reading cramped.
- **Mobile toolbar stacking**: below 780px, the search input and filter `<select>`s now each take
  a full row instead of wrapping mid-row — easier to read and tap than the desktop's wrapped strip
  shrunk down.

**Changed:** `styles.css` (tokens, the `#app-shell` flex-direction fix, `.detail-card`,
`.tab-bar`/`.tab-btn`, button/focus states, mobile toolbar rule), `layout.js` (`NAV_GROUPS`),
`schedule.js` and `cost.js` (tab bar markup switched to the new classes).

**Tested before delivery:**

- `cd tests && npm test` — all 108 existing checks still pass unchanged (this pass is CSS/markup
  only; one test assertion in `test_cost_e2e.js` that checked for the old `btn--primary` class on
  the active tab was updated to check for `tab-btn--active` instead, since that's the actual
  behavior being verified — a class-name rename, not a behavior change).
- **Real-browser verification, both themes and two viewports** (Chromium via Playwright — this is
  the pass where that mattered most, given both real bugs found were invisible to jsdom):
  Dashboard, Portfolio (with Details panel expanded), Risk Register (heat map + cards), Schedule
  (Activities and Gantt tabs), and Cost Tracking (Budget and Summary tabs) screenshotted at a
  1280px desktop viewport in both dark and light theme, and at a 375px phone viewport in dark
  theme (Dashboard, Portfolio, Risk Register) — zero console/page errors across all of it, and the
  mobile screenshots are what surfaced the `#app-shell` layout bug in the first place.

**What I have not tested:** this on your actual device — same standing caveat as always, though
this specific pass is the one gate where that caveat mattered most, and it's exactly what caught
both real bugs above.

## Cost Tracking: fall back to Portfolio's Budget field (2026-08-11)

Reported by Aditya: Cost Tracking's "Total Budgeted" only ever reflected budget line items added
inside Cost Tracking itself — a project's own "Budget" field (set on the Portfolio Add/Edit
Project form) was completely ignored, so a project where someone filled in Budget but never
visited Cost Tracking showed $0 budgeted, which read as a bug even though it matched Cost
Tracking's original explicit design (no automatic link to any Portfolio field, mirroring Change
Orders' `cost_impact_amount`).

**Scope clarified explicitly before changing anything** (Aditya, this session), since "Budget"
and "Contract Value" are two different Portfolio fields (internal planned spend vs. the signed
contract's value — a cost concept and a revenue concept) and there were several ways this could
plausibly work:

- **Only `budget` feeds in — not `contract_value`.** They mean different things; blending them
  would be a modeling error, not a fix.
- **Fallback only, never a silent override.** Cost Tracking budget line items remain the source
  of truth whenever any exist for a project — they carry real category-level detail a single
  top-level number can't. Portfolio's Budget field is used only when a project has **zero**
  budget line items, so the total is never misleadingly $0 while still not letting a coarser
  number quietly override real ones. Adding a single budget line item for a project turns the
  fallback off for that project immediately.
- **Never silent about which source is in play** — same transparency convention as the Gantt
  chart's calculated-vs-planned distinction and the baseline engine's `mixed_date_sources` flag.
  Whenever the fallback is active, both the Summary tab's per-project row and Portfolio's Details
  panel say so explicitly ("from Portfolio's Budget field — no Cost Tracking line items yet"),
  rather than presenting a Portfolio-sourced number identically to a real line-item total.

**Changed:** `cost.js`'s `projectCostSummary()` (the shared function both the Summary tab and
Portfolio's Details panel already called) now checks for budget line items first, falls back to
`project.budget` if none exist, and returns a `usingPortfolioBudget` flag; both call sites render
the disclosure note when it's true. `portfolio.js`'s Cost Tracking details section updated to
show the same note.

**Tested before delivery (3 new checks in `test_cost_e2e.js`, full suite re-run clean):** a
project with `budget` set and no line items falls back correctly (`projectCostSummary()` checked
directly, plus the Summary tab and Portfolio's Details panel both checked for the actual rendered
number and disclosure text); adding a real budget line item for that project immediately turns
the fallback off and the total switches to the line-item sum. The existing 28 Cost Tracking
checks all still pass unchanged, since the seeded project in those never had `budget` set — undefined
correctly does not trigger the fallback, same as before this change. Full suite: 111/111 passing.
Verified visually in real Chromium: the fallback figure and note appear on both the Summary tab
and Portfolio Details panel, and both switch to the real line-item total (with the note gone) the
moment a budget line item is added.

## Gate 7 — EVM Engine (2026-08-11)

The last Tier 2 line item before Resource Management: Planned Value, Earned Value, CPI, and SPI.

**Scope decided explicitly before building** (Aditya, this session), choosing the detailed option
over a simpler project-level approximation: a budget item can optionally link to one Schedule
activity, so Planned Value is time-phased from that activity's own real dates and Earned Value
comes from that activity's own real `percent_complete` — not a project-wide average or a single
straight line across the whole project.

**What changed and why:**

- **Schema v19 → v20**: `cost_budget_items` gets `activity_id`, an optional link to one Schedule
  activity. **Many-to-one, not many-to-many** — several budget items may point at the same
  activity (e.g. separate Labor and Equipment lines for one dig), but one item can't span several
  activities. Same shape as the existing `budget_item_id` link on `cost_actuals`, applied
  consistently. Unlinked is fully valid: the item still counts toward Budget at Completion, it
  just has no PV/EV.
- **New pure module `costEvmEngine.js`** — same "calculation only, no DOM" separation every prior
  engine in this app keeps (`scheduleCpmEngine.js`, `scheduleBaselineEngine.js`,
  `scheduleGanttLayout.js`). Per linked item: PV is a **linear distribution of that item's budget
  across its own activity's date span** (calculated `early_start`/`early_finish` preferred, falling
  back to planned — same precedence Gantt and baselines already use; a zero-duration span, i.e. a
  milestone, is a step function, not a division by zero). EV is that item's budget × its activity's
  real `percent_complete`. **Actual Cost is always the full total for the project, linked or not**
  — money already spent doesn't stop being real just because it isn't tied to a schedule activity.
- **Unlinked budget still counts toward BAC but is explicitly excluded from PV/EV, never silently
  blended in.** A "coverage %" (linked budget ÷ total budget) is always visible; when it's below
  100% the EVM tab says so directly rather than presenting a partial-coverage number identically
  to a fully-covered one — same transparency convention as Gantt's dashed "not yet calculated"
  bars and Cost Tracking's `usingPortfolioBudget` disclosure.
- **CPI/SPI stay `null` (not a misleading `0.00`) when nothing is linked yet**, even if real actual
  cost has already been logged — `EV = 0` from "nothing measurable" and `EV = 0` from "measured and
  genuinely 0% earned" are different situations, and only the second one is a real performance
  signal. Guarded on `linkedBac > 0`, not just on `ac`/`pv` being positive.
- **EAC uses the BAC/CPI formula specifically** — one of several industry-standard EAC formulas,
  documented as a deliberate choice (it assumes the project's current cost efficiency holds for
  the remaining work), same "ambiguous industry convention, pick one and say so" approach
  `scheduleCpmEngine.js` already takes for Free Float. ETC = EAC − AC, VAC = BAC − EAC follow from
  it.
- **New "EVM" tab on the Cost Tracking page** (not a separate page — it's built entirely from
  numbers Cost Tracking and Schedule already track): portfolio-wide EARNED VALUE / ACTUAL COST /
  CPI / SPI tiles (CPI/SPI colored red when below 1.0), a coverage disclosure when below 100%, and
  a "By Project" breakdown with each project's own EV/AC/PV/CPI/SPI/EAC and a VAC badge.
- **The Budget Item form gets a "Schedule Activity" field**, listing that project's activities
  across all of its schedule revisions, each labeled with its schedule's name so linking stays
  unambiguous when a project has more than one revision. Same dependent-select pattern the Actuals
  form already uses for "Against Budget Item."
- Found and fixed a real formatting bug while verifying: `formatMoney()` never capped fraction
  digits, so EAC/VAC (genuinely fractional, unlike every other whole-dollar figure in this app)
  displayed raw floating-point noise like "3,083.333" instead of standard 2-decimal currency
  precision — invisible until real division produced a non-integer result to look at.

**New file:** `costEvmEngine.js`. **Changed:** `store.js` (schema 19→20, `activity_id` on
`newCostBudgetItem()`), `cost.js` (EVM tab, Schedule Activity form field, `formatMoney()` fix),
`build.js` (bundle order).

**Tested before delivery (19 pure-logic + 22 e2e checks, full suite re-run clean):**

- **Engine, pure logic** (`test_cost_evm_engine.js`, 19 checks): PV linear interpolation at an
  activity's midpoint, before its span, and after it; the milestone step-function case; calculated-
  vs-planned date precedence; an activity with no usable dates excluded (not guessed); EV from real
  percent_complete, clamped to [0,100]; two budget items linked to the same activity earning
  independently; an unlinked item counting toward BAC but not PV/EV; a deleted activity's dangling
  `activity_id` treated as unlinked rather than crashing; AC always summing every actual regardless
  of linkage; the `usingPortfolioBudget`-style `options.bac`/`options.ac` override; **the specific
  CPI/SPI-stays-null-with-nothing-linked scenario** and its inverse (a genuine 0%-complete linked
  activity correctly producing a real CPI/SPI of 0); a full on-plan scenario where PV=EV=AC and
  CPI=SPI=1; CPI/SPI null on zero AC/PV; the EAC/ETC/VAC formula chain; an all-zero project.
- **End-to-end against the actual bundled `index.html`** (`test_cost_evm_e2e.js`, 22 checks, not a
  reimplementation): the Schedule Activity dropdown on the real Budget Item form offers the seeded
  activity labeled with its schedule name; submitting the form actually stores `activity_id`; the
  budget item's list row shows what it's linked to and its % complete; a hand-checkable exact-
  midpoint scenario (10-day activity, data date at day 5, 50% complete, on-budget) produces PV=EV=
  AC=500 and CPI=SPI=1.00 on the real EVM tab; adding a second unlinked item drops coverage to 50%
  and the disclosure note appears; the EVM tab's own empty state with zero active projects; full
  route smoke test.
- **Real-browser verification** (Chromium via Playwright): a two-activity scenario (one behind
  schedule and over budget, one ahead) hand-verified against the actual rendered numbers —
  PV=2,100, EV=1,800, AC=1,850, CPI=0.97, SPI=0.86, EAC=3,083.33, VAC=−83.33, all matching hand
  arithmetic exactly, with CPI/SPI/VAC correctly rendering red for the over-budget/behind-schedule
  result. This same pass is what surfaced the `formatMoney()` decimal-precision bug above.

**What I have not tested:** this on your actual device. Per the usual gate discipline, treat this
as built-and-verified-in-this-environment, not confirmed — same standard as every prior gate.

## Gate 8 — Interactive Gantt Editing (2026-08-16)

Gate 5 shipped the Gantt as a read-only visualization, deliberately — "no drag-to-reschedule,
no inline editing... a separate, later decision." This gate is that later decision: the Gantt
becomes the primary way to reschedule activities day-to-day, not just view them.

**Scope decided explicitly before building:** drag-to-move, drag-to-resize, and a click-to-open
detail panel, with every edit auto-recalculating the schedule — matching the spec's "no manual
refresh should be required." **Deliberately NOT built this pass, and said so in the UI rather than
silently omitted:** linking an activity to Risks/Issues/RFIs/Meetings/Documents/Vendors/Change
Orders (none of those registers carry an activity reference — adding one to five-plus modules is
a schema change on the scale of its own gate) and virtualized rendering for 10,000+ activities
(current SVG rendering is fine for realistic project sizes but untested at that scale).

**What changed and why:**

- **`scheduleGanttLayout.js` gained three pure, testable functions** — `daysFromPixelDelta()`,
  `moveDates()`, `resizeFinish()` — same "calculation here, DOM there" split every engine in this
  app keeps. Both date functions always write to `planned_start`/`planned_finish`, never the
  calculated early/late fields, matching the Activities tab form's existing rule.
- **Drag-to-move**: dragging a bar (or a milestone diamond) shifts both dates by the same number
  of days, preserving duration. **Drag-to-resize**: a narrow handle at a bar's right edge extends
  only the finish date (and therefore duration) — clamped so finish can never end up before start.
  Live visual feedback during the drag is a plain SVG `transform`/`width` tweak on the existing
  elements (no rerender until drop); the commit on pointer-up writes to the store and immediately
  re-runs `scheduleCpmEngine.calculateSchedule()`, the same call the toolbar's own "Calculate
  Schedule" button makes, so float/critical-path/project-finish are never stale after an edit.
  pointermove/pointerup are attached to `window`, not via `setPointerCapture` (not universally
  available across every environment this app runs in), so a fast drag that leaves the bar's thin
  hit area is never dropped.
- **Click vs. drag disambiguation**: a pointer-down/up with no real movement (under a 4px
  threshold) opens a new **Activity Detail Panel** instead of committing a zero-day edit — ID
  (external, falling back to the internal id), WBS, type, status, duration, remaining duration,
  planned dates, float, % complete, discipline, contractor, responsible person, constraint,
  notes, and a live Predecessors/Successors list, with Edit / + Add Relationship / Delete actions.
  The panel says explicitly that cross-module linking isn't built yet rather than showing an empty
  or broken section.
- **Filters**: WBS, Discipline, Contractor, Responsible Person (all populated from the schedule's
  own real values, not a fixed list), plus a single "quick" status filter (Critical / Near
  Critical / Delayed / Completed / In Progress / Not Started / Milestones Only) and free-text
  search across Activity ID / Name / WBS / Contractor / Discipline. "Delayed" is computed at
  filter time from the effective (calculated-preferred, planned-fallback) finish date vs. the
  schedule's data date — never stored, same convention every other overdue check in this app uses.
- **Zoom presets** (Auto / Daily / Weekly / Monthly / Quarterly / Yearly) alongside the pre-existing
  size-based "Auto" heuristic, plus **Today / Project Start / Project Finish / Data Date** buttons
  that scroll the chart's own container to the relevant date. A solid **Today line**, distinct
  from the existing dashed amber Data Date marker, renders when today falls inside the chart's
  date range.
- **Baseline overlay**: a "Show Baseline" toggle (when the project has at least one saved
  baseline) loads that baseline's IndexedDB snapshot and draws thin dashed ghost bars behind the
  matching current bars — matched by `external_id` falling back to `id`, the same precedence
  `scheduleBaselineEngine.js`'s own comparison already uses, so a baseline captured before a
  re-import still lines up correctly.
- **Quick-add**: "+ Add Activity" / "+ Add Milestone" buttons jump to the Activities tab's existing
  form (pre-selecting Milestone as the type for the latter) rather than duplicating the form here.

**Changed:** `scheduleGanttLayout.js` (drag-math functions), `schedule.js` (the Gantt tab
rewritten with editing/filters/zoom/detail panel/baseline overlay; a shared
`deleteActivityWithConfirm()` extracted so the Activities tab and the new detail panel delete the
same way). **New (unused by this gate, prep for Gate 9 below):** `projectHealthEngine.js`, schema
v20 → v21.

**Tested before delivery (16 + 23 checks, fresh session, all passed clean):**

- **`projectHealthEngine.js`, pure logic** (16 checks) — see Gate 9 below, built alongside this
  gate but not wired into any UI until Gate 9.
- **End-to-end against the actual bundled `index.html`** (`test_schedule_gantt_editing_e2e.js`,
  23 checks, not a reimplementation, real `pointerdown`/`pointermove`/`pointerup` events dispatched
  with `clientX` set): dragging a bar 3 days right shifts both planned dates and preserves
  duration; a plain click with no movement opens the detail panel instead of editing dates
  (checked against the store, not just the UI); resizing a bar's right edge by 5 days extends only
  the finish date and grows duration; dragging a milestone diamond moves its single date; editing
  auto-recalculates without a manual "Calculate Schedule" click; the search filter narrows the
  chart to matching activities only; "+ Add Milestone" pre-selects the Milestone type on the real
  form; deleting an activity from the detail panel removes it and any relationship referencing it;
  full route smoke test across every page.
- **Real-browser verification** (Chromium via Playwright, both themes, desktop and 375px mobile
  viewports): seeded a five-activity/one-milestone scenario, dragged a bar with real mouse
  move/down/up events and confirmed the toast + recalculated critical-path count, clicked a bar to
  open the detail panel and confirmed every field renders correctly in both themes, confirmed the
  filter/zoom/jump toolbar lays out cleanly — zero console/page errors throughout.

**What I have not tested:** this on your actual device, and Gantt rendering performance at
10,000+ activities (explicitly out of scope this pass, noted above). Per the usual gate
discipline, treat this as built-and-verified-in-this-environment, not confirmed.

## Gate 9 — Project Executive Center (2026-08-16)

The management-facing counterpart to Gate 8's operational Gantt: a per-project rollup
consolidating Portfolio, Schedule, Cost Tracking, Risk Register, RFI/TQ, Change Management, and
Meetings into one screen, plus printable output for meetings and steering committees.

**Scope decided explicitly before building**, several items deliberately cut and documented rather
than silently skipped: **no Resource Management KPIs** (that module doesn't exist yet — nothing
here is a placeholder for it); **Cost KPIs are Budget/Actual/Variance plus EAC when EVM is
available** — Commitments and Cash Flow have no underlying data model anywhere in PCC and are
called out as untracked rather than shown as a permanently-empty tile; **EVM tiles/charts only
render when the project actually has Cost Tracking budget items** — no fabricated PV/EV/CPI for a
project that's never touched Cost Tracking; **per-activity linking to Risks/Issues/RFIs/Meetings/
Documents/Vendors/Change Orders is not built** (same reason as Gate 8 — no register carries an
`activity_id`); **no PDF/Word/Excel library** — Project Snapshot and the Management Pack reuse
`reports.js`'s existing `window.print()`/`.report-doc` architecture, per the standing decision
that this app never bundles a document-generation library; **no persisted/logo-customizable report
templates** — deferred as a separate, later polish item.

**What changed and why:**

- **Schema v20 → v21**: `newProject()` gains `project_type`, `current_phase`, and an optional
  manual `forecast_finish_date` override (used only when no schedule has been calculated —
  the Executive Center prefers the CPM engine's live-calculated finish and says which source is
  in play, same transparency convention as Gantt's dashed "not yet calculated" bars). New
  `settings.health_score_weights` (defaults below). New `executive_summaries` array +
  `newExecutiveSummary()` — one record per project, storing only the user's *edited overrides* for
  the Executive Summary's five sections; the default text is always computed fresh from real data,
  never stored, so it can't drift stale.
- **New pure module `projectHealthEngine.js`** (same "calculation only, no DOM" split every other
  engine here keeps): `computeHealthScore(context, weights)` returns a 0–100 score, a RAG
  (on_track/at_risk/critical), and a full **breakdown** — every factor's raw inputs, sub-score,
  weight, and contribution, so the "why" is never hidden, per the spec's explicit requirement. Six
  factors (Schedule 25 / Cost 20 / Risk 20 / Issue 10 / RFI 15 / Change 10, defaults, editable in
  the UI and applied portfolio-wide): a factor with no underlying data (e.g. no budget set yet) is
  marked `available: false` and **excluded** from the score — weights re-normalize over just the
  available factors, so a project that simply hasn't used Cost Tracking yet doesn't get penalized
  as if it were over budget. `computeDiagnostics(context)` produces rule-based alerts (SPI/CPI
  below threshold, EAC over BAC, cost over budget, critical/near-critical activities, milestone
  slippage, high risks, overdue RFIs, overdue meeting actions, pending change orders) — no AI,
  every alert traces to a real record.
- **New page `executiveCenter.js`** (route `#/executiveCenter`, "Executive Center" button on every
  Portfolio project card, sidebar entry under Overview):
  - **Project Overview**: name/client/location/sector/project type/contract value/budget (with
    the same Portfolio-budget-fallback disclosure Cost Tracking already established)/planned and
    forecast finish/data date/PM/planner/progress, with an RAG health badge.
  - **KPI cards** grouped Progress / Schedule / Cost / EVM (conditional) / Risks / Issues / RFIs /
    Changes — Schedule KPIs (critical/near-critical/delayed counts, upcoming milestones, schedule
    variance) are computed **live** via `scheduleCpmEngine` at render time rather than reading
    possibly-stale stored `total_float`, so the dashboard reflects reality even if nobody has
    clicked "Calculate Schedule" recently on the Schedule page — directly satisfying the spec's
    "if an activity changes, the dashboard must reflect it."
  - **Health Score panel**: gauge, RAG badge, and the full breakdown table from
    `projectHealthEngine.js`; weights are editable inline and persist to
    `settings.health_score_weights`.
  - **Project Health Diagnostics**: the rule-based alert list, each linking back to its source
    record (a risk, an RFI, a change order, a meeting) via the same cross-page navigation pattern
    Portfolio's Details panel and the Meetings hub already use (`window.PCC.<module>.expandX()` +
    `router.go()`).
  - **Executive Summary**: five sections (Status/Achievements/Challenges/Management Attention/
    Upcoming), each showing computed default text unless the user has edited and saved an
    override — template/data-driven, never AI-generated, per the spec's explicit requirement.
  - **Charts**, all plain SVG (no charting library, consistent with the Gantt's own approach):
    Progress S-Curve (a real duration-weighted **planned** cumulative curve — there's no stored
    day-by-day actual-progress history anywhere in PCC, only current `percent_complete`, so
    "actual" is a single labeled point rather than a fabricated curve), Critical vs Non-Critical
    donut, Float Distribution histogram, Milestone Timeline, Risk Heat Map, RFI Open/Closed,
    Change Order status. Every chart shows "No data available" instead of a misleadingly empty
    axis when a project has nothing to plot.
  - **Recent Activity** feed, **Upcoming Items** (configurable 7/14/30/60/90-day range), and a
    **Management Action List** aggregating delayed activities / high risks / overdue RFIs /
    pending approvals / outstanding meeting actions / cost warnings / schedule slippage, each
    linking to its source.
  - **Project Snapshot**: a fixed one-page **A4 landscape** printable summary (a new CSS named
    page, `page: snapshot-page`, applied only to `.snapshot-doc` — the existing portrait
    `@media print` rules for Reports' own output are untouched) for weekly/client/steering-
    committee use.
  - **Management Pack**: one click assembles a checkbox-driven, multi-section printable document
    (cover, executive summary, snapshot, KPI dashboard, progress, schedule, milestones, cost, EVM,
    risks, issues, RFIs, changes, daily log, meetings) — a section with genuinely no data still
    renders (with its own "no data" note) if explicitly checked, per the spec's "don't include
    empty sections unless the user explicitly chooses to."

**Changed:** `build.js` (JS_ORDER), `layout.js` (nav entry + page title), `app.js` (route),
`portfolio.js` ("Executive Center" button on every project card), `styles.css` (the
`snapshot-page` named-page print rule). **New:** `projectHealthEngine.js`, `executiveCenter.js`.

**Tested before delivery (31 checks, fresh session, all passed clean):**

- **End-to-end against the actual bundled `index.html`** (`test_executive_center_e2e.js`, not a
  reimplementation): seeded one project with real data across every rolled-up module (a critical-
  path activity, a high risk, an overdue RFI, a pending change order, an overdue meeting action, a
  Cost Tracking budget item linked to an activity) and confirmed — the Executive Center is
  reachable from Portfolio's own "Executive Center" button; KPI tiles show the real seeded numbers
  (not fabricated ones); the EVM section renders (because real budget items exist) and disappears
  entirely for a second, zero-budget-item project (checked directly — "SPI" doesn't appear
  anywhere on that project's page); the Health Score panel renders a numeric score/RAG/breakdown;
  editing a weight in "Configure Weights" persists to the store; Diagnostics lists the real risk/
  RFI/change-order/meeting-action by name/number; the Management Action List surfaces the same
  real items; the Executive Summary's auto-generated text mentions the real completed activity;
  editing and saving a summary section persists an override that then displays instead of the
  auto text; every chart SVG renders without throwing; the Snapshot and Management Pack both
  render real numbers, "Print / Save as PDF" calls `window.print()`, toggling a Management Pack
  section checkbox on/off actually adds/removes that section from the assembled document; full
  route smoke test including the new route.
- **`projectHealthEngine.js`, pure logic** (16 checks, listed under Gate 8 above since it was
  built in that same session — a fully healthy project scores 100/on_track; a factor with no
  underlying data is excluded rather than scored as 0; critical activities/schedule slippage/
  over-budget/high-risks/critical-issues/overdue-RFIs/pending-COs each measurably lower their own
  factor; malformed or non-100-summing weights are re-normalized rather than distorting the score;
  RAG thresholds; every diagnostic rule fires correctly (SPI/CPI/EAC-over-BAC/cost-over-budget/
  critical-and-near-critical activities/milestone slippage/high risks/overdue RFIs/overdue meeting
  actions/pending change orders) with a correct severity and a real record link; alerts sort
  critical-then-warning-then-info; empty/undefined context produces no alerts without throwing).
- **Real-browser verification** (Chromium via Playwright, both themes, desktop and 375px mobile):
  seeded a realistic multi-module scenario, confirmed the Overview/KPI/Health-Score/Diagnostics/
  Executive-Summary/Charts/Recent-Activity/Upcoming/Management-Action sections all render
  correctly and legibly in both themes and at mobile width; confirmed the Project Snapshot and
  Management Pack both render with real numbers and every Management Pack section checkbox toggles
  correctly — zero console/page errors throughout.

**What I have not tested:** this on your actual device. Per the usual gate discipline, treat this
as built-and-verified-in-this-environment, not confirmed — same standard as every prior gate.

## Gate 10 — Activity Linking (2026-08-16)

Gate 8's Activity Detail Panel shipped with an explicit note that cross-module linking "isn't
built yet — those registers don't currently carry an activity reference." This gate is that: an
optional `activity_id` on Risk/Issue/Opportunity, RFI/TQ, Meetings, Documents, Daily Log, and
Change Orders, plus a real, live Linked Records list in the Gantt's Activity Detail Panel and
"Linked Activity"/"View in Gantt" on every one of those six registers' own detail views — the
cross-module drill-down the Gantt was missing.

**Scope decided explicitly before building:** the six registers link, not "Vendors" (no Vendor
Management module exists in PCC — nothing to link to) and not "Meeting Actions" individually (a
Meeting links as a whole, same granularity `source_meeting_id` already uses everywhere else in
this app, rather than introducing action-item-level linking as a one-off). Daily Log links to a
single optional activity too, even though a day's log realistically touches several — modeling a
many-to-many would be the only such relationship anywhere in PCC; a single pointer still covers
the common case and stays consistent with every other register's link shape.

**What changed and why:**

- **Schema v21 → v22**: `activity_id: ""` added to `newRisk()`, `newRfi()`, `newMeeting()`,
  `newDocument()`, `newDailyLog()`, `newChangeOrder()` — same many-to-one shape
  `cost_budget_items.activity_id` (Gate 7) already established: several records may point at the
  same activity, one record can't span several. Unlinked is fully valid and remains the default.
- **A "Linked Activity (optional)" dropdown** on all six forms, listing that project's activities
  across every one of its schedule revisions, each labeled with its schedule's name — the exact
  same `activityOptionsFor()` helper cost.js's Budget Item form established in Gate 7 for linking
  to a Schedule Activity, duplicated into each module (self-contained page modules, no shared util
  layer, matching this codebase's existing convention) rather than factored out.
- **Each register's own detail/expanded view** gains a "LINKED ACTIVITY" row with a "View in
  Gantt" button when set — same visual pattern as the existing "RAISED IN MEETING"/source-link rows
  Risk Register, RFI/TQ, and Change Orders already had from earlier gates.
- **`schedule.js` gained its first public API**, `window.PCC.schedule.viewActivity(projectId,
  scheduleId, activityId)` — jumps straight to the Gantt tab with that activity's own Detail Panel
  already open, the reverse-navigation half every "View in Gantt" button calls, matching the same
  "land exactly on the linked record" convention `expandRisk`/`expandRfi`/`expandMeeting`/
  `expandChangeOrder` already established.
- **The Gantt's Activity Detail Panel's old "not built yet" note is now a real "Linked Records"
  section** — queries all six registers live (`activity_id === this activity's id`, nothing
  cached or duplicated) and lists every match with its own "View" button that navigates to and
  expands that exact record. `documents.js` and `dailyLog.js` gained `expandDocument()`/
  `expandLog()` public exports to support this (the other four already had an equivalent).
  An activity with nothing linked shows a clear empty state pointing at where to link one, not a
  blank section.

**Changed:** `store.js` (schema v21→v22), `risks.js`, `rfis.js`, `meetings.js`, `documents.js`,
`dailyLog.js`, `changeOrders.js` (Linked Activity field + display + navigation on each),
`schedule.js` (Linked Records section, `window.PCC.schedule` export).

**Tested before delivery (10 + 24 checks, fresh session, all passed clean):**

- **Schema migration** (`test_store_schema_v22_migration.js`, 10 checks, replacing the v21 file
  per the "one canonical test targeting latest" pattern): a v20 dataset reaches v22 in one pass
  with Gate 9's fields AND Gate 10's `activity_id` correctly backfilled onto one existing record
  in every one of the six registers, every other field left untouched; the full legacy migration
  chain (no `schema_version` at all) still reaches v22 without throwing; a brand-new install;
  all six factories default `activity_id` to `""`.
- **End-to-end against the actual bundled `index.html`** (`test_activity_linking_e2e.js`, 24
  checks, not a reimplementation): each of the six registers' real Add form offers the Linked
  Activity select (populated with the seeded schedule's activities, labeled with the schedule
  name) and persists `activity_id` on submit, checked directly against the store; **two full
  bidirectional round trips** as the deep verification — a Risk's "View in Gantt" button lands on
  the correct activity's Detail Panel with that risk listed under Linked Records, and from there
  the RFI's own "View" button navigates to RFI/TQ with that exact entry expanded showing its own
  "LINKED ACTIVITY" row back; a second, unlinked activity correctly shows "LINKED RECORDS (0)"
  and the empty-state explanation rather than fabricated content; full route smoke test.
- **Real-browser verification** (Chromium via Playwright, both themes): seeded a risk and an RFI
  both linked to one activity, confirmed the Gantt's Linked Records section lists both with
  working View buttons, and confirmed the Risk Register's own details panel shows "LINKED
  ACTIVITY" with a working "View in Gantt" button — zero console/page errors throughout.

**What I have not tested:** this on your actual device. Per the usual gate discipline, treat this
as built-and-verified-in-this-environment, not confirmed — same standard as every prior gate.

## Gate 11 — Resource Management (2026-08-16)

The last item in Tier 2's locked build order: a shared, portfolio-wide resource pool (labor/
equipment/material), assignments to Schedule activities, and cross-project resource leveling —
a day-by-day usage histogram plus over-allocation detection, the same kind of resource histogram
commercial scheduling tools ship.

**Scope decided explicitly before building** (Aditya, this session, asked directly): **full
leveling**, not a bare register — an Assignments tab plus a Leveling tab with a real histogram and
over-allocation detection, not just CRUD. **No cost linkage** — quantity/availability only this
gate; rate × usage feeding Cost Tracking/EVM is deferred, matching the same "reconciliation stays
a deliberate, separate act" pattern Change Orders and Cost Tracking's Portfolio-budget fallback
already established.

**What changed and why:**

- **Schema v22 → v23**: two new shapes, deliberately **not** following the "project assignment is
  mandatory on every register" rule enforced everywhere else in this app. A **Resource**
  (`newResource`) — name, type (labor/equipment/material), unit, `max_availability` per day — is a
  shared, reusable ASSET, not an event or artifact that belongs to one project; forcing project
  assignment on it would be a modeling error. A **ResourceAssignment** (`newResourceAssignment`) —
  resource_id + activity_id + quantity — IS project-scoped, but transitively, through the activity
  it points at. That's also what makes real cross-project leveling possible at all: the same crane
  can be assigned to activities in two different projects' schedules, and the engine can catch the
  conflict precisely because assignments aren't siloed per project.
- **New pure module `resourceLevelingEngine.js`** (same "calculation only, no DOM" split every
  other engine here keeps): `computeResourceUsageTimeline()` does a day-by-day scan across
  **every** assignment for a resource regardless of which project its activity belongs to,
  returning allocated quantity per day plus which activities/projects contributed (so a conflict
  is explainable, not just flagged). `detectOverAllocations()` compares against
  `max_availability` — unset (null) means "not computable," never "zero capacity," same discipline
  `projectHealthEngine.js` established for a factor with no underlying data. Milestones and
  undated/zero-duration activities are excluded from allocation (a point in time doesn't consume a
  resource over a span) and counted, not silently dropped. `portfolioOverAllocationSummary()`
  rolls this up across every resource for quick "what's over-allocated right now" signals.
  `bucketTimeline()` buckets a long day range into weekly/monthly bars for the histogram, taking
  the **max** per bucket (not average) so a short sharp spike survives the chart.
- **New page `resources.js`** (route `#/resources`, sidebar entry under Planning): **Register**
  tab (CRUD, deleting a resource cascades to its assignments with a confirm naming the count, same
  pattern Activity delete already uses for its relationships); **Assignments** tab (Resource →
  Project → Activity dependent selects, the same `activityOptionsFor()` pattern Cost Tracking's
  Budget Item form established in Gate 7, plus a quantity, with "View in Gantt" on each row);
  **Leveling** tab (a portfolio-wide "currently over-allocated" summary up top, a per-resource
  picker below with KPI tiles, an SVG usage histogram — red bars where demand exceeds capacity,
  a dashed line at max availability — and a day-by-day conflict list naming exactly which
  activities/projects are contending for the resource, so there's something to actually act on,
  not just a red flag).
- **Cross-linked into everything Gate 8-10 already built**: resource assignments are a 7th source
  in the Gantt's Activity Detail Panel's Linked Records section (fits the same `activity_id`-driven
  array pattern the other six use, decorated with the resource's name since the assignment record
  itself doesn't carry one); Portfolio's Details panel gets a "RESOURCES ASSIGNED" section listing
  each resource assigned to that project with a portfolio-wide over-allocation flag when relevant;
  Executive Center gets a RESOURCES KPI section — **only once `data.resources.length > 0`**,
  completing the promise Gate 9 made when it explicitly skipped Resource KPIs because the module
  didn't exist yet.

**Changed:** `build.js` (JS_ORDER), `layout.js` (nav entry + page title), `app.js` (route),
`schedule.js` (7th Linked Records source), `portfolio.js` (Resources Assigned section),
`executiveCenter.js` (RESOURCES KPI section + context gathering). **New:**
`resourceLevelingEngine.js`, `resources.js`.

**Tested before delivery (13 + 15 + 25 checks, fresh session, all passed clean):**

- **Schema migration** (`test_store_schema_v23_migration.js`, 13 checks, replacing the v22 file
  per the "one canonical test targeting latest" pattern): a v20 dataset reaches v23 in one hop
  with Gates 9/10/11's fields all correctly added/backfilled; the full legacy chain and a
  brand-new install both reach v23 cleanly; `newResource()`/`newResourceAssignment()` factory
  defaults; `RESOURCE_TYPES` has all three types.
- **Engine, pure logic** (`test_resource_leveling_engine.js`, 15 checks): allocation across a
  span is start-inclusive/finish-exclusive; calculated dates preferred over planned; two
  overlapping assignments to the same resource sum correctly; **the core cross-project claim,
  verified directly** — the same resource assigned to two different projects' activities sums
  demand across both, with contributors correctly attributed to each project; milestones,
  undated activities, zero/missing quantity, and a deleted activity are all excluded and counted,
  never guessed or crashed on; `max_availability` unset correctly reads as "not computable" rather
  than zero capacity; over-allocated days are flagged exactly and only where demand exceeds
  capacity; the portfolio summary excludes resources with unset availability and resources with no
  conflicts; bucketing takes the max (not average) per bucket and handles an empty timeline.
- **End-to-end against the actual bundled `index.html`** (`test_resources_e2e.js`, 25 checks, not
  a reimplementation): seeded two projects with **overlapping activities** specifically to prove
  cross-project detection, not just within-one-schedule double-booking; added a resource and two
  assignments (one per project) through the real forms; the Leveling tab's portfolio summary and
  per-resource view both correctly flag the conflict, name the exact overlapping date, and list
  **both** contributing projects/activities in the conflict detail (the specific claim that proves
  this isn't just single-project math); the Gantt's Linked Records section lists the assignment
  and its "View" button lands on the Assignments tab; Portfolio's Details panel shows the
  over-allocation flag with a working View All link; Executive Center's RESOURCES section shows
  real assigned/over-allocated counts for a project with assignments, and still renders (correctly,
  since resources exist app-wide) rather than fabricating zeros for a second, resource-free
  project; deleting a resource cascades to its assignments with a confirm naming the count; full
  route smoke test including the new route.
- **Real-browser verification** (Chromium via Playwright, both themes, desktop and 375px mobile):
  the same cross-project scenario, confirming the histogram renders with red over-capacity bars
  and a dashed max-availability line, the KPI tiles and conflict list read cleanly in both themes
  — zero console/page errors throughout.

**What I have not tested:** this on your actual device. Per the usual gate discipline, treat this
as built-and-verified-in-this-environment, not confirmed — same standard as every prior gate.

## Gate 12 — In-App Excel Editor for Schedules (2026-08-12)

Requested directly (Aditya): when a schedule's Excel file is imported, it should be attached to
the project and editable **in PCC itself** — not downloaded, hand-edited in real Excel, and
re-imported — with the schedule updating automatically from those edits. This sits on top of the
existing Gate 2 import pipeline rather than replacing it.

**Scope decided before building:** the editable grid covers the same recognized columns Import
already understands (Activity ID, Name, Type, WBS Code/Name, Duration, dates, Predecessors, %
Complete, Discipline, Contractor, Responsible, Status, Notes) — not a generic spreadsheet grid with
arbitrary columns/formulas. Extra columns from the original file were never stored even before this
gate (Import only ever kept the *parsed* result), so there's nothing to preserve there. Edits apply
via an explicit "Review Changes" → "Apply to Schedule" step (not live-as-you-type) and update the
*same* schedule in place — no new revision — matching how hand-editing an Activity already works
today; only a fresh Import from a new file creates a new revision.

**What changed and why:**

- **The original Excel file is now actually stored.** Import always parsed the file but discarded
  the bytes afterward; `commitImport()` now writes them to `blobStore` (IndexedDB, keyed by the
  schedule's id — same store Documents/Photos already use) before writing the schedule record, so a
  schedule that claims a source file always genuinely has one. Schedules imported before this gate
  have no stored blob and just don't get an "Edit Excel" option — no attempt to fabricate one.
- **New "Edit Excel" toolbar button**, enabled only when the selected schedule has
  `source_file_name` set. Opens an in-page panel (not `window.open`, not a download) — the one thing
  explicitly ruled out, since Documents' existing "open original file" already downloads/new-tabs
  Word/Excel files and that's exactly what wasn't wanted here.
- **The grid is built from the schedule's current Activities/WBS/Relationships, not by re-parsing
  the stored file's bytes.** After the first Apply, the attached file is regenerated from exactly
  what was applied, so both stay in sync either way — but sourcing the grid from live data (rather
  than the file) means there's only ever one source of truth to keep consistent, not two.
- **Reuses `scheduleImportService.parseRows()` verbatim for Apply** — the grid's "Review Changes"
  step feeds its rows through the identical parser Import uses (same header-recognition, date/number
  validation, WBS-hierarchy derivation, predecessor-token parsing, and circular-dependency
  detection), via a new `CANONICAL_HEADERS` export that's the single source of truth for which
  columns the grid shows and what labels represent them — so grid edits can never be validated more
  loosely than a fresh Import.
- **`buildScheduleRecords()`** factored out of `commitImport()` so both a fresh Import (new schedule)
  and an Excel-edit Apply (existing schedule, in place) build WBS/Activity/Relationship records
  through identical logic — no separate, potentially-drifting copy for the "editing" path.
- **Hand-added-activity safety gate:** an activity added by hand on the Activities tab has no
  Activity ID, so it can't be represented in the grid at all — and Apply replaces a schedule's full
  activity list from the grid's contents. Rather than silently deleting such activities, Apply is
  blocked behind an explicit "N activities aren't from the Excel file — delete them and continue?"
  warning (same pattern as Import's existing duplicate-file warning) until acknowledged.
- **`ACTIVITY_TYPE_ALIASES` gained a `wbs_summary` (underscore) alias** — the raw value the app
  stores internally for that activity type — so a grid `<select>` round-trips through parseRows
  without tripping the "unrecognized activity type" warning on every single Apply.

**New file:** none (kept inside `scheduleImportService.js` and `schedule.js`, both already Gate 2's
home). **Changed:** `scheduleImportService.js` (`CANONICAL_HEADERS`, `wbs_summary` alias),
`schedule.js` (blob storage on import, `buildScheduleRecords()`, the full Excel-editor grid/review/
apply flow, shared `renderParsedIssuesToggle()`).

**Tested before delivery (4 pure-logic + 21 e2e checks, full suite re-run clean):**

- **Parser round-trip** (`test_schedule_import_service.js`, 4 checks): every `CANONICAL_HEADERS`
  label maps back to its own key with zero unrecognized-header warnings; the `wbs_summary` alias
  round-trips without a spurious type warning; status passes through as a raw key with no aliasing,
  matching what the grid's `<select>` stores.
- **End-to-end against the actual bundled `index.html`** (`test_schedule_excel_editor_e2e.js`, 21
  checks): a schedule seeded to look like a real import (source file, blob, two activities with an
  FS relationship, one WBS item) shows "Edit Excel" enabled and pre-populates the grid correctly,
  including reconstructing the Predecessors cell from the relationship; editing a name, adding a row,
  reviewing, and applying updates the store **in place** (same schedule id, revision stays 0) and
  rewrites the attached blob to a genuinely different value, not the placeholder; the hand-added-
  activity warning blocks Apply until acknowledged, then deletes it on confirm; full route smoke test
  across every page.
- **Real-browser verification** (Chromium via Playwright, screenshots reviewed): the grid, review
  step, and post-Apply state all render correctly with the dark theme; an edited activity name
  ("Excavate (Chromium Edit)") applied and appeared in the Activities tab immediately, with the
  success toast confirming the attached file was updated to match.

**What I have not tested:** this on your actual device. Same standard as every prior gate.

## Gate 13 — Vendor Management Module (2026-08-12)

Requested directly (Aditya) via a full feature spec: a "single source of truth" for vendor
information across every project — master list, project links, documents, meetings, RFI/TQ, risk,
and performance, all reachable from one vendor profile. Like Gate 12, this wasn't on the locked Tier
2/3 roadmap — it's a directly-requested addition, built in a separate parallel session alongside
Gates 8-11 above and reconciled into `main` together with them here.

**Architecture translation, decided before building:** the spec was written in general ERP language
("database design," "normalized tables," "foreign keys," "API endpoints," "the project's folder
structure") that doesn't map onto this app's actual architecture — no server, no SQL, no API layer,
just one JS object in `localStorage` plus IndexedDB for blobs (see "Architecture" above). Every
"table" in the spec became a flat array in `store.js` with id-string references, "foreign keys"
became the same convention every existing register already uses, and "API endpoints" simply doesn't
apply. "The project's folder structure" doesn't exist in this app either (see "On 'just save files
to a real folder automatically'" above) — vendor documents use `blobStore.js`, same as every other
file this app stores.

**Scope decisions made explicitly before building:**

- **Vendor Master is portfolio-wide, not project-scoped** — unlike Documents/Risk/RFI/Change Orders
  (which are mandatory-project registers per this file's own stated convention), a vendor is closer
  to a Project itself: one master record, linked to zero or more projects via a join array
  (`vendor_project_links`), each link carrying its own role/scope of work/contract status.
- **Vendor<->Meeting/RFI/Risk linking never touches meetings.js/rfis.js/risks.js.** Those three join
  arrays (`vendor_meeting_links`, `vendor_rfi_links`, `vendor_risk_links`) are populated entirely
  from the Vendor Profile side, and "open the real record" reuses those modules' own existing public
  `expandMeeting()`/`expandRfi()`/`expandRisk()` hooks (the same hooks Risk's "raise from meeting"
  flow already uses) rather than adding a field to their schemas. This is the literal reading of "do
  not modify or break existing modules" — those three files have zero changes in this gate.
- **RFIs and Technical Queries are one integration point, not two** — this app already stores them
  as a single register distinguished by a `type` field (the same "one shape, one type field" pattern
  this file documents for Risk/Issue/Opportunity), so `vendor_rfi_links` covers both.
- **Vendor Documents get an OPTIONAL `project_id`, breaking from the mandatory-project rule** on
  purpose: a vendor's GST certificate or insurance policy isn't "for" any one project, but a
  project-specific PO or M.O.M. genuinely is. Both needed to be representable, so this register is a
  deliberate, disclosed exception to that rule rather than an oversight.
- **Version history is real, not cosmetic:** every upload is its own row; re-uploading over an
  existing document creates a new row sharing that document's `document_group_id` with
  `revision_number` incremented. "Latest revision" is computed at render time (highest
  `revision_number` in the group), not a denormalized `is_latest` flag that could drift.
- **"Custom document categories added later"** doesn't need a schema change to satisfy: the 19
  categories from the spec are a fixed list plus "Other" with a free-text `custom_category_label` —
  the escape hatch a 20th category will need, decided now rather than guessed at.
- **Skipped:** the "Change Requests" vendor tab from the spec's profile-tabs list — Change Orders
  wasn't in the spec's own top-level integration list (Portfolio, Documents, Meetings, RFI, Risk,
  Project) and has no DB table in the spec's own database-design section either, so this reads as a
  spec inconsistency rather than a real requirement. AI document extraction/OCR/automation were
  explicitly excluded by the spec itself ("Tier 2... do not implement AI, OCR, document parsing").
- **"Preview" matches this app's existing behavior for stored files** (View/Download via a new tab —
  PDFs render inline, other types download, same as Documents' `openStoredFile()`) rather than
  building a second, richer preview system alongside the one Documents already has.
- **Overall performance rating is always computed** (average of Quality/Delivery/Communication/
  Safety, unrated categories excluded rather than dragging the score toward 0), never a
  separately-editable field that could disagree with its own inputs.

**What changed:** `store.js` (schema v23→v24: nine new arrays — `vendors`, `vendor_contacts`,
`vendor_project_links`, `vendor_documents`, `vendor_meeting_links`, `vendor_rfi_links`,
`vendor_risk_links`, `vendor_performance`, `vendor_notes` — plus `VENDOR_STATUSES`,
`VENDOR_DOCUMENT_CATEGORIES`, `VENDOR_PROJECT_CONTRACT_STATUSES`, `nextVendorCode()`, and nine new
factory functions). **New file:** `pages/vendors.js` — Dashboard (summary cards + recent activity),
Vendor Master list (search across vendor/company/contact/trade/project/document name, plus status/
project/trade/document-type filters), and a tabbed Vendor Profile (Overview, Projects, Contacts,
Documents, Meetings, RFI/TQ, Risks, Performance, Notes). **Changed:** `app.js` (route registration),
`layout.js` (sidebar nav under OVERVIEW next to Portfolio, matching its cross-project nature),
`build.js` (bundle order).

**Tested before delivery (7 pure-logic + 29 e2e checks + updated migration tests, full suite re-run
clean):**

- **Schema migration** (folded into the canonical `test_store_schema_v24_migration.js` at
  reconciliation time): a v19 dataset and a very old legacy dataset both migrate cleanly through to
  schema_version 24 with the new vendor arrays backfilled and no data loss to existing records.
- **End-to-end against the actual bundled `index.html`** (`test_vendors_e2e.js`, 29 checks): create a
  vendor with a primary contact (verifying the contact is upserted into `vendor_contacts`, not
  duplicated onto the vendor record); link a project with role/scope/contract status; add a second
  contact; a directly-seeded document displays correctly with category/expiry/tags, and uploading a
  new revision correctly increments `revision_number` while sharing `document_group_id`; linking an
  existing meeting/RFI/risk and clicking "View X" actually navigates to that module and reuses its
  real expand hook; a performance review's computed overall rating is hand-verified (4+5+3+4)/4 =
  4.0; a note is added and listed; the dashboard's summary cards and per-project breakdown reflect
  seeded data correctly; search-by-trade and status-filter both narrow the list correctly; deleting a
  vendor cascades to every linked record and its stored blob; full route smoke test.
- **Real-browser verification** (Chromium via Playwright, screenshots reviewed): the dashboard,
  vendor form, profile tabs, meeting-linking flow, document upload form, and performance tab all
  render correctly in the dark theme; a real end-to-end vendor creation → project link → meeting
  link → performance review flow was hand-verified, including the exact 4.5/5 overall rating
  computation ((5+4+4+5)/4) matching what real Chromium displayed.

**What I have not tested:** this on your actual device. Same standard as every prior gate.

## Portfolio ↔ Vendor Management linking (2026-08-12)

Requested directly (Aditya): linking a vendor to a project needed to be possible from the **project's
own page**, not only from the Vendor Profile's Projects tab — and changes from either side had to
show up on the other automatically.

That last part came for free from Gate 9's own design: `vendor_project_links` is one shared array,
not two copies, so any UI that reads/writes it is automatically in sync with every other UI that
does — no separate sync logic needed, ever. This change is purely a second UI surface onto that same
array.

**What changed:** Portfolio's project details panel (`renderProjectDetails()`) gets a new "VENDORS"
section, in the same read-summary-plus-"View All" style as its existing Risks/Meetings/Change Orders
sections — except this one also gets a "+ Link Vendor" quick-action (a plain vendor picker, no role/
scope/contract-status fields, since editing those stays the Vendor Profile Projects tab's job) and a
per-row "Unlink," since the ask was specifically for project-side linking capability, not just a
read-only summary. `renderProjectDetails()` now takes the page's `rerender` callback (previously
didn't need one, since every other section in it was purely read-only) so the new picker can update
the view after linking/unlinking. `vendors.js` gained `filterByProject()`, the same "View All" hook
every other register already exposes.

**Tested:** three new checks added to `test_vendors_e2e.js` (32 total in that file now): linking from
the Vendor Profile shows up correctly in Portfolio's Vendors section (role included); unlinking from
Portfolio removes it from the store and re-linking from Portfolio's picker restores it; the
Portfolio-made link is visible back on the vendor's own Projects tab. Full suite re-run clean.
Real-browser verification (Chromium via Playwright, screenshots reviewed): the Vendors section and
its Link Vendor picker render correctly and already-linked vendors are correctly excluded from the
picker's options.

## Gate 14 — Document Control 1: Master Document Repository (2026-08-18)

Requested directly (Aditya) via a full 14-gate Document Control specification: evolve Documents
from a flat file-upload register into a proper project document control system (requirements
before submission, revisions, schedule-driven due dates, vendor lookahead, readiness/constraint
flagging, dashboards, executive/portfolio compliance). Per the spec's own explicit instruction —
"do NOT build everything at once... start with the FIRST gate that is appropriate" — this delivery
is only Gate 1 of that 14-gate spec (numbered Gate 14 here, continuing this file's own running
count): the Master Document Repository. Every later gate in the spec (project-specific
requirements, nomenclature, status/revision workflow, schedule linking, vendor lookahead,
dashboards, ...) depends on document TYPES existing as real, addressable records — this gate is
that foundation, nothing more.

**Inspection before building, per the spec's own "verify first" instruction:** confirmed
`documents.js` is a flat upload register (project-scoped, 5 hardcoded categories, duplicate
detection via `duplicateService.js`, no requirement-before-submission concept, no revision
control, no status lifecycle) and that Vendor Management's `vendor_documents` (Gate 13) already
has a real revision-history pattern (`document_group_id`/`revision_number`) worth reusing as a
template later, but isn't linked to schedule activities. Critically: **no user-configurable
taxonomy register exists anywhere in this app yet** — every prior "types" list
(`DOCUMENT_CATEGORIES`, `VENDOR_DOCUMENT_CATEGORIES`, `RESOURCE_TYPES`, `COST_CATEGORIES`) is a
hardcoded JS array the user can't add to, edit, or deactivate. That gap is exactly what Gate 1 of
the spec asks for, and it's a genuine prerequisite for every later gate — confirming the spec's
own suggested starting point was also this codebase's actual starting point.

**Scope decided before building:**

- **This is only the master repository** — a flat, portfolio-wide list of document type
  *definitions* (BOQ, ITP, Method Statement, ...). It does not decide which types apply to which
  project (a later "project-specific document requirements" gate) and does not touch
  `documents.js`'s existing `category` field or Vendor Management's `VENDOR_DOCUMENT_CATEGORIES`
  — reconciling those into one classification scheme is real design work for a later gate, not
  this one. Nothing existing was changed to make room for this.
- **Seeded, not empty, on day one** — pre-populated with the ~28 example document types the spec
  itself enumerated (Contract, BOQ, Specifications, Drawings, ..., Closeout Documents), each with
  a short code (for a later nomenclature gate), a free-text category bucket, and
  `default_criticality: "normal"`. Every seeded criticality is deliberately "normal," not guessed
  higher — that's a project-specific judgment call for the user to set, not something this app
  should presume on their behalf just because it seeded the type. Fully editable/deactivatable/
  deletable afterward; this is a starting point, not a locked list.
- **Deactivate, not just delete, as the primary retirement path** — so a type referenced by id
  from a later gate's requirements keeps working even if retired from active use. Hard delete is
  also offered since nothing in the app references `document_types` yet this gate; once a later
  gate adds real references, delete should get a usage guard the same way Resources' delete
  already warns about cascading assignment deletes.
- **`category` and `code` are free text**, not enums — same convention this app already uses for
  Activity's `discipline` and Vendor's `category`/`trade_discipline` (open-ended classification
  fields stay free text rather than guessing a fixed taxonomy the spec didn't actually enumerate).

**What changed:** `store.js` (schema v24→v25: `document_types` array, `newDocumentType()`
factory, `DOCUMENT_TYPE_CRITICALITY_LEVELS` constant, `seedDocumentTypes()` helper shared by
`emptyData()` and the migration so a fresh install and an upgraded existing install both get the
same seeded starting point). **New file:** `pages/documentTypes.js` — search/category/active
filters, add/edit form, deactivate/reactivate toggle, delete, and a small public
`window.PCC.documentTypes.activeTypes()` API for later gates to read the active portion of the
repository without reaching into this page's own UI state. **Changed:** `app.js` (route
registration), `layout.js` (sidebar nav under REGISTERS next to Documents), `build.js` (bundle
order).

**Tested before delivery (22 pure-logic + 25 e2e checks + updated migration tests, full suite
re-run clean):**

- **Schema migration** (`test_store_schema_v25_migration.js`, renamed from the v24 file per this
  project's "one canonical test targeting latest" convention): a v20 dataset and a very old
  legacy dataset both migrate cleanly through to schema_version 25 with `document_types` seeded
  (not left empty) and every seeded entry active; a brand-new install gets the same seed list;
  `newDocumentType()` defaults verified (`active: true`, `default_criticality: "normal"`, unique
  ids); seed list checked for no duplicate ids.
- **End-to-end against the actual bundled `index.html`** (`test_document_types_e2e.js`, 25
  checks): the seeded repository renders on first navigation; add/edit through the real form
  persists correctly with no duplicate record created on edit; deactivate hides a type from the
  default (active-only) view and Show Inactive reveals it marked INACTIVE; reactivate restores
  it; search narrows the list by name/code; `activeTypes()` correctly excludes deactivated types;
  delete removes the record; full route smoke test across all 16 routes including the new one.
- **Real-browser verification** (Chromium via Playwright): the seeded list, add form, and
  deactivate/reactivate toggle all render and function correctly in the dark theme; regression-
  checked that Documents' existing 5-category upload form and Vendor Management's own document
  category list are both untouched by this gate.

**What I have not tested:** this on your actual device. Same standard as every prior gate. Also
not done, deliberately, per the spec's own incremental-gates instruction: everything from Gate 2
of the Document Control spec onward (project-specific requirements, nomenclature validation,
status/revision workflow, schedule linking, vendor lookahead, dashboards, executive/portfolio
compliance) — this delivery is the foundation only.

## Gate 15 — Document Control 2: Project-Specific Document Requirements (2026-08-18)

Second gate of the 14-gate Document Control spec: not every document type in Gate 14's master
repository applies to every project — a manufacturing project has no use for a Baseline Programme
the way an EPC contract does. This gate is where a project's applicable subset gets selected,
kept editable throughout the project's life, and — per the spec's own explicit constraint — never
written back into the master repository itself.

**Scope decided before building:**

- **A flat join, same convention as `vendor_project_links`:** `project_document_requirements` is
  one row per (project, document_type) pairing, and a row's mere existence means "applicable to
  this project." No boolean flag that could sit in a false/undecided state, no fields beyond the
  pairing itself — due dates, status, and submission tracking are later Document Control gates'
  job (schedule linking, status/revision workflow), not this one. This gate only answers "does
  this type apply to this project."
- **Lives in Portfolio's project details panel**, not a new page — a new "DOCUMENT REQUIREMENTS"
  section next to the existing ATTACHMENTS/VENDORS/RESOURCES ASSIGNED sections, collapsed by
  default behind a "Manage" toggle (a full checklist of every active type would otherwise
  dominate an already-dense panel). Checking/unchecking a box toggles the join row immediately —
  no separate save step, matching how every other quick-toggle in this panel already works.
- **"Apply Template" is additive-only, and matches by name, never by touching `document_types`.**
  The five suggested templates (EPC, Industrial Construction, Manufacturing, Infrastructure,
  Energy — `PROJECT_TEMPLATES` in `store.js`) are hardcoded lists of suggested type *names*.
  Applying one adds a requirement for every ACTIVE type whose name matches, skips a name with no
  matching active type rather than fabricating one, and never removes an existing selection or
  edits a `document_types` record — "templates should only provide suggested document
  requirements... I must still be able to modify them," per the spec. Re-applying the same
  template is a safe no-op past the first pass (nothing to add twice).
- **Deactivating a document type (Gate 14's own control) hides it from the checklist going
  forward, but does not retroactively delete a requirement a project already selected for it** —
  a project's existing decision isn't silently revoked just because the type was later retired
  from the active list; it simply stops being offered as a *new* selection.

**What changed:** `store.js` (schema v25→v26: `project_document_requirements` array,
`newProjectDocumentRequirement()` factory, `PROJECT_TEMPLATES` constant — five templates whose
suggested names were all verified to match Gate 14's own seed list, so templates are usable out
of the box on a fresh install, not just in principle). **Changed:** `pages/portfolio.js` — new
`renderDocumentRequirementsSection()`, inserted into `renderProjectDetails()` right after
ATTACHMENTS; two new `uiState` fields (`docRequirementsOpen`, `docRequirementsTemplate`).

**Tested before delivery (25 pure-logic + 26 e2e checks + updated migration tests, full suite
re-run clean):**

- **Schema migration** (`test_store_schema_v26_migration.js`, renamed from the v25 file): the
  full v20→v26 chain and a legacy/brand-new install both land correctly with
  `project_document_requirements: []`; `newProjectDocumentRequirement()` factory defaults
  verified; every `PROJECT_TEMPLATES` suggested name checked against the actual seeded
  `document_types` list so a mismatched template name would fail this suite, not surface silently
  as "nothing happened" in the UI later.
- **End-to-end against the actual bundled `index.html`** (`test_project_document_requirements_e2e.js`,
  26 checks): a new project starts at 0 of N requirements; the checklist is collapsed by default
  and expands via Manage; checking/unchecking a box adds/removes exactly one join row (not a
  hidden flag); applying the EPC template adds exactly the matching-name count with zero
  duplicates on a second apply; the master `document_types` array is byte-for-byte unchanged
  (same length, same ids) after every operation above; deactivating a type removes it from the
  checklist's "of N" total while leaving an already-selected project's requirement for it intact;
  full 16-route smoke test.
- **Real-browser verification** (Chromium via Playwright): the checklist renders grouped by
  category with correct checkbox state; applying the Infrastructure template visibly checked
  exactly its 18 matching types with a toast confirmation; regression-checked that Documents'
  upload form, Document Types' master list, and Vendor Management are all untouched.

**What I have not tested:** this on your actual device. Same standard as every prior gate. Not
done, deliberately: Document Control gates 3-14 (nomenclature, status/revision workflow, schedule
linking, vendor lookahead, dashboards, executive/portfolio compliance) — still just the next
incremental piece of the foundation, not the whole system.

## Gate 16 — Document Control 3: Classification + Nomenclature (2026-08-18)

Third gate of the 14-gate Document Control spec, and the spec's own gate list bundles these two
together (Gate 3 — Classification + Nomenclature) rather than as separate items, so this delivery
does too. Documents move from "just a category + optional links" to carrying real classification
metadata, and uploads get a non-blocking naming-convention check.

**Scope decided before building:**

- **Classification fields are additive on top of the existing `category` field, not a
  replacement.** `documents.js`'s existing 5-value category and everything that reads it (upload
  form, filtering) is completely untouched — reconciling `category`/`VENDOR_DOCUMENT_CATEGORIES`/
  the Gate 14 master repository into one scheme was explicitly deferred when Gate 14 shipped, and
  stays deferred here; this gate adds new, independent fields alongside it.
- **`document_type_id` links to Gate 14's master repository**; `criticality` is suggested from
  that type's own `default_criticality` when picked, but stays independently editable — the same
  "suggested, not enforced" relationship Gate 15's templates have with the master repository, not
  a new pattern invented for this gate.
- **`package` and `contract_or_po` are free text, not real entities.** No Package/Contract/PO
  model exists anywhere in this app (confirmed during Gate 14's own inspection), and building one
  now would be commercial-module scope, not classification scope. Free text captures the
  reference without pretending it's a modeled relationship it isn't.
- **`vendor_id` reuses the existing Vendor Master** (Gate 13) — no new vendor data, just a link,
  with a "View Vendor" quick-nav button matching the existing "View Meeting"/"View in Gantt"
  pattern on the same row.
- **Nomenclature is warn-only, exactly per the spec's explicit "do not silently reject the
  document."** A configurable pattern (default `PROJECT-DISCIPLINE-DOCUMENTTYPE-NUMBER-REV`,
  editable in Settings, with an on/off toggle) is checked against the filename at upload time;
  a mismatch shows the expected name and never blocks or gates the Save button. Requires a new
  `project_code` field on Project (didn't exist before — added minimally, optional, for the
  PROJECT token specifically) since the spec's own example (`ABC-ELE-RFI-001-REV02`) needs a
  short project identifier that nothing in this app previously modeled.
- **The nomenclature check is a pure, standalone engine** (`documentNomenclatureEngine.js`, zero
  DOM/store access, same separation as every other engine in this app) — token substitution and
  case-insensitive, extension-agnostic comparison only; `documents.js` is the only place that
  gathers real values and renders the result.

**What changed:** `store.js` (schema v26→v27: `project_code` on `newProject()`; `document_type_id`
/`discipline`/`document_number`/`revision`/`package`/`contract_or_po`/`vendor_id`/`priority`/
`criticality`/`remarks` on `newDocument()`; `settings.document_nomenclature_pattern`/
`document_nomenclature_enabled`). **New file:** `documentNomenclatureEngine.js` (pure). **Changed:**
`pages/documents.js` (a new "Classification (optional)" field group in the upload form, a
non-blocking nomenclature notice, "View Vendor" quick-nav, classification metadata shown on each
document row), `pages/portfolio.js` (Project Code field in the Add/Edit form and details grid),
`pages/settings.js` (a new "Document Nomenclature" panel: enable toggle + pattern input),
`build.js` (bundle order).

**Tested before delivery (35 pure-logic + 26 e2e checks + updated migration tests, full suite
re-run clean):**

- **Schema migration** (`test_store_schema_v27_migration.js`, renamed from the v26 file): the
  full v20→v27 chain and a legacy/brand-new install both land correctly with every new field
  backfilled/defaulted (`project_code: ""`, `revision: "00"`, `priority: "medium"`, nomenclature
  settings defaulted), and the pre-existing `category` field confirmed completely untouched.
- **Pure engine logic** (`test_document_nomenclature_engine.js`, 8 checks): token substitution
  with all tokens present, with blanks (including the literal token `REV` itself resolving
  correctly), a custom pattern with a different separator/order, extension-stripping, and
  case-insensitive match/mismatch comparison, including the all-blank-tokens edge case.
- **End-to-end against the actual bundled `index.html`** (`test_document_classification_e2e.js`,
  26 checks): Portfolio's Project Code field persists; the Documents upload form's Document
  Type/Vendor selects are populated from the real store; picking a Document Type auto-suggests
  (and lets you override) Criticality; the existing Category field's 5-value list is unchanged;
  a document's classification metadata (type name, discipline, number+revision, vendor) displays
  correctly on its row; "View Vendor" navigates to and opens that vendor's real profile; the
  Settings nomenclature pattern and enable-toggle persist; the master `document_types`/`vendors`
  lists are confirmed unchanged throughout; full 16-route smoke test. The real file-driven
  upload+extraction pipeline itself isn't jsdom-testable in this codebase (documented precedent
  from Gate 10's own e2e test), so this file covers everything reachable without picking a file.
- **Real-browser verification** (Chromium via Playwright, a hand-built minimal valid PDF used to
  actually exercise the file-driven upload path jsdom can't): uploading `wrong-name.pdf` showed
  "Filename doesn't match the configured naming convention. Expected: “ABC-ELE--001-REV02”"
  (DOCUMENTTYPE blank since no type was picked in that pass); uploading
  `ABC-ELE-RFI-001-REV02.pdf` with Document Type = RFIs and matching classification fields showed
  "Filename matches the configured naming convention." — confirming the full pattern
  substitution, PDF extraction, and non-blocking warning/confirmation UI all work together
  end to end, not just in isolation.

**What I have not tested:** this on your actual device. Same standard as every prior gate. Not
done, deliberately: Document Control gates 4-14 (status/revision workflow, schedule↔document
linking, vendor lookahead, readiness/constraints, reminders, dashboards, executive/portfolio
compliance) — this is still the classification foundation, not the workflow on top of it.

## Gate 17 — Document Control 4: Status + Version Control (2026-08-18)

Fourth gate of the 14-gate Document Control spec: documents get a controlled lifecycle status and
real revision history — re-uploading a revised file no longer means either overwriting the old one
or letting every historical version clutter the list as its own row.

**Scope decided before building:**

- **Version control reuses Vendor Management's own proven pattern verbatim**
  (`document_group_id`/`revision_number`, "latest computed at render time, never a denormalized
  flag") rather than inventing a new convention — Gate 13's `vendor_documents.js` already solved
  this exact problem, so `documents.js`'s "New Revision"/"History" flow, list-collapsing, and
  cascading delete are a direct port of that established, tested pattern.
- **Status is a plain select, not an enforced state machine.** The spec describes two flows
  (Required→...→Approved, and Under Review→Rejected→Revision→Resubmitted) but every other
  status-like field in this app (`VENDOR_STATUSES`, `PROJECT_STATUSES`, `ACTIVITY_STATUSES`) is
  already a free-choice select, not a gated workflow — this gate matches that, letting the user set
  any status at any time rather than PCC deciding which transitions are "allowed." "Required" and
  "Not Started" from the spec's own flow describe a document that doesn't exist as a file yet,
  which is Gate 15's `project_document_requirements` territory, not a field on an actual uploaded
  record — so `DOCUMENT_STATUSES` starts at `draft`.
- **Status is editable right on the document's row** (a quick-change select, no separate save
  step), not just at upload time — a document's lifecycle state is expected to move over time,
  same "quick toggle" convention as Document Types' Deactivate button and Gate 15's requirement
  checkboxes.
- **A new revision never inherits "approved"/"rejected" from the one before it** — it defaults to
  `draft` regardless of where the prior revision ended up, since the new file hasn't actually been
  reviewed yet.
- **Delete removes the whole revision history, not just the visible row** — matching
  `vendor_documents.js`'s own established delete behavior exactly, so the two "revision history"
  features in this app don't disagree about what "Delete" means.
- **Both `documents.js`'s own list and Portfolio's ATTACHMENTS section collapse to latest-per-group
  only**, via one shared `window.PCC.files.latestOnly()` helper — a document with several revisions
  now shows as one row in both places instead of one row per historical revision.

**What changed:** `store.js` (schema v27→v28: `status`/`document_group_id`/`revision_number` on
`newDocument()`; `DOCUMENT_STATUSES` constant). **Changed:** `pages/documents.js` (Status field in
the upload form; a live Status select on each row; "New Revision" pre-filling the entire
classification from the latest revision; a "History" expand panel; list rendering collapsed to
latest-only; delete cascades across the whole group; new `latestDocuments()`/`revisionsFor()`
helpers, the former exported as `window.PCC.files.latestOnly()`), `pages/portfolio.js`
(ATTACHMENTS section now uses `latestOnly()` too).

**Tested before delivery (30 pure-logic + 26 e2e checks + updated migration tests, full suite
re-run clean):**

- **Schema migration** (`test_store_schema_v28_migration.js`, renamed from the v27 file): the
  full v20→v28 chain and a legacy/brand-new install both land correctly with every existing
  document backfilled as its own single-revision group (`document_group_id` defaulting to its own
  id, `revision_number: 1`, `status: "draft"`); `newDocument()`'s group-id-defaulting and
  explicit-group-id (new-revision) paths both verified.
- **End-to-end against the actual bundled `index.html`** (`test_document_revision_status_e2e.js`,
  26 checks): a single-revision document shows no History button; "New Revision" pre-fills
  classification and resets status to Draft; a second revision collapses the list to latest-only
  (older filename no longer a top-level row) with a correct "History (2)" count; the History panel
  lists the older revision; the row's Status select updates the store immediately; Portfolio's
  ATTACHMENTS section shows the same latest-only view; Delete removes both revisions (confirmed via
  the actual confirm() warning text mentioning the revision count) and both records; full 16-route
  smoke test. The real file-driven upload pipeline itself isn't jsdom-testable in this codebase
  (documented precedent from Gates 10 and 16), so this file covers everything reachable without
  picking a file, and directly seeds a second revision via the store the way a completed upload
  would leave it.
- **Real-browser verification** (Chromium via Playwright, two real minimal-PDF uploads through the
  actual form): uploaded a first revision (correctly landing on "Revision 1"), then a genuine
  second "New Revision" upload — which correctly triggered the existing duplicate-detection warning
  (identical file bytes) requiring "Continue Anyway" before Save enabled, confirming Gate 4's new
  version-control flow and the pre-existing duplicate-detection feature compose correctly rather
  than conflicting. After saving, the list correctly showed only "spec-rev01.pdf" / "Revision 2" as
  the top-level row, "History (2)" expanded to reveal "Rev 1 — spec-rev00.pdf," matching the
  screenshot exactly.

**What I have not tested:** this on your actual device. Same standard as every prior gate. Not
done, deliberately: Document Control gates 5-14 (schedule↔document linking and lead time, vendor
lookahead, readiness/constraints, reminders, dashboards, executive/portfolio compliance) — status
and version control are the foundation this gate adds; the workflow that reads and acts on them
comes later.

## Gate 18 — Document Control UX Refinement (2026-08-18)

Not a new numbered spec gate — direct user feedback on Gate 14/15's already-shipped UX, fixed
before moving on to Document Control gate 5. The feedback, verbatim: *"There is a issue the
document types sits separately I wanted it to be part of project creation. Where I will select
which documents are currently available and which I will required later on. Also there are only
vendor related documents. There is no project creation related documents."* Three separate
complaints, each confirmed by name (not guessed at) via `AskUserQuestion` before touching code:

- **Placement:** move document-requirement selection out of Portfolio Details' separately-toggled
  "Manage" section and into the Add/Edit Project form itself, so it's chosen at project-creation
  time rather than as an afterthought on an already-created project.
- **Availability semantics:** "Available" vs "Required" must be **computed**, not a manually-set
  label — available means a document with a matching `document_type_id` actually exists for this
  project; nothing new is stored for it.
- **Missing document types:** the Gate 14 seed list read as execution/vendor-submittal-heavy (ITP,
  Method Statement, Material Submittal, ...) with nothing representing what a project itself
  generates at setup/kickoff, independent of any vendor.

**What changed:**

- `store.js` (schema v28→v29): a new `PROJECT_SETUP_TYPE_SEED` constant — ten types (Project
  Charter, Kickoff Checklist, Statutory/Regulatory Approvals, Land/Site Handover, Insurance
  Documents, Permits & Licenses, Project Organization Chart, Communication Plan, Project
  Execution Plan, Project Quality Plan) — appended to a fresh install's seed list and backfilled
  onto an upgrading install's `document_types`, skipping any name the user already has (either
  hand-added or from a prior run of the same migration step) rather than creating a duplicate.
- `pages/portfolio.js`:
  - New `computeRequirementAvailability(data, projectId, documentTypeId)` — checks whether a
    `documents` record exists with a matching `project_id`/`document_type_id`. Never stored; same
    "computed at render time, never denormalized" pattern Gate 13/17 used for "latest revision."
  - New `renderDocumentRequirementsField()` — the requirement checklist (grouped by category,
    Apply Template) now renders **inside** `renderForm()`, both Add and Edit. It operates on a new
    uncommitted `uiState.formSelectedDocTypeIds` array, initialized once when the form opens (the
    "+ Add Project" / "Edit" / "Edit Requirements" entry points), not by `render()` — a checkbox
    toggle's own internal re-render only rebuilds this field's subtree, so it never disturbs
    whatever's mid-typing in the Project Name/dates/etc. fields above it. Nothing is written to
    the store until Save; a checked-but-unsaved item shows a live Available/Required badge too, so
    even during creation you can see how the requirement would read (a new project always shows
    Required — there are no documents yet to match against).
  - `renderForm()`'s submit handler now reconciles `project_document_requirements` **atomically**
    with the project record in one `store.update()` call: removes rows for anything unchecked,
    adds rows for anything newly checked, leaves everything else untouched. Works identically for
    a new project (created and given requirements in the same save) and an edit (diffed against
    whatever was already selected).
  - `renderDocumentRequirementsSection()` (Portfolio Details) is now a **read-only** summary —
    "DOCUMENT REQUIREMENTS (available of total)" plus a per-type Available/Required badge, no
    checkboxes, no Apply Template — with an "Edit Requirements" button that jumps straight into
    the Edit Project form, pre-selecting the project's current requirements. Deliberately keyed
    off *all* `document_types`, not just active ones, so an existing requirement keeps showing
    (with its name) even after its type is later deactivated elsewhere — only a fully-deleted type
    drops off, which the lookup guards against.

**Tested before delivery (2 pure-logic-adjacent + 29 e2e + updated migration checks, full suite
re-run clean, 482 checks total):**

- **Schema migration** (`test_store_schema_v29_migration.js`, renamed from the v28 file): the full
  chain and a legacy/brand-new install both land on schema_version 29 with all ten Gate 18 types
  present; a dedicated check migrates a v28 dataset that already has a hand-added "Project
  Charter" type and confirms no duplicate is created — the user's own record survives untouched,
  and the other nine names with no collision are still added.
- **End-to-end against the actual bundled `index.html`** (`test_project_document_requirements_e2e.js`,
  rewritten, 29 checks): the Add form's requirement field starts at 0 selected with no separate
  "Manage" toggle; checking a box and applying a template updates the field live while the store
  stays untouched; Save commits the project and its requirements in one step; Cancel discards an
  uncommitted selection; Portfolio Details shows the read-only summary with an "Edit Requirements"
  entry point and no checkboxes; attaching a document with a matching `document_type_id` flips
  that requirement's badge from Required to Available, live; editing reconciles both an unchecked
  removal and a newly-checked addition correctly; the master `document_types` repository stays
  byte-for-byte unchanged throughout; deactivating a type hides it from the Edit form's checklist
  while its existing requirement keeps showing in the Details summary; full 16-route smoke test.
- **Real-browser verification** (Chromium via Playwright): opened Add Project, confirmed the
  requirement field renders inline (no separate section), checked BOQ, applied the EPC template
  (24 of 38 selected, matching the seeded total of 28 original + 10 new Gate 18 types), saved,
  confirmed the project and a read-only "0 of 24 available" summary appeared in Details, and that
  "Edit Requirements" reopens the form with BOQ still checked — zero console/page errors through
  the whole flow.

**What I have not tested:** this on your actual device. Same standard as every prior gate. This
was a UX fix to already-shipped Gate 14/15 work, not new scope — Document Control gates 5-14
remain exactly where Gate 17 left them.

## Gate 19 — Document Control 5: Schedule Due Dates (2026-08-18)

Fifth gate of the 14-gate Document Control spec. Scoped in a short paragraph and confirmed via
`AskUserQuestion` before building, per this project's standing "propose, wait for yes, build
exactly that" discipline for this sub-spec. Kept deliberately small: the spec's own gate list
splits "schedule due dates," "schedule↔document linking," and "lead time" into three separate
gates (5, 7, 8) — this one is due dates only. Schedule *linking* (attaching a requirement to an
actual Schedule activity/milestone) is Gate 7's job; lead-time calculation off that link is
Gate 8's. Neither is touched here.

**What changed:**

- `store.js` (schema v29→v30): `project_document_requirements` rows gain an optional
  `planned_submission_date` (manual date string, `null` by default) — `newProjectDocumentRequirement()`
  defaults it to `null`; the migration backfills `null` onto every existing row that predates this
  gate, leaving any row (there are none pre-Gate-5, but the migration is defensive) that somehow
  already had a value untouched.
- `pages/portfolio.js`:
  - New `computeRequirementStatus(data, projectId, documentTypeId, plannedDate)` returns
    `"available" | "overdue" | "required"` — `available` wins if a matching document exists
    (unchanged from Gate 18's `computeRequirementAvailability`); otherwise `overdue` if
    `plannedDate` has passed, else `required`. Computed at render time, never stored, same as
    every "status" this app has added since Gate 13.
  - `renderDocumentRequirementsField()` (the Add/Edit Project form's checklist) grows a `<input
    type="date">` next to each checked type, mirrored in a new uncommitted
    `uiState.formDueDates` map (`document_type_id` → date string), seeded at the same three
    button-click moments `formSelectedDocTypeIds` already was ("+ Add Project", "Edit", "Edit
    Requirements") — never inside `render()` itself, so a date edit's own subtree-only re-render
    doesn't wipe out an in-progress edit elsewhere in the form. Unchecking a type also clears its
    entry in `formDueDates`, so a later re-check starts blank rather than resurrecting a stale
    date from earlier in the same form session.
  - `renderForm()`'s submit handler reconciles `planned_submission_date` onto each selected type's
    row in the same `store.update()` call that reconciles selection itself — updates the date on
    an already-existing row, sets it on a newly-created one, atomically with the project record.
  - `renderDocumentRequirementsSection()` (Portfolio Details' read-only summary) shows each
    requirement's due date inline (`"<name> — due <date>"`) when set, an Overdue badge via the
    same `computeRequirementStatus()`, and an overdue count appended to the section header
    (`"(N of M available, X overdue)"`) once at least one requirement is overdue — omitted
    entirely when the count is zero, so the header reads exactly as it did pre-Gate-5 for any
    project with nothing overdue.

**Tested before delivery (1 migration + 6 new e2e checks added to the existing Document Control
files, full suite re-run clean, 488 checks total):**

- **Schema migration** (`test_store_schema_v30_migration.js`, renamed from the v29 file): the full
  chain and a legacy/brand-new install land on schema_version 30; `newProjectDocumentRequirement()`
  defaults `planned_submission_date` to `null`; a dedicated check migrates a v29 dataset with one
  requirement row missing the field (backfilled to `null`) and one that already has a date
  (survives untouched).
- **End-to-end against the actual bundled `index.html`** (`test_project_document_requirements_e2e.js`,
  extended in place rather than a new file, matching how Gate 18 folded into this same file):
  checking a type reveals its date input, unchecking hides it; a past date on a not-yet-available
  requirement shows Overdue, clearing the date reverts to Required; Save persists the date onto
  the store row atomically with the rest of the requirement; re-opening Edit pre-fills the stored
  date; the read-only Details summary shows the due date text and the header's overdue count once
  a date has passed; full 16-route smoke test.
- **Real-browser verification** (Chromium via Playwright): opened Add Project, checked BOQ, set a
  past due date, confirmed the OVERDUE badge rendered inline, saved, and confirmed the date
  round-tripped into the store exactly as entered (`2020-01-01`) — zero console/page errors
  through the whole flow.

**What I have not tested:** this on your actual device. Same standard as every prior gate. Not
done, deliberately: Document Control gates 6-14 (vendor register, schedule↔document linking and
lead time, vendor lookahead, readiness/constraints, reminders, dashboards, executive/portfolio
compliance) — this gate only adds a manual due date, nothing schedule-derived yet.

## Gate 20 — Document Control 6: Vendor Register (2026-08-18)

Sixth gate of the 14-gate Document Control spec. Scoped and confirmed via `AskUserQuestion` before
building, same discipline as every gate in this sub-spec. Flagged one wrinkle up front: this app
already has a full Vendor Management module (Gate 13 — `vendors`, `vendor_documents`,
`vendor_project_links`, ...), which isn't part of this 14-gate sub-spec, so "Vendor Register" here
could have meant a second, competing vendor list. Confirmed instead as: an optional assignment of
*which existing vendor* is expected to submit each document requirement — reusing Vendor
Management's `vendors` verbatim, not inventing a second register.

**What changed:**

- `store.js` (schema v30→v31): `project_document_requirements` rows gain an optional `vendor_id`
  (`""` default, same "existence-or-empty, never null-vs-undefined ambiguity" convention as every
  other optional foreign key in this app) pointing at an existing `vendors` record. The migration
  backfills `""` onto every existing row that predates this gate.
- `pages/portfolio.js`:
  - `renderDocumentRequirementsField()` (the Add/Edit Project form's checklist) grows a `<select>`
    of `data.vendors` next to each checked type's due-date input, mirrored in a new uncommitted
    `uiState.formVendorIds` map — same seeded-at-button-click, uncommitted-until-Save treatment as
    `formDueDates`. Unchecking a type clears its vendor assignment too.
  - `renderForm()`'s submit handler reconciles `vendor_id` onto each selected type's row in the
    same `store.update()` call that already reconciles selection and due date.
  - `renderDocumentRequirementsSection()` (Portfolio Details' read-only summary) appends the
    assigned vendor's name to each requirement's line when set; looked up defensively (falls back
    to not showing a vendor rather than throwing) so a later-deleted vendor record doesn't break
    the summary.

**Tested before delivery (2 migration + 7 new e2e checks added to the existing Document Control
files, full suite re-run clean, 494 checks total):**

- **Schema migration** (`test_store_schema_v31_migration.js`, renamed from the v30 file): the full
  chain and a legacy/brand-new install land on schema_version 31; `newProjectDocumentRequirement()`
  defaults `vendor_id` to `""`; a dedicated check migrates a v30 dataset with one requirement row
  missing `vendor_id` (backfilled to `""`) and one that already has one assigned (survives
  untouched).
- **End-to-end against the actual bundled `index.html`** (`test_project_document_requirements_e2e.js`,
  extended in place again): a checked requirement shows a vendor select defaulting to unassigned,
  listing the seeded vendor; Save persists the assignment atomically with the rest of the
  requirement; re-opening Edit pre-fills the stored vendor; the read-only Details summary shows
  the vendor's name inline; the master `vendors` list stays untouched (Vendor Register creates
  nothing of its own); full 16-route smoke test. Picked up one incidental test-scoping issue along
  the way — with three project cards on screen, an unscoped "find the 'Details' button" helper can
  click the wrong card (only the currently-expanded card reads "Hide Details"; every other
  collapsed card still matches plain "Details"), fixed with a card-scoped lookup rather than
  relying on click order.
- **Real-browser verification** (Chromium via Playwright): seeded a vendor directly via the store,
  opened Add Project, checked BOQ, selected the vendor from its new dropdown, saved, and confirmed
  the assignment round-tripped into the store exactly as selected — zero console/page errors.

**What I have not tested:** this on your actual device. Same standard as every prior gate. Not
done, deliberately: Document Control gates 7-14 (schedule↔document linking and lead time, vendor
lookahead, readiness/constraints, reminders, dashboards, executive/portfolio compliance) — this
gate only adds "who's expected to submit it," nothing that reads or acts on the assignment yet
(that's gate 9, Vendor Lookahead).

## Gate 21 — Document Control 7: Schedule↔Document Linking (2026-08-18)

Seventh gate of the 14-gate Document Control spec. Scoped and confirmed via `AskUserQuestion`
before building, same discipline as every gate in this sub-spec. A requirement can now be tied to
one of the project's own Schedule activities — purely a link, deliberately doing nothing else:
no date is read from or written to the linked activity in either direction. Deriving a due date
FROM the link (and a lead time before it) is explicitly gate 8's job (Schedule-Driven Dates/Lead
Time), not this one's — collapsing the two would violate the sub-spec's own gate split, the same
discipline Gate 19 already applied when it kept due dates separate from gate 7/8.

**What changed:**

- `store.js` (schema v31→v32): `project_document_requirements` rows gain an optional `activity_id`
  (`""` default) pointing at an existing `activities` record, scoped implicitly to the same
  project (the picker only ever lists that project's own activities). The migration backfills
  `""` onto every existing row that predates this gate.
- `pages/portfolio.js`:
  - New `activityOptionsFor(select, data, projectId, selectedActivityId)` — same helper
    `documents.js`/`risks.js` already have for their own Gate 10 activity links, duplicated here
    per this app's established convention (each page module owns its own small helpers rather
    than sharing a util layer). Labels each option `"<schedule name>: <activity name>"`.
  - `renderDocumentRequirementsField()` (the Add/Edit Project form's checklist) grows a "Linked
    Activity" `<select>` next to Gate 6's vendor select, mirrored in a new uncommitted
    `uiState.formActivityIds` map — same seeded-at-button-click, uncommitted-until-Save treatment
    as `formDueDates`/`formVendorIds`. For a brand-new project (no id yet), the picker correctly
    shows no activities — you can't link to a Schedule activity of a project that doesn't exist
    yet, so this isn't a bug, it's just reality until the project's been saved once.
  - `renderForm()`'s submit handler reconciles `activity_id` onto each selected type's row in the
    same `store.update()` call that already reconciles selection, due date, and vendor.
  - `renderDocumentRequirementsSection()` (Portfolio Details' read-only summary) appends the
    linked activity's schedule + activity name to each requirement's line when set; looked up
    defensively (falls back to not showing a link rather than throwing) so a later-deleted
    activity doesn't break the summary.

**Tested before delivery (2 migration + 6 new e2e checks added to the existing Document Control
files, full suite re-run clean, 502 checks total):**

- **Schema migration** (`test_store_schema_v32_migration.js`, renamed from the v31 file): the full
  chain and a legacy/brand-new install land on schema_version 32; `newProjectDocumentRequirement()`
  defaults `activity_id` to `""`; a dedicated check migrates a v31 dataset with one requirement
  row missing `activity_id` (backfilled to `""`) and one that already has one linked (survives
  untouched).
- **End-to-end against the actual bundled `index.html`** (`test_project_document_requirements_e2e.js`,
  extended in place again): a checked requirement shows a Linked Activity select listing the
  project's own seeded activity; Save persists the link atomically with the rest of the
  requirement *and* leaves `planned_submission_date`/`vendor_id` untouched; re-opening Edit
  pre-fills the stored link; the read-only Details summary shows the schedule + activity name
  inline; the master `schedules`/`activities` stay untouched (this feature creates nothing of its
  own); full 16-route smoke test. Added a small `ensureCardExpanded()` test helper after hitting
  the same "which project card's 'Details' button" ambiguity Gate 20 flagged — a card already
  expanded from an earlier check reads "Hide Details," so a later check assuming it still reads
  plain "Details" clicks nothing and throws; the helper checks first rather than assuming either
  state.
- **Real-browser verification** (Chromium via Playwright): seeded a project with a schedule and
  activity directly via the store, opened Edit, checked BOQ, confirmed both the vendor and the new
  activity select render on the row, selected the activity, saved, and confirmed the link
  round-tripped into the store exactly as selected — zero console/page errors.

**What I have not tested:** this on your actual device. Same standard as every prior gate. Not
done, deliberately: Document Control gates 8-14 (schedule-derived lead time off this link, vendor
lookahead, readiness/constraints, reminders, dashboards, executive/portfolio compliance) — this
gate only adds the link itself, nothing reads or acts on it yet.

## Gate 22 — Document Control 8: Schedule-Driven Dates/Lead Time (2026-08-18)

Eighth gate of the 14-gate Document Control spec. Scoped and confirmed before building, same
discipline as every gate in this sub-spec. Builds directly on Gate 21's `activity_id` link: a
requirement can now carry a lead time (in days) that, combined with the linked activity's start
date, produces a *suggested* due date — but the suggestion never writes itself in. It's applied
only via an explicit one-click action, the same "suggested, not enforced" shape Gate 15's project
templates and Gate 16's criticality auto-suggestion already established for this app. Deliberately
does not touch `planned_submission_date` or `activity_id` automatically in any other path — no
recalculation on activity reschedule, no silent overwrite of a manually-set due date.

**What changed:**

- `store.js` (schema v32→v33): `project_document_requirements` rows gain an optional
  `lead_time_days` (`null` default), meaningful only alongside `activity_id`. The migration
  backfills `null` onto every existing row that predates this gate.
- `pages/portfolio.js`:
  - New day-math helpers (`toDayNumber`/`toIsoDate`/`addDays`) — same shape as
    `scheduleGanttLayout.js`'s own versions, duplicated per this app's per-module-helpers
    convention — plus `activityStartDate(activity)`, which applies this app's standing date
    precedence (calculated `early_start` wins over `planned_start`), and
    `computeSuggestedDueDate(data, activityId, leadTimeDays)`, which returns the activity's start
    date minus the lead time, or `null` if either input is missing or the activity has no usable
    start date yet.
  - `renderDocumentRequirementsField()` (the Add/Edit Project form's checklist) grows a lead-time
    number input next to Gate 21's activity select, mirrored in a new uncommitted
    `uiState.formLeadTimes` map with the same seeded-at-button-click/uncommitted-until-Save
    treatment as the others. When a suggested date is computable and differs from the current due
    date, a `"Suggested: <date>"` note appears with a **"Use"** button that copies it into the due
    date field — a single explicit click, never automatic, and the note disappears once the due
    date already matches (nothing left to suggest).
  - `renderForm()`'s submit handler reconciles `lead_time_days` onto each selected type's row in
    the same `store.update()` call that already reconciles due date, vendor, and activity link.
  - `renderDocumentRequirementsSection()` (Portfolio Details' read-only summary) appends
    `"(Nd lead time)"` after the linked activity's name when a lead time is set.

**Tested before delivery (2 migration + 6 new e2e checks added to the existing Document Control
files, full suite re-run clean, 514 checks total):**

- **Schema migration** (`test_store_schema_v33_migration.js`, renamed from the v32 file): the full
  chain and a legacy/brand-new install land on schema_version 33; `newProjectDocumentRequirement()`
  defaults `lead_time_days` to `null`; a dedicated check migrates a v32 dataset with one
  requirement row missing `lead_time_days` (backfilled to `null`) and one that already has one set
  (survives untouched).
- **End-to-end against the actual bundled `index.html`** (`test_project_document_requirements_e2e.js`,
  extended in place again): entering a lead time next to a linked activity shows the exact
  suggested date (verified against a seeded `planned_start`, e.g. 10 days before `2026-10-01` reads
  `Suggested: 2026-09-21`) without touching the due-date field until "Use" is explicitly clicked;
  clicking it applies the date and the suggestion disappears; Save persists both fields atomically
  with the rest of the requirement; re-opening Edit pre-fills the stored lead time; the read-only
  Details summary shows it inline with the linked activity; full 16-route smoke test.
- **Real-browser verification** (Chromium via Playwright): seeded a project with an activity dated
  `planned_start: 2026-12-01`, opened Edit, checked BOQ, linked the activity, entered a 7-day lead
  time, confirmed `Suggested: 2026-11-24` rendered correctly (2026-12-01 minus 7 days), clicked
  "Use," saved, and confirmed both `lead_time_days: 7` and `planned_submission_date: "2026-11-24"`
  round-tripped into the store exactly as computed — zero console/page errors.

**What I have not tested:** this on your actual device. Same standard as every prior gate. Not
done, deliberately: Document Control gates 9-14 (vendor lookahead, readiness/constraints,
reminders, dashboards, executive/portfolio compliance) — this gate only adds the suggestion
mechanism, nothing surfaces overdue/upcoming requirements across the portfolio yet (that's later
gates' job).

## Gate 23 — Document Control 9: Vendor Lookahead (2026-08-18)

Ninth gate of the 14-gate Document Control spec. Scoped and confirmed before building, same
discipline as every gate in this sub-spec. Flagged up front, same as Gate 20 was for "Vendor
Register": this app already has a full Vendor Management module (Gate 13) with its own 9-tab
Vendor Profile page — "Vendor Lookahead" here means a read-only view of what's expected from a
vendor, surfaced inside that existing profile, not a new page or a new register.

**What changed:**

- `pages/vendors.js`: a new 10th tab, **"Document Lookahead,"** on the existing Vendor Profile
  page. Pure read-only aggregation — no schema changes, nothing written back:
  - New `renderLookaheadTab()` lists every `project_document_requirements` row with a matching
    `vendor_id` (Gate 6), across **all** of that vendor's projects — deliberately not scoped to
    only projects with a formal `vendor_project_links` record, since the document requirement
    assignment itself (made from Portfolio's Add/Edit Project form) is the actual source of truth
    for "is this vendor expected to submit something here."
  - Each row shows the document type, project name, due date (or "No due date set" — never
    fabricates one), a computed Available/Overdue/Required badge (same
    `computeRequirementStatus()` logic as `pages/portfolio.js`'s own, duplicated per this app's
    per-module-helpers convention), and — when set — the linked Schedule activity (Gate 21) and
    lead time (Gate 22).
  - Sorted soonest-due-first; requirements with no due date sort last rather than first, so the
    most time-sensitive items surface at the top.
  - A summary line at the top: total requirements assigned, how many distinct projects they span,
    and an overdue count (only shown when nonzero).
  - Empty state when nothing is assigned yet, pointing back to where assignment actually happens
    (Portfolio's Add/Edit Project form) rather than leaving a blank tab with no next step.

**Tested before delivery (11 new e2e checks in a new file, full suite re-run clean, 525 checks
total):**

- **End-to-end against the actual bundled `index.html`** (new file,
  `test_vendor_lookahead_e2e.js`, 11 checks): the tab shows an empty state before any assignment;
  seeding three requirements (one overdue, one with a matching document despite also having a past
  due date, one linked to a future Schedule activity with a 15-day lead time but no manual due
  date) produces the correct summary counts, per-row status badges (confirming a matching document
  wins over a past due date — Available, not Overdue), project names, due dates, and the linked
  activity/lead-time text; sort order is verified soonest-due-first with the no-due-date row last;
  unassigning a vendor from a requirement removes it from the lookahead on the very next render
  with no separate wiring, since the tab computes directly from the store; full route smoke check.
- **Real-browser verification** (Chromium via Playwright): seeded a vendor and an overdue
  requirement directly via the store, opened the vendor's profile, clicked "Document Lookahead,"
  and confirmed the summary line and the row (with its Overdue badge and due date) rendered
  correctly — zero console/page errors.

**What I have not tested:** this on your actual device. Same standard as every prior gate. Not
done, deliberately: Document Control gates 10-14 (readiness/constraint flagging on activities,
reminders/notifications, dashboards, executive summary, portfolio compliance rollups) — this gate
only adds a vendor-facing view; nothing yet acts on what it surfaces (no reminders sent, no
portfolio-wide rollup of overdue-by-vendor).

## Gate 24 — Document Control 10: Readiness/Constraints (2026-08-18)

Tenth gate of the 14-gate Document Control spec. Scoped and confirmed before building, same
discipline as every gate in this sub-spec. Reads Gate 21's `activity_id` link in reverse: an
activity is "Not Ready" when at least one document requirement governed by it isn't yet Available.
Deliberately kept to the Activity Detail Panel only — a purely informational, read-only signal,
never an enforced constraint (this app has no workflow-blocking anywhere else either; Gate 17's
document status is a plain select, not a gate). Visual overlay on the Gantt bars themselves was
explicitly considered and deferred — a bigger lift better suited to a later Dashboards-style gate,
not this one.

**What changed:**

- `pages/schedule.js`: a new **"Document Readiness"** section on the existing Activity Detail
  Panel, right after Gate 10 (Activity Linking)'s own Linked Records section:
  - New `computeRequirementStatus()` — same Available/Overdue/Required logic as
    `portfolio.js`/`vendors.js`'s own copies, duplicated per this app's per-module-helpers
    convention.
  - New `renderDocumentReadinessSection()` lists every `project_document_requirements` row whose
    `activity_id` names this activity, each with its computed status badge and due date (or no
    due date, never fabricated). An overall **READY** / **NOT READY** summary line at top — NOT
    READY the moment even one linked requirement isn't yet Available, regardless of how many
    others already are.
  - Empty state ("No document requirements are linked to this activity yet...") when nothing is
    linked — no readiness line rendered at all in that case, since there's nothing to be ready
    about.

**Tested before delivery (9 new e2e checks in a new file, full suite re-run clean, 534 checks
total):**

- **End-to-end against the actual bundled `index.html`** (new file,
  `test_activity_document_readiness_e2e.js`, 9 checks): an unlinked activity shows the empty state
  with no readiness line; linking one unfulfilled requirement shows NOT READY with a Required
  badge and its due date; a past due date on it flips the badge to Overdue, still NOT READY;
  attaching a matching document flips both the row to Available and the overall line to READY; an
  activity with two linked requirements (one Available, one still Required) reads NOT READY
  overall — confirming "any one unfulfilled requirement" logic, not "all fulfilled" majority logic;
  the Edit button remains present throughout, confirming readiness is informational and never
  blocks editing; full route smoke check.
- **Real-browser verification** (Chromium via Playwright): seeded a project/schedule/activity with
  one overdue, unfulfilled requirement directly via the store, opened the activity's detail panel,
  and confirmed the "NOT READY" line and the requirement's Overdue badge rendered correctly — zero
  console/page errors.

**What I have not tested:** this on your actual device. Same standard as every prior gate. Not
done, deliberately: Document Control gates 11-14 (reminders/notifications, dashboards, executive
summary, portfolio compliance rollups) — this gate only surfaces readiness when you open an
activity's own detail panel; there's no portfolio-wide rollup or Gantt-level visual flag yet.

## Gate 25 — Document Control 11: Reminders/Notifications (2026-08-18)

Eleventh gate of the 14-gate Document Control spec. Scoped and confirmed before building, same
discipline as every gate in this sub-spec. This app is a single offline `file://` deliverable with
no server and no channel for real push/email — "Reminders/Notifications" here means the in-app
equivalent: a portfolio-wide surface on the Dashboard, the first thing seen on open, rather than
requiring the user to dig into each project/vendor/activity to notice something is due.

**What changed:**

- `pages/dashboard.js`:
  - New `computeReminders()` — every `project_document_requirements` row, across ALL active
    (non-archived) projects, that's either already Overdue or Required with a due date inside the
    next 14 days (`DUE_SOON_WINDOW_DAYS`). Available requirements and requirements with no due
    date at all never surface — nothing to remind about. Same
    Available/Overdue/Required status computation as `portfolio.js`/`vendors.js`/`schedule.js`'s
    own copies, duplicated a fourth time now per this app's per-module-helpers convention. Sorted
    with a single ascending date sort, which already puts every Overdue row (a past date) ahead of
    every Due Soon row (today or later) with no separate grouping pass needed.
  - New **"Document Reminders"** panel, right below the existing KPI grid: each row shows document
    type, project name, due date, vendor (if assigned, Gate 20), a status badge, and a "View
    Project" button. Empty state when nothing qualifies.
  - Two new KPI cards, "Overdue Docs" and "Due Soon (14d)," added to the existing grid.
- `pages/portfolio.js`: new tiny public API, `window.PCC.portfolio.viewProject(projectId)` — sets
  `uiState.expandedId` so the Dashboard's "View Project" button can land on Portfolio with that
  project's Details already expanded. Same "expose one small view hook" pattern
  `executiveCenter.js`'s own `viewProject()` already established.

**Tested before delivery (10 new e2e checks in a new file, full suite re-run clean, 544 checks
total):**

- **End-to-end against the actual bundled `index.html`** (new file,
  `test_dashboard_reminders_e2e.js`, 10 checks): empty state and zero-value KPIs before any
  requirement exists; seeding four requirements (overdue, due-soon, far-future, and
  available-despite-a-past-due-date) surfaces exactly the two that qualify — confirming the
  far-future one is correctly excluded and, critically, that an Available requirement never
  appears even with a past due date; sort order verified (overdue row before due-soon row); KPI
  counts verified; "View Project" confirmed to navigate into Portfolio with that project's Details
  expanded; fulfilling the overdue requirement (attaching a matching document) drops it from the
  panel and its KPI on the very next render, live, with no separate wiring; full route smoke
  check.
- **Real-browser verification** (Chromium via Playwright): seeded a project with one overdue
  requirement directly via the store, opened Dashboard, confirmed the reminders panel and Overdue
  badge rendered correctly, clicked "View Project," and confirmed it landed on Portfolio with that
  project's Details expanded — zero console/page errors.

**What I have not tested:** this on your actual device. Same standard as every prior gate. Not
done, deliberately: Document Control gates 12-14 (dashboards, executive summary, portfolio
compliance rollups) — this gate is a single reminders panel, not a full dashboards suite; the
14-day due-soon window is currently hardcoded, not user-configurable.

## Gate 26 — Document Control 12: Dashboards (2026-08-18)

Twelfth gate of the 14-gate Document Control spec. Scoped and confirmed before building, same
discipline as every gate in this sub-spec. Distinct from Gate 25's Dashboard reminders panel
(time-sensitive Overdue/Due-Soon alerts) and from the later Executive Summary (gate 13, narrative
text) and Portfolio Compliance (gate 14, a rollup/printable report) gates — this one is
charts/tables only: portfolio-wide compliance stats, nothing narrative, no print view.

**What changed:**

- New page, **`pages/documentControlDashboard.js`**, registered in `app.js`, added to the sidebar
  under REGISTERS (next to Document Types) in `layout.js`, and added to `build.js`'s `JS_ORDER`:
  - Overall KPI row: total requirements, % Available, count Required, count Overdue — across
    every active (non-archived) project's document requirements portfolio-wide.
  - **Compliance by Project** — every active project with at least one requirement, each showing
    "N of M available (X%)" and an overdue-count badge when nonzero, sorted **worst-compliance-
    first** (lowest % Available, ties broken by highest overdue count) so problem projects surface
    at the top rather than being buried alphabetically. Each row has a "View Project" button
    reusing Gate 25's `window.PCC.portfolio.viewProject()` hook.
  - **Compliance by Document Type** — the same grouping/sort, but by document type instead of
    project, so a type that's chronically late across the whole portfolio (not just one project)
    is visible too.
  - `computeRequirementStatus()` duplicated a fifth time now (`portfolio.js`, `vendors.js`,
    `schedule.js`, `dashboard.js`, `documentControlDashboard.js`) — same
    Available/Overdue/Required logic every Document Control gate since Gate 18 has used. Purely
    computed, read-only: nothing here is stored or written back.
  - Empty state before any requirement exists anywhere in the active portfolio.

**Tested before delivery (27 new e2e checks in a new file, full suite re-run clean, 571 checks
total):**

- **End-to-end against the actual bundled `index.html`** (new file,
  `test_document_control_dashboard_e2e.js`, 27 checks): empty state before any requirement exists;
  seeding requirements across two active projects plus one archived project (whose requirement
  must never appear anywhere on this dashboard) produces correct portfolio-wide KPI counts; the
  per-project grouping correctly combines multiple requirements per project and sorts the
  0%-available project ahead of the 50%-available one; the per-document-type grouping correctly
  combines the same document type's requirements *across* both projects into one line; "View
  Project" navigates into Portfolio with that project's Details expanded; confirmed the dashboard
  writes nothing back (all 4 seeded rows survive byte-for-byte); a full 17-route smoke test
  confirming the new route joins cleanly with every existing page.
- **Real-browser verification** (Chromium via Playwright): seeded two projects with different
  compliance levels directly via the store, clicked the new sidebar link, confirmed the KPI row
  and both compliance breakdowns rendered with exactly the expected numbers — zero console/page
  errors.

**What I have not tested:** this on your actual device. Same standard as every prior gate. Not
done, deliberately: Document Control gates 13-14 (Executive Summary narrative text, Portfolio
Compliance rollup/report) — this gate is the compliance dashboard itself, not a summary or a
printable output built on top of it.

## Gate 27 — Document Control 13: Executive Summary (2026-08-18)

Thirteenth gate of the 14-gate Document Control spec. Scoped and confirmed before building, same
discipline as every gate in this sub-spec. Reuses Gate 9's proven "auto-generated text with an
optional saved override" pattern verbatim rather than inventing a new one: a sixth section on the
existing per-project Executive Summary panel, computed from that project's own document
requirements, editable and overridable exactly like the other five.

**What changed:**

- `store.js` (schema v33→v34): `executive_summaries` rows gain a sixth override field,
  `document_control_override` (`""` default, same as the other five). Migration backfills `""`
  onto every existing row.
- `pages/executiveCenter.js`:
  - `buildProjectContext()` gains a small Document Control block: total requirements, Available
    count, Overdue count, and the names of any overdue document types — computed the same
    Available/Overdue/Required way every Document Control gate since Gate 18 has, duplicated here
    per this app's per-module-helpers convention.
  - New `autoDocumentControlText(ctx)` — e.g. *"0 of 1 required documents are Available. 1
    overdue: BOQ."* — and a new "Document Control Status" entry appended to `SUMMARY_SECTIONS`.
    Because the Executive Summary panel, the Project Snapshot print view, and the Management Pack
    print view all already iterate `SUMMARY_SECTIONS` generically (no hardcoded section count or
    index anywhere), the new section flowed into all three automatically — no changes needed to
    the panel/snapshot/pack rendering code itself.

**Tested before delivery (1 migration + 4 new e2e checks added to existing files, full suite
re-run clean, 580 checks total):**

- **Schema migration** (`test_store_schema_v34_migration.js`, renamed from the v33 file): the full
  chain and a legacy/brand-new install land on schema_version 34; `newExecutiveSummary()` defaults
  `document_control_override` to `""`; a dedicated check migrates a v33 dataset with one summary
  row missing the field (backfilled to `""`) and one that already has an override set (survives
  untouched).
- **End-to-end against the actual bundled `index.html`** (`test_executive_center_e2e.js`, extended
  in place): the new section shows the "no requirements assigned" default before any exist;
  assigning one overdue requirement updates the auto-text live to the exact expected count/type
  name; confirmed the section also appears in the Project Snapshot print view with the same label
  format as the other five sections, proving the generic iteration actually works rather than
  assuming it does; the pre-existing override-editing test (targeting the *first* section) still
  passes untouched, confirming the new 6th section didn't disturb the others' ordering/behavior.
- **Real-browser verification** (Chromium via Playwright): seeded a project with one overdue
  requirement directly via the store, opened Executive Center, and confirmed the "Document Control
  Status" section rendered the exact expected text — zero console/page errors.

**What I have not tested:** this on your actual device. Same standard as every prior gate. Not
done, deliberately: Document Control gate 14 (Portfolio Compliance) — this gate is a per-project
narrative addition, not a portfolio-wide rollup/report.

## Gate 28 — Document Control 14: Portfolio Compliance — the 14-gate sub-spec is complete (2026-08-18)

**The final gate of Aditya's 14-gate Document Control spec.** Scoped and confirmed before
building, same discipline every single gate in this sub-spec has followed since Gate 14. Rather
than building a new, parallel portfolio-wide report page, this gate completes the existing
printable Portfolio Summary Report (`reports.js`, `window.print()`, no PDF library — the same
convention this app has used for every report since Gate 1) by adding the one section it was
still missing: document compliance. Reports.js already had sections for Projects, Risks, RFIs, and
Change Orders portfolio-wide; Document Control simply never had a seat at that table until now.

**What changed:**

- `pages/reports.js`: a new **"Document Control Compliance"** section appended to
  `buildPortfolioReport()`, printed alongside the report's existing sections:
  - A header line stating the overall % Available, total requirement count, and overdue count
    across every active project's document requirements portfolio-wide.
  - A per-project table (Project / Available / Overdue / % Available), sorted **worst-compliance-
    first** — same convention Gate 26's Document Control Dashboard already established — so a
    reader scanning the printed page sees problem projects first, not alphabetically.
  - Empty state when no active project has any requirement assigned yet.
  - Same Available/Overdue/Required computation every Document Control gate since Gate 18 has
    used, duplicated here per this app's per-module-helpers convention — the seventh copy now
    (`portfolio.js`, `vendors.js`, `schedule.js`, `dashboard.js`, `documentControlDashboard.js`,
    `executiveCenter.js`, `reports.js`).
  - No schema changes, nothing written back — purely computed at render/print time.

**Tested before delivery (26 new e2e checks in a new file — the first dedicated test file for
`reports.js` itself, since none existed before this gate — full suite re-run clean, 606 checks
total):**

- **End-to-end against the actual bundled `index.html`** (new file,
  `test_reports_document_control_e2e.js`, 26 checks): empty state before any requirement exists;
  seeding requirements across two active projects plus one archived project (whose requirement
  must never appear in this section) produces the correct header line and per-project table,
  worst-compliance-first, with exact "N of M" / overdue / percentage values per row; confirmed the
  section writes nothing back; confirmed "Print / Save as PDF" still calls `window.print()` with
  the new section present; a full 17-route smoke test. One test-scoping lesson worth keeping in
  mind for this specific file: the Reports page keeps a `display:none` project-status dropdown
  listing *every* project (including archived) in the DOM at all times regardless of which report
  mode is selected, so a whole-page `textContent` search for "must never appear" assertions can
  give a false positive — scoped those checks to the compliance section's own subtree instead.
- **Real-browser verification** (Chromium via Playwright): seeded two projects with different
  compliance levels directly via the store, switched to the Portfolio Summary Report, and
  confirmed the section rendered with exactly the expected header line and table rows — zero
  console/page errors.

**What I have not tested:** this on your actual device. Same standard as every prior gate. **With
this gate, all 14 gates of the Document Control spec Aditya originally handed over are now
built** — Master Repository, Project-Specific Requirements, Classification + Nomenclature,
Status + Version Control, Schedule Due Dates, Vendor Register, Schedule↔Document Linking,
Schedule-Driven Dates/Lead Time, Vendor Lookahead, Readiness/Constraints,
Reminders/Notifications, Dashboards, Executive Summary, and Portfolio Compliance. Nothing from
this sub-spec remains unstarted.

## Gate 29 — Planner Action Centre (PCC Evolution Roadmap, Gate 1) (2026-08-19)

**The first gate of a new, separate roadmap** Aditya handed over on 2026-08-19 to evolve PCC from
a collection of registers into a connected "project control centre" — Portfolio → Project Control
Centre → Planner Action Centre → Lookahead → Schedule → Risk/Issue/RFI/Vendor/Change →
Recovery/Decision → Executive Centre. Before building anything, this session ran a full inspection
of the existing codebase against that roadmap (recorded in this session's own history rather than
re-duplicated here) and reported back that a surprising amount of the roadmap's "Tier A/B" was
already built: Gate 9's Executive Center already provides a transparent, rule-based project health
score and diagnostics; Gate 10 already links Schedule activities bidirectionally to Risks, RFIs,
Meetings, Documents, Daily Logs, and Change Orders; Gate 11 already is portfolio-wide Resource
Management. What was genuinely missing and chosen as the roadmap's actual Gate 1: a **Planner
Action Centre** — a new page answering "what do I need to do today?" by aggregating every
existing record type that carries a real due date into dated buckets, since nothing in PCC
did that yet.

Scoped and confirmed via two direct questions before building: (1) a new dedicated page with its
own sidebar entry, rather than folding it into the existing Dashboard — keeps Dashboard's Document
Reminders panel (Gate 25) untouched; (2) include Change Orders pending decision as a dateless
"Waiting For" item alongside the date-driven sources, even though Change Orders have no due-date
field to bucket by.

**What changed:**

- New page, `pages/actionCentre.js` (registered in `app.js`, added to the sidebar's OVERVIEW group
  right after Dashboard in `layout.js`, added to `build.js`'s `JS_ORDER`). Aggregates:
  - **Meeting Actions** (`due_date`, `status: open`) — date-bucketed, or Waiting For if undated.
  - **RFI/TQ** (`date_required`, `status: open` only — `answered`/`closed` excluded since those
    are no longer awaiting a response) — date-bucketed, or Waiting For if undated.
  - **Document Requirements** — reuses the Available/Overdue/Required computation every Document
    Control gate since Gate 18 has used (the eighth independent copy now); only Overdue/Required
    rows appear, Available never does even with a past due date — date-bucketed by
    `planned_submission_date`, or Waiting For if undated.
  - **Change Orders** (`status: pending`) — always Waiting For; that record has no due-date field
    at all, so it can never be bucketed by a real date.
- Five buckets, each its own panel: **Overdue** (< today), **Due Today** (= today), **Due This
  Week** (≤ 7 days out), **Upcoming** (8–30 days out, a hardcoded window matching Gate 25's own
  `DUE_SOON_WINDOW_DAYS` precedent), and **Waiting For** (no due date, or a date beyond the
  30-day upcoming window). Each bucket sorts ascending by due date; Waiting For sorts by project
  name then record kind for a stable order. Each row shows the record kind, title, project,
  owner/vendor, due date if any, and a **View** button that jumps straight to the source record
  already expanded — reusing existing `window.PCC.meetings.expandMeeting()`,
  `window.PCC.rfis.expandRfi()`, `window.PCC.changeOrders.expandChangeOrder()`, and
  `window.PCC.portfolio.viewProject()` hooks rather than inventing new navigation.
- Deliberately excluded from this gate: Risks/Issues have no due-date field in the schema at all,
  so including them would mean either fabricating a date or inventing a new field — left for a
  future gate if/when that data exists. No "Recently Updated" section either, since it wasn't part
  of the confirmed scope.
- **No schema changes.** `schema_version` stays at 34 — everything here is computed at render time
  from data that already existed.

**Tested before delivery (new file, 35 e2e checks — full suite re-run clean, 29 files, 630 checks
total):**

- **End-to-end against the actual bundled `index.html`** (new file, `test_action_centre_e2e.js`):
  the empty state before any project exists; every bucket boundary explicitly (day -2 overdue,
  day 0 due today, day 7 the exact edge of due-this-week, day 8 and day 30 both landing in
  Upcoming, day 31 correctly excluded from every bucket entirely); status filtering (a `done`
  meeting action, an `answered` RFI, and an `approved` Change Order all correctly excluded); an
  Available document requirement excluded despite carrying a past due date; an archived project's
  meeting action never appearing; ascending sort order within a bucket verified explicitly; KPI
  card counts; "View" navigating into Meetings/RFI/TQ/Change Mgmt with the right record already
  expanded; confirmed the gate writes nothing back to the store; a full 18-route smoke test
  (including this new route).
- **Real-browser verification** (Chromium via Playwright, screenshots captured): seeded two
  projects with meeting actions, RFIs, a document requirement, and a pending Change Order spanning
  every bucket, confirmed the page rendered with correct bucket counts and content, clicked a View
  button and confirmed real navigation with the target record pre-expanded, confirmed the sidebar
  entry renders and routes correctly — zero console/page errors.

**What I have not tested:** this on your actual device. Same standard as every prior gate. Per the
new roadmap's own gate discipline (inspect → plan → implement → build → test → regression test →
verify real data → close gate, then stop for approval before the next gate), this gate is reported
and closed here — the next gate (likely the Project Lookahead or a Management-Attention surfacing
of Gate 9's existing health engine) needs to be scoped and confirmed before it starts, same as
every gate in this session's history.

## Gate 30 — Project Lookahead (PCC Evolution Roadmap, Gate 2) (2026-08-19)

**The second gate of the PCC Evolution Roadmap.** Scoped and confirmed via two direct questions
before building, same discipline as Gate 29. Distinct from Gate 29's Planner Action Centre in two
ways: this is a flat, chronological, DATE-sorted table with a 7/14/30/60-day window toggle, not
urgency buckets — and it's forward-only (nothing overdue shows here; that's the Action Centre's
job). It's also the first cross-module planner view to touch **Schedule activities and
milestones**, and the first to surface **upcoming Meetings** by their own date rather than just
their action items.

**What changed:**

- New page, `pages/projectLookahead.js` (registered in `app.js`, added to the sidebar's OVERVIEW
  group right after Action Centre in `layout.js`, added to `build.js`'s `JS_ORDER`). A window
  toggle (7/14/30/60 days, default 7) drives a single chronological list combining:
  - **Schedule activities/milestones** — `activity_type` "task" or "milestone" only (summary/
    wbs_summary rows are structural, not real work, and excluded); completed activities excluded.
    Date is `early_start || planned_start` — same calculated-wins-over-planned precedence as
    `scheduleGanttLayout.js`'s own `effectiveDates()`, duplicated here per convention. Status badge
    (Critical/Near-Critical/On Track) reuses the schedule's own `near_critical_threshold_days`
    against `total_float` — same threshold Schedule's Gantt view and Executive Center both already
    use. Reads the schedule's last **persisted** calculated fields rather than re-running the CPM
    engine live, matching the Gantt view's own trust model (Executive Center's live-recompute is a
    deliberate outlier there, for health-score freshness specifically).
  - **Meetings** — the meeting's own `meeting_date` (new: nothing in PCC surfaced "you have a
    meeting on this date" before this gate) plus Meeting Actions (`due_date`, reused from Gate 29).
  - **RFI/TQ** (`date_required`, `status: open` only — reused from Gate 29).
  - **Document Requirements** — reuses the Available/Overdue/Required computation every Document
    Control gate since Gate 18 has used (the ninth independent copy now); only "required" rows
    ever land in a forward window by construction — an "overdue" row's date is already in the
    past, so the date-window filter itself excludes it with no special-casing needed.
  - Each row shows date, record kind, title, project, owner (`responsible_person`/`contractor`
    for activities, `assigned_to` for RFIs, vendor name for documents, `owner` for meeting
    actions), a status badge, and a **View** button reusing existing navigation hooks — the new
    one is `window.PCC.schedule.viewActivity(projectId, scheduleId, activityId)` (Gate 10's own
    reverse-navigation API), alongside the same `expandMeeting()`/`expandRfi()`/`viewProject()`
    hooks Gate 29 already used. No new public API needed anywhere.
  - Deliberately excluded, same reasoning as Gate 29: Change Orders and Risks/Issues have no
    due-date field in the schema at all, so they can never sit on a date-driven timeline.
  - **No schema changes.** `schema_version` stays at 34.

**Tested before delivery (new file, 34 e2e checks — full suite re-run clean, 30 files, 664 checks
total):**

- **End-to-end against the actual bundled `index.html`** (new file,
  `test_project_lookahead_e2e.js`): the empty state and 7-day default before any project exists;
  every exclusion rule explicitly (a structural summary-type row, a completed activity, a past-due
  activity confirming forward-only behavior, an archived project's activity, an answered RFI, an
  available document requirement despite an in-window date, an overdue document requirement
  despite forward-only exclusion); float-derived badge correctness (critical/near-critical/on-track
  activities all asserted individually); ascending date sort; the window toggle adding exactly the
  expected items at each boundary (a day-20 meeting appearing only at 30/60 days, a day-45 activity
  and RFI appearing only at 60 days); "View" navigating into Schedule with the right activity's
  detail panel open (new) and into Meetings with the right meeting expanded; confirmed the gate
  writes nothing back; a full 19-route smoke test.
- **Real-browser verification** (Chromium via Playwright, screenshots captured and sent): seeded a
  project with activities spanning critical/near-critical/on-track, a milestone, a meeting with an
  action, an RFI, and a document requirement; confirmed the 7-day and 30-day windows both rendered
  correctly — zero console/page errors.

**What I have not tested:** this on your actual device. Same standard as every prior gate. Per the
roadmap's own gate discipline, this gate is reported and closed here — the next gate needs to be
scoped and confirmed before it starts.

## Gate 31 — Management Attention (PCC Evolution Roadmap, Gate 3) (2026-08-19)

**The third gate of the PCC Evolution Roadmap.** Scoped and confirmed via two direct questions
before building. Unlike Gates 29-30, this gate deliberately built almost no new logic — it
surfaces Gate 9's *existing* rule-based diagnostics engine (`projectHealthEngine.computeDiagnostics()`,
already proven inside Executive Center's Diagnostics panel) portfolio-wide, on the Dashboard,
instead of one project at a time.

**What changed:**

- `pages/executiveCenter.js`: exported one new function on its existing public API,
  `window.PCC.executiveCenter.getDiagnostics(projectId)`, which runs the same private
  `buildProjectContext()` → `diagnosticsContextFrom()` → `computeDiagnostics()` pipeline the
  Diagnostics panel already uses, for any given project. **Deliberately not** duplicated as a
  ~220-line copy of `buildProjectContext()` into `dashboard.js` — that function gathers from
  Schedule/Cost/EVM/Risk/RFI/Meetings/Change Orders and duplicating it would risk the two views
  silently disagreeing after a future bug fix landed in only one copy. This is a genuine
  departure from this app's usual "duplicate small helpers" convention, made deliberately because
  that convention was never meant to apply to something this large — see the file's own comment.
- `pages/dashboard.js`: a new **"Management Attention"** panel, inserted right after the KPI grid
  and before the existing Document Reminders panel (both untouched) — the single most urgent
  thing on the page comes first. Loops every active project, calls the new `getDiagnostics()` for
  each, and keeps only **Critical + Warning** severities — Info-level detail (near-critical
  activities, pending Change Orders) deliberately stays out, so this doesn't turn into a
  portfolio-wide firehose of low-urgency notes; that detail is still one click away in Executive
  Center's own Diagnostics panel. Projects with a hit are grouped, sorted **worst-first** (highest
  critical count, then highest warning count, then name), each group showing its alerts and a
  single **"View Project"** button (`window.PCC.executiveCenter.viewProject()`, already existed)
  that lands on that project's Executive Center Overview — the same destination for every alert
  type, since Executive Center's own Diagnostics panel already has correct per-record links.
  Projects with zero Critical/Warning alerts, and archived projects, never appear. No schema
  changes — this reads, nothing is written.

**Tested before delivery (new file, 31 e2e checks — full suite re-run clean, 31 files, 695 checks
total):**

- **End-to-end against the actual bundled `index.html`** (new file,
  `test_management_attention_e2e.js`): no panel at all before any project exists (matches the
  existing Reminders panel's own empty-state convention); seeded a project that goes critical (a
  lone unconstrained schedule activity naturally computes to zero float via a live CPM run — same
  mechanism Executive Center's own Overview already uses, confirmed by asserting the alert
  persists even when a stale `total_float` is set directly on the record, since the diagnostics
  engine recomputes live rather than trusting it), a project with a high-probability/high-impact
  open risk (warning), a clean project (must never appear), and an archived project with the same
  critical setup as the first (must never appear, confirming archived projects are excluded before
  diagnostics even run); worst-first sort order verified explicitly; severity badges scoped
  correctly; "View Project" confirmed landing on the right project's Executive Center; removing the
  underlying critical activity confirmed the alert clears on the next render (nothing cached/
  stale); confirmed nothing is written back; a full 19-route smoke test.
- **Real-browser verification** (Chromium via Playwright, screenshots captured and sent): a clean
  Dashboard with no panel, then a critical activity + a high risk surfacing worst-first with
  correct badges, then clicking "View Project" and confirming it lands on the correct project's
  Executive Center — zero console/page errors.

**What I have not tested:** this on your actual device. Same standard as every prior gate. Per the
roadmap's own gate discipline, this gate is reported and closed here — the next gate needs to be
scoped and confirmed before it starts. With Tier A's four gates now built (Project Control Centre
was substantially pre-existing per the original inspection; Planner Action Centre, Project
Lookahead, and Management Attention are all done), the roadmap's Tier B (Control Integration) is
the likely next area, though most of it — Schedule↔Activity and Activity↔Risk/RFI relationships —
also already existed before this roadmap started (Gate 10). Worth a fresh look at what's
genuinely still missing in Tier B before proposing the next gate.

## Gate 32 — Activity → Vendor (PCC Evolution Roadmap, Tier B) (2026-08-19)

**The fourth gate of the PCC Evolution Roadmap — the first from Tier B (Control Integration).**
Before building, this session ran a fresh inspection of Tier B's four gates against the real
code: Gate 5 (Schedule→Activity) turned out to be inherent in the base schema already (every
activity carries its own `schedule_id`), and Gate 7 (Activity→Risk/Issue/RFI) was already built
pre-roadmap (Gate 10). The two genuine gaps were Gate 6 (Activity→Vendor — checked all ten
`vendor_id` fields in the schema, none live on `activities`) and Gate 8 (Meeting Action→Control
linking — `newMeetingAction()`'s shape has zero linking fields). Confirmed via `AskUserQuestion`:
build Activity→Vendor first.

**What changed:**

- `store.js`: `activities` gained `vendor_id` (optional, `""` default — `schema_version` 34→35).
  Deliberately distinct from the pre-existing free-text `contractor` field: this is a real link
  into the Vendor Management module (Gate 13), the same "reuse the existing module, don't invent
  a second vendor list" precedent every Document Control gate touching vendors already followed
  (Gates 6, 9, 20, 23).
- `pages/schedule.js`: the Activity Add/Edit form gains a **Vendor** picker — a hand-built
  `<select>` (dynamic, vendor-list-driven options don't fit `ACTIVITY_FIELD_CONFIG`'s
  static-enum-driven select handling), same pattern as the form's existing WBS picker. The
  Activity Detail Panel gains a read-only **Vendor** row resolving `vendor_id` to the vendor's
  name.
- `pages/vendors.js`: the Vendor Profile page gains an 11th tab, **"Activities"** — read-only,
  portfolio-wide: every Schedule activity across ALL of that vendor's projects with a matching
  `vendor_id`, sorted soonest-start-first, each showing a Critical/Near-Critical/On Track badge
  (same convention as `projectLookahead.js`'s own copy) and a "View in Schedule" button reusing
  `window.PCC.schedule.viewActivity()` (Gate 10's own reverse-navigation API — no new API needed).
  Answers the roadmap's own "what exactly is Vendor ABC responsible for?" question at the activity
  level, distinct from the pre-existing Projects tab's project-level, free-text `scope_of_work`.

**Tested before delivery (new file, 30 e2e checks, plus a new schema migration check — full suite
re-run clean, 32 files, 763 checks total):**

- **Schema migration** (`test_store_schema_v35_migration.js`, renamed from v34 per the established
  canonical-file convention): a v34 dataset backfills `vendor_id: ""` onto an existing activity
  with none, and leaves an already-assigned activity's `vendor_id` untouched; every older
  intermediate-version check in the file re-verified landing on the new latest version (35), since
  `migrate()` always fast-forwards a loaded dataset all the way to the current schema regardless of
  its starting version.
- **End-to-end against the actual bundled `index.html`** (new file,
  `test_activity_vendor_link_e2e.js`): the Detail Panel shows no vendor before one is assigned; the
  form's Vendor picker is populated with every vendor, defaulting to unassigned; assigning and
  saving persists `vendor_id` and the Detail Panel reflects it immediately; the vendor's own
  Activities tab shows the assigned activity with correct project/badge/counts; a *different*
  vendor's Activities tab correctly shows the empty state (no cross-contamination between
  vendors); "View in Schedule" navigates correctly with the right activity's panel open;
  unassigning (back to "(none)") clears the field and the activity disappears from the vendor's
  tab; confirmed no other record was touched; a full 19-route smoke test.
- **Real-browser verification** (Chromium via Playwright, screenshots captured and sent): the
  Vendor picker on a real Activity form, the Detail Panel showing the assigned vendor, and the
  vendor's Activities tab showing the reciprocal view — zero console/page errors.

**What I have not tested:** this on your actual device. Same standard as every prior gate. Per the
roadmap's own gate discipline, this gate is reported and closed here — the next gate (likely Gate
8, Meeting Action→Control linking, the other Tier B gap identified at inspection) needs its own
scoping and confirmation before it starts.

## Gate 33 — Meeting Action → Control Linking (PCC Evolution Roadmap, Tier B) (2026-08-19)

**The fifth gate of the PCC Evolution Roadmap — closes out Tier B (Control Integration).**
Individual meeting action items gain optional links to a Vendor, a Schedule Activity, an RFI/TQ,
and a Risk/Issue/Opportunity — independent of the parent meeting's own single `activity_id`
(Gate 10). Confirmed via `AskUserQuestion`: build all four link types in this gate, rather than
starting with just Vendor+Activity (the roadmap's own concrete example) and leaving RFI/Risk for
later.

**What changed:**

- `store.js`: `meeting.actions[]` entries gain `vendor_id`, `activity_id`, `rfi_id`, `risk_id`
  (all optional, `""` default — `schema_version` 35→36).
- `pages/meetings.js`: each action row in the meeting's Add/Edit form gains four pickers —
  Vendor (portfolio-wide), Activity/RFI/Risk (scoped to the meeting's currently-selected
  project, reusing the existing `activityOptionsFor()` helper plus two new siblings,
  `rfiOptionsFor()`/`riskOptionsFor()`). Switching the meeting's Project select **live-rescopes**
  every action row's Activity/RFI/Risk options to the newly-selected project (Vendor stays
  unaffected, since vendors aren't project-scoped) — same pattern the meeting-level Activity
  select already used, extended to the per-action rows. The read-only Meeting Details view
  appends whichever links are actually set to each action's line (e.g. "Vendor: ABC Electrical ·
  Activity: Transformer Installation"), same "only show what's there" convention every other
  reciprocal display in this app follows.
- `pages/actionCentre.js`: the Planner Action Centre's (Gate 29) meeting-action rows now annotate
  their title with Vendor/Activity when set, e.g. "Submit revised drawing (Vendor: ABC Electrical,
  Activity: Transformer Installation)" — a near-zero-cost payoff once the underlying data exists.
- No new pages, no new public APIs — everything reuses existing pickers, existing rescoping
  patterns, and existing reciprocal-display conventions.

**Tested before delivery (new file, 27 e2e checks, plus a new schema migration check — full suite
re-run clean, 33 files, 811 checks total):**

- **Schema migration** (`test_store_schema_v36_migration.js`, renamed from v35 per the established
  canonical-file convention): a v35 dataset backfills all four link fields `""` onto an existing
  action item with none, and leaves an already-linked action's four fields untouched; every older
  intermediate-version check re-verified landing on the new latest version (36).
- **End-to-end against the actual bundled `index.html`** (new file,
  `test_meeting_action_links_e2e.js`): the Action row's four pickers are present and correctly
  project-scoped (Project One's activity/RFI/risk offered, Project Two's withheld, and vice
  versa); switching the meeting's Project select live-rescopes the Activity/RFI/Risk options
  while leaving the portfolio-wide Vendor list untouched; saving persists all four links; the
  read-only Meeting Details view shows them inline; the Planner Action Centre surfaces Vendor and
  Activity on the same action row; confirmed nothing else was written back; a full 19-route smoke
  test.
- **Real-browser verification** (Chromium via Playwright, screenshots captured and sent): filled
  all four pickers on a real action row, saved, confirmed the Meeting Details view and the Planner
  Action Centre both show the links correctly — zero console/page errors.

**What I have not tested:** this on your actual device. Same standard as every prior gate. **With
this gate, Tier B (Control Integration) of the PCC Evolution Roadmap is complete** — all four of
its gates are now satisfied (two were already built pre-roadmap, two — Activity→Vendor and this
gate — were built this session). The next gate needs its own scoping and confirmation from Tier C
(Project Performance) before it starts.

## Mobile & Desktop Packaging — Gate 1: Desktop (Electron) (2026-08-21)

*(Between Gate 33 above and this entry, a separate UI/UX Overhaul initiative — 8 gates,
desktop/laptop/tablet/mobile redesign, `schema_version` reaching 53 — was built and shipped;
full detail lives in `HANDOFF.md` since this README wasn't kept current for it. Noted here so the
date jump below isn't confusing, not backfilled — out of scope for this entry.)*

**A new initiative, separate from the app's feature roadmaps**: package the existing app as a
native-feeling desktop app (Electron) and, eventually, an Android APK (Capacitor), starting from a
general-purpose packaging playbook handed over for reuse on this project. Adapted to PCC's actual
architecture before any code was written — the playbook assumed a Vite/webpack SPA building to
`dist/`; PCC bundles everything (JS, CSS, fonts) into one self-contained `index.html` with no
relative asset paths, which turns out to sidestep the playbook's most common Electron gotcha
(`base: './'` fixes for broken relative paths under `file://`) entirely.

**What changed:** a new top-level `packaging/` folder, deliberately isolated from `src/` with its
own `package.json` (`electron` + `electron-builder` as devDependencies) — the shipped `index.html`
stays exactly as dependency-free as before; nothing under `src/` or `build.js` changed.
`packaging/scripts/copy-app.js` copies the repo root's built `index.html` into `packaging/electron/`
before every run/build; `packaging/electron/main.js` loads that copy in a plain `BrowserWindow`.

**Verified for real, not just "it compiled":** launched under a virtual display (`xvfb-run`) and
inspected live over the Chrome DevTools Protocol — confirmed the real app loads (correct title and
`file://` URL, not a blank window), `localStorage` and `indexedDB` are both available under
`file://`, and a real `window.PCC.store.update()` write round-trips through the store's 250ms
autosave debounce into `localStorage` correctly. Then ran an actual `electron-builder` distributable
build, producing a real Linux AppImage. The sandbox has no FUSE (which AppImages need to
self-mount) — used AppImage's own documented `--appimage-extract` fallback to verify the **actual
packaged artifact** rather than just the pre-package build tree; same CDP checks passed against the
extracted, packaged app. A real desktop machine has FUSE by default and needs no such workaround.

**Standing zip-delivery convention extended** (Aditya, explicit): the platform installer(s) now
ship in the end-user zip alongside `index.html`/`README.md`/`data/`/`files/`, once built —
`packaging/`'s own source and `node_modules/` stay out, same "dev-only tooling" treatment `src/`,
`build.js`, and `tests/` already get.

**Windows build added same day**, on request. `electron-builder`'s NSIS target needs Wine to
cross-build from Linux (not present by default) — `wine64` alone wasn't enough (NSIS installer
stubs are 32-bit; needed `wine32:i386` via multiarch too), and the first successful-looking build
was actually a broken 162KB stub with no payload before that was sorted out. Verified differently
than the Linux build: rather than fighting Wine's incomplete Win32 emulation to actually run the
installer, inspected it structurally — extracted the NSIS archive to confirm a genuine ~104MB
Windows Electron payload (real `.dll`s, `Project Control Center.exe`, `resources/app.asar`), then
extracted `app.asar` itself and diffed the embedded `index.html` against the real build:
byte-identical. Output: `Project Control Center Setup 1.0.0.exe` (~104.5MB, unsigned).

**Not done yet:** Android (Capacitor) — flagged during the adaptation pass as needing real plugin
work (`@capacitor/filesystem`/`share` for Export/Import/Open File, a native print plugin for
`window.print()`, since a bare Android WebView doesn't implement either the way a full browser
does), not just wrapping. macOS `.dmg` needs a macOS host. No custom app icon yet. Code signing
(both platforms) is a deliberate later decision, not needed for personal/internal use.

## Mobile & Desktop Packaging — App identity, icon, and Android Gate 1 (2026-08-22)

**App id changed** from the placeholder `com.aditya.projectcontrolcenter` to
`com.pcc.projectcontrolcenter` — worth fixing before anything actually shipped, since a personal
name in the permanent package id was a bad default for something that might go public. No domain
owned yet, so this is based on the icon's own "PCC" branding rather than a reversed domain.
Electron's Linux/Windows builds were rebuilt under the new id with a real app icon (provided
directly, a flat square "PCC / Plan · Control · Deliver" mark) — both re-verified the same way as
before (Linux: real launch + CDP; Windows: structural — extracted the NSIS payload, confirmed the
embedded `index.html` byte-identical).

**Android Gate 1 (bare Capacitor wrapper), done.** `packaging/android/` — isolated the same way as
the Electron half, own `package.json`, Capacitor pointed at the repo's real built `index.html`.
This container had no Android SDK, so it was bootstrapped the same way the original packaging
playbook described (`cmdline-tools`, `platforms;android-36`, `build-tools;36.0.0` — Capacitor 8's
own `compileSdkVersion`), and it worked cleanly. Icon/splash generated via `@capacitor/assets` from
the same source image used for desktop. Produced a real debug APK
(`app-debug.apk`, ~11.9MB).

**Verification here looks different from desktop**, worth being upfront about: this container has
no `/dev/kvm` and no VMX/SVM CPU flags, so there's no Android emulator, and no physical device to
`adb install` onto either — nothing to actually launch it in. Verified structurally instead:
`aapt dump badging` confirmed the correct package id and manifest, `apksigner verify` confirmed a
valid (debug-key) signature, and unzipping the APK and diffing `assets/public/index.html` against
the real build confirmed it's byte-identical — the same technique used to verify the Windows build
when Wine's execution proved unreliable. A real device/emulator launch is still unverified and
should happen before trusting this beyond "it's structurally correct."

**Print (Reports/Executive Center) and Export/Import/"Open File" are known-broken in this APK** —
deliberately deferred to their own gates (a bare Android WebView doesn't implement `window.print()`
or handle the app's Blob-download pattern the way a full browser does; both need real Capacitor
plugin work: `@capacitor/filesystem`, `@capacitor/share`, a print plugin). Release signing is also
not set up — this is a debug build only, signed with the standard Android debug key.

## Mobile & Desktop Packaging — Gate 2: Export/Import/Open File (2026-08-22)

Scoped extensively before building, per four concerns: not losing PDF/Excel/Word import (or
future MS Project/Primavera P6), not losing printable PDF reports, wanting uploaded files to open
*in the app* rather than download to the phone, and a "compress at rest" storage idea. First two
turned out to be non-issues — extraction is pure in-memory JS untouched by this gate, and MS
Project/Primavera P6 import doesn't exist yet anywhere so nothing was at risk either way. Print is
its own Gate 3, kept separate. The compression idea was scoped into a future, cross-platform
Gate 4 rather than folded in here, since it touches `blobStore.js`'s on-disk format for every
platform, not an Android-specific fix.

**What changed**: every "view a stored file" flow (Documents, Daily Log photos, Vendor documents)
used `window.open(blob:..., "_blank")` — a browser "new tab" that doesn't exist in *any* bare
WebView, Capacitor or Electron. Replaced with one implementation shared across every platform:
`src/js/fileViewer.js`, a self-contained in-app modal that renders PDFs via real pdf.js page
rendering, images inline, and Word/Excel via the already-bundled mammoth.js/SheetJS — and
`src/js/nativeFile.js`, a single `save()` call site that picks the existing browser-download
pattern on web/Electron or `@capacitor/filesystem` + `@capacitor/share` (native share sheet) on
Android. Consolidated three previously-duplicated download blocks into the same helper.

**Tested more thoroughly than prior packaging gates** since this changes real behavior, not just
wraps it: a new 12-check jsdom e2e suite (`tests/test_file_viewer_gate2_e2e.js`) covers both
`nativeFile` branches and exercises the *actual* Open File/View-Download/photo-link buttons in the
rendered UI, not just the new functions in isolation — full existing suite (42 files) still passes
unchanged. Then real Chromium via Playwright: a genuinely valid hand-built PDF and a real PNG,
seeded through the real store, clicked through the real UI — confirmed an actual `<canvas>`
rendered real PDF text and a real image rendered via `blob:`, zero console errors either way
(screenshots taken). Android: structurally verified the same way Gate 1 was (no emulator in this
sandbox) — signature valid, embedded `index.html` byte-identical, and confirmed both plugins are
genuinely compiled into the APK's dex files, not just referenced in a manifest. The live native
Filesystem-write-then-Share flow itself is still unverified on a real device — flagged directly,
not glossed over.

## Mobile & Desktop Packaging — Gate 3: Native Print (2026-08-22)

Reports/Executive Center's `window.print()` doesn't exist in a bare Android WebView. Fixed with a
small custom Capacitor plugin — deliberately not a third-party package — built on Android's own
`WebView.createPrintDocumentAdapter()` + `PrintManager`, the exact OS-level API Chrome itself uses
to print, shipping with the platform since API 21. Its native print dialog includes a "Save as
PDF" virtual printer on every device by default alongside real printers, directly answering the
concern about not losing PDF output.

**Neither `reports.js` nor `executiveCenter.js` needed to change**: both just call plain
`window.print()`, and the native adapter operates on the WebView's own rendering engine — the same
one already applying the app's existing `@media print` CSS. The fix is a JS shim
(`src/js/nativePrint.js`) that overrides `window.print` itself, only when running under Capacitor;
web and Electron's real `window.print` stay untouched. Backed by a new
`PrintPlugin.java`/updated `MainActivity.java` on the Android side.

**Tested**: a new 7-check jsdom suite confirms the shim's platform-detection logic and — the check
that matters — that clicking the real Print buttons on both Reports and Executive Center routes
through the native plugin correctly. Full suite (44 files) passes clean. Structurally verified the
Android build the same way as Gates 1-2 (valid signature, byte-identical embedded `index.html`,
the new plugin class confirmed compiled into the APK's dex files) — but this is the most honest
gate on live verification of the three: there's no structural proxy for "the system print dialog
actually opens," so the real print flow still needs confirming on an actual device.

## Mobile & Desktop Packaging — Gate 4: Blob Storage Efficiency (2026-08-22)

Both the desktop app and the Android APK were confirmed installed and working — the first real
on-device confirmation of the whole packaging initiative, closing out what Gates 2-3 had flagged
as unverified.

Measured real compression gains before building anything, since the value is genuinely
format-dependent: gzip on a real (already-compressed) PNG saved only 1.3%; on a ZIP-based
container (a stand-in for `.docx`/`.xlsx`'s structure) it saved 23% — real, but unpredictable per
file. The bigger, guaranteed win was unrelated to compression: `blobStore.js` stored every blob as
a base64 *string*, which inflates size by exactly 1/3 over raw bytes regardless of content.
Switched to storing raw bytes directly with gzip layered on top (`CompressionStream`/
`DecompressionStream` — native, no new dependency).

**Scope stayed exactly where planned**: `blobStore.js`'s external API is unchanged, so
`documents.js`, `dailyLog.js`, `vendors.js`, `fileViewer.js`, `nativeFile.js`, and `store.js`'s
export/import needed zero changes. No bulk migration — old records are detected and returned
as-is, migrating to the new format only when genuinely re-saved.

**The first packaging gate fully testable end-to-end in jsdom** — no native plugin, no platform
branching. A new 9-check suite covers real byte-for-byte compress/decompress round-trips, backward
compatibility, and opportunistic migration. Found and fixed a real flaky-test bug along the way
(a few UI-click tests needed to poll for async completion instead of a fixed tick count, now that
real stream compression is involved) — confirmed stable across repeated full-suite runs
afterward. Rebuilt and re-verified all three packaging artifacts (Android, Windows, Linux) against
the new storage format, including a real-Chromium pass confirming the actual browser
implementation of `CompressionStream` round-trips correctly, not just Node's.

With Gates 1-4 done and Gates 1-3 now confirmed working on a real device, the packaging
initiative's originally-scoped work — desktop and Android, feature parity, plus this storage
follow-on — is complete. What's left (release signing, code signing, macOS) is new, explicit scope
for whenever actual distribution beyond sideloading/direct installs is wanted.

## Mobile & Desktop Packaging — Desktop Cosmetics Fix (2026-08-22)

Reported after actually running the installed apps: no custom icon and no proper app name showing
on desktop. Investigated concretely rather than guessing — Android's naming/icon were already
correct (Gate 1), so this was Electron-only, and turned out to be two real, root-caused bugs:

1. **`BrowserWindow` never set an `icon`** — electron-builder's icon config only brands the
   *installed* file (shortcuts, Explorer); the running window (title bar, taskbar, Alt-Tab) needs
   it set explicitly in code. Fixed, plus the app's shared icon is now bundled into the packaged
   Electron app correctly (previously only worked in dev mode).
2. **The real cause of the missing desktop name**: Electron's Linux window-manager class
   (`WM_CLASS`) is fixed from `package.json`'s `"name"` field natively — too early for
   `app.setName()` in code to override, confirmed by directly inspecting a running window's X11
   properties rather than assuming. The app's `.desktop` entry had never actually matched this,
   since before this fix — a genuine pre-existing bug, not something this round introduced. Renamed
   the internal package name and added the correct config so every reference (window manager
   class, `.desktop` entry, icon filename) is now internally consistent, end-to-end verified.

One honest gap: `_NET_WM_ICON` (a separate icon-reporting mechanism some taskbars use) still didn't
show up in this sandbox's tests, most likely because there's no real window manager/compositor
running here at all — the fixed `.desktop`/window-class association above is the mechanism most
real desktop environments actually rely on, so the practical effect should be small, but this one
specific property's real-world behavior is unverified rather than assumed fixed.

## Mobile & Desktop Packaging — Android Release Signing (2026-08-22)

A dedicated release keystore was generated for `com.pcc.projectcontrolcenter` — not reused from any
other app, since Android permanently ties a signing key to one app id: every future update must be
signed with the same key the first real release used, or Android refuses to install it as an
upgrade. PKCS12, RSA 2048, 10000-day validity. The keystore file and its password were handed
directly to Aditya before any other work in this round, since this build environment is temporary
and the key can't be regenerated once a real release ships under it.

`packaging/android/android/app/build.gradle` now loads `app/keystore.properties` (gitignored, never
committed) if present and signs `assembleRelease` with it — falls back to an unsigned build when the
file isn't there, so the same command works with or without the keystore locally. Verified the built
APK three ways: `apksigner verify` confirms it's signed with the real cert (not Android's debug
cert) and the cert fingerprint matches the keystore exactly; `zipalign -c -v 4` passes; the embedded
`index.html` is byte-identical to the current build.

**Still needed for Windows/macOS code signing** (both require credentials only Aditya can obtain —
not buildable from here): Windows needs a purchased code-signing certificate from a CA, which
`electron-builder` then picks up automatically via `CSC_LINK`/`CSC_KEY_PASSWORD` environment
variables — without it the installer works fine but shows an "Unknown Publisher" warning. macOS
needs an Apple Developer account, a Developer ID certificate, and notarization credentials, plus a
real macOS host to build the `.dmg` at all. Android itself is now fully signed for real distribution.

**Decision (2026-08-22): no Windows code-signing certificate.** Aditya confirmed the Windows build
is for his own personal use only, not third-party distribution — buying a CA certificate isn't
worth it for that. The "Unknown Publisher" SmartScreen warning on the unsigned `.exe` is expected
and accepted going forward. macOS was also explicitly declined earlier in this initiative (no Mac
hardware to build/sign on). Both are closed, not just deferred — no further code-signing work is
planned for this app unless Aditya decides to distribute it more widely later.

## UI Modernization — Gate A: Stylesheet Token Cleanup (2026-08-22)

Aditya asked (via `/prompt-master`) to modernize the app's UI to current app standards. Rather than
guessing at what "modern" means, an Explore-agent audit of `src/css/styles.css` and every
`src/js/pages/*.js` file against the existing (Gate 1, UI/UX Overhaul) design-token system produced
a scoped 6-gate plan, presented for confirmation before any code was touched — matching this
project's own standing scope-first convention. Gate A, the first and lowest-risk piece, is now done;
Gates B-F (page-level inline-style cleanup, a loading-state pattern, an icon system, empty-state/
motion polish) remain proposed but not started, pending Aditya's go-ahead on which to build next.

**The actual gap, per the audit:** the design-token system itself (`--space-*`/`--radius-*`/
`--text-*` custom properties, defined since the original UI/UX Overhaul Gate 1) was mostly *not
used by the file that owns it* — `styles.css` itself still carried 342 raw px literals against only
228 real `var(--...)` uses, some duplicating a token's exact value in a rule sitting right next to
already-tokenized siblings. Gate A closes that specific gap: **CSS-only**, no `src/js/` file touched
at all.

**Method:** manual, per-rule review — not a blind find/replace, since the same numeric value maps to
different tokens depending on the property (`padding: 16px` → `--space-4`, but `border-radius: 16px`
would need a radius token instead, or stay literal if none matches). Roughly 60 individual rules
were reviewed; every value that exactly matched an existing token *and* used it in a semantically
matching property (font-size↔`--text-*`, border-radius↔`--radius-*`, padding/margin/gap↔`--space-*`)
was converted. Result: `var(--...)` usage rose from 228 to 288; raw px literals fell from 342 to 282.

**Explicitly left untouched, on purpose:**
- The `[data-density="compact"/"spacious"]` block — its literal px values are deliberate matched
  steps away from the baseline (per its own header comment from the density-control gate), not
  oversights; retrofitting them to consume tokens would risk the density toggle's own behavior.
- The `@media print` block and the `.report-doc`/`.report-doc__section` component (both in and out
  of that block) — reports are a print-sensitive area (`window.print()`-based, no PDF library, per
  CLAUDE.md) and were kept out of scope entirely as a precaution, not just the print block itself.
- Responsive breakpoint values (`780px`/`1023px`/`1279px`/etc.) — these are layout thresholds, not
  spacing, and were already flagged as intentionally untouched by the file's own Gate 1 comment.
- Any value with no exact token match, including `20px` (11 occurrences) — a real gap between
  `--space-4` (16px) and `--space-5` (24px), deliberately left as a literal rather than inventing a
  new token mid-cleanup-gate; flagged for Aditya as a future decision, not made unilaterally.
- Dimensional properties (`width`/`height` of fixed-size elements like icons, drawers, tracks) —
  these coincide numerically with some tokens but aren't semantically "spacing," so tokenizing them
  would blur what the token actually means without any real benefit.

**Verified:** rebuilt (`node build.js`), full test suite (`cd tests && npm test`) — all 78 files
still pass, zero failures, since this is a pure value-for-token swap with no visual change intended.
Also did a real-Chromium pass (not just jsdom) per this project's own testing convention — opened the
built `index.html`, zero console/page errors, and a Portfolio-page screenshot confirms KPI cards,
toolbar, buttons, and the empty-state all render with unchanged spacing.

## UI Modernization — Gate B: Page Inline-Style Cleanup, Batch 1 (2026-08-22)

Aditya chose **B1** (strict, zero-visual-change) over B2 (a broader normalization that would have
snapped near-miss values like 12px/13px font sizes onto the token scale, causing small but real
rendering shifts) — kept as a design decision for later, not made unilaterally. Piloted on
`vendors.js` first (smallest of the four target files), verified clean, then applied the identical
method to `executiveCenter.js`, `portfolio.js`, and `schedule.js`.

**What this gate actually found, correcting the original 6-gate plan's estimate:** most inline
`.style.X =` assignments in these four files (382/247/263/189 total per file) are layout-mode
properties (`display`, `alignItems`, `flexWrap`, `position`, `cursor`, etc.) that aren't tokenizable
at all — converting those to CSS classes would be a different, much bigger refactor, out of scope
here. Of the genuinely tokenizable subset (`fontSize`/`margin*`/`padding*`/`gap`/`borderRadius`),
most values in these pages don't sit on the token scale at all — `12px`/`13px` font sizes and
`6px`/`10px`/`14px` spacing dominate, none of which match `--text-*`/`--space-*` exactly. B1 only
converts the exact matches (roughly 470 instances across the four files); the non-matching majority
was left as literals, same precedent as the `20px` case in Gate A.

**Method:** since `.style.PROPERTY = "VALUE"` in JS (unlike a CSS shorthand rule) already
disambiguates by property name, exact literal substitution (`sed`) was safe here — no risk of the
same numeric value going to the wrong token, which was the reason Gate A needed manual per-rule
review instead. Shorthand values (e.g. `margin = "4px 0 0"`) were split the same way Gate A did,
tokenizing only the matching component. `var(--...)` assigned via inline `element.style` is standard
and already had one precedent in this codebase (`schedule.js`'s `borderRadius = "var(--radius-sm)"`
predates this gate) — confirmed working in Capacitor's Chromium-based Android WebView too, not just
desktop browsers.

**Verified:** all four files pass `node --check` (syntax), the full 78-file test suite (0 failures —
the background test run launched right after the `vendors.js` pilot picked up the other three files'
edits mid-run too, so this was effectively one combined verification covering all four), and a
real-Chromium pass across Portfolio/Vendors/Executive Center/Schedule with zero console errors — a
Vendor Management screenshot confirms KPI cards, tab bar, and panels render with unchanged spacing.

**Not done:** Gate C (the same cleanup for the remaining six files — `documents.js`, `meetings.js`,
`resources.js`, `delayRecoveryDashboard.js`, `settings.js`, `rfis.js`), and Gates D-F (loading-state
pattern, icon system, empty-state/motion polish) — all still pending Aditya's go-ahead.

## UI Modernization — Gate B2: Scale-Snapping (2026-08-22)

Aditya asked to proceed with B2 — the broader normalization declined at Gate B time, applied now to
the same four files (`vendors.js`, `executiveCenter.js`, `portfolio.js`, `schedule.js`) already
cleaned up in B1. This snaps the near-miss values B1 deliberately left untouched (dominant 12px/13px
font-sizes, 6px/10px/14px/18px/20px spacing) onto the nearest token, causing small real rendering
shifts (0.5–4px per instance) in exchange for actual visual consistency.

**Snapping rule, applied uniformly:** nearest token by absolute distance; exact ties round up (6px
is equidistant from `--space-1`=4 and `--space-2`=8, so it snaps to 8 — same tie-break for 10px→12,
14px→16, 20px→24). Font-size: 10px→`--text-xs`(11), 12px and 13px both→`--text-sm`(12.5) — the two
values collapse to one, which is itself a small consistency win, since the 12-vs-13 split across
these pages was never a deliberate distinction.

**Explicitly excluded, not snapped:**
- Values ≤3px (1px/2px/3px padding components) — treated as intentional micro-adjustments on tight
  UI (badges, table cells), not spacing-scale drift, consistent with Gate A excluding border-widths.
- Negative margins (`-4px`, `-6px`) — deliberate pull-up visual nudges, not scale values.
- One clear outlier (`paddingTop: 60px` on an Executive Center empty-state cover) — far from any
  token, evidently an intentional one-off spacer, not a near-miss.
- `borderRadius: 50%` — a circle shape, not a radius-scale value.

**Also fixed in passing:** two exact-match instances in `executiveCenter.js`
(`marginBottom: 12px`/`24px`, matching `--space-3`/`--space-5` exactly) and one shorthand padding
component (`4px 8px`, where only the `4px` had been tokenized) were missed by Gate B's own B1 pass —
caught during B2's re-audit and corrected as a small fix, not new B2 scope.

**Verified:** all four files pass `node --check`; full 78-file test suite — 2089 checks, 0 failures;
real-Chromium pass across the same four pages, zero console errors. Visual comparison against the
pre-B2 screenshots was inconclusive on the empty-state dashboards used for verification (no seeded
data to exercise dense tables/lists, where the actual 0.5–4px shifts would be visible) — flagged
honestly rather than claimed as a confirmed visual diff.

## UI Modernization — Gate C1: Page Inline-Style Cleanup, Batch 2 (2026-08-22)

Same exact-match-only treatment as Gate B1, now applied to the remaining six page files:
`documents.js`, `meetings.js`, `resources.js`, `delayRecoveryDashboard.js`, `settings.js`, `rfis.js`.
Same pattern held: dominant font-sizes are 12px/13px (no exact token, near-miss target for a future
C2), dominant spacing is a mix of exact matches and near-misses. One new value surfaced —
`documents.js` had a `padding: "5px 10px"` not seen in Gate B's four files; the nearest-token rule
(5px→`--space-1`, distance 1, vs `--space-2` at distance 3) applied without any new judgment call.
Also found genuine exact `borderRadius` matches for the first time in the page-JS gates —
`documents.js`'s `8px`→`--radius-md` and `settings.js`'s `4px`→`--radius-sm`.

**Method:** audited exact-match and near-miss values together in one pass this time (rather than
re-auditing after the fact, the way Gate B2 caught its oversight), applying only the exact matches
via literal `sed` substitution — same reasoning as Gate B: `.style.PROPERTY = "VALUE"` in JS already
disambiguates by property name, so no risk of the same value needing a different token in different
contexts.

**Verified:** all six files pass `node --check`; every remaining literal value after the sweep was
confirmed (via grep) to be exactly the intended near-miss/exclusion set, not a missed exact match;
full 78-file test suite — 2089 checks, 0 failures; real-Chromium pass across all six touched pages
(Documents, Meetings, Resources, Delay & Recovery, Settings, RFI/TQ), zero console errors.

**Not done:** the C2 scale-snapping pass for these same six files (parallel to Gate B2), and Gates
D-F (loading-state pattern, icon system, empty-state/motion polish) — all pending Aditya's call.

## UI Modernization — Gate C2: Scale-Snapping, Batch 2 (2026-08-22)

Same B2 treatment, now for Gate C's six files: `documents.js`, `meetings.js`, `resources.js`,
`delayRecoveryDashboard.js`, `settings.js`, `rfis.js`. Identical snapping rule (nearest token by
distance, ties round up) applied without any new judgment calls — every value encountered across
these six files matched a pattern already established in Gate B2.

**Explicitly excluded, same categories as before:** negative margins (`-8px`, appearing in
`documents.js`/`resources.js`/`rfis.js`), values ≤3px (`2px` micro-adjustments in `meetings.js`/
`rfis.js`), and literal `0`/`"0 0 2px"` shorthand values with nothing tokenizable.

**Verified:** all six files pass `node --check`; every remaining literal confirmed (via grep) to be
an intended exclusion; full 78-file test suite — 2089 checks, 0 failures; real-Chromium pass across
all six touched pages, zero console errors.

With C2 done, **all ten page files identified in the original 6-gate UI Modernization plan now use
the design-token system for their exact and near-miss spacing/typography values.** Remaining work:
Gates D-F (loading-state pattern, icon system, empty-state/motion polish) — none started, all
pending Aditya's call on priority.

## UI Modernization — Gate D: Loading-State Pattern (2026-08-22)

Before building, corrected the original 6-gate plan's framing — "no loading-state pattern exists at
all" wasn't fully accurate. Four spots already had plain-text feedback (`fileViewer.js`'s in-modal
"Loading preview…", `documents.js`'s upload-reading label, two spots in `schedule.js` for baseline
loading), just no shared component and no visual spinner. **The real, zero-feedback gap was
narrower and more specific**: three call sites — `documents.js`, `vendors.js`, `dailyLog.js` — all
call `blobStore.resolve()`/`getBlob()` before opening the in-app file viewer, and during that async
IndexedDB-read-plus-decompression wait, nothing was visible at all — a click that appeared to do
nothing until the viewer modal popped open.

Built one new shared component, `src/js/loadingIndicator.js` (added to `build.js`'s `JS_ORDER`,
same tier as `nativeFile.js`/`fileViewer.js`), with two forms: `show()`/`hide()` for a global
blocking overlay (used where nothing else is on screen yet to render feedback into), and
`buildInline(label)` returning an unattached spinner+label fragment callers insert into their own
layout (used where a place to render already exists). CSS added to `styles.css` reusing the
project's existing `@keyframes` idiom (same pattern as the toast/modal animations already there).

**Part 1 (the real gap):** wired `loadingIndicator.show()`/`hide()` into the three pre-viewer
resolve call sites, so clicking "Open File"/"View / Download"/a photo now shows immediate feedback.

**Part 2 (consistency polish):** replaced the four existing plain-text loading spots with
`buildInline()` so they share the same visual spinner instead of ad hoc `<p>` tags.

**Verified:** all files pass `node --check`; added a new regression test to
`test_file_viewer_gate2_e2e.js` confirming the overlay appears synchronously right after the click
(before the resolve promise settles) and is gone once the viewer opens — full 78-file suite, 2090
checks, 0 failures. Also confirmed in real Chromium via a click-and-check done inside a single
`page.evaluate()` call (avoiding a Playwright IPC round-trip that would otherwise race past the
overlay, since real IndexedDB resolves a tiny test blob in under a millisecond) — overlay present
immediately after click, gone once settled, zero console errors.

## UI Modernization — Gate E: Icon System (2026-08-22)

Replaced the seven Unicode glyphs in the app shell's title-block/nav icon buttons (close, menu,
export, import, theme sun/moon, density, focus mode) with inline SVG, scoped deliberately to just
those — the nav list's own 25+ page codes (`DB`, `PF`, `SC`, etc.) are a separate, much bigger
design effort and stay untouched. Each icon is `stroke="currentColor"` so it inherits `.icon-btn`'s
color automatically, including the amber active-state tint — no new color rules needed, same as how
the text glyphs worked before. Accessibility preserved via `aria-hidden` on the SVG plus each
button's pre-existing `title` attribute, which screen readers already used as the accessible name.

**One real design catch from testing, not assumed correct on the first pass:** the initial
stroked-line density icon (3 equal-length lines) looked almost identical to the hamburger menu icon
in a real-Chromium screenshot at "comfortable" spacing — both were 3 stroked horizontal lines.
Redesigned as filled rounded bars instead of stroked lines, which reads clearly as "rows of content"
and stays visually distinct from the menu icon's thin outlined strokes; verified with a zoomed,
high-DPI screenshot comparing both side by side after the fix.

**Verified:** full 78-file test suite, 2090 checks, 0 failures — including the three test files most
likely to break from an icon-btn change (`test_uiux_gate8_tablet_mobile_e2e.js`'s CSS regex checks
on `.icon-btn`'s width/height rules, `test_uiux_gate2_navigation_e2e.js`, `test_uiux_gate7_focus_
resize_sidebyside_e2e.js`) run individually first before the full suite. Real-Chromium pass across
both themes, all three density states, the focus-mode active tint, and the tablet breakpoint — zero
console errors, all icons render correctly and centered.

With Gate E done, only **Gate F** (empty-state copy + motion polish) remains of the original 6-gate
UI Modernization plan.

## UI Modernization — Gate F: Empty-State Copy + Motion Polish (2026-08-22)

The last gate of the original 6-gate UI Modernization plan. Investigated both halves concretely
before touching anything — found the real gaps were much smaller than "ad hoc copy" and "missing
hover states everywhere" implied.

**Copy:** ~40+ empty-state messages across every register already follow four consistent,
well-established micro-patterns ("No [X] yet. Click "+ Add [X]"…", "No [X] match this
search/filter.", "Add a project in Portfolio first…", "Nothing to show yet…"). The only real
inconsistency: 2 of 21 "Click "+ Add [X]"" messages (`documentTypes.js`, `vendors.js`) used straight
quotes instead of the curly quotes the other 19 already used — fixed to match.

**Motion:** every CSS class with `cursor: pointer` in the app already has hover/transition
treatment, except one: `.attention-item` (used as a clickable, navigable row in Executive Center's
Diagnostics panel and Management Attention list, and Project Workspace's attention list) had zero
hover CSS. Added an opt-in `.attention-item--clickable` modifier class rather than a blanket
`.attention-item:hover` — the Diagnostics panel version is only clickable *conditionally*, so a
blanket rule would visually promise every row is clickable when some aren't.

**Verified:** full 78-file suite, 2090 checks, 0 failures. Real-Chromium pass confirmed the CSS
wiring directly — `.attention-item--clickable` gets `cursor: pointer` and the real `--hover-bg`
background on actual mouse hover, while a plain `.attention-item` correctly stays `cursor: auto`.

**With Gate F done, the full 6-gate UI Modernization initiative (A through F) is complete.**

## PCC Redesign — Complete UI/UX, Information Architecture & Cross-Platform Overhaul (started
## 2026-08-22) — a NEW, SEPARATE initiative from UI Modernization and UI/UX Overhaul above

Aditya requested a major overhaul: move PCC away from its "industrial/engineering dashboard"
identity toward a modern professional PMO/SaaS look, plus a full information-architecture
regrouping and, eventually, real cross-platform (Windows/Android/browser/mobile) readiness. Given
via a detailed structured brief (30+ sections) with an explicit final instruction: inspect first,
give a concise assessment, propose the smallest sensible first step, and build incrementally —
matching this project's own standing discipline exactly.

**Phase A inspection surfaced two real architectural findings, not just cosmetic ones:**
1. **Nav pattern contradiction**: the brief asks for a persistent collapsible sidebar
   (icon+label expanded / icon-only collapsed) — but the current nav is a hidden Outlook-Online-
   style overlay, which replaced an actual persistent sidebar at **Aditya's own earlier explicit
   request** (documented in code comments from that gate). Flagged directly rather than silently
   picking a side; to be resolved in Gate 4.
2. **No cross-module project context exists**: every project-scoped page module keeps its own
   independent, module-local `uiState.projectId`/`projectFilter` — there's no shared "current
   project" concept, and `router.js` (48 lines) has no route params to carry one through hash
   navigation. Building real persistence means touching ~15 page files plus the router — a genuine
   architectural addition, not a reskin. Its own gate (Gate 6), not folded into IA renaming.

Also found: "Issue Register" as a nav item separate from "Risk Register" doesn't map to PCC's
architecture (one unified Risk/Issue/Opportunity module by design, per CLAUDE.md's documented
"one shape distinguished by a type field" pattern) — recommended keeping it unified rather than
fragmenting the data. "Milestones" and "Backup/Restore" as nav destinations don't have dedicated
pages today (milestones are an `activity_type` inside Schedule; backup/restore is title-block
icons + a settings reminder system) — buildable as thin views over existing data, not new
functionality, when their gate comes up.

**The 12-gate plan** (mapped from the brief's own Phase A-H structure, expanded where inspection
found more specific real work than the brief's general phase names implied):

1. **Visual Language Foundation** — palette, radius scale, remove the blueprint grid texture,
   soften technical-drawing chrome (title-block, footer, sidebar labels). **Done, see below.**
2. **Component Restyling** — apply the new language to remaining shared components; may split
   the title-block's page-title cell from its metadata cells at the DOM level if warranted.
3. **Icon System Expansion** — real icons for all 27 nav items (replacing the 2-letter codes),
   per the brief's icon vocabulary — builds on Gate E's existing 7-icon shell-chrome system.
4. **Navigation Architecture** — resolve the sidebar-vs-overlay decision (finding #1 above),
   implement the chosen pattern for desktop + redesign the mobile drawer.
5. **Information Architecture Regrouping** — remap `NAV_GROUPS` to the brief's conceptual
   structure; no routes renamed/removed, only regrouped; resolves the Risk/Issue, Milestones, and
   Backup/Restore questions above.
6. **Global Project Context** — shared current-project state + router support, threaded through
   every project-scoped page (finding #2 above) — the biggest non-visual piece of the whole plan.
7. **Dashboard + My Work + Action Centre Redesign**.
8. **Project Workspace as Command Centre**.
9. **Portfolio + Executive Center Redesign**.
10. **Module Consistency Pass** — apply the new visual language across every remaining module
    (Schedule, Lookahead, Delays, Cost, Commitments, Resources, Risks, Issues, RFI, Changes,
    Decisions, Meetings, Vendors, Documents, Daily Log, Lessons Learned, Knowledge Base, Reports).
11. **Responsive & Cross-Platform Verification Pass** — a dedicated tablet/Android testing pass
    across everything, not assumed correct from desktop-only checks.
12. **App Icon & Branding** — a new symbol independent of the "Aditya Abhyankar's..." full text,
    favicon/PWA/Android/Windows icon prep (packaging itself stays out of scope, per the brief) —
    can run in parallel with any other gate, doesn't block or get blocked by the rest.

### Gate 1 — Visual Language Foundation, done, 2026-08-22

CSS-only, zero JS/DOM/route changes, as promised before starting. Token **values** changed, token
**names** did not (a test asserts `var(--signal-amber)`/`var(--status-critical)` by reference name,
not value — renaming stays a deliberate later decision given its wider blast radius across many
files, not bundled into this gate).

- **New accent**: `--signal-amber` (kept its name, now holds a professional blue `#3d63dd`, not
  amber) replacing the construction-adjacent amber `#f0a202`. `.btn--primary`'s text color changed
  from a hardcoded dark navy to white to stay readable against the new blue background.
- **Status colors** refined for a calmer, more professional feel while keeping every semantic
  meaning and token name unchanged: on-track (green), at-risk (amber/gold), warning (orange),
  critical (red), info (moved to teal-cyan specifically so it reads as distinct from the new blue
  primary accent, rather than confusingly similar).
- **Radius scale softened**: 4/8/12px → 6/10/16px — reads as "modern SaaS rounded," not the old
  sharper "technical drawing" corners. Cascaded automatically almost everywhere thanks to Gates
  A-C's earlier token-cleanup work already having tokenized the vast majority of `border-radius`
  usage across both `styles.css` and the page JS files — direct payoff from that "boring" prior
  work.
- **Dark theme backgrounds** moved from navy (`#0b1420`/`#101b2b`/`#16243a`) to neutral slate
  (`#0e1015`/`#15171e`/`#1d2029`) — the navy family read specifically as "blueprint," which this
  gate is deliberately moving away from. Light theme was already fairly neutral and only tuned
  lightly.
- **Removed the blueprint grid-line texture entirely** — `body`'s background-image/background-size
  rule and the now-unused `--grid-line` token, both theme blocks.
- **Softened the technical-drawing title-block chrome**: removed the ruled cell-divider borders
  between title-block cells, switched its label/value font-family from mono to body (still one
  shared class for both the page title and metadata cells — a DOM-level split to treat the page
  title distinctly is deferred to Gate 2, not bundled here). Same de-emphasis applied to the
  sidebar group-section labels ("OVERVIEW", "PLANNING", etc.) and the footer status bar, both of
  which also used mono+letter-spacing "instrument readout" styling. Left mono font in place for
  genuinely numeric/tabular content (`.kpi-card__value`, `.project-card__figures`,
  `.card-stat__value`, `.progress-bar__value`, the `.mono` utility class itself) — that's a
  legitimate typographic choice for aligning figures, unrelated to the "industrial" complaint, and
  a common convention in modern SaaS/finance tooling too.
- **Verified**: full 78-file test suite, 2090 checks, 0 failures — a pure token/CSS-property
  change, no functional risk. Real-Chromium screenshot pass across Dashboard/Portfolio/Schedule/
  Risk Register/Executive Center in dark theme plus Dashboard/Portfolio in light theme, zero
  console errors — visually confirmed the blueprint texture is gone, the new blue accent reads
  clean against both themes, and the risk heat-map's red/amber/green severity coding still reads
  clearly despite the calmer palette.

### Gate 2 — Component Restyling, done, 2026-08-22

Two parts: a real bug found and fixed, and the "excessive borders" cue from the brief addressed.

**Bug found while auditing components for restyling**: five `.status-badge--*` rules, three
`.heatmap-cell--*` rules, `.btn--danger:hover`, and two banner backgrounds in `layout.js`
(backup-reminder, corruption-recovery) all used **hardcoded `rgba()` tints hand-matched to the
old pre-Gate-1 status colors** — never tokenized, so Gate 1's color changes updated the *text*
color (`var(--status-critical)` etc.) on these elements but silently left their *background tints*
on the old red/amber/green shades. Not caught by Gate 1's own verification since the screenshots
taken then didn't happen to render populated status badges or the heatmap with real data. Found by
grepping for literal `rgba(N, N, N` patterns across both `styles.css` and every page/shell JS file,
cross-referencing each against the old vs. new hex values. Fixed all of them to the new palette's
RGB equivalents. Also switched `.status-badge` from mono to body font (bold) — same "technical
readout" de-emphasis as Gate 1's title-block/footer work, just missed there since badges weren't
in that gate's own audit scope.

**"Excessive borders" addressed**: `.panel`/`.kpi-card`/`.project-card`/`.detail-card` all had both
a border *and* a shadow on every single resting card — visually heavy, the brief's own "excessive
borders" complaint. Removed `box-shadow` from all four, keeping the border alone to define the
edge; shadow now means genuine elevation only (`.modal`, `.drawer`, `.card-menu__dropdown`, the
loading overlay) — a standard modern-design-system convention (shadow = elevation signal, not
decoration), not just an arbitrary stylistic choice.

**Verified**: `node --check` on `layout.js`; full 78-file suite, 2090 checks, 0 failures (pure
color-value and CSS-property changes, no functional risk). Real-Chromium pass across Dashboard/
Portfolio/Risk Register with a seeded project and its status badge visible — confirmed the badge's
background tint now actually matches its text color (previously silently mismatched), the risk
heat-map's three severity tiers render with correctly paired cell-background/digit colors, and
cards read visibly flatter without looking bare.

**Not done**: the title-block DOM-level split (giving the page-title cell distinct typographic
treatment from the metadata cells) — still deferred, no call site needed it urgently enough to pull
forward from later gates.

### Gate 3 — Icon System Expansion, done, 2026-08-22

Replaced the nav list's 27 two-letter mono codes (DB/MW/AC/…) with real inline SVG icons, one per
route — the "separate, much bigger design effort" flagged as out of scope back in UI Modernization
Gate E, now in scope. Same construction as that gate's 7 shell-chrome icons
(`stroke="currentColor"`, 24×24 viewBox, inherits `.sidebar__link`'s color automatically). Zero
test risk confirmed before starting — nothing in `tests/` references `.sidebar__icon` or
`item.code`.

**A real lookalike collision caught by testing, not assumed away** — same lesson as Gate E's
density/hamburger mixup. A real-Chromium screenshot of the fully expanded nav at actual render
size found Meetings and Resources' icons read as near-duplicates (both a generic "two round heads
+ shoulders" silhouette). Fixed by redesigning Resources as a 3-person group (one prominent figure,
two smaller ones behind) — a genuinely different overall shape, not just a re-skin. Re-verified
with a zoomed side-by-side screenshot after the fix.

The four Documents-family icons (Documents, Document Types, Document Control Dashboard, Reports)
deliberately share a base file-outline silhouette, differentiated only by their secondary mark
(two lines / a layered-copy shape / a checkmark / bar chart) — the same convention real icon
libraries use for file-text/file-check/files, checked specifically for legibility at actual size
and confirmed clearly distinct, not a collision like Meetings/Resources was.

`item.code` stays in `NAV_GROUPS`'s data (harmless, no longer rendered) rather than being deleted
— removing a data field for a purely cosmetic change is unnecessary scope.

**Verified**: `node --check` on `layout.js`; full 78-file suite, 2090 checks, 0 failures. Real-
Chromium pass: the fully expanded nav (all 27 icons) screenshotted and visually reviewed, zero
console errors, the Meetings/Resources fix confirmed with a 4x-device-scale zoomed comparison.

### Gate 4 — Navigation Architecture, done, 2026-08-22

Reinstates the persistent, collapsible desktop sidebar the brief explicitly asks for (expanded =
icon + label, collapsed = icon-only rail), reversing UI Modernization Gate 2's later revision that
had replaced it with a hamburger-triggered overlay-only nav at every screen size. Aditya's own
"start gate 4" call resolved the contradiction Phase A's inspection had flagged between that
revision and this brief's requirement — the sidebar comes back for desktop/laptop (≥1024px); below
that, the same hamburger + overlay drawer from Gate 2 stays completely unchanged, including its
markup, since `buildNavList()` is the one renderer shared by both the persistent sidebar and the
mobile drawer — no second nav implementation, per the brief's "reuse existing components"
instruction. A collapse toggle button in the sidebar header persists its state to
`settings.sidebar_collapsed` (a field that already existed in the schema, unused, from the original
version of Gate 2 — no migration needed, it just went back into service).

**Explicit addition from Aditya**: accordion groups (OVERVIEW/REGISTERS/PLANNING/OUTPUT) are now
mutually exclusive — opening one automatically collapses whichever other group was open. Because
the persistent sidebar, unlike the mobile drawer, is never rebuilt on navigation, `setActiveNav()`
was also extended to auto-expand the active route's group (and collapse the rest) on every route
change, so the sidebar doesn't go stale after clicking a link — a gap that would otherwise have
shipped silently. A shared `expandedGroups` module-level object plus a `syncGroupExpansionDOM()`
sweep keeps both independently-built DOM trees (sidebar built once in `mount()`, drawer rebuilt
fresh every open) in sync from one source of truth.

**A real CSS cascade bug caught by testing, not assumed away** — same discipline as Gates 2 and 3's
write-ups. The rule hiding the hamburger at desktop widths (`@media (min-width:1024px) { .icon-btn
--menu { display:none; } }`) was first placed early in the file, near `#app-shell`. A real-Chromium
check at 1400px showed the hamburger still visible. Root cause: that rule appeared in source
*before* `.icon-btn`'s own base `display:flex` rule (defined later, in "Shared components"). With
equal selector specificity and no `!important`, CSS resolves the tie in favor of whichever rule is
*later* in source order — so the later `display:flex` was winning regardless of the media query.
Fixed by moving the rule to after `.icon-btn`'s base rule. While fixing this, also found (and
avoided introducing) a second, unrelated collision: the sidebar's own `@media (max-width:1023px)`
hide rule, if left as its own separate block, would have been a second block at the exact same
breakpoint as Gate 8's touch-target tier — harmless in the browser, but exactly the kind of
duplicate a test that isolates "the" 1023px block by regex could latch onto by source-order
accident. Folded it directly into Gate 8's existing block instead of opening a second one.

**Verified**: `node --check` on `layout.js`; full 73-file suite, 2090 checks, 0 failures — including
updating `test_uiux_gate2_navigation_e2e.js`'s stale "there is no persistent `.sidebar` element"
assertion left over from Gate 2's overlay-only revision, now correctly asserting the sidebar exists.
Real-Chromium pass covering: desktop sidebar visible + hamburger hidden at 1400px; mutual exclusion
(expanding PLANNING collapses a previously-open REGISTERS); route-change auto-expand (navigating to
Risk Register auto-expands REGISTERS, collapses PLANNING); collapse toggle brings the rail to 60px
and persists across reload; mobile at 500px shows the hamburger with the sidebar hidden, and the
overlay drawer still opens and behaves exactly as it did before this gate. Zero console errors
across all checks.

### Gate 5 — Information Architecture Regrouping, done, 2026-08-22

Replaces the ad hoc OVERVIEW/REGISTERS/PLANNING/OUTPUT grouping (built for findability, not for
matching how the work actually flows) with the brief's own workflow-based structure: OVERVIEW,
PLANNING & SCHEDULE, PROJECT CONTROLS, PROJECT MANAGEMENT, VENDORS, DOCUMENTS, SITE & KNOWLEDGE,
REPORTING, SYSTEM — pulled from the brief's own "GLOBAL APPLICATION INFORMATION ARCHITECTURE"
section verbatim, then mapped onto PCC's real 27 routes. Pure regroup: no route added, removed, or
renamed — `NAV_GROUPS` in `layout.js` is the only thing that changed shape, `app.js`'s router
registrations and every page module are untouched.

**Three items the brief lists don't map to a real destination, and none were built to fill the
gap** — consistent with the brief's own "do not invent functionality merely to satisfy the design"
instruction and Gate 5's own no-new-routes scope, and consistent with Phase A's inspection findings
from before Gate 1:
- **"Issue Register"** (the brief's PROJECT MANAGEMENT group lists Risk Register and Issue Register
  separately) — `risks` stays the single nav destination it already was. It's one unified Risk/
  Issue/Opportunity module by design (the same "one shape, one `type` field" pattern this app uses
  for RFI/TQ and Change Orders); fragmenting nav into two destinations pointing at the same dataset
  would be worse UX, not better IA, so this was a confirm-and-keep, not a build.
- **"Milestones"** (PLANNING & SCHEDULE) — not a page. Milestones are an `activity_type` value
  inside Schedule's own activities, already filterable there.
- **"Backup / Restore"** (SYSTEM) — not a page. It's the title-block export/import icon buttons
  plus a Settings-level reminder banner, not a dedicated view.
- (Also confirmed while mapping: the brief's PROJECT CONTROLS group lists "Progress & EVM" — this
  maps onto the existing `cost` page, which already includes the EVM engine from Tier 2, not a
  separate route.)

**A stale test assertion updated, not a regression**: `test_uiux_gate2_navigation_e2e.js` hardcoded
the old 4-group structure (group count, the four labels by name, and several tests that navigated
to a specific group like "REGISTERS" to exercise expand/collapse and auto-expand behavior). Updated
all of it to the new 9-group structure and relabeled which group each test exercises (Risk Register
moved from REGISTERS to PROJECT MANAGEMENT; Documents moved from REGISTERS to DOCUMENTS) — the
underlying behavior under test (mutual exclusion, manual-expand persistence, route-change
auto-expand) is Gate 4's, untouched here, only which group's label the assertions look for changed.

**Verified**: `node --check` on `layout.js`; full 73-file suite, 2090 checks, 0 failures. Real-
Chromium pass: all 9 group labels present in the correct order, all 27 nav items still reachable,
navigating to Risk Register auto-expands PROJECT MANAGEMENT and collapses whichever group was open
before, zero console errors.

### Gate 6 — Global Project Context, done, 2026-08-22

Resolves Phase A's finding #2 — "no cross-module project context exists" — the biggest non-visual
piece of the 12-gate plan. Before this gate, every project-scoped page kept its own independent,
module-local `uiState.projectId`/`uiState.projectFilter`; picking a project in Schedule had zero
effect on Executive Center, Risk Register, Cost Tracking, or any of the other 21 project-aware pages.

**New shared module, `src/js/projectContext.js`**: `get()`/`set()` backed by a new
`settings.active_project_id` field (schema v53→v54, migration backfills `""` — every existing
install already behaves as "no active project," so nothing changes on upgrade). `set()` just calls
`store.update()`, which already synchronously notifies every `store.onChange()` listener — no new
pub/sub mechanism needed. A persistent "PROJECT" switcher was added to the shell header
(`layout.js`'s title-block, between SHEET and COMPANY) so the current project is visible and
changeable from every page, survives route changes, and stays in sync via the same `onChange`
listener that already refreshes the COMPANY cell.

**Two real project-scoping patterns existed, confirmed by inspection before writing any code**
(catalogued across all 27 page files, not assumed): 4 pages (Schedule, Executive Center, Project
Workspace, Reports) have a mandatory "pick exactly one project" selector, always defaulting to some
project; 12 register-style pages (Risk Register, Documents, Daily Log, Meetings, RFI/TQ, Change
Mgmt, Decision Register, Lessons Learned, Knowledge Base, Cost Tracking, Commitments, Vendors) have
an optional project *filter* that defaults to blank ("show every project's records"). Treating both
identically would have been a real behavior change for the 12 filter-style pages (silently narrowing
what's shown by default) — so they're handled differently, not forced into one shape:

- The 4 mandatory-selector pages now read their default from the shared context instead of always
  falling back to "first active project," and write back to it on every change — including their
  existing `viewActivity()`/`viewProject()`/`viewBaselines()` cross-module navigation entry points,
  not just their own on-page `<select>`.
- The 12 filter pages pre-fill from the shared context **once**, on first render only, via a new
  `projectFilterInitialized` flag — still fully overridable, including clearing back to "All
  projects" at any time. Picking a *specific* project writes it back to the shared context; clearing
  to "All projects" deliberately does **not** clear the shared context (a mandatory-selector page
  can't have "no project" at all, so there's nothing sensible for it to fall back to if a filter page
  cleared it out from under it). Knowledge Base's synthetic `"__general__"` filter value (articles
  with no project tag) is excluded from both seeding and write-back — it was never a real project id.

**A real design gap, caught by end-to-end testing, not by code review**: the first version only
re-checked the shared context when a page's own `uiState.projectId` was unset or invalid — so
switching projects via the new shell header did nothing on a page that already had *some* valid
(just stale) project remembered from an earlier visit. A Playwright script driving the actual cross-
module flow (pick a project in Schedule → confirm Executive Center and Risk Register pick it up →
switch via the shell header → confirm Schedule follows) caught this directly; jsdom/unit tests alone
would not have, since each page's own render function still "worked," it just didn't consult the
context on every render. Fixed by making the 4 mandatory-selector pages always prefer a *valid*
shared context value over their own remembered one — correct because every write path already keeps
the two in agreement in the same tick, so a mismatch on render can only mean the context changed
elsewhere since this page last rendered, which is exactly the behavior this gate exists to provide.

**Verified**: `node --check` on every touched file; full 73-file suite, 2092 checks (2 new — the
v53→v54 `active_project_id` migration backfill, mirroring the existing `sidebar_collapsed`/
`density` migration tests), 0 failures. Real-Chromium end-to-end pass: picking a project in
Schedule's own selector updates the shell header and Executive Center's default; navigating to Risk
Register opens pre-filtered to it; clearing that filter to "All projects" leaves the shared context
untouched; switching projects via the shell header itself then propagates back into Schedule. Zero
console errors throughout.

**Not done**: no change to any page's own business logic, filtering rules, or record shape — this
gate is entirely about which project a page *defaults* to, never about restricting what a page can
show. The GLOBAL vs PROJECT navigation distinction the brief also describes (visually marking which
pages are portfolio-wide vs single-project) is a separate, later concern, not bundled into this gate.

### Gate 7 — Dashboard + My Work + Action Centre Redesign, done, 2026-08-22

Inspected all three pages in full before touching anything, per this initiative's own standing
discipline. Both My Work and Action Centre turned out to already be mature, substantial pages (614
and 347 lines) built in earlier gates — this was never a from-scratch build, it's closing real gaps
against the brief's own explicit list plus a shared-component restyling pass, exactly the "smallest
sensible step" scope this gate needed, not a rewrite.

**Dashboard — a real content gap, not just visual**: the brief's own Dashboard section explicitly
lists Open Risks, Open Issues, Pending RFIs, Pending Decisions, Delayed Projects, and Upcoming
Milestones — none of which were visible anywhere on the page before this gate (only project-status
counts and document reminders existed). Added a new **Portfolio Exceptions** panel with all six,
computed portfolio-wide directly from the store — Open Risks/Issues reuse the exact same
`status !== "closed"` open-record convention Portfolio's own project-card stat chips already
established (Gate 3), not a new invention; Delayed Projects reuses Executive Center's exported
`getSchedulePerformanceSummary()` (its own `unaddressedDelayDays` figure from Gate 26), not a new
delay heuristic. Deliberately used the smaller `.card-stat` chip primitive (the same one Portfolio's
per-project cards already use), not full `.kpi-card`s — six more full-size KPI cards on top of the
existing six would have directly contradicted the brief's own "do not turn everything into a card"
instruction; the smaller chip treatment keeps a clear visual hierarchy (primary status KPIs stay
big, secondary exception counts stay small) while still surfacing every number the brief asked for.
Each chip is clickable, navigating straight to its source register. Cost/Resource/Vendor "Position"
(also on the brief's list) were deliberately deferred — a shallow raw-sum figure without the context
Executive Center/Portfolio Performance's own per-project rollups already provide risks being
misleading, and building a real portfolio-wide aggregation for them is meaningfully bigger scope
than this gate's other additions; the brief's own "where applicable" wording doesn't mandate all ten.

**My Work / Action Centre — real, distinct value, confirmed by reading both in full, not assumed**:
the brief asks to review the overlap and determine the cleanest relationship, explicitly warning not
to remove functionality without understanding what it does first. Confirmed they're genuinely
different in shape: My Work is a broader personal cockpit (Approvals, Reviews, Recently Updated,
Waiting-by-party) while Action Centre is a strict due-date exception view over a slightly different
record set (includes Document Requirements, which My Work doesn't; excludes Approvals/Reviews/
Recently-Updated, which Action Centre doesn't have) — different enough to justify both existing.
Decision: keep both, don't merge or remove either.

**A real, findable UX collision fixed along the way**: Action Centre's dateless bucket was labeled
"Waiting For" — reading as the exact same concept as My Work's own "WAITING FOR" section, which
actually means something different (items with an explicit `waiting_on_party` set, grouped by who).
Action Centre's bucket has always just meant "no due date to sort by at all." Relabeled to **"No Due
Date"** (bucket label + its own KPI card) — functionally identical, zero behavior change, just no
longer reads as the same thing My Work's section already means.

**Component restyling catch-up**: both pages' item rows still used their original hand-built
flex-row-plus-ghost-button markup from when they first shipped, never retrofitted onto the
`.attention-list`/`.attention-item` primitive Gate 1 shipped and Executive Center's Diagnostics/
Management Action panels (UI/UX Overhaul Gate 5) and Dashboard's own Management Attention panel
already adopted. Retrofitted both — rows are now the whole click target (matching every other panel
using this primitive), record-type badges moved into the meta line rather than a separate
`.status-badge`. No change to which items appear or what clicking them does, only how the row itself
looks and where the click target is.

**Verified**: `node --check` on all three page files; full 73-file suite, 2092 checks, 0 failures —
including updating `test_my_work_e2e.js`'s and `test_action_centre_e2e.js`'s row-interaction tests
(finding the row itself instead of a nested "View" button no longer there) and the label rename, plus
scoping one `test_dashboard_reminders_e2e.js` assertion to the Document Reminders panel specifically
after the new Portfolio Exceptions panel's "Pending RFIs / TQs" chip label started colliding with a
whole-page substring check for "RFIs" (a document *type* literally named "RFIs" in that test's seed
data — a real, if narrow, test-fragility interaction, not a functional bug). Real-Chromium pass
across all three pages with a seeded project (risk, issue, RFI, pending decision, overdue meeting
action, pending Change Order): Portfolio Exceptions panel shows correct counts and its chips
navigate to the right register; My Work and Action Centre rows are whole-row-clickable; Action
Centre's relabeled "No Due Date" bucket renders correctly. Zero console errors.

### Gate 8 — Project Workspace as Command Centre, done, 2026-08-22

Inspected `projectWorkspace.js` in full before touching it — it's UI/UX Overhaul Gate 4's own page,
already a real project-scoped hub (header, nav, Overview with Management Attention/Upcoming/Recent
Activity), deliberately CPM-engine-free. This gate closes the two concrete gaps against the brief's
own Project Workspace section: the header's missing vitals, and a flat nav that never matched the
brief's own grouped structure.

**Header vitals strip**: the brief explicitly lists Project Name, Client, Status, Overall Progress,
Schedule Status, Key Milestone, and Current Health as what should show "at the top." Name/Client/
Status already did; Progress existed only as a KPI card further down the page. Added a vitals strip
directly under the header's name/status row using the same `.card-stat` chip Portfolio's project
cards (Gate 3) and Dashboard's Portfolio Exceptions panel (Gate 7) already established — Progress
moved up from the KPI grid (removed there, not duplicated), Current Health reads the same
`project.status` the badge already shows. **Schedule Status** and **Key Milestone** are the two
genuinely new figures, both kept CPM-free per this page's own standing discipline: Schedule Status
reuses My Work's exact "behind its own plan" rule (not_started past its planned_start, or
in_progress past its planned_finish) as a single boolean, not a new heuristic; Key Milestone is the
single soonest milestone by `early_start || planned_start` (Gate 5/My Work's own date-preference
convention), whichever is more relevant right now — overdue or upcoming — excluding completed ones.
A new `.card-stat__value--text` CSS modifier was added since these are the first non-numeric values
this chip has ever held — the class's own mono font is for tabular/numeric content only, per Gate 1's
already-established distinction, so plain status text needed to opt out rather than being forced mono.

**Grouped module directory, replacing the flat toolbar + "More" overflow**: the brief's own section
explicitly asks for the project organized into PLANNING/CONTROLS/MANAGEMENT/VENDORS/DOCUMENTS/
REPORTS. Rather than inventing a second, slightly different taxonomy for the same modules, this
reuses Gate 5's exact global-sidebar group names (PLANNING & SCHEDULE, PROJECT CONTROLS, PROJECT
MANAGEMENT, VENDORS, DOCUMENTS, SITE & KNOWLEDGE, REPORTING) — a user learns the grouping once and it
now applies both in the sidebar and here (visibly, in the same screenshot: the sidebar's own group
labels down the left edge read identically to the directory panel's own column headings). Rendered
as one always-visible panel with a labeled column per group, each item a plain `.card-menu__item`
link — the exact component the old "More" dropdown already used, just no longer hidden behind a
click. Executive Center stays a separate, prominent button above the groups (it's the project's own
rollup dashboard, not a "module" the way Schedule/Cost/Risks are — matches how the brief treats it as
its own top-level destination elsewhere, not folded into any of the seven groups).

Every item kept the same real-deep-link-only discipline the original nav already established:
Document Types/Document Control Dashboard/Delay & Recovery Dashboard/Vendor Performance Centre/
Project Lookahead stay off the directory entirely, because none of them expose a
`filterByProject()`/`viewProject()` to land on — confirmed by re-checking, not assumed unchanged.
**Reports is a genuinely new addition**: it was missing from the nav entirely before this gate
despite being project-scoped since Redesign Gate 6 gave it a shared-context default. It has no
`filterByProject()`/`viewProject()` of its own, so `navigateToModule()` grew a small special case
that sets the shared project context directly (`window.PCC.projectContext.set(projectId)`) — the
same thing the shell header's own PROJECT switcher does — which is enough, since Reports already
reads its default project from that shared context on every render.

**Verified**: `node --check` on `projectWorkspace.js`; full 73-file suite, 2094 checks, 0 failures
— including updating `test_uiux_gate4_workspace_e2e.js`'s (this page's own dedicated test) nav-lookup
assertions that searched inside `.toolbar` for module buttons no longer there, replacing the retired
"More overflow" test with one confirming the module directory is always visible with every group and
item present, and adding checks for the new vitals strip and the new Reports link; also fixed one
`test_uiux_gate6_documents_e2e.js` assertion with the identical `.toolbar`-lookup pattern. Real-
Chromium pass with a seeded project (an overdue task, an upcoming milestone, a critical risk):
vitals strip shows the correct Progress/Schedule Status ("Behind Schedule")/Key Milestone/Health;
module directory renders all seven groups with correct items; the directory's own group labels
visually match the sidebar's group labels in the same screenshot. Zero console errors.

**Not done**: no change to any linked-to module's own business logic — this gate is entirely about
the Workspace page's own header and nav structure. Resources' existing `filterByProject()` still only
narrows its own Assignment-form Activity dropdown rather than scoping the whole Resources page (a
pre-existing behavior from before this gate, unrelated to the Workspace nav rework, not fixed here —
out of this gate's scope).

### Gate 9 — Portfolio + Executive Center Redesign, done, 2026-08-22

Both pages are large and mature (`portfolio.js` 2391 lines, `executiveCenter.js` 3289 lines,
built across many earlier gates) — delegated a read-only audit against the brief's own two
checklists (12 Portfolio display fields + 8 filters; 15 Executive Center panels) before writing any
code, rather than guessing what was missing. Confirmed most of both lists already existed; this
gate closes only the genuine gaps the audit found.

**Portfolio — 3 missing display fields, 2 missing filters, weak search**:
- **Schedule Health, Risk Level, Key Milestone** didn't exist on project cards at all (Schedule
  Health/Risk Level existed only in the separate Compare view, computed via Executive Center's
  CPM-dependent `getHealthSummary()`; Key Milestone existed nowhere). Added all three as new
  `.card-stat` chips, deliberately **CPM-engine-free** — the exact same "far too expensive to call
  once per card in a portfolio list" reasoning Gate 3's own `projectCardStats()` comment already
  established, made concrete by the fact that the search box already re-renders every visible card
  on every keystroke. Schedule Health reuses Gate 8/Gate 17's exact "behind its own plan" rule as a
  cheap boolean; Key Milestone reuses Gate 8's exact soonest-milestone rule; Risk Level is a new but
  equally cheap computation (highest severity among a project's own open risk-register records, same
  probability×impact matrix every other module's own `riskSeverity()` copy already uses). The Compare
  view's own CPM-derived `scheduleRag`/`riskRag` are untouched and stay the more precise figure for a
  user who explicitly opts into side-by-side comparison — this is a deliberately cheaper, different
  proxy for the default Cards view, not a replacement, and is documented as such in the code.
- **Location and Health filters** didn't exist (Location is a genuinely separate field from Country
  on the project record, never exposed as a filter; Health had no filter at all, distinct from the
  existing Status filter which only covers the project's own manually-set status). Added both,
  Health wired to the same cheap Schedule Health computation the cards now show.
- **Search** only matched name/client/company. Extended to also cover location/sector/project
  manager/planner — the brief's own "strong search" — matching the fields the filters already narrow.

**Executive Center — 2 missing panels, both genuine gaps**:
- **Vendor Performance** had zero wiring — not hidden, not deferred, `data.vendors` was never
  referenced anywhere in the file. Added a panel averaging each vendor's own review ratings
  project-scoped, since `vendor_performance` rows already carry `project_id` directly — no CPM, no
  new data model, reusing vendors.js's own `overallRating()` averaging formula exactly (duplicated
  per this app's per-module-helpers convention).
- **Key Decisions** had the data computed (`ctx.pendingDecisions`, an existing field on the CPM
  context object) but no standalone panel — only a passing mention inside the auto-generated
  Executive Summary text. Added a dedicated panel, placed in the same order the brief's own list
  gives these items (…Resource concerns, Vendor performance, Key decisions, Required management
  actions — the existing Management Action List already covers that last one). Both retrofitted onto
  the same `.attention-list`/`.attention-item` primitive every other panel on this page already uses.

**A real, findable test assumption caught, not silently patched around**: one existing test
(`test_recovery_decision_reporting_e2e.js`) asserted "exactly one `.attention-item` row" containing
a pending decision's title anywhere on the Executive Center page — true before this gate, no longer
true now that Key Decisions intentionally shows the same pending decision the Diagnostics panel
already flags. Scoped the assertion to the Diagnostics panel specifically (what it was actually
testing), rather than loosening it — the duplication itself is intentional, correct, new behavior.

**Verified**: `node --check` on both files; full 73-file suite, 2094 checks, 0 failures — including
the one fixed test above. Real-Chromium pass with a seeded project (an overdue task, an upcoming
milestone, a high-severity risk, a vendor review with mixed ratings, a pending decision): Portfolio
card shows all three new chips correctly ("Behind Schedule," "High," "Site Handover · [date]"), both
new filters present in the toolbar; Executive Center's new Vendor Performance panel shows the
correct averaged rating, Key Decisions shows the pending item, both clickable through to their
source records. Zero console errors.

**Not done**: no change to any other module's own business logic or data shape — this gate only adds
new read-only display/filter surface to these two pages. Resource concerns, Cost position,
Commitment position, and the other Executive Center items the brief lists were already fully built
in earlier gates (see the audit above) and untouched here.

### Gate 10 — Module Consistency Pass, done, 2026-08-22

By Gate 9 the shared component vocabulary (`.attention-list`/`.attention-item`, design-token
colors, whole-row-clickable list items) was well established across the modules Gates 1–9 touched
directly, but a lot of the app's smaller registers and cross-reference rows were never revisited.
This gate is a sweep for exactly one smell: a hand-built row (text + a separate ghost "View"/"View
in Gantt"/"View Profile" button) instead of the shared `.attention-item` pattern, plus any leftover
hardcoded color literal that predates the current design tokens. Delegated a read-only Explore
audit describing the exact pattern to search for; it found 11 of the eventual 14 instances. A
follow-up `grep -rln "LINKED ACTIVITY"` I ran myself after finishing the audited batch turned up
3 more the audit had missed (`dailyLog.js`, `meetings.js`, `lessonsLearned.js` all had the identical
row pattern) — fixed identically, then a final `grep -rn "detail-item__label'>[A-Z]"` sweep across
every page file returned zero further hits.

**14 files retrofitted from row+button to `.attention-item`** (icon color `info` for plain
cross-references — "RAISED IN MEETING"/"LINKED ACTIVITY" rows in `risks.js`, `rfis.js`,
`decisionRegister.js`, `dailyLog.js`, `meetings.js`, `lessonsLearned.js`, `changeOrders.js`,
`knowledgeBase.js` — and severity-derived colors elsewhere: `documents.js`'s Revision History,
`schedule.js`'s Linked Records panel, `vendorPerformanceCentre.js`'s ranked/not-yet-reviewed
panels, `projectLookahead.js`'s item rows, `documentControlDashboard.js`'s compliance rows,
`resources.js`'s over-allocation summary). Added a new `.attention-item__icon--on_track` CSS
modifier — Vendor Performance Centre's "On Track" rating band is the first `.attention-item`
consumer with a genuinely positive severity; the four existing modifiers were all attention-worthy
by design and none fit a good outcome. Former badge label text either moved into
`.attention-item__meta` (where it carried real information, e.g. document compliance's "X
overdue") or was dropped (where the row's own micro-label already explained it, e.g. "RAISED IN
MEETING").

**Two real bugs caught along the way, not just cosmetic tidying**:
- `documents.js` line 524 fell back to `var(--border-subtle, rgba(255,255,255,0.08))` —
  `--border-subtle` was never defined anywhere in `styles.css`, so that hardcoded white rgba was
  *always* the active value, meaning the border was rendering wrong (near-invisible) in light
  theme this whole time. Replaced with the correct theme-aware `var(--divider)` token.
- `documents.js` and `schedule.js` both had stale `rgba()` warning/success tints (from before the
  current palette's Gate 2 token pass) that no longer matched `--status-at-risk`/`--status-on-track`'s
  actual RGB decomposition. Corrected to the current values.

**Verified**: `node --check` on every touched file; rebuilt; full 73-file jsdom suite run fresh
(exit code 0, zero failures) after fixing every test broken by the row→whole-row-click conversion —
mostly `findButtonByText`/`.status-badge` text-content lookups for buttons/badges that no longer
exist, re-scoped to `.attention-item--clickable` row lookups by content text or
`.attention-item__icon--<class>` presence checks (`test_activity_linking_e2e.js`,
`test_resources_e2e.js`, `test_project_lookahead_e2e.js`, `test_document_control_dashboard_e2e.js`,
`test_vendor_performance_centre_e2e.js`, `test_knowledge_base_e2e.js`,
`test_decision_register_e2e.js`, `test_lessons_learned_e2e.js`, `test_resource_control_e2e.js`,
`test_commitment_schedule_integration_e2e.js`). Real-Chromium pass with a seeded project (an
activity, a meeting, a linked risk, a vendor): Risk Register's Details panel, Project Lookahead, and
Vendor Performance Centre all render the new `.attention-item` rows correctly — colored dot, clean
row typography, whole row clickable, no leftover ghost buttons.

**Not done**: no change to any module's underlying data/business logic — this gate is markup and
stale-color cleanup only, on modules Gates 1–9 didn't already touch.

### Gate 11 — Responsive & Cross-Platform Verification Pass, done, 2026-08-22

Per the brief's own definition, "a dedicated tablet/Android testing pass across everything, not
assumed correct from desktop-only checks." Gates 1-10's own verification was real-Chromium at a
desktop viewport; this gate is the first to actually measure the redesign at narrow widths rather
than assume the existing tablet/mobile CSS infrastructure (UI/UX Overhaul Gate 8's breakpoints)
still holds after 10 gates of new components and markup.

**Method**: an automated real-Chromium pass, not spot-checking by eye. Seeded a representative
project (activities, a meeting, a high-severity risk, an RFI, a change order, a decision, a vendor,
a resource assignment, a commitment) and drove every one of the app's 27 routes at four widths —
360px (a common lower-end Android width), 390px (iPhone-class), 768px (tablet portrait), and 1023px
(the sidebar breakpoint's upper edge) — measuring `document.documentElement.scrollWidth` against
`clientWidth` after each render. A second pass clicked every visible "Details"/"Edit"/"View"/"+ Add
X" button on every route at each width and re-measured, since a collapsed list row's overflow is
often invisible until something expands.

**Two real, reproducible overflow bugs found and fixed** (both the same class of bug: a flex row of
several badges/buttons with no `flex-wrap`, wide enough to blow past the viewport once enough
items are present):
- **Commitments' list row** (`right` div: risk badge + status badge + "View Activity" + "Edit" +
  "Delete") — overflowed by 100px at 390px width. Added `flex-wrap: wrap`.
- **Meetings' Details panel quick-actions row** (6 "+ Add X" ghost buttons: Risk, Document, RFI,
  Change Order, Decision, Lesson Learned) — overflowed by 281px at 390px width once a meeting had
  enough quick actions rendered. Added `flex-wrap: wrap`.

**Two more found only at the narrower 360px Android width** (both clean at 390px, confirming the
brief's instinct that a single desktop-plus-one-phone-size check isn't enough):
- **Portfolio's project-card action row** (`.project-card__actions`: Open Workspace / Executive
  Center / Details / ⋯ menu) — 32px over at 360px. Added `flex-wrap: wrap` to the shared CSS class.
- **Executive Center's Project Health Score and Schedule Performance Score breakdown tables**
  (5-column and 4-column analytical tables with a free-text "Why" cell) — 19px over at 360px. A
  real data table doesn't fit in ~320px no matter how it wraps; scoped a horizontal-scroll
  container to the table itself (`overflow-x: auto` + a `min-width` floor) rather than letting it
  blow out the whole page — the same "always readable, never a whole-page side-scroll" principle
  UI/UX Overhaul Gate 8 already established for Schedule's Activities table.

**One flagged, investigated, and ruled out**: the deep-probe pass also flagged Change Orders' Edit
form at both 390px and 360px, but the reported overflow (`right: 468`, identical in px at both
widths — a strong tell it wasn't actually width-dependent) never reproduced under any direct,
isolated interaction — fresh page, single change order, Details-then-Edit, with or without a
source-risk link, with or without first walking all 18 prior routes the deep probe visits. Checked
for a DOM/listener leak across route navigations directly (`#page-outlet` child counts, total DOM
node counts, fixed-position element counts) across the full route sequence — all normal, no
accumulation. Treated as an artifact of the deep probe's own aggressive click-every-button-on-
every-route stress pattern (something no real user session replicates), not a shipped bug — noted
here rather than silently dropped, per this project's own documentation discipline.

**Verified**: `node --check` on every touched file; full 73-file suite, 0 failures. The full
360/390/768/1023px × 27-route overflow sweep re-run clean (zero overflow anywhere) after the fixes,
plus the deep Details/Edit/View probe re-run clean at 768px and (aside from the investigated,
non-reproducing Change Orders flag) at 360/390px. Real-Chromium visual screenshots of the nav
drawer and six key redesigned pages (Dashboard, My Work, Action Centre, Project Workspace,
Portfolio, Executive Center) at both phone and tablet widths — all render correctly, no broken
layouts, no leftover ghost content.

**Not done**: no changes to the Gate 8-era breakpoint values themselves (1279/1023/780/420px) or to
touch-target sizing (already correct, unchanged) — this gate only fixed genuine overflow bugs it
found, not a re-architecture of the responsive system.

### Gate 12 — App Icon & Branding, done, 2026-08-23

Per the brief: "a new symbol independent of the 'Aditya Abhyankar's...' full text, favicon/PWA/
Android/Windows icon prep (packaging itself stays out of scope, per the brief)." The last of the
12 gates — it ran independently of Gates 1-11, no dependency either direction.

**Inspection first**: there was no favicon or PWA manifest anywhere — `src/index.html` had no icon
links at all. The personal-name string only existed in two places: the document `<title>` and an
unused `app_name` default field in `store.js`'s initial data shape (grepped confirmed nothing in
`src/js` ever reads it — dead data, not a rendered UI string). The app's own visible chrome (the
sidebar footer) already said the generic "PROJECT CONTROL CENTER — LOCAL, OFFLINE INSTANCE," not
the personal name — so the fix was narrowly scoped to the two places that actually said otherwise.
Separately, a full native app icon *already exists* — the Mobile & Desktop Packaging initiative's
own earlier gate used a real icon Aditya supplied directly (`packaging/icons/pcc-icon-source.png`:
a white rounded-square card, a teal→blue→navy ascending-bar mark, "PCC" wordmark, "PLAN | CONTROL
| DELIVER" tagline), already fully wired into the Electron window icon and the generated Android
launcher icon set. That work is out of this gate's scope (packaging itself, per the brief) and
already satisfies "Android/Windows icon prep" — the genuine gap was specifically the **browser**-
facing pieces: favicon, apple-touch-icon, PWA manifest.

**New symbol**: rather than inventing an unrelated second mark, derived a small glyph from the
existing icon's own ascending-bar motif (dropping the wordmark/tagline, illegible at 16-32px
anyway) — same visual identity across the native app icon and the new browser favicon, not two
competing marks. Built at `src/icons/favicon.svg` (source of truth) using the app's own actual CSS
tokens (`--status-info`, `--signal-amber`, plus a matching dark navy) rather than the source PNG's
separately-chosen hex values, so the symbol is pixel-consistent with the running app's palette.

**A real scope decision, checked rather than assumed**: a full PWA manifest needs separate icon PNG
files shipped alongside `index.html` — a genuine (if small) departure from this project's "one
dependency-free file" architecture, and PWA installability itself needs HTTPS/localhost anyway
(meaningless for the primary `file://` use case). Asked directly rather than picking a side; Aditya
chose to add `manifest.json` + icon PNGs as new top-level shipped files for the case PCC is ever
served over a local server rather than double-clicked.

**What shipped**:
- `src/icons/favicon.svg` — the master symbol, source of truth.
- `generate-icons.js` (repo root, dev-only tool alongside `build.js`) — rasterizes the SVG to the
  PNG sizes PWA/Apple need via the environment's real Chromium (no new image-processing npm
  dependency added to the project). Outputs to `icons/`: `icon-192.png`, `icon-512.png`,
  `apple-touch-icon.png`. Re-run after editing the source SVG, same "edit source, then rebuild"
  discipline as `index.html` itself.
- `manifest.json` (repo root) — name/short_name/icons/theme_color/background_color/display, the
  latter two matching the app's own dark-theme default tokens.
- `src/index.html`: `<title>` changed to "Project Control Center" (no personal name); favicon
  embedded as an inline base64 SVG data URI directly in the `<head>` (keeps `index.html` itself
  fully self-contained — no new file dependency for the favicon specifically, only for
  apple-touch-icon/manifest which are inherently separate-file by spec); `apple-touch-icon` and
  `manifest` links pointing to the new root-level files; a `theme-color` meta tag.
- `src/js/store.js`: `app_name` default changed to match — no schema bump, since it's an unread
  default value, not a new field or structural change.
- `CLAUDE.md`'s own zip-packaging instructions updated to include `manifest.json`/`icons/` in every
  future handoff zip (and `generate-icons.js` added to the dev-only exclusion list alongside
  `build.js`), since this gate introduces new top-level deliverable files the standing instruction
  didn't previously know about.

**Verified**: `node --check` on every touched JS file; full 73-file suite, 0 failures.
`manifest.json` validated as well-formed JSON. Generated PNGs checked for correct alpha
transparency on the rounded-square corners (screenshotted composited over three different
background colors — dark, white, and the app's own accent blue — confirms clean, theme-agnostic
edges, not an opaque white square). Real-Chromium pass loading the built `index.html` directly:
`<title>` and all four new `<head>` links (icon/apple-touch-icon/manifest/theme-color) present and
correct, zero console errors. **Assembled and tested the actual updated handoff package** per
CLAUDE.md's own "verify the zip actually works" convention: extracted a fresh copy (`index.html`,
`README.md`, `manifest.json`, `icons/`, empty `data/`/`files/` placeholders) and opened it via
`file://` in real Chromium — boots cleanly, router works, zero errors, confirming the new files'
relative paths resolve correctly from a genuinely separate, non-dev-tree location.

**Not done**: no change to the already-shipped Electron/Android native icons (out of scope, already
correct, sourced from Aditya's own PNG); no `.ico` multi-resolution file generated (modern browsers
all support SVG favicons directly — an `.ico` fallback would only matter for legacy IE-class
browsers this app was never targeting).

**This closes the 12-gate PCC Redesign plan.** Gates 1-12 are all done, verified, merged.

## Daily-Use Audit — a SEVENTH, separate initiative from the PCC Redesign above (started
## 2026-08-23)

With the 12-gate PCC Redesign closed out, requested a full pass across the whole app and
codebase for quality-of-life issues, framed explicitly around its actual primary daily users — a
Project Manager, Project Coordinator, and Project Planner who will use this tool every day for
real work, not a one-off audit for its own sake.

**Method**: four parallel read-only investigations, each scoped to a different slice of daily use
— front-office screens (Dashboard/My Work/Action Centre/Project Workspace/Lookahead/nav), the
Planner's Schedule/Gantt/CPM/Resources world, the daily data-entry registers (Daily Log/Meetings/
RFI/Risks/Change Orders/Decisions/Documents), and cross-cutting UX + code quality (keyboard
support, delete safety, autosave clarity, validation consistency, performance, accessibility, dead
code). Each reported concrete, file:line-evidenced findings ranked by daily-use impact, explicitly
told not to re-flag anything the 12-gate redesign already fixed. Synthesized into 39 findings — 9
real bugs, 7 high-impact, 15 medium, 6 low-impact quality-of-life gaps — plus four areas explicitly
checked and confirmed already solid (validation consistency, accessibility basics, zero TODO/FIXME
debt, no meaningful code duplication). Presented as a filterable report, not started blind — a
5-phase sequencing was proposed (bugs first, then wiring up redesign infrastructure that isn't
fully connected yet, then daily-entry speed, then Planner power tools, then polish), and Aditya
chose to start with Phase 1.

### Phase 1 — the 9 real bugs, done, 2026-08-23

Every fix here is a correctness or data-safety issue the audit surfaced, not a preference — real
double-computation, real silent data loss, or real corrupted state, each fixed at its actual root
cause rather than patched around.

**1. Every navigation rendered the destination page twice.** `router.go(name)` only ever set
`location.hash`, relying on the async `hashchange` listener to render — but ~89 call sites across
every page module *also* called `render()` explicitly right after `go()`, for instant feedback
instead of waiting on the event. That meant every single click-through in the app rendered its
destination twice: once immediately from the explicit call, once again moments later when
`hashchange` actually fired. On CPM-recomputing pages like Executive Center this doubled real work
on every navigation, all day. Fixed centrally in `router.js`: `go()` now renders synchronously
itself and arms a flag so the `hashchange` event this same navigation triggers doesn't render a
second time — the ~39 call sites whose trailing `render()` call was now truly redundant had that
line mechanically removed; the other ~50 call sites that only ever called `go()` alone (previously
relying solely on the async event) now get the same instant, synchronous render for free. Manual
hash edits and real browser back/forward still go through the listener exactly as before.

**2. Critical-path data could go stale with nothing telling the planner.** Editing an activity
through the normal form, editing a relationship, importing Excel, or applying the Excel grid editor
never re-ran CPM (deliberately — recalculating on every keystroke would be its own real cost on a
large schedule) — but the Activity Detail Panel kept showing the last-calculated float/critical-path
numbers labeled "Calculated (read-only)" as if they were still current. The single most dangerous
finding in the whole audit: a planner could be looking at a critical path that no longer matched
the schedule's actual state. Fixed with a cheap fingerprint of each schedule's own CPM-relevant
input fields (duration/dates/predecessor-successor/lag), captured at the moment "Calculate
Schedule" last ran successfully and compared against the current fields wherever staleness matters
— rather than chasing down and flagging every mutation call site individually (real risk of missing
one). Surfaced two ways: the Activity Detail Panel now labels stale numbers "Calculated (out of
date)" in amber instead of "(read-only)," and the Schedule toolbar shows a "⚠ Critical path out of
date" note next to the Calculate Schedule button so a planner can tell without opening any specific
activity first. New `cpm_calculated_fingerprint` field on schedules (`schema_version` 54→55) — an
existing schedule with no recorded fingerprint correctly reads as "never calculated," not assumed
fresh.

**3. Closing an RFI/TQ directly lost its answered-date audit trail.** `date_answered` only ever got
backfilled on an explicit `open`→`answered` transition — answering something verbally and marking
it closed directly (a very normal flow) skipped that state and silently lost the field, with no way
to backfill it after the fact. Fixed: the same backfill now also fires on a direct transition to
`closed`, since closing implies it was answered too; an already-set `date_answered` is still never
overwritten.

**4. The Gantt search box lost focus on every keystroke.** Its `oninput` handler rebuilt the entire
Gantt tab (toolbar, detail panel, and the whole SVG chart via `computeLayout()`) on every character
— the Activities tab's own search had already solved this exact problem with a dedicated lighter
render path specifically to preserve focus while typing, but the Gantt search never got the same
treatment, making it effectively unusable for typing more than one character. Splitting the Gantt
tab's render the same way would mean restructuring the chart-building pipeline; instead, let the
existing full rerender happen and restore focus + caret position on the freshly-built input
afterward, via a stable id — same practical outcome (typing actually works) without touching the
chart code. Verified with real keyboard events in Chromium (typed "Foundation" character-by-character,
input stayed focused and correct throughout).

**5. A circular relationship could be created by hand with no warning.** Manually adding a
predecessor→successor pair that closed a loop (A→B→C→A) was silently accepted — only ever caught
later, silently, when "Calculate Schedule" ran, which then just drops the cyclic activities from the
result. Added a cycle check at the moment of adding the relationship (BFS over the schedule's other
existing relationships): a would-be-cyclic edge is now rejected with a clear explanation instead of
saved.

**6. Activity Duration accepted negative numbers.** No floor on the field at all, in either the
hand-entry form or the Excel import parser — a negative value saved (or imported) without warning
and corrupted CPM output downstream. Added a `min="0"` browser-level hint plus a real validation
check on the Activities form (rejects the save with a clear message), and the Excel importer now
treats a negative Duration the same as an unreadable one — a warning, left blank, not silently
imported.

**7. The "SAVED" footer label could claim data was saved before it actually was.** `store.js`'s
autosave debounces the real `localStorage` write by 250ms, but the footer updated its "SAVED · time"
label off the *synchronous* change signal that fires immediately, ahead of that write — closing the
tab inside that 250ms window meant the UI had already claimed "saved" while nothing was actually
persisted. Added a second, distinct `store.onPersisted()` signal that only fires once the real write
has actually been attempted; the footer now shows "Saving…" on the immediate change and only claims
"SAVED · time" once that write genuinely completes (or "NOT SAVED — see notification" if it failed).
Verified in real Chromium: label reads "Saving…" immediately after a store update, flips to
"SAVED · &lt;time&gt;" only after the debounce window passes.

**8. No warning before closing a tab with an unsaved form open.** Zero `beforeunload` handling
anywhere in the app — interrupting a half-filled RFI and closing the tab lost it with no prompt at
all. Rather than threading a "dirty" flag through the ~20 page modules that each maintain their own
separate editing state, added one `beforeunload` handler at the app level that checks for the
presence of a `&lt;form&gt;` element in the page outlet — every register module in this app only ever
renders a real `&lt;form&gt;` for exactly an open Add/Edit flow, confirmed across risks/rfis/changeOrders/
schedule/etc., so its mere presence is already a reliable, zero-maintenance signal. Can't know
whether any individual field was actually changed (a blank untouched form still warns), but that's
still real, new protection where there was previously none. Verified in real Chromium: no warning
with no form open, warning correctly fires with one open.

**9. Daily Log had no duplicate-entry guard.** The page's own subtitle claims "one entry per
project per day," but nothing enforced it — an accidental double-click on "+ Add Daily Log," a
near-daily action for a Coordinator, silently created two entries for the same project and date.
Added a same-project/same-date check on save: the first submit of a genuine duplicate warns instead
of saving ("already exists... click Add Log again to add another anyway"); a deliberate second
submit is treated as confirmation and goes through. Changing the project or date after the warning
resets it, so a corrected date doesn't require re-confirming a stale warning.

**Verified**: `node --check` on every touched file; full 76-file suite (73 existing + 3 new
regression test files scoped to bugs #3/#5+#6/#9, since none of Daily Log/RFI/Relationships had
dedicated test coverage before this), 0 failures. A full 27-route real-Chromium sweep plus a live
Calculate Schedule click, zero console errors throughout.

**Not done**: Phases 2-5 of the audit's own proposed sequencing (wiring up Global Project Context to
the front-office screens; keyboard shortcuts; portfolio-wide search; bulk actions/clone/field-memory
in the daily registers; Planner power tools; polish items) — all still open, to be picked up
individually as their own scoped pieces of work.

### Phase 2 — wire up Global Project Context + a first keyboard-shortcut pass, done, 2026-08-23

Both halves of this phase deliberately extend infrastructure the PCC Redesign already built (Gate 6's
shared project context, the established `.toolbar`/"+ Add X" conventions used across every register)
rather than adding anything new — exactly the scope the audit's Phase 2 proposal called for.

**Part A — Global Project Context reaches Dashboard, My Work, Action Centre, and Project Lookahead.**
These four front-office screens rendered portfolio-wide, completely ignoring `settings.active_project_id`
even though Gate 6 had already wired the shared context two places (Schedule, Project Workspace) and a
one-time seed (Portfolio, Risk/Issue Register, RFI/TQ, Change Orders) elsewhere. The daily-use gap: a
Coordinator picks "Focus: Project Alpha" from the header, then lands on Dashboard expecting to see
Alpha's numbers, and instead still sees the whole portfolio. Fixed by giving all four pages the same
live-sync mechanism — each page's `uiState` tracks `lastSyncedContextId` (the last context value it
actually rendered against, starting `undefined` so the very first render always syncs); on every render,
if the live context differs from that stored value, the page's local filter is re-synced to match and
`lastSyncedContextId` updated; if it's unchanged, any local override (e.g. an explicit "Show All
Projects" click) is left alone. This is a deliberate upgrade over the "seed once from context, then
never again" pattern used elsewhere (Portfolio/Risks/RFI/Change Orders) — caught by Playwright screenshot
during verification: a first-pass "seed-once" implementation left Dashboard showing "Portfolio-wide
health across 2 active projects" even after switching context to Alpha, because Dashboard renders
automatically at boot, often before the user has touched the context switcher, and a one-time flag never
rechecks after that. The live-sync version correctly re-scopes on the next visit to a changed context,
confirmed visually after the fix (`ctx_dashboard.png`, `ctx_myWork.png`, `ctx_actionCentre.png`,
`ctx_projectLookahead.png`). Each page's own project control also mirrors back to the shared context
two-way when changed locally, matching Schedule/Project Workspace's existing switcher behavior — so
picking a project from My Work's own dropdown updates the header and every other context-consuming page
too, not just itself. Dashboard keeps its existing 6-filter row rather than adding a 7th "Project"
dropdown (preserving the deliberate Portfolio-filter-parity decision from an earlier Tier 3 gate);
instead shows a dismissible "Focused on Alpha · Show All Projects" banner. My Work, Action Centre, and
Project Lookahead — which had no filter UI at all before this — each get a simple "Project: [dropdown]"
toolbar control.

**Part B — a first keyboard-shortcut pass.** Before this, the only keyboard handling anywhere in the
app was Escape closing the mobile nav drawer — every action was mouse-only, a real friction point for
daily heavy users. New `keyboardShortcuts.js`: `/` focuses the current page's primary search box, `n`
clicks its primary "+ Add X" button, `?` opens a help overlay listing all three (reusing the existing
`.modal-overlay`/`.modal` pattern from the file viewer, including its Escape-to-close behavior).
Deliberately generic rather than wired per-page: every register module already follows the same two
conventions — a `.toolbar` whose first plain-text input is the primary search, a button whose text
starts with "+ Add" for the primary create action — so one small heuristic covers roughly 20 page
modules for free instead of touching each individually. Guards against hijacking browser/OS shortcuts
(any Ctrl/Cmd/Alt combo is ignored), typing in a field, or firing while the mobile nav or the help
overlay itself is open. A new toolbar icon button (matching the existing focus-mode/theme icon-button
row) opens the same help overlay by mouse for discoverability.

Verified with a 14-route real-Chromium sweep (`window.PCC.router.go()` through each route, then `/`
and `n` via real `page.keyboard.press()`, checking focus and DOM state): 12 of 14 routes worked exactly
as designed. The two apparent misses turned out to be sweep-script artifacts, not app bugs, confirmed
by reading the actual page source and re-testing directly: **vendors** defaults to its "Dashboard" tab
on first landing, which has no search box or add button by design — those only exist on the "Vendor
List" tab, one click away, which is the shortcuts module's own documented no-op case, not a failure.
**documents** actually works correctly (`n` does open its "Add Document" panel, confirmed directly) —
the sweep under-reported it only because documents.js's upload panel is a plain `<div class="panel">`
rather than a native `<form>` element (its file-upload/FileReader flow doesn't need real form
submission), unlike every other register module, so the sweep's generic "did a `<form>` appear"
success check didn't recognize it.

**Verified**: full jsdom suite (new `test_global_project_context_daily_screens_e2e.js`, 8 checks
covering unfiltered baseline, first-render seeding, the live-sync fix itself, all 4 pages picking up a
live context change, local override persistence, a later context change still overriding a prior local
override, and Dashboard's "Show All Projects" clearing shared context too), plus one existing test
(`test_management_attention_e2e.js`) updated to explicitly clear context before a check that Phase 2's
own fix legitimately changed the behavior of. 0 failures across the whole suite. Real-Chromium
verification for both parts (context-sync screenshots, the 14-route shortcuts sweep).

**Not done**: Phases 3-5 of the audit's own proposed sequencing (daily-entry speed — bulk actions/
clone/field-memory; Planner power tools; polish items) — still open, pending Aditya's go-ahead.

### Phase 3 — daily-entry speed: clone, bulk actions, field memory, done, 2026-08-24

The audit's own framing: "the highest-frequency pain — duplicate-as-template, multi-select bulk
close/approve, and remembering repeated names — compounds every single day these roles use the app."
Three separate features, each targeting a different repeated-typing gap named in the 39 findings.

**Field memory.** RFI/TQ's Raised By, Change Orders' Requested By, Decision Register's Decided By, and
Lessons Learned's Identified By are plain text fields that always started blank, even though the same
PM/Coordinator name gets typed dozens of times a week. New `settings.last_used_names` (`schema_version`
55→56, keyed by a short per-field id like `"rfi_raised_by"` rather than one flat field, so each
register's own "who" field remembers independently) backs two new `store.js` functions —
`getLastUsedName(key)`/`rememberLastUsedName(key, value)` — called from each module's own plain "+ Add"
button (pre-fills from the last saved value) and its form's own save handler (records the new value,
trimmed, only when non-blank so a blank submission never clobbers a real remembered name).

**Clone ("duplicate as template").** Every form in the app started blank — a Daily Log filled in every
single day, or a near-identical RFI, meant retyping the same boilerplate from scratch each time. New
"Clone" action on Daily Log, RFI/TQ, Risk/Issue/Opportunity, Change Orders, Decision Register, and
Lessons Learned opens the Add form pre-filled with the source entry's own content fields — reusing each
module's existing `pendingPrefill` mechanism (the same one `createFromMeeting()`-style flows already use)
rather than adding a new system. Deliberately curated per module, not a blind full-object copy: workflow/
audit fields reset fresh rather than carry over — status, the actual `decision` text and `decided_by`/
`decision_date` (Decision Register requires the real decision text before a status can meaningfully move
to "decided," so a clone can't inherit an already-made call), `date_answered`/`response` (RFI), revisions,
and any `source_meeting_id`/`source_rfi_id`/`source_risk_id` link (a clone is left unlinked, not silently
attributed to the original's source). Daily Log's clone is the highest-value case named in the audit —
`log_date` resets to today so the existing duplicate-entry guard (Phase 1, bug #9) still applies normally,
and `incidents`/`photos` are deliberately never carried over, since a safety incident or a day's photos
shouldn't silently reappear on a different day's entry.

**Bulk actions.** Every register was single-record only for edit/delete/status-change — closing out a
week's worth of resolved risks or answered RFIs meant opening each row individually. Risk/Issue/
Opportunity, RFI/TQ, Change Orders, Decision Register, and Documents each gain a checkbox per row (a new
`.project-card__select`, prepended into the existing flex-row card — Documents gets its own absolutely-
positioned `.doc-register-item__select` instead, since that row's whole click area already opens the
preview pane, and a corner checkbox with `stopPropagation()` keeps that behavior intact) and a
"N selected" bulk-action bar above the list once at least one row is checked. Actions are register-
appropriate rather than one generic "change status" dropdown: Risk/RFI get Close Selected, Change Orders
get Approve Selected/Reject Selected (matching the audit's own "bulk close/approve" wording), Decision
Register gets Defer Selected only (deliberately not "Mark as Decided" — same reasoning as Clone above,
a bulk action across dissimilar entries can't supply the required decision text), and every one of the
five gets Delete Selected. Bulk close/approve/reject replicate the exact same audit-trail backfill the
single-entry submit handlers already do (RFI's `date_answered`, Change Orders' `date_decided`, both from
Phase 1/pre-existing logic) rather than a naive status overwrite. Documents' bulk delete replicates the
single-entry Delete button's own behavior exactly — an entire revision history (every row sharing
`document_group_id`), not just the latest row, plus the matching `project.attachments` and blobStore
cleanup — so a bulk delete never orphans older revisions the way a naive "delete just this row" would.

**Verified**: full jsdom suite (2117 checks, 0 failures) — one existing test
(`test_uiux_gate6_risk_register_e2e.js`) updated for the new "Clone" menu item risks.js's card menu
gained, one new migration check plus a brand-new-install default/round-trip check added to
`test_store_schema_v54_migration.js` for the v55→v56 bump. Real-Chromium click-through of every new flow
across all affected modules: field memory prefilling on a second "+ Add," Clone opening pre-filled and
correctly excluding workflow fields, the bulk bar appearing/disappearing with selection count, bulk
close/approve/reject/defer/delete each confirmed against the actual stored data afterward, zero console
errors throughout.

**Not done**: Phases 4-5 of the audit's own proposed sequencing (Planner power tools — bulk date-shift,
copy-activity, WBS indent/outdent, Activities grid virtualization; polish — clickable KPI tiles, sorted
project pickers, pinned projects) — still open, pending Aditya's go-ahead.

### Phase 4 — Planner power tools + two of Aditya's own requests, done, 2026-08-24

The audit's own Phase 4 proposal ("bulk date-shift, copy-activity, WBS indent/outdent, and virtualizing
the Activities grid") plus two requests Aditya added when kicking this phase off: inline editing on the
Activities grid, and a configurable day-window per report section.

**1. Inline edit on the Activities grid (Aditya's request).** Status, Start, Finish, and % Complete
previously meant opening the full Edit form for even a one-field bump — a real daily-use gap for the
highest-frequency fields a planner touches. Clicking any of these four cells now swaps it for a real
input in place: a `<select>` for Status, `<input type="date">` for Start/Finish, `<input type="number">`
(clamped 0–100) for % Complete. Commits on blur/Enter/change; Escape cancels without saving. Every other
field (name, duration, WBS, discipline, vendor, notes, etc.) still goes through the Edit form exactly as
before — this is purely a faster path for the four fields named, not a redesign of the form itself.

**2. Per-section report day-window (Aditya's request).** The Project Status Report's Daily Log, Meetings,
and Documents sections always showed every entry, capped only by a fixed "top N" slice — no way to scope
a report to, say, the last two weeks. Each of these three sections now gets its own independent "last N
days" selector (All Time/7/14/30/60/90), reading that section's own date field (`log_date`/`meeting_date`/
`uploaded_at`) — genuinely independent, not one global report-wide date range, since a report's Daily Log
window and its Documents window rarely mean the same thing. Defaults to All Time, so an existing report's
output is byte-for-byte unchanged until a window is actually picked; the printed section heading shows the
active window (e.g. "Daily Log (last 30 days)") so the reader knows what range was applied.

**3. Bulk date-shift.** "Shifting dates for a group of activities, a standard daily scheduling operation,
meant editing each one individually." The Activities grid gains per-row checkboxes (a new select column
placed right after the frozen Activity-name column, not before it — the frozen-first-col CSS targets
whichever column is literally first, so a checkbox prepended ahead of Activity would itself become the
frozen one) and a "N selected" bulk-action bar with a days input. Shifts `planned_start`/`planned_finish`
always, and `actual_start`/`actual_finish` only when already set, reusing the schedule module's own
existing `addDaysIso()` date-math helper.

**4. Copy-activity.** A new "Clone" item in the row's "⋯" menu (alongside the existing Edit/Delete),
reusing the exact `pendingPrefill` pattern the Phase 3 registers already established: opens the Add
Activity form pre-filled with the source's content fields (WBS, type, duration, discipline, contractor,
responsible person, constraint, vendor, notes). Status/progress/actual dates/planned dates and every
CPM-calculated field reset fresh — a copy is a new, not-yet-scheduled activity, not a snapshot of where
the original currently stands.

**5. WBS indent/outdent.** Until now, changing where a WBS item sits in the hierarchy meant opening Edit
and re-picking Parent WBS from a dropdown. New per-row "→ Indent"/"← Outdent" buttons: Indent nests an
item under its own previous sibling (found by code order within the same parent — not the flattened
display order, which stays correct regardless of how the level+code sort happens to interleave unrelated
branches); Outdent promotes it to its current parent's own parent. Both cascade the derived `level` field
(never user-entered, always walked from the parent chain — same rule the Edit form's own submit handler
already followed) through the entire moved subtree, not just the row that was clicked, so indenting or
outdenting a branch with children doesn't leave their indentation stale.

**6. Activities grid virtualization.** Real 1000+ activity schedules meant every full rerender — every
search keystroke, sort click, filter change — built a thousand-plus `<tr>` elements at once. Above a
150-activity threshold, the grid now renders only the rows inside the current scroll viewport (plus a
buffer), with spacer rows preserving correct scrollbar proportions — reusing `scheduleGanttLayout.js`'s
own `visibleRowRange()` windowing primitive rather than inventing a second virtualization scheme (the
same function the Gantt chart's own virtualization, from an earlier "final polish" gate, already proved
out). Below the threshold, a schedule renders exactly as it always has — unbounded height, every row in
the DOM — so a typical schedule's behavior and every pre-existing test are unaffected.

**Verified**: full jsdom suite (2117 checks, 0 failures) — `test_uiux_gate7_data_grid_e2e.js` and
`test_uiux_gate8_tablet_mobile_e2e.js` updated for the new "Clone" item the Activities grid's row menu
gained (desktop table and mobile card both share the same menu-building function), same pattern Phase 3
hit on risks.js's card menu. Real-Chromium click-through of all six features: inline edit committing to
the actual stored activity, the report day-window filtering entries and updating the section heading,
bulk date-shift moving both planned dates by the entered offset, Clone opening pre-filled with status
correctly reset, indent/outdent both updating `parent_wbs_id` and `level` correctly, and the virtualized
grid (seeded with 300 activities) confirmed capping its rendered `<tr>` count instead of building all 301.
Zero console errors throughout.

**Not done**: Phase 5 of the audit's own proposed sequencing (polish — clickable KPI tiles, sorted project
pickers, pinned projects) — still open, pending Aditya's go-ahead.

### Phase 5 — mobile header alignment fix + polish, done, 2026-08-24

Aditya kicked this phase off with two screenshots from the phone app showing the page title overlapping
the first header icon, on both Dashboard and My Work, and asked to check every other tab for the same
issue. The audit's own Phase 5 proposal (clickable KPI tiles, sorted project pickers, pinned projects)
followed.

**Mobile header title/icon overlap.** Reproduced exactly in real Chromium at a 390px viewport: the page
title rendered at its full natural width (e.g. "Dashboard" at ~71px) regardless of how little room
`.title-block__cell--grow` actually had left once the hamburger button and six action icons claimed their
share of a 390px screen — visually bleeding into the Export icon immediately to its right. Root cause:
`.title-block__value` set `white-space: nowrap; overflow: hidden; text-overflow: ellipsis` on a bare
`<span>` — an inline element with no box of its own for those properties to actually clip against, so they
silently did nothing. Fixed with `display: block; max-width: 100%`, giving the flex parent something real
to shrink. Because the shell header is one component built once for the whole app (not rebuilt per route —
confirmed by inspecting `mount()`/the route-change handler, which only ever updates the title's `textContent`
in place), this single CSS fix covers every tab automatically, verified by reproducing the DOM geometry bug
directly (bounding-rect measurements, not just a screenshot) and confirming zero overlap afterward across
five routes spanning short titles ("Dashboard", "Settings") through long ones ("Vendor Performance Centre",
"Delay & Recovery Dashboard"). With the clipping bug alone fixed, "Dashboard" truncated to "D." — technically
no longer overlapping anything, but not a real fix for the most commonly viewed page's own title. Also hid
the Keyboard Shortcuts icon at mobile width (there's no physical keyboard on a touchscreen device for it to
have anything to do), freeing just enough width for short titles to render close to their full text
("Dashb…" instead of "D.") without touching any other icon's availability or behavior.

**Clickable KPI tiles.** The exact audit finding: "Dashboard's own KPI tiles aren't clickable — inconsistent
with the Portfolio Exceptions panel directly below it, which uses near-identical chips that ARE clickable —
trains the wrong expectation on the very first screen a user sees." Converted each `.kpi-card` from a static
`<div>` into a real `<button>` (a new `.kpi-card--link` class resets the button-specific defaults a `<div>`
never had — background/border/padding/radius/hover all still come from the existing `.kpi-card` rule
unchanged) that navigates on click: Active Projects/On Track/At Risk/Critical land on Portfolio pre-filtered
to the matching status via a new `portfolio.filterByStatus()` (same "set uiState, then `router.go()`"
convention `portfolio.viewProject()` and every register's own `filterByProject()` already use); Overdue
Docs/Due Soon land on Document Control Dashboard, which is already portfolio-wide with no per-status filter
of its own to set.

**Sorted project pickers.** The exact finding: "Project context selector isn't alphabetically sorted —
iterates the store in raw insertion order. For a Planner running a real multi-project portfolio, picking the
right project from an unsorted list every time is real daily friction." `layout.js`'s
`populateProjectContextSelect()` (the shell header's own project switcher) now sorts case-insensitively by
name before building its `<option>`s.

**Pinned projects.** The exact finding: "No pinning/favoriting for the 2-3 projects someone actually works
in — only a single last-selected project persists." New `settings.pinned_project_ids` (`schema_version`
56→57, an ordered array — newly-pinned goes to the front, not alphabetical, so the one just pinned is where
a planner expects to find it), backed by three new `projectContext.js` functions —
`getPinnedIds()`/`isPinned()`/`togglePin()` — re-validated against live, non-archived projects on every read,
same "don't trust a stale id" rule `get()` already follows for `active_project_id` (archiving or deleting a
pinned project just quietly drops it from the pinned list, no broken entry to clean up). A new "Pin"/"Unpin"
item in Portfolio's card "⋯" menu (alongside the existing Edit/Archive) toggles it; the header's project
selector now shows pinned projects first, under a native `<optgroup label="Pinned">`, with the remaining
projects (alphabetically sorted, per the fix above) underneath.

**Verified**: full jsdom suite (2119 checks, 0 failures — two new checks added to
`test_store_schema_v54_migration.js` for the v56→v57 migration and a brand-new-install
default/round-trip check covering `getPinnedIds()`/`isPinned()`/`togglePin()` including the
archived-project-drops-off-silently behavior). Real-Chromium verification: the header overlap fix confirmed
via direct DOM bounding-rect measurement (not just visual inspection) across five routes; KPI tile clicks
landing on the correct pre-filtered Portfolio/Document Control Dashboard view; the project selector's
alphabetical order; and a full pin → appears in the header's Pinned optgroup → persists in
`settings.pinned_project_ids` round trip. Zero console errors throughout.

**Not done**: nothing — this closes out all five phases of the Daily-Use Audit's own proposed sequencing.
Any further work is a fresh ask, not a continuation of this initiative.

## Company/Client/Project Management — an EIGHTH, separate initiative from the Daily-Use
## Audit above (started 2026-08-25)

**Why**: PCC had exactly one "company" concept — `settings.company_name`, a single free-text field used
purely for the report letterhead (Aditya's own firm name) — and Company/Client were plain free-text
strings on each project (`project.client`, `project.company`), never independent records. That worked for
a single ongoing engagement but not for PCC's other stated purpose: a lifetime professional portfolio
across multiple employers/companies, each with their own clients and projects, some still active, most
historical. Two projects both named "Ashoka" for two different Company/Client pairs would have silently
looked unrelated (nothing tied them together) or, worse, been assumed to be the same thing if a filter
ever matched on the text alone. Requested as a full architecture spec (Company → Client → Project as
independent master-data entities with stable ids, cascading relationships, relationship history, and a
global working context) rather than "just add two more text filters" — treated as a real Gate, not a
UI-only patch, per the spec's own explicit instruction not to simplify it into three ordinary dropdowns.

**What was decided, before building**:
- **Companies and Clients are independent master-data arrays** (`data.companies`, `data.clients`), not
  fields embedded in a project — same "own array, own `newX()` factory, archived not deleted" pattern
  every other register in this app already follows (Portfolio's own projects, Vendor Master, Document
  Types). A **Client is exclusive to exactly one Company** via `client.company_id` — "PepsiCo" under FABS
  and "PepsiCo" under ABC Engineering are deliberately two separate Client records, never merged on name.
- **Projects link by id, not name**: `project.company_id`/`project.client_id` are the real relationship;
  the pre-existing `project.client`/`project.company` free-text fields stay on the record purely as
  synced display labels (every existing page that reads them — Reports, Executive Center, Project
  Workspace, Dashboard/Portfolio's client filter — needed zero changes), kept in sync by Portfolio's own
  save handler, never hand-edited once a Company/Client is linked.
- **Relationship history, not a shortcut**: reassigning a project's Company/Client (e.g. "FABS → PepsiCo"
  becomes "ABC Engineering → PepsiCo" later) appends the PRIOR `{company_id, client_id, company_name,
  client_name, changed_at}` onto the project's own `relationship_history` array before overwriting —
  never on the initial assignment from blank, only on a genuine later change. A per-project array was
  judged an "appropriate relationship/history model" for this app's scale rather than a shortcut, per the
  spec's own instruction to avoid shortcuts if history got architecturally complex — it didn't, so a
  lightweight append-only log on the project record itself was enough.
- **Global context, one true source, extended not duplicated**: Redesign Gate 6 already established
  `projectContext.js` as the single shared "which project" state backing every project-scoped page.
  Rather than bolt on a second, separate Company/Client filter live only on Dashboard, `projectContext.js`
  was extended with `getCompany()`/`getClient()`/`setCompany()`/`setClient()` cascading on top of the
  existing `get()`/`set()` — and critically, `set(projectId)` (already called from ~30 existing project
  pickers across every page) now also syncs Company/Client to match automatically, so none of those
  existing call sites needed to learn Company/Client exist at all.
- **"Remember Last Context" via `settings.company_context_memory`**: keyed by company id, remembers the
  last Client+Project used under that company (spec point 9's own worked example — FABS → PepsiCo →
  Ashoka, switch away, come back to FABS, land on PepsiCo → Ashoka again) — re-validated on every read
  the same way `active_project_id`/`pinned_project_ids` already are, so an archived/deleted Client or
  Project just quietly drops off rather than restoring a broken reference.

**What was built**:
- **`store.js` (schema v58)**: `companies`/`clients` arrays, `newCompany()`/`newClient()`, three new
  `project` fields (`company_id`, `client_id`, `relationship_history`), three new `settings` fields
  (`active_company_id`, `active_client_id`, `company_context_memory`). Migration promotes every existing
  project's free-text `client`/`company` into deduplicated Company/Client records — same (company text,
  client text) pair collapses to one shared record; the same client text under two different company
  texts correctly becomes two separate Client records, proving out the spec's own FABS/PepsiCo vs ABC
  Engineering/PepsiCo example. A project with blank company/client text is left unlinked rather than
  invented a placeholder company for it.
- **`projectContext.js`**: cascading `getCompany()/getClient()/setCompany()/setClient()` alongside the
  existing `get()/set()`, plus `activeCompanies()/clientsForCompany()/projectsForCompanyClient()` — all
  "active only, re-validate on every read" like `getPinnedIds()` already was. `setCompany()` deliberately
  does NOT arbitrarily pick a Client when the company has several (spec point 7) — it only restores a
  remembered one, otherwise leaves Client/Project unselected.
- **New page, Companies & Clients (`organizations.js`)**: browse the full Company → Client → Project
  hierarchy, add/edit/archive Companies and Clients (archive-only, same as every other register — there's
  no delete action at all, which is also how "prevent deleting a company/client with dependent records"
  is satisfied: the action doesn't exist). Each Client card's "+ New Project" hands off to Portfolio's own
  Add Project form with Company/Client pre-selected — the spec's "Relationship-Based Creation" flow — via
  a one-shot transient `window.PCC.pendingProjectPrefill` global, consumed exactly once so a later
  unrelated "+ Add Project" click never inherits a stale prefill. A "Projects Without a Company Assigned"
  section surfaces orphaned/unlinked projects for visibility (read-only; assigning one still happens on
  Portfolio's own Edit form).
- **Portfolio's Add/Edit Project form**: the old plain-text Client/Company inputs are replaced by two
  cascading `<select>`s (Client's options always scoped to the chosen Company) with an inline "+ Add New
  Company…"/"+ Add New Client…" affordance on each — creating the master record the moment a project
  needs one, without leaving the form (the other direction of "Relationship-Based Creation"). Saving syncs
  the legacy `client`/`company` text fields and records `relationship_history` on an actual change.
- **Global context selector, both required places**: the shell header's persistent single Project
  `<select>` (Gate 6) is now a compact three-level Company/Client/Project cascade, still hidden on mobile
  the same deliberate way every non-growing title-block cell already was. Dashboard gets its own bigger,
  always-reachable copy of the exact same cascade (spec's own "prominent global context selector"
  requirement) — this is the one guaranteed reachable at every screen size, since the header's copy isn't
  on phones. Both are the literal same shared state (`projectContext.js`), not two independent filters —
  changing either updates the other instantly.

**Verified**: full jsdom suite (79 files) plus two new dedicated test files — a standalone store/
projectContext test (16 checks: migration dedup/non-merge behavior, cascading get/set, remember-last-
context, archived-drops-from-active-but-data-intact) and a DOM-level e2e test (6 checks: Portfolio's
inline Company/Client creation end-to-end, a relationship change correctly recording history, the
Organizations page's browse/archive/handoff flows, and the header/Dashboard switchers cascading and
staying in sync with each other). One real bug caught by the e2e test during development, not by
inspection: `buildContextSwitcherGroup()`'s initial population looked its own just-created `<select>`
elements up via `document.getElementById()` before they were attached to the document (fine for the
shell header, which happens to get re-populated by the first subsequent data change anyway since it's
built once and never torn down — but permanently empty for Dashboard's copy, rebuilt fresh on every
render and never mutated afterward unless something else changed first). Fixed by populating directly
from the element references already in hand, not a DOM lookup.

**Not done / deliberately deferred**: no bespoke "prominent" visual styling for Dashboard's switcher
beyond wrapping the shared compact cascade in its own labeled panel — reusing the header's exact select
styling for visual consistency was judged more valuable than a separate large-select treatment, given the
panel wrapper already satisfies "prominent" (its own heading, always at the top of Dashboard, never
hidden on mobile). Portfolio's own Client/Country/etc. filter row is unchanged (still filters by the
`client`/`company` text fields it always has) — same fields, now sourced from linked master data instead
of hand-typed text, so no filter behavior actually changed.

## Schedule Excel Import — Manual Column Mapping (a NINTH, separate initiative, started
## 2026-08-25, immediately after Company/Client/Project Management above)

**Why**: Schedule's Excel import (`scheduleImportService.js`) has always matched uploaded column headers
against a fixed `HEADER_MAP` of recognized names/aliases ("Activity ID", "Task Name", "Planned Start",
...). A column whose header didn't match anything in that list was silently dropped — not imported blank
with a warning like a bad date cell, just invisible, with only a summary line ("Column header(s) not
recognized and ignored: ...") telling the user something didn't make it in. For a file whose own naming
convention doesn't happen to match PCC's (a different PM tool's export, a client-mandated template, a
non-English header), that meant renaming columns in the source file and re-uploading — repeatedly, by
trial and error — or accepting the data loss. Requested directly: let the user manually tell PCC which
uploaded column is which PCC field when the automatic match fails, rather than only auto-detect-or-lose.

**What was decided**: only add friction where it's actually needed — a file whose headers already match
(the common case, every existing test file, every well-formed export) goes straight to the existing
review step exactly as before, zero behavior change. Only when at least one non-blank header fails to
auto-match does a new **Column Mapping** step appear between "pick a file" and "review," pre-filled with
whatever the automatic detection DID recognize (so the user only has to fix what didn't match, not
re-map every column from scratch) — same "guess first, let a human confirm/correct" pattern this app
already uses nowhere else, adapted fresh. A "→ Ignore this column —" option lets a column be deliberately
excluded (distinct from being auto-dropped without anyone choosing that). Each PCC field can only be
sourced from one uploaded column — mapping two columns to "Activity Name," say, is caught immediately
with a clear message and blocks continuing, rather than one silently overwriting the other row-by-row.

**What was built**:
- **`scheduleImportService.js`**: `parseRows(headers, rows, columnMapping)` — a new, optional third
  argument. When given, it's `{ [headerIndex]: canonicalKey | "" }` and fully replaces the automatic
  `HEADER_MAP` lookup for that parse (every column's fate was already decided by the user); when omitted,
  behavior is byte-for-byte identical to before this feature existed — every existing caller (the in-app
  Excel grid editor's own review step) needed zero changes. New `autoDetectColumnMapping(headers)` export
  exposes the same guess-lookup `parseRows()` always did internally, now available to the UI to pre-fill
  its pickers.
- **`schedule.js`'s Import Excel flow**: a new `importStep === "mapping"` screen (between `"pick"` and the
  existing `"reviewing"`) — a table of every uploaded column (header text, a sample value from the data so
  a blank/cryptic header can still be identified, and a `<select>` of PCC target fields pre-selected from
  the auto-detected guess). Required fields (Activity ID, Activity Name) are marked `*` in the picker and
  a warning appears if neither is mapped yet; a duplicate-target selection disables "Continue" until
  resolved. "Continue" re-runs `parseRows()` with the confirmed mapping and lands on the same review step
  the auto-detected path already used — from there on, the two paths are identical.

**Verified**: full jsdom suite (81 files, 0 failures) — 4 new checks in `test_schedule_import_service.js`
covering `autoDetectColumnMapping()`, an explicit mapping producing correctly-mapped activities, the
"unrecognized header" warning correctly suppressed under manual mapping (a deliberate choice isn't the
same failure as an accidental miss), and the original two-argument call still behaving exactly as before.
A new DOM-level e2e test (`test_schedule_import_column_mapping_e2e.js`, 5 checks) drives the real flow
through the actual bundled `index.html` — building a real `.xlsx` in-memory via the app's own bundled
SheetJS and delivering it through the real `<input type="file">` (jsdom supports `File`/`FileReader`/
`readAsArrayBuffer` natively, no stub needed) — confirming: a matching-header file skips the mapping step
entirely; a mismatched-header file opens it, pre-filled and showing sample values; manually mapping and
continuing produces a correctly-imported activity with the right field values; and a duplicate-target
mapping is blocked with a clear message, then re-enables once fixed.

**Not done / deliberately deferred**: no "save this mapping as a template for next time" — every
CLAUDE.md-documented convention that already exists for a recurring choice (e.g. `last_used_names`) was
judged out of scope for this ask specifically; worth a fresh ask if repeated re-mapping of the same
non-standard source format becomes a real recurring friction point. The in-app Excel grid editor (Gate 12)
is unaffected — its own headers are always the canonical PCC labels it generated itself, so a mapping step
there would have nothing to resolve.

## Planning & Scheduling-Centric Delay Management — a TENTH, separate initiative, started
## 2026-08-25 immediately after Schedule Excel Import Manual Column Mapping above

**Why**: requested as a full architecture spec (not "add a delay register") explicitly warning against
building a second, generic CRUD delay tracker disconnected from the Schedule — the Schedule must stay
the one source of truth for dates/float/criticality/forecast, with Delays as a management LAYER that
references it, never a second calculation engine or a duplicated copy of activity data. The spec mandated
its own INSPECT → DESIGN → IMPLEMENT → BUILD → TEST → REGRESSION-TEST → NEXT-GATE method, gated A through
H, explicitly instructing not to implement everything in one pass.

**Inspection findings** (before any code changed): PCC already had `delay_records`/`recovery_actions`
(Gates 23-24, Tier F) — but exactly the "generic CRUD register" the spec warns against: one delay per one
activity (no multi-activity events), no status lifecycle, no historical snapshot, no live schedule-derived
impact summary, `delay_cause` as the only classification. `scheduleCpmEngine.js` already calculates and
caches `total_float`/`early_finish`/etc. directly onto `data.activities` every time "Calculate Schedule"
runs (see `runCalculation()` in `schedule.js`) — exactly the "existing engine" the spec insists on reusing,
never duplicating.

**Gates A (Delay Data Foundation) + B (Schedule Integration) — done, together** (tightly coupled in
practice, per the spec's own note that B is "the most important gate"):
- **`store.js` (schema v59)**: every existing `delay_records`/`recovery_actions` field kept byte-for-byte
  (`delay_cause`, `delay_days`, `is_excusable`, `responsible_party`, `estimated_recovery_days`, ... — the
  existing Gate 23/24 Activity Detail Panel form and its tests depend on these exact names) — extended
  additively with `status` (open/investigating/mitigation_in_progress/recovery_in_progress/recovered/
  closed), a richer `delay_category` (21 operational categories, spec's own list) kept deliberately
  separate from `delay_cause` (the existing coarser contractual-excusability bucket the dashboard already
  charts by), `responsibility_classification` (Client/Consultant/Main Contractor/.../Unconfirmed — never
  conflated with contractual liability, per the spec's own explicit instruction), `immediate_cause`/
  `underlying_cause` (cause structure), `actual_impact_days`, cross-links to Risk/Issue/RFI/Daily
  Log/Meeting/Vendor/Change Order (plain optional ids, matching Gate 10's existing single-link convention
  — never a duplicated copy of the linked record), and an auto-appended `status_history` timeline. New
  `delay_activity_links` join array (`newDelayActivityLink()`) is the "one Delay, many Activities"
  mechanism (spec point 9) — holds ONLY the frozen historical snapshot (`original_planned_start/finish`,
  `original_total_float`) captured once at link creation; every current/forecast value is read live from
  `data.activities`, never copied. `recovery_actions` gained `delay_id` (nullable — links a specific
  action to a specific Delay) and `actual_recovery_days`. Migration backfills every new field and
  reconstructs a best-effort `delay_activity_links` row for each pre-existing delay's own `activity_id`
  (from CURRENT activity state, honestly — there's no way to recover what the schedule showed back when
  an old delay was first identified; every delay created from this gate forward gets a real point-in-time
  snapshot).
- **New `delayImpactEngine.js`**: explicitly NOT a second schedule engine — every "current" value is read
  straight off `data.activities`' own cached `total_float`/`early_finish` (never recalculated); the same
  simple critical/near-critical threshold rule `scheduleCpmEngine.js` itself applies is reapplied to that
  cached number, not duplicated logic. `computeProjectFinishImpact()` — the one function needing an actual
  project-finish recalculation — calls the REAL `scheduleCpmEngine.calculateSchedule()` fresh and
  read-only, the exact same way `schedule.js`'s existing What-If Sandbox already does for on-demand
  comparisons, never writing back to any record. `computeDelayImpact()` deliberately never returns a
  project-level figure itself (spec's own "Delay Days != Project Delay Days" rule, section 11) — that's
  only ever `computeProjectFinishImpact()`'s own explicit, separate call.
- **`schedule.js`'s Activity Detail Panel**: the Delay Record form gained Status/Category/Responsibility/
  Immediate & Underlying Cause fields (existing fields relabeled only where genuinely clearer — "Delay
  Days" reads "Estimated Impact (days)" now, same field, same id); a live **Schedule Impact** summary per
  delay (current/forecast finish, float consumed, criticality — all read from
  `delayImpactEngine.computeDelayImpact()`, shown as "Schedule Impact Not Yet Assessed" when nothing's
  linked yet, per spec section 5); a **"+ Link Another Activity"** picker (spec point 9 — one physical
  event, several affected activities, never duplicate delays); status changes auto-append to
  `status_history`. Recovery Actions gained a "Responds to Delay" picker and an Actual Recovery (days)
  field. Removing a Delay cleans up its links and un-links (never deletes) any Recovery Action that
  pointed to it.

**Verified**: full jsdom suite (83 files, 0 failures) — every pre-existing delay/recovery test
(`test_advanced_delay_analysis_e2e.js`, `test_recovery_actions_e2e.js`, `test_delay_recovery_dashboard_e2e.js`,
`test_integrated_project_controls_e2e.js`, `test_recovery_decision_reporting_e2e.js`,
`test_recovery_mitigation_planning_e2e.js`) still passes unchanged, confirming the extension stayed fully
additive. Two new dedicated test files: `test_delay_impact_engine.js` (16 checks) directly mirrors the
spec's own seven numbered test scenarios (section 41) — TEST 1 (float absorbs delay), TEST 2 (delay
consumes all float → critical), TEST 4 (one Delay, three Activities, each keeping its own state), TEST 5
(a non-critical delay is never reported as a project delay), TEST 6 (project finish impact, using the
REAL CPM engine — not hand-predicted numbers), and TEST 7 (a later schedule change moves the current
values but never touches the frozen historical snapshot) all pass against real, calculated CPM output,
not mocked math. `test_delay_management_gate_ab_e2e.js` (9 checks) drives the real Activity Detail Panel
UI end-to-end: creating an enriched Delay Record, the live Schedule Impact summary, multi-activity
linking, the auto-timeline on status change, Recovery Action ↔ Delay linking, and cleanup on delete.

**Not done — Gates C through H, per the spec's own explicit "do not implement everything in one change"
instruction**: C (Float & Impact UI surfacing beyond the Activity Detail Panel — e.g. a criticality
legend/threshold explainer), D (a dedicated Recovery Forecast progression display — Original → Delay
Forecast → Recovery Forecast → Latest Forecast → Actual, currently only the raw fields exist, not the
narrative view), E (Risk/Issue/RFI/Daily Log/Meeting/Vendor/Change cross-linking UI — the store fields
exist from Gate A but nothing yet lets a user actually pick a Risk/RFI/etc. from the Delay form), F
(Planner Action Centre surfacing), G (Dashboard/Lookahead/Executive Center integration), H (portfolio-wide
analytics beyond the existing `delayRecoveryDashboard.js` rollup). Each is real, separately-scoped
follow-on work — not started, not stubbed.

## Planning & Scheduling-Centric Delay Management — Gate C (Float & Impact), 2026-08-25

**What Gate C added on top of Gates A/B**: `delayImpactEngine.js`'s own `computeDelayImpact()`/
`computeProjectFinishImpact()` (built in Gate B) already produced everything Gate C needed — this gate was
mostly about actually SURFACING it clearly, plus one real data-model gap inspection caught: `newDelayRecord()`
has had a `milestone_activity_id` field since Gate A, but nothing ever let a user actually set it. Fixed:

- **Milestone picker**: the Delay Record form gained an "Affected Milestone" select (activities with
  `activity_type: "milestone"` on the same schedule). Selecting one auto-creates its own
  `delay_activity_links` snapshot on save — a milestone IS an activity, so it gets the exact same
  "frozen historical snapshot, live current values" treatment every other linked activity already does,
  not a special case.
- **Impact Summary redesign** (`renderDelayScheduleImpact()`, replacing Gate B's flatter version):
  distinct labeled rows for the four levels the spec insists must never be conflated (point 11, "Delay
  Days != Project Delay Days") — **Activity Impact** (the worst-affected linked activity's own finish
  slippage), **Float** (Original → Current, Consumed), **Milestone Impact** ("None" when nothing's
  linked, else the milestone's own name and slippage), and **Project Finish Impact**. The last one is
  the real payoff of Gate B's engine design: it's `"No current impact"` whenever nothing linked is
  currently critical (a non-critical delay is absorbed by float by definition and literally cannot move
  the project finish — recalculating would just waste a CPM pass for a guaranteed-zero answer) and only
  actually invokes `computeProjectFinishImpact()` — the real `scheduleCpmEngine.calculateSchedule()`,
  read-only, same as the existing What-If Sandbox — when a linked activity IS critical. A derived one-word
  **Status** (ON TRACK / AT RISK / CRITICAL / MILESTONE AT RISK / PROJECT IMPACT) closes the summary, per
  spec point 15's own "the planner should be able to understand in seconds" bar — project impact always
  outranks a merely-critical activity with no measured consequence yet, milestone impact outranks plain
  criticality, and "not assessed" is shown honestly rather than guessing when the schedule's never been
  calculated. Per-activity detail (Gate B's own contribution, spec point 10) stays underneath, unchanged.
- No CPM logic was touched, per the spec's own explicit instruction for this gate — every number here is
  either read straight off an activity's already-cached `total_float`/`early_finish`, or comes from a
  fresh, read-only, unmodified call to the existing `calculateSchedule()`.

**Verified**: full jsdom suite (85 files, 0 failures). A new `test_delay_gate_c_impact_e2e.js` (6 checks)
seeds a fully critical two-activity chain feeding a milestone, confirms the milestone picker offers
milestone-type activities by name and auto-links one on save, confirms Project Finish Impact reads "No
current impact" before any schedule change despite the activity already being critical, then grows the
critical activity's duration by 5 days and recalculates — confirming BOTH the milestone slippage and the
Project Finish Impact move by the same 5 days, read from the real engine, not predicted. Gate A/B's own
test file was updated for the new Impact Summary wording (its assertions checked the old flatter output's
literal text) — no behavior it originally verified was weakened, only the display format changed.

**Not done — Gates D through H remain deliberately unstarted**, same reasoning as after Gates A/B: each is
real, separately-scoped follow-on work (Mitigation & Recovery's own Forecast progression narrative,
Risk/Issue/RFI/Daily Log/Meeting/Vendor/Change linking UI, Planner Action Centre, Dashboard/Lookahead/
Executive Center integration, portfolio-wide analytics).

## Planning & Scheduling-Centric Delay Management — Gate D (Mitigation & Recovery), 2026-08-25

**What Gate D added**: Recovery Actions (Gate 24) already had almost every field spec point 18 lists
(Owner, Target Date, Expected/Actual Recovery Days, Status), and the Delay Timeline mechanism
(`status_history`, auto-appended) already existed from Gate A — but two real gaps: Mitigation (spec point
17) had no home at all, and nothing displayed the timeline or the Recovery Forecast progression spec point
19 describes anywhere.

- **`store.js` (schema v60)**: `recovery_actions` gained `mitigation_type` (the spec's own 12-item list —
  Resequence Work, Add Resources, Additional Shift, Overtime, ... — verbatim) and `comments` (distinct
  from the existing `description`, which stays the short action label/title matching the spec's own
  examples like "Additional shift"). Deliberately a field ON a Recovery Action, not a second parallel
  register — the spec's own worked Mitigation examples already read exactly like Recovery Action titles.
- **`delayImpactEngine.js`**: new `computeRecoveryForecast()` — Original Finish → Delay Forecast →
  Recovery Forecast → Latest Forecast → Actual Finish (spec point 19), anchored on the delay's own primary
  activity. Delay Forecast = the frozen Original Finish snapshot + the delay's own `delay_days` (the
  original estimate, never touched by later events); Recovery Forecast = Delay Forecast minus the sum of
  `estimated_recovery_days` across the delay's still-open/in-progress Recovery Actions (a cancelled or
  already-completed action doesn't count — completed's effect is already in the Schedule's own live
  numbers, not double-counted); Latest Forecast is read straight off the activity's own live
  `early_finish`/`planned_finish`; Actual Finish prefers the Schedule's own `actual_finish` when the
  activity is genuinely marked complete, falling back to a value derived from the delay's own
  `actual_impact_days` only when the Schedule hasn't recorded a real finish yet. Every value is either a
  stored fact or read live — nothing here is a second, independently-maintained forecast.
- **`schedule.js`**: the Recovery Action form gained Mitigation Type and Comments fields. Each Delay
  Record now shows a **Recovery Forecast** panel (the five-stage progression above) beneath its Impact
  Summary, and a collapsed-by-default **Timeline** (spec point 20) listing every `status_history` entry —
  the auto-appended mechanism built in Gate A finally has somewhere to actually be seen.

**Verified**: full jsdom suite (87 files, 0 failures). `test_delay_impact_engine.js` gained 5 new checks
directly mirroring the spec's own TEST 3 (recovery scenario) plus edge cases (cancelled/completed actions
excluded from the recovery total, Actual Finish's fallback ordering, a deleted primary activity handled
gracefully). New `test_delay_gate_d_recovery_e2e.js` (7 checks) drives the real UI through the exact TEST
3 numbers end-to-end — a 20 Aug original finish, a 10-day delay (30 Aug Delay Forecast), a 5-day Recovery
Action (25 Aug Recovery Forecast) — then confirms the Timeline records both the initial and a later status
change, and that marking the activity complete makes Actual Finish switch from its derived fallback to
the Schedule's own real date.

**Not done — Gates E through H remain deliberately unstarted**: Risk/Issue/RFI/Daily Log/Meeting/Vendor/
Change linking UI (the store fields have existed since Gate A, but nothing yet lets a user actually pick
one from the Delay form), Planner Action Centre, Dashboard/Lookahead/Executive Center integration,
portfolio-wide analytics.

## Planning & Scheduling-Centric Delay Management — Gate E (Supporting PCC Integrations), 2026-08-25

**What Gate E added**: the seven cross-module id fields (`risk_id`, `issue_id`, `rfi_id`, `daily_log_id`,
`meeting_id`, `vendor_id`, `change_order_id`) have existed on `delay_records` since Gate A, but nothing
let a user actually set them, and nothing on the linked-record side showed a delay was connected. Spec
points 21-25's own instruction — **"LINK IT, do not create another copy"** — meant this gate was entirely
about wiring existing registers together by reference, never duplicating a record into the Delay's own
shape:

- **`schedule.js`**: the Delay Record form gained a "RELATED RECORDS (optional)" section — one `<select>`
  per linked register, each populated straight from `data.risks`/`data.rfis`/`data.daily_logs`/
  `data.meetings`/`data.vendors`/`data.change_orders` (Risk and Issue share `data.risks`, filtered by
  `type`; Vendor is filtered through `vendor_project_links` to the activity's own project, same pattern
  Gate 10 already used elsewhere). Each Delay row now shows a `"Related: Risk: X · Vendor: Y · ..."` line
  built from `describeRelatedRecords()`, resolving each stored id to its live label rather than caching a
  copy that could go stale.
- **`vendors.js`**: the vendor Overview tab gained a **Delay Analysis** section (spec point 24), shown only
  when the vendor has at least one linked delay — Delay Events, Open Delays, Critical (read live from
  `delayImpactEngine.computeDelayImpact()`, not a stored flag), Total Delay Days, Recovery Actions, and a
  "Repeated causes" line when the same `delay_category` recurs. Per the spec's own explicit instruction,
  this deliberately stops there — **no invented vendor performance score**; the raw counts are the vendor
  profile's whole contribution.
- **`dailyLog.js`**: a "+ Log Delay" quick-create action on each Daily Log entry (spec point 22) — a
  minimal form (category, estimated days, description) that creates a `delay_record` with `daily_log_id`
  set to the entry and `identified_date` defaulting to the log's own date. When the entry already has an
  `activity_id`, the new delay is auto-linked to that activity with a real `delay_activity_links` snapshot
  (frozen original planned dates/float, same as every other linking path); when it doesn't, the delay is
  created with `activity_id: ""` and its Impact Summary correctly reads **"Schedule Impact Not Yet
  Assessed"** (spec point 5) rather than guessing — the Daily Log list itself shows this same label inline
  for any delay still unlinked.
- No schema version bump — every field this gate uses already existed in `store.js` since Gate A; Gate E
  was pure UI wiring, not a new data model.

**Verified**: full jsdom suite (88 files, 0 failures). New `test_delay_gate_e_integrations_e2e.js` (6
checks) seeds one of every linkable register plus two Daily Log entries (one with an activity, one
without), drives the real Delay form through all seven Related Records pickers and confirms nothing gets
duplicated in any register, confirms the Vendor Overview's Delay Analysis renders the right counts with no
"score" text anywhere in the page, and drives "+ Log Delay" from both Daily Log entries — confirming the
activity-linked entry produces a real `delay_activity_links` snapshot matching the seeded activity's
planned finish, and the unlinked entry produces neither a link nor a guessed schedule impact.

**Not done — Gates F through H remain deliberately unstarted**: Planner Action Centre (surfacing delays
needing planner attention across projects), PCC Dashboard/Lookahead/Executive Center integration,
portfolio-wide Delay Analytics/Delay Register. Also deliberately out of scope for this gate specifically:
bidirectional create-flows (creating a delay *from* the Risk/RFI/Meeting/Change Order side, rather than
linking an existing one from the Delay form) and granular Meeting-Action-to-Delay linking — the spec's own
sections 21-25 describe the Delay form doing the linking, not every other module growing its own delay
picker; that stays a plain reference relationship, symmetric enough to revisit later if actually asked
for, matching this gate's own "hardcoded first, editable later if needed" convention elsewhere in the app.

## Planning & Scheduling-Centric Delay Management — Gate F (Planner Action Centre), 2026-08-27

**What Gate F added**: the Planner Action Centre (`actionCentre.js`, PCC Evolution Roadmap Gate 1) already
had its own charter — "aggregate every existing record type that actually carries a due date" — and
Recovery Actions have carried a real `target_recovery_date` since Gate 24, but nothing had ever wired them
in. This gate is that wiring, plus surfacing newly-identified Delays, using the page's existing bucket
machinery untouched:

- **Recovery Actions** with status `open`/`in_progress` now bucket by their own `target_recovery_date` —
  Overdue/Due Today/Due This Week/Upcoming/No Due Date, identical to every other kind already on this page.
  `completed`/`cancelled` actions stay excluded (historical, not outstanding), matching the cutoff
  `delayRecoveryDashboard.js`'s own "Open Recovery Actions" section already uses. Clicking a row opens the
  action's own Schedule Activity (`renderRecoveryActionsSection()` in `pages/schedule.js` — the record's
  real home). If that activity has since been deleted, the row still lists (it's real outstanding data) but
  isn't clickable — the same "(deleted project)" non-clickable treatment `itemRow()` already gives every
  other kind, extended by making `itemRow()`'s clickability check `project && item.view` rather than just
  `project`.
- **Delay Records still in `status: "open"`** — freshly identified, nobody's started working them yet —
  land in the dateless "No Due Date" bucket (a delay itself has no due-date field to bucket by, same
  reasoning Change Orders already established here). Deliberately **only** `"open"` ones: once a delay
  moves to investigating/mitigation/recovery, the concrete next step is tracked as its own Recovery
  Action(s) — already covered by the block above — so showing the parent Delay too would double-count the
  same outstanding work rather than "reference, not duplicate." A delay linked to a real Schedule Activity
  opens that activity on click (its primary path, per spec point 4); one with no activity linked yet reads
  **"Schedule Impact Not Yet Assessed"** inline (never guessing) and falls back to opening its Project
  instead — always clickable, since a delay's `project_id` is mandatory and can't itself go missing.
- No schema changes and no new engine — every number is either read straight off a Recovery Action's own
  stored fields or a Delay Record's own `status`/`delay_category`/`description`; `delayImpactEngine.js` was
  not touched.

**Verified**: full jsdom suite (89 files, 0 failures). New `test_delay_gate_f_action_centre_e2e.js` (16
checks plus a 19-route smoke test) seeds an overdue open Recovery Action, a completed one (must be
excluded), one whose activity is deleted after creation (must list but not be clickable), an open Delay
linked to an activity, an open Delay with no activity (must read "Schedule Impact Not Yet Assessed" and
fall back to the Project on click), and an "investigating"-status Delay (must NOT appear, since its own
Recovery Action is the actionable item) — confirming every bucket placement, every click destination, and
that nothing is written back by rendering the page. The pre-existing `test_action_centre_e2e.js` (35
checks) needed no changes — its own fixtures never seed recovery actions or delay records, so the new
blocks are additive and silent until that data actually exists.

**Not done — Gates G and H remain deliberately unstarted**: PCC Dashboard/Lookahead/Executive Center
integration (surfacing delay/recovery signal on the portfolio-level dashboards, not just this planner-
focused list) and portfolio-wide Delay Analytics/Delay Register (the spec's own dedicated reporting/export
views). Also out of scope for this gate specifically: an "Upcoming" bucket concept for Delays themselves
(a delay has no forward-looking due date of its own to bucket by — only its Recovery Actions do, and those
are already covered) and any change to how/when a Delay's own status actually transitions out of "open"
(that stays a planner's manual decision, unchanged from Gate A).

## Planning & Scheduling-Centric Delay Management — Gate G (PCC Dashboard & Lookahead), 2026-08-27

**What Gate G added**: Dashboard and Project Lookahead already had their own established portfolio-wide
rollups (Portfolio Exceptions' "Delayed Projects" chip, Gate 26's delay-days-minus-recovery-days gap
metric) — but neither one reflected the new Gate A-F delay model (status lifecycle + delayImpactEngine's
own float-derived criticality) at all. This gate wires that model into both, via one new composed export
rather than a new calculation:

- **`executiveCenter.js`**: new `getDelayImpactSummary(projectId)` export, following the same "compose
  one function, never duplicate `buildProjectContext()`" convention `getDiagnostics()`/`getHealthSummary()`/
  `getSchedulePerformanceSummary()` already established. Counts Delay Records still being tracked (status
  not `recovered`/`closed` — a broader "still active" set than Gate F's Action Centre `open`-only filter,
  which exists purely to avoid double-listing a delay already covered by its own Recovery Action there) and
  how many of those are currently critical, via `delayImpactEngine.computeDelayImpact()`. Deliberately never
  calls `computeProjectFinishImpact()` in this loop — that function's own header comment warns it's "the
  heaviest call in this file... only for a single Delay's own detail view, not a register/list"; looping a
  full CPM re-run across every delay in the portfolio on every Dashboard render would be exactly the misuse
  it warns against.
- **`dashboard.js`**: Portfolio Exceptions gained two clickable chips — "Open Delays" and "Critical Delays"
  — summed across active projects via the export above, routing to the existing Delay & Recovery Dashboard
  (same "route to wherever the count actually lives" convention every other chip on this panel already
  follows). Kept explicitly separate from the pre-existing "Delayed Projects" chip, which stays exactly as
  it was (a different, complementary question: "how many projects have unaddressed delay-vs-recovery gap
  days" vs. "how many delays are still open, and how many are critical").
- **`projectLookahead.js`**: every upcoming Activity/Milestone row now shows how many still-tracked Delay
  Records are linked to it (via `delay_activity_links`), appended to the row's own meta line as a plain
  count. Deliberately does NOT touch the row's existing badge, which stays driven only by the Schedule's own
  persisted float/criticality (spec point 2 — never a second calculation) — a delay fully absorbed by float
  shows its own open-delay count without ever reading as a critical row, and a delay on a genuinely critical
  activity shows the same count without needing its own separate criticality logic.
- No schema changes, no engine changes — `delayImpactEngine.js` itself wasn't touched.

**Verified**: full jsdom suite (90 files, 0 failures). New `test_delay_gate_g_dashboard_lookahead_e2e.js`
(15 checks plus a 20-route smoke test) seeds a real critical A→B→Milestone chain plus a second activity
with genuine float, calculates the schedule, then logs delays against both plus a third, closed delay —
confirming `getDelayImpactSummary()` excludes the closed delay and correctly counts only the
critical-activity delay as critical, the Dashboard chips show the same numbers and route to the Delay &
Recovery Dashboard on click, and Project Lookahead shows each activity's own delay count while the
critical/non-critical badges stay exactly as the Schedule's own float already determined — the absorbed
delay never reads as a critical row.

**Not done — Gate H remains deliberately unstarted**: portfolio-wide Delay Analytics and a dedicated Delay
Register (the spec's own reporting/export views). Also out of scope for this gate specifically: folding
delay/criticality signal into Management Attention's own rule-based diagnostics or the Health/Schedule
Performance scores (both stay exactly as `projectHealthEngine.js` already computes them — this gate adds a
new, separate rollup rather than reshaping an existing scoring engine) and any Executive Center per-project
delay panel (that page's own per-project Diagnostics/Recovery Gap sections already exist; a portfolio-wide
summary was this gate's actual gap, not a third per-project view).

## Planning & Scheduling-Centric Delay Management — Gate H (Delay Analytics), 2026-08-27

**This is the spec's final gate** — all eight (A through H) are now complete. `delayRecoveryDashboard.js`
already had a "Delay Analysis — by Cause and Severity" breakdown (Gate 23) and a worst-first Delay Records
list, but both were still built entirely on the ORIGINAL `delay_cause`/`is_excusable` fields — neither had
ever picked up the richer Gate A-G model (status lifecycle, `delay_category`, `responsibility_classification`,
delayImpactEngine's own float-derived criticality). Gate H closes that gap, additively:

- **Delay Analytics panel** (new, sits right below the existing Cause/Severity breakdown, which is
  untouched): four more lines — **By status** (the six-stage lifecycle), **By category** (the newer
  21-item list), **By responsibility** (the 9-item classification), and **By criticality** — over the same
  active-portfolio `delayRecords` set the KPIs above already use. Criticality per delay is read via
  `delayImpactEngine.computeDelayImpact()` only (a cheap read of already-cached activity fields) — never
  `computeProjectFinishImpact()` in this loop, the same rule Gate G's `getDelayImpactSummary()` already
  established, since that function's own header comment warns it against exactly this kind of portfolio-wide
  loop. A delay with no linked activity correctly counts as "Not Yet Calculated" rather than being silently
  dropped or guessed into a bucket.
- **Delay Register**: the existing "Delay Records (worst first)" list (heading text kept byte-for-byte —
  `test_advanced_delay_analysis_e2e.js` asserts it verbatim) is now genuinely browsable — a **Status filter**
  (a plain `<select>`, local to this one list) narrows which rows show, while the KPIs and both breakdown
  panels above stay computed over the full unfiltered set, same "local filter on one list, not the whole
  page" scope Gate F/G's own filters already used. Each row's original cause/severity line stays exactly as
  it was; a new line underneath adds Status/Category/Responsibility/Criticality, and two new badges (Status,
  Criticality) join the existing Excusable/Non-Excusable badge. A delay with no linked activity now correctly
  reads **"Schedule Impact Not Yet Assessed"** in place of the old blanket "(deleted activity)" text (which
  never actually distinguished "never linked" from "linked activity since deleted") and gets a **"View
  Project"** fallback button instead of no button at all.
- No schema changes, no engine changes — `delayImpactEngine.js` and `store.js` were both untouched.

**Verified**: full jsdom suite (91 files, 0 failures). New `test_delay_gate_h_analytics_register_e2e.js`
(15 checks plus a 20-route smoke test) seeds one delay on a genuinely critical activity, one closed delay
on an activity with real float, and one delay with no activity linked at all — confirming the new Analytics
breakdown counts all four dimensions correctly (including "Not Yet Calculated" for the unlinked one),
confirming the pre-existing Cause/Severity breakdown and KPIs are byte-for-byte unaffected, confirming each
Register row shows its own new-model line, and confirming the Status filter narrows only the list while the
panels above it stay put. The pre-existing `test_advanced_delay_analysis_e2e.js` needed no changes.

**Not done**: nothing further is planned under this spec — Delay Register export/print (the app's own
`window.print()` convention, via `reports.js`) and Mobile/Android-specific delay UI were both explicitly
out of scope for the Gate A-H build order and would be separate, future asks if ever raised.

## PCC Architecture Upgrade — Phase 0 (Inspection & Baseline) + Phase 1 (Canonical Schedule Model), 2026-08-27

A new, separate initiative from every gate above: a master architecture prompt asking PCC to grow
toward file-based Microsoft Project and Primavera P6 interoperability, SQLite, and a deterministic
engineering engine, over many future phases — but starting, explicitly, with inspection before any
code changes, then the smallest possible additive data-model step.

**Phase 0 (inspection only, no code changed)**: confirmed the current architecture matches
`CLAUDE.md`/this README rather than having quietly diverged — Windows (Electron) and Android
(Capacitor) are both still thin wrappers around the one built `index.html`, not forked codebases;
`schema_version` is 60; there is no existing Microsoft Project/Primavera P6 support anywhere in
`src/`; and the existing schedule engines (`scheduleImportService.js`, `scheduleCpmEngine.js`,
`delayImpactEngine.js`, `scheduleBaselineEngine.js`) are already cleanly separated calculation
layers a future file importer can feed without touching CPM/baseline logic. Verified via a clean
`node build.js`, a clean full test-suite run, and — since jsdom can't catch this — an actual load of
the built `index.html` in real Chromium with zero console/page errors.

**Phase 1 (Canonical Schedule Model, schema v60 → v61)**: closes the gaps Phase 0 found between
PCC's existing schedule data model and what a future P6/MSP importer will need to represent,
without yet building any importer or touching the CPM engine's math:

- **Schedule provenance and purpose**: `schedules[]` gains `source_platform` ("pcc" | "excel" |
  reserved `"msp_xml"`/`"p6_xer"`/`"p6_xml"` for future importers), `source_format` (the file
  extension actually imported, e.g. "xlsx"), `schedule_type` (current/baseline/lookahead/client/
  contractor/recovery/forecast), and `schedule_owner` (free text). `schedule_type` is deliberately a
  separate field from the pre-existing `status` (draft/active/superseded/archived) — one is
  lifecycle, the other is purpose, and a schedule can be "the baseline" for its entire life
  regardless of whether it's since been superseded. The Excel importer (`schedule.js`'s
  `commitImport()`) now sets `source_platform`/`source_format` explicitly at creation; the New/Edit
  Schedule form gained Schedule Type and Schedule Owner fields, plus a read-only Source line.
- **Source-system codes**: `activities[]` and `wbs_items[]` each gain a free-form `codes: {}` bag —
  not a managed code-hierarchy with its own CRUD UI (nobody's asked for that yet), just a place to
  keep a P6 activity code or MSP custom field PCC has no other home for, per the master prompt's
  "don't silently discard imported information" rule.
- **Calendars**: a new `calendars[]` entity (`newCalendar()`) — `project_id`, `working_days` (Mon-Sun
  booleans), `holidays`, `is_default`. Purely representational: `scheduleCpmEngine.js` stays exactly
  as calendar-naive (plain calendar-day math) as its own header already documented — teaching the
  CPM engine to actually respect a calendar is real engineering work for a later phase, not this
  one. `newActivity()`'s `calendar_id` placeholder (there since Gate 1, explicitly "for a later
  gate") now has something real to point at.
- **Migration (v60 → v61)**: backfills every existing schedule's `source_platform` (inferred from
  whether `source_file_name` was ever set — "excel" if so, "pcc" if not) and `source_format`
  (parsed from that filename's extension), defaults `schedule_type` to "current" and
  `schedule_owner` to "", defaults `codes` to `{}` on every existing activity/WBS item, mints one
  default 5-day calendar per existing project, and wires it onto every activity that didn't already
  have a `calendar_id` (an activity that already had one is left untouched).

**Verified**: `node build.js` clean; full suite **2295 passed, 0 failed** across 89 files (2286
pre-existing checks + 9 new ones), reaching the actual last file in `tests/package.json`'s chain.
New `tests/test_canonical_schedule_model_v61.js` covers: factory defaults, the Excel-import
override path, migration inference for both an Excel-sourced and a hand-built pre-existing
schedule, `codes` backfill on activities/WBS items, one default calendar minted per project and
correctly wired onto un-calendared activities while leaving an already-calendared one alone, and
migration idempotency (loading already-migrated v61 data doesn't mint a second calendar). Two
pre-existing tests that hardcoded the final `schema_version` (`test_store_schema_v54_migration.js`,
`test_company_client_project_management.js`) were updated from 60 to 61 — a mechanical bump, no
behavior assertions changed.

**Not done / explicitly deferred**: no Microsoft Project or Primavera P6 file parsing yet (Phases
2-3 of the master prompt); no SQLite (Phase 5, gated on this model proving out first); the CPM
engine does not yet consult `calendars[]` for working-day-aware date math; no managed code-type/
code-value hierarchy UI, just the raw `codes` bag; multiple named schedule versions can already
coexist per project (they did before this phase too — importing has always created a new revision
rather than overwriting), but there's no UI yet to freely compare any two arbitrary schedules the
way baseline-vs-current comparison already works.

## PCC Architecture Upgrade — Phase 2 (Microsoft Project File Interoperability — Import), 2026-08-27

Same initiative as Phase 0/1 above, continuing to the master prompt's next step: file-based
Microsoft Project interoperability. Per the master prompt's own explicit instruction, this means
**file import/export, never live software integration or a dependency on MS Project being
installed** — and per its "prioritize the practical exchange format" guidance, this reads **MSP
XML** (MSPDI — Microsoft Project's own File → Export/Save As → Project XML format), not the native
`.mpp` binary, which realistically needs Microsoft Project itself (or a heavyweight third-party
binary parser) to read reliably. `DOMParser` is a native browser API (Electron/Chromium and the
Capacitor Android WebView both have it) — no new dependency, same "no npm deps for the app itself"
rule Excel import already follows via the bundled SheetJS.

**IMPORT only, this gate.** Export back to MSP XML is explicitly deferred — per the master prompt's
own "do not claim round-trip until tested" rule, that has to be built and verified separately, not
assumed to fall out of the import work for free.

- **New `src/js/mspXmlImportService.js`** — parsing/validation only, no DOM writes, same UI-independent
  convention `scheduleImportService.js` (Excel) already follows. Returns the **exact same shape**
  `parseRows()` does (`{ activities, wbsEntries, relationships, warnings, errors, summary }`), plus
  one addition (`calendar`) — so `schedule.js`'s existing `buildScheduleRecords()` consumes either
  importer's output identically. That reuse is the whole payoff of Phase 1's canonical model: the
  rest of the app doesn't care which file format a schedule came from.
  - A `<Task><Summary>1</Summary></Task>` becomes a PCC WBS item, never a schedule-network Activity
    (mirrors how a WBS row is already distinct from a leaf activity in the Excel path). A summary
    task's own predecessor links (unusual, but MSP allows it) are reported as skipped with a
    message naming that specifically, not silently dropped.
  - Preserved: task ID (MSP's own `<UID>`, used as `external_id` — same re-import-matching role
    Excel's Activity ID already plays), name, WBS hierarchy, duration, planned/actual start/finish,
    milestone flag, `%` complete, remaining duration, relationships (all four FS/SS/FF/SF types)
    with lag, and constraints (mapped to short codes — ASAP/ALAP/MSO/MFO/SNET/SNLT/FNET/FNLT — onto
    the same free-text `constraint_type` field hand-entered/Excel-imported activities already use;
    informational only, `scheduleCpmEngine.js` doesn't consult it for date math either way).
  - The file's **default Calendar** (`<Project><CalendarUID>`, or the first `<Calendar>` if absent)
    is imported into one new Phase-1 `calendars[]` record — working days + holiday exceptions — and
    wired onto every imported activity. Purely representational, exactly like Phase 1's own
    migration-minted calendars: this does **not** make the CPM engine calendar-aware.
  - **Explicitly deferred, not silently dropped**: Resources/Assignments (PCC's own Resource
    Management module, Gate 11, has its own dedup/matching conventions — auto-creating resources
    from an MSP file risks colliding with those, so this is a separate, focused future gate); MSP
    Baselines (PCC already has its own baseline capture, `scheduleBaselineEngine.js` — importing a
    *second*, MSP-native baseline concept on top of it is future work, not this gate's job).
  - **Two deliberate, documented unit-conversion assumptions** (per the master prompt's "identify
    transformed/potentially-lost information" rule — never silently guess and present as fact):
    task durations are hour-based in MSPDI (unambiguous) but converted to PCC's calendar-day unit
    assuming an 8-hour working day (one file-wide summary warning, not per-row noise); relationship
    `<LinkLag>` genuinely can't be decoded with full confidence without the complete `<LagFormat>`
    enumeration, so a non-zero lag is converted assuming tenths-of-a-day (the common case for
    day-scheduled construction programmes) **with a per-relationship warning** — a zero lag (the
    overwhelmingly common case) needs no conversion and gets no warning.
- **Refactor (behavior-preserving)**: the circular-dependency graph check inside
  `scheduleImportService.js`'s `parseRows()` was extracted into a standalone, exported
  `detectAndSkipCircularRelationships()` — identical algorithm, just relocated — so the new MSP
  importer reuses it instead of reimplementing graph-cycle detection. Verified via the pre-existing
  `test_schedule_import_service.js` (unchanged, still passes) plus new circular-relationship checks
  in the MSP test file.
- **`schedule.js` UI**: the "Import Excel"/"Edit Excel" buttons became **"Import Schedule"** — one
  entry point whose file picker (`.xlsx,.xls,.xml`) branches on the chosen file's extension,
  reusing the *entire* existing review/warnings/commit UI for both formats (no MSP-specific column
  mapping needed — MSPDI has a fixed schema, unlike an arbitrary Excel file's headers). **"Edit
  Excel" now gates on `source_platform === "excel"`** (Phase 1's own field), not merely
  `source_file_name` being set — an MSP-XML-imported schedule also carries a `source_file_name` for
  the same provenance/dedup reasons Excel does, so the old filename-only check would have
  incorrectly let a user open the Excel grid editor against a schedule that never came from a
  spreadsheet. `newSchedule()` itself also gained the same "excel" inference from `source_file_name`
  that the v61 migration already applied to pre-existing data, so any call site (test fixtures
  included) that predates `source_platform` still gets a sensible default instead of silently
  landing on "pcc".
- **`buildScheduleRecords()`** (shared by both importers) now also carries `remaining_duration`,
  `actual_start`, `actual_finish`, `constraint_type`, `constraint_date` through when a parsed
  activity provides them — fields the Excel path has never set (so its activities are byte-for-byte
  unaffected, verified via the pre-existing Excel-editor/column-mapping tests) but the MSP path
  needs to avoid losing information the source file actually had.

**Verified**: `node build.js` clean; full suite **2320 passed, 0 failed** across 91 files (2295
pre-existing + 25 new: 21 in `test_msp_xml_import_service.js`, 4 in `test_msp_xml_import_e2e.js`).
The parser unit tests cover the full mapping (WBS hierarchy, duration/date/progress/constraint
preservation, all four relationship types, the lag/duration warnings, the Calendar import) plus
error paths (malformed XML, a non-Project file, a Project file with no tasks, an unrecognized
relationship-type code, a relationship into a WBS Summary task, self-referencing and circular
relationships). The e2e test drives the real upload → review → commit flow against the actual
bundled `index.html`, confirming the created schedule's `source_platform`/`source_format`, the
resulting activities/WBS/relationships/calendar, and that "Edit Excel" correctly stays disabled.
Two pre-existing tests needed updates for the renamed panel/button
(`test_schedule_import_column_mapping_e2e.js`) — text-label bumps only, no behavior changed. Also
verified with a real-Chromium load of the rebuilt `index.html` (zero console/page errors).

**Not done / explicitly deferred, as of the import half above**: MSP XML **export** — see the
follow-up entry immediately below, done later the same day; Resources/Assignments import; MSP
Baseline import; full `<LagFormat>` enumeration decoding (the tenths-of-a-day assumption covers
the common case, flagged when applied); Primavera P6 (Phase 3, not started); SQLite (Phase 5,
still gated on the model proving out further).

## PCC Architecture Upgrade — Phase 2 (Microsoft Project File Interoperability — Export), 2026-08-27

Same day, immediately after the import half above: completes Microsoft Project round-trip
interoperability with **PCC → MSP XML export**. `mspXmlImportService.js` was renamed to
**`mspXmlService.js`** (namespace `window.PCC.mspXmlService`) since it now genuinely covers both
directions — `build.js`'s `JS_ORDER` and every reference in `schedule.js`/the import tests were
updated to match; this is a pure rename plus one addition, not a rewrite of the import logic.

- **New `exportScheduleToMspXml({ schedule, wbsItems, activities, relationships, calendar })`** —
  same file, same UI-independent/no-DOM-writes convention. Recursively walks the WBS tree (root
  items first, each followed by its own children and then its own directly-assigned Activities,
  with a cycle guard against a malformed/circular `parent_wbs_id` chain) to produce correctly
  outline-nested `<Task>` elements, mints fresh sequential UIDs for every WBS item/Activity on each
  export (PCC has no "canonical prior MSP UID" concept to preserve — see the file's own header),
  and emits `<PredecessorLink>` elements with an explicit `<LagFormat>7</LagFormat>` (Days) — since
  export controls its own encoding, this is exact, unlike import's necessarily-assumed lag units.
  An Activity's own `<WBS>` value is fabricated as `{parentCode}.{position}` (e.g. parent "1" →
  "1.1", "1.2", …) so a re-import can resolve it back to the right parent — the first working
  version of this function omitted this and every leaf activity silently lost its WBS assignment on
  round-trip; caught by the round-trip test below before it shipped, not after.
- **UI**: a new **"Export to MS Project"** button in the Schedule toolbar, enabled whenever a
  schedule is selected — unlike "Edit Excel," this works on *any* schedule regardless of its own
  `source_platform` (a hand-built or Excel-imported schedule can validly export to MS Project too).
  Downloads via the existing `nativeFile.save()` (same Blob + `<a download>`/Capacitor-share path
  Export/Backup already use). Picks the Calendar to export from whichever the schedule's own
  activities actually reference, falling back to the project's Phase-1 default calendar.
- **Round-trip verification, honestly scoped**: exported output is verified two ways — (1) directly
  against the MSPDI XML shape (correct elements/values via `DOMParser`), and (2) by re-importing it
  through this same file's `parseMspXml()` and confirming every field survives. This proves PCC's
  own import and export are **mutually consistent** for every field either side handles. It does
  **not** prove Microsoft Project itself accepts the file — no MS Project installation is available
  in this environment to test against, and per the master prompt's own "do not claim round-trip
  until tested" rule, that claim stays explicitly open rather than assumed.
- Still deliberately out of scope, same reasons as the import half: Resources/Assignments, MSP
  Baselines, a project-summary Task (real MS Project synthesizes one on open if absent, a safe,
  common minimal-file convention).

**Verified**: `node build.js` clean; full suite **2334 passed, 0 failed** across 93 files (2320
pre-existing + 14 new: 11 in `test_msp_xml_export_service.js` — XML-shape checks for every field,
a no-Calendar case, the cycle guard, and the full round-trip — plus 3 in
`test_msp_xml_export_e2e.js`, driving the real "Export to MS Project" button against the actual
bundled `index.html` and round-tripping the resulting file through the app's own importer). Also
verified with a real-Chromium load of the rebuilt `index.html` (zero console/page errors).

**Not done / explicitly deferred**: opening an exported file in an actual Microsoft Project
installation (untestable in this environment — flagged above, not silently assumed); Resources/
Assignments and Baselines, both directions; Primavera P6 (Phase 3, see below); SQLite (Phase 5).

## PCC Architecture Upgrade — Phase 3 (Primavera P6 File Interoperability — Import), 2026-08-27

Continues the roadmap into a second scheduling platform: **Primavera P6 XER import**. Per the
master prompt's own instruction, XER — P6's own native, plain-text, tab-delimited export format
(`File → Export → Project Export (XER)` in P6) — is the practical exchange format here, not a
database file requiring P6 itself. No new dependency: XER is simple line-based text, parsed with
plain string splitting.

- **New `src/js/p6XerService.js`** — same UI-independent, no-DOM-writes convention as
  `scheduleImportService.js`/`mspXmlService.js`. `parseXer()` returns the identical shape those two
  already do, so `schedule.js`'s `buildScheduleRecords()` now consumes any of the three importers
  without caring which platform a schedule came from. Reads XER's generic `%T`/`%F`/`%R`
  table/field/row structure, then the tables that actually matter: `PROJECT` (picks the first
  project if the file has more than one, with a warning naming which), `PROJWBS` (the WBS
  hierarchy), `TASK` (activities), `TASKPRED` (relationships), `CALENDAR` (referenced by
  `TASK.clndr_id`).
- **P6 turned out to have LESS ambiguity than MSP XML in three places worth calling out**: (1) P6's
  `CALENDAR.day_hr_cnt` gives this file's *actual* hours-per-working-day, so duration/remaining-
  duration conversion is **exact**, not an assumed-8-hours guess — no per-file assumption warning
  needed unless a calendar is genuinely missing that field. (2) `TASKPRED.lag_hr_cnt` converts to
  days using that same real `day_hr_cnt`, again exact — no "assumed tenths-of-a-day" hedge MSP's
  `<LinkLag>` needed. (3) `PROJWBS` gives real `parent_wbs_id` references, so WBS hierarchy is built
  directly from real IDs — no dotted-code-truncation guessing the way a leaf MSP task's own WBS
  field required. A genuine WBS `wbs_short_name` collision across different branches (not
  guaranteed unique the way a dotted MSP code is) is disambiguated with a warning rather than
  silently merging two unrelated nodes.
- **P6 constraint types and relationship types map onto the SAME short-code vocabulary
  `mspXmlService.js` already uses** (`FS`/`SS`/`FF`/`SF`; `ASAP`/`ALAP`/`MSO`/`MFO`/`SNET`/`SNLT`/
  `FNET`/`FNLT`) — deliberately, so `constraint_type`/relationship `type` read consistently
  regardless of which platform a schedule was imported from, rather than each importer inventing
  its own vocabulary for the same underlying concepts.
- A P6 Activity's `TT_WBS` ("WBS Summary" pseudo-activity) task type maps onto PCC's existing
  `activity_type: "wbs_summary"` and **stays a normal network Activity** — deliberately different
  from how `mspXmlService.js` treats an MSP "Summary" task (which becomes a PCC WBS item, not an
  Activity). This isn't an inconsistency: P6's real WBS hierarchy is the separate `PROJWBS` table,
  always imported regardless of task type; `TT_WBS` is a distinct, optional rollup-bar convention
  within the Task list, matching how the Excel importer already lets a "WBS Summary" activity type
  coexist in the flat activities network (see `scheduleCpmEngine.js`'s own header on why summary
  activities are ordinary network nodes here).
- **Explicitly deferred, not silently dropped**: Resources/Assignments (`RSRC`/`TASKRSRC`) and
  Activity/Project/Resource Codes (`ACTVCODE`/`TASKACTV`) — same reasoning as MSP's Phase 2.
  `CALENDAR.clndr_data` (P6's own proprietary nested work-week/holiday pattern) is **not decoded** —
  only the flat `clndr_name`/`day_hr_cnt` fields are used; the imported Calendar gets a placeholder
  Mon-Fri, no-holidays pattern, with an explicit warning that the source file's real pattern wasn't
  preserved. Percent complete uses P6's own duration-percent-complete formula
  (`(target-remaining)/target*100`) — `phys_complete_pct` is intentionally not read, matching
  `store.js`'s existing rule that `physical_progress` is manually-entered only, never imported.
- **UI**: the "Import Schedule" file picker now also accepts `.xer`; `commitImport()`'s
  Excel-vs-MSP branching generalized into a three-way `sourceType` ("excel"/"msp_xml"/"p6_xer")
  rather than accumulating parallel boolean flags.

**Verified**: `node build.js` clean; full suite **2360 passed, 0 failed** across 95 files (2334
pre-existing + 26 new: 22 in `test_p6_xer_import_service.js` — full field mapping, the exact
duration/lag conversion, WBS collision disambiguation, a cyclic-parent-chain guard, and every
error/warning path — plus 4 in `test_p6_xer_import_e2e.js`, the real upload→review→commit flow
against the actual bundled `index.html`). Also verified with a real-Chromium load of the rebuilt
`index.html` (zero console/page errors). **Honestly scoped, same as Phase 2**: this has not been
tested against a real P6-produced XER file or a real Primavera P6 installation — no P6 exists in
this environment — the constraint/relationship-type mappings are based on Primavera's own
documented XER schema constants, not verified against an actual export.

**Not done / explicitly deferred, as of the import half above**: XER **export** — see the
follow-up entry immediately below, done later the same day; Primavera XML (an alternative P6
exchange format, not investigated — XER covered the "at minimum" list fully); Resources/
Assignments/Codes; real calendar work-pattern/holiday decoding; SQLite (Phase 5).

## PCC Architecture Upgrade — Phase 3 (Primavera P6 File Interoperability — Export), 2026-08-27

Same day, immediately after the import half above: **PCC → P6 XER export**, completing round-trip
interoperability for a second scheduling platform. Added directly to `p6XerService.js` alongside
`parseXer()` (same file now covers both directions, matching `mspXmlService.js`'s own precedent).

- **New `exportScheduleToXer({ schedule, wbsItems, activities, relationships, calendar })`**.
  Simpler than MSP export in one real way: P6's `PROJWBS`/`TASK` tables are independent, joined only
  by ID — no MSPDI-style outline-position interleaving is needed, since every Task row just carries
  its own real `wbs_id` foreign key. WBS rows are still emitted parent-before-child (via the same
  cycle-guarded recursive walk MSP export uses) purely for a readable file, not because P6 requires
  it. Mints fresh sequential IDs every export (`proj_id`/`wbs_id`/`task_id`/`task_pred_id`/
  `clndr_id`) — same reasoning as MSP export: PCC has no "canonical prior XER task_id" to preserve.
  `task_code` prefers PCC's own `external_id` (so a schedule that was originally imported *from*
  XER keeps its original activity codes on export) and synthesizes one when blank, disambiguating
  a same-code collision rather than emitting two rows with an identical `task_code`.
- **A real bug caught before shipping, by writing the reverse-map the naive way first**: P6's
  `task_type` codes are many-to-one onto PCC's `activity_type` (`TT_Task`/`TT_Rsrc`/`TT_LOE` all
  mean "task" on import) — naively reverse-mapping that import table for export would have resolved
  "task" to whichever key iterated last (`TT_LOE`), silently mislabeling every ordinary task as a
  Level-of-Effort activity in the exported file. Fixed with an explicit, intentional export-only
  map (`task` → `TT_Task`, `milestone` → `TT_Mile`, `wbs_summary` → `TT_WBS`) instead of deriving it
  from the import direction.
- **Round-trip verified two ways**, same standard as MSP export: XER table/field shape correctness
  (parsed independently of `parseXer()` itself, so the shape checks don't depend on the same code
  being tested), and full re-import through `parseXer()` confirming every field survives.
- **A materially higher-risk unverified claim than MSP export carried**, stated plainly rather than
  softened: MSPDI is a well-documented, widely-tolerant Microsoft interchange format; real
  Primavera P6 is known in the field to validate XER imports considerably more strictly, and a
  genuine P6-produced export typically carries several dozen columns per table where this function
  emits only the ones its own importer reads back. If a real P6 installation rejects or only
  partially accepts a file this function produces, that is the documented, expected risk here — not
  evidence of a bug to quietly patch around, but a signal to widen the field set deliberately, based
  on what a real P6 actually asked for. No P6 installation exists in this environment to test that.
  The exported `CALENDAR` row carries no `clndr_data` (P6's proprietary work-week/holiday format,
  same as import doesn't decode it) — whether real P6 accepts a calendar row with none is itself an
  open, unverified question, not assumed to work.
- **UI**: a new **"Export to Primavera P6"** button in the Schedule toolbar, alongside "Export to MS
  Project" — both share a new small `gatherScheduleExportData()` helper (WBS/Activities/
  Relationships scoped to the schedule, plus whichever Calendar its activities actually reference)
  extracted from what was previously duplicated inline in the MSP export handler.

**Verified**: `node build.js` clean; full suite **2378 passed, 0 failed** across 97 files (2360
pre-existing + 18 new: 15 in `test_p6_xer_export_service.js` — table/field shape for every field,
the `task_type` collision-fix regression check, a tab/newline-sanitization case, the cycle guard,
a duplicate-`external_id` collision case, and the full round-trip — plus 3 in
`test_p6_xer_export_e2e.js`, the real "Export to Primavera P6" button against the actual bundled
`index.html`). Also verified with a real-Chromium load of the rebuilt `index.html` (zero console/
page errors).

**Not done / explicitly deferred**: opening an exported file in an actual Primavera P6 installation
(untestable here — flagged prominently above, not silently assumed, and a materially bigger open
question than the equivalent MSP claim); Resources/Assignments/Codes and Baselines, both
directions; Primavera XML; SQLite (Phase 5 — see below).

## PCC Architecture Upgrade — Phase 5 (SQLite — Evaluation & Isolated Prototype), 2026-08-27

**Deliberately NOT a live cutover.** Aditya explicitly flagged this as the phase with real risk of
breaking PCC and asked for a merge-to-`main` + full packaging checkpoint first (done — see the
packaging entry above) before anything here started. The master upgrade prompt's own Section 20
already frames Phase 5 as "evaluate SQLite," and Section 36's test gate asks for a schema design and
a migration engine tested against controlled data — not "switch the app over." This phase delivers
exactly that: a real, tested answer to "can PCC's data move into SQLite without losing anything,"
as an isolated module nothing in the live app calls yet. Store.js, every page module, and the app's
actual read/write path are all completely unchanged.

**The core technical question, resolved**: how does real SQLite even run inside PCC's constraints —
one self-contained HTML file that must work identically via `file://`, inside Electron, and inside
the Capacitor Android WebView, with no build step and no native modules? Native options
(`better-sqlite3`, a Capacitor SQLite plugin) only run from a Node/native context and would fork the
app's architecture per platform — exactly what Phase 0's own findings (Windows/Android are thin
wrappers around one bundle, not separate codebases) and the master prompt's Section 29/46 warn
against. The answer is **sql.js** — SQLite compiled to WebAssembly, runs identically everywhere with
zero native code. Vendored the same way `xlsx`/`pdf.js`/`mammoth` already are
(`src/js/vendor/sql-wasm.js` + `sql-wasm.wasm`), with the WASM binary embedded as base64 by a new
`build.js` step (`inlineSqlWasm()`, mirroring `inlineFonts()`'s existing pattern) — no runtime
fetch, verified by actually loading the built `index.html` in real Chromium and running a real
`CREATE TABLE`/`INSERT`/`SELECT` round trip through it with zero errors.

**The schema design question, resolved**: PCC's data model already spans roughly 50 distinct
top-level collections (`store.js`). Hand-writing and maintaining a fully-normalized SQL table for
every one, kept in sync by hand with every future `schema_version` bump, would be a large, ongoing
burden that itself becomes a future data-loss risk (a missed column on some later bump silently
drops a field forever). **New `src/js/sqliteMigrationEngine.js`** instead gives every collection ONE
table with a small set of REAL indexed columns for the fields that actually drive cross-register
queries today (`id`, `project_id`, `schedule_id`) — **detected generically by scanning the data**,
not hand-listed per collection, so this keeps working as `store.js`'s shape evolves without this
file needing a matching change — plus a `data` column holding the complete record as JSON. `id` is
deliberately NOT a SQL `PRIMARY KEY`/`UNIQUE` constraint: real data that has passed through 61
schema migrations isn't guaranteed perfectly unique, and a constraint violation on insert would
silently drop or reject a row — exactly the "unexplained data loss" Section 21/36 both forbid.
SQLite's own implicit `rowid` is the uniqueness/ordering handle instead, so **no row can ever be
lost to an id collision**, and array order round-trips unchanged as a side effect of the same choice.

**What the engine provides**: `buildDatabase(SQL, data)` (data → a new sql.js Database),
`exportToJson(db)` (a Database → the same shape data was in), and `reconcile(original,
roundTripped)` — a structured diff (`{ ok, issues[] }`), not just a boolean claim, reporting exactly
which collection/record/field disagreed if anything did. All three are pure functions (no DOM, no
window/store dependency beyond the one `SQL` constructor passed in), so the exact same code is
tested under plain Node (against the real sql.js npm package) and runs in the browser (against the
vendored, embedded WASM) — one code path, not a reimplementation for tests.

**Verified**: `node build.js` clean (5765.8 KB, up from 4848 KB — the embedded WASM binary is the
entire size increase, accounted for); full suite **2390 passed, 0 failed** across 98 files (2378
pre-existing + 12 new in `tests/test_sqlite_migration_engine.js`). Covers: a fresh-install (all-empty)
shape; a realistic populated dataset built from `store.js`'s own factories (multiple projects, a
schedule with WBS/activities/relationships, a risk, special characters, tabs/newlines, unicode,
null values) — all losslessly round-tripped; that indexed columns are created only for fields
genuinely present in a given collection (not fabricated); that a real SQL `WHERE project_id = ?`
query actually returns the right rows (relational power, not just JSON storage); that `reconcile()`
genuinely detects a missing record, an extra/fabricated record, a field-level mismatch, and a
missing collection entirely (proving the checker itself catches corruption, not just that it says
"ok" on a matching pair); a record with no `id` at all (doesn't crash, round-trips by position); and
a 5,000-activity dataset (build 400ms, export 29ms — no performance concern at realistic scale).
Also verified with a real-Chromium load of the rebuilt `index.html` (zero console/page errors) and,
separately, a direct in-browser `initSqlJs()`/`CREATE TABLE`/`INSERT`/`SELECT` smoke test against
the actual embedded WASM (zero errors, confirming the self-contained-file requirement holds).

**A real bug caught while writing the test suite, not shipped**: the first version of the realistic-
dataset test reused `store.get()`'s shared mutable singleton across multiple checks, silently
accumulating duplicate projects/activities on each call rather than giving each test its own
isolated dataset — caught by inspection before it could mask a real issue, fixed by building a fresh
store instance per call.

**Not done / explicitly not decided as of this first increment**: whether or how the live app ever
actually reads/writes through SQLite instead of (or alongside) the current localStorage JSON blob;
incremental/partial sync instead of a full rebuild; concurrent-write handling. Real persistence and
backup/restore are done — see the follow-up entry immediately below, same day.

## PCC Architecture Upgrade — Phase 5 continued (SQLite Persistence, Backup/Restore, Corruption
## Handling), 2026-08-27

Same day, immediately after the round-trip prototype above: closes out the remaining items on the
master upgrade prompt's own Phase 5 test gate (Section 36 — "test backup, test restore, test
corruption handling"), still without touching the live app. sql.js's `Database` is in-memory only,
so answering "does backup/restore actually work" needed somewhere durable to put `db.export()`'s
bytes and read them back.

- **New `src/js/sqlitePersistence.js`** — a dedicated IndexedDB database (`pcc_sqlite_prototype_v1`,
  separate from `blobStore.js`'s own database, same "one database per concern" reasoning
  `scheduleBaselineStore.js` already established), storing gzip-compressed snapshot bytes via
  `CompressionStream`/`DecompressionStream` — the same proven approach `blobStore.js` already uses,
  not a new one invented for this. `saveSnapshot(id, bytes)` / `loadSnapshot(id)` /
  `deleteSnapshot(id)` / `listSnapshotIds()`.
- **A real, tested discovery worth documenting rather than assuming**: `new SQL.Database(bytes)`
  **never throws**, no matter how corrupt, truncated, or random `bytes` is — SQLite/sql.js validates
  a file's format lazily, only on the first actual read (a query, `db.exec()`), not at construction.
  A naive "wrap `new Database()` in try/catch and treat no-throw as valid" check would be silently
  wrong. **New `validateDatabase(db)`** in `sqliteMigrationEngine.js` is the correct check instead —
  a cheap real read (`SELECT name FROM sqlite_master`, present in every valid SQLite file) that
  forces the lazy validation to actually happen, returning `{ valid, error }` rather than throwing
  itself so a caller decides what "corrupt backup" should mean for them.
- **Verified**: the full backup/restore lifecycle end-to-end — build a realistic dataset (from
  `store.js`'s own factories) → migrate into SQLite → `db.export()` → `saveSnapshot()` → simulate a
  genuine app restart (a fresh in-memory JS session reusing the same underlying IndexedDB storage,
  not just re-reading a cached variable) → `loadSnapshot()` → reconstruct a `Database` from the
  loaded bytes → export back to JSON → reconcile against the original — **zero issues**. Corruption
  handling verified for both truncated real export bytes and pure garbage bytes: the persistence
  layer itself faithfully stores/returns whatever it's given (that's its only job), and
  `validateDatabase()` correctly flags both as invalid once reconstructed. A 5,000-activity dataset
  survives the full compress/store/reload/decompress/reconstruct round trip. Also verified against
  **real browser IndexedDB** (not just `fake-indexeddb` in Node tests) by loading the actual built
  `index.html` in real Chromium and running the complete save → load → reconstruct → validate →
  reconcile flow through it — zero errors.
- Full suite **2399 passed, 0 failed** across 99 files (2390 pre-existing + 9 new in
  `tests/test_sqlite_persistence.js`).

**Still not done / explicitly not decided**: whether or how the live app ever actually reads/writes
through SQLite instead of (or alongside) the current localStorage JSON blob (this increment proves
backup/restore *can* work, not that PCC should adopt it as the live layer); incremental/partial sync
instead of a full rebuild-and-reload; concurrent-write handling; any UI for triggering a
save/restore (nothing calls this from a button yet — still a pure module). Every one of these is a
real decision for Aditya to make, not an oversight to fix quietly.

## PCC Architecture Upgrade — Phase 5 continued ("Export as SQLite" button, real third-party
## interop verification), 2026-08-27

Same day, in direct response to "let's test the export feature before live cutover" and "will the
real SQLite database file help or will it be an issue?" This is the **first place any Phase 5
SQLite code becomes reachable from the actual live UI** — still purely a one-way export/snapshot,
not a change to PCC's real read/write path (`sqliteMigrationEngine.js`/`sqlitePersistence.js`'s own
header comments still apply: nothing else in the app reads or writes through SQLite yet).

- **Answer to "does a real `.sqlite` file help or hurt"**: it helps — for interop with real SQLite
  tooling, external backups, and letting Aditya (or anyone) poke at PCC's data with a standard tool
  independent of this app's own code. The risk is purely conceptual, not technical: it's a
  **one-way, point-in-time snapshot**. Editing the exported file externally and expecting those
  edits to flow back into PCC would be wrong — nothing re-imports it. The UI makes this explicit
  rather than leaving it to be discovered the hard way.
- **New button in Settings → Data: "Export as SQLite (Experimental)"** (`src/js/pages/settings.js`),
  sitting alongside the existing JSON/archive exports. Its own tooltip states plainly that it does
  **not** update PCC, and the panel's descriptive copy calls it a one-time snapshot. Wired as:
  `sqliteMigrationEngine.initSqlJsBrowser()` → `buildDatabase(SQL, store.get())` → `db.export()` →
  `Blob` (`application/x-sqlite3`) → `nativeFile.save(blob, "PCC-Export-YYYY-MM-DD.sqlite")` — the
  same save path every other export button already uses, so it behaves correctly on desktop
  browser/Electron (`<a download>`) and inside the Android app (Capacitor share sheet) with no new
  platform-specific code.
- **New `tests/test_sqlite_export_settings_e2e.js`** (5 checks) — loads the real bundled
  `index.html` in jsdom, seeds a realistic project/schedule/activity/risk, clicks the real button,
  intercepts `nativeFile.save()` to capture the produced blob, and checks: filename matches
  `PCC-Export-YYYY-MM-DD.sqlite`, MIME type is `application/x-sqlite3`, the bytes round-trip
  correctly through the app's own `sqliteMigrationEngine` reader with the seeded data intact — and,
  conditionally, **a genuine third-party interop check**: writes the exported bytes to a real temp
  file and runs the actual standalone `sqlite3` CLI (v3.45.1, installed specifically for this)
  against it — `PRAGMA integrity_check;`, `.tables`, a plain `SELECT`, and a `json_extract()` query
  against the JSON payload column — proving the file isn't just something this app's own code can
  parse, but a real SQLite database any independent tool can open, query, and read structured data
  out of (not opaque blob storage).
- **Verified beyond the jsdom test**: a dedicated **real-Chromium Playwright smoke test** loaded the
  actual built `index.html`, seeded data, clicked the button, caught the **real browser download**
  (not an intercepted function call), saved it to disk, and ran the same `sqlite3` CLI checks against
  that real downloaded file — `PRAGMA integrity_check` → `ok`, tables present, data readable via
  `json_extract()`. Zero page errors during the whole flow.
- Full suite **2404 passed, 0 failed** across 100 files (2399 pre-existing + 5 new in
  `tests/test_sqlite_export_settings_e2e.js`).

**Still not decided / not done**: live SQLite cutover remains explicitly un-authorized — Aditya has
been clear Phase 5 and beyond carry real risk of breaking PCC, and this increment is scoped exactly
to "test the export feature," nothing further. No re-import of an edited `.sqlite` file exists or is
planned as part of this feature.

## PCC Architecture Upgrade — Phase 5 correction (SQLite export disclosure gap), 2026-08-27

Same day, found during the inspection Aditya's Master Engineering & Architecture Upgrade prompt
required before any further Phase 5 work — a genuine defect in what shipped in the write-up above,
not a new feature. Fixed immediately per the prompt's own carve-out (Section 0: fix a real defect
found on inspection, don't just proceed past it) and its "no silent failure" rule (Section 95).

- **The defect**: `sqliteMigrationEngine.js`'s `buildDatabase()` only ever reads `store.get()` — it
  has never read `blobStore.js`'s IndexedDB, where a document/photo's actual file bytes have lived
  since Gate 4 (2026-08-07). So every "Export as SQLite" download contains full document/photo
  *metadata* (filename, hash, dates, classification, etc.) but **never the actual file content** —
  `file_data` is always `null` in the export. The button/panel copy shipped in the write-up above
  never said so; it read as if the `.sqlite` file were a complete snapshot.
- **The fix**: rewrote the panel copy and the button's own tooltip/success toast (`src/js/pages/
  settings.js`) to state plainly that the SQLite export covers structured records only and does NOT
  include document/photo file contents, pointing to the existing "Export Document Archive" button
  (which already bundles real files via `archive.js`) for that need. No behavior changed — this is
  a disclosure fix, not a scope change; embedding binary blobs into the `.sqlite` file itself would
  also cut against the master prompt's own hybrid-storage principle (Section 14: don't store every
  binary file inside SQLite).
- **Verified the claim is actually true, not just stated**: extended `tests/
  test_sqlite_export_settings_e2e.js` to seed a real document with a real blob in `blobStore.js`,
  assert both the tooltip and panel copy state the exclusion, and assert the exported row's
  `file_data` is `null` while the real bytes remain retrievable from `blobStore.js` afterward
  (proving this export doesn't move or delete anything either) — 1 new check (6 total in this file).
  Re-verified in real Chromium via the existing Playwright smoke test, extended to assert the same
  disclosure text renders in the live DOM.
- Full suite **2405 passed, 0 failed** across 100 files.

This correction also surfaced the fuller Phase 5 status against the master prompt's own completion
gate (Section 83): still not met — no versioned SQL schema (Section 11), no restore-into-app path,
no live localStorage/IndexedDB migration. That remains accurately reflected as "not done" in the
Phase 5 sections above; this correction only fixes what the export honestly claims about itself.

## PCC Architecture Upgrade — Phase 5 complete ("Full Backup (SQLite)"), 2026-08-27

Same day, in direct response to "Complete phase 5." Closes every remaining item on the master
prompt's own Phase 5 completion gate (Section 83) that can be closed **without a live continuous
SQLite cutover** — which stays exactly what it has been throughout this engagement: an explicit,
separate decision for Aditya to make, never inferred from "the backup/restore model now works."

**What "complete" means here, precisely**: SQLite backup and restore are now real, two-way, and
proven against real data — not a live replacement for localStorage as the app's continuous
read/write engine. Every normal operation (create a risk, log a day, upload a document) still goes
through `store.js`/localStorage exactly as before. What changed is that PCC can now genuinely back
up to, and restore from, a real SQLite-based format — which is what Section 83's own checklist
("backup works," "restore works," "existing data is preserved," "file references remain intact")
actually asks for, distinct from "SQLite is now the live engine" (which Section 20 and Aditya's own
repeated caution explicitly did not ask for).

- **"Full Backup (SQLite)" supersedes the earlier "Export as SQLite (Experimental)" button.** New
  `src/js/sqliteBackupService.js` builds a `.zip` containing `database/pcc.sqlite` (structured
  records only, via the existing `sqliteMigrationEngine` — unchanged, still hybrid-storage-compliant,
  never carries binary content per Section 14/15), `files/<id>` (every document/daily-log-photo's
  real bytes, resolved from `blobStore.js`), and `manifest.json` (schema version, per-file mime,
  counts). This is a genuine, restorable backup — the disclosure gap from the previous correction
  is now closed by actually including the files, not just by warning that they're missing.
- **New `store.js` function `importFromSqliteBackup()`** commits a restore through the *exact same*
  `migrate()`-then-write-blobs path the plain JSON import (`importFromFile()`) already uses —
  refactored the shared tail into `writeInlineBlobsAndCommit()` so this isn't a second, less-proven
  commit path. A file missing from the backup's `files/` folder restores its record's metadata but
  leaves that one blob absent, rather than failing the whole restore.
- **Settings → Data** now offers "Create Full Backup (SQLite)" and "Restore from Full Backup,"
  replacing the old one-way button. Restore uses the identical `window.confirm()` warn-before-
  overwrite pattern the existing JSON import already established in `layout.js`.
- **Real, documented environment discovery**: JSZip's async pipeline — both `generateAsync()`
  (writing) and `entry.async()` (reading) — never resolves under jsdom, in any output type, verified
  by testing the same vendored JSZip build in isolation. Not a bug in this app's code. Split
  verification accordingly:
  - **`tests/test_sqlite_backup_service.js`** (new, 7 checks) — the real create/restore round trip,
    tested with a real Node `jszip` package (added as a **tests-only** devDependency; the app itself
    still only vendors its own browser copy, no new runtime dependency) standing in for the
    browser-vendored copy — identical API, so the code under test is the same either way. Covers:
    correct zip structure with skip-counting for unresolvable blobs, a full round trip with two real
    blobs (a document + a daily-log photo) surviving byte-for-byte through reset-and-restore,
    partial file loss (a manifest entry with no matching `files/<id>` restores metadata but not the
    blob, without crashing), two corruption scenarios (missing database, garbage database bytes),
    and a 500-document performance check (~500ms).
  - **`tests/test_sqlite_full_backup_e2e.js`** (trimmed from the previous session's version) — scoped
    to what jsdom *can* verify: button/copy existence and wiring, and that declining the restore
    confirmation dialog leaves live data untouched.
  - **Real-Chromium Playwright smoke test** (scratchpad) — the actual UI click-through this jsdom
    limitation can't cover: real browser download of the backup, real `sqlite3` CLI verification of
    the embedded database, a real "Reset all data," then a real file-input restore — confirming the
    project, schedule, activity, risk, and **both blobs' exact byte content** come back correctly.
    Zero page errors across the whole flow.
- Full suite: **102 files, 2410 checks, 0 failures**.

**Phase 5 completion gate (Section 83), checked against what's actually true**:
schema validated ✓ (unchanged, already proven) · migrations work ✓ (restore runs the real
`migrate()` chain) · existing data preserved ✓ (byte-for-byte, proven with real blobs) · file
references remain intact ✓ (documents/photos round-trip through `blobStore.js` correctly, this
session's own fix) · backup works ✓ · restore works ✓ (new this session) · performance acceptable
✓ (500-document round trip ~500ms) · regression tests pass ✓ (2410/2410). **Explicitly still not
done, by design, not oversight**: no live continuous SQLite read/write path — PCC's real data layer
remains `store.js`/localStorage precisely as Aditya's own repeated caution throughout this
engagement asked for. That is a wholly separate future decision, not something this gate implies.

## PCC Architecture Upgrade — Phase 4 (Schedule Versioning & Comparison), 2026-08-27

Same day, per Aditya's "Complete phase 5. And then come back to phase 4." Per the master upgrade
prompt's own Section 0/100 discipline ("inspect before deciding, don't redo a completed phase"),
this started with an inspection rather than a rewrite — and the inspection found Phase 4 was
already **mostly done**: **Gate 22 ("Baseline & Schedule Revision Control")**, a pre-existing feature
built well before this Architecture Upgrade began, already provides multiple named baselines per
schedule (never overwritten, one markable "official") and a real comparison engine
(`scheduleBaselineEngine.js`) covering added/removed/matched activities, date/duration variance,
per-activity criticality flips, relationship (logic) changes, and project-level finish variance —
already exactly what Section 51/52 ask for in substance, just built under a different name.

**What inspection found genuinely missing** against Section 52's own checklist: calendar changes,
constraint changes, and critical path movement as a holistic metric (only a per-activity
"criticality flipped" flag existed, not "did the critical path itself shift"). Closed all three,
scoped narrowly to exactly that gap — no rewrite of the working comparison engine:

- **`buildSnapshot()`** now also captures each activity's `calendar_id`/`constraint_type`/
  `constraint_date`, and a new `calendars` array trimmed to each calendar's comparison-relevant
  shape (`id`, `name`, `working_days`, `holidays` — not `created_at`/`updated_at`/`project_id`,
  which have no comparison value).
- **`compareBaselineToCurrent()`** now reports three new signals, additive to the existing result
  shape (fully backward-compatible — a pre-Phase-4 snapshot with no `calendars` field, or a caller
  that omits the new `currentCalendars` argument entirely, simply reports no calendar changes rather
  than erroring):
  - **Calendar changes** — matched by calendar id (calendars aren't re-imported with fresh ids the
    way activities are): added/removed calendars, and *modified* ones (working days or holidays
    edited, by shape not by name — a rename alone doesn't count). Per-matched-activity
    `calendar_changed` flags both a reassignment to a different calendar *and* an edit to the same
    calendar's own definition.
  - **Constraint changes** — per-matched-activity `constraint_changed` whenever `constraint_type` or
    `constraint_date` differs from the baseline.
  - **Critical path movement** — a genuinely new, holistic metric distinct from the pre-existing
    per-activity `criticality_changed` flag: which activities *entered* the critical path, which
    *left* it, and how many stayed critical throughout, computed from the same `total_float`
    crossing-zero logic the engine already used per-activity, just aggregated into entered/left/
    stable sets instead of a flat count.
- **Settings→Schedule's "Baseline vs Current" panel** (`schedule.js`) surfaces all three: a
  "Calendar changes"/"Constraint changes" summary line naming the modified calendars, per-row
  "calendar changed"/"constraint changed" badges alongside the existing "criticality changed" badge,
  and a new "Critical Path Movement" section (styled like the existing "Float Erosion" section)
  listing which activities entered/left.
- **Tests**: 10 new checks in `tests/test_schedule_baseline_engine.js` (calendar modification,
  calendar reassignment, no-change, backward-compatibility with a calendar-less snapshot, constraint
  change/no-change, critical-path entry/exit/no-crossing/unknown-float-excluded) and 2 new e2e checks
  in `tests/test_schedule_baseline_e2e.js` exercising the real UI end-to-end. Verified again in real
  Chromium via a dedicated Playwright smoke test — zero page errors, all three signals render
  correctly against the live app.
- Full suite: **102 files, 2422 checks, 0 failures**.

**What this increment deliberately did NOT do**: rewrite or replace the pre-existing Gate 22 baseline
system, which already worked and already covered most of Section 51/52 — per the master prompt's own
Section 2 ("preserve what works... don't rewrite simply because... don't redo completed phases
unless inspection identifies a genuine defect"), only the three specific, real gaps found were
closed.

## PCC Architecture Upgrade — Phase 6 (Document/File Storage Engine): Bulk Import, 2026-08-27

Started per Aditya's "Start phase 6." Inspection first, same discipline as every phase before this
one: found real duplicate detection (SHA-256, `duplicateService.js`), document versioning
(`document_group_id`/`revision_number`), and bulk *delete* already exist — but upload was strictly
one file at a time (`e.target.files[0]`), no thumbnails, no trash/recycle bin, no orphan-file
detection, no storage analytics. Aditya confirmed the scope for this increment via a direct
follow-up question: **Bulk Import** first, the other four (trash, storage analytics,
content-addressable storage) deferred to later increments.

- **New "Bulk Import" flow in the Documents register** (`src/js/pages/documents.js`) — master
  upgrade prompt Section 21/22's own pipeline: SELECT (multi-file picker, folder picker via the
  plain `webkitdirectory` input attribute — not the File System Access API this project deliberately
  avoids, see CLAUDE.md — and a real drag-and-drop zone) → SCAN (files listed immediately) → HASH +
  DUPLICATE CHECK (SHA-256 via the existing `duplicateService.fingerprintFile`/`findFileDuplicates`,
  sequential not parallel — bounds peak memory the same way `archive.js`'s own zip-building already
  does) → PREVIEW (per-file Ready/Possible Duplicate/Error status, running totals, total size) →
  CONFIRM → BATCH IMPORT (blob written before metadata commit, same order the single-upload form
  already uses) → PROGRESS → SUMMARY. One project/category/discipline applies to the whole batch
  (Section 22's own worked example), deliberately **not** the single-upload form's full per-file
  classification (document number/revision/package/vendor/priority/criticality/remarks) or content
  extraction (Excel/Word/PDF text) — those stay single-file niceties, not something worth doing
  per-file across a batch that may be hundreds of files of types extraction doesn't even support.
  A possible duplicate is still imported and flagged, never silently rejected — the master prompt's
  own "never automatically delete/reject duplicates, show the relationship and let the user decide."
- **Real discovery made while building this, not assumed**: the obvious approach — check each file
  for duplicates against existing documents at scan time — cannot catch two files *within the same
  batch* that are identical to each other (nothing to compare against yet, since neither is a
  document until it's actually imported). Fixed by re-running the duplicate check against the live
  store immediately before creating each document during commit, not just trusting the scan-time
  result — since files commit one at a time in sequence, by the time file N is reached every earlier
  file in the same batch is already a real committed document, so the same check catches intra-batch
  duplicates for free. Verified with a real-Chromium smoke test using two files with byte-identical
  content and different names: both import successfully, the second is correctly flagged
  `is_duplicate: true` sharing the first's real SHA-256 `content_hash`.
- **Real environment fact confirmed, not assumed**: jsdom has no `crypto.subtle` at all
  (`window.crypto.subtle` is `undefined`) — `duplicateService.js`'s own documented `name-size`
  fallback is what the jsdom test suite actually exercises; the real SHA-256 content-hash path is
  verified separately in real Chromium (which does have a working `crypto.subtle` even under
  `file://`, also confirmed directly rather than assumed).
- **Tests**: `tests/test_document_bulk_import_e2e.js` (21 checks) — panel wiring, multi-file
  scanning, the name-size duplicate path jsdom can actually exercise, remove-before-import, drag-and-
  drop, and full route-smoke coverage. A dedicated real-Chromium Playwright smoke test confirms the
  real SHA-256 path and the intra-batch duplicate fix, both unverifiable in jsdom alone.
- Full suite: **103 files, 2443 checks, 0 failures**.

**Still not done, by design — deferred to a later increment, not overlooked**: trash/recycle bin
(deletion, bulk or single, is still immediate and permanent), storage analytics (no view of total
space used, largest files, or duplicates across the portfolio), orphan-file detection, and
content-addressable storage (duplicates are detected but each copy still occupies its own separate
blob — no storage actually saved). Confirmed with Aditya as the deliberate scope for this increment
before starting.

## PCC Architecture Upgrade — Phase 6 (Document/File Storage Engine): Trash/Recycle Bin, 2026-08-28

Started per Aditya's "Start the trash/recycle bin." Master upgrade prompt Section 26: DELETE ->
TRASH -> RETENTION -> PERMANENT DELETE, with RESTORE and EMPTY TRASH, and "do not immediately
permanently delete important evidence unless the user explicitly requests permanent deletion."

- **`store.js`'s `newDocument()`** gains `trashed_at` (`null` while active, an ISO timestamp once
  trashed). No schema version bump needed — a missing field on records loaded from an older export
  behaves identically to `null` everywhere it's checked (`!d.trashed_at`).
- **Documents' single "Delete" and bulk "Delete Selected"** now move a document's entire revision
  group to Trash instead of permanently removing it — record and blob both stay fully intact,
  matching the pre-existing "act on the whole group, never just the latest row" rule the old
  hard-delete already followed. A new **Trash view** (toggled via a "Trash (N)" button, always
  visible for discoverability) swaps the same register+preview UI to show trashed documents only,
  with **Restore** and a separately, more strongly worded **Delete Permanently** — the only place
  the old hard-delete logic still runs. **Empty Trash** applies Delete Permanently to everything at
  once. No automatic time-based purge in this increment — deliberately: "never silently delete
  files" applies just as much to a timer as to a button, so the retention step here is manual
  review, not automatic expiry.
- **Real defect found and fixed while building this, not assumed**: a trashed document would have
  kept counting as satisfying a document-type compliance requirement, kept showing in reports,
  Executive Center summaries, the Portfolio Attachments list, activity/meeting/package document
  counts, and duplicate-detection matching — 17 call sites across 11 other page modules all read
  `data.documents` with no concept of "hidden." Every one now excludes `!d.trashed_at` (or its
  equivalent for that call site), closing a real "silently gives wrong information" gap the master
  prompt's own Section 95 explicitly warns against — not hypothetical, this was genuinely how the
  codebase behaved before this pass touched it.
- **Real UX gap found and fixed while testing, not designed upfront**: restoring the *last* trashed
  item correctly leaves the Trash view open showing its own new "Trash is empty" state (reassures
  the action worked) — but "Empty Trash" doing the same left the user stuck on an empty screen
  behind an extra click for no reason, since emptying the trash was the whole point of being there.
  Empty Trash now returns to the active register automatically; single Restore does not, since it's
  reasonable to want to keep working from the Trash view after restoring one of several items.
- **Tests**: `tests/test_document_trash_e2e.js` (27 checks) — soft-delete/restore/permanent-delete
  for both single and bulk actions, blob lifecycle (kept on trash, removed on permanent delete),
  Trash view rendering (age badge, Restore/Delete Permanently, no New Revision/History), a trashed
  document's exclusion from a compliance-requirement check, Empty Trash, and confirmation-decline
  safety — plus a real-Chromium Playwright smoke test confirming the full round trip with zero page
  errors. One pre-existing test (`test_document_revision_status_e2e.js`) updated to assert the new
  trash semantics instead of the old hard-delete it was written against.
- Full suite: **104 files, 2470 checks, 0 failures**.

## PCC Architecture Upgrade — Phase 6 (Document/File Storage Engine): Storage Analytics & Orphan Detection, 2026-08-28

Started per Aditya's "Start storage analytics and orphan detection." Master upgrade prompt Section
28 (Storage Analytics: total storage, breakdown by type/project, largest files, duplicates) and
Section 29 (Orphan File Detection: a database record with no matching physical file, and a
physical file with no matching database record — "do NOT automatically delete orphan files, show
them first").

- **New pure calculation module, `src/js/storageAnalyticsEngine.js`** — no DOM, no store writes, no
  IndexedDB calls, same separation `scheduleBaselineEngine.js`/`duplicateService.js` already keep.
  `collectFileRecords(data)` is the single place that knows about every blob-bearing collection —
  `documents`, `daily_logs[].photos[]`, `vendor_documents`, `knowledge_base_articles` (only if a
  filename is set), `schedules` (only if a source file was imported), and the settings company
  logo — flattened into one unified `{id, source, sourceLabel, filename, fileSize, projectId,
  isDuplicate, trashed}` shape. A future new blob-bearing collection only needs one line added
  here, not scattered changes across the analytics/orphan logic. `summarizeStorage(records)` totals
  active storage (excluding trashed, which is reported separately — it's already hidden from normal
  use, so its space isn't "storage you're actively using"), duplicate bytes (active only — a trashed
  duplicate doesn't count twice), breakdowns by type and by project (an `__unassigned__` bucket
  catches records with no project), and the top 20 largest files. `findOrphans(records, blobIds)`
  compares the flattened record list against whatever `blobStore.listBlobIds()` resolves to.
  Deliberately uses each record's own declared `file_size` for the size breakdown rather than
  reading every blob's actual bytes from IndexedDB — opening every stored file just to add up sizes
  would be exactly the "load everything into memory" mistake the master prompt's Section 33 warns
  against. The one place actual blob bytes get read is a handful of orphan blobs' sizes for display,
  never the whole library.
- **New page, "Storage Management"** (`src/js/pages/storageManagement.js`, added under the existing
  Documents nav group) — summary cards (Total Storage Used, In Trash, Possible Duplicates), By Type
  and By Project breakdown tables, a Largest Files list, and a "Storage Integrity" panel with a
  **Scan Storage** button. Scanning only ever surfaces findings — deleting an orphan blob is a
  deliberate, per-item, confirmed action, never automatic, matching Section 29's explicit rule.
  Records with a missing file get no delete action at all: there's no file left to recover, so the
  only correct move is telling the person to review and decide whether to remove the record or
  re-upload it from its own page, not attempting an automatic "repair" that would have to invent
  bytes that don't exist.
- **Tests**: `tests/test_storage_analytics_engine.js` (13 checks) — pure-logic coverage of
  `collectFileRecords`/`summarizeStorage`/`findOrphans` across every collection type, trash/duplicate
  exclusion, the unassigned-project bucket, the largest-files cap, and orphan/missing-blob edge
  cases. `tests/test_storage_management_e2e.js` (27 checks) — jsdom end-to-end against the real
  bundled `index.html`: page rendering, breakdown tables, Scan Storage finding a real orphan blob
  and a real missing-blob record via `fake-indexeddb`, deleting an orphan (and actually removing it
  from IndexedDB, not just the UI), confirmation-decline safety, and a trashed document correctly
  excluded from the active total. Plus a real-Chromium Playwright smoke test exercising the same
  flow against the genuine `blobStore.js` IndexedDB path, confirming zero page errors end to end.
- Full suite: **106 files, 2510 checks, 0 failures**.

## PCC Architecture Upgrade — Phase 6 (Document/File Storage Engine): Content-Addressable Storage, 2026-08-28

Started per Aditya's "Complete the last part of Phase 6" — the final deferred item: deduplicating
identical files at the blob-storage layer itself, not just detecting them at upload time
(`duplicateService.js`'s existing SHA-256/name-size flagging stays exactly as it was; this is a
separate, lower-level change to how the bytes are actually stored).

- **`blobStore.js` gains a second IndexedDB object store, `content`**, keyed by a SHA-256 hash of
  (declared mime type + file bytes), each entry carrying a `refCount`. The existing `blobs` store —
  the public contract every caller already depends on, "keyed by the same id as its owning record" —
  is unchanged as an addressing scheme; a `blobs` record now either holds bytes directly (old shapes,
  or a fresh write when no strong hash is available) or a `{id, ref: hash}` pointer into `content`.
  `putBlob`/`getBlob`/`deleteBlob`/`listBlobIds`/`resolve` all still take/return exactly what they
  did before — no call site anywhere else in the app needed to change.
- **Mime is folded into the hash, not bytes alone** — two files with identical bytes but a different
  declared mime type get separate content entries, deliberately, since serving one back with the
  other's mime would be a real correctness bug, not a theoretical one.
- **Safety over cleverness, matching this engagement's own established discipline**: content-
  addressing only ever activates when a real SHA-256 hash is available (`window.crypto.subtle`, a
  secure context) — never `duplicateService.js`'s own name+size fallback, which is fine for a
  "possibly a duplicate, please review" UI badge but would be actively dangerous at the storage
  layer: two *different* files sharing a name and size would silently share stored bytes, corrupting
  one from the other's point of view. Without a strong hash, `putBlob` simply falls back to the
  pre-CAS direct write — safe, just not deduplicated.
- **Same opportunistic-upgrade discipline as the Gate 4 compression change**: an existing legacy
  record (`{id, data}` or `{id, mime, gz}`) is read as-is and only converted to a `{id, ref}` pointer
  the next time that id is re-saved, joining an existing content entry if its bytes already match one
  — no bulk rewrite, no forced migration. `DB_VERSION` bumps 1 -> 2 solely to add the `content` store.
- **Real test-script bug found and fixed while writing the real-Chromium smoke test, worth
  remembering**: the smoke test's own raw IndexedDB helper opened the database and immediately read
  from the (not-yet-created) `content` store *before* any `blobStore.putBlob()` call had gone through
  blobStore.js's own `onupgradeneeded` — on a genuinely fresh profile this created the database with
  zero object stores at all, since the test's own bare `indexedDB.open()` call had no
  `onupgradeneeded` handler of its own. Fixed with a one-line warmup `putBlob`/`deleteBlob` before
  any raw read — a reminder that a raw IndexedDB helper written for a *test* still has to respect the
  same "who actually creates the schema" question a real app does.
- **Tests**: `tests/test_content_addressable_storage_e2e.js` (24 checks, jsdom against the real
  bundled `index.html`) — jsdom's own `window.crypto.subtle` is `undefined` (confirmed directly, same
  fact this engagement hit during Bulk Import), so this file polyfills it with Node's real
  `require("crypto").webcrypto.subtle` to actually exercise genuine SHA-256 dedup/refcounting rather
  than only ever hitting the no-hash fallback: two/three/four ids sharing identical content collapse
  to one content-store entry with the correct refCount, refcounted cleanup on delete (partial and
  final), mime-based separation of otherwise-identical bytes, a true no-op on re-saving unchanged
  content (no refCount inflation), correct release/rejoin on overwriting content, legacy-record
  coexistence and opportunistic upgrade-and-join, and `listBlobIds()` never leaking a content-hash
  key. One check explicitly removes the polyfill to confirm the safe, non-deduplicated fallback still
  works. Plus a real-Chromium Playwright smoke test with real `crypto.subtle` under `file://`,
  confirming 3 identical uploads produce exactly 1 stored content entry (refCount 3) and refcounted
  cleanup on delete, with zero page errors. `tests/test_blob_compression_gate4_e2e.js` updated to
  open the raw database at version 2 (its own direct-open helpers needed the same version bump
  blobStore.js itself now uses); all 9 of its existing checks still pass unmodified otherwise.
- Full suite: **107 files, 2534 checks, 0 failures**.

**Phase 6 (Document/File Storage Engine) is now fully complete** — Bulk Import, Trash/Recycle Bin,
Storage Analytics, Orphan File Detection, and Content-Addressable Storage are all done. No further
deferred items remain from this phase.

## PCC Architecture Upgrade — Phase 7 (Advanced Scheduling): Calendar-Aware CPM + Date Constraints, 2026-08-29

Started per Aditya's "Start phase 7." Confirmed scope directly rather than guessing — prior
sessions' own notes on what "Phase 7" covered were inconsistent — and inspected the real engine
before proposing anything: `scheduleCpmEngine.js` was explicitly, deliberately calendar-naive
(plain calendar-day math, despite every activity already carrying a real `calendar_id` since
Phase 1), and never consulted `constraint_type`/`constraint_date` at all despite MSP/P6 import
populating both fields since Phase 2/3. Built both, calendar-awareness first, per Aditya's own
choice of scope.

**Calendar-Aware CPM.** `scheduleCpmEngine.js` can now respect each activity's own Calendar
(working days/holidays) instead of naive calendar-day arithmetic — new working-day-stepping helpers
(`isWorkingDay`, `advanceWorkingDays`/`retreatWorkingDays` for duration consumption,
`offsetWorkingDays` for relationship lag, `workingDaysBetween` for float) sit alongside the existing
day-number math, all bounded against a zero-working-day calendar looping forever.
- **Off by default** (`options.calendarAware`, backed by new `schedule.calendar_aware`, schema
  v61→v62) — the same reasoning Gate 21's `calculation_mode` already established: Phase 1's own
  migration already wired a default 5-day calendar onto essentially every existing activity, so
  defaulting this on would have silently recalculated every existing schedule's dates the moment it
  shipped. An explicit per-schedule opt-in (a new "Calendar-Aware Calculation" checkbox in Schedule
  Settings) is the only safe way to ship this.
- Duration is consumed in working days; a not-started activity's ES is normalized to the next
  working day first. A COMPLETED activity's `early_finish` is never renormalized — it exactly
  reconstructs the real `actual_finish`, since an observed historical fact isn't subject to a
  calendar model; an IN-PROGRESS activity's remaining-duration forecast IS calendar-aware, since
  that part is genuinely a forecast.
- Relationship lag applies in working days using the constraint's own target activity's calendar
  (the successor's, for an earliest-start constraint; the predecessor's, for a latest-finish
  constraint) — a documented, consistent convention, same spirit as this engine's pre-existing Free
  Float generalization, for the same reason: different commercial tools disagree on whose calendar
  governs a cross-relationship lag.
- Total/Free Float are reported in working days (not raw calendar days) once calendar-awareness is
  on, keeping float in the same unit duration is already expressed in.
- A missing/unresolved calendar, or one with zero working days (a real data-entry mistake), falls
  back to "every day is a working day" for that one activity, flagged with a warning — never a thrown
  error or an infinite search loop.

**Date Constraints** (follow-on, same session). Six of the eight standard constraint types are now
enforced when turned on: MSO (Must Start On), SNET/SNLT (Start No Earlier/Later Than), MFO (Must
Finish On), FNET/FNLT (Finish No Earlier/Later Than). ALAP (As Late As Possible) is read and carried
through import/export like every other type but deliberately NOT enforced — genuinely scheduling
ALAP requires seeding the forward pass from the backward pass's own late dates, real engineering
work of its own rather than a natural extension of the other six (all simple floors/ceilings on a
single pass); an ALAP activity calculates with ordinary ASAP logic instead, flagged as such, not a
silent gap.
- **Off by default** (`options.honorConstraints`, backed by new `schedule.constraints_enabled`,
  schema v62→v63) — identical reasoning to calendar-awareness: every MSP/P6 import since Phase 2/3
  has been silently populating these fields, so turning this on unconditionally would have silently
  recalculated every already-imported schedule. A second new checkbox, "Honor Date Constraints," in
  the same Schedule Settings form.
- Only ever applies to a NOT-STARTED activity's own ES — never overrides a completed or in-progress
  activity's real actual dates, the same principle calendar-awareness already follows.
- **Predecessor logic always wins in a genuine conflict** (e.g. a Must Start On date earlier than
  what predecessor relationships allow) — the same "the network's logic can never be violated"
  invariant this engine already applies everywhere (cyclic activities excluded rather than given
  meaningless numbers). The conflict is flagged as a warning, never silently resolved either way.
- Finish-oriented constraints (MFO/FNET/FNLT) translate into an equivalent start-side bound using
  the activity's own effective duration, calendar-aware when that's also on for the schedule. The two
  Phase 7 features compose but are independently switchable.
- **Tests**: `tests/test_schedule_cpm_engine.js` grew from 9 to 51 checks (18 calendar-aware, 15
  constraint-specific, plus combined calendar+constraint cases) — every expected date hand-derived
  against a real calendar (`date -d`) before writing the assertion, not guessed, and every one passed
  on the first real run. `tests/test_advanced_scheduling_calendar_aware_e2e.js` (new, 21 checks) —
  jsdom end-to-end against the real bundled `index.html`: seeding a Mon-Fri calendar and an imported
  Must Start On constraint, toggling both new Schedule Settings checkboxes through the real form, and
  confirming "Calculate Schedule" produces different, correct dates with each toggle on vs. off. Plus
  a real-Chromium Playwright smoke test confirming both features together (weekend-skipping AND a
  Must Start On constraint) produce correct dates with zero page errors.
- One real defect found and fixed while wiring this up, not left in: `data.calendars.filter(...)`
  at all 4 new call sites (`schedule.js` ×2, `delayImpactEngine.js`, `executiveCenter.js`) assumed
  `data.calendars` always exists — a valid partial `data` shape used by `test_delay_impact_engine.js`'s
  own fixtures doesn't set it, and threw. Fixed with `(data.calendars || [])` at all 4 sites.
- Full suite: **108 files, 2579 checks, 0 failures**.

**Deliberately not built this increment**: a Calendar management UI (creating/editing
working_days/holidays by hand) — calendars today still only come from the Phase 1 migration's
auto-created default, or a real MSP/P6 import; ALAP enforcement (see above); resource-constrained
leveling that actually reschedules activities (the existing `resourceLevelingEngine.js` only detects
over-allocation, doesn't resolve it) — a `Cost/EVM/Resource depth` candidate Aditya didn't pick this
round, not forgotten.

## PCC Architecture Upgrade — Phase 7 continued: Calendar Management UI, ALAP Enforcement, Resource-Constrained Leveling, 2026-08-29

Started per Aditya's "Start the open pieces of phase 7" — all three items deferred from the previous
increment, built together in the recommended order (calendar UI first, then ALAP, then leveling).

**Calendar Management UI.** A new "Calendars" tab in the Schedule module (scoped to the selected
*project*, like calendars themselves — not the selected schedule) with full add/edit/delete and
"Set as Default" — the working-days checkboxes and a simple add/remove holiday list, matching
`newCalendar()`'s own `working_days`/`holidays` shape exactly. A new "Calendar" field on the Activity
form lets any hand-built activity pick a project calendar, defaulting a brand-new activity to the
project's own default calendar (never forced — leaving it blank falls back to "every day is a
working day," per scheduleCpmEngine.js's own documented behavior). Deleting a calendar still
referenced by an activity is blocked with a clear message, not silently orphaning the reference.
- **Real bug found and fixed while building this, not shipped broken**: adding or removing a
  holiday has to rerender to show the updated list — but for a brand-new calendar,
  `window.PCC.store.newCalendar()` gets called fresh on every render (the same pattern every other
  "new X" form in this file already uses), so the name field and working-day checkboxes were
  silently reverting to their factory defaults the moment a holiday was added, discarding whatever
  the user had already typed. Fixed with a single durable form-draft object
  (`uiState.calendarFormDraft`) that survives across reranders, synced from the live DOM immediately
  before any handler that needs to rerender — caught by the test suite before this ever shipped.
- Tests: `tests/test_calendar_management_ui_e2e.js` (20 checks, jsdom against the real bundled
  `index.html`) — add/edit/delete/set-default, the Activity form's Calendar field and its
  project-default fallback, delete-blocked-while-referenced, and a hand-built calendar genuinely
  driving Calculate Schedule's real output. Plus a real-Chromium smoke test. One real test-fixture
  bug of my own found and fixed along the way: a 1-day task starting on a Thursday correctly gets
  `early_finish` on Friday even when Friday isn't a working day on that calendar — EF is an
  *exclusive* boundary (the day after the one working day actually consumed), not itself required
  to be a working day, exactly matching how the non-calendar-aware convention already worked; my
  first test draft wrongly expected it to skip to the following Monday and had to be corrected, not
  the engine.

**ALAP (As Late As Possible) Enforcement.** Genuinely schedules an ALAP activity at its own late
dates (zero float) instead of falling back to ASAP logic — the one deferred constraint type from the
first Phase 7 increment. `scheduleCpmEngine.js`'s forward/backward/float computation was extracted
into a reinvokable inner function (`runForwardBackwardFloat`) so it can run twice: a preview pass
(plain ASAP, no warnings pushed) discovers where each ALAP activity's own late-start date would
land, then a final pass anchors it there — a standard, documented two-pass approach, not a novel
invention. For the overwhelming common case (no ALAP activities in play) this is byte-for-byte the
same single pass the engine has always run — verified by re-running the full pre-existing 32-check
suite unchanged before writing a single new ALAP test.
- Predecessor logic always wins over an ALAP target in a genuine conflict (contrived but real: an
  actual-dated activity elsewhere leaves an ALAP activity with negative float in the preview pass) —
  flagged, never silently picked either way, the same invariant every other constraint type in this
  file already follows.
- Never overrides a completed/in-progress activity's real dates — only a not-started activity is
  eligible, matching every other constraint's own scope.
- Tests: `tests/test_schedule_cpm_engine.js` grew from 32 to 37 checks — an isolated ALAP activity
  correctly using up its slack, an ALAP activity with a real successor correctly not delaying it
  beyond what the network already required (and correctly becoming critical itself as a real
  consequence), the contrived predecessor-conflict case, and the off-by-default backward-compat
  check. All passed on the first real run. Extended `test_advanced_scheduling_calendar_aware_e2e.js`
  with a UI-level ALAP check (22 checks total). Plus a real-Chromium smoke test.

**Resource-Constrained Leveling.** `resourceLevelingEngine.js` gains
`levelResourceWithinFloat()` — the engine could only ever *detect* over-allocation before this;
this actually proposes a fix. A standard serial schedule-generation heuristic: activities needing a
resource are processed in ascending `total_float` order (least slack claims its natural slot first),
each placed at the earliest day on/after its own `early_start` where the resource has spare capacity
for its full duration, walking forward past a conflict but never past the activity's own
`late_start` — deliberately "leveling within float," never a resource-constrained *scheduling* that
extends the project finish. A conflict that can't be resolved within existing float is reported via
`unresolved`, not silently force-fit or ignored.
- **A genuinely useful integration with this same phase's own constraint work**: applying a
  leveling proposal sets a Start No Earlier Than (SNET) constraint at the proposed date, rather than
  writing `planned_start`/`planned_finish` directly — those fields don't feed the CPM engine's own
  ES computation at all, so a planned-date write wouldn't survive the next "Calculate Schedule"
  click, while a constraint genuinely does (reusing this phase's own constraint-honoring machinery
  instead of inventing a second, parallel "sticky override" mechanism). The new "Suggested Leveling"
  panel (Resources module, Leveling tab) computes proposals on demand via a button, shows each with
  its original/proposed dates and an "Apply" action, and separately surfaces any still-unresolved
  conflicts and any activities excluded because Calculate Schedule hasn't run for them yet.
- Only activities with a real `total_float`/`early_start`/`late_start` (i.e., already CPM-calculated)
  are eligible to move — one lacking those is excluded and reported, never guessed at, and its fixed
  (unmovable) demand still correctly contributes to the conflict.
- Scoped to one resource at a time, like every other function in this file — combining proposals
  across several resources so one doesn't silently conflict with another's own separate proposal is
  a real, separate, not-yet-built extension, stated plainly rather than glossed over. Calendar-naive,
  same as every other function here today.
- Tests: `tests/test_resource_leveling_engine.js` grew from 15 to 21 checks — basic resolution
  (the activity WITH float moves, the critical one never does), an unresolvable-within-float case,
  the CPM-not-yet-run exclusion, the `max_availability`-unset early exit, the no-conflict no-op case,
  and a resource_unavailability (leave) window correctly forcing a shift even with no competing
  activity. New `tests/test_resource_constrained_leveling_e2e.js` (16 checks) — the full real-UI
  loop: seed a genuine conflict, Suggest Leveling, Apply, re-run Calculate Schedule, and confirm the
  conflict is actually gone, not just cosmetically hidden. Plus a real-Chromium smoke test. Two real
  test-fixture bugs of my own caught and fixed while writing this: an initial fixture gave both
  competing activities identical, fully-overlapping spans, leaving no room within either one's own
  float to resolve the conflict at all (a genuine "unresolvable" case, not what the test intended);
  and a later assertion checked for the literal substring "Over-Allocated Days" anywhere on the page,
  which is also the ever-present KPI card label — fixed to check the count value and the
  detail-panel heading specifically.
- Full suite: **111 files, 2626 checks, 0 failures**.

**Phase 7 (Advanced Scheduling) is now fully complete** — Calendar-Aware CPM, Date Constraints,
Calendar Management UI, ALAP Enforcement, and Resource-Constrained Leveling are all done. No items
remain deferred from this phase. The master prompt's later phases (8-9) remain entirely unstarted.

## Post-Phase-5 Engineering Evolution — React Migration Pilot: Storage Management, 2026-08-30

A new, separate master prompt handed over 2026-08-30 ("PCC — Post-Phase 5 Engineering Evolution")
sets a long-term direction for the app: React frontend, a formal service/domain layer, Python
processing, MSP/P6/Excel maturity, and more — evolving PCC's architecture without rebuilding it.
Section 79 of that prompt requires inspecting the real codebase and producing a gap analysis
before any implementation; that inspection found most of the prompt's priorities already done or
substantially in place under this repo's own "PCC Architecture Upgrade" phase numbering (SQLite,
canonical schedule model, MSP/P6 interop, storage engine, advanced scheduling — see Phases 1-7
above) — the one large, genuinely unstarted priority was React (priority 1 of the prompt's own
§76 list). Aditya chose to start there.

**The real tension, surfaced and resolved before writing code**: CLAUDE.md's own standing rule is
"no framework, no npm deps for the app itself... one dependency-free file that opens via `file://`
with zero install" — in direct tension with the master prompt's "frontend → React." Reconciled by
distinguishing *build-time* tooling from the *shipped* artifact: `react/` gets its own
`package.json`/`node_modules`/esbuild step (dev/packaging-time only, mirroring `tests/`'s own
existing `npm install` convention), but its compiled output (`js/vendor/react-bundle.js`, React +
ReactDOM bundled directly in, no CDN) gets inlined into `index.html` by `build.js` exactly like
every other vendor library — the shipped `index.html`, and the Electron/Capacitor apps built from
it, still need zero runtime dependency and still open via `file://`/`content://` with nothing to
install. Aditya confirmed a real JSX/esbuild build step specifically because the actual delivery
targets (Windows exe, Android apk) already package a fully-built `index.html` — the "zero install"
promise was always about the end user, never about development tooling.

**Storage Management chosen as the pilot page** — self-contained, off the daily-use golden path,
already sits behind a clean, DOM-free domain engine (`storageAnalyticsEngine.js`), and exercises
real React concerns (async state, a list with a per-item action, a `window.confirm()` gate)
without a large surface area. Every other page stays exactly as it was.

- **Architecture**: `react/src/index.js` registers each migrated page's component onto
  `window.PCC.reactPages.<name>`. A small new vanilla file, `src/js/reactBridge.js`, is the only
  place that knows both "React" and "the router" exist —
  `mount(Component, props, container)`/`unmount()`. `router.js` gained exactly one addition:
  calling `reactBridge.unmount()` right before its pre-existing `outlet.innerHTML = ""` wipe, so a
  React page's effects get real cleanup on navigation instead of being silently abandoned — the
  route-registration contract every page module uses (`window.PCC.pages.<name>`) is completely
  unchanged, so all 29 other pages needed zero changes. The old `storageManagement.js` (previously
  ~300 lines of manual DOM construction) is now a ~10-line stub handing off to `reactBridge.mount`.
- **Service boundary** (master prompt §9: "React must not own core calculations"):
  `react/src/services/storageService.js` is a thin wrapper over the existing
  `window.PCC.storageAnalyticsEngine`/`blobStore`/`store` globals — the real calculation logic
  never moved out of `storageAnalyticsEngine.js`, matching this codebase's existing "pure,
  DOM-free engine" discipline (`scheduleCpmEngine.js`, `costEvmEngine.js`, etc. already followed
  this pattern before React existed here at all).
- **Real bug found and fixed, not hypothetical**: `js/vendor/jszip.min.js` leaks a global
  `setImmediate` polyfill onto `window`. React's scheduler package locks onto whatever scheduling
  primitive is present the moment it first evaluates — with jszip loaded first (its position in
  the pre-existing `JS_ORDER`), scheduler picked up jszip's polyfill, and every
  `createRoot().render()` afterward silently never committed: no thrown error, no console output,
  just a permanently blank page. Bisected vendor-script-by-vendor-script to confirm jszip
  specifically, then confirmed the fix: `js/vendor/react-bundle.js` now loads first in `JS_ORDER`,
  before jszip, so scheduler makes its choice while `setImmediate` is still genuinely absent.
  Confirmed independently in real Chromium (no such collision there) before concluding this was a
  jsdom-only symptom of a real cross-library bundling bug, not a jsdom limitation to shim around.
- **Real, confirmed (not jsdom-only) behavior change worth remembering for every future migrated
  page**: React 18's `createRoot().render()` commits its *initial* mount asynchronously — unlike
  every vanilla page's synchronous raw-DOM writes, and unlike legacy `ReactDOM.render`. Verified
  in real Chromium via Playwright, not assumed. `tests/test_storage_management_e2e.js` updated
  accordingly: any check reading DOM content immediately after a fresh `router.render()` on this
  route now awaits a flush first, the same accommodation this suite already makes for
  IndexedDB/FileReader/CompressionStream gaps in jsdom.
- Tests: `test_storage_management_e2e.js`'s existing 27 checks all pass against the migrated page
  unchanged in substance (7 gained a `flush()` for the reason above). A real-Chromium Playwright
  smoke test confirmed the full click-through (heading, summary cards, Scan Storage, orphan/missing
  findings, navigate-away-and-back to confirm mount/unmount) with zero page errors.
- Full suite: **109 files, 2626 checks, 0 failures**.

**Deliberately not built this round**: no other page migrated yet (one pilot, proving the pattern,
per the master prompt's own §7 progressive-migration principle — not a full-app rewrite); no
reusable component library beyond what this one page needed (§10's DataTable/FilterBar/etc. stay
deferred until a second migrated page's real needs justify them, per §5's "don't over-implement");
no TypeScript yet (§11 — same "don't add it merely to rename files" discipline, revisit once
there's enough React surface for type contracts to earn their keep); Python, OpenPyXL, and PDF
processing (§27-31, §48) remain entirely untouched, exactly as scoped.

## Post-Phase-5 Engineering Evolution — React Migration Complete, 2026-09-03

Following the pilot above, the rest of the app was migrated one page at a time (Batches A-F),
each batch rebuilt and full-suite-verified before the next started, per the master prompt's own
progressive-migration principle. **Every vanilla-JS page in `src/js/pages/` is now migrated to
React** except `schedule.js` (~8,200 lines, the app's single largest and most stateful module —
Gantt rendering, drag-based editing, CPM recalculation triggers) — an explicit, deliberate
decision to hold it back for its own dedicated later gate rather than fold it into this sweep, not
an oversight or a scope cut.

Batches, in build order: **A** (actionCentre, documentTypes, projectLookahead), **B**
(settings, myWork, lessonsLearned, knowledgeBase, organizations, delayRecoveryDashboard), **C**
(decisionRegister, dashboard, projectWorkspace), **D** (reports, risks, commitments,
changeOrders, rfis, dailyLog, meetings, cost — the largest batch), **E** (resources), and **F**
(portfolio, vendors, documents, executiveCenter — the "big four": the largest, most calc-heavy
remaining pages, closing out the migration). Every batch followed the pilot's established
component + service + thin-stub pattern with zero changes to the router's route-registration
contract, so no unmigrated page ever needed touching.

**Real bugs found and fixed along the way** (beyond the pilot's jszip/`setImmediate` collision and
async-initial-mount findings, both still current — see the pilot section above):
- **A store snapshot returned as a shared, mutated-in-place reference silently breaks a
  `useState`-based refresh.** `store.js`'s `get()` always returns the *same* module-level object;
  a service's "read the current state" function that forwarded it directly gave React a value
  `Object.is`-equal to what it already had, so a mutation (e.g. deactivating a record) never
  triggered a re-render until an unrelated state change forced one. Fixed with a fresh top-level
  wrapper object (`Object.assign({}, store.get())`) on every call — first hit and fixed during the
  Document Types migration (Batch A), then intentionally carried forward as the standard pattern
  for every later service's own refresh function.
- **A React-controlled checkbox needs a real click, not a raw `.checked` assignment.** A direct
  comparison in real Chromium confirmed `.checked = true` + a dispatched event does not reliably
  reach a controlled checkbox's `onChange` the way `el.click()` — the actual interaction a user
  performs — does. Standardized across every migrated page's test coverage.
- **A one-shot "pending prop" cross-page navigation channel (e.g. "create this record prefilled
  from that meeting") must be consumed inside the initial `useState` lazy initializer, never a
  `useEffect`.** `flushSync` only forces the very first `render()` synchronous; an effect still
  runs in React's later, separate passive-effects pass even on first mount, so a `useEffect`-based
  consumer left a real caller seeing the plain list for one tick before the prefilled form
  appeared. Found and fixed on Lessons Learned (Batch B).
- **`router.js`'s `suppressNextHashRender` is a single boolean, not a queue** — two back-to-back
  `go()` calls with no tick between them can leave the second navigation's hashchange
  unsuppressed, firing an extra render that can silently discard an already-consumed pending prop.
  Confirmed as a real edge case only *programmatic* back-to-back calls (i.e. test code) can hit —
  a real user's two clicks always have wall-clock time between them — so fixed in the affected
  tests (an `await flush()` between navigations), not in the shared router itself, per the
  master prompt's own regression caution doubling for a file every page depends on. The same
  single-flag race was later found to leak *across* separate test blocks too, not just within one
  (jsdom dispatches `hashchange` as a real queued macrotask), fixed the same way.
- **A DOM event's `currentTarget` is nulled out once its own listener phase completes, per spec** —
  real Chromium/jsdom behavior, not a quirk. Documents' resize-handle drag handler referenced
  `currentTarget` inside a later-firing `mouseup` handler registered during the original
  `mousedown`, which threw once that reference had already gone `null` — fixed by capturing the
  actual DOM element into a local variable at mousedown time instead of relying on the event
  object later.
- **Conditional early-return branches wrapping a stateful child component remount it, discarding
  in-progress state.** Documents' upload form and bulk-import panel were each rendered inside
  separate empty/non-empty branches of the page's top-level `return`; an operation that itself
  flipped the branch mid-flight (e.g. a bulk import completing and creating the first document)
  remounted the panel and wiped its own just-finished summary before the user ever saw it. Fixed
  by rendering both panels once, at a single fixed tree position, above a computed `body` variable
  that does the branching — matching the original vanilla page's own render structure.
- **Executive Center's Management Pack JSX reimplementation drifted from the original vanilla
  output** — a first pass through the section content (kpis, schedule + critical-path sub-section,
  status-date, delay/recovery detail table, schedule-performance-score labeling, cost +
  commitments sub-section, EVM's VAC row, and every register section's per-record tables) diverged
  from what the original computed and rendered. Caught by a test assertion on one specific label,
  but the actual drift was far broader than that one string once the JSX was compared line-by-line
  against the real original, recovered via `git show HEAD:src/js/pages/executiveCenter.js` before
  its stub rewrite was committed. Fixed by rewriting the section to match the original precisely.

Full suite: **2626 checks passing, 0 failures**, across every test file the suite runs. Verified
in real Chromium (not just jsdom) on Executive Center specifically — Overview, a full Weekly
Review capture, and Management Pack generation — with zero console errors. Merged to `main`
2026-09-03.

**Still open, explicitly deferred, not an oversight**: `schedule.js` itself (see above); no
TypeScript yet; Python/OpenPyXL/PDF processing untouched; no reusable component library beyond
what each migrated page's own needs justified.

## Post-Phase-5 Engineering Evolution — React Migration Batch G (schedule.js), 2026-09-03

`schedule.js` — held back from the sweep above for its own dedicated gate — is now migrated too.
**Every vanilla-JS page in `src/js/pages/` is React now; there is no remaining unmigrated page.**
At ~8,192 lines (bigger than Batches D+E+F combined) across 7 tabs (Activities, Gantt, WBS,
Relationships, Calendars, Baselines, What-If), interactive SVG drag-editing, 3 file-import formats
(Excel/MSP XML/P6 XER), and 39 dependent test files, this was the single largest and riskiest page
in the app — built in one continuous push (`AskUserQuestion`: "One continuous effort
(Recommended)") across 6 internal stages plus a cutover sweep of every dependent test file, same
component + service + thin-stub pattern as every prior batch, zero changes to the router contract.

New bug classes beyond what the Batches A-F section above already documents: a React service
module referencing a domain-engine constant at its own top level crashes on boot, since
`react-bundle.js` loads before that engine in `build.js`'s `JS_ORDER` (fixed via lazy accessor
functions, never a module-level constant); a conditional early return placed before a `useEffect`
is a real "Rendered more hooks than during the previous render" crash, not just a lint nicety
(`GanttChart`'s virtualization effect had to be hoisted above its own "no dated activities" early
return); and — the most consequential one — UI/UX Overhaul Gate 7's "Side-by-Side Views" layout
(the Activity Detail Panel sitting next to the Gantt chart, not stacked above it) was silently
dropped entirely during the initial port, caught only because that gate had its own dedicated test
file (`test_uiux_gate7_focus_resize_sidebyside_e2e.js`) — a reminder that a page's UI/UX-gate test
coverage needs the same re-verification as its domain-logic coverage during a migration, not just
the latter. See HANDOFF.md's own Batch G section for the full list (7 distinct bug classes) and
every fix's detail.

Full suite: **2626 checks passing, 0 failures** — same total as Batches A-F, since this round's
work was entirely fixes to the 39 already-existing Schedule-dependent test files, not new ones.
Verified in real Chromium via Playwright: Gantt drag-move (confirmed the exact expected date
shift), the restored side-by-side detail panel, Document Readiness/Linked Records/Recovery
Actions/Delay Records sections, Import Schedule, Save Baseline + Compare to Current, the What-If
tab, and Edit Excel's disabled-state gating — zero console errors. Merged to `main` 2026-09-03. A
zip handoff package (`index.html`, `README.md`, `manifest.json`, `icons/`, empty `data/`/`files/`
placeholders) was compiled and verified byte-for-byte plus a fresh real-Chromium `file://` boot
before being sent.

**With this gate closed, the entire React migration phase from the original Post-Phase-5
Engineering Evolution master prompt is done, with no remaining exceptions.** No committed-to next
priority as of this write-up — TypeScript (§11), Python/OpenPyXL/PDF processing (§27-31, §48), and
a reusable component library all remain open per that prompt's own §76 order, not started without
a fresh scoping conversation first.

## Richer Excel I/O (ExcelJS), 2026-09-03

The "Python + OpenPyXL" backlog item above got a real scoping conversation and came out
differently: OpenPyXL is Python, and this app ships as one dependency-free `index.html` — Python
can't run there without Pyodide, a server, or treating it as a dev-only tool never shipped to end
users. The actual capability gap (SheetJS reads/writes `.xlsx` as raw values only — no formulas,
styling, or merged cells) is a pure-JS problem, so **ExcelJS** (vendored at
`src/js/vendor/exceljs.min.js`, wired into `build.js`'s `JS_ORDER` right after `xlsx.core.min.js`)
now handles the one place that actually writes a workbook: the Schedule module's in-app Excel
Editor. Its regenerated file now has a bold/frozen header row, real Excel date cells for Planned
Start/Finish, and a real percent-formatted cell for % Complete — a genuinely well-formed
spreadsheet, not a bare grid of strings. Schedule import parsing, Documents' preview, and the file
viewer's spreadsheet preview stay on SheetJS, unchanged — none of them write files or benefit from
styling. See HANDOFF.md's own write-up for the full detail, including two new cross-realm testing
gotchas found along the way. Full suite: 2626 checks, 0 failures; verified in real Chromium too.

## TypeScript conversion — started, strict mode, 2026-09-03

Started per Aditya's own explicit direction, in strict mode from day one rather than loosened-
then-tightened-later — retrofitting strict mode onto an already-converted codebase is its own
separate, harder migration than just starting strict when there's nothing to retrofit yet.
TypeScript lives in `react/src/` only; the vanilla `src/js/` domain engines stay untouched and
un-type-checked, described to the TypeScript side only via hand-written `.d.ts` declarations
(`react/src/types/pcc.d.ts`) covering exactly the `window.PCC.*` functions a converted page
actually calls — not all of them upfront. **Storage Management** (the same page that piloted the
original React migration) is the TypeScript pilot too: small, self-contained, converted 1:1 with
zero behavior change, all 27 of its existing tests pass unchanged. `node build.js` now runs
`tsc --noEmit` before bundling, so a real type error fails the build instead of silently shipping
— esbuild strips types without checking them. Full suite: 2626 checks, 0 failures; verified in
real Chromium too. See HANDOFF.md for the full write-up, including how the next page conversion
should extend the `.d.ts` boundary.

## TypeScript conversion — COMPLETE, all pages, Batches A-G, 2026-09-04

Ran to full completion in one continuous push from the pilot above, batch by batch (A through G),
each batch fully verified — `tsc --noEmit`, `node build.js`, and the full test suite — before the
next started. Every page/service pair in `react/src/` is now strict-mode TypeScript: actionCentre,
documentTypes, projectLookahead, settings, myWork, lessonsLearned, knowledgeBase, organizations,
delayRecoveryDashboard, decisionRegister, dashboard, projectWorkspace, reports, risks,
commitments, changeOrders, rfis, dailyLog, meetings, cost, resources, portfolio, vendors,
documents, executiveCenter, vendorPerformanceCentre, documentControlDashboard, and — last, as
planned, since it's by far the largest page/service pair in the app — schedule (`Schedule.tsx`,
4,273 lines, and `scheduleService.ts`, 1,902 lines): WBS/Activities/Relationships/Calendars CRUD,
the Excel/MSP-XML/P6-XER import-export pipeline, the Excel Editor, the pointer-drag Gantt chart,
the Activity Detail Panel's linked-records/document-readiness/recovery-actions/delay-records
sections, and Baselines/What-If. `src/js/` (the vanilla domain engines) stays deliberately
unconverted throughout, described to the TypeScript side only via `react/src/types/pcc.d.ts`'s
incrementally-grown ambient declarations — the same scope boundary the pilot established.

Final verification: full suite **2,627 checks across 109 test files, 0 failures** — confirmed
twice, once against the working tree and, after pushing, again independently against a fresh
`git worktree` checkout of the pushed branch (catching and fixing a `git add`-related staging bug
along the way; see HANDOFF.md for the full account). Real-Chromium spot-check via Playwright
across eight of the converted routes: zero console/page errors. See HANDOFF.md for the complete
write-up, including the two real bugs this conversion caught (a `null`-vs-`undefined` type
looseness that briefly broke a document-requirement guarantee, and the `git add` staging issue).

## Layout-aware PDF text extraction, 2026-09-04

Post-Phase-5 Evolution's "PDF processing" line item. Inspection before proposing (this repo's own
standing discipline) found the obvious reading — OCR for scanned/image-only PDFs — explicitly
excluded by the original Tier 2 spec ("do not implement AI, OCR, document parsing"); surfaced that
conflict rather than building it, and Aditya picked a real, non-OCR gap instead: `extractPdf()`
joined every text item pdf.js returns with one fixed space, so extracted text read as a single
run-on string with no line breaks regardless of the PDF's actual layout. Fixed with a new
`reconstructPdfPageText()` that uses pdf.js's own per-item `hasEOL` flag and position data to
preserve real line breaks (including ones pdf.js doesn't flag, via a vertical-position-jump
fallback) and turn large horizontal gaps into extra spacing, a cheap approximation of column
separation — no OCR, no new library. New end-to-end test coverage for PDF extraction (previously
zero), verified against both a stubbed and the real vendored `pdf.js` in actual Chromium. Full
suite: 2,630 checks, 0 failures. See HANDOFF.md for the complete write-up, including a real
Playwright gotcha (the Documents page renders two file inputs at once, and a generic
`input[type=file]` locator silently grabbed the wrong one).

## Mobile & Desktop Packaging — Release Build Playbook: Windows EXE + Android APK (2026-09-08)

Both installers had already been built successfully in earlier packaging gates (see "Gate 1:
Desktop (Electron)" and "Android Release Signing" above), but the actual environment requirements
and repeatable steps had only ever lived scattered across `HANDOFF.md`'s dated session write-ups —
a fresh sandbox container starts with neither Wine nor an Android SDK, so every new session was
re-deriving the same setup from scratch. This entry (and matching sections added to `CLAUDE.md`
and `HANDOFF.md` the same day) is a single documented reference so that stops happening. No app
code changed — only the two release version numbers were bumped (Android `versionCode` 4→5/
`versionName` "1.3"→"1.4", Electron `packaging/package.json` 1.3.0→1.4.0) ahead of the builds, per
the standing per-release-build convention.

**Windows requirements**: `cd packaging && npm install`, plus Wine — both `wine64` **and**
`wine32:i386` (NSIS's installer stub is a 32-bit PE binary; `wine64` alone silently produces a
non-functional installer). Build with `node scripts/copy-app.js && npx electron-builder --win`
from `packaging/` — the plain `npm run electron:build` script has no `--win` flag and
electron-builder defaults to the host platform without one, which on a Linux sandbox means it
silently builds a Linux AppImage instead, no error raised. No code-signing certificate by
standing decision (personal use only; the "Unknown Publisher" warning is expected).

**Android requirements**: JDK 21 + an Android SDK (`platform-tools`, `platforms;android-36`,
`build-tools;36.0.0`) under `ANDROID_HOME`, and — the one that actually blocks a real release
build — the project's dedicated signing keystore at `packaging/android/android/app/pcc-release.jks`
+ `keystore.properties` (gitignored, never committed; Aditya holds the only backup and re-supplies
it to a fresh container). Bump `versionCode`/`versionName` first, then `cd packaging/android &&
npm install && npm run android:build:release`.

**Two new environment gotchas found this round, on top of the Wine/Android-SDK bootstrapping
already documented in earlier gates**: installing `wine32:i386` on a sandbox that also has a PHP
PPA enabled (this one does, for unrelated tooling) can silently remove the `wine`/`wine64` (amd64)
packages as collateral — a version mismatch in `libgd3` between the PPA's amd64 build and the
plain Ubuntu archive's i386 build, fixed by explicitly pinning both architectures to the same
`libgd3` version before (re)installing wine. And Maven Central returned HTTP 429 (Too Many
Requests) on the first two `assembleRelease` attempts against a cold Gradle cache — checked the
sandbox's own network proxy status first (no relay failures reported there) before concluding this
was genuine upstream throttling, which resolved itself on the third retry as Gradle's local cache
filled in from the earlier partial successes.

Both artifacts verified the same way prior packaging gates established — not just "it built":
`apksigner verify --verbose`/`--print-certs` confirmed the APK's signer certificate SHA-256
matches the keystore backup's own documented fingerprint exactly, `zipalign -c -v 4` passed, and
the Windows `.exe`'s embedded `app.asar`'s `index.html` was diffed byte-for-byte against the fresh
repo-root build. Delivered directly: the ~10.4MB signed APK as one file, the ~106MB `.exe` split
into 5 parts via the standing `split -b 25M -d -a 2` convention with the reassembled file's
SHA-256 verified to match before sending.

## One-Way Hourly Data Mirror + Storage Architecture (Windows → Android), 2026-09-09

Four-phase session: a real Windows installer wizard (Gate 1's Electron app previously required
manual setup), a storage-relocation option (moving the app's data folder without losing data),
consolidating `blobStore.js` and `scheduleBaselineStore.js` into one shared IndexedDB database
(`sharedIndexedDb.js`) instead of two separate ones, and the actual feature: a one-way, read-only,
hourly data mirror from Windows to Android, gated behind `settings.sync_mirror_enabled`
(schema v65). Windows silently writes a full `buildExportJson()` snapshot to a user-configured
folder roughly hourly plus once on quit, via a new IPC bridge
(`packaging/electron/preload.js`/`main.js`) since a contextIsolated renderer has no direct
filesystem access otherwise; the user points their own sync tool (Syncthing, etc.) at that folder
themselves — this app never installs or knows about any sync transport, by design. No write-back
path exists anywhere, deliberately — a prior "mark meeting complete from phone" idea was scrapped
for this simpler, safer scope.

The Android read side (pull-to-refresh, reading a fixed `Documents/PCC-Mirror/` path) originally
shipped as part of the main Android app itself — **this was reversed one day later, see "3-App
Split" below**; the main app has no mirror-reading capability anymore.

**Superseded 2026-09-24 (At a Glance 1.9):** the fixed-path read never worked on Android 11+
(scoped storage hides another app's non-media files from an app with no storage permission). The
phone app now asks the user to choose the sync folder once with Android's own folder picker, and
keeps read-only access to it. See "At a Glance: choose the mirror folder" at the end of this file.

Two real bugs worth remembering from this session, both root-caused with actual repro scripts, not
assumed: (1) `req.oldVersion` inside an IndexedDB `onupgradeneeded` handler is always `undefined` —
the real property lives on the `event` argument, not the `request`; (2) an unclosed legacy database
connection during the migration check caused a genuine 7-minute test hang (IndexedDB's `onblocked`
semantics block any later attempt to reopen that database at a different version) — fixed with a
`readAllThenClose()` helper. The Windows write path and quit-hook were separately verified against
a real running Electron instance (Xvfb + `--remote-debugging-port` + Playwright's
`connectOverCDP()`), not just jsdom mocks — see `HANDOFF.md`'s own write-up for a real testing
gotcha found there (`window.close()` via CDP doesn't reliably reach `BrowserWindow`'s `'close'`
event; a temporary debug IPC channel calling `win.close()` from the main process directly is the
fix for testing it, not for the shipped code, which was already correct).

## 3-App Split — Standalone "At a Glance" Mirror App, 2026-09-09/10

The mirror feature above shipped with the Android read side built into the main app — Aditya asked
to change that before it went out: three separate apps instead (Windows full editing, the main
Android app full editing with the mirror-reading capability removed entirely, and a new, genuinely
separate, minimal, **strictly read-only** Android app, "PCC At a Glance"), confirmed via
`AskUserQuestion` before building. Built as three explicitly gated phases (each stopped and
reported before the next began, a standing instruction Aditya added mid-session after a first
draft plan omitted it) — see `CLAUDE.md`'s "One-way data mirror + the 'At a Glance' mirror app"
section for the standing architecture reference and `HANDOFF.md`'s three dated sessions for the
full build/debug history; this entry is the rationale summary.

**The core tension**: "genuinely separate, minimal app" vs. "reuse the real page components/
services unmodified, no forked business logic." Resolved by reusing `Dashboard.tsx`/`MyWork.tsx`/
`ActionCentre.tsx`/`Portfolio.tsx` and their real services completely unmodified (plus the real
`store.js`/`projectContext.js`/`notifications.js`, loaded as plain scripts) while genuinely
reimplementing only the two pieces that have no main-app equivalent (a 4-tab router, the
Company/Client/Project context switcher) and safe-no-op-stubbing everything else those reused
components touch that has no meaning in a 4-tab app (meetings/rfis/schedule/etc. "jump to full
record" navigation). Result: a single self-contained `mirror-app/index.html` at roughly 11% of the
main app's size — genuinely smaller, not just a restricted relaunch of the same bundle. Packaged
as its own Capacitor Android project (`packaging/android-mirror/`, distinct `applicationId` so it
installs alongside the main app) with its own dedicated signing keystore, per explicit instruction
— the two apps stay independently signable rather than sharing one identity.

**A real bug-fix round followed real-device installation**, and it's the more instructive part of
this entry: a write guard that silently reverted content mutations shipped once, was reported
still broken, and the actual bug was a shallow reference-preservation instead of a deep clone —
`data.projects.push(...)` (this codebase's pervasive in-place-mutation convention) mutated the
"preserved" reference right along with the live data, so "restoring" it was a no-op. A
`MutationObserver` meant to hide the now-pointless "+ Add Project"/"Edit"/"Archive" buttons had the
same shape of bug — it watched a DOM node that got destroyed and recreated on every mirror refresh
(a deliberate `key={refreshTick}` remount design), orphaning the observer after the very first
refresh. Both were caught only by re-verifying against the *exact* mechanism directly (the real
mutation pattern via `window.PCC.store.update()`, real `offsetParent` checks per button) instead of
a broader click-through pass that happened to look fine. Separately, both Android apps' launcher
icons turned out to still be Capacitor's own stock placeholder on real devices — `icon-only.png`
alone only feeds the legacy icon path, never the Android 8+ adaptive icon layers real devices
actually render — fixed by supplying `icon-foreground.png`/`icon-background.png` too, verified by
opening the regenerated PNG directly rather than trusting a successful build. See `CLAUDE.md`'s
mirror-app section for the standing reference on all of this, since it's the kind of thing a fresh
session needs before touching `mirror-app/` or either Android project again.

## Locked build order (unchanged)

**Tier 1** (complete): Portfolio → Documents → Daily Site Log → Risk/Issue Register → Meetings →
RFI/TQ → Change Management → Basic Reporting → Backup & Recovery

**Tier 2** (complete — Schedule import, CPM/float engine, interactive Gantt, Cost Tracking, the
EVM engine, and Resource Management are all done): Schedule import (Excel/MSP first) + CPM/float
engine + Gantt (visualization, then Gate 8's editing) → Cost tracking → EVM engine → Resource
Management (Gate 11 — register + assignments + cross-project leveling, no cost linkage)

**Project Executive Center** (Gate 9, done) — sits above Tier 2 rather than inside its original
line items, per the architecture this gate was built against: Project → the operational modules
(Schedule/Cost/Risk/RFI/Change/Meetings/etc.) → **Project Executive Center** → Management Pack.
Consumes Tier 2's data, adds nothing that duplicates it. Portfolio-level executive dashboard
enhancements beyond what Dashboard already shows (portfolio-wide filtering by client/country/
sector/PM/date range) are still open — noted as follow-on work, not done here.

**Activity Linking** (Gate 10, done) — Risk/Issue/Opportunity, RFI/TQ, Meetings, Documents, Daily
Log, and Change Orders can each optionally link to one Schedule activity, surfaced bidirectionally
(each register's own details, and the Gantt's Activity Detail Panel's Linked Records section).

**In-App Excel Editor** (Gate 12, done) and **Vendor Management** (Gate 13, done) — both directly
requested ad hoc additions, same footing as Executive Center/Activity Linking above rather than
line items on the original locked Tier 2/3 list. Built in a separate parallel session alongside
Gates 8-11 and reconciled into `main` together with them (see each gate's own write-up above for
the schema-numbering note on how the reconciliation renumbered them).

**Document Control** (Gates 14-28 = Document Control gates 1-14 of a separate 14-gate sub-spec —
**the entire sub-spec is now complete**) — same footing as Executive Center/Activity
Linking/Vendor Management above: a directly requested, explicitly incremental upgrade to
Documents, not a Tier 1/2/3 line item. The Master Document Repository (the type taxonomy, Gate
14), Project-Specific Document Requirements (which types apply to which project, Gate 15),
Classification + Nomenclature (document-level metadata + a non-blocking naming-convention check,
Gate 16), and Status + Version Control (a lifecycle status plus real revision history, Gate 17)
are built; **Gate 18** then reworked Gate 14/15's UX per direct user feedback — requirement
selection moved into the Add/Edit Project form itself, availability became a computed status
instead of anything stored, and ten project-setup-flavored document types were added to the
master repository. **Gate 19** added a manual, optional planned submission date per requirement,
with a computed Overdue status alongside Available/Required. **Gate 20** added an optional
assigned vendor per requirement, reusing the existing Vendor Management module rather than a
second register. **Gate 21** added an optional link from a requirement to one of the project's own
Schedule activities — purely a link, no date derived from it either way. **Gate 22** added an
optional lead time that, combined with Gate 21's link, computes a suggested due date — applied
only via an explicit "Use" action, never automatically. **Gate 23** added a "Document Lookahead"
tab to Vendor Management's existing Vendor Profile page — a read-only view of every requirement
assigned to that vendor, across all their projects, sorted soonest-due-first. **Gate 24** added a
"Document Readiness" section to the Schedule module's Activity Detail Panel — reads Gate 21's
activity link in reverse, flagging an activity NOT READY the moment any one of its governing
requirements isn't yet Available; purely informational, never enforced. **Gate 25** added a
portfolio-wide "Document Reminders" panel and two KPI cards to the Dashboard — this app's in-app
equivalent of push/email notifications, since it has no server or network channel for either.
**Gate 26** added a new "Document Control Dashboard" page — portfolio-wide compliance KPIs plus
worst-first breakdowns by project and by document type, distinct from Gate 25's time-sensitive
reminders panel. **Gate 27** added a sixth auto+override section, "Document Control Status," to
Executive Center's existing per-project Executive Summary — reusing Gate 9's proven pattern
verbatim, and flowing automatically into the Project Snapshot and Management Pack print views
since both already iterate the same section list generically. **Gate 28** — the sub-spec's final
gate — added a "Document Control Compliance" section to the existing printable Portfolio Summary
Report, completing it alongside its pre-existing Risk/RFI/Change Order sections. See Gates 14-28's
own write-ups above for the full detail on each.

**Tier 3 (deferred until Tier 1 is in daily use):** AI Document Processing, Knowledge Base, AI Project
Assistant, Lessons Learned, final polish

## Next phase

**PCC Architecture Upgrade**: Phase 0 (Inspection & Baseline), Phase 1 (Canonical Schedule Model,
schema v61), Phase 2 (Microsoft Project XML **import and export**), Phase 3 (Primavera P6 XER
**import and export**), **Phase 5 (SQLite)**, and **Phase 4 (Schedule Versioning & Comparison) are
complete** — see their own sections above for the full detail on each. Both file-interoperability
phases round-trip through PCC's own import/export for every field either side handles; opening an
exported file in the *real* authoring tool itself is unverified for both (no MS Project or Primavera
P6 installation available in this environment) — a materially bigger open question for the P6/XER
side, documented as such rather than downplayed. Phase 5 now has a real, two-way "Full Backup
(SQLite)" — create and restore, byte-for-byte, including document/photo files, proven with real
blobs, a real browser, and a real independent SQLite tool — but **by explicit, deliberate design,
not an oversight**, the live app's actual data layer remains `store.js`/localStorage; there is no
live continuous SQLite read/write path, and whether to ever build one remains entirely Aditya's
future call. Phase 4's own inspection found the pre-existing Gate 22 ("Baseline & Schedule Revision
Control") already covered most of what Sections 51/52 ask for; the increment closed the three
genuine gaps found (calendar changes, constraint changes, and a holistic critical-path-movement
metric) rather than rebuilding what already worked.

**Phase 6 (Document/File Storage Engine) is now fully complete** — Bulk Import, Trash/Recycle Bin,
Storage Analytics, Orphan File Detection, and Content-Addressable Storage are all done (see their own
sections above). No items remain deferred from this phase. Trash's own build surfaced a real
cross-cutting defect worth remembering: 17 call sites across 11 other page modules read
`data.documents` with no concept of "hidden," so a trashed document would have kept counting
everywhere (compliance requirements, reports, Executive Center, Portfolio attachments, duplicate
detection) — all fixed as part of this phase, not left as a known gap; worth remembering for any
*future* field that needs to hide a record from view — grep the collection app-wide, don't assume the
one page you're working in is the only consumer.

**Phase 7 (Advanced Scheduling) is now fully complete** — Calendar-Aware CPM, Date Constraints,
Calendar Management UI, ALAP Enforcement, and Resource-Constrained Leveling are all done (see their
own sections above). No items remain deferred from this phase. The rest of the master prompt's later
phases (8-9) remain unstarted — confirm scope/direction before beginning any of them, the same gate
discipline every other roadmap on this page already follows.

**A new, separate master prompt (Post-Phase-5 Engineering Evolution, 2026-08-30) set a longer-term
architecture direction — React, a formal service layer, Python processing, MSP/P6/Excel maturity,
and more.** Its own required first step (inspect before implementing) found most of its priorities
already done under this repo's "PCC Architecture Upgrade" phases above; **React was the one large,
genuinely unstarted priority, and its migration is now complete in full** — starting from one pilot
page (Storage Management) behind the existing router with zero changes to any other page's
contract, then progressively through Batches A-F, then Batch G (`schedule.js`, the one page held
back for its own dedicated gate) — every vanilla-JS page in `src/js/pages/` is React now, with no
remaining exceptions. A formal `react/` build step produces `js/vendor/react-bundle.js`, and every
page follows the same thin service-layer pattern (`react/src/services/*.js`). See the pilot
section and the "React Migration Complete"/"Batch G" sections above for the full detail, including
every real bug found and fixed along the way. Python, OpenPyXL, PDF processing, and TypeScript all
remain entirely untouched — next priorities per that prompt's own §76 order, not started without a
fresh scoping conversation first, the same gate discipline every roadmap on this page already
follows.

**Tier 2 is complete, and the entire 14-gate Document Control sub-spec Aditya handed over is now
built** (Gates 14-28) — no gates from that spec remain. A new, separate roadmap started with Gate
29 (Planner Action Centre), continued with Gate 30 (Project Lookahead), Gate 31 (Management
Attention), Gate 32 (Activity → Vendor), and Gate 33 (Meeting Action → Control Linking), all
2026-08-19 — see each gate's own write-up above for the inspection findings and detail behind
them. **Tier A (Daily Planner Value) and Tier B (Control Integration) are both now complete** —
Tier B turned out to be half pre-existing (Schedule→Activity, Activity→Risk/Issue/RFI) and half
built this session (Activity→Vendor, Meeting Action→Control Linking). The roadmap's own next gate
is **not yet started or scoped** — per its explicit gate discipline, each gate gets proposed in a
short paragraph and confirmed before building, one at a time. Tier C (Project Performance) is the
likely next area — Progress Management, Vendor Performance Centre, Delay & Recovery Management,
Decision Register — but a fresh inspection is needed first, the same way Tier B's inspection found
half its gates already done; Tier C hasn't been checked against the real code yet.

Other open items, none blocking daily use: rate × usage from
Resource Management feeding Cost Tracking/EVM (explicitly deferred, Gate 11); a
persisted/logo-customizable report-template system; portfolio-level executive dashboard filtering;
10,000+ activity Gantt virtualization; per-activity linking extended to Resource Assignments' own
sub-fields if that turns out to matter in practice; Vendor↔Cost/Schedule integration beyond the
current Vendor↔Project/Meeting/RFI/Risk links, if that turns out to matter in practice; the
Document Reminders panel's 14-day due-soon window and the new Action Centre's 30-day upcoming
window are both currently hardcoded, not user-configurable;
a Gantt-bar-level visual flag for "not ready" activities (considered and deferred at Gate 24);
reconciling Documents' `category` / Vendor
Management's document categories / the Gate 14 master repository into one classification scheme,
explicitly deferred twice now (Gates 14 and 16) — worth revisiting once real usage shows whether
it's actually needed. Tier 3 (AI Document
Processing, Knowledge Base, AI Project Assistant, Lessons Learned, final polish) remains deferred
until Tier 1/2 are in daily use.

**A separate track, outside the Tier/Gate roadmap above**: the one-way Windows→Android data mirror
and its follow-on 3-app split (Windows / main Android / a new standalone read-only "At a Glance"
Android app) are both complete — see their own sections above. This didn't add or change any
Tier 1/2/3 feature; it's a packaging/distribution-shape change sitting alongside the roadmap, not
inside it. Current release state: main app `versionCode` 7/`versionName` "1.6", mirror app
`versionCode` 5/`versionName` "1.4", schema v65.

## Android UI/UX & Adaptive Design Overhaul — Gate 1: Edge-to-Edge + Predictive Back (2026-09-10)

Aditya handed over a large (32-section) "Android UI/UX & Adaptive Design Overhaul" master prompt.
Before building anything from it, it was checked against the real, current codebase rather than
run phase-by-phase as written — a third of its sections describe work already shipped by the
12-gate "PCC Redesign" (done 2026-08-22) or predate it entirely (it assumes no React migration and
a ~3MB `index.html`; both are stale — every page is React/TypeScript now, `index.html` is 6.2MB).
Scoped down with Aditya to the one section with zero existing coverage, confirmed by grep before
writing any code: Android edge-to-edge layout and predictive back (§5/§7 of the prompt). Everything
else in the prompt (global project context — already shipped as Gate 6 above, contrary to a stale
note this session found and fixed in `.claude/docs/UI_ARCHITECTURE.md`; foldable/expanded-window
QA; mobile Gantt simplification) is explicitly deferred to a future gate, scoped separately.

**The gap was real, not hypothetical**: `targetSdkVersion` is already 36 (Android 16), which makes
edge-to-edge layout *mandatory*, not optional, on any device running API 35+ — yet grep confirmed
zero `safe-area`/`env(safe-area-inset-*)`/`viewport-fit` anywhere in `src/` or either Android
project, and no `enableOnBackInvokedCallback` opt-in for predictive back. On a real API 35+ device
this app was almost certainly already rendering content under the status/gesture bars with no way
to detect it from this repo's jsdom/Chromium-only test suite — Chromium (desktop or headless)
always reports `0` for every `safe-area-inset-*`, so this class of bug is invisible to every
existing automated check here, on purpose confirmed rather than a gap in the check itself.

**Fixed, both Android projects independently** (`packaging/android/` and
`packaging/android-mirror/` — same "every Android-side fix happens twice" precedent as the
adaptive-icon gotcha elsewhere in this file):
- `AndroidManifest.xml`: `android:enableOnBackInvokedCallback="true"` on `<application>` (opt-in
  for predictive back on API 33+; harmlessly ignored below that — `minSdkVersion` stays 24).
- `MainActivity.java`: `WindowCompat.setDecorFitsSystemWindows(getWindow(), false)` in `onCreate`,
  explicit rather than relying solely on API 35's mandatory enforcement, since this app still
  supports API 24-34 devices where edge-to-edge would otherwise never activate at all. The mirror
  app's `MainActivity` had no `onCreate` override before this; now has the minimal one needed.
- `src/index.html` / `mirror-app/src/index.html`: added `viewport-fit=cover` to the viewport meta
  tag — required for `env(safe-area-inset-*)` to report real values at all; without it every inset
  the CSS reads silently resolves to `0`, identical to doing nothing.
- `src/css/styles.css`: additive `env(safe-area-inset-*)` padding on every element that actually
  touches a screen edge — `#app-shell` (left/right, for landscape/cutouts), `.title-block` and
  `.sidebar` (top), `footer.app-footer` (bottom), `.drawer__header`/`.drawer__body` (top/bottom —
  covers both the right-anchored drawer and the mobile nav's `.drawer--left`), and
  `.modal-overlay`'s padding via `max()` against each side's inset. Every rule adds to the existing
  padding via `calc()`/`max()` rather than replacing it, so desktop/Electron (where the env() term
  is always `0`) is byte-for-byte unchanged — confirmed directly (see Verified below), not assumed.
  Mirror app: `.mirror-app-tabbar` (its own sticky top-edge chrome, `mirror-app/src/mirror-app.css`)
  got the same top-inset treatment.
- No JS-level back-button interception existed to remove — `router.js` relies entirely on native
  hash-history traversal already, which is exactly what predictive back needs; nothing to "fix" on
  the JS side, confirmed by reading the file rather than assumed.

**What this gate does NOT claim**: predictive back's actual gesture-preview animation is an
Android-OS-level behavior on top of the Activity's `OnBackInvokedDispatcher`, which this sandbox
has no Android emulator/device to actually exercise — the manifest opt-in and Capacitor 8.5's own
WebView back-handling are the documented prerequisites, but the visual gesture itself needs
on-device verification before calling it fully confirmed, not just opted-in. Flagged here rather
than overclaimed.

**Verified**: `node build.js` and `node mirror-app/build.js` both succeed clean (TypeScript
strict-mode check included). Full jsdom suite (`cd tests && npm test`): every existing test passes,
0 failures. Real-Chromium pass across 360×800/412×915/834×1112/1280×800: both apps boot, render,
and zero console errors; `.title-block`'s computed `padding-top` is `0px` and
`footer.app-footer`'s computed `padding-bottom` is `6px` at every viewport — i.e. identical to
before this gate, confirming the `env()` additions are genuinely additive on any environment that
reports zero insets, not just assumed to be. On-device Android verification (real insets, the
predictive-back gesture itself) is the one thing still owed before calling this fully closed.

## Modal Accessibility + Command Palette (Ctrl/Cmd+K), 2026-09-23

Scoped from an uploaded vanilla "UI component library" demo page. Of its eight components, only
two addressed real PCC gaps; the rest were rejected on purpose: scroll-reveal/count-up/confetti
are landing-page motion that fights PCC's dense "Operate mode" registers, theme tokens and toasts
already exist, and its Font Awesome CDN link would break the offline single-file `index.html`.
The two kept were rewritten against PCC's real architecture, not pasted.

**Gate 1: modal accessibility.** Before this, every `.modal-overlay` dialog (three React
AI-output modals, the keyboard-shortcuts help, the file viewer) closed on a backdrop click, but
none moved focus in, kept Tab inside, returned focus to its opener, or carried
`role="dialog"`/`aria-modal`, so keyboard Tab walked out into the page behind. New
`src/js/modalA11y.js` does all of that once, for every modal, with stacking (one Escape closes
one layer, each layer restores its own opener) and a fallback-focus hook for openers that
unmount (a "⋯" dropdown item). React pages reach it through `react/src/utils/useModalA11y.ts`.
`keyboardShortcuts.js` and `fileViewer.js` dropped their own ad-hoc Escape listeners for it.
Single-key shortcuts (`/`, `n`) now stay inert while any dialog is open.

**Gate 2: command palette.** Ctrl/Cmd+K (or the title-block search icon; at phone width, a
"Search pages and records…" row at the top of the nav drawer) searches every sidebar page plus
projects, schedule activities, risks/issues, RFIs/TQs, change orders, decisions, meetings,
documents (latest revision), vendors, lessons learned, daily logs and commitments. It uses the
same `fuzzyMatch` as every register's search box. Selecting a record jumps through that page's
existing public hand-off (`filterByProject` + `expand<X>`), so a **closed record in a different
project than the current context still lands visible**. Plain navigation would hide it, and the
test suite checks both sides of that for every type. Ranking: title-prefix, then title-contains,
then any-field, then typo matches. Groups are ordered by their best hit, so an exact RFI match
isn't buried under a typo-level risk match in an earlier group (a real bug caught during the
build). Records under archived projects and trashed documents are excluded.

**Verified**: `node build.js` + `node mirror-app/build.js` clean (TS strict). Full suite
`cd tests && npm test`: 124 test files, 2,778 checks, 0 failures, including new
`test_modal_a11y_e2e.js` (11) and `test_command_palette_e2e.js` (26). Real Chromium at
1440/1024/1023/800/412/390: real keyboard Ctrl+K → type → arrows → Enter jump; real Tab trap
in the help dialog; axe-core (WCAG 2.2 AA tags) on the open palette: 0 violations, 0
incomplete; no horizontal scroll at any width; searching 3,000 activities with a typo
takes ~6ms. One regression caught and fixed before shipping: a title-block search icon at
phone width squeezed the page title to 0px and scrolled the page 12px sideways, so the phone
entry point moved into the nav drawer.

**Follow-up (same day): Schedule → linked Document fix.** The Activity Detail Panel's Linked
Records "Document" row called `window.PCC.documents.expandDocument`, but Documents publishes its
API as `window.PCC.files`. For as long as git history shows, that row opened the Documents page on
whichever document was newest instead of the linked one. It went unnoticed because Documents
auto-selects the newest upload, and the only test had a single document. Now it uses
`files.filterByProject` + `files.expandDocument`, like the command palette. The wrong typing was
removed, so the bad name can't compile again. A new regression check with a newer decoy
document fails on the old code and passes on the new (suite: 124 files, 2,779 checks, 0
failures; also confirmed with a real click in Chromium).

**Follow-up (2026-09-24): every link into Documents audited.** None of the other callers had the
nonexistent-API bug. One smaller issue was fixed: Meetings' "+ Attach Document" preset the upload
form to the meeting's project but left the list filtered to the current project, so a document
attached from another project's meeting saved but was hidden. `files.createFromMeeting()` now
switches the list too. New `test_documents_callers_e2e.js` covers Project Workspace → Documents
and Meeting → Attach Document with a cross-project, newest-document decoy (confirmed to fail
without the fix). Suite: 125 files, 2,784 checks, 0 failures.

## Full-project audit + fixes (2026-09-24)

Aditya asked for an extensive hunt for hidden bugs across the whole project. Every finding
below was reproduced (jsdom, real Chromium, or a timezone-pinned run) before being fixed, and
every fix has a regression check confirmed to FAIL on the pre-fix build.

**What was checked and found clean**: all 1,010 cross-module `window.PCC.<module>.<method>`
calls resolve (main app and mirror app); build order, routes, pages and test registration are
consistent; every status/label map matches the store; export → import is lossless across all 43
record types and `migrate()` is idempotent; 29 routes × 2 contexts with hostile data (HTML/script
in names, very long text, blank and bad values) render with no crash, no injected markup and no
"NaN"/"undefined"; both report types escape correctly; the CPM engine matched an independent
reference implementation on 2,000 random networks (all four link types, negative lags,
milestones).

**Fixed, group 1 (security, data loss, phone layout)**
- Word previews ran code: a real .docx with a `javascript:` link executed in the app when
  clicked. Previews are now parsed inertly and sanitized (`fileViewer.sanitizePreviewHtml`).
  In the Windows app, `main.js` now keeps the window on the app (no `window.open`, no navigation
  away; `http(s)`/`mailto` go to the OS), and the mirror IPC writes only `pcc-mirror.json`, so
  injected script can't drop an executable anywhere on disk.
- Knowledge Base "open file" used `window.open(blob:)`, which has no "new tab" in the
  Android/Electron WebViews. It now uses the in-app viewer.
- An edit made in the last 250ms before closing/reloading was lost. Pending saves are now
  written on `pagehide`/`beforeunload`/background.
- Phones: a long project name made the toolbar's project filter 522px wide, scrolling 18 pages
  sideways at 412px. Delay Register rows also overflowed. Both fixed.

**Fixed, group 2 (dates)**
- "Today" was the UTC date in ~30 files, so in IST the app read yesterday's date until 05:30
  (title bar, default dates, overdue buckets, CPM data date, export stamps).
- Excel schedule imports put every date one day early anywhere east of UTC (SheetJS local
  midnight + `toISOString()`), including every "Edit Excel" round trip. Found while fixing the
  first date bug; it wasn't in the original audit list.

**Fixed, group 3 (robustness, docs, config)**
- A file missing whole collections (e.g. no `documents`) imported "successfully" then crashed 8
  pages; `migrate()` now backfills missing keys (add-only).
- Unknown `#/routes` made React throw during teardown; the router's early wipe was removed.
- Stale/contradictory docs corrected (IndexedDB layout, installer build instructions,
  reduced-motion claim). `electron:build` now passes `--win`. The Windows app version was
  aligned to 1.9.0.

**Not done**: no Content Security Policy. The app is one file of inline scripts, so a CSP
would have to allow inline script, which removes most of its value. The sanitizer plus the
Electron navigation guard close the path that was actually reproduced. The Electron guard was
tested as pure functions, not in a running Electron process.

**Verified**: suite passes in both UTC and IST (see HANDOFF.md for counts). New tests:
`test_navigation_guard.js`, `test_audit_fixes_group1_e2e.js`, `test_local_dates_ist_e2e.js`,
`test_audit_fixes_group3_e2e.js`, plus a mirror-filename check. Real-Chromium sweep of every route
at 1440px and 412px: no errors, no sideways overflow.

## Settings → Time zone (2026-09-24)

Asked for so the app can follow a move to another country for work. **Automatic (the default)
already does that on its own**: it follows the device's clock, so when a laptop or phone
switches zone, the app switches with it. The setting exists for when the device clock and the
place you're working differ (e.g. a laptop still on India time while working a site abroad).

- **What it controls**: what "today" is (overdue / due-today buckets, default dates on new
  records, the title-bar date, the CPM default data date, export stamps) and how saved
  timestamps are displayed ("Uploaded", "Captured", comment times, "Last autosaved", the footer's
  "SAVED · time").
- **What it deliberately doesn't**: stored dates are calendar dates (`YYYY-MM-DD`) and never
  change when the zone changes. Excel import keeps reading date cells in the device's zone,
  because that's the zone the spreadsheet library builds them in.
- **Found while building it**: date-only values were displayed via
  `new Date("2026-09-24").toLocaleDateString()`, which parses as UTC midnight. Anywhere west of
  UTC (the Americas) every such date would have shown one day early, invisibly in India and
  exactly when moving abroad. All date/time displays now go through one formatter that shows
  date-only values as-is.
- **Schema v67** (`settings.time_zone`, `""` = Automatic). Existing data migrates to Automatic,
  i.e. identical behavior until a zone is picked. The mirror app ("At a Glance") follows the
  zone chosen on Windows, since settings travel with the mirrored snapshot.
- **Verified**: new `test_time_zone_setting_e2e.js` (device in IST, clock frozen at 01:00, zones
  NY/Tokyo/Dubai/LA/Kiritimati), full suite in UTC and IST, and real Chromium at 1440px and
  412px: 419 zones listed, the choice applies immediately and survives a reload, no sideways
  overflow.

## At a Glance: choose the mirror folder (2026-09-24, mirror app 1.9)

**Problem.** The phone app read `Documents/PCC-Mirror/pcc-mirror.json` directly. On Android 11 and
later an app without storage permission can't read a non-media file another app (the sync tool)
put in shared Documents, so the synced file was invisible and the app stayed on "No mirror data
found yet." The "re-check when the app comes back" listener was also dead: it used a Capacitor
plugin that was never installed.

**Decision.** A one-time folder picker (Android's Storage Access Framework) instead of "All files
access": no broad storage permission, only read access to the one folder the user chooses, and
the grant survives restarts. Rejected: asking for `MANAGE_EXTERNAL_STORAGE` (works, but grants
the whole phone's storage to a viewer that needs one file).

**What changed.** A small local Capacitor plugin (`MirrorFolderPlugin.java`), the empty state now
says exactly what's wrong (no folder / folder has no file yet / access revoked / read error) with
a "Choose mirror folder" button, and the header shows the folder name and the snapshot's time
(tap it to change folder). Foreground re-checks use `visibilitychange`.

**Verified.** The mirror app typechecks and builds; real Chromium at 412×915 with the plugin mocked
covers first run, pick, load, header time, incremental re-check and the no-file state. The signed
APK contains the plugin and the byte-identical web bundle. Not verified: the real picker on a
device.

## Gate 0.2: cheaper schema bumps (2026-11-26, tests only)

**Problem.** 43 assertions in 7 test files hardcoded `schema_version` 67, so every schema bump
broke tests that had nothing to do with the migration.

**Decision.** Boot checks compare against the real current version, read from `store.js` by
`tests/schemaVersion.js`. Rejected: loosening them to `>= 67`, which can't catch a migration
that stops one step short. The migration test keeps exact numbers on purpose, now behind one
`FINAL_SCHEMA_VERSION` constant instead of 36 literals. No change to `src/` or `index.html`.

**Verified.** A realistic trial bump (constant 68 plus an empty v68 step in `migrate()`) broke
all 7 files before the change and only the migration test after it; then reverted. (The trial
needs the step: `migrate()` sets the version inside each step, not from the constant.)

**Also fixed.** `test_time_zone_setting_e2e.js` expected the US date format (`9/24/2026`), so it
failed on any machine with another locale. It now checks the date against the device's own
locale, which is what the app displays; a reintroduced one-day shift still fails it.

## Gate H.1: PDF parser no longer evaluates script (2026-11-26)

**Problem.** The bundled pdf.js (3.11.174) is in the range covered by CVE-2024-4367: with its
default `isEvalSupported: true`, a crafted font inside a PDF can run script. pdf.js runs on the
app's main thread, so that script would have full access to the app and, on Windows, to the
Electron bridge. Not reproduced here; the version, the default and the code path were confirmed.

**Decision.** Pass `isEvalSupported: false` at both places the app opens a PDF: the in-app
viewer and the Documents upload text extraction. Rejected for now: upgrading to pdf.js 4.x,
which is ES-module only and would need a much larger change to `build.js`. That stays closed
unless this flag turns out not to be enough.

**Verified.** New `test_pdf_eval_disabled_e2e.js` checks both calls carry the flag; it fails
against the previous build. The existing PDF tests pass, and in real Chromium a real PDF still
renders in the viewer and its text is still extracted, at desktop and phone sizes.

## Gate H.2: data from a newer version is refused (2026-11-26)

**Problem.** The Windows app, the Android app and At a Glance update on separate schedules, so
an older copy will eventually meet data saved by a newer one. Nothing stopped it: a file from
the future imported "successfully", and an older build opening newer saved data would have
rewritten it in its own older shape on the next autosave.

**Decision.** One check, inside the migration step every entry point already uses:
- **Importing** (JSON or SQLite backup): refused with "This file was saved by a newer version
  of Project Control Center. Update this app, then import again." Nothing changes.
- **Opening the app over newer saved data:** nothing is migrated or saved. A dialog that
  can't be dismissed says so, and its one button, "Export this data", saves the stored data
  unchanged as a file the newer app can import.
- **At a Glance:** shows the same message and keeps showing the data it already had.

Rejected: reading newer files "best effort", which could silently drop fields the older app
doesn't know about.

**Verified.** New `test_newer_version_guard_e2e.js` (fails on the previous build). In real
Chromium: the blocking dialog survives Escape and the stored data stays byte-identical; an
import through the real Import button is refused with the store unchanged; At a Glance (folder
plugin mocked) keeps its old data under the message.

## Gate H.3: storage meter and size check before big changes (2026-11-26)

**Problem.** Apart from file contents (which live in IndexedDB), all of the app's data is
saved as one browser-storage value with a hard limit of about 5.2 million characters. A big
schedule import or a document's extracted text could push it over: the change was accepted on
screen, then the save failed ("NOT SAVED"). Nothing warned beforehand, and Storage Management
only measured files.

**Decision.**
- Storage Management has an **App data** panel: a meter, the percentage used, and which parts
  of the data take the most space (plus other saved items such as recovery backups, which use
  the same allowance).
- Once per session, passing **80%** shows a warning with an "Open Storage Management" button.
- **Before** a JSON import, SQLite backup restore, schedule import or document save, the app
  checks whether the result would fit. If not, it refuses and says why, and nothing is saved
  or stored, not even the file.

Rejected for now: moving the data somewhere roomier (that is Gate 6.2, and depends on real
readings) and any automatic clean-up.

**Verified.** New `test_storage_meter_engine.js` and `test_storage_meter_e2e.js` (both fail on
the previous build). In real Chromium at desktop and phone sizes: the panel, the single
warning and its button, and a real oversized import refused with the stored data unchanged.

## Gate H.4: spreadsheet parser updated (2026-11-26)

**Problem.** The bundled spreadsheet reader (SheetJS 0.18.5, the last version published to
npm) has two published security problems when reading crafted files: prototype pollution
(fixed in 0.19.3) and a pattern that can hang on crafted input (fixed in 0.20.2). The app uses
it on files people supply: the spreadsheet preview, document text extraction and Excel
schedule import.

**Decision.** Replace it with 0.20.3, the current release from SheetJS's own download site
(same Apache-2.0 licence). Nothing else changed: the app calls it exactly as before, and Excel
dates still read as the same calendar day in the device's time zone. The Excel writer used by
"Edit Excel" (ExcelJS 4.4.0) has open advisories of its own but no fixed release; it is kept,
because the app only uses it to write a new file from its own data, never to read a file.

**Verified.** New `test_sheetjs_version_e2e.js` (fails on the old version). The full suite in
UTC and India time. In a real browser set to India time, at desktop and phone sizes: an Excel
schedule import with exact dates, an "Edit Excel" round trip that moves no dates, and a
spreadsheet preview.

## Closed decisions (Gate 0.3, 2026-11-26)

These were each looked at and deliberately NOT done. Don't reopen one without a new reason
that answers the one given here.

- **`.mpp` import (Microsoft Project's native file):** no viable parser that keeps the app a
  single dependency-free file. Microsoft Project XML import/export covers the exchange
  instead. Detail: "PCC Architecture Upgrade — Phase 2 (Microsoft Project File
  Interoperability — Import)" above.
- **UI/UX Overhaul Gate 6 ("Existing Modules, one at a time"):** put on hold on 2026-08-21
  after Documents, Risk Register and Schedule, then superseded by the 12-gate PCC Redesign
  and the React migration, which reworked every page. Detail: HANDOFF.md, the UI/UX Overhaul
  section.
- **Title-block DOM split (a distinct treatment for the page-title cell):** the title block
  has no room left at phone width, so splitting it would cost the space it needs. Detail: the
  PCC Redesign write-up above and CLAUDE.md ("Header space at phone width is exhausted").
- **Content Security Policy:** the app is one file of inline scripts, so a policy would have
  to allow `'unsafe-inline'`, which defeats it. The Electron navigation guard and the preview
  sanitizer are what protect it instead. Detail: "Full-project audit + fixes (2026-09-24)".
- **A separate Spreadsheet Review capability:** it already exists inside Document Review
  (AI), which reads spreadsheets' extracted text.
- **AI on Android:** Ollama would have to listen on the local network with no
  authentication for a phone to reach it, so any device on that network could use it. AI
  stays Windows-only, through the Electron main process.
- **`.sml` / `.plf` import:** not needed. Aditya confirmed (2026-11-26) that no such files are
  in use; the files that matter are Microsoft Project, Excel, Word and photos, all already
  supported.
- **The engineering master prompt's Phases 8–9:** no longer available (confirmed 2026-11-26),
  so nothing is planned from them.
- **GitHub CI (automatic checks on GitHub):** not used. The app is offline and Aditya chose
  not to run anything on GitHub. A local check on this PC refuses a push whose built app is out
  of date instead (Gate 6.1 below).

## Gate 6.1: local check before every push (2026-11-26, development only)

**Problem.** The built `index.html` is committed, and forgetting to rebuild it after a code
change has shipped stale builds before. Only a manual check caught it.

**Decision.** A git hook on this PC (`.githooks/pre-push`) runs before every push: it refuses
if source changes aren't committed, rebuilds the app, and refuses if the committed
`index.html` doesn't match. For the At a Glance app, which can't be rebuilt on the SSD, it only
warns. Rejected: GitHub Actions (runs on GitHub; not wanted). Nothing about the app itself
changes.

**Verified.** Four cases on a throwaway branch with dry-run pushes (nothing sent): clean push
allowed; stale build refused; uncommitted source refused; mirror warning shown.

## Gate 6.4: Commitments currency and real plurals (2026-11-26)

**Problem.** Commitments showed "$" for every project, whatever its currency, and its totals
added amounts in different currencies into one meaningless figure. Generated text read
"3 activity(ies)", "1 decision(s)".

**Decision.** Commitments now shows each amount in its project's own currency, the same way
Cost, Portfolio and Reports already do, and its totals are given per currency ("INR 1,200,000
· USD 50,000"). Generated messages and summaries use real plurals ("1 activity", "3
activities"). Only the generated text in the service layer changed; the same wording on
individual screens follows in the Phase 7 page passes.

**Verified.** New `test_commitments_currency_e2e.js` (two projects, INR and USD; fails on the
previous build). Three existing tests updated to the new wording. Real Chromium at desktop and
phone sizes: no "$", per-currency totals, no horizontal scroll.

## Gate 6.3: docs split (2026-11-26, docs only)

**Problem.** CLAUDE.md (loaded into every session) had grown to 75 KB, HANDOFF.md to 626 KB, and
README.md (which ships in the zip) to 537 KB of build history.

**Decision.** Rules stay in CLAUDE.md as one line each (11 KB); the stories behind them, the old
build history and the old handoff sessions move unedited into `docs/` (byte-verified). README
becomes a short user guide. Nothing deleted. A line-by-line checklist
(`docs/RULES_CHECKLIST.md`) maps every old rule to its new home.

## Gate 7.0: visual baseline and direction (2026-11-26, nothing shipped)

**Problem.** Phase 7's visual refresh needed a decision on real screens before any styling: the
current look reads as generic (cards everywhere, cards in cards, mono figures, uppercase labels,
pills on every row, a glowing active nav item).

**What was done.** A reusable screenshot harness, `tests/visual/shots.js` (fixed seed with three
projects in different health states, CPM-calculated schedules, frozen IST clock; 8 screens ×
2 themes × 2 sizes), captured the baseline. A critique against Impeccable's audit rubric scored
it and listed findings (worst: contrast failures on Portfolio and Documents; cards in cards; two
tab designs). Two throwaway variants (A: Inter, slate, blue; B: IBM Plex Sans, stone, teal),
planned against the generic-design tells and checked with axe (zero contrast failures), were
shown side by side with the current look on Dashboard, Schedule and Risk Register.

**Decision (Aditya).** Variant A: Inter everywhere, slate neutrals, blue accent for selection,
focus and links only; an ink primary button; the module colour shrunk to a hairline; Kubai
duotone sidebar icons (MIT). Exact values: `.claude/docs/DESIGN_SYSTEM.md` "Phase 7 target".
Rejected: Variant B (heavier type, +69 KB of fonts in all three apps, and its teal accent would
have forced the info status off teal).

## Gate 7.1: every size, radius and colour on a token (2026-11-27, no visual change)

**Problem.** The new look (Gate 7.0) has to land by editing token values in `styles.css`, but
158 font sizes, 2 radii and 4 colours were written directly into the React pages, and 30 sizes
into `styles.css` itself, so changing the scale would have meant editing 22 page files.

**Decision.** Every one now goes through a token. Most of those sizes weren't on the existing
scale, so they got temporary tokens at exactly their current values (Aditya's choice) rather than
being rounded, which would have moved text by up to a pixel. Gate 7.2 folds them into the final
scale. A new test refuses any literal size, radius or colour from now on.

**Verified.** 120 screenshots (28 screens and the At a Glance tabs, both themes, desktop and
phone) are byte-identical to the previous build. The screenshot harness was made fully
repeatable along the way (its record ids are now seeded).

## Gate 7.2: the new colours, type and buttons (2026-11-27)

**What changed for you.** The first visible step of the visual refresh, all in the stylesheet:
one clean white (or near-black) surface instead of grey-on-white, slate greys, a clear blue for
selection, focus and links, near-black ("ink") primary buttons, Inter for every heading and
number (figures line up in columns; the old monospace digits with slashed zeros are gone except
for codes and reference numbers), slightly tighter corners, and the two violet area colours
replaced. The app got 33.7 KB smaller (one font family removed).

**Readability.** Before this gate, 22 pieces of coloured status text across the app were too
faint to meet the accessibility minimum (mostly red "High" labels and amber "Behind schedule"
text). Each status colour was darkened in light mode by the smallest amount that passes, checked
in every place it's used. Measured afterwards on 28 screens in both themes: zero failures.

**Decided along the way (Aditya).** Keep the existing type scale; move the two violet area colours
off violet; switch buttons to ink now rather than in a later gate. After the first before/after
review: in dark mode, sections weren't noticeable (page and content were one near-black), so
dark mode now follows ColorOS's approach — a near-black page with content on clearly lifted grey
surfaces — while light mode keeps its single white surface.

## Gate 7.3: the app's frame (2026-11-27)

**What changed for Aditya.** The left menu marks the current page with a plain filled row
instead of a blurred glow and a coloured edge, its section names are no longer in capitals, and
every menu entry has a new two-tone icon (Storage Management had none). The top bar shows the
area colour as a thin line only, with fine lines between its cells. Pop-up messages are one dark
(or, in dark mode, light) strip with a small coloured dot for success, error, warning or info.

**On a phone** the page name used to be cut to two letters ("Po…") because six buttons filled
the top bar. Export, Import, Density and Focus now sit in the menu drawer under Search, as
labelled rows; Home and Theme stay in the bar. Every page name now fits at 412 px. Aditya picked
this after measurements showed that removing the "Sheet" label (the roadmap's suggestion)
would not have freed any room.

**Found along the way.** The search palette's grey detail text was slightly too faint on the
highlighted row in dark mode (4.28:1); it is now full-strength text.

## Gate 7.4: shared building blocks (2026-11-27)

**What changed for Aditya.** Buttons come in three strengths: the dark main button, an outlined
one, and a new plain one for minor actions; the main button no longer blurs on hover. Every
button, text box and drop-down is now one height (36 px on a computer, 44 px on a phone), so
nothing on a page is a tiny native control any more. Every search box shows a magnifier and is
named for screen readers. Tabs look the same everywhere: Executive Center and Portfolio's
Cards/Compare switch were filled buttons and are now underlined tabs. In tables, a status is a
small coloured dot with plain text (grey for done or informational) instead of a tinted capital
badge. The figure tiles at the top of pages are one strip with fine lines between figures, and
two columns on a phone, so Portfolio's seven stacked cards became four short rows. "Nothing
here yet" messages are one quiet line.

**Decided along the way (Aditya).** Search boxes get an icon and a hidden name rather than a
visible label; removing section borders and adding the empty-state buttons happen page by page
in 7.5. Changing the capitalised labels inside pages also moved to 7.5.

**Caught before shipping.** An invisible character in the stylesheet was silently switching off
three of the new rules; a test now guards against it.

## Gate 7.5a: the Overview pages (2026-11-27)

**What changed for Aditya.** Dashboard, My Work, Action Centre, Portfolio, Project Workspace and
Executive Center (also the phone app's pages) now follow the new rules page by page: one dark
main button per view, no explanatory sentence under the title, labels in normal sentence case
instead of capitals (status pills everywhere too), sections separated by a fine line instead of
a box (in dark mode they keep their lighter grey surface), and "nothing here" messages that
offer the button that fixes it ("+ Add Project", "Clear filters", "Go to Portfolio").

**On a phone**, Portfolio's ten filter drop-downs now sit behind one "Filters" button, so the
first project shows without scrolling.

**Found along the way.** Dashboard's "Current context" box was empty on phones, tablets and in
the phone app (its drop-downs were being hidden by a rule meant for the top bar); it now works
there and is hidden on wide screens, where the top bar already has the same switcher.

## Gate 7.5b: the Schedule page (2026-11-28)

**What changed for Aditya.** The Schedule toolbar was eight equal buttons that wrapped to four
rows on a phone. Now it shows "+ New Schedule" as the one dark button, "Calculate Schedule" next
to it, and three menus: Import (Import Schedule, Edit Excel), Export (MS Project, Primavera P6)
and "⋯" (Save Baseline, Edit Schedule, the AI summary, Delete Schedule). On a phone the
buttons take two rows. The sentence under the "Schedule" title is gone. Each tab has one main
button (on the Gantt, "+ Add Activity"; "+ Add Milestone" is quieter). Empty tabs offer the
button that fills them. Counts read "1 day" and "3 activities" instead of "day(s)". The
activities table, the Gantt chart and the baseline and what-if results sit on the page with a
fine line instead of a box. Forms keep their box.

**Decided along the way (Aditya).** Save Baseline goes into "⋯" rather than a one-item
Baseline menu. Tests open the menus the way a person would (one shared helper) instead of the
page keeping hidden copies of the buttons. Button wording stays as it was.

**Already fine, so not changed.** The Gantt's colours were already the design tokens, and it
never recalculated the critical path. A test now makes sure it never does.

**Found in the browser check.** On a phone, the Import and "⋯" menus opened off the left edge
of the screen, because the toolbar wraps those buttons to the left. They now open toward
whichever side has room.

## Gate 7.5c: the Registers (2026-11-28)

**What changed for Aditya.** Risk Register, RFI / TQ, Change Management, Decision Register,
Meetings, Delay & Recovery and Project Lookahead now follow the same rules as the other pages.
Each row shows "Details" and a "⋯" menu (Edit, Clone, Delete) instead of four buttons, so the
RFI page went from 17 buttons to 9 with the test data. Labels inside the details are in normal
case instead of capitals. The explanatory sentences under three page titles are gone. Empty
pages offer the button that fills them. Change Orders now show the project's currency
("+INR 38,50,000" instead of "+38,50,000"). The risk heat map uses the normal text font, and
empty cells are no longer tinted, so the cells that hold risks stand out. The overdue RFI list
and the Delay & Recovery sections sit on the page instead of in boxes. The Lookahead shows dates
the way the rest of the app does, puts the item type in its second line instead of a
"[Activity]" tag, and its window buttons read "7 days", "14 days" and so on.

**Decided along the way (Aditya).** Row actions go into "⋯" like Risks; the Change Management
note was dropped because the Cost Impact field already says "reference only"; the currency fix
was done here rather than in its own gate.

**Fixed right after (same day, at Aditya's request).** Dates on Meetings and Decisions rows, and
inside the details of RFIs, Change Orders, Decisions and Risks, now read like the rest of the
app (15/11/2026, not 2026-11-15). The heat map's cells can be reached with the Tab key, pressed
with Enter or Space, and read out by a screen reader ("High probability, high impact: 2
entries").

## Gate 7.5d: Cost and supply (2026-11-28)

**What changed for Aditya.** Cost Tracking, Commitments, Resources, Vendors and Vendor
Performance Centre now follow the same rules as the other pages. The most important change is a
correction: Cost Tracking now shows each project's currency, and its Summary and EVM totals list
one figure per currency ("INR 16,30,00,000 · USD 2,00,000") instead of adding rupees and dollars
together. When projects use different currencies, the portfolio CPI and SPI tiles show "—" with
a short note, because those ratios would mix currencies; each project's own CPI and SPI are
still shown below. Money on Cost shows whole rupees (no paise).

Rows keep one visible action and a "⋯" menu for Edit and Delete. On a phone, the Vendor List no
longer runs off the right edge of the screen. The vendor dashboard is one row of figures instead
of six boxes. The sentences under every page title are gone, labels are in normal case, counts
read "2 assignments", dates read like the rest of the app, and empty pages offer the button that
fills them. Commitments' totals no longer break between "INR" and the number on a desktop.

**Decided along the way (Aditya).** Totals per currency, and whole units on Cost.

**Not in this gate.** The Vendor Profile screen (the one that opens from the list).

## Gate 7.5e: Documents and system pages (2026-11-30)

**What changed for Aditya.** Documents, Document Types, Document Control Dashboard, Storage
Management, Daily Log, Lessons Learned, Knowledge Base, Reports, Settings and Companies &
Clients now follow the same rules as the other pages. Rows keep one visible button and a "⋯"
menu for Edit, Clone and Delete (Archive on Companies & Clients). The explainer paragraphs and
sentences under page titles are gone. Labels are in normal case ("Total requirements", "Linked
activity", "Photos (2)"). Daily Log entries, lesson dates, meeting links and Settings' "Today"
line show dates the way the rest of the app does. Document Control and Storage sections are flat,
and Storage's three figures are one strip. Empty pages offer the button that fills them,
including Reports when no project exists. On a phone, Storage's longest data name no longer
pushes its character count off the card.

**Decided along the way (Aditya).** Companies & Clients joined this gate (no 7.5 gate listed it).
Vendor Profile moved to its own gate, 7.5f.

**Not in this gate.** Vendor Profile (7.5f); the Documents preview panel's buttons; Document Types
keeps "Deactivate" visible beside the "⋯".

## Gate 7.5f: Vendor Profile (2026-11-30)

**What changed for Aditya.** The vendor profile (the screen that opens from View Profile) now
follows the same rules as the rest of the app. Projects, Contacts and Performance rows keep a
"⋯" menu for Edit and Remove. Document rows keep View / Download, show History only when there
are older revisions, and put New Revision and Delete in "⋯". Overview's labels read normally
("Vendor code", "GST number") instead of all capitals. Dates across the tabs read like the rest
of the app, empty tabs offer the button that fills them, counts read "2 projects", and Overview
is no longer a box. On a phone, the Documents tab no longer scrolls sideways.

**Decided along the way (Aditya).** Vendor Profile got its own gate, split from 7.5e. This
closes Gate 7.5.

**Not in this gate.** Tab names; the Risks tab still shows raw type and status words.
## Gate 7.7: Printed reports (2026-12-03)

**What changed for Aditya.** The four printed outputs (Project status report, Portfolio summary,
Project Snapshot, Management Pack) open with a proper header: what the report is, the project,
the client, and the dates in the app's format. Every sheet says "Page n of m". Printing from dark
mode now gives a white page like light mode. Long tables run onto the next sheet with their
header row repeated, instead of whole sections jumping and leaving half-empty pages. Figures and
money sit right-aligned, and the portfolio's total contract value is one figure per currency.
The "1-page" Snapshot now really is one page (it printed on three), and the portfolio report no
longer prints a blank last page.

**Decided along the way (Aditya).** Gate 7.6 (in-app confirm dialogs) was closed instead of built.

**Not in this gate.** The Management Pack's S-curve chart (goes past 100%, no grid lines); dates
inside report tables are still shown as YYYY-MM-DD.
**Follow-up the same day.** Dates inside the printed tables now read like the rest of the app,
and the Management Pack's progress chart has its grid lines and no longer shoots past 100% when
an activity's finish date is before its start date.
## Gate 4.1: Saved Excel column mappings (2026-12-03)

**What changed for Aditya.** When an Excel schedule's columns don't use PCC's names, the
mapping step now has "Remember this mapping for files with these columns". Tick it once, and the
next file from the same template goes straight to the review screen, which says the saved mapping
was used, shows which column went where, and offers "Change column mapping". Settings lists the
saved mappings with Delete. On a phone, the mapping step no longer cuts off its field pickers.

**Decided along the way (Aditya).** Cost work (Phase 1) parked to focus on planning; this gate
was picked over it. The full test suite ran before the phone fix; after it only the two import
tests, with the next full run due with the next gate.

**Not in this gate.** MS Project and P6 imports (they have no mapping step); matching headings
that are close but not the same.