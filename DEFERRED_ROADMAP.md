# PCC Deferred-Items Roadmap — master prompt

Saved in the repo on purpose: the PCC Evolution Roadmap and the engineering master prompt were
only ever pasted into chat, so later sessions couldn't tell what was done (see HANDOFF.md's
superseded 2026-08-19 snapshot). This file is the source of truth for the work below. Update
each gate's **Status** line when it closes.

Compiled 2026-09-25 from every "deferred / not done / skipped" note in README.md and HANDOFF.md,
each checked against the code at `edcedbd`. Items that turned out to be already built (portfolio
filtering, Gantt readiness flag, configurable reminder windows, Daily Log photos, fuzzy search,
Spreadsheet Review) are not listed.

**Added 2026-11-11** from a whole-project audit at `e29740e`: Phase 0.5 (hardening), Phase 6
(foundation and maintenance) and Phase 7 (visual refresh). The same gate process and test gate
apply to all three.

---

## How to work through this (read before any gate)

You are working on Project Control Center. Read `CLAUDE.md`, then the relevant
`docs/BUILD_HISTORY.md` / `HANDOFF.md` sections (and `docs/GOTCHAS.md` for any rule's full
story), before touching code. Then, for every gate:

1. **Inspect first.** Confirm against the real code that the gap still exists. Backlog notes in
   this repo have been stale before. If it's already done, say so and close the gate.
2. **Propose the gate's exact scope** (what's in, what's out, schema impact, files touched) and
   **wait for Aditya's confirmation**. Use `AskUserQuestion` for genuine choices.
3. **Build exactly that.** No extra features, and nothing from a later gate.
4. **Pass the test gate** (below).
5. **Ship it**, following the CLAUDE.md shipping conventions:
   - Merge to `main`.
   - Build the end-user zip, verified by a fresh extraction in Chromium.
   - Update `HANDOFF.md` and send it.
   - Update this file's Status line.
6. **STOP.** Report, then wait for approval before the next gate. Never chain gates.

### Rules every gate keeps

- **Offline and single-file.** `index.html` still opens via `file://` with zero install. No
  new runtime dependency, no CDN, and no cloud calls.
- **React never owns calculations.** Services call the real engines (`costEvmEngine.js`,
  `scheduleCpmEngine.js`, `delayImpactEngine.js`), and new maths goes into those engines as
  pure functions with unit tests.
- **Never rewrite a user's record on their behalf.** Links, matches, suggestions and migrations
  are opt-in and confirmed by the user. Old values are kept, never deleted.
- **Change Orders never write to `contract_value`.** Project assignment stays mandatory, and
  reports stay printable HTML.
- **Schema bumps:**
  - Each bump needs a migration step and a `tests/test_store_schema_v<N>_migration.js`.
  - Each bump updates `FINAL_SCHEMA_VERSION` in `test_store_schema_v54_migration.js`, the one
    place the exact number lives since Gate 0.2. Other tests use `tests/schemaVersion.js`.
  - `migrate()`'s backfill safety net is for whole missing keys only; new fields still need
    their own step.
- **Dates** follow `window.PCC.dates`, the local zone, never `toISOString().slice(0,10)`.
- **Shared-code blast radius:**
  - A change to `store.js`, `projectContext.js`, `notifications.js`, or to Dashboard, My Work,
    Action Centre, Portfolio or their services, also changes the At a Glance app. Run
    `node mirror-app/build.js` too.
  - A `delay_records` label or status change must update BOTH `scheduleService.ts` and
    `delayRecoveryDashboardService.ts`.
- **AI rules (Phase 3):**
  - Windows (Electron) only, through `window.PCC.ollama`. Off by default.
  - One pure prompt-builder per capability in `react/src/services/ollamaService.ts`. It reads
    only already-computed or already-extracted data, never runs a second calculation or a
    second parse, and caps injected text as `REVIEW_TEXT_CHAR_CAP` does.
  - Every figure in a prompt comes from the engines.
  - AI output is a draft or a suggestion. It never writes to the store without a click per item.
  - The button is absent when `isOllamaAvailable()` is false.

### Test gate (a gate isn't done until all of these pass)

1. `npx tsc --noEmit` is clean in `react/` (and `mirror-app/` if touched). Run `node build.js`
   (plus `node mirror-app/build.js` if relevant).
2. **New tests run against the real bundle**, following existing patterns:
   - jsdom e2e against `index.html` with fake-indexeddb;
   - pure-engine unit tests for new maths;
   - a migration test for any schema bump;
   - for AI gates, a stubbed `window.PCC_ELECTRON.ollamaGenerate` that captures the prompt, and
     assertions that it contains specific real seeded data;
   - add each new file to `tests/package.json`'s test chain.
3. **Each new test proven to fail against the pre-change build** (control run), then pass.
4. **Full suite green in UTC AND `TZ=Asia/Kolkata`** (`cd tests && npm test`). Date-sensitive
   tests pin IST themselves.
5. **Real Chromium pass** at desktop (1440×900) and phone (412×915):
   - zero console errors;
   - no horizontal scroll;
   - screenshots sent to Aditya at meaningful states (empty, populated, error);
   - `pcc-visual-qa` skill for UI gates.
6. **Adversarial re-read of the diff** before merging.
7. **Docs updated:** CLAUDE.md (a new rule as one line; its story in `docs/GOTCHAS.md`),
   `docs/BUILD_HISTORY.md` (a gate write-up saying what was decided and why; README.md is the
   short user guide since Gate 6.3), HANDOFF.md, and this file's Status line.
8. **Installers are built only when Aditya asks.** Then bump `versionCode`/`versionName` for each
   Android app you build, and `packaging/package.json`'s version. Verify signatures, alignment,
   the byte-identical embedded `index.html`, and the SHA-256.

---

## Phase 0 — Verification debt and housekeeping (do first)

**Gate 0.1 — Device verification (Aditya on his phone, no code unless something fails).**
- **Check:** At a Glance 1.9's folder picker:
  1. pick the folder;
  2. data loads;
  3. force-close and reopen, and it still loads without picking again;
  4. switch back to the app after a sync, and it refreshes.
- Also check the main app's predictive-back gesture.
- **If anything fails:** root-cause it from the on-screen message, fix it, and ship a new APK
  (versionCode 11+).
- **Status:** open.

**Gate 0.2 — Make schema bumps cheaper (tests only).**
- Replace boot-check `schema_version` assertions with `>=` checks, or read the expected value
  from `store.js`.
- Keep exact numbers only in the dedicated `test_store_schema_v*_migration.js` files, as
  HANDOFF.md's own lesson recommends.
- **Test gate:** the full suite is green, and a trial bump of `SCHEMA_VERSION` to 68 (reverted
  afterwards) breaks only migration tests.
- **Status:** closed 2026-11-26. `tests/schemaVersion.js` reads `SCHEMA_VERSION` from
  `store.js`; the 7 boot checks in 6 files use it, and the migration test's 36 assertions use
  one `FINAL_SCHEMA_VERSION` constant. A realistic trial bump (constant 68 plus an empty v68
  step) now breaks only `test_store_schema_v54_migration.js`; before, it broke all 7 files.

**Gate 0.3 — Record decisions (docs only).** Record these in README.md and HANDOFF.md so no
future session re-opens them by accident:
- **Closed:**
  - `.mpp` import (no viable dependency-free parser);
  - UI/UX Overhaul Gate 6 (superseded by the 12-gate PCC Redesign and the React migration);
  - title-block DOM split (header space at phone width is used up);
  - Content Security Policy (it would need `'unsafe-inline'`);
  - a separate Spreadsheet Review capability (it already exists inside Document Review);
  - AI on Android (it would expose Ollama on the LAN with no authentication).
- **Ask Aditya:**
  - what produces `.sml` and `.plf` files;
  - to paste the engineering master prompt's Phases 8–9 (never saved), then add them to this
    file.
- **Status:** closed 2026-11-26. The six closed decisions are recorded in README.md
  ("Closed decisions") and HANDOFF.md. Aditya's answers: no `.sml`/`.plf` files are in use
  (only MSP, Excel, Word and photos), so Gate 4.4 is closed; the master prompt's Phases 8–9
  are no longer available. Both recorded as closed decisions too. (Since Gate 6.3 the list
  lives in CLAUDE.md's "Closed decisions"; the original write-up is in docs/BUILD_HISTORY.md.)

---

## Phase 0.5 — Hardening (added 2026-11-11, do before any Phase 1+ feature)

Found by the 2026-11-11 whole-project audit (130/130 test files green, both builds current, 29
pages clean in Chromium at the time). Each finding below was measured against the code at
`e29740e`. These come first because every later phase adds data to a store with a hard ceiling
and features behind parsers that read untrusted files.

**Gate H.1 — Turn off script evaluation in the PDF parser (no schema change).**
- **Gap:** the bundled pdf.js is 3.11.174 and both call sites leave `isEvalSupported` at its
  default (on): `src/js/fileViewer.js` (`getDocument({ data: ... })`) and
  `react/src/services/documentsService.ts` (`.getDocument({ data: typedArray })`). That version
  range is covered by CVE-2024-4367 (fixed upstream in 4.2.67): a crafted font in a PDF runs
  script in the page. The exploit was NOT reproduced here; the version, the default and the
  `new Function("c","size",…)` code path in `pdf.min.js` were confirmed.
- **Why it matters here:** pdf.js runs on the main thread in this app (no `workerSrc`), so such
  script would run with full access to `window.PCC` and `window.PCC_ELECTRON`. It is the same
  class as the Word-preview hole closed on 2026-09-24.
- **Build:** pass `isEvalSupported: false` at both call sites. Grep for any third
  `getDocument(` first.
- **Out:** upgrading pdf.js to 4.x (ES-module only; a much larger change to `build.js`). Record
  that as a closed decision unless H.1 turns out not to be enough.
- **Tests:**
  - e2e: wrap `window.pdfjsLib.getDocument`, open a PDF through the viewer and through the
    Documents upload/extraction path, and assert both calls carried `isEvalSupported === false`;
  - control run proving the old build fails that assertion;
  - the existing PDF tests (`test_pdf_layout_aware_extraction_e2e.js`,
    `test_file_viewer_gate2_e2e.js`) still pass, and a real PDF still previews and extracts
    text in Chromium.
- **Status:** closed 2026-11-26. Both call sites pass `isEvalSupported: false`; no third call
  existed. `test_pdf_eval_disabled_e2e.js` fails on the old build and passes now. A real PDF
  previews and extracts text in Chromium at 1440×900 and 412×915. Upgrading to pdf.js 4.x is
  recorded as a closed decision.

**Gate H.2 — Refuse data saved by a newer app version (no schema change).**
- **Gap:** `migrate()` has no upper bound. Measured: a file with `schema_version: 999` imported
  with no error and the store kept 999. Three apps ship on separate schedules, so an older
  build WILL eventually meet newer data.
- **Build:** one shared check (in `store.js`, exported so the mirror app reuses it) applied at
  every entry point:
  - `importFromJsonString` and `importFromSqliteBackup`: reject, store untouched, message
    "This file was saved by a newer version of Project Control Center. Update this app, then
    import again.";
  - `load()` from `localStorage` (an older build installed over newer data): do NOT migrate and
    do NOT autosave over it. Show a blocking message with an "Export this data" action. This is
    the case that can destroy data, so it needs the most care;
  - `mirror-app/src/mirrorRead.ts`: show the same message in the mirror status line and keep
    the previously loaded data on screen.
- **Out:** forward-compatibility ("best effort" reading of newer files).
- **Tests:**
  - import of a v(SCHEMA_VERSION+1) file is rejected and the store is byte-identical before
    and after;
  - a `localStorage` payload from the future survives a boot unchanged (read the raw key back);
  - control run on the old build;
  - mirror app in Chromium at 412×915 with the mocked plugin returning a future file.
- **Blast radius:** `store.js` is shared, so rebuild and re-check the mirror app.
- **Status:** closed 2026-11-26. The check lives in `migrate()` (every entry point uses it);
  `load()` blocks saves and shows an undismissable "Export this data" dialog; the mirror app
  keeps its old data under the message. `test_newer_version_guard_e2e.js` fails 7 of 10 on the
  old build and passes now. Chromium at 1440×900 and 412×915 (main app) and 412×915 (mirror,
  mocked plugin): no console errors. The mirror app was built from a temporary copy on the
  PC's C: drive, because its symlinks can't exist on the exFAT SSD.

**Gate H.3 — Storage meter and pre-flight size check (no schema change).**
- **Gap:** everything except file bytes lives in ONE `localStorage` value
  (`pcc_local_data_v1`). Measured in Chromium: 6,000 bare activities saved (4.73M characters);
  at 7,500 (5.90M) the save failed and a reload returned 6,000. The wall is about 5.2M
  characters. An activity is about 800 characters, a relationship about 220, and each
  document's extracted text is stored in the same value, capped at 50,000 characters. The
  failure IS reported (toast plus "NOT SAVED" in the footer), but nothing warns beforehand,
  and Storage Management only measures file blobs.
- **Build:**
  - A pure function in `storageAnalyticsEngine.js`: total serialized size, percentage of the
    limit, and size per top-level collection (largest first).
  - Storage Management: an "App data" panel showing that meter and the per-collection
    breakdown.
  - One warning toast per session at 80%, with a link to Storage Management.
  - Pre-flight on the three bulk entry points (schedule import, JSON import, document text
    extraction save): if the result would not fit, refuse BEFORE committing and say why,
    instead of accepting in memory and failing to save.
- **Out:** moving the data (that is Gate 6.2); any automatic pruning.
- **Tests:** engine unit tests (empty, typical, over the limit); e2e for the panel, the 80%
  toast firing once, and a refused over-size import leaving the store unchanged; control run.
- **Hand-off:** ask Aditya for the meter reading on his real data. Gate 6.2 depends on it.
- **Status:** closed 2026-11-26, except the hand-off (Aditya's real meter reading is still
  needed for Gate 6.2). Limit 5,242,880 characters across every `localStorage` key. Pre-flight
  also covers SQLite backup restore and bulk document import. `test_storage_meter_engine.js`
  and `test_storage_meter_e2e.js` fail on the old build and pass now. Chromium at both sizes:
  panel, one 80% toast whose button opens Storage Management, a real oversized import refused
  with the store unchanged.

**Gate H.4 — Update the spreadsheet parser (no schema change).**
- **Gap:** `src/js/vendor/xlsx.core.min.js` is SheetJS 0.18.5, the last version on npm. It has
  two published advisories fixed later (prototype pollution, fixed in 0.19.3; a regular
  expression denial of service, fixed in 0.20.2), and it parses user-supplied files in
  `fileViewer.js`, `documentsService.ts` and `scheduleService.ts`.
- **Inspect first:** confirm the advisories against SheetJS's own notes, confirm the current
  release and its licence, and check whether the container can reach `cdn.sheetjs.com` (newer
  builds are not on npm). Also record the bundled ExcelJS version (file header says
  19-10-2023) and whether it has open advisories.
- **Build:** replace the vendored file with the current `xlsx.core.min.js`. No API changes are
  expected. Keep the date-cell rule: `dateCellToIso()` must still read SheetJS dates in the
  device's zone (`test_time_zone_setting_e2e.js` and `test_local_dates_ist_e2e.js` pin this).
- **Tests:** the whole suite in UTC and `TZ=Asia/Kolkata`; a real .xlsx schedule import, an
  "Edit Excel" round trip and a spreadsheet preview in Chromium.
- **Status:** closed 2026-11-26. Advisories confirmed on SheetJS's own pages (fixed in 0.19.3
  and 0.20.2). Vendored 0.20.3 from cdn.sheetjs.com (current release, Apache-2.0, reachable
  from here; +69 KB in the main app, none in the mirror). No code change needed; date tests
  green in both zones. ExcelJS is 4.4.0 with open advisories and no fixed release, kept by
  decision because the app only writes its own data with it (see CLAUDE.md). Found, not fixed
  (same on 0.18.5): the spreadsheet preview shows date cells as Excel serial numbers.

---

## Phase 1 — Cost controls

**Gate 1.1 — Commitments in the cost forecast (no schema change).**
- **Gap:** `costEvmEngine.js` ignores `commitments`, so EAC = BAC/CPI can't see a signed PO
  until it's invoiced.
- **Build:**
  - A pure engine function for open commitment exposure (approved or committed value minus the
    live sum of linked `cost_actuals`, never below zero).
  - A second, labelled forecast: EAC(committed) = AC + open commitments + uncommitted remaining
    budget.
  - Show it next to the existing EAC on Cost and Executive Center, and feed it to
    `buildProjectReportPrompt`.
- **Out:** changing CPI/SPI or the existing EAC; any write to `contract_value`.
- **Tests:**
  - engine unit tests: none linked, partly invoiced, over-invoiced, cancelled or draft
    commitments;
  - e2e: both figures render;
  - a control run proving the old build lacks the new figure.
- **Status:** open.

**Gate 1.2 — Vendor ↔ Cost link (schema → 68).**
- **Gap:** `cost_actuals.vendor` is free text. Commitments already have `vendor_id`.
- **Build:**
  - Optional `vendor_id` on `cost_actuals`, backfilled `""`, with the free text kept.
  - A vendor picker on the actual-cost form.
  - A per-row "Link to vendor…" action with suggested matches (fuzzy on name); the user
    confirms each one. No bulk automatic matching.
  - A read-only **Cost** tab on Vendor Profile showing commitments, actuals and
    invoiced-vs-committed per project.
- **Tests:**
  - migration v67→v68;
  - linking one row changes only that row;
  - the Cost tab totals match the engine;
  - an unlinked free-text row is still shown.
- **Status:** open.

**Gate 1.3 — Portfolio cost position (conditional on 1.1).**
- Only if Aditya still wants it: a Dashboard chip built from Gate 1.1's per-project figures,
  never a raw sum.
- Resource and vendor "position" stay out unless separately justified.
- **Status:** open, conditional.

---

## Phase 2 — Document classification

**Gate 2.1 — Category inspection (no code).**
- **Inputs:** a real export of Aditya's data (ask for it). Measure how three schemes are used:
  - `DOCUMENT_CATEGORIES` (5);
  - `VENDOR_DOCUMENT_CATEGORIES` (19);
  - Document Types' free-text `category`.
- **Output:** a proposed single master list plus a mapping table, or a recommendation to keep
  them separate if the data shows no real conflict.
- **Status:** open.

**Gate 2.2 — Category migration (schema bump, only if 2.1 recommends it).**
- **Build:**
  - Add the unified field alongside the old ones (old values are never deleted).
  - Map existing values to it, showing a preview the user confirms.
  - Update every reader: Documents, Vendor Profile, Document Types, the Document Control
    dashboards, the command palette, and the Document Review prompt.
- **Tests:** the migration test, per-screen e2e, and a round trip of an old export file.
- **Status:** open, conditional.

---

## Phase 3 — AI capabilities (Windows only)

**Gate 3.0 — Reopen decision (docs only).**
- AI Document Processing and AI Project Assistant are recorded as skipped because they needed a
  cloud or bundled model. Local Ollama now removes that blocker.
- Ask Aditya to confirm reopening them, then record the decision in CLAUDE.md's "Closed
  decisions" (remove the line if reopened), docs/BUILD_HISTORY.md and HANDOFF.md.
- **Status:** open.

**Gate 3.1 — Meeting minutes → proposed action items.**
- **Build:**
  - `buildMeetingActionsPrompt(meeting, data)` asks for strictly structured output.
  - Parse it defensively. Malformed output is shown as text, never saved.
  - Show a checklist of proposed actions (text, owner, due date).
  - Only the ticked items are created, via the existing `newMeetingAction`.
- **Tests:**
  - the prompt contains the seeded notes;
  - unticked items are never created;
  - malformed model output causes no store write.
- **Status:** open.

**Gate 3.2 — Delay narrative / EOT draft.**
- **Build:** `buildDelayNarrativePrompt(delayRecord, data)`, using the delay record, the float
  and project-finish impact from `delayImpactEngine.js` (single-delay call only), the recovery
  actions, and the linked records.
- **Output:** a copyable draft in a modal. It's never saved into the record unless the user
  pastes it.
- **Status:** open.

**Gate 3.3 — AI Document Processing (suggestions on upload). Should follow Phase 2.**
- **Build:**
  - A "Suggest (AI)" action on a document with `extraction`.
  - It proposes type, category, discipline, revision and key dates.
  - Each suggestion is a separate checkbox, and nothing is filled until ticked.
- **Out:** automatic filing, and anything running in the background on every upload.
- **Status:** open.

**Gate 3.4 — RFI response draft.**
- **Build:** a draft from the RFI text plus the linked documents' extracted text (already
  capped). A copyable draft only.
- **Status:** open.

**Gate 3.5 — Weekly Project Review draft (conditional).**
- First decide whether it's genuinely different from Project Report (AI). If not, close it.
- **Status:** open, conditional.

**Gate 3.6 — Lessons-learned synthesis.**
- **Build:** themes across closed projects' Lessons Learned records, capped. A copyable draft.
- **Status:** open.

**Gate 3.7 — AI Project Assistant (questions about a project).**
- **Build:**
  - A question box on Project Workspace.
  - The context is a deterministic facts block covering schedule, delays, risks, RFIs, change
    orders, commitments and meetings for ONE project, capped. Say so when it's truncated.
  - Every answer lists the records it used, as jump links through the command palette's
    existing hand-off.
- **Out:**
  - saved chat history (that would need a schema bump; a separate decision);
  - questions spanning the whole portfolio;
  - any action taken by the AI.
- **Tests:** the facts block contains the seeded records, and the answer view renders the
  source links.
- **Status:** open.

**Gate 3.8 — OCR for scanned PDFs (conditional on real need).**
- **Only via an Ollama vision model**, never Tesseract.js (the WebAssembly engine and language
  data would bloat the single file and all three apps).
- **Build:** on demand per document, render each page to an image with the existing pdf.js,
  send it through IPC, and store the result as `extraction` with a visible "may contain errors"
  label.
- Needs an IPC change for image input in `ollamaClient.js`, plus its own unit tests.
- **Status:** open, conditional.

---

## Phase 4 — Schedule interoperability

**Gate 4.1 — Saved column mappings for schedule import.**
- **Build:** "Save this mapping" in `settings`, keyed by a signature of the source headers.
  Auto-applied when the same headers are seen again, and always editable.
- **Schema:** a small bump for the settings key.
- **Code today (checked 2026-12-03):** Excel import guesses columns only from
  `scheduleImportService.js`'s fixed `HEADER_MAP` (`autoDetectColumnMapping`). Any other heading
  sends the user to the manual mapping step (`Schedule.tsx` ~2242, `scheduleService.ts`
  `applyColumnMappingAndReview`), and the picks are thrown away after the import. MSP XML and P6
  XER don't use this step.
- **Agreed scope (Aditya, 2026-12-03; picked over cost Phase 1, which is parked):**
  - Goal: map a custom Excel template once; the next file with the same headings imports
    without the mapping step.
  - In:
    - Schema 67 → 68: `settings.import_column_mappings` (array, backfilled `[]`). Each entry:
      the header signature (headings trimmed + lower-cased, in column order, joined), the
      original headings, the mapping (heading → canonical key), and when it was saved.
    - A "Remember this mapping" tick on the mapping step. Saving again for the same signature
      replaces the old entry (that is how it is edited).
    - On a later import, an exact signature match skips the mapping step. The review screen says
      a saved mapping was used, shows it, and offers "Change column mapping" (back to the
      pre-filled mapping step).
    - Settings: a short list of saved mappings (the headings, saved date) with Delete.
  - Out: MSP XML / P6 XER (no mapping step); fuzzy or partial header matching; sharing mappings
    between devices beyond normal export/import of the data file; a mapping name field.
  - Files: `src/js/store.js` (migration step + default), `react/src/services/scheduleService.ts`,
    `react/src/pages/Schedule.tsx`, `react/src/pages/Settings.tsx`, `react/src/types/pcc.d.ts`,
    `tests/test_store_schema_v54_migration.js` (`FINAL_SCHEMA_VERSION` 68 + the step's checks),
    a new e2e test.
  - Acceptance: migration v67→v68 test; e2e: map + tick → saved; same headings → no mapping
    step and the saved mapping applied; different order or one changed heading → mapping step as
    today; "Change column mapping" works; Settings delete removes it; unticked → nothing saved;
    the new test fails on the old build first; `test_schedule_import_column_mapping_e2e.js` and
    the full suite green in UTC and IST; Chromium shots of the mapping step, review screen and
    Settings list (both themes, 1440×900 and 412×915).
  - Risks: first schema bump since 67 (Gate 1.2 had pencilled in 68; it now takes the next free
    number); `store.js` is shared with At a Glance, so the mirror must be rebuilt and its 4 tabs
    compared; a template whose headings stay the same but change meaning would map silently,
    which is why the review screen always shows the mapping used.
- **Status:** done 2026-12-03 (Aditya signed off on the look). Schema 68
  (`settings.import_column_mappings`; the mapping is stored per column in column order, not by
  heading, so repeated headings can't collide). `scheduleService.ts`: `importHeaderSignature`,
  `findSavedImportMapping` (used by `readImportFile`, which then returns `usedSavedMapping`),
  `saveImportMapping`, `deleteImportMapping`. Headings PCC already recognises never consult a
  saved mapping. **Layout bug found (pre-existing):** at 412 px the mapping step's picker column
  was cut off (120/100/160 px column minimums); now shrinkable columns. New
  `test_saved_import_mappings_e2e.js` (4/13 on the old build). Full suite ran green (UTC + IST)
  before the phone fix; after it only the two import tests ran, at Aditya's request (next full run
  with the next gate). Mirror rebuilt (`store.js`): 8/8 tab shots byte-identical.

**Gate 4.2a — MS Project XML resources and assignments (split from 4.2, 2026-12-03).**
- **Code today:** `mspXmlService.js` skips `<Resources>`/`<Assignments>` on purpose (its header:
  deferred to "a future, focused gate"). PCC already has portfolio-wide `resources` and
  `resource_assignments` (`newResource`, `newResourceAssignment`), so **no schema change**.
- **Agreed scope (Aditya, 2026-12-03):**
  - Goal: an MSP XML import also brings in its resources and assignments, never duplicating a
    resource.
  - In: parse Resources (name, type, max units) and Assignments (task UID, resource UID, units);
    Work → labor, Material → material, Cost resources skipped with a warning; match to existing
    PCC resources by exact name (trimmed, case ignored) = use existing; close names (fuzzy) are
    flagged and need a choice (use existing / create new); new names show "will be created" and
    can be unticked (that resource and its assignments are skipped); a "Resources" section on the
    import review step; confirming creates the chosen resources and one assignment per MSP
    assignment on the new schedule's activities, quantity = MSP units (300% → 3).
  - Out: P6 (Gate 4.2b), resource export (4.3), resource calendars/rates/costs, activity codes,
    editing existing resources.
  - Files: `src/js/mspXmlService.js`, `react/src/services/scheduleService.ts`,
    `react/src/pages/Schedule.tsx`, new tests.
  - Real-file input: Aditya's usual MSP layout (a 66 kV substation schedule). Tests use made-up
    names in XML shaped like his export; the real file stays out of the repo.
  - Acceptance: parser tests (resources, assignments, units, cost-resource skip); e2e: matched /
    new / close-match, unticked creates nothing, no duplicate ever, assignments on the right
    activities with the right quantity; existing MSP import tests green; new tests fail on the old
    build first; full suite UTC + IST (also covers the run owed from 4.1); Chromium shots of the
    review step, both themes and sizes.
  - Risks: fuzzy matches can be wrong (hence the explicit choice); MSP units are % of one unit, so
    0.5 means half-time and quantity becomes 0.5 (shown before saving); MSP version quirks.
- **Status:** parked 2026-12-03: Aditya's usual MSP layout carries no resources (its Resource and
  Assignment sheets are empty), so 4.5 comes first. Scope still valid.

**Gate 4.2b — P6 XER resources and assignments.** Deferred until Aditya works in P6 again
(2026-12-03). Same matching rules as 4.2a, from `RSRC`/`TASKRSRC`.

**Gate 4.2 — MSP XML / P6 XER resource assignment import.** *Split into 4.2a and 4.2b above
(2026-12-03); the original text is kept below for reference.*
- **Build:**
  - Import `RSRC`/`TASKRSRC` (XER) and Resources/Assignments (MSP XML).
  - Match to existing PCC Resources by name. Show a preview of new vs. matched resources.
  - Never create a duplicate without confirmation.
- Activity codes are a separate decision.
- **Tests:** fixture files for both formats; matched, new and duplicate cases.
- **Status:** open.

**Gate 4.3 — Resource assignment export (after 4.2).**
- **Build:** emit the same tables. Round-trip tests.
- **Status:** open, conditional.

**Gate 4.4 — `.sml` / `.plf` import.**
- Blocked until Gate 0.3 identifies the producing software. Then inspect feasibility before
  scoping.
- **Status:** closed 2026-11-26 (Gate 0.3): no `.sml`/`.plf` files are in use.

**Gate 4.5 — MS Project's Excel export, imported properly (2026-12-03).**
- **Code today:** Aditya's usual export (Task_Table sheet: ID, Active, Task Mode, Name, Duration,
  Planned %, Completed %, Baseline Start/Finish, Actual start/finish, Predecessors, Outline Level…)
  imports with every duration lost ("22 days" fails `parseNumber`), lagged links like "3FS+5d"
  rejected, Outline Level ignored (summaries become activities), progress columns unmapped.
- **Agreed scope (Aditya, 2026-12-03):**
  - Durations: "N days/day/d" (decimals kept), w/wk ×5, h/hrs ÷8, mo ×20; MSP's "?" estimate mark
    dropped; elapsed units (edays) read as days with a warning.
  - Lags: same unit rules ("3FS+5d", "3SS+2 days", "4FF-1w"); percent lags skipped with a warning.
  - Outline Level → WBS: a row whose next row is deeper is a summary → WBS item (parent from the
    level above, codes from outline position 1, 1.2, 1.2.3…); leaves go under the nearest summary;
    the level-0 project row is skipped; links to summaries warned and skipped (as the XML import).
  - 0-day leaf → milestone.
  - Aliases: "Completed %" → % complete; "Actual start/finish" → actual dates carried through
    `buildScheduleRecords`, status derived from them when there's no Status column; "Outline
    level"; "Active" (rows marked No skipped, counted on review). Mapping pickers offer the new
    keys; the Excel grid editor's `CANONICAL_HEADERS` unchanged.
  - Out: resource/assignment sheets (4.2a), Task Mode, custom columns (e.g. "Flot"), baselines as
    their own record, changing how PCC's own template imports. No schema change.
  - Files: `src/js/scheduleImportService.js`, `react/src/services/scheduleService.ts`, maybe a help
    line in `Schedule.tsx`, tests.
  - Acceptance: unit tests for every duration/lag form, summaries, level-0 skip, milestones,
    inactive rows, actuals; e2e with a made-up MSP-shaped workbook (0 unreadable durations, 0 lost
    lagged links, WBS built, summaries not activities); Aditya's real file checked on this laptop
    only, counts only (before: 104/104 durations lost, 14 links dropped; target 0 and 0); existing
    import tests green; new tests fail on the old build; full suite UTC + IST (also the run owed
    from 4.1); Chromium shots of the review step, both themes and sizes.
  - Risks: unit conversions assume 5-day weeks, 20-day months, 8-hour days (review warns when a
    non-day unit was converted); Outline Level relies on outline row order (MSP's export has it);
    summary rows stop being activities.
- **Status:** open, scope agreed 2026-12-03; build next.

---

## Phase 5 — Decision required before any scoping

- **Resource rate × usage → cost.** It's a standing "not picked" decision. If Aditya reopens
  it, scope it as **planned cost only** (budgeting), never as actuals, because two sources of
  actual cost would double-count in EVM.
- **Mobile Gantt simplification.** Only after a concrete pain point on a real phone.
- **Foldable / expanded-window QA.** Only if a foldable is in real use.
- ~~**Master-prompt Phases 8–9.**~~ Closed 2026-11-26: the text is no longer available.

---

## Phase 6 — Foundation and maintenance (added 2026-11-11)

From the same audit as Phase 0.5. None of these change what the app does for the user; they
make it safer to keep changing.

**Gate 6.1 — Automated checks on every push.**
- **Gap:** there is no `.github` folder. The "committed build is stale" mistake has shipped
  before (see CLAUDE.md) and only a manual diff catches it.
- **Build:** one workflow, on push and pull request:
  1. `npm ci` in `react/`, `tests/` and `mirror-app/`;
  2. `npx tsc --noEmit` in `react/` and `mirror-app/`;
  3. `node build.js` and `node mirror-app/build.js`;
  4. `git diff --exit-code index.html mirror-app/index.html` (both builds were confirmed
     reproducible on 2026-11-11: a fresh build produced no diff);
  5. `npm test` twice, in UTC and with `TZ=Asia/Kolkata`.
- **Out:** building installers in CI (needs the signing keystores, which never leave Aditya's
  machine).
- **Cost:** the suite takes about 5 minutes per zone. Confirm with Aditya that GitHub Actions
  minutes are acceptable for this repo before enabling.
- **Docs:** CLAUDE.md's "solo repo with no CI" lines change to "merge when the check is green".
- **Status:** closed 2026-11-26, replaced. Aditya chose not to use GitHub at all. Built
  instead: `.githooks/pre-push`, a local check (enable with `git config core.hooksPath
  .githooks`) that refuses a push with uncommitted source changes or a stale `index.html`
  (it rebuilds and compares, ignoring line endings), and warns, without blocking, when a file
  the mirror app uses changed after `mirror-app/index.html` (that app can't be rebuilt on the
  exFAT SSD). Tested: clean push allowed, stale build refused, dirty tree refused, mirror
  warning shown. The test suite still runs locally before each merge, not on push.

**Gate 6.2 — Lift the storage ceiling (conditional on Gate H.3's reading).**
- **Decide first, from Aditya's real meter reading:** below about 50% with slow growth, close
  this gate and re-check yearly. Otherwise pick ONE of the two options below and get it
  confirmed. This is the highest-risk gate in this file: a mistake loses data.
- **Option A — move only extracted document text out.** `extraction.text` (up to 50,000
  characters per document) goes to IndexedDB and the record keeps a reference. Small, and
  likely the largest single consumer for a document-heavy user. It needs a deliberate
  exception to "`blobStore.js` holds binary blobs only", or its own object store in
  `sharedIndexedDb.js`. Every reader of `extraction.text` must be found and made to load it
  (Documents, Document Review prompt, command palette search, export, the mirror snapshot).
- **Option B — move the whole store to IndexedDB.** Requirements, none optional:
  - `store.get()` stays synchronous. Only loading at boot and saving become asynchronous, and
    the router's first render waits for the load.
  - **Spike before scoping:** prove in real Chromium AND in the Android WebView that a write
    started from `pagehide`/`visibilitychange` actually commits. `localStorage` is synchronous,
    which is what makes today's `flushPendingSave` reliable. If the IndexedDB write does not
    reliably commit, keep a small synchronous write-ahead copy of the pending change in
    `localStorage` and replay it at boot.
  - One-time copy from `localStorage`; the old value is kept under a renamed key and is never
    deleted automatically.
  - If IndexedDB is unavailable, fall back to today's `localStorage` path unchanged.
  - The mirror app (which loads `store.js` and has no persistent data) keeps working.
  - Unit tests evaluate `store.js` against a stub `window`; they must keep passing.
- **Tests (either option):** a migration test from a real-shaped `localStorage` payload; kill
  the page mid-save and reload; export and re-import round trip byte-equal; the fallback path;
  the full suite; a Chromium run with 10,000 activities saving and reloading.
- **Status:** open, conditional.

**Gate 6.3 — Make the docs usable (docs only, nothing deleted).**
- **Gap:** `HANDOFF.md` is 622 KB, `README.md` 533 KB, `CLAUDE.md` 72 KB. `CLAUDE.md` is
  loaded into every session, and `README.md` ships to end users inside the zip.
- **Build:**
  - `CLAUDE.md`: standing rules and commands only, target under 15 KB. Each bug history
    becomes one rule line plus a pointer; the full stories move to `docs/GOTCHAS.md`.
  - `HANDOFF.md`: current state plus the last two sessions. Older sessions move, unedited, to
    `docs/HANDOFF_ARCHIVE.md`.
  - `README.md`: a short user guide (what it is, how to open it, backup, the three apps). The
    build history moves, unedited, to `docs/BUILD_HISTORY.md`.
  - The end-user zip keeps shipping only the short `README.md`.
- **Check:** every file path and command named in the new `CLAUDE.md` exists and runs; every
  rule in the old `CLAUDE.md` is still findable in the new one or in `docs/GOTCHAS.md` (do
  this as a line-by-line pass, not by memory).
- **Status:** closed 2026-11-26. CLAUDE.md 75 KB → 11.3 KB (rules, commands, closed decisions).
  Moved unedited and byte-verified: the old CLAUDE.md → `docs/GOTCHAS.md`, README's history →
  `docs/BUILD_HISTORY.md` (README now 4 KB, a user guide with backup and the three apps),
  HANDOFF before 2026-11-11 → `docs/HANDOFF_ARCHIVE.md` (HANDOFF now ~22 KB). Line-by-line
  mapping in `docs/RULES_CHECKLIST.md`; all 40 paths named in CLAUDE.md exist. Stale references
  in `.claude/docs`, the `pcc-ui` skill and this file repointed; code comments that say "see
  CLAUDE.md's React migration notes" still resolve (the rule is in CLAUDE.md, the story in
  GOTCHAS.md under the same name).

**Gate 6.4 — Small correctness fixes (no schema change).**
- Commitments shows "$" for every project: `formatMoney` in
  `react/src/services/commitmentsService.ts` hardcodes it, while Cost, Portfolio, Executive
  Center and Reports use the project's `currency`. Use the row's project currency. Check the
  Commitments totals row: if it can span projects with different currencies, show per-currency
  totals, never one mixed sum.
- Generated text such as "10 activity(ies)" (6 places in `react/src/services/`): real plurals.
- **Tests:** e2e with two projects in different currencies; control run.
- **Status:** closed 2026-11-26. Commitments rows use the project's currency (Cost's format;
  plain number when none is set) and KPI totals are per currency ("INR … · USD …"). The plural
  count was really ~20 in `react/src/services/` (not 6) plus 39 in `pages/`; Aditya chose
  services only, via `react/src/utils/plural.ts`. **Left for the Phase 7 page passes:** the 39
  "word(s)" strings in `react/src/pages/`, and `schedulePerformanceEngine.js`'s "day(s)".
  Also found, not fixed: Change Orders' own `formatMoney` shows no currency at all.
  `test_commitments_currency_e2e.js` fails on the old build; three existing tests updated to
  the new wording/currency.

**Gate 6.5 — Cold-start time (conditional).**
- **Measured:** first content at 0.75 s unthrottled, 3.1 s at 4× CPU throttle, 4.7 s at 6×,
  because all 6.4 MB is parsed on every launch. About 4.2 MB of that is libraries needed only
  when a file is opened (xlsx, ExcelJS, mammoth, pdf.js and its worker, sql.js).
- **Decide first:** time a cold launch on Aditya's phone. Under about 2 seconds, close this.
- **Build, if needed:** ship those libraries as inert `<script type="text/plain">` blocks and
  evaluate each on first use through one small loader. Every caller is already asynchronous
  (they parse files). Still one self-contained `index.html`, no network. Keep the rule that
  React loads before jszip.
- **Tests:** each file type still opens after a cold start in Chromium; the suite; before and
  after timings recorded in HANDOFF.md.
- **Status:** open, conditional.

**Gate 6.6 — Development dependency advisories (no shipped change).**
- `tests/` reports 2 high (undici, through jsdom) and `packaging/` reports 12 (the
  electron-builder chain). None of this code ships inside the app. Run `npm audit fix`
  without `--force` in each, re-run the suite, and before the next Windows build confirm the
  Electron major in `packaging/package.json` is still a supported one.
- **Status:** open.

---

## Phase 7 — Visual refresh (added 2026-11-11)

### Read this before any Phase 7 gate

**This is the fourth visual programme on this app** (UI Modernization, the 8-gate UI/UX
Overhaul, the 12-gate PCC Redesign). Read the `pcc-ui` skill and `.claude/docs/*.md` first. The
structure those programmes built (navigation groups, React pages, modal accessibility, command
palette, density setting, status-badge icons) stays. Phase 7 changes how it looks and how much
it shows at once, not how it works.

**What the 2026-11-11 screenshots showed** (seeded data, light and dark, 1366×820 and 412×915):
1. Everything is a white rounded card with a border on a grey page, including cards inside
   cards. Nothing is more important than anything else.
2. The active sidebar item has a blurred violet glow and a coloured left stripe.
3. Three typefaces with three jobs: Space Grotesk titles, Inter body, IBM Plex Mono for every
   number (with slashed zeros). KPI figures look like terminal output.
4. Small uppercase letter-spaced labels on nearly every field, tile and column.
5. A tinted pill badge on every table row, even for the neutral state ("NOT STARTED" ten times
   in a row).
6. The Schedule toolbar is nine equal-weight buttons wrapping to two rows.
7. Two different tab designs (underline on Schedule, filled buttons on Executive Center).
8. On a phone, Portfolio stacks seven full-width KPI cards (about 800 px) above the first
   project, and the title block truncates the page name to "Por…".
9. Most pages open with a sentence explaining the page under its title.
10. 425 of the 1,215 inline `style={{…}}` objects in `react/src/pages` set `fontSize` directly,
    so the type scale cannot be changed from `styles.css` today.

Items 1–5 and 9 together are what makes an interface read as machine-generated: each choice is
the most common default, and they are applied evenly everywhere. The fix is not a different set
of defaults. It is deciding, per screen, what matters most and letting the rest recede.

**Direction (recommended; Gate 7.0 confirms it on real screens before anything ships):**
- **Fewer boxes.** Page and content share one surface. Sections are separated by space and a
  hairline. A bordered card is for a discrete object you can act on (a project, a risk, a
  dialog), never a wrapper for a heading plus a table.
- **One family for text.** Titles, body and figures in the same family, with weight and size
  doing the work. Figures use tabular numerals, not a monospace face. Monospace stays only for
  identifiers (activity IDs, document numbers, codes).
- **Neutral primary, colour means status.** The primary button is ink (near-black on light,
  near-white on dark). One accent hue is used only for selection, focus and links. Green,
  amber, orange and red then carry status and nothing else.
- **Quiet by default, loud by exception.** In tables, status is a small dot plus text; the
  neutral state has no colour at all. Pill badges stay for record headers and cards.
- **One primary action per view.** Everything else goes into grouped menus, following the
  existing "⋯" convention in CLAUDE.md.
- **Sentence-case labels.** Uppercase tracking stays on table column headers only.
- **Tighter geometry.** Card radius 8 px, controls 6 px. Shadows only on things that float
  (menus, dialogs, toasts, the drawer).
- **Keep the title block.** "Sheet / Company / Client / Project / Date" borrows from a drawing
  title block. It is the one element that belongs to this trade; refine it, don't replace it.

**Do not build any of these** (they are the look to get away from):
- gradients on surfaces, text or buttons; glows; blurred coloured shadows; `backdrop-filter`;
- an indigo or violet accent; more than one accent hue; decorative colour on headings;
- coloured left-edge stripes on cards or rows as decoration;
- emoji, or a sparkle icon for AI features (the label says "AI"; that is enough);
- a rounded card around every section; cards inside cards; radius above 8 px;
- uppercase letter-spaced labels outside table headers;
- large centred illustration-style empty states;
- a subtitle that restates the page title, or instructions under a title;
- new animation. `MOTION_SYSTEM.md` already covers what exists.

**Copy rules for every Phase 7 gate:** labels are nouns, buttons are verbs, numbers come with
their unit. No sentence under a page title unless it states something the user cannot see on
the page. Help text lives in the empty state and in field hints.

**Hard constraints:**
- Offline and single file. Any font is a local OFL-licensed woff2 inlined by `build.js`
  (today: 7 files, 136 KB). Fonts ship in all three apps, so record the size change.
- `styles.css` is shared with the mirror app. Every Phase 7 gate rebuilds it and checks its
  four tabs at 412×915.
- Both themes in every gate. Text contrast at least 4.5:1, measured with the axe procedure in
  the `pcc-visual-qa` skill, not judged by eye.
- Token NAMES stay (`--signal-amber` included: tests reference it by name). Values change.
  `test_module_accent_tint.js`, the `.icon-btn` target-size test and the Gantt fill assertions
  in `test_schedule_gantt_e2e.js` must keep passing or be updated in the same gate with the
  reason written down.
- No change to any engine, store shape, route name or public page hand-off
  (`filterByProject`, `expand<X>`, `createFromMeeting`).
- Header space at phone width is used up (CLAUDE.md). Nothing new goes in the title block.
- The density setting and focus mode keep working.
- A React page's state resets on remount; do not design anything that assumes otherwise.

**How a Phase 7 gate is accepted:** before-and-after screenshot pairs from the same seeded
dataset, same screens, both themes, 1440×900 and 412×915, sent to Aditya. He approves the look
of each gate. Tests prove nothing broke; they cannot prove it looks right.

**Gate 7.0 — Baseline and direction (nothing ships).**
- **Build (dev-only):** `tests/visual/shots.js`: seeds a fixed dataset (three projects in
  different health states, a 10-activity schedule each, risks, RFIs, a change order, a
  commitment, a document) and screenshots Dashboard, Portfolio, Schedule (Activities and
  Gantt), Risk Register, Executive Center, Documents and Settings, in both themes at both
  sizes. Not part of `npm test`. Every later gate reuses it.
- **Then:** apply the direction above to three screens only (Dashboard, Schedule Activities,
  Risk Register) as a throwaway override stylesheet, and show Aditya two variants side by
  side with the current look:
  - **Variant A:** Inter for everything (drops Space Grotesk, adds no bytes), cool neutral
    greys, one restrained blue accent.
  - **Variant B:** IBM Plex Sans with the existing IBM Plex Mono (one family with an
    engineering character; drops Inter and Space Grotesk), slightly warm neutral greys, a
    teal or green-blue accent.
- **Aditya decides** (use `AskUserQuestion`, with the screenshots): typeface; accent hue;
  ink primary button yes or no; whether the per-module header tints stay, shrink to a
  hairline, or go.
- **Output:** the decisions written into `.claude/docs/DESIGN_SYSTEM.md` as exact token
  values, and the `pcc-ui` skill's typography lines updated to match. The override stylesheet
  is deleted.
- **Status:** closed 2026-11-26. Aditya chose: **Variant A** (Inter everywhere, slate neutrals,
  blue accent `#2563eb` / `#60a5fa`), **ink primary button**, module tint **shrunk to a
  hairline**, and **Kubai duotone sidebar icons** (MIT; an addition to this gate's choices, at
  his request). Exact tokens and the route→icon map: `.claude/docs/DESIGN_SYSTEM.md` "Phase 7
  target". `tests/visual/shots.js` (32 baseline shots, fixed seed, frozen IST clock, optional
  `--css`/`--icons`/`--axe`) is committed; screenshots, sheets and the critique stay in
  `scratch/pcc-7.0/`. Baseline axe color-contrast failures to fix in 7.2/7.5: Portfolio (5 light,
  3 dark) and Documents (2). Design skills used: ui-ux-pro-max (Data-Dense Dashboard style),
  design-critique with Impeccable's audit rubric (`repos/impeccable`), frontend-design's
  generic-tell review, WCAG 2.2 skill (`repos/claude-wcag-skill`), pcc-visual-qa.

**Gate 7.1 — Make the type scale changeable (no visual change).**
- **Build:** replace inline `fontSize` (425 occurrences) and any inline colour or radius in
  `react/src/pages/*.tsx` with the existing `--text-*` tokens or a small set of text classes
  in `styles.css`. Same for the 30 literal `font-size` values in `styles.css`. Work page group
  by page group.
- **Acceptance:** screenshots before and after are visually identical (allow sub-pixel text
  differences only where a 13.5 px value snapped to a token; list each one). Suite green.
- **Out:** changing any value. This gate exists so that 7.2 is a one-file change.
- **Status:** closed 2026-11-27. The real count differed from the 425 above: 276 of 432 inline
  sizes already used tokens; 158 literal sizes, 2 radii and 4 colours in pages plus 30 literal
  CSS sizes were moved. Most were off-scale (12, 13, 13.5…), so Aditya chose exact interim
  tokens (`--text-9` … `--text-24`) over snapping, and nothing moved at all: 32/32 baseline
  shots, 80/80 shots of 20 more routes and 8/8 At a Glance shots are byte-identical to `main`.
  New `test_no_style_literals.js` (fails on the old build) keeps literals out. Kept as-is for
  7.2: `--surface-2`/`--border-default` are dark greys in both themes (a pre-existing light-mode
  bug). `shots.js` gained `--index` and any-route screens, and now seeds `Math.random` so runs
  are byte-repeatable.

**Gate 7.2 — Foundation tokens (`styles.css` only).**
- **Build:** the typeface, neutral scale, accent, status colours, radii, shadows and focus
  ring decided in 7.0, for both themes. Tabular numerals on every figure (verify in Chromium
  that the bundled font subset actually contains them; if not, re-subset or keep the mono face
  inside tables only). Remove unused font files.
- **Acceptance:** contrast measured on badges, heat map cells, secondary text, placeholder
  text and disabled controls in both themes; bundle size before and after recorded.
- **Status:** done 2026-11-27 (Aditya signed off on the revised look). Variant A tokens in both themes; ink primary button moved here from 7.4 (Aditya's
  call); Inter everywhere with tabular numerals (verified in the subset; KPI figures marked
  `.mono` in pages fixed by a `.kpi-card__value.mono` rule); Space Grotesk removed (−33.7 KB
  main, −33.1 KB mirror); radii 6/8/8; Gate 7.1 interim sizes aliased onto the kept scale
  (Aditya's call); planning/management module hues moved off violet (Aditya's call). Contrast:
  light status hues darkened by the smallest step that clears 4.6:1 as text, badge and heat-map
  text re-solved, placeholders on `--text-secondary` (browser grey was 4.17:1 on dark);
  disabled controls (45% opacity) are exempt under WCAG 1.4.3 and unchanged. axe: 0 failures
  on 28 screens × 2 themes (22 before). Shadows already floating-only; focus ring follows the
  new accent (5.2:1 / 7.6:1). New `test_design_tokens_phase7.js`. Revised after Aditya's first
  review: dark mode's single near-black surface hid the sections, so dark now uses
  ColorOS-style elevation (near-black page `#0a0a0b`, grey content `#1c1d21`), with dark status
  shades re-solved; still 0 axe failures. "One surface" now applies to the light theme only.

**Gate 7.3 — Shell.**
- **Build:** sidebar (active item is a plain filled row, no glow, no stripe; group headers
  quieter), title block (refined, and the page name no longer truncates to "Por…" at 412 px:
  drop or shrink the "Sheet" label there before truncating the name), footer, command
  palette, toasts, dialogs, drawer, "⋯" menus.
- **Tests:** the navigation, modal, palette and tablet/mobile e2e files stay green.
- **Status:** done 2026-11-27 (Aditya signed off on the look). **Roadmap vs code:** the
  phone title truncated because six header icons took 300 of 412 px (36 px left for the name;
  all 29 names truncated), not because of the "Sheet" label, so dropping the label alone would
  have changed nothing. Aditya chose: at <=780 px Export / Import / Density / Focus move into the
  nav drawer as labelled rows (Home and Theme stay); 0 of 29 names truncate at 412 px (4 longest
  still do at 360 px). Sidebar: plain filled active row (gooey blur layer and left stripe gone),
  sentence-case group headers; Kubai duotone icons on all 29 routes (Storage Management had none);
  title block: 2 px module hairline only, hairline cells, sentence-case labels; footer sentence
  case; palette: sentence-case groups, same fill as the sidebar, no stripe, detail text fixed
  (4.28:1 on the highlight in dark, found by opening the palette under axe); toasts: ink surface
  plus status dot. Dialogs, drawer and "⋯" menus already met the rules (no change). Index
  6,324 → 6,354.8 KB (icons); mirror 678.4 → 678.7 KB, its tabs byte-identical. axe 0 on 32
  baseline shots + 16 shell states. New `test_shell_phase7.js` (1/14 on the old build).

**Gate 7.4 — Shared components.**
- **Build:**
  - buttons: three levels only (primary, secondary, quiet), one size per density;
  - inputs and selects: one height, one chevron, visible labels (about 15 pages have a
    filter input whose only label is its placeholder);
  - tabs: one design everywhere;
  - status: dot plus text in tables, pill in headers and cards, nothing coloured for neutral;
  - KPI figures: one stat strip (a single row with hairline dividers) on desktop, a compact
    two-column grid on phones, replacing the grid of equal cards;
  - tables: row height per density, right-aligned figures, sticky header;
  - empty states: one line of what is missing plus the action that fixes it;
  - pointer targets at least 24×24 px (Schedule has 31 smaller at phone width, Reports 13).
- **Tests:** an e2e check that no visible control on the eight baseline screens is under
  24 px, and that every visible input has an accessible name.
- **Status:** done 2026-11-27 (Aditya signed off on the look). Aditya's calls: search
  boxes get a magnifier + screen-reader name (not a visible label); "fewer boxes" moves to 7.5
  per page; empty states restyled now, their actions wired in 7.5. **Roadmap vs code:**
  measured in Chromium, Schedule had 0 sub-24 px controls at phone width (11 checkboxes), 8
  14 px sort buttons on desktop; Reports' 13 = 4 native 19 px selects + 9 checkboxes; with
  WCAG 2.5.8's spacing exception none failed, but all are now >= 24 px (checkboxes 18 px with
  clearance). 18 search boxes on 17 pages (Cost's was missed by the roadmap's count). Built:
  three button levels (blur hover gone; `.btn--quiet`), `--control-h` per density (36/32/40,
  44 touch) for buttons and fields, tabs unified (Executive Center x2, Portfolio Cards/Compare)
  with a plain underline, Gantt zoom on `aria-pressed`, status dots in tables, KPI strip / 2-col
  phone grid, `.data-table` sticky header + `--row-py` + `.num`, quiet empty states with an
  action slot. **Moved to 7.5:** KPI/label sentence case (108 uppercase strings in 18 pages,
  several read by tests). New `test_components_phase7.js` (1/16 on the old build) and
  `shots.js --audit 1` (fails the old build on 10 shots, passes 32/32 now). axe 0.

**Gate 7.5 — Page passes (six separate gates; stop after each).**
Apply 7.2–7.4 and the "one primary action" rule. No new features, no moved data.
- **7.5a Overview:** Dashboard, My Work, Action Centre, Portfolio, Project Workspace,
  Executive Center. These are also the mirror app's pages. Dashboard: the "Current context"
  card duplicates the title-block switcher on desktop; show it only where the title block
  hides the switcher. Portfolio on a phone: first project visible without scrolling.
- **7.5b Schedule:** toolbar becomes one primary action plus grouped menus (Import / Export /
  Baseline); Activities table; Gantt colours from tokens. The Gantt reads the CPM engine's
  results and must not recompute or alter them (see the `pcc-ui` skill's hard constraint).
- **7.5c Registers:** Risk Register (heat map from tokens, quieter), RFI/TQ, Change
  Management, Decision Register, Meetings, Delay & Recovery, Lookahead.
- **7.5d Cost and supply:** Cost, Commitments, Resources, Vendors, Vendor Performance.
- **7.5e Documents and system:** Documents, Document Types, Document Control, Storage,
  Daily Log, Lessons Learned, Knowledge Base, Reports (the screen), Settings; also Companies &
  Clients (a real route no 7.5 gate listed; added 2026-11-30 with Aditya's yes).
- **7.5f Vendor Profile:** the profile screen that opens from the Vendor list (11 tabs,
  ~1,100 lines, 15 primary buttons), left out of 7.5d. Split from 7.5e (Aditya, 2026-11-30).
- **Status:** 7.5a done 2026-11-27 (Aditya signed off on the look); 7.5b done 2026-11-28
  (Aditya signed off on the look); 7.5c done 2026-11-28 (Aditya signed off on the
  look); 7.5d done 2026-11-28; 7.5e done 2026-11-30 (Aditya signed off on the look); 7.5f done
  2026-11-30 (Aditya signed off on the look). Gate 7.5 is complete.
  7.5f: Projects / Contacts / Performance rows → `RowMenu` (Edit / Remove); Documents rows keep
  View / Download (+ History only with older revisions), New Revision / Delete in "⋯" (new
  `editLabel` prop); Overview labels no longer `toUpperCase()`; ~20 labels to sentence case;
  10 date displays via `formatDate`; empty tabs offer their action; 3 plurals; Overview and tab
  summaries flat. **Layout bug found (pre-existing):** the Documents tab scrolled sideways at
  412 px (4 unshrinkable buttons per row); rows now wrap. `styles.css` untouched. New
  `test_vendor_profile_phase7.js` (2/21 on the old build).
  7.5e: rows on Daily Log, Lessons Learned, Knowledge Base, Document Types and Companies &
  Clients use `RowMenu` (new `deleteLabel` prop gives "Archive"); explainer panels and title
  sentences removed on 7 pages; ~40 labels to sentence case (incl. Daily Log's
  `toUpperCase()` detail labels); dates via `formatDate` (Daily Log rows, lessons, meeting links,
  Settings "Today"); Document Control and Storage sections flat, Storage KPIs one strip;
  empty states with actions (Reports gains one); 3 plurals. **Layout bug found:** Storage's App
  data rows overflowed at 412 px on a long key; rows now wrap. `styles.css` untouched, mirror
  unaffected. New `test_documents_system_phase7.js` (5/33 on the old build).
  7.5c: rows on RFI / TQ, Change Orders, Decisions and Meetings are Details + ⋯ (shared
  `RowMenu`; RFI page 17 → 9 buttons with test data); ~40 capitalised labels → sentence case;
  sentences under the title removed (Change Management, Delay & Recovery, Lookahead); empty
  states offer their action (Add X / Go to Portfolio / Go to Schedule); Change Orders show the
  project's currency (`changeOrdersService.formatMoney(amount, currency)`, the 6.4 finding);
  heat map in the text face with token colours and no tint on empty cells, no instruction line;
  RFI overdue section flat, dates via `formatDate`; Delay & Recovery sections `.panel--flat`,
  figures out of `.mono`; Lookahead dates via `formatDate`, kind in the meta line instead of
  "[Activity]", window buttons "7 days"… with `aria-pressed`. **Follow-up fixed the same day:**
  register rows, details and meeting links show dates via `formatDate` (Meetings, Decisions,
  RFI, Change Orders, Risks, Delay & Recovery); heat-map cells are buttons (Tab, Enter/Space,
  a name, `aria-pressed`, the app's focus ring).
  7.5d done 2026-11-28 (Aditya signed off on the look). **Correctness found:** Cost showed no
  currency and its Summary/EVM tiles summed all projects' money into one figure; now rows carry
  the project's currency, tiles are per currency, and portfolio CPI/SPI is "—" when currencies
  differ. **Layout bug found:** Vendor List ran off a phone screen (View Profile as a primary +
  Edit + Delete per row); now View Profile (secondary) + ⋯. Rows on Cost Budget/Actuals,
  Commitments, Packages, Resources (all three tabs) and Vendors use `RowMenu`; no title
  sentences; ~25 labels to sentence case; 12 plurals; dates via `formatDate`; Vendor dashboard is
  one KPI strip (was six boxed tiles + a heading repeating the tab); Leveling, Summary, EVM and
  Vendor Performance sections flat; figures out of `.mono`; Cost money in whole units; new
  `MoneyFigure` keeps "INR 8,16,00,000" on one line on desktop (it broke after "INR").
  `styles.css` untouched, mirror unaffected. New `test_cost_supply_phase7.js` (3/29 on the old
  build). Not in this gate: the Vendor Profile screen.
  `styles.css` changed (heat map), so At a Glance was rebuilt: 6 of 8 shots byte-identical, dark
  Dashboard and My Work differ by a few PNG bytes with no visible change.
  New `test_registers_phase7.js` (3/28 on the old build).
  7.5b: toolbar = + New Schedule (only primary), Calculate Schedule, Import ▾ (Import Schedule,
  Edit Excel), Export ▾ (MS Project, P6), ⋯ (Save Baseline, Edit Schedule, AI summary, Delete).
  **Roadmap vs code:** Gantt colours were already tokens (no hex/rgb anywhere in the page); only
  its SVG text sizes were literal, now tokens. The Gantt never recomputed CPM; a test now locks
  that in. Subtitle removed; one primary per tab (Gantt's + Add Activity, milestone quiet);
  empty states with actions (New Schedule, Go to Portfolio, Add Activity/WBS/Relationship/
  Calendar, Clear filters); 16 "word(s)" → `plural()`; table, Gantt and result sections
  `.panel--flat` (forms keep their box). Phone: the toolbar's buttons take 2 rows instead of 4. `styles.css` untouched, so
  At a Glance is unchanged. New `test_schedule_phase7.js` (8/21 on the old build).
  7.5a found Dashboard's context card was EMPTY at <=1150px and in the mirror app (it reuses
  `.title-block__cell`, which the title block's hide rule caught); the rule is now scoped to
  `.title-block`, and the card shows only at <=1150px (always in the mirror). Portfolio phone:
  first project 1,077 → 537 px (filters fold behind "Filters (n)", <=780px only). One primary
  per view; 64+ uppercase labels → sentence case (abbreviations kept), and `.status-badge` /
  `.card-stat__label` / `.detail-item__label` no longer force capitals (all pages); title
  subtitles removed (Dashboard keeps "n of m match these filters" only when filtered, which
  isn't visible elsewhere); `.panel--flat` on section wrappers (dark keeps the lifted surface);
  empty states with their action (+ Add Project, Clear filters, Go to Portfolio, + New Weekly
  Review); dates out of `.mono`. Left: Dashboard's own 7 phone filters still stack (same fold
  would fix it); Executive Center's "INR 42,00,00,000" wraps in its KPI tile.

**Gate 7.6 — In-app confirmation dialogs (conditional).**
- **Gap:** 48 native `confirm()` calls. They look like the browser, not the app, and cannot
  name the thing being deleted in a styled way.
- **Build:** one shared confirm dialog on the existing `.modal` + `modalA11y`, with the
  destructive action labelled by what it does ("Delete schedule"), never "OK".
- **Cost to weigh first:** it makes every confirmation asynchronous, and 20 test files stub
  `window.confirm`. Decide with Aditya whether the gain is worth that churn. If not, close it.
- **Status:** closed 2026-12-03 (Aditya's call). Counted that day: 47 `confirm()` calls (19 pages,
  3 services, `layout.js`) and 20 test files that stub `window.confirm`. Not worth making every
  delete asynchronous for a better-looking prompt. Native `confirm()` stays.

**Gate 7.7 — Printed reports.**
- **Why separate:** reports are the only part of this app other people see. They are
  printable HTML with their own styles in `react/src/services/reportsService.ts`, so nothing
  in 7.2–7.5 reaches them.
- **Build:** the 7.0 typeface and neutral scale; a proper title block (project, report, date,
  page); tables that break across pages without orphaned headers; figures right-aligned with
  units. Still `window.print()`, still no PDF library.
- **Acceptance:** each report type printed to PDF from Chromium, before and after, sent to
  Aditya. `test_report_template_system_e2e.js` and `test_native_print_gate3_e2e.js` green.
- **Roadmap vs code (checked 2026-12-03):** the print styles are not in `reportsService.ts`;
  they are `styles.css`'s `@media print` block (from line ~3004: forces `#000` on `#fff`, `#999`
  borders) plus `.report-doc` screen rules. `reportsService.ts` adds inline styles, some with
  literal sizes (`"12px"`). There are four printed outputs, not one: Project status report and
  Portfolio summary (Reports page, `reportsService.ts`), Project Snapshot (A4 landscape,
  `.snapshot-doc`) and Management Pack (both `ExecutiveCenter.tsx`).
- **Agreed scope (Aditya, 2026-12-03):**
  - In: Inter + the 7.0 neutral scale in print (replacing the all-black override); a title block
    on every report (project, report name, date via `formatDate`, "Page n of m" via `@page`
    margin boxes); table header rows repeat on each page, no header orphaned at a page foot;
    figures and money right-aligned with unit/currency; `reportsService.ts` inline literal
    sizes onto tokens. Still `window.print()`.
  - Out: new report types or sections, any PDF library, the Reports screen's on-screen look
    (7.5e), the Snapshot's layout beyond type and the title block.
  - Files: `src/css/styles.css` (print block), `react/src/services/reportsService.ts`,
    `react/src/pages/ExecutiveCenter.tsx`, one new test file, possibly small edits to the two
    report tests.
  - Acceptance: the 4 outputs printed to PDF from Chromium, before and after, sent to Aditya;
    the two report tests green; the new test fails on the old build; full suite in UTC and IST;
    0 console errors; then merge, zip, HANDOFF.
  - Risks: page counters come from Chromium (Electron 43 is fine; Android WebView printing is
    untested); `styles.css` changes, so At a Glance must be rebuilt and checked; the Snapshot's
    landscape page needs its own before/after.
- **Status:** done 2026-12-03 (Aditya signed off on the look). Title block on all four outputs
  (`reportsService.titleBlockEl`, `.report-doc__titleblock`; Pack shows it when its cover is off);
  "Page n of m" via `@page @bottom-right`; `layout.js` switches to the light theme on
  `beforeprint` and back on `afterprint`; thead repeats, rows don't split, sections no longer
  `break-inside: avoid`; figure columns `.num` via `numericColumns()`; Portfolio contract total per
  currency. **Found in the before PDFs (pre-existing):** the "1-page" Snapshot printed on 3 sheets
  (screen heading on sheet 1, then the named landscape page); a blank last sheet (`html/body` full
  height); from dark mode a dark frame and white heading; the Pack's "Project Snapshot" heading
  stranded; portrait pages had no margin. All fixed. **Follow-up the same day (Aditya's yes):**
  dates inside report tables via `formatDate`; the S-curve skips activities whose finish is before
  their start (they gave a negative weight and pushed the curve past 100%) and draws its grid with
  `--divider`. Still open: `--grid-line` is undefined, so the Schedule Gantt has no tick grid lines.
  New `test_printed_reports_phase7.js` (2/13 on the old build; follow-up checks 3/16 on the 7.7
  build). Mirror rebuilt: 8/8 tab shots byte-identical.

**Out of scope for Phase 7 unless Aditya reopens them:** a new logo or app icon; charts or
illustrations that do not exist today; onboarding or sample data; mobile Gantt simplification
(Phase 5); any change to navigation groups or route names.

---

## Recommended order

0.1 → 0.2 → **H.1 → H.2 → H.3 → H.4** → 0.3 → 6.1 → 6.4 → 6.3 → then two tracks, one gate at a
time, never two open at once:

- **Look:** 7.0 → 7.1 → 7.2 → 7.3 → 7.4 → 7.5a–f → 7.7 (7.6 closed 2026-12-03).
- **Features:** 1.1 → 3.1 → 1.2 → 2.1 → (2.2) → 3.3 → 3.2 → 4.1 → 3.7 → the rest as needed.
  **Revised 2026-12-03 (Aditya):** planning work first; cost Phase 1 parked. Next: 4.1.

Do 7.0–7.4 before any feature gate that adds a new screen or panel, so new UI is built once in
the new look. 6.2, 6.5 and 6.6 run when their own conditions say so. (Order revised 2026-11-11;
the original was 0.1 → 0.2 → 0.3 → 1.1 → ….)

---

## Kick-off prompt for a new session

> Read `CLAUDE.md` and `DEFERRED_ROADMAP.md` in full. Start at the first gate whose Status is
> `open` in the recommended order. Follow "How to work through this": inspect the code first,
> propose that gate's exact scope, and wait for my confirmation before writing code. Then build,
> pass every item of the test gate, ship per CLAUDE.md, update the gate's Status line, and STOP.
>
> If this file was handed to you directly and the repo's `DEFERRED_ROADMAP.md` differs, the
> handed copy is the newer one (it adds Phases 0.5, 6 and 7): commit it over the repo's copy
> before anything else.
