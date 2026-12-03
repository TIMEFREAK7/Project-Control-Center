/* Project Control Center — data store.
 * No backend, no server. Everything lives in one JS object (window.PCC.store.data),
 * autosaved to localStorage on every change, and exportable to a single
 * project-data.json file for moving between machines.
 */
(function () {
  "use strict";

  // ---- Time zone + local dates (window.PCC.dates) ----------------------------------
  // `settings.time_zone`: "" = Automatic (follow this device's own clock), otherwise an IANA
  // zone like "Asia/Dubai" — for when the device clock and the place you're working differ
  // (e.g. a laptop still on India time on a site abroad). It decides what "today" is
  // (overdue buckets, default dates, the title-bar date, the CPM default data date) and how
  // saved timestamps are displayed. Lives here, not in its own file, because store.js is the
  // one module every app loads (including mirror-app/) and it owns `settings`. Every other
  // module's local-date helper delegates to this when present and falls back to the device
  // clock when it isn't (engines are unit-tested standalone). See CLAUDE.md.
  //
  // NOT used for spreadsheet Date cells: SheetJS builds those in the DEVICE's zone, so
  // scheduleImportService.js's dateCellToIso() must keep reading them device-local.

  function pad2(n) {
    return String(n).padStart(2, "0");
  }

  function deviceTimeZone() {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || "";
    } catch (e) {
      return "";
    }
  }

  function isValidTimeZone(tz) {
    if (!tz || typeof tz !== "string") return false;
    try {
      new Intl.DateTimeFormat("en-US", { timeZone: tz });
      return true;
    } catch (e) {
      return false;
    }
  }

  /** The chosen zone, or "" for Automatic (also "" if a stored zone isn't valid on this
   * device — never throws, never guesses). */
  function chosenTimeZone() {
    var tz = data && data.settings ? data.settings.time_zone : "";
    return isValidTimeZone(tz) ? tz : "";
  }

  /** Local calendar date (YYYY-MM-DD) of `d` (default: now) in the chosen zone. */
  function localIsoDate(d) {
    var dt = d || new Date();
    var tz = chosenTimeZone();
    if (!tz) return dt.getFullYear() + "-" + pad2(dt.getMonth() + 1) + "-" + pad2(dt.getDate());
    var parts = {};
    new Intl.DateTimeFormat("en-US", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" })
      .formatToParts(dt)
      .forEach(function (p) {
        parts[p.type] = p.value;
      });
    return parts.year + "-" + parts.month + "-" + parts.day;
  }

  var DATE_ONLY_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

  function zoneOptions(extra) {
    var tz = chosenTimeZone();
    var opts = extra || {};
    if (tz) opts.timeZone = tz;
    return opts;
  }

  /** Display a date. A date-only "YYYY-MM-DD" value is a calendar date, not an instant, so
   * it's shown as-is in the user's locale format — never shifted by any zone. (The old
   * `new Date("2026-09-24").toLocaleDateString()` parsed it as UTC midnight, so anywhere west
   * of UTC it displayed as the 23rd.) Timestamps are shown in the chosen zone. Invalid or
   * empty input → "" rather than "Invalid Date". */
  function formatDate(value) {
    if (value === null || value === undefined || value === "") return "";
    var m = typeof value === "string" ? DATE_ONLY_RE.exec(value) : null;
    if (m) return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])).toLocaleDateString(undefined, { timeZone: "UTC" });
    var dt = value instanceof Date ? value : new Date(value);
    if (isNaN(dt.getTime())) return "";
    return dt.toLocaleDateString(undefined, zoneOptions());
  }

  function formatDateTime(value) {
    if (value === null || value === undefined || value === "") return "";
    var dt = value instanceof Date ? value : new Date(value);
    if (isNaN(dt.getTime())) return "";
    return dt.toLocaleString(undefined, zoneOptions());
  }

  function formatTime(value) {
    var dt = value === undefined ? new Date() : value instanceof Date ? value : new Date(value);
    if (isNaN(dt.getTime())) return "";
    return dt.toLocaleTimeString(undefined, zoneOptions());
  }

  // Short list used only if this browser can't enumerate zones itself
  // (Intl.supportedValuesOf needs Chromium 99+ / Android System WebView 99+).
  var FALLBACK_TIME_ZONES = [
    "Asia/Kolkata", "Asia/Dubai", "Asia/Riyadh", "Asia/Qatar", "Asia/Kuwait", "Asia/Muscat", "Asia/Bahrain",
    "Asia/Singapore", "Asia/Kuala_Lumpur", "Asia/Jakarta", "Asia/Bangkok", "Asia/Hong_Kong", "Asia/Shanghai",
    "Asia/Tokyo", "Asia/Seoul", "Asia/Karachi", "Asia/Dhaka", "Asia/Colombo", "Asia/Kathmandu",
    "Europe/London", "Europe/Paris", "Europe/Berlin", "Europe/Amsterdam", "Europe/Madrid", "Europe/Rome", "Europe/Istanbul", "Europe/Moscow",
    "Africa/Cairo", "Africa/Lagos", "Africa/Nairobi", "Africa/Johannesburg",
    "America/New_York", "America/Chicago", "America/Denver", "America/Los_Angeles", "America/Toronto", "America/Sao_Paulo", "America/Mexico_City",
    "Australia/Perth", "Australia/Sydney", "Pacific/Auckland", "UTC",
  ];

  function listTimeZones() {
    try {
      if (typeof Intl.supportedValuesOf === "function") return Intl.supportedValuesOf("timeZone");
    } catch (e) {
      /* fall through */
    }
    return FALLBACK_TIME_ZONES.filter(isValidTimeZone);
  }

  window.PCC = window.PCC || {};
  window.PCC.dates = {
    localIsoDate: localIsoDate,
    formatDate: formatDate,
    formatDateTime: formatDateTime,
    formatTime: formatTime,
    chosenTimeZone: chosenTimeZone,
    deviceTimeZone: deviceTimeZone,
    /** The zone actually in effect: the chosen one, else this device's. */
    effectiveTimeZone: function () {
      return chosenTimeZone() || deviceTimeZone();
    },
    isValidTimeZone: isValidTimeZone,
    listTimeZones: listTimeZones,
  };

  window.PCC = window.PCC || {};

  var LOCAL_STORAGE_KEY = "pcc_local_data_v1";
  var SCHEMA_VERSION = 68;

  // Gate H.2: data from a NEWER build (higher schema_version) is refused everywhere, never
  // migrated or saved over. Three apps ship on separate schedules, so an older build will
  // eventually meet newer data; migrate() would otherwise keep it and the next save would
  // rewrite it in this build's older shape.
  var NEWER_VERSION_MESSAGE =
    "This file was saved by a newer version of Project Control Center. Update this app, then import again.";
  function isFromNewerVersion(d) {
    return !!d && Number(d.schema_version) > SCHEMA_VERSION;
  }

  var PROJECT_STATUSES = ["on_track", "at_risk", "critical", "complete"];

  function emptyData() {
    return {
      schema_version: SCHEMA_VERSION,
      meta: {
        app_name: "Project Control Center",
        created_at: new Date().toISOString(),
        last_saved_at: null,
        last_exported_at: null,
      },
      settings: {
        theme: "dark",
        // Schema v67: "" = Automatic (this device's clock); otherwise an IANA zone. See
        // window.PCC.dates at the top of this file.
        time_zone: "",
        // Schema v68 (Gate 4.1): Excel schedule import column mappings the user chose to
        // remember. Each: { signature, headers, mapping (canonical key or "" per column, in
        // column order), saved_at }. An import whose headers give the same signature skips
        // the mapping step. See scheduleService.ts.
        import_column_mappings: [],
        // UI/UX Overhaul, Gate 2 (Global Navigation): whether the desktop/laptop/tablet
        // sidebar is showing its icon-rail collapsed state. Manual toggle only, no
        // per-tier auto-collapse — same value applies at every width down to mobile,
        // where the sidebar is replaced entirely by the hamburger+drawer nav instead.
        sidebar_collapsed: false,
        // UI/UX Overhaul, Gate 7 (Desktop/Laptop Productivity — Density Control):
        // 'compact' | 'comfortable' | 'spacious', applied via [data-density] in
        // styles.css. "comfortable" IS today's existing spacing values — see the
        // schema v53 migration below for why that's the safe default.
        density: "comfortable",
        company_name: "",
        backup_reminder_days: 7,
        backup_nudge_dismissed_at: null,
        // PCC Evolution Roadmap, Tier 3 ("final polish"): these two windows were
        // hardcoded module constants (DUE_SOON_WINDOW_DAYS in dashboard.js,
        // UPCOMING_WINDOW_DAYS in actionCentre.js) since the gates that introduced them
        // — now user-configurable. Defaults match those original hardcoded values
        // exactly, so no existing install's behavior changes on upgrade.
        document_reminder_due_soon_days: 14,
        action_centre_upcoming_days: 30,
        // PCC Evolution Roadmap, Tier 3 ("final polish"): Report Template System.
        // Metadata only — the actual logo bytes live in blobStore (IndexedDB) under the
        // fixed key "company_logo", same "binary bytes never live in the main JSON
        // store" rule every other file this app stores already follows. One company,
        // one logo, reused across every printable report (reports.js's two reports,
        // Executive Center's Project Snapshot and Management Pack) — not per-report.
        company_logo_filename: "",
        company_logo_mime_type: "",
        // Gate 9 (Project Executive Center): weights for the configurable health score,
        // one set applied to every project rather than per-project config — the spec
        // asks for the weighting logic to be configurable and visible, not for each
        // project to carry its own tuning. Must sum to 100; projectHealthEngine.js
        // normalizes defensively if a user edits them into an inconsistent state.
        health_score_weights: {
          schedule: 25,
          cost: 20,
          risk: 20,
          issue: 10,
          rfi: 15,
          change: 10,
        },
        // Gate 16 (Document Control 3: Nomenclature): a single portfolio-wide naming
        // pattern (not per-project) checked against an uploaded document's filename —
        // matches how health_score_weights above is one shared config, not per-project
        // tuning. Tokens (PROJECT/DISCIPLINE/DOCUMENTTYPE/NUMBER/REV) are substituted by
        // documentNomenclatureEngine.js; any other characters in the pattern (separators
        // like "-") pass through unchanged, so a user can adopt any separator/order they
        // want without a schema change. Warn-only, never enforced — see documents.js.
        document_nomenclature_pattern: "PROJECT-DISCIPLINE-DOCUMENTTYPE-NUMBER-REV",
        document_nomenclature_enabled: true,
        // Redesign Gate 6 (Global Project Context): the one project every project-scoped
        // page now shares by default, so picking a project in one module carries to the
        // next instead of each page defaulting independently (see projectContext.js).
        // "" means no active project (shows as "All Projects" in the shell header).
        active_project_id: "",
        // Daily-Use Audit Phase 3 (field memory): the "who" fields on RFI/TQ, Change
        // Orders, Decisions, and Lessons Learned are plain text and always started
        // blank, even though the same PM/Coordinator name gets typed dozens of times a
        // week. Keyed by a short per-field id (see rememberLastUsedName/getLastUsedName
        // below) rather than one flat field, so each register's own "who" field
        // remembers independently.
        last_used_names: {},
        // Daily-Use Audit Phase 5 (pinned projects): "someone bouncing between a few
        // 'current' projects re-picks from the full, unsorted list every time" —
        // active_project_id above only ever remembers ONE project. An ordered array
        // (not a Set — order is meaningful, pin order is display order), project ids
        // only; see projectContext.js's getPinnedIds()/isPinned()/togglePin().
        pinned_project_ids: [],
        // Company/Client/Project Management redesign: the global Company → Client →
        // Project working context (see projectContext.js). active_project_id above is the
        // leaf and remains the single field every existing project-scoped page already
        // reads; these two let the shell-level switcher (and Dashboard's own prominent
        // selector) filter Client options down to a Company and Project options down to a
        // Company+Client pair, per the spec's cascading-selector requirement.
        active_company_id: "",
        active_client_id: "",
        // Keyed by company id: the last Client + Project the user was working in under
        // that company, so returning to a company later restores where they left off
        // instead of forcing a re-pick every time (spec: "Remember Last Context").
        // Populated by projectContext.js's setCompany()/setClient()/set(), never read or
        // written directly by page modules.
        company_context_memory: {},
        // One-way hourly data mirror (Windows -> Android, read-only — src/js/dataMirror.js):
        // off by default, only ever activates once the user explicitly enables it AND picks
        // a folder — never silently starts writing files anywhere. Windows writes a full
        // export snapshot into this folder roughly hourly (plus once on quit); Android reads
        // from its own copy of the same folder (kept in sync by a separate tool the user
        // sets up themselves, e.g. Syncthing) on app resume and pull-to-refresh. Android
        // never writes here — there is no write-back path, by design.
        sync_mirror_enabled: false,
        sync_mirror_folder_path: "",
        // Ollama AI integration (Electron/Windows only — see src/js/ollamaService.js and
        // packaging/electron/ollamaClient.js): off by default, same "never silently call
        // out anywhere" posture as the data mirror above. host defaults to Ollama's own
        // standard local port; model is left blank on purpose — there's no universally
        // "right" default model to assume someone has pulled.
        ollama_enabled: false,
        ollama_host: "http://localhost:11434",
        ollama_model: "",
      },
      // Company/Client/Project Management redesign: independent master-data entities.
      // Companies and Clients exist on their own (so PCC can keep a full historical
      // portfolio of every company/client ever worked with, per the spec's "Independent
      // Master Data" requirement) but Clients are always scoped to exactly one Company via
      // `company_id` — the same client name under two different companies is deliberately
      // two separate client records (see newClient() below), never shared. Projects link to
      // both via `company_id`/`client_id` (see newProject()); the legacy free-text
      // `client`/`company` string fields on a project stay in sync as display labels only
      // (see portfolio.js's company/client field), never the source of truth.
      companies: [],
      clients: [],
      projects: [],
      documents: [],
      risks: [],
      daily_logs: [],
      meetings: [],
      rfis: [],
      change_orders: [],
      // PCC Evolution Roadmap, Tier C: Decision Register. Same project-scoped register
      // shape as risks/rfis/change_orders above — see newDecision() below.
      decisions: [],
      // Gate 1 (Schedule/WBS/Activity data model): storage only — no import parser and
      // no CPM calculation engine yet (those are Gates 2 and 3). Every activity/relationship
      // field this app will ever need for CPM already exists on the shape below so later
      // gates only have to populate/calculate fields, never migrate the schema again just
      // to add them.
      schedules: [],
      wbs_items: [],
      activities: [],
      relationships: [],
      // Architecture Upgrade Phase 1 (Canonical Schedule Model, schema v61): one row
      // per Project calendar — see newCalendar() below for the field design and why
      // this is data-only (the CPM engine doesn't consume it yet).
      calendars: [],
      // Gate 4: thin index only \u2014 see scheduleBaselineStore.js for the actual
      // frozen snapshot payload, which lives in IndexedDB, not here.
      schedule_baselines: [],
      // PCC Evolution Roadmap, Tier C: Delay & Recovery Management. One row per
      // corrective action logged against a Schedule activity that's fallen behind \u2014
      // see newRecoveryAction() below for why this is deliberately decoupled from any
      // one baseline comparison (baseline compare, Gate 4, is on-demand/ephemeral;
      // recovery actions need to persist regardless of which baseline is currently open).
      recovery_actions: [],
      // PCC Evolution Roadmap, Tier F: Advanced Delay Analysis (Gate 23). One row per
      // delay EVENT logged against a Schedule activity — see newDelayRecord() below for
      // why this is deliberately a separate register from recovery_actions above.
      delay_records: [],
      // Planning & Scheduling-Centric Delay Management, Gate A/B: the many-to-many
      // Delay↔Activity join — see newDelayActivityLink() below for why this exists
      // separately from delay_records' own `activity_id` (one Delay, many Activities).
      delay_activity_links: [],
      // PCC Evolution Roadmap, Tier F: Advanced Schedule Performance (Gate 25). One row
      // per manually-captured point-in-time performance reading (SPI/SPI(t)/schedule
      // performance score) — see newSchedulePerformanceSnapshot() below for why this is
      // its own capture mechanism rather than piggybacking on Weekly Reviews.
      schedule_performance_snapshots: [],
      // PCC Evolution Roadmap, Tier 3 (deferred since the original locked build order,
      // now taken up): Lessons Learned. Project-scoped register, same shape family as
      // Risk/RFI/Decisions above — see newLessonLearned() below for the field design.
      lessons_learned: [],
      // PCC Evolution Roadmap, Tier 3: Knowledge Base. Portfolio-wide, optional
      // project_id — see newKnowledgeBaseArticle() below for the field design.
      knowledge_base_articles: [],
      // PCC Evolution Roadmap, Tier 3 ("final polish"): Report Template System. Named,
      // saved section-selections for reports.js's two reports and Executive Center's
      // Management Pack — see newReportTemplate() below for the field design.
      report_templates: [],
      // Gate 5b (Tier 2 Cost Tracking): budget line items and the actual-cost log
      // against them. Deliberately two separate arrays, not one shape distinguished by
      // a type field \u2014 unlike Risk/Issue/Opportunity or RFI/TQ, a budget line item and
      // an actual cost entry aren't the same shape (dates, vendor, invoice ref only
      // make sense on an actual). No EVM (PV/EV/CPI/SPI) here \u2014 that's a separate,
      // later gate per the locked Tier 2 order.
      cost_budget_items: [],
      cost_actuals: [],
      // Gate 9 (Project Executive Center): editable overrides for the template-based
      // Executive Summary, one record per project. See newExecutiveSummary() header.
      executive_summaries: [],
      // PCC Evolution Roadmap, Tier D: Weekly Project Review. See newWeeklyReview()
      // below for why the snapshot inside each row is frozen, not live.
      weekly_reviews: [],
      // Gate 11 (Resource Management): resources is a shared, portfolio-wide pool
      // (not project-scoped) — see the header comment above newResource() for why.
      resources: [],
      resource_assignments: [],
      resource_unavailability: [],
      packages: [],
      commitments: [],
      // Gate 13 (Vendor Management): Vendor Master is portfolio-wide, not scoped to a
      // single project the way Documents/Risk/RFI are — vendor_project_links is the
      // many-to-many join, same shape convention as every other join in this store
      // (a flat array of link records, not nested arrays on either side). The
      // vendor_meeting_links / vendor_rfi_links / vendor_risk_links joins deliberately
      // don't touch meetings.js/rfis.js/risks.js's own schemas at all — linking happens
      // entirely from the Vendor side, and "open the real record" reuses those modules'
      // existing public expand*() hooks (see vendors.js) instead of adding fields there.
      vendors: [],
      vendor_contacts: [],
      vendor_project_links: [],
      vendor_documents: [],
      vendor_meeting_links: [],
      vendor_rfi_links: [],
      vendor_risk_links: [],
      vendor_performance: [],
      vendor_notes: [],
      // Gate 14 (Document Control 1: Master Document Repository): a portfolio-wide,
      // user-configurable list of document TYPES (BOQ, ITP, Method Statement, ...) that
      // may be required on a project — the first admin-manageable taxonomy in this app;
      // every prior "types" list (DOCUMENT_CATEGORIES, VENDOR_DOCUMENT_CATEGORIES,
      // RESOURCE_TYPES) is a hardcoded JS array, not store-backed. Seeded with a starting
      // list on first install so the repository isn't empty on day one — see
      // seedDocumentTypes(). Deliberately NOT linked to documents.js's existing
      // `category` field or vendors.js's VENDOR_DOCUMENT_CATEGORIES yet; reconciling
      // those is real design work for a later gate (project-specific requirements,
      // classification), not this one.
      document_types: seedDocumentTypes(),
      // Gate 15 (Document Control 2: Project-Specific Document Requirements): a flat
      // join, same "existence of a row = selected" convention as vendor_project_links —
      // one row per (project, document_type) pairing the user has marked applicable to
      // that project. NOT every master-repository type applies to every project (per
      // spec); this array is how "applies here" is recorded without ever touching
      // document_types itself. See newProjectDocumentRequirement() below.
      project_document_requirements: [],
    };
  }

  function newProjectId() {
    return "p_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
  }

  function newCompanyId() {
    return "co_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
  }

  function newClientId() {
    return "cl_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
  }

  /** A Company is an independent master-data record — the entity a project is executed
   * for/through (e.g. "FABS", "ABC Engineering"). Archiving (not deleting) is the only
   * retirement path, same "never lose history" rule every other register in this app
   * follows — see CLAUDE.md's Company/Client/Project Management spec, point 14. */
  function newCompany(overrides) {
    var now = new Date().toISOString();
    var base = {
      id: newCompanyId(),
      name: "",
      notes: "",
      archived: false,
      created_at: now,
      updated_at: now,
    };
    return Object.assign(base, overrides || {});
  }

  /** A Client is exclusive to exactly one Company (`company_id`) — per the spec, the same
   * client name under two different companies ("FABS → PepsiCo" vs "ABC Engineering →
   * PepsiCo") is deliberately two separate Client records, never one shared record. */
  function newClient(overrides) {
    var now = new Date().toISOString();
    var base = {
      id: newClientId(),
      company_id: "",
      name: "",
      notes: "",
      archived: false,
      created_at: now,
      updated_at: now,
    };
    return Object.assign(base, overrides || {});
  }

  function newDocumentId() {
    return "d_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
  }

  var DOCUMENT_CATEGORIES = ["contract", "drawing", "photo", "invoice", "other"];

  // Gate 17 (Document Control 4: Status + Version Control). Both flows from the spec
  // collapse onto one flat list rather than two separate enums — "rejected" and
  // "resubmitted" are just as much a document's status as "approved" is, and a plain
  // select (not an enforced state machine) matches how every other status-like field in
  // this app already works (VENDOR_STATUSES, PROJECT_STATUSES, ACTIVITY_STATUSES) — warn/
  // inform, don't gate. "not_started"/"required" from the spec's own flow describe a
  // document that doesn't exist as a file yet, which is Gate 15's
  // project_document_requirements territory, not a field on an actual uploaded record.
  var DOCUMENT_STATUSES = ["draft", "submitted", "under_review", "approved", "rejected", "resubmitted", "superseded", "archived"];

  /** Fields default to "" / null rather than being omitted, so forms always have
   * something to bind to and exports/imports have a stable shape. `attachments`
   * holds document ids referencing entries in data.documents (Phase 3). */
  function newProject(overrides) {
    var now = new Date().toISOString();
    var base = {
      id: newProjectId(),
      name: "",
      // Gate 16 (Document Control 3: Nomenclature): a short code (e.g. "ABC") used as
      // the PROJECT token in the document naming pattern — optional; nomenclature
      // checking simply can't validate the PROJECT segment for a project that hasn't
      // set one (see documents.js), rather than fabricating one from `name`.
      project_code: "",
      // Company/Client/Project Management redesign: the real relationship — stable
      // internal ids into data.companies/data.clients, never names (see CLAUDE.md's
      // spec, point 14: "display names are labels only"). "" means unlinked/independent
      // (allowed — point 5A, independent master data). `client`/`company` below stay as
      // synced display-label strings for every existing page that already reads them
      // (reports.js, executiveCenter.js, dashboard.js's client filter, etc.) — kept in
      // sync by portfolio.js's save handler whenever company_id/client_id change, never
      // hand-edited directly once a company_id/client_id is set.
      company_id: "",
      client_id: "",
      // Point 12/13 (Relationship Changes / Historical Relationship Integrity): every
      // PRIOR {company_id, client_id} this project was linked to, oldest first, appended
      // by portfolio.js's save handler the moment a linked relationship actually changes
      // (never on initial assignment from blank). Names are captured alongside the ids so
      // history stays readable even if a company/client is later renamed.
      relationship_history: [],
      client: "",
      company: "",
      country: "",
      location: "",
      sector: "",
      contract_type: "",
      // Gate 9: "Project Type" on the Executive Center's Overview — distinct from
      // contract_type (which describes the commercial arrangement, e.g. lump sum vs
      // cost-plus). E.g. "Commercial Building," "Highway," "Water Treatment Plant."
      project_type: "",
      // Gate 9: free-text label for the Executive Center's Overview (e.g. "Design,"
      // "Procurement," "Construction," "Commissioning"). Not an enum — phases vary too
      // much by industry/project type to force a fixed list.
      current_phase: "",
      // Gate 9: optional manual override for "Forecast Finish" on the Executive Center
      // when no schedule has been calculated yet (or the PM wants to record a forecast
      // independent of the CPM engine's own projectFinish). The Executive Center prefers
      // the active schedule's calculated finish when one exists; this is the fallback,
      // never silently blended with it — see projectHealthEngine.js/executiveCenter.js.
      forecast_finish_date: "",
      budget: null,
      contract_value: null,
      currency: "",
      start_date: "",
      finish_date: "",
      status: "on_track",
      progress: 0,
      project_manager: "",
      planner: "",
      engineers: "",
      contractor: "",
      consultant: "",
      owner: "",
      archived: false,
      attachments: [],
      // PCC Evolution Roadmap, Tier E: Personal Workbench ("Reviews" section). How often
      // this project's Weekly Project Review (see newWeeklyReview) is expected — in days,
      // so "biweekly"/"monthly" are just different numbers, not new enum states. Defaults
      // to 7 (weekly), matching the review feature's own name; null means "no cadence
      // configured," which excludes the project from the Reviews list entirely rather
      // than guessing one.
      review_cadence_days: 7,
      created_at: now,
      updated_at: now,
    };
    return Object.assign(base, overrides || {});
  }

  /** A document record holds metadata, whatever we could extract client-side, and
   * (by explicit choice, since storage isn't a concern) the original file itself as a
   * base64 data URI in `file_data` — so "Open File" always reproduces the exact
   * uploaded file, not a re-derived version. This lives in the same exported JSON as
   * everything else. The tradeoff: browser localStorage typically caps around 5-10MB
   * total, so large/many files can outrun autosave well before they'd trouble a pen
   * drive — see the size warning shown at upload time. `extraction` is null until an
   * extractor (Excel/Word/PDF) has processed it. */
  function newDocument(overrides) {
    var now = new Date().toISOString();
    var base = {
      id: newDocumentId(),
      project_id: "",
      filename: "",
      category: "other",
      file_size: 0,
      mime_type: "",
      uploaded_at: now,
      // PCC Architecture Upgrade Phase 6 (Document/File Storage Engine): Trash/Recycle
      // Bin. null while active; an ISO timestamp once moved to trash by documents.js's
      // Delete action — the record and its blob both stay fully intact in trash, only
      // hidden from every normal view (the register itself and every other page that
      // reads data.documents — see each page's own `!d.trashed_at` check) until either
      // Restore (sets this back to null) or Delete Permanently (the old hard-delete:
      // actually removes the record and blobStore entry, cannot be undone).
      trashed_at: null,
      extraction: null,
      file_data: null,
      meeting_id: "",
      // Duplicate detection (schema v14). content_hash/hash_method are set at upload
      // time by duplicateService.fingerprintFile() — hash_method is 'sha256' or
      // 'name-size' depending on whether Web Crypto was available on that device; a
      // 'name-size' fingerprint is a weaker signal and callers should treat it that way.
      content_hash: null,
      hash_method: null,
      is_duplicate: false,
      duplicate_group_id: null,
      original_record_id: null,
      duplicate_reason: null,
      // Gate 10: optional link to one Schedule activity — see newRisk()'s comment.
      activity_id: "",
      // Gate 16 (Document Control 3: Classification). All optional, additive on top of
      // the existing `category` field above (untouched, still what upload-form/list
      // filtering use) — reconciling the two into one classification scheme is a later
      // gate's job, not this one. `document_type_id` links to Gate 14's master
      // repository; `criticality` defaults from that type's own default_criticality at
      // upload time (documents.js) but stays independently editable per document, same
      // "suggested, not enforced" relationship Gate 15's templates have with the master
      // repository. `package`/`contract_or_po` are free text — no Package/Contract/PO
      // entity exists anywhere in this app yet, and inventing one is out of scope for a
      // classification gate; free text is the honest choice until/unless a real Package
      // or Commercial module makes it worth modeling properly.
      // PCC Evolution Roadmap, Tier F (Gate 19, Commitment Management): the "real
      // Package or Commercial module" mentioned above now exists — `package_id` links
      // to the new shared `packages` register (also used by Commitments), additive
      // alongside the original free-text `package` field, which stays exactly as-is for
      // any document that already has a value in it (never migrated/renamed — the old
      // value simply isn't shown by the form going forward, matching this app's
      // "additive, never destructive" schema convention). New/edited documents use
      // `package_id`.
      document_type_id: "",
      discipline: "",
      document_number: "",
      revision: "00",
      package: "",
      package_id: "",
      contract_or_po: "",
      vendor_id: "",
      priority: "medium",
      criticality: "",
      remarks: "",
      // Gate 17 (Document Control 4: Status + Version Control). `status` is a plain
      // select, not an enforced workflow — see DOCUMENT_STATUSES's own comment.
      // `document_group_id`/`revision_number` are the exact same version-history
      // convention Vendor Management's vendor_documents already established (Gate 13):
      // every upload is its own row; a "new revision" upload creates a NEW row sharing
      // this document's document_group_id with revision_number incremented, never
      // overwriting the previous row. document_group_id defaults to this record's own
      // id below when not explicitly supplied (first upload in a group), same "default
      // to your own id" pattern newVendorDocument() uses.
      status: "draft",
      document_group_id: "",
      revision_number: 1,
    };
    var doc = Object.assign(base, overrides || {});
    if (!doc.document_group_id) doc.document_group_id = doc.id;
    return doc;
  }

  function newDailyLogId() {
    return "dl_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
  }

  function newDailyLogPhotoId() {
    return "dlp_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
  }

  /** A photo attached to a Daily Log entry. Stored as a base64 data URI in `file_data`,
   * same approach Documents already uses for uploaded files \u2014 no external folder
   * dependency, survives the JSON export/import round trip intact. */
  function newDailyLogPhoto(overrides) {
    var base = {
      id: newDailyLogPhotoId(),
      filename: "",
      file_data: null,
      file_size: 0,
      caption: "",
      added_at: new Date().toISOString(),
    };
    return Object.assign(base, overrides || {});
  }

  /** One entry per project per day. `incident_flag` is derived at save time from
   * whether `incidents` is non-empty, so the list view can badge it without re-parsing
   * text every render. */
  function newDailyLog(overrides) {
    var now = new Date().toISOString();
    var base = {
      id: newDailyLogId(),
      project_id: "",
      log_date: localIsoDate(new Date(now)),
      weather: "",
      manpower: "",
      equipment: "",
      visitors: "",
      deliveries: "",
      activities: "",
      safety_notes: "",
      incidents: "",
      notes: "",
      photos: [],
      // Gate 10: optional link to one Schedule activity — see newRisk()'s comment.
      // Deliberately a single pointer, same simplification every other register's
      // activity link makes, even though a day's log realistically touches several
      // activities: modeling a many-to-many here would be the only such relationship
      // in the app, and this still covers the common "log against the activity this
      // entry is mainly about" case.
      activity_id: "",
      created_at: now,
      updated_at: now,
    };
    return Object.assign(base, overrides || {});
  }

  function newRiskId() {
    return "r_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
  }

  var RISK_TYPES = ["risk", "issue", "opportunity"];
  var RISK_STATUSES = ["open", "mitigating", "closed"];
  var RISK_LEVELS = ["low", "medium", "high"]; // used for both probability and impact

  /** A unified Risk/Issue/Opportunity register entry — one shape, distinguished by
   * `type`, rather than three separate CRUD modules with near-identical fields. */
  function newRisk(overrides) {
    var now = new Date().toISOString();
    var base = {
      id: newRiskId(),
      project_id: "",
      type: "risk",
      title: "",
      description: "",
      probability: "medium",
      impact: "medium",
      status: "open",
      owner: "",
      mitigation: "",
      source_meeting_id: "",
      // Gate 10: optional link to one Schedule activity, same many-to-one shape as
      // cost_budget_items.activity_id (Gate 7) — several risks may point at the same
      // activity, one risk can't span several. Unlinked is fully valid.
      activity_id: "",
      created_at: now,
      updated_at: now,
    };
    return Object.assign(base, overrides || {});
  }

  function newMeetingId() {
    return "m_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
  }

  function newActionId() {
    return "a_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
  }

  /** An action item belongs to exactly one meeting. `status` of "open" past `due_date`
   * is what "overdue" means — computed at render time, not stored, so it's always
   * correct relative to today rather than going stale. */
  function newMeetingAction(overrides) {
    var base = {
      id: newActionId(),
      description: "",
      owner: "",
      due_date: "",
      status: "open",
      // Gate 33 (PCC Evolution Roadmap, Tier B: Meeting Action → Control Linking).
      // Four optional links, same "" (unlinked) default treatment every other optional
      // link field in this app has gotten since Gate 10 — an individual action item can
      // relate to a vendor, a Schedule activity, an RFI/TQ, and/or a Risk/Issue/
      // Opportunity, independently of the parent meeting's own single activity_id.
      vendor_id: "",
      activity_id: "",
      rfi_id: "",
      risk_id: "",
    };
    return Object.assign(base, overrides || {});
  }

  function newRecordingId() {
    return "rec_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
  }

  /** Recordings are reference-only by design: an audio/video file can easily be tens or
   * hundreds of MB, which would blow past the browser's ~5-10MB total storage budget on
   * its own. Only metadata is tracked here — the actual file has to be placed in /files
   * manually, the same as any file the app doesn't embed. */
  function newMeetingRecording(overrides) {
    var base = {
      id: newRecordingId(),
      filename: "",
      duration: "",
      uploaded_by: "",
      uploaded_at: new Date().toISOString(),
    };
    return Object.assign(base, overrides || {});
  }

  function newMeeting(overrides) {
    var now = new Date().toISOString();
    var base = {
      id: newMeetingId(),
      project_id: "",
      title: "",
      meeting_date: localIsoDate(new Date(now)),
      attendees: "",
      agenda: "",
      minutes: "",
      actions: [],
      recordings: [],
      // Gate 10: optional link to one Schedule activity — see newRisk()'s comment for
      // the shape convention this follows.
      activity_id: "",
      created_at: now,
      updated_at: now,
    };
    return Object.assign(base, overrides || {});
  }

  function newRfiId() {
    return "rf_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
  }

  function newRfiRevisionId() {
    return "rv_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
  }

  var RFI_TYPES = ["rfi", "technical_query"];
  var RFI_STATUSES = ["open", "answered", "closed"];
  var RFI_PRIORITIES = ["low", "medium", "high"];

  /** Auto-numbered per type (RFI-001, TQ-001, ...), computed from the highest existing
   * number of that type at creation time rather than a simple count, so a deleted entry
   * never causes a number to be reused. */
  function nextRfiNumber(existingRfis, type) {
    var prefix = type === "technical_query" ? "TQ" : "RFI";
    var highest = 0;
    (existingRfis || []).forEach(function (r) {
      if (r.type !== type || !r.number) return;
      var match = /-(\d+)$/.exec(r.number);
      if (match) highest = Math.max(highest, parseInt(match[1], 10));
    });
    var next = highest + 1;
    var padded = next < 100 ? ("00" + next).slice(-3) : String(next);
    return prefix + "-" + padded;
  }

  /** A revision log entry — a free-text audit trail of what happened to an RFI/TQ over
   * time (submitted, re-raised, answered, closed), not a diff of field values. Kept
   * simple deliberately: the fields that matter (status, response) already have their
   * own change tracked via updated_at; this is the human-readable "what happened and
   * when" story the field team actually wants to read back later. */
  function newRfiRevision(overrides) {
    var base = {
      id: newRfiRevisionId(),
      date: localIsoDate(),
      author: "",
      note: "",
    };
    return Object.assign(base, overrides || {});
  }

  // PCC Evolution Roadmap, Tier E: Personal Workbench ("Waiting For" section). Shared by
  // RFI/TQ, Change Orders, and Decisions — the three registers with a real pending/open
  // approval-like status. Free-text `raised_by`/`assigned_to`/`decision_by` etc. already
  // capture WHO by name; this is a separate, coarser categorization of WHAT KIND of party
  // the item is stalled on, since nothing in the app could answer that before. Optional —
  // "" means not categorized, and stays out of the Waiting For section rather than
  // guessing (this app never fabricates a classification it doesn't have real data for).
  var WAITING_ON_PARTIES = ["vendor", "client", "consultant", "management"];

  /** RFI / Technical Query register entry — one shape, distinguished by `type`, matching
   * the Risk Register pattern rather than building two near-identical modules. Workflow
   * is open (awaiting response) -> answered (response given) -> closed (accepted/closed
   * out). `date_required` drives the same render-time overdue computation as Meetings'
   * action items — never stored as a stale flag. */
  function newRfi(overrides) {
    var now = new Date().toISOString();
    var base = {
      id: newRfiId(),
      project_id: "",
      type: "rfi",
      number: "",
      subject: "",
      question: "",
      raised_by: "",
      assigned_to: "",
      date_raised: localIsoDate(new Date(now)),
      date_required: "",
      priority: "medium",
      status: "open",
      response: "",
      date_answered: "",
      cost_impact: false,
      schedule_impact: false,
      revisions: [],
      source_meeting_id: "",
      // Gate 10: optional link to one Schedule activity — see newRisk()'s comment.
      activity_id: "",
      // Tier E: Personal Workbench — see WAITING_ON_PARTIES above.
      waiting_on_party: "",
      created_at: now,
      updated_at: now,
    };
    return Object.assign(base, overrides || {});
  }

  function newChangeOrderId() {
    return "co_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
  }

  function newChangeOrderRevisionId() {
    return "cov_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
  }

  var CHANGE_ORDER_STATUSES = ["pending", "approved", "rejected", "closed"];

  /** Auto-numbered CO-001, CO-002, ... — same non-reuse-after-delete logic as RFI/TQ
   * numbering: computed from the highest existing number, not a simple count. */
  function nextChangeOrderNumber(existingChangeOrders) {
    var highest = 0;
    (existingChangeOrders || []).forEach(function (co) {
      if (!co.number) return;
      var match = /-(\d+)$/.exec(co.number);
      if (match) highest = Math.max(highest, parseInt(match[1], 10));
    });
    var next = highest + 1;
    var padded = next < 100 ? ("00" + next).slice(-3) : String(next);
    return "CO-" + padded;
  }

  /** Approval/decision audit trail entry — same shape and purpose as newRfiRevision:
   * a free-text "what happened and when" log, not a diff of field values. */
  function newChangeOrderRevision(overrides) {
    var base = {
      id: newChangeOrderRevisionId(),
      date: localIsoDate(),
      author: "",
      note: "",
    };
    return Object.assign(base, overrides || {});
  }

  /** Change Order register entry. Deliberately a log only — cost_impact_amount and
   * schedule_impact_days are tracked for reference and reporting, never written back to
   * the project's contract_value in Portfolio. That's a project-owner decision (Aditya,
   * 2026-08-06): budget reconciliation stays a manual, deliberate act, not something a
   * status change silently triggers. source_rfi_id / source_risk_id / source_meeting_id
   * are all optional — a Change Order may originate from an RFI answer, a Risk/Issue, a
   * meeting discussion, or nothing tracked at all. */
  function newChangeOrder(overrides) {
    var now = new Date().toISOString();
    var base = {
      id: newChangeOrderId(),
      project_id: "",
      number: "",
      title: "",
      description: "",
      justification: "",
      requested_by: "",
      date_requested: localIsoDate(new Date(now)),
      date_decided: "",
      decision_by: "",
      status: "pending",
      cost_impact_amount: null,
      schedule_impact_days: null,
      source_rfi_id: "",
      source_risk_id: "",
      source_meeting_id: "",
      // Gate 10: optional link to one Schedule activity — see newRisk()'s comment.
      activity_id: "",
      // Tier E: Personal Workbench — see WAITING_ON_PARTIES above (defined near newRfi).
      waiting_on_party: "",
      revisions: [],
      created_at: now,
      updated_at: now,
    };
    return Object.assign(base, overrides || {});
  }

  function newDecisionId() {
    return "dec_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
  }

  var DECISION_STATUSES = ["pending", "decided", "deferred", "superseded"];

  /** PCC Evolution Roadmap, Tier C: Decision Register. Same project-scoped register
   * shape as Risk/Issue/Opportunity and RFI/TQ above — `description` is the context/
   * background a decision is needed for, `decision` is the actual decision text (left
   * empty until status moves to "decided"). Same optional Schedule activity link (Gate
   * 10 pattern, see newRisk()'s comment) and optional `source_meeting_id` (a decision
   * can be raised directly from a Meeting's minutes, same as Risk/RFI/Change Orders). */
  function newDecision(overrides) {
    var now = new Date().toISOString();
    var base = {
      id: newDecisionId(),
      project_id: "",
      title: "",
      description: "",
      decision: "",
      decided_by: "",
      decision_date: "",
      status: "pending",
      source_meeting_id: "",
      activity_id: "",
      // Tier E: Personal Workbench — see WAITING_ON_PARTIES above (defined near newRfi).
      waiting_on_party: "",
      created_at: now,
      updated_at: now,
    };
    return Object.assign(base, overrides || {});
  }

  // ============================================================
  // GATE 5b (Tier 2 Cost Tracking) — budget line items + actual cost log. Budget vs.
  // actual variance only; no EVM (PV/EV/CPI/SPI), that's a separate, later gate.
  // Deliberately no automatic link to a project's contract_value or to Change Orders'
  // cost_impact_amount — same "reconciliation stays a manual, deliberate act" decision
  // already made for Change Orders (Aditya, 2026-08-06), applied consistently here.
  // ============================================================

  var COST_CATEGORIES = ["labor", "materials", "equipment", "subcontractor", "permits_fees", "other"];

  function newCostBudgetItemId() {
    return "cb_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
  }

  function newCostActualId() {
    return "ca_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
  }

  /** A planned budget line item for a project — one row of "what we expect to spend,
   * in this category, for this scope of work." Actual costs (newCostActual) may
   * optionally reference one via budget_item_id; they don't have to.
   *
   * `activity_id` (Gate 7, EVM) optionally links this item to one Schedule activity —
   * many-to-one, same shape as `budget_item_id` on newCostActual: several budget items
   * may point at the same activity (e.g. separate Labor/Equipment lines for one dig),
   * but one item can't span multiple activities. Unlinked is fully valid; it just means
   * this item has no Planned Value/Earned Value time-phasing (see costEvmEngine.js) —
   * it still counts toward the project's Budget at Completion. */
  function newCostBudgetItem(overrides) {
    var now = new Date().toISOString();
    var base = {
      id: newCostBudgetItemId(),
      project_id: "",
      category: "other",
      name: "",
      planned_amount: null,
      activity_id: "",
      notes: "",
      created_at: now,
      updated_at: now,
    };
    return Object.assign(base, overrides || {});
  }

  /** An actual cost incurred against a project. budget_item_id is optional — an
   * unbudgeted/miscellaneous cost is still worth logging, it just won't roll up under
   * a specific budget line on the Summary tab, only under its category and the
   * project's overall actual total.
   *
   * PCC Evolution Roadmap, Tier F (Gate 19, Commitment Management): `commitment_id` is
   * a new optional link into the `commitments` register (Aditya, explicit choice — a
   * Commitment's own Actual Value is a LIVE SUM of every cost_actuals row tagged to it,
   * not a separately manually-entered figure that could drift out of sync). `vendor`
   * above stays free text, unchanged — it predates Vendor Master and Gate 19
   * deliberately does not retrofit it into a vendor_id link; that's a bigger
   * reconciliation this gate doesn't need to make. */
  function newCostActual(overrides) {
    var now = new Date().toISOString();
    var base = {
      id: newCostActualId(),
      project_id: "",
      budget_item_id: "",
      commitment_id: "",
      category: "other",
      description: "",
      amount: null,
      date: localIsoDate(new Date(now)),
      vendor: "",
      invoice_ref: "",
      notes: "",
      created_at: now,
      updated_at: now,
    };
    return Object.assign(base, overrides || {});
  }

  // ============================================================
  // GATE 11 — Resource Management (labor/equipment/material) with cross-project
  // resource leveling. Two shapes, deliberately NOT one register with mandatory
  // project assignment like every other module in this app:
  //
  // - A Resource (`newResource`) is a shared, reusable ASSET — a crew type, a crane,
  //   a material stockpile — not an event or artifact that belongs to one project the
  //   way a Risk or a Daily Log entry does. Project assignment being "mandatory on
  //   every register" (a rule enforced consistently everywhere else in this app) was
  //   deliberately NOT applied here: a resource that's shared across the portfolio has
  //   nowhere single to be "assigned" to, and forcing one would be a modeling error,
  //   not consistency.
  // - A ResourceAssignment (`newResourceAssignment`) IS project-scoped, just
  //   transitively — every assignment points at one Schedule activity, and that
  //   activity already carries its own project_id/schedule_id. This is also what
  //   makes real cross-project leveling possible: the same crane can be assigned to
  //   activities in two different projects' schedules, and resourceLevelingEngine.js
  //   can detect the conflict precisely because assignments aren't siloed per project.
  //   No cost linkage this gate (explicit call, Aditya, 2026-08-16) — resource
  //   quantity/availability only; rate x usage feeding Cost Tracking/EVM is deferred,
  //   matching the same "reconciliation stays a deliberate, separate act" pattern
  //   Change Orders and Cost Tracking's Portfolio-budget fallback already established.
  // ============================================================

  // PCC Evolution Roadmap, Tier F: Resource Management (Gate 18). Expanded additively —
  // "labor"/"material" stay valid so resources created under Gate 11 keep whatever type
  // they already have (no silent reclassification of existing data); the new, more
  // granular categories from the spec are added alongside rather than replacing them.
  var RESOURCE_TYPES = [
    "employee", "engineer", "supervisor", "skilled_labor", "unskilled_labor",
    "contractor", "subcontractor", "equipment", "machinery", "material", "labor",
  ];

  function newResourceId() {
    return "res_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
  }

  /** `max_availability` is the quantity of this resource available per day (e.g. 5
   * electricians, 2 cranes) — null means "not set," which resourceLevelingEngine.js
   * treats as "unlimited / no over-allocation computable," never as zero capacity. */
  function newResource(overrides) {
    var now = new Date().toISOString();
    var base = {
      id: newResourceId(),
      name: "",
      type: "labor",
      unit: "",
      max_availability: null,
      notes: "",
      created_at: now,
      updated_at: now,
    };
    return Object.assign(base, overrides || {});
  }

  function newResourceAssignmentId() {
    return "asg_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
  }

  /** Links one Resource to one Schedule activity for a given quantity (e.g. "3
   * electricians on Rough-In Wiring"). Always tied to exactly one activity — a
   * resource needed across several activities gets several assignment records, same
   * "one link per record" shape every other link in this app uses (cost_budget_items,
   * Gate 10's activity_id fields).
   *
   * PCC Evolution Roadmap, Tier F (Gate 18): `quantity` now specifically means PLANNED
   * quantity — `actual_quantity` is the new, separately-tracked actual (null = not yet
   * recorded, never assumed equal to planned). `planned_hours_per_day`/`overtime_hours`
   * are simple aggregate totals, not a daily time-entry log (Aditya, explicit choice —
   * "this is project resource control, not a timesheet system"). `vendor_id` is
   * per-assignment rather than on the Resource itself (Aditya, explicit choice) — the
   * same shared resource (e.g. "Skilled Labor") can be sourced from a different vendor
   * on each activity it's assigned to. */
  function newResourceAssignment(overrides) {
    var now = new Date().toISOString();
    var base = {
      id: newResourceAssignmentId(),
      resource_id: "",
      activity_id: "",
      quantity: null,
      actual_quantity: null,
      planned_hours_per_day: null,
      overtime_hours: null,
      vendor_id: "",
      notes: "",
      created_at: now,
      updated_at: now,
    };
    return Object.assign(base, overrides || {});
  }

  function newResourceUnavailabilityId() {
    return "runv_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
  }

  /** PCC Evolution Roadmap, Tier F (Gate 18): a date range where some quantity of a
   * Resource is NOT available (leave, a public holiday for a labor pool, equipment
   * down for maintenance) — reduces that resource's effective daily availability in
   * resourceLevelingEngine.js rather than the flat `max_availability` number applying
   * unconditionally on every day. `quantity` is how much of the resource is
   * unavailable (e.g. "2 of 5 electricians on leave"), not an all-or-nothing flag —
   * partial reductions are the common case, not the exception. `start_date`/`end_date`
   * are both INCLUSIVE (Aditya's own leave dates "Aug 20 to Aug 25" means both days
   * off) — deliberately different from Schedule activities' exclusive-end [start,
   * finish) convention, because this field is filled in by a human picking calendar
   * days, not computed from a duration. */
  function newResourceUnavailability(overrides) {
    var now = new Date().toISOString();
    var base = {
      id: newResourceUnavailabilityId(),
      resource_id: "",
      start_date: "",
      end_date: "",
      quantity: null,
      reason: "",
      created_at: now,
      updated_at: now,
    };
    return Object.assign(base, overrides || {});
  }

  // ============================================================
  // PCC Evolution Roadmap, Tier F (Gate 19) — Commitment Management. Executive Center's
  // own Cost KPI section has flagged "Commitments and Cash Flow aren't tracked anywhere
  // in PCC yet" since Gate 9, and Document Control's Gate 16 explicitly deferred a real
  // Package/Commercial module rather than invent one out of scope — this is that gate.
  //
  // Two shapes:
  // - A Package (`newPackage`) is a shared, portfolio-wide master list (name/code),
  //   same "shared reusable master data" pattern Vendors/Resources already established
  //   — NOT project-scoped, so the same package name/code can be reused across
  //   projects. Reused by both Commitments (below) and Documents (Gate 16's existing
  //   free-text `package` field gains an additive `package_id` — see newDocument()'s
  //   own comment for why the old field is untouched, not migrated).
  // - A Commitment (`newCommitment`) is the actual PO/Subcontract/vendor commitment
  //   record — project-scoped (mandatory, per this app's own register convention),
  //   `vendor_id` links into Vendor Master (never free text — this app already made
  //   that mistake once, on cost_actuals.vendor, and Gate 19 shouldn't repeat it).
  //   `activity_id` is the same optional single-link convention every other register
  //   uses; there is deliberately NO direct `wbs_id` — WBS is reached transitively via
  //   the linked activity's own `wbs_id`, matching the app-wide convention (only
  //   Activity itself carries a direct wbs_id).
  //   `committed_value`/`approved_value` are manually entered. `actual_value` is
  //   deliberately NOT a field here (Aditya, explicit choice) — it's a LIVE SUM of
  //   every cost_actuals row whose own `commitment_id` points back at this commitment,
  //   computed by commitments.js at render time, same "computed, never denormalized"
  //   convention this app uses everywhere (Document Available/Overdue, health-score
  //   RAG bands, Portfolio's Delayed/Upcoming KPIs). "Remaining Commitment" is likewise
  //   computed (committed_value minus that live actual sum), never stored.
  //   `budget_item_id` optionally links to an existing Cost Tracking budget line —
  //   "reuse existing records where possible," per the spec's own instruction, rather
  //   than re-modeling budget data a second time. Full Budget -> Commitments -> Actual
  //   -> Forecast wiring into costEvmEngine.js's own EAC/CPI/SPI math is explicitly
  //   "eventually" per the spec, not this gate — Commitments surfaces its own
  //   independent KPI set in Executive Center instead of altering EVM's calculations.
  // ============================================================

  var COMMITMENT_TYPES = ["purchase_order", "subcontract", "vendor_commitment", "material_commitment", "service_commitment", "approved_commercial_commitment"];
  var COMMITMENT_STATUSES = ["draft", "issued", "approved", "closed", "cancelled"];

  function newPackageId() {
    return "pkg_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
  }

  function newPackage(overrides) {
    var now = new Date().toISOString();
    var base = {
      id: newPackageId(),
      name: "",
      code: "",
      notes: "",
      created_at: now,
      updated_at: now,
    };
    return Object.assign(base, overrides || {});
  }

  function newCommitmentId() {
    return "cmt_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
  }

  function newCommitment(overrides) {
    var now = new Date().toISOString();
    var base = {
      id: newCommitmentId(),
      project_id: "",
      vendor_id: "",
      package_id: "",
      type: "purchase_order",
      po_contract_number: "",
      commitment_date: localIsoDate(new Date(now)),
      committed_value: null,
      approved_value: null,
      budget_item_id: "",
      activity_id: "",
      status: "draft",
      notes: "",
      created_at: now,
      updated_at: now,
    };
    return Object.assign(base, overrides || {});
  }

  // ============================================================
  // GATE 9 — Project Executive Center: template-based Executive Summary. Not AI-
  // generated (explicitly out of scope) — executiveCenter.js computes default text for
  // each section from real project data at render time; this record only stores the
  // *edited* override for a section, so a user's rewrite survives even as the underlying
  // data changes. An empty-string override means "still showing the auto-generated text."
  // One record per project (project_id is unique within this array by convention, not
  // enforced by the array shape, same as every other "one row per project" record here).
  // ============================================================

  function newExecutiveSummaryId() {
    return "es_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
  }

  function newExecutiveSummary(overrides) {
    var now = new Date().toISOString();
    var base = {
      id: newExecutiveSummaryId(),
      project_id: "",
      status_override: "",
      achievements_override: "",
      challenges_override: "",
      management_attention_override: "",
      upcoming_override: "",
      // Gate 27 (Document Control 13: Executive Summary): sixth auto+override section,
      // same shape as the five above — auto-generated from this project's own
      // project_document_requirements at render time (executiveCenter.js), with this
      // field holding the user's edited override, empty string meaning "still showing
      // the auto-generated text."
      document_control_override: "",
      updated_at: now,
    };
    return Object.assign(base, overrides || {});
  }

  function newWeeklyReviewId() {
    return "wr_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
  }

  /** PCC Evolution Roadmap, Tier D: Weekly Project Review. A frozen checkpoint record —
   * `snapshot` is captured once at creation from executiveCenter.js's own
   * buildProjectContext()/computeHealthScore() and never recalculated, same "frozen
   * record, not a live view" precedent Gate 4's Schedule Baselines already established
   * (a review from a month ago should show what the numbers actually were then, not
   * what they are now). Only the three notes fields stay editable after the fact. */
  function newWeeklyReview(overrides) {
    var now = new Date().toISOString();
    var base = {
      id: newWeeklyReviewId(),
      project_id: "",
      review_date: localIsoDate(new Date(now)),
      attendees: "",
      reviewed_by: "",
      progress_notes: "",
      issues_notes: "",
      actions_notes: "",
      snapshot: {
        health_score: null,
        rag: "",
        schedule_progress_pct: null,
        physical_progress_pct: null,
        cost_budget: null,
        cost_actual: null,
        cost_variance: null,
        open_risks: 0,
        high_risks: 0,
        open_rfis: 0,
        overdue_rfis: 0,
        pending_change_orders: 0,
        open_recovery_actions: 0,
        overdue_recovery_actions: 0,
        pending_decisions: 0,
      },
      created_at: now,
      updated_at: now,
    };
    return Object.assign(base, overrides || {});
  }

  // ============================================================
  // GATE 1 — Schedule / WBS / Activity / Relationship data model.
  // Storage and CRUD only. No import parser, no CPM calculation engine \u2014 those are
  // separate, later gates. Fields the calculation engine will eventually populate
  // (early/late start/finish, float) exist on the shape now so Gate 3 never has to
  // migrate the schema again, but they're null here and the UI treats them as
  // "not yet calculated," never as user-editable.
  // ============================================================

  var SCHEDULE_STATUSES = ["draft", "active", "superseded", "archived"];
  var ACTIVITY_TYPES = ["task", "milestone", "summary", "wbs_summary"];
  var ACTIVITY_STATUSES = ["not_started", "in_progress", "complete", "on_hold"];
  var RELATIONSHIP_TYPES = ["FS", "SS", "FF", "SF"]; // Finish-to-Start, Start-to-Start, Finish-to-Finish, Start-to-Finish
  // Architecture Upgrade Phase 1 (Canonical Schedule Model, schema v61): where a
  // schedule's activity/relationship/WBS data actually came from. "pcc" = built by hand
  // in this app. "excel" = the Schedule Excel importer (Gate 2). "msp_xml" = Phase 2's
  // Microsoft Project XML importer/exporter (mspXmlService.js). "p6_xer" = Phase 3's
  // Primavera P6 XER importer (p6XerService.js). "p6_xml" (Primavera XML) remains
  // reserved for a future gate — not implemented yet.
  var SCHEDULE_PLATFORMS = ["pcc", "excel", "msp_xml", "p6_xer", "p6_xml"];
  // Purpose classification, distinct from `status` above (which is lifecycle: is this
  // revision the one currently driving the project). A schedule can be "the baseline"
  // or "the client's copy" for its entire life regardless of whether it's since been
  // superseded — status and type answer different questions and shouldn't be conflated
  // into one field.
  var SCHEDULE_TYPES = ["current", "baseline", "lookahead", "client", "contractor", "recovery", "forecast"];
  // Gate 21 (Status-Date Reforecasting): how the CPM engine resolves out-of-sequence
  // progress (an activity with actual progress whose predecessor logic wasn't actually
  // satisfied when it started). "progress_override" (default, and the only behavior
  // that existed before this gate) lets actual dates win outright; "retained_logic"
  // pushes an in-progress OOS activity's forecast to respect the predecessor tie even
  // though its actual start already happened early. Per-schedule, like
  // near_critical_threshold_days above, for the same reason (different schedules may
  // reasonably want different treatment).
  var CALCULATION_MODES = ["progress_override", "retained_logic"];

  function newScheduleId() {
    return "sch_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
  }

  /** One schedule revision for a Project. Multiple revisions can coexist \u2014 importing
   * or creating a new one never overwrites an older revision (see Gate 2 import safety
   * requirements); this factory alone doesn't enforce that, callers must not delete/
   * overwrite an existing schedule to make room for a new one. */
  function newSchedule(overrides) {
    var now = new Date().toISOString();
    var base = {
      id: newScheduleId(),
      project_id: "",
      name: "",
      revision_number: 0,
      version: "1.0",
      description: "",
      status: "draft",
      import_date: null, // set by the importer in Gate 2; null for schedules built by hand
      data_date: localIsoDate(new Date(now)),
      // Architecture Upgrade Phase 1 (schema v61): provenance + purpose. See
      // SCHEDULE_PLATFORMS/SCHEDULE_TYPES above for what these mean and why they're
      // separate from `status`. Defaults assume the common case (hand-built, current) —
      // an importer overrides source_platform/source_format at the point it calls this
      // factory (see scheduleImportService.js's callers), same as it already does for
      // source_file_name/content_hash below.
      source_platform: "pcc",
      source_format: null,
      schedule_type: "current",
      schedule_owner: "",
      source_file_name: null,
      // Gate 2: lets checkForDuplicateImport() detect "this exact file was already
      // imported" using the same duplicateService fingerprinting Documents uses \u2014
      // no separate duplicate-detection logic needed for schedules.
      source_file_size: null,
      content_hash: null,
      hash_method: null,
      // Gate 3: configurable near-critical float threshold, per your own spec's
      // requirement that this not be hardcoded. Lives on the schedule (not global)
      // since different schedules/projects may reasonably want different thresholds.
      near_critical_threshold_days: 5,
      // Gate 21: see CALCULATION_MODES above for what this controls.
      calculation_mode: "progress_override",
      // Architecture Upgrade Phase 7 (Advanced Scheduling, schema v62): off by default
      // for every schedule, new or existing — see scheduleCpmEngine.js's own
      // CALENDAR-AWARE CALCULATION header section for why this can't default to true.
      // Turning it on makes scheduleCpmEngine.js respect each activity's own Calendar
      // (working_days/holidays) instead of plain calendar-day math.
      calendar_aware: false,
      // Architecture Upgrade Phase 7 (Advanced Scheduling, follow-on, schema v63): off
      // by default, same reasoning as calendar_aware above — every MSP/P6 import since
      // Phase 2/3 has been silently populating constraint_type/constraint_date, so
      // defaulting this on would recalculate every already-imported schedule's dates.
      constraints_enabled: false,
      // Daily-Use Audit Phase 1 (schema 54->55): a fingerprint of this schedule's own
      // CPM-relevant activity/relationship fields at the moment "Calculate Schedule"
      // last ran successfully — see schedule.js's isCpmStale()/cpmInputFingerprint().
      // null means "never calculated," which correctly reads as stale.
      cpm_calculated_fingerprint: null,
      created_at: now,
      updated_at: now,
    };
    var ov = overrides || {};
    var merged = Object.assign(base, ov);
    // Architecture Upgrade Phase 2: a caller that sets source_file_name without an
    // explicit source_platform (any pre-Phase-2 call site, and any test fixture built
    // before this field existed) gets the same "excel" inference the v60->v61 migration
    // already applies to pre-existing data — so a bare newSchedule({source_file_name})
    // never silently lands on the "pcc" default just because this call site predates
    // source_platform. An explicit source_platform (e.g. the MSP XML importer passing
    // "msp_xml") always wins — this only fills in what wasn't said.
    if (ov.source_platform === undefined && merged.source_file_name) {
      merged.source_platform = "excel";
      if (ov.source_format === undefined) {
        var m = /\.([a-zA-Z0-9]+)$/.exec(merged.source_file_name);
        merged.source_format = m ? m[1].toLowerCase() : null;
      }
    }
    return merged;
  }

  function newWbsId() {
    return "wbs_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
  }

  /** WBS nodes are flat records with a parent pointer (parent_wbs_id), not a nested
   * tree structure \u2014 same shape convention as everything else in this store. Hierarchy
   * is derived at render time by walking parent_wbs_id, so there's one source of truth
   * for the structure, not a tree object that can drift out of sync with the flat list. */
  function newWbsItem(overrides) {
    var now = new Date().toISOString();
    var base = {
      id: newWbsId(),
      project_id: "",
      schedule_id: "",
      code: "",
      name: "",
      parent_wbs_id: null,
      level: 0,
      description: "",
      // Architecture Upgrade Phase 1 (schema v61): same free-form source-code bag as
      // newActivity()'s `codes` above, for a P6 WBS code or MSP outline field with no
      // direct PCC equivalent. See that comment for the full reasoning.
      codes: {},
      created_at: now,
      updated_at: now,
    };
    return Object.assign(base, overrides || {});
  }

  function newActivityId() {
    return "act_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
  }

  /** Every field the CPM engine (Gate 3) and baseline/revision comparison (Gate 4) will
   * eventually need already exists here \u2014 early_start/early_finish/late_start/late_finish/
   * total_float/free_float are always null until that engine runs; nothing in this gate
   * writes to them, and the UI must never expose them as editable inputs. */
  function newActivity(overrides) {
    var now = new Date().toISOString();
    var base = {
      id: newActivityId(),
      project_id: "",
      schedule_id: "",
      wbs_id: null,
      name: "",
      activity_type: "task",
      calendar_id: null, // no calendar model yet \u2014 placeholder for a later gate
      duration: null,
      original_duration: null,
      remaining_duration: null,
      planned_start: "",
      planned_finish: "",
      actual_start: "",
      actual_finish: "",
      // Calculated by the CPM engine (Gate 3). Never set directly by user input.
      early_start: null,
      early_finish: null,
      late_start: null,
      late_finish: null,
      total_float: null,
      free_float: null,
      // Gate 21: whether the CPM engine detected this activity had actual progress
      // recorded before its predecessor logic would have allowed it to start. Never
      // set directly by user input — same read-only convention as the fields above.
      is_out_of_sequence: false,
      // Schedule-based progress: from the imported schedule file's own % Complete column
      // (Gate 2), or hand-edited directly. This is what costEvmEngine.js's EV calculation
      // uses (see that file's header for why).
      percent_complete: 0,
      // Physical/quantity-based progress: a separate, manually-entered assessment (e.g. from
      // a site quantity survey) of how much of the activity's actual work is done — distinct
      // from percent_complete on purpose, since schedule progress and physical progress can
      // and do diverge in the field. Never imported from a schedule file; only ever set via
      // the Activity form. Feeds executiveCenter.js's "Physical Progress" KPI/report line —
      // that line reports 0% for every activity until this field is actually entered.
      physical_progress: 0,
      status: "not_started",
      priority: "medium",
      discipline: "",
      contractor: "",
      responsible_person: "",
      constraint_type: "",
      constraint_date: "",
      notes: "",
      // Gate 32 (PCC Evolution Roadmap, Tier B: Activity → Vendor). Optional link into
      // the Vendor Management module (Gate 13) — which vendor is responsible for this
      // activity. Distinct from `contractor` above (free text, pre-existing): this is a
      // real link, same "reuse the existing Vendor Management module, don't invent a
      // second vendor list" precedent every Document Control gate touching vendors
      // (6, 9, 20, 23) already followed.
      vendor_id: "",
      // Gate 2: the Activity ID from the source spreadsheet, preserved for traceability
      // and so a future re-import of a revised file can be matched against what's
      // already here. Null for activities created by hand in Gate 1's CRUD form.
      external_id: null,
      // Architecture Upgrade Phase 1 (schema v61): free-form key/value bag for
      // source-system fields that don't map onto anything PCC already models —
      // Primavera P6 activity codes, Microsoft Project custom fields/flags, etc.
      // Deliberately NOT a managed code-hierarchy (code type -> allowed values) with
      // its own CRUD UI; that's real feature work nobody's asked for yet. This exists
      // so an importer can preserve a source field it can't otherwise place, per the
      // master upgrade prompt's "don't silently discard imported information" rule,
      // without PCC's own UI needing to understand every possible code scheme.
      codes: {},
      created_at: now,
      updated_at: now,
    };
    return Object.assign(base, overrides || {});
  }

  function newRelationshipId() {
    return "rel_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
  }

  /** Predecessor/successor link between two activities in the same schedule. Storage
   * only in this gate \u2014 lag/lead are recorded but not yet used in any calculation, and
   * nothing here validates against circular logic (that's a Gate 2/3 concern, once
   * there's an engine to actually walk the graph). */
  function newRelationship(overrides) {
    var now = new Date().toISOString();
    var base = {
      id: newRelationshipId(),
      schedule_id: "",
      predecessor_id: "",
      successor_id: "",
      type: "FS",
      lag: 0,
      created_at: now,
    };
    return Object.assign(base, overrides || {});
  }

  function newCalendarId() {
    return "cal_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
  }

  /** Architecture Upgrade Phase 1 (Canonical Schedule Model, schema v61): a calendar
   * belongs to a Project (not a Schedule) since the same working pattern typically
   * applies across a project's schedule revisions. `working_days` is Mon-first
   * (index 0 = Monday ... 6 = Sunday), matching how every "Mon-Fri" default reads.
   * `holidays` is a flat array of "YYYY-MM-DD" strings — no recurrence rule, just
   * explicit dates, same simplicity tradeoff the rest of this store makes elsewhere.
   *
   * Deliberately data-only for now: scheduleCpmEngine.js stays calendar-naive (plain
   * calendar-day math) exactly as its own header documents — teaching the CPM engine
   * to actually respect working days/holidays is real engineering work belonging to a
   * later gate, not this one. This factory exists so a calendar is *representable*
   * (imported from P6/MSP, or just recorded) without silently discarding it, per the
   * master upgrade prompt's Phase 1 scope ("establish how PCC represents... calendars"
   * — not "make the engine calendar-aware"). */
  function newCalendar(overrides) {
    var now = new Date().toISOString();
    var base = {
      id: newCalendarId(),
      project_id: "",
      name: "Default 5-Day Calendar",
      is_default: false,
      working_days: [true, true, true, true, true, false, false],
      holidays: [],
      created_at: now,
      updated_at: now,
    };
    return Object.assign(base, overrides || {});
  }

  function newScheduleBaselineId() {
    return "bl_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
  }

  /** Thin index row for a captured baseline. The full frozen WBS/Activity/Relationship
   * payload is NOT here \u2014 it's written separately to scheduleBaselineStore (IndexedDB)
   * under this same id. This row alone is what baseline list UIs render from, so listing
   * baselines never has to touch IndexedDB. */
  function newScheduleBaseline(overrides) {
    var now = new Date().toISOString();
    var base = {
      id: newScheduleBaselineId(),
      schedule_id: "",
      project_id: "",
      name: "",
      schedule_revision_number: null,
      captured_at: now,
      wbs_count: 0,
      activity_count: 0,
      relationship_count: 0,
      notes: "",
      // Gate 22 (PCC Evolution Roadmap, Tier F: Baseline & Schedule Revision Control).
      // At most one baseline per project may be official — enforced by the caller
      // (schedule.js), not this factory. Marking one official locks it against
      // deletion and, in Executive Center, replaces the plain planned_finish-based
      // Schedule Variance with variance against this baseline's own captured finish.
      is_official: false,
      // The baseline's own overall project finish (max effective finish across its
      // snapshot activities), computed once at capture time via
      // scheduleBaselineEngine.overallFinish() and stored here — synchronously,
      // unlike the full snapshot payload in IndexedDB — specifically so Executive
      // Center's fully-synchronous buildProjectContext() can use it without an async
      // IndexedDB read (same "metadata stays synchronous, payload is async" precedent
      // scheduleBaselineStore.js's own header comment establishes).
      baseline_project_finish: null,
      created_at: now,
    };
    return Object.assign(base, overrides || {});
  }

  function newRecoveryActionId() {
    return "rec_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
  }

  /** PCC Evolution Roadmap, Tier C: Delay & Recovery Management. A corrective action
   * logged against one Schedule activity that's fallen behind — what's being done to
   * recover the delay, who owns it, and by when. Deliberately NOT tied to any one
   * baseline comparison (Gate 4's compareBaselineToCurrent() is computed on demand, not
   * stored, and a schedule can have multiple baselines) — this just needs an activity_id
   * to attach to; a PM typically adds one right after noticing a delay in the Gantt or a
   * baseline compare, but nothing here requires a baseline to exist at all. `project_id`
   * is denormalized from the activity for portfolio-wide queries, same convention
   * newScheduleBaseline() above already uses. */
  function newRecoveryAction(overrides) {
    var now = new Date().toISOString();
    var base = {
      id: newRecoveryActionId(),
      activity_id: "",
      project_id: "",
      description: "",
      responsible_person: "",
      target_recovery_date: "",
      status: "open", // open | in_progress | completed | cancelled
      // Gate 24 (PCC Evolution Roadmap, Tier F: Recovery & Mitigation Planning). How
      // many schedule days this action is expected to recover, and what it costs to
      // execute — quantifying a recovery option rather than leaving it as a bare
      // to-do. Never auto-derived from the What-If Sandbox (schedule.js's own new
      // "What-If" tab) — that tool is deliberately a standalone exploration aid, not
      // wired to write back into any one Recovery Action; a PM types in the number
      // they've decided on after exploring, same "record the decision, not the
      // exploration" split Baselines already draws between the Gantt and Baselines tab.
      estimated_recovery_days: null,
      estimated_cost: null,
      // Gate D (Delay Management, spec point 18): the actual days this action
      // recovered, once known — kept separate from estimated_recovery_days above so the
      // original plan is never overwritten by the outcome (same "never overwrite a
      // historical estimate" rule the parent Delay itself follows).
      actual_recovery_days: null,
      // Gate D: optional link to the specific Delay this action responds to — "" (only
      // linked to an activity, Gate 23's original shape) is still fully valid; a delay
      // can accumulate several recovery actions the same way it already could without
      // this field. Deliberately nullable/additive rather than replacing activity_id,
      // so every existing recovery action (and every existing test) keeps working
      // unchanged.
      delay_id: "",
      // Gate D (Delay Management, spec point 17 — Mitigation): a standardized type for
      // WHAT KIND of corrective action this is (Resequence Work, Add Resources,
      // Overtime, ...). Deliberately a field ON a Recovery Action rather than a wholly
      // separate "Mitigation" register — the spec's own worked examples ("Additional
      // shift," "Additional installation crew") are exactly Recovery Actions with a
      // type, not a different kind of record; a second parallel register for the same
      // underlying concept would be exactly the "generic CRUD" duplication this whole
      // initiative is meant to avoid.
      mitigation_type: "other",
      // Gate D (spec point 18's own field list — "Recovery Action, Owner, Target Date,
      // Expected Recovery Days, Actual Recovery Days, Status, Comments"): free-text
      // notes distinct from `description` (which stays the short action label/title,
      // e.g. "Additional shift" — matching the spec's own examples).
      comments: "",
      created_at: now,
      updated_at: now,
    };
    return Object.assign(base, overrides || {});
  }

  var RECOVERY_ACTION_STATUSES = ["open", "in_progress", "completed", "cancelled"];

  // Gate D (spec point 17): the mitigation-type taxonomy, verbatim from the spec's own
  // list. A plain hardcoded list for this gate, same "hardcoded first, editable register
  // later if actually asked for" path DELAY_CATEGORIES took in Gate A.
  var MITIGATION_TYPES = [
    "resequence_work", "add_resources", "add_equipment", "additional_shift", "overtime",
    "parallel_working", "alternative_work_front", "vendor_expediting", "alternative_procurement",
    "engineering_solution", "temporary_works", "other",
  ];

  function newDelayRecordId() {
    return "dly_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
  }

  /** PCC Evolution Roadmap, Tier F: Advanced Delay Analysis (Gate 23), extended by the
   * Planning & Scheduling-Centric Delay Management initiative (Gate A/B) into the full
   * DELAY EVENT → CAUSE → SCHEDULE IMPACT → RECOVERY → OUTCOME chain that spec describes.
   * A distinct delay EVENT — why it happened and whose responsibility it was — as its
   * own structured record, separate from Recovery Actions (which track the corrective
   * response, not the cause). `delay_cause`/`is_excusable`/`responsible_party`/
   * `delay_days`/`identified_date`/`description` are the original Gate 23 fields, kept
   * byte-for-byte (existing tests and the existing Activity Detail Panel form both
   * depend on these exact names) — `delay_days` doubles as "Estimated Impact (days)" in
   * the new UI rather than being duplicated under a second name.
   *
   * `activity_id` stays as the PRIMARY affected activity (the one this delay was
   * created from — every existing per-activity list, e.g. schedule.js's
   * renderDelayRecordsSection() and delayRecoveryDashboard.js, filters on this field
   * unchanged). A delay affecting MULTIPLE activities (spec point 9 — "one physical
   * event, several affected activities, not three duplicate delays") is recorded as
   * additional rows in `data.delay_activity_links` — see newDelayActivityLink() below —
   * one of which always exists for `activity_id` itself, created alongside the delay.
   *
   * Per spec point 34 ("prefer REFERENCE over COPY"), every cross-module relationship
   * below is a plain optional id, matching the single-link convention Gate 10 already
   * established for Risk/RFI/Meeting/Daily Log (`activity_id` on each of those) — never
   * a duplicated copy of the linked record. `status_history` is the delay's own
   * lightweight timeline (spec point 20), appended automatically whenever `status`
   * changes — not a manually-curated log a user has to remember to update. */
  function newDelayRecord(overrides) {
    var now = new Date().toISOString();
    var base = {
      id: newDelayRecordId(),
      activity_id: "",
      project_id: "",
      delay_cause: "other", // owner_caused | contractor_caused | weather_force_majeure | design_rfi_driven | other
      is_excusable: false,
      responsible_party: "",
      delay_days: null, // "Estimated Impact (days)" — the initial assessment, see header comment
      identified_date: "",
      description: "",
      // Gate A: the delay's own lifecycle, distinct from Recovery Actions' own per-action
      // status — a delay isn't automatically "closed" just because its activity finished
      // (spec point 16); the planner records the final outcome explicitly.
      status: "open", // open | investigating | mitigation_in_progress | recovery_in_progress | recovered | closed
      // Gate A: richer operational categorization (spec point 7) — deliberately separate
      // from delay_cause above, which stays as the coarser contractual-excusability
      // bucket the existing analytics (delayRecoveryDashboard.js) already chart by.
      delay_category: "other",
      // Gate A: who's associated with the event, distinct from contractual liability
      // (spec point 6's own explicit instruction) — separate from is_excusable
      // (excusability) and responsible_party (a free-text name/company).
      responsibility_classification: "unconfirmed",
      // Gate A: cause structure (spec point 8) — what directly prevented the work, vs.
      // why that condition existed in the first place. `description` above stays the
      // overall narrative/title, unchanged from Gate 23.
      immediate_cause: "",
      underlying_cause: "",
      // Gate A: the final realized impact, recorded once known — never overwrites
      // delay_days (the original estimate) or the schedule's own live-computed forecast
      // (see delayImpactEngine.js — deliberately never stored, always read fresh from
      // the Schedule so it can never go stale or fight with a cached copy).
      actual_impact_days: null,
      // Gate A: optional link to the milestone activity this delay threatens, if any —
      // a single reference (not auto-derived from downstream schedule logic; the planner
      // sets it) kept deliberately simple per this gate's "smallest safe implementation"
      // scope. Milestone impact is computed by comparing this activity's own schedule
      // snapshot/current state, same as any other linked activity — see
      // delayImpactEngine.js.
      milestone_activity_id: "",
      // Gate A (spec point 21-24, "supporting relationships, not the centre of the
      // screen"): optional single-id links into existing PCC registers. `issue_id`
      // points into the same unified `data.risks` array as a risk does (type: "issue"
      // there, per this app's one-shape-one-type-field convention) — a separate field
      // name here only because "which register" isn't otherwise obvious from the id
      // alone.
      risk_id: "",
      issue_id: "",
      rfi_id: "",
      daily_log_id: "",
      meeting_id: "",
      vendor_id: "",
      change_order_id: "",
      // Gate A: lightweight auto-timeline (spec point 20) — [{ status, changed_at, note }],
      // appended by the save handler whenever `status` actually changes; never hand-edited.
      status_history: [],
      // Auto Baseline Delay Detection: true only for a Delay Record the app itself
      // created because an activity's current dates slipped past the project's Official
      // baseline (see scheduleService.ts's runAutoDelayDetection()) — false for every
      // Delay Record a planner enters by hand. The ONLY thing this flag gates is which
      // records the auto-resolve pass is allowed to touch when dates come back within
      // baseline (flip status to "resolved", never delete — Aditya confirmed via
      // AskUserQuestion: auto-resolve and keep it) — a manually created record for the
      // same activity is never auto-resolved or duplicated, same "never helpfully
      // rewrite a user's own record" convention as Change Orders/contract_value.
      auto_generated: false,
      // Bidirectional Delay Comments: a plain running thread — [{ id, text, created_at }]
      // — on the Delay Record itself rather than on the activity or split into separate
      // "Schedule comments" vs. "Delay Registry comments" arrays. The Schedule's Activity
      // Detail Panel and the Delay & Recovery Dashboard are both just different VIEWS
      // over this same data.delay_records array (there's no separate "Delay Registry"
      // store collection — the dashboard is a rollup, not its own register), so a single
      // shared array here already gives "comment from either place, see it in both"
      // for free, with no separate sync mechanism to build or keep consistent — same
      // "prefer reference over copy" principle this file's own header comments already
      // apply to every other cross-module relationship on this record. No per-comment
      // author field: this app has no multi-user/auth concept anywhere else either (see
      // status_history above — no changed_by field), so there's nothing meaningful to
      // attribute a comment to beyond the timestamp.
      comments: [],
      created_at: now,
      updated_at: now,
    };
    return Object.assign(base, overrides || {});
  }

  var DELAY_RECORD_CAUSES = ["owner_caused", "contractor_caused", "weather_force_majeure", "design_rfi_driven", "other"];

  // "resolved" is distinct from "recovered" (a planner's Recovery Actions worked) and
  // "closed" (a planner manually closed it out) — it means "the schedule itself came
  // back within baseline," and is set ONLY by the auto-detection pass, never chosen
  // directly on the Add/Edit form's own Status picker (still offered there so an
  // already-resolved record can be reviewed/re-opened by hand if needed).
  var DELAY_RECORD_STATUSES = ["open", "investigating", "mitigation_in_progress", "recovery_in_progress", "recovered", "resolved", "closed"];

  // Gate A (spec point 7): operational delay categories, distinct from DELAY_RECORD_CAUSES'
  // contractual-excusability bucket above. A plain hardcoded list for this gate — spec
  // point 7 itself says "the user must EVENTUALLY be able to add/edit categories," not
  // that this gate has to build that management UI (the same "hardcoded first, editable
  // register later if actually asked for" path RESOURCE_TYPES/VENDOR_DOCUMENT_CATEGORIES
  // took before Document Types eventually got one, Gate 14).
  var DELAY_CATEGORIES = [
    "late_material", "late_vendor_submission", "late_drawing", "design_change", "client_delay",
    "consultant_delay", "vendor_delay", "contractor_delay", "approval_delay", "rfi_delay",
    "resource_shortage", "equipment_shortage", "site_access", "site_constraint", "interface_issue",
    "weather", "procurement", "quality_issue", "rework", "change_variation", "other",
  ];

  // Gate A (spec point 6): who's associated with the delay event. Explicitly NOT a
  // statement of contractual liability — see newDelayRecord()'s own field comment.
  var DELAY_RESPONSIBILITY_CLASSIFICATIONS = [
    "client", "consultant", "main_contractor", "subcontractor", "vendor",
    "internal", "external", "shared", "unconfirmed",
  ];

  function newDelayActivityLinkId() {
    return "dal_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
  }

  /** Gate A/B (spec point 9): the many-to-many join that lets ONE Delay affect MANY
   * Activities without duplicating the Delay record itself — "late transformer delivery"
   * links to A-1045/A-1050/A-1060 as three rows here, not three separate delays. Always
   * has at least one row (the delay's own primary `activity_id`), created alongside the
   * delay; additional activities are linked later from the delay's own detail view.
   *
   * Holds ONLY the historical snapshot (spec points 3/35: "prefer reference over copy" —
   * store just the values that must survive a later schedule change unaltered, nothing
   * else about the activity is duplicated here). `original_planned_start`/
   * `original_planned_finish`/`original_total_float` are captured once, at link
   * creation, and never touched again — every CURRENT/forecast value (early_finish,
   * total_float, criticality, percent_complete, ...) is read live from
   * `data.activities` by id through delayImpactEngine.js, never copied here. */
  function newDelayActivityLink(overrides) {
    var now = new Date().toISOString();
    var base = {
      id: newDelayActivityLinkId(),
      delay_id: "",
      activity_id: "",
      project_id: "",
      original_planned_start: "",
      original_planned_finish: "",
      original_total_float: null,
      created_at: now,
    };
    return Object.assign(base, overrides || {});
  }

  function newSchedulePerformanceSnapshotId() {
    return "sps_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
  }

  /** PCC Evolution Roadmap, Tier F: Advanced Schedule Performance (Gate 25). A frozen,
   * point-in-time reading of SPI/SPI(t)/schedule performance score — the only way any
   * of these figures accumulate HISTORY in PCC, since costEvmEngine.js and
   * schedulePerformanceEngine.js are both pure/on-demand (recomputed fresh on every
   * render from current data, never stored). Deliberately its OWN capture mechanism —
   * confirmed with Aditya via AskUserQuestion — rather than piggybacking on Weekly
   * Reviews' existing snapshot (Gate 14/15's own trending mechanism): Weekly Reviews
   * are, well, weekly, and trend granularity for a fast-moving schedule shouldn't be
   * capped at however often someone remembers to write one. `schedule_progress_pct` is
   * carried alongside the performance figures specifically so Executive Center's
   * Progress S-Curve can plot a real actual-progress-over-time line for the first time
   * (previously only a single "today" point was possible — see that chart's own header
   * comment) without a third history mechanism just for one chart. */
  function newSchedulePerformanceSnapshot(overrides) {
    var now = new Date().toISOString();
    var base = {
      id: newSchedulePerformanceSnapshotId(),
      project_id: "",
      captured_at: now,
      spi: null,
      cpi: null,
      spi_t: null,
      earned_schedule_days: null,
      actual_time_days: null,
      schedule_variance_days: null,
      schedule_performance_score: null,
      schedule_performance_rag: null,
      schedule_progress_pct: null,
      notes: "",
      created_at: now,
    };
    return Object.assign(base, overrides || {});
  }

  function newLessonLearnedId() {
    return "lsn_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
  }

  var LESSON_LEARNED_CATEGORIES = ["schedule", "cost", "quality", "safety", "procurement_vendor", "design_technical", "communication", "other"];
  var LESSON_LEARNED_IMPACT_TYPES = ["positive", "negative"];

  /** PCC Evolution Roadmap, Tier 3 (Lessons Learned — the first of the tier's deferred
   * items to be built; AI Document Processing/AI Project Assistant stay deferred per
   * Aditya's own call, and Knowledge Base is a later gate). Same project-scoped
   * register shape as Risk/RFI/Decisions (`newDecision()` above) — full CRUD, optional
   * `source_meeting_id`/`activity_id` links, same pattern. Deliberately captures BOTH
   * directions via `impact_type` (`positive`/`negative`) — "what worked, keep doing it"
   * is just as valuable as "what went wrong, avoid it next time," and a register that
   * only captured complaints would be a smaller, less useful thing than what the name
   * "Lessons Learned" actually means in project-controls practice. No `status` field —
   * this is a captured log, not a workflow with states, same "log only" precedent
   * Change Management already established. */
  function newLessonLearned(overrides) {
    var now = new Date().toISOString();
    var base = {
      id: newLessonLearnedId(),
      project_id: "",
      title: "",
      category: "other", // schedule | cost | quality | safety | procurement_vendor | design_technical | communication | other
      impact_type: "negative", // positive | negative
      description: "",
      recommendation: "",
      identified_by: "",
      date_identified: "",
      source_meeting_id: "",
      activity_id: "",
      created_at: now,
      updated_at: now,
    };
    return Object.assign(base, overrides || {});
  }

  function newKnowledgeBaseArticleId() {
    return "kb_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
  }

  var KNOWLEDGE_BASE_CATEGORIES = ["standard_procedure", "checklist_template", "reference_material", "how_to_guide", "policy", "other"];

  /** PCC Evolution Roadmap, Tier 3 (Knowledge Base — the tier's second gate, after
   * Lessons Learned). `project_id` is OPTIONAL — same disclosed exception
   * `newVendorDocument()` above already established — a standard procedure or checklist
   * isn't "for" any one project, but an article can still be tagged to one project for
   * context when that's genuinely what it's about. Confirmed via `AskUserQuestion`:
   * unlike Lessons Learned/Decisions/Risk (mandatory project_id, a log of something that
   * happened on THIS project), a knowledge base is reusable reference material, much
   * closer to Vendors/Resources/Document Types (portfolio-wide) than to a per-project
   * log. Also confirmed: articles carry their OWN file attachment (not just a link to an
   * existing Document) — same "blob lives in blobStore keyed by this record's own id,
   * no inline `file_data` field" pattern `newVendorDocument()` uses, since this register
   * postdates the Phase 12 blobs-only migration and never needs the dual-path inline
   * fallback older registers carry for backward compatibility. One file per article, no
   * revision history — re-attaching a file overwrites the previous blob under the same
   * id, deliberately simpler than Documents/Vendor Documents' full version-control
   * machinery, which this gate has no stated need for. */
  function newKnowledgeBaseArticle(overrides) {
    var now = new Date().toISOString();
    var base = {
      id: newKnowledgeBaseArticleId(),
      project_id: "",
      title: "",
      category: "other", // standard_procedure | checklist_template | reference_material | how_to_guide | policy | other
      body: "",
      tags: "",
      filename: "",
      file_size: 0,
      mime_type: "",
      created_by: "",
      created_at: now,
      updated_at: now,
    };
    return Object.assign(base, overrides || {});
  }

  function newReportTemplateId() {
    return "rpt_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
  }

  var REPORT_TEMPLATE_TYPES = ["project", "portfolio", "management_pack"];

  /** PCC Evolution Roadmap, Tier 3 ("final polish") — Report Template System. A named,
   * saved section-selection for one of the three report builders that support toggling
   * sections (reports.js's Project Status and Portfolio Summary reports, and Executive
   * Center's Management Pack — the Project Snapshot stays deliberately fixed-content
   * per its own existing header comment, so it never gets templates). `sections` is a
   * plain `{ sectionKey: boolean }` map — its exact key set differs by `report_type`
   * (each report builder owns its own section-key list), so this factory doesn't
   * hardcode one; callers populate it from their own current checkbox state. Portfolio-
   * wide, not project-scoped — a template is a reusable report shape, not a record of
   * something that happened on one project. */
  function newReportTemplate(overrides) {
    var now = new Date().toISOString();
    var base = {
      id: newReportTemplateId(),
      report_type: "project", // project | portfolio | management_pack
      name: "",
      sections: {},
      created_at: now,
      updated_at: now,
    };
    return Object.assign(base, overrides || {});
  }

  // ============================================================
  // GATE 9 — Vendor Management. Vendor Master is portfolio-wide (like Projects
  // themselves), not scoped to one project the way Documents/Risk/RFI are — every
  // vendor<->X relationship below is its own flat join array rather than an array-typed
  // field on either side, same "flat records + id references, no nested trees" shape
  // convention this store already uses everywhere else (see wbs_items' parent_wbs_id
  // comment). vendor_meeting_links / vendor_rfi_links / vendor_risk_links deliberately
  // don't add any field to meetings/rfis/risks — see vendors.js for how linking reuses
  // those modules' existing expandMeeting()/expandRfi()/expandRisk() hooks instead.
  // ============================================================

  var VENDOR_STATUSES = ["active", "inactive", "preferred", "blacklisted"];
  // Fixed list per the spec, plus "other" as the escape hatch for "custom categories
  // added later" — see newVendorDocument's custom_category_label below, which avoids a
  // schema change being needed the day someone actually needs a 20th category.
  var VENDOR_DOCUMENT_CATEGORIES = [
    "mom", "boq", "escalation_matrix", "contract", "purchase_order", "quotation",
    "technical_submittal", "material_approval", "drawing", "method_statement",
    "inspection_report", "test_certificate", "quality_document", "safety_document",
    "insurance_document", "bank_details", "invoice", "performance_report", "other",
  ];
  var VENDOR_PROJECT_CONTRACT_STATUSES = ["draft", "active", "completed", "terminated"];

  function newVendorId() {
    return "vn_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
  }

  /** Auto-suggested vendor code (V-0001, V-0002, ...), same "highest existing number + 1"
   * approach as nextRfiNumber/nextChangeOrderNumber so a deleted vendor never causes a
   * code to be reused. Always editable on the form — "auto-generated or manual" per spec. */
  function nextVendorCode(existingVendors) {
    var highest = 0;
    (existingVendors || []).forEach(function (v) {
      var match = /^V-(\d+)$/.exec(v.vendor_code || "");
      if (match) highest = Math.max(highest, parseInt(match[1], 10));
    });
    var next = highest + 1;
    var padded = next < 1000 ? ("000" + next).slice(-4) : String(next);
    return "V-" + padded;
  }

  /** The Vendor Master record itself. Deliberately has NO primary-contact fields of its
   * own (name/mobile/email etc.) even though the spec's "Basic Information" section
   * lists them alongside vendor identity — those live in vendor_contacts (with one
   * marked is_primary) so there's exactly one place contact data can live, not a
   * duplicate copy on the vendor record that could drift out of sync with the Contacts
   * list. vendors.js's vendor form still presents primary-contact fields inline for a
   * one-step "add vendor with its main contact" flow; it upserts into vendor_contacts
   * on save rather than storing them here. category/trade_discipline are free text, not
   * enums — this app already leaves comparably open-ended classification fields
   * (Activity's `discipline`, Cost's category is the exception because Cost Tracking
   * needed a fixed roll-up) as free text rather than guessing a fixed vendor-trade
   * taxonomy the spec didn't actually enumerate. */
  function newVendor(overrides) {
    var now = new Date().toISOString();
    var base = {
      id: newVendorId(),
      vendor_code: "",
      vendor_name: "",
      company_name: "",
      category: "",
      trade_discipline: "",
      gst_number: "",
      pan_number: "",
      registration_number: "",
      website: "",
      office_address: "",
      city: "",
      state: "",
      country: "",
      postal_code: "",
      status: "active",
      notes: "",
      // PCC Evolution Roadmap, Tier E: Personal Workbench ("Vendor Follow-ups" section).
      // A manually-set reminder date — deliberately separate from any document due-date
      // computation (project_document_requirements already has its own, unrelated
      // Available/Overdue logic), since a follow-up is a general "check in with this
      // vendor" reminder, not tied to one specific document.
      next_follow_up_date: "",
      created_at: now,
      updated_at: now,
    };
    return Object.assign(base, overrides || {});
  }

  function newVendorContactId() {
    return "vc_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
  }

  function newVendorContact(overrides) {
    var now = new Date().toISOString();
    var base = {
      id: newVendorContactId(),
      vendor_id: "",
      name: "",
      designation: "",
      mobile: "",
      email: "",
      is_primary: false,
      created_at: now,
      updated_at: now,
    };
    return Object.assign(base, overrides || {});
  }

  function newVendorProjectLinkId() {
    return "vpl_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
  }

  /** One row per (vendor, project) pairing — a vendor working on 3 projects has 3 of
   * these, each with its own role/scope/contract_status, rather than one vendor record
   * trying to hold three parallel arrays in lockstep. */
  function newVendorProjectLink(overrides) {
    var now = new Date().toISOString();
    var base = {
      id: newVendorProjectLinkId(),
      vendor_id: "",
      project_id: "",
      role: "",
      scope_of_work: "",
      contract_status: "active",
      created_at: now,
      updated_at: now,
    };
    return Object.assign(base, overrides || {});
  }

  function newVendorDocumentId() {
    return "vd_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
  }

  /** project_id is OPTIONAL (unlike the mandatory-project rule on Documents/Risk/RFI/
   * Change Orders) — a vendor's GST certificate or insurance policy isn't "for" any one
   * project, but a project-specific PO or M.O.M. genuinely is, so both need to be
   * representable. Version history: every upload is its own record; re-uploading over
   * an existing document creates a NEW row sharing that document's document_group_id
   * (defaulted to this row's own id for a first upload) with revision_number
   * incremented — the "latest" revision is whichever row in a group has the highest
   * revision_number, computed at render time rather than a denormalized "is_latest"
   * flag that could drift. Binary bytes live in blobStore (IndexedDB), keyed by this
   * record's id, same as every other file this app stores. */
  function newVendorDocument(overrides) {
    var now = new Date().toISOString();
    var base = {
      id: newVendorDocumentId(),
      vendor_id: "",
      project_id: "",
      document_group_id: "",
      revision_number: 1,
      category: "other",
      custom_category_label: "",
      filename: "",
      file_size: 0,
      mime_type: "",
      upload_date: now,
      uploaded_by: "",
      expiry_date: "",
      tags: "",
      comments: "",
      content_hash: null,
      hash_method: null,
      created_at: now,
      updated_at: now,
    };
    var doc = Object.assign(base, overrides || {});
    if (!doc.document_group_id) doc.document_group_id = doc.id;
    return doc;
  }

  function newVendorMeetingLinkId() {
    return "vml_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
  }

  function newVendorMeetingLink(overrides) {
    var base = {
      id: newVendorMeetingLinkId(),
      vendor_id: "",
      meeting_id: "",
      created_at: new Date().toISOString(),
    };
    return Object.assign(base, overrides || {});
  }

  function newVendorRfiLinkId() {
    return "vrl_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
  }

  function newVendorRfiLink(overrides) {
    var base = {
      id: newVendorRfiLinkId(),
      vendor_id: "",
      rfi_id: "",
      created_at: new Date().toISOString(),
    };
    return Object.assign(base, overrides || {});
  }

  function newVendorRiskLinkId() {
    return "vrsk_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
  }

  function newVendorRiskLink(overrides) {
    var base = {
      id: newVendorRiskLinkId(),
      vendor_id: "",
      risk_id: "",
      created_at: new Date().toISOString(),
    };
    return Object.assign(base, overrides || {});
  }

  function newVendorPerformanceId() {
    return "vp_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
  }

  /** One row per review (supports "review history" as multiple rows over time, not one
   * mutable record). overall_rating is NOT stored — it's always the average of the four
   * sub-ratings, computed where it's displayed (vendors.js), so it can never disagree
   * with its own inputs the way a separately-editable "overall" field could. Ratings are
   * 1-5 integers (0 = not yet rated), the common default scale absent a spec'd one. */
  function newVendorPerformance(overrides) {
    var now = new Date().toISOString();
    var base = {
      id: newVendorPerformanceId(),
      vendor_id: "",
      project_id: "",
      quality_rating: 0,
      delivery_rating: 0,
      communication_rating: 0,
      safety_rating: 0,
      comments: "",
      review_date: localIsoDate(new Date(now)),
      reviewed_by: "",
      created_at: now,
    };
    return Object.assign(base, overrides || {});
  }

  function newVendorNoteId() {
    return "vnt_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
  }

  function newVendorNote(overrides) {
    var now = new Date().toISOString();
    var base = {
      id: newVendorNoteId(),
      vendor_id: "",
      note_text: "",
      author: "",
      created_at: now,
      updated_at: now,
    };
    return Object.assign(base, overrides || {});
  }

  // ============================================================
  // Gate 14 (Document Control 1: Master Document Repository)
  // ============================================================

  var DOCUMENT_TYPE_CRITICALITY_LEVELS = ["critical", "major", "normal", "informational"];

  function newDocumentTypeId() {
    return "dtp_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
  }

  /** One row per document TYPE in the master repository — e.g. "Method Statement" or
   * "BOQ" — NOT a document/document requirement itself (those come in later gates).
   * `category` is a free-text grouping bucket (e.g. "Engineering", "Commercial", "HSE"),
   * same convention as Activity's `discipline` and Vendor's `category`/`trade_discipline`
   * — this app leaves open-ended classification fields as free text rather than guessing
   * a fixed taxonomy. `code` is a short optional abbreviation (e.g. "MS", "ITP") for use
   * in a later document-numbering/nomenclature gate; not validated for uniqueness here.
   * `default_criticality` is only ever a suggested starting point for a document
   * requirement created from this type later — never enforced or read for anything in
   * this gate. `active: false` is how a type is deactivated (soft, not deleted) so
   * requirements already referencing it by id keep working; hard delete is also offered
   * in documentTypes.js since nothing references this table yet in this gate. */
  function newDocumentType(overrides) {
    var now = new Date().toISOString();
    var base = {
      id: newDocumentTypeId(),
      name: "",
      code: "",
      category: "",
      default_criticality: "normal",
      description: "",
      active: true,
      created_at: now,
      updated_at: now,
    };
    return Object.assign(base, overrides || {});
  }

  /** Starting list for the master repository — from the examples enumerated when this
   * gate was scoped (Contracts, BOQ, Specifications, ... Closeout Documents). Every
   * `default_criticality` is "normal" deliberately: criticality is a project-specific
   * judgment call for the user to set, not something this app should presume on their
   * behalf just because it seeded the type. Fully editable/deactivatable/deletable
   * afterward — this is a starting point, not a locked list. Used by both emptyData()
   * (brand-new install) and the v24->v25 migration (existing install upgrading). */
  /** Gate 18 (Document Control UX refinement): the original Gate 14 seed list read as
   * execution/vendor-submittal-heavy (ITP, Method Statement, Material Submittal, ...)
   * with nothing representing the documents a project itself generates at setup/kickoff
   * before any vendor is even engaged. A separate constant (not folded into the main
   * seed array) so both a fresh install's seedDocumentTypes() and an upgrading
   * install's migration step can reference the exact same list without duplicating it. */
  var PROJECT_SETUP_TYPE_SEED = [
    ["Project Charter", "PC", "Setup"],
    ["Kickoff Checklist", "KOC", "Setup"],
    ["Statutory / Regulatory Approvals", "REG", "Commercial"],
    ["Land / Site Handover", "LSH", "Setup"],
    ["Insurance Documents", "INS", "Commercial"],
    ["Permits & Licenses", "PL", "Commercial"],
    ["Project Organization Chart", "ORG", "Setup"],
    ["Communication Plan", "COMMPLAN", "Setup"],
    ["Project Execution Plan", "PEP", "Planning"],
    ["Project Quality Plan", "PQP", "Quality"],
  ];

  function seedDocumentTypes() {
    var seed = [
      ["Contract", "CTR", "Commercial"],
      ["BOQ", "BOQ", "Commercial"],
      ["Specifications", "SPEC", "Engineering"],
      ["Drawings", "DWG", "Engineering"],
      ["Schedules", "SCH", "Planning"],
      ["Baseline Programme", "BL", "Planning"],
      ["Lookahead", "LA", "Planning"],
      ["Progress Reports", "PR", "Reporting"],
      ["Method Statements", "MS", "Quality"],
      ["ITP", "ITP", "Quality"],
      ["Material Submittals", "MSUB", "Procurement"],
      ["Vendor Documents", "VDOC", "Procurement"],
      ["GA Drawings", "GA", "Engineering"],
      ["Shop Drawings", "SHOP", "Engineering"],
      ["Datasheets", "DS", "Engineering"],
      ["Test Certificates", "TC", "Quality"],
      ["Inspection Reports", "IR", "Quality"],
      ["RFIs", "RFI", "Engineering"],
      ["TQs", "TQ", "Engineering"],
      ["MOM", "MOM", "Meetings"],
      ["Site Reports", "SR", "Reporting"],
      ["Invoices", "INV", "Commercial"],
      ["Commercial Documents", "COM", "Commercial"],
      ["HSE Documents", "HSE", "HSE"],
      ["Commissioning Documents", "COMM", "Commissioning"],
      ["O&M Manuals", "OM", "Closeout"],
      ["As-Built Drawings", "ASB", "Closeout"],
      ["Closeout Documents", "CLO", "Closeout"],
    ].concat(PROJECT_SETUP_TYPE_SEED);
    return seed.map(function (row) {
      return newDocumentType({ name: row[0], code: row[1], category: row[2] });
    });
  }

  // ============================================================
  // Gate 15 (Document Control 2: Project-Specific Document Requirements)
  // ============================================================

  function newProjectDocumentRequirementId() {
    return "pdr_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
  }

  /** One row per (project, document_type) the user has marked applicable to that
   * project — same "existence of a row = selected" join convention as
   * vendor_project_links, not a boolean flag that could exist in a false/undecided
   * state. `planned_submission_date` (Gate 5: Document Control 5, Schedule Due Dates)
   * is a manual, optional due date — deliberately NOT derived from a linked schedule
   * activity/milestone and no lead-time calculation is applied to it (that's gate 8).
   * `vendor_id` (Gate 6: Document Control 6, Vendor Register) is an optional link to an
   * existing Vendor Management vendor (`vendors`) — which vendor is expected to submit
   * this document. Deliberately reuses the existing vendor register rather than
   * introducing a second one; this app already has exactly one list of vendors.
   * `activity_id` (Gate 7: Document Control 7, Schedule↔Document Linking) is an optional
   * link to one of the project's own Schedule activities — same "one linkable field,
   * cross-module join owned by the new side" pattern Gate 10 established for Documents/
   * Risks/RFIs/etc. `lead_time_days` (Gate 8: Document Control 8, Schedule-Driven
   * Dates/Lead Time) is an optional number, only meaningful alongside `activity_id` —
   * together they let the UI *suggest* a `planned_submission_date` (the linked
   * activity's start date minus this many days), but neither field writes
   * `planned_submission_date` automatically; the user applies the suggestion with an
   * explicit action, same "suggested, not enforced" shape as Gate 15's project
   * templates and Gate 16's criticality auto-suggestion. Beyond that, still no status
   * or criticality on the row itself — those stay later gates' job; this gate only adds
   * "how far ahead of the activity it's due," on top of "which activity governs it,"
   * "who's submitting it," "when is this due," and "does this type apply to this
   * project." */
  function newProjectDocumentRequirement(overrides) {
    var now = new Date().toISOString();
    var base = {
      id: newProjectDocumentRequirementId(),
      project_id: "",
      document_type_id: "",
      planned_submission_date: null,
      vendor_id: "",
      activity_id: "",
      lead_time_days: null,
      created_at: now,
    };
    return Object.assign(base, overrides || {});
  }

  /** Suggested starting requirement lists per project type, per spec section 2
   * ("Ideally support project templates... Templates should only provide SUGGESTED
   * document requirements. I must still be able to modify them."). Matched against the
   * master repository's document_types BY NAME (case-insensitive) at apply-time in
   * documentTypesPortfolio wiring — never used to create/edit document_types records
   * themselves, so applying a template can never modify the master repository, and a
   * name with no matching active type in a given install is silently skipped rather
   * than fabricating one. These lists are curated suggestions, not requirements enforced
   * anywhere; a user can freely add/remove requirements after applying one. */
  var PROJECT_TEMPLATES = [
    {
      key: "epc",
      label: "EPC",
      suggested_type_names: [
        "Contract", "BOQ", "Specifications", "Drawings", "Schedules", "Baseline Programme",
        "Lookahead", "Progress Reports", "Method Statements", "ITP", "Material Submittals",
        "Vendor Documents", "GA Drawings", "Shop Drawings", "Test Certificates",
        "Inspection Reports", "RFIs", "TQs", "MOM", "HSE Documents",
        "Commissioning Documents", "O&M Manuals", "As-Built Drawings", "Closeout Documents",
      ],
    },
    {
      key: "industrial_construction",
      label: "Industrial Construction",
      suggested_type_names: [
        "Contract", "BOQ", "Drawings", "Schedules", "Method Statements", "ITP",
        "Material Submittals", "GA Drawings", "Shop Drawings", "Test Certificates",
        "Inspection Reports", "RFIs", "MOM", "Site Reports", "HSE Documents",
        "As-Built Drawings", "Closeout Documents",
      ],
    },
    {
      key: "manufacturing",
      label: "Manufacturing",
      suggested_type_names: [
        "Contract", "Specifications", "Datasheets", "Material Submittals",
        "Test Certificates", "Inspection Reports", "MOM", "Progress Reports",
        "HSE Documents", "O&M Manuals",
      ],
    },
    {
      key: "infrastructure",
      label: "Infrastructure",
      suggested_type_names: [
        "Contract", "BOQ", "Drawings", "Schedules", "Baseline Programme", "Lookahead",
        "Method Statements", "ITP", "GA Drawings", "Test Certificates",
        "Inspection Reports", "RFIs", "TQs", "Site Reports", "Progress Reports",
        "HSE Documents", "As-Built Drawings", "Closeout Documents",
      ],
    },
    {
      key: "energy",
      label: "Energy",
      suggested_type_names: [
        "Contract", "BOQ", "Specifications", "Drawings", "Schedules", "Method Statements",
        "ITP", "Material Submittals", "Vendor Documents", "GA Drawings",
        "Test Certificates", "Inspection Reports", "Commissioning Documents",
        "O&M Manuals", "As-Built Drawings", "HSE Documents",
      ],
    },
  ];

  /** Bring older exported/stored data up to the current schema in place. */
  function migrate(loaded) {
    // Every entry point (both imports, the mirror app's read) goes through here, so the
    // newer-version refusal can't be missed. load() checks first, so it never reaches this.
    if (isFromNewerVersion(loaded)) throw new Error(NEWER_VERSION_MESSAGE);
    if (!loaded.schema_version) loaded.schema_version = 1;

    if (loaded.schema_version < 2) {
      (loaded.projects || []).forEach(function (p) {
        if (p.archived === undefined) p.archived = false;
        if (!p.attachments) p.attachments = [];
        if (p.progress === undefined) p.progress = 0;
        if (!p.status || PROJECT_STATUSES.indexOf(p.status) === -1) p.status = "on_track";
      });
      loaded.schema_version = 2;
    }

    if (loaded.schema_version < 3) {
      (loaded.documents || []).forEach(function (d) {
        if (!d.category || DOCUMENT_CATEGORIES.indexOf(d.category) === -1) d.category = "other";
        if (d.extraction === undefined) d.extraction = null;
        if (!d.project_id) d.project_id = "";
      });
      (loaded.projects || []).forEach(function (p) {
        if (!p.attachments) p.attachments = [];
      });
      loaded.schema_version = 3;
    }

    if (loaded.schema_version < 4) {
      (loaded.documents || []).forEach(function (d) {
        if (d.file_data === undefined) d.file_data = null;
      });
      loaded.schema_version = 4;
    }

    if (loaded.schema_version < 5) {
      if (!loaded.daily_logs) loaded.daily_logs = [];
      loaded.schema_version = 5;
    }

    if (loaded.schema_version < 6) {
      (loaded.risks || []).forEach(function (r) {
        if (!r.type || RISK_TYPES.indexOf(r.type) === -1) r.type = "risk";
        if (!r.status || RISK_STATUSES.indexOf(r.status) === -1) r.status = "open";
        if (!r.probability || RISK_LEVELS.indexOf(r.probability) === -1) r.probability = "medium";
        if (!r.impact || RISK_LEVELS.indexOf(r.impact) === -1) r.impact = "medium";
        if (!r.project_id) r.project_id = "";
      });
      loaded.schema_version = 6;
    }

    if (loaded.schema_version < 7) {
      if (!loaded.meetings) loaded.meetings = [];
      loaded.meetings.forEach(function (m) {
        if (!m.actions) m.actions = [];
        if (!m.project_id) m.project_id = "";
      });
      loaded.schema_version = 7;
    }

    if (loaded.schema_version < 8) {
      (loaded.risks || []).forEach(function (r) {
        if (r.source_meeting_id === undefined) r.source_meeting_id = "";
      });
      (loaded.documents || []).forEach(function (d) {
        if (d.meeting_id === undefined) d.meeting_id = "";
      });
      loaded.schema_version = 8;
    }

    if (loaded.schema_version < 9) {
      (loaded.meetings || []).forEach(function (m) {
        if (!m.recordings) m.recordings = [];
      });
      loaded.schema_version = 9;
    }

    if (loaded.schema_version < 10) {
      if (!loaded.rfis) loaded.rfis = [];
      loaded.rfis.forEach(function (r) {
        if (!r.type || RFI_TYPES.indexOf(r.type) === -1) r.type = "rfi";
        if (!r.status || RFI_STATUSES.indexOf(r.status) === -1) r.status = "open";
        if (!r.priority || RFI_PRIORITIES.indexOf(r.priority) === -1) r.priority = "medium";
        if (!r.project_id) r.project_id = "";
        if (!r.revisions) r.revisions = [];
        if (r.cost_impact === undefined) r.cost_impact = false;
        if (r.schedule_impact === undefined) r.schedule_impact = false;
        if (r.source_meeting_id === undefined) r.source_meeting_id = "";
      });
      loaded.schema_version = 10;
    }

    if (loaded.schema_version < 11) {
      if (!loaded.change_orders) loaded.change_orders = [];
      loaded.change_orders.forEach(function (co) {
        if (!co.status || CHANGE_ORDER_STATUSES.indexOf(co.status) === -1) co.status = "pending";
        if (!co.project_id) co.project_id = "";
        if (!co.revisions) co.revisions = [];
        if (co.cost_impact_amount === undefined) co.cost_impact_amount = null;
        if (co.schedule_impact_days === undefined) co.schedule_impact_days = null;
        if (co.source_rfi_id === undefined) co.source_rfi_id = "";
        if (co.source_risk_id === undefined) co.source_risk_id = "";
        if (co.source_meeting_id === undefined) co.source_meeting_id = "";
      });
      loaded.schema_version = 11;
    }

    if (loaded.schema_version < 12) {
      if (!loaded.meta) loaded.meta = {};
      if (loaded.meta.last_exported_at === undefined) loaded.meta.last_exported_at = null;
      if (!loaded.settings) loaded.settings = {};
      if (loaded.settings.backup_reminder_days === undefined) loaded.settings.backup_reminder_days = 7;
      if (loaded.settings.backup_nudge_dismissed_at === undefined) loaded.settings.backup_nudge_dismissed_at = null;
      loaded.schema_version = 12;
    }

    if (loaded.schema_version < 13) {
      (loaded.daily_logs || []).forEach(function (log) {
        if (!log.photos) log.photos = [];
      });
      loaded.schema_version = 13;
    }

    if (loaded.schema_version < 14) {
      // Duplicate-detection fields, Documents module only for now (see project notes —
      // rolling out module by module with a real-device confirmation gate between each).
      // Existing documents predate fingerprinting, so they get null/false defaults
      // rather than a retroactively computed hash — nothing here re-reads stored files.
      (loaded.documents || []).forEach(function (d) {
        if (d.content_hash === undefined) d.content_hash = null;
        if (d.hash_method === undefined) d.hash_method = null;
        if (d.is_duplicate === undefined) d.is_duplicate = false;
        if (d.duplicate_group_id === undefined) d.duplicate_group_id = null;
        if (d.original_record_id === undefined) d.original_record_id = null;
        if (d.duplicate_reason === undefined) d.duplicate_reason = null;
      });
      loaded.schema_version = 14;
    }

    if (loaded.schema_version < 15) {
      // Gate 1: Schedule/WBS/Activity/Relationship entities. Brand new arrays, so
      // existing installs just get them initialized empty \u2014 nothing to backfill on
      // records that didn't exist before.
      if (!loaded.schedules) loaded.schedules = [];
      if (!loaded.wbs_items) loaded.wbs_items = [];
      if (!loaded.activities) loaded.activities = [];
      if (!loaded.relationships) loaded.relationships = [];
      loaded.schema_version = 15;
    }

    if (loaded.schema_version < 16) {
      // Gate 2: import metadata on schedules, external_id (source spreadsheet's own
      // Activity ID) on activities. Gate 1 records predate both \u2014 default them rather
      // than guessing, same pattern as every prior migration in this chain.
      (loaded.schedules || []).forEach(function (s) {
        if (s.source_file_size === undefined) s.source_file_size = null;
        if (s.content_hash === undefined) s.content_hash = null;
        if (s.hash_method === undefined) s.hash_method = null;
      });
      (loaded.activities || []).forEach(function (a) {
        if (a.external_id === undefined) a.external_id = null;
      });
      loaded.schema_version = 16;
    }

    if (loaded.schema_version < 17) {
      // Gate 3: configurable near-critical threshold on schedules. Existing schedules
      // get the same default (5 days) newSchedule() uses, so behavior is identical
      // before and after this migration until someone explicitly changes it.
      (loaded.schedules || []).forEach(function (s) {
        if (s.near_critical_threshold_days === undefined) s.near_critical_threshold_days = 5;
      });
      loaded.schema_version = 17;
    }

    if (loaded.schema_version < 18) {
      // Gate 4: baseline snapshots. schedule_baselines is only the thin index (name,
      // captured_at, counts) \u2014 the actual frozen WBS/Activity/Relationship payload
      // lives in IndexedDB (scheduleBaselineStore.js), keyed by the same id, same
      // split blobStore.js already uses for photos/documents. Nothing to backfill:
      // pre-Gate-4 installs simply have no baselines yet.
      if (!loaded.schedule_baselines) loaded.schedule_baselines = [];
      loaded.schema_version = 18;
    }

    if (loaded.schema_version < 19) {
      // Gate 5b: Cost Tracking. Brand new arrays, nothing to backfill on existing
      // records — same as every prior gate that introduced a new register.
      if (!loaded.cost_budget_items) loaded.cost_budget_items = [];
      if (!loaded.cost_actuals) loaded.cost_actuals = [];
      loaded.schema_version = 19;
    }

    if (loaded.schema_version < 20) {
      // Gate 7: EVM engine. activity_id links a budget item to a Schedule activity for
      // time-phased PV/EV — pre-Gate-7 budget items simply have none, same as every
      // prior migration in this chain.
      (loaded.cost_budget_items || []).forEach(function (b) {
        if (b.activity_id === undefined) b.activity_id = "";
      });
      loaded.schema_version = 20;
    }

    if (loaded.schema_version < 21) {
      // Gate 9: Project Executive Center. New array + project fields, nothing to
      // backfill on existing records — same as every prior gate that added a register
      // or a handful of new project-level fields (defaults below match newProject()'s
      // own defaults so an old project reads identically to a brand-new one).
      if (!loaded.executive_summaries) loaded.executive_summaries = [];
      (loaded.projects || []).forEach(function (p) {
        if (p.project_type === undefined) p.project_type = "";
        if (p.current_phase === undefined) p.current_phase = "";
        if (p.forecast_finish_date === undefined) p.forecast_finish_date = "";
      });
      if (loaded.settings && !loaded.settings.health_score_weights) {
        loaded.settings.health_score_weights = {
          schedule: 25,
          cost: 20,
          risk: 20,
          issue: 10,
          rfi: 15,
          change: 10,
        };
      }
      loaded.schema_version = 21;
    }

    if (loaded.schema_version < 22) {
      // Gate 10: activity linking. Backfills activity_id: "" (unlinked) onto every
      // existing record in the six registers that can now optionally point at one
      // Schedule activity — nothing to migrate beyond the default, same as every prior
      // gate that added an optional link field.
      (loaded.risks || []).forEach(function (r) { if (r.activity_id === undefined) r.activity_id = ""; });
      (loaded.rfis || []).forEach(function (r) { if (r.activity_id === undefined) r.activity_id = ""; });
      (loaded.meetings || []).forEach(function (m) { if (m.activity_id === undefined) m.activity_id = ""; });
      (loaded.documents || []).forEach(function (d) { if (d.activity_id === undefined) d.activity_id = ""; });
      (loaded.daily_logs || []).forEach(function (l) { if (l.activity_id === undefined) l.activity_id = ""; });
      (loaded.change_orders || []).forEach(function (co) { if (co.activity_id === undefined) co.activity_id = ""; });
      loaded.schema_version = 22;
    }

    if (loaded.schema_version < 23) {
      // Gate 11: Resource Management. Brand new arrays, nothing to backfill on
      // existing records — same as every prior gate that introduced a new register.
      if (!loaded.resources) loaded.resources = [];
      if (!loaded.resource_assignments) loaded.resource_assignments = [];
      loaded.schema_version = 23;
    }

    if (loaded.schema_version < 24) {
      // Gate 13: Vendor Management. Nine brand new arrays, nothing to backfill on
      // existing records — same as every prior gate that introduced a new register.
      // (Originally built as this branch's "Gate 9" against schema v21 in a parallel
      // session; renumbered to Gate 13 / v24 when reconciled into main alongside
      // Gates 9-11 above, which had independently claimed v21-v23 in the meantime.)
      if (!loaded.vendors) loaded.vendors = [];
      if (!loaded.vendor_contacts) loaded.vendor_contacts = [];
      if (!loaded.vendor_project_links) loaded.vendor_project_links = [];
      if (!loaded.vendor_documents) loaded.vendor_documents = [];
      if (!loaded.vendor_meeting_links) loaded.vendor_meeting_links = [];
      if (!loaded.vendor_rfi_links) loaded.vendor_rfi_links = [];
      if (!loaded.vendor_risk_links) loaded.vendor_risk_links = [];
      if (!loaded.vendor_performance) loaded.vendor_performance = [];
      if (!loaded.vendor_notes) loaded.vendor_notes = [];
      loaded.schema_version = 24;
    }

    if (loaded.schema_version < 25) {
      // Gate 14 (Document Control 1): Master Document Repository. A brand new array,
      // seeded with a starting list of document types on upgrade (not left empty) so an
      // existing install gets the same usable starting point a fresh install does —
      // same treatment as every prior gate that introduced a new register, plus seed
      // data since an empty repository would be confusing on day one of the feature.
      if (!loaded.document_types) loaded.document_types = seedDocumentTypes();
      loaded.schema_version = 25;
    }

    if (loaded.schema_version < 26) {
      // Gate 15 (Document Control 2): Project-Specific Document Requirements. A brand
      // new join array, nothing to backfill — an existing project simply has no
      // requirements selected yet, same as a brand-new project would, rather than this
      // gate guessing which of its documents "count" as requirements.
      if (!loaded.project_document_requirements) loaded.project_document_requirements = [];
      loaded.schema_version = 26;
    }

    if (loaded.schema_version < 27) {
      // Gate 16 (Document Control 3): Classification + Nomenclature. Backfills the new
      // optional classification fields onto every existing document (empty/default —
      // nothing to infer from an old record), project_code onto every existing project,
      // and the nomenclature settings — same "" / default treatment as every prior gate
      // that added optional fields to an existing register.
      (loaded.projects || []).forEach(function (p) {
        if (p.project_code === undefined) p.project_code = "";
      });
      (loaded.documents || []).forEach(function (d) {
        if (d.document_type_id === undefined) d.document_type_id = "";
        if (d.discipline === undefined) d.discipline = "";
        if (d.document_number === undefined) d.document_number = "";
        if (d.revision === undefined) d.revision = "00";
        if (d.package === undefined) d.package = "";
        if (d.contract_or_po === undefined) d.contract_or_po = "";
        if (d.vendor_id === undefined) d.vendor_id = "";
        if (d.priority === undefined) d.priority = "medium";
        if (d.criticality === undefined) d.criticality = "";
        if (d.remarks === undefined) d.remarks = "";
      });
      if (loaded.settings && loaded.settings.document_nomenclature_pattern === undefined) {
        loaded.settings.document_nomenclature_pattern = "PROJECT-DISCIPLINE-DOCUMENTTYPE-NUMBER-REV";
      }
      if (loaded.settings && loaded.settings.document_nomenclature_enabled === undefined) {
        loaded.settings.document_nomenclature_enabled = true;
      }
      loaded.schema_version = 27;
    }

    if (loaded.schema_version < 28) {
      // Gate 17 (Document Control 4): Status + Version Control. Every existing document
      // becomes its own single-revision group (document_group_id defaults to its own
      // id, revision_number 1) — there's no way to infer which pre-Gate-17 documents
      // were actually different revisions of the same thing, so each stays independent
      // rather than this migration guessing at groupings. status defaults to "draft" —
      // not a claim about where any given document actually sits in review; the user
      // can update it once actual status data matters to them.
      (loaded.documents || []).forEach(function (d) {
        if (d.status === undefined) d.status = "draft";
        if (d.document_group_id === undefined || !d.document_group_id) d.document_group_id = d.id;
        if (d.revision_number === undefined) d.revision_number = 1;
      });
      loaded.schema_version = 28;
    }

    if (loaded.schema_version < 29) {
      // Gate 18 (Document Control UX refinement): add the project-setup-flavored
      // document types (see PROJECT_SETUP_TYPE_SEED's own comment) to an existing
      // install's master repository, same as a fresh install gets from
      // seedDocumentTypes(). Skips any name the user already has (either because they
      // added it by hand, or a future re-run of this exact migration step) rather than
      // creating a duplicate.
      var existingTypeNames = {};
      (loaded.document_types || []).forEach(function (t) {
        existingTypeNames[(t.name || "").toLowerCase()] = true;
      });
      PROJECT_SETUP_TYPE_SEED.forEach(function (row) {
        if (!existingTypeNames[row[0].toLowerCase()]) {
          loaded.document_types.push(newDocumentType({ name: row[0], code: row[1], category: row[2] }));
        }
      });
      loaded.schema_version = 29;
    }

    if (loaded.schema_version < 30) {
      // Gate 5 (Document Control 5: Schedule Due Dates). Adds an optional, manual
      // planned_submission_date to every existing requirement row — null (not a guessed
      // date) since there's nothing to infer it from; the user sets it going forward.
      (loaded.project_document_requirements || []).forEach(function (r) {
        if (r.planned_submission_date === undefined) r.planned_submission_date = null;
      });
      loaded.schema_version = 30;
    }

    if (loaded.schema_version < 31) {
      // Gate 6 (Document Control 6: Vendor Register). Adds an optional vendor_id to
      // every existing requirement row — "" (unassigned), same treatment activity_id
      // got on every linkable register back at Gate 10, since there's no way to infer
      // who's expected to submit a pre-Gate-6 requirement.
      (loaded.project_document_requirements || []).forEach(function (r) {
        if (r.vendor_id === undefined) r.vendor_id = "";
      });
      loaded.schema_version = 31;
    }

    if (loaded.schema_version < 32) {
      // Gate 7 (Document Control 7: Schedule↔Document Linking). Adds an optional
      // activity_id to every existing requirement row — "" (unlinked), same treatment
      // every linkable register got at Gate 10, since there's no way to infer which
      // Schedule activity a pre-Gate-7 requirement should be tied to.
      (loaded.project_document_requirements || []).forEach(function (r) {
        if (r.activity_id === undefined) r.activity_id = "";
      });
      loaded.schema_version = 32;
    }

    if (loaded.schema_version < 33) {
      // Gate 8 (Document Control 8: Schedule-Driven Dates/Lead Time). Adds an optional
      // lead_time_days to every existing requirement row — null (not set), same
      // treatment planned_submission_date got at Gate 5, since there's nothing to infer
      // a pre-Gate-8 requirement's lead time from.
      (loaded.project_document_requirements || []).forEach(function (r) {
        if (r.lead_time_days === undefined) r.lead_time_days = null;
      });
      loaded.schema_version = 33;
    }

    if (loaded.schema_version < 34) {
      // Gate 27 (Document Control 13: Executive Summary). Adds an optional
      // document_control_override to every existing executive_summaries row — "" (no
      // override yet, same as the other five override fields default), so an existing
      // project's summary just shows the new auto-generated text until the user edits it.
      (loaded.executive_summaries || []).forEach(function (s) {
        if (s.document_control_override === undefined) s.document_control_override = "";
      });
      loaded.schema_version = 34;
    }

    if (loaded.schema_version < 35) {
      // Gate 32 (PCC Evolution Roadmap, Tier B: Activity → Vendor). Adds an optional
      // vendor_id to every existing Schedule activity — "" (unassigned), same treatment
      // every other optional link field on this app has gotten since Gate 10. Distinct
      // from the pre-existing free-text `contractor` field: this is a real link into the
      // Vendor Management module (Gate 13), not a label.
      (loaded.activities || []).forEach(function (a) {
        if (a.vendor_id === undefined) a.vendor_id = "";
      });
      loaded.schema_version = 35;
    }

    if (loaded.schema_version < 36) {
      // Gate 33 (PCC Evolution Roadmap, Tier B: Meeting Action → Control Linking). Adds
      // four optional links — vendor_id, activity_id, rfi_id, risk_id — to every existing
      // meeting's action items, "" (unlinked) same as every other optional link field.
      (loaded.meetings || []).forEach(function (m) {
        (m.actions || []).forEach(function (a) {
          if (a.vendor_id === undefined) a.vendor_id = "";
          if (a.activity_id === undefined) a.activity_id = "";
          if (a.rfi_id === undefined) a.rfi_id = "";
          if (a.risk_id === undefined) a.risk_id = "";
        });
      });
      loaded.schema_version = 36;
    }

    if (loaded.schema_version < 37) {
      // PCC Evolution Roadmap, Tier C: Delay & Recovery Management. Brand new array,
      // nothing to backfill on existing records — same as every prior gate that
      // introduced a new register.
      if (!loaded.recovery_actions) loaded.recovery_actions = [];
      loaded.schema_version = 37;
    }

    if (loaded.schema_version < 38) {
      // PCC Evolution Roadmap, Tier C: Decision Register. Brand new array, nothing to
      // backfill on existing records — same as every prior gate that introduced a new
      // register.
      if (!loaded.decisions) loaded.decisions = [];
      loaded.schema_version = 38;
    }

    if (loaded.schema_version < 39) {
      // PCC Evolution Roadmap, Tier D: Weekly Project Review. Brand new array, nothing
      // to backfill on existing records — same as every prior gate that introduced a
      // new register.
      if (!loaded.weekly_reviews) loaded.weekly_reviews = [];
      loaded.schema_version = 39;
    }

    if (loaded.schema_version < 40) {
      // PCC Evolution Roadmap, Tier E: Personal Workbench. Adds waiting_on_party ("", not
      // categorized) to every existing RFI/TQ, Change Order, and Decision; next_follow_up_date
      // ("", none set) to every existing Vendor; and review_cadence_days to every existing
      // Project. Cadence defaults to 7 (weekly) for existing projects too — same default a
      // brand-new project gets via newProject() — rather than leaving old projects silently
      // exempt from the new Reviews-due computation newer ones get.
      (loaded.rfis || []).forEach(function (r) {
        if (r.waiting_on_party === undefined) r.waiting_on_party = "";
      });
      (loaded.change_orders || []).forEach(function (co) {
        if (co.waiting_on_party === undefined) co.waiting_on_party = "";
      });
      (loaded.decisions || []).forEach(function (d) {
        if (d.waiting_on_party === undefined) d.waiting_on_party = "";
      });
      (loaded.vendors || []).forEach(function (v) {
        if (v.next_follow_up_date === undefined) v.next_follow_up_date = "";
      });
      (loaded.projects || []).forEach(function (p) {
        if (p.review_cadence_days === undefined) p.review_cadence_days = 7;
      });
      loaded.schema_version = 40;
    }

    if (loaded.schema_version < 41) {
      // PCC Evolution Roadmap, Tier F: Resource Management (Gate 18). Adds
      // actual_quantity/planned_hours_per_day/overtime_hours (all null, not recorded)
      // and vendor_id ("", unlinked) to every existing resource_assignments row — none
      // of this was tracked before, so there's nothing real to backfill. Brand new
      // resource_unavailability array, same "nothing to backfill on existing records"
      // treatment every other new register in this app has gotten.
      (loaded.resource_assignments || []).forEach(function (a) {
        if (a.actual_quantity === undefined) a.actual_quantity = null;
        if (a.planned_hours_per_day === undefined) a.planned_hours_per_day = null;
        if (a.overtime_hours === undefined) a.overtime_hours = null;
        if (a.vendor_id === undefined) a.vendor_id = "";
      });
      if (!loaded.resource_unavailability) loaded.resource_unavailability = [];
      loaded.schema_version = 41;
    }

    if (loaded.schema_version < 42) {
      // PCC Evolution Roadmap, Tier F: Commitment Management (Gate 19). Brand new
      // packages/commitments arrays, nothing to backfill on existing records. Adds
      // commitment_id ("", unlinked) to every existing cost_actuals row and package_id
      // ("", unlinked) to every existing document — both purely additive; the existing
      // cost_actuals.vendor and documents.package free-text fields are untouched.
      if (!loaded.packages) loaded.packages = [];
      if (!loaded.commitments) loaded.commitments = [];
      (loaded.cost_actuals || []).forEach(function (a) {
        if (a.commitment_id === undefined) a.commitment_id = "";
      });
      (loaded.documents || []).forEach(function (d) {
        if (d.package_id === undefined) d.package_id = "";
      });
      loaded.schema_version = 42;
    }

    if (loaded.schema_version < 43) {
      // PCC Evolution Roadmap, Tier F: Status-Date Reforecasting (Gate 21). Backfill
      // calculation_mode onto existing schedules as "progress_override" — the only
      // behavior that existed before this gate, so every existing schedule keeps
      // calculating exactly as it did. is_out_of_sequence onto existing activities as
      // false (unknown until the next "Calculate Schedule" run recomputes it, same
      // "recompute-on-next-run" precedent as every other CPM-derived field here).
      (loaded.schedules || []).forEach(function (s) {
        if (s.calculation_mode === undefined) s.calculation_mode = "progress_override";
      });
      (loaded.activities || []).forEach(function (a) {
        if (a.is_out_of_sequence === undefined) a.is_out_of_sequence = false;
      });
      loaded.schema_version = 43;
    }

    if (loaded.schema_version < 44) {
      // PCC Evolution Roadmap, Tier F: Baseline & Schedule Revision Control (Gate 22).
      // Existing baselines backfill as not-official with no known project finish
      // (never guessed — it's only ever computed at capture time going forward; an
      // old baseline captured before this gate just won't drive Schedule Variance
      // until re-captured or explicitly marked official by the user). schedules.
      // is_baseline is dropped from the newSchedule() factory as of this gate (dead,
      // disconnected UI decoration — see Gate 22's own commit message) but existing
      // stored values are left untouched here rather than invented a removal
      // migration for a field this app never actually read anywhere else.
      (loaded.schedule_baselines || []).forEach(function (b) {
        if (b.is_official === undefined) b.is_official = false;
        if (b.baseline_project_finish === undefined) b.baseline_project_finish = null;
      });
      loaded.schema_version = 44;
    }

    if (loaded.schema_version < 45) {
      // PCC Evolution Roadmap, Tier F: Advanced Delay Analysis (Gate 23). Brand new
      // register, nothing to backfill on existing records — same pattern as
      // recovery_actions/decisions/weekly_reviews before it.
      if (!loaded.delay_records) loaded.delay_records = [];
      loaded.schema_version = 45;
    }

    if (loaded.schema_version < 46) {
      // PCC Evolution Roadmap, Tier F: Recovery & Mitigation Planning (Gate 24).
      // Backfill existing recovery_actions with the two new quantification fields as
      // null (never guessed) — same "unknown until entered" convention as every other
      // optional numeric field backfilled elsewhere in this chain.
      (loaded.recovery_actions || []).forEach(function (r) {
        if (r.estimated_recovery_days === undefined) r.estimated_recovery_days = null;
        if (r.estimated_cost === undefined) r.estimated_cost = null;
      });
      loaded.schema_version = 46;
    }

    if (loaded.schema_version < 47) {
      // PCC Evolution Roadmap, Tier F: Advanced Schedule Performance (Gate 25). Brand
      // new register, nothing to backfill on existing records — same pattern
      // delay_records/recovery_actions before it followed.
      if (!loaded.schedule_performance_snapshots) loaded.schedule_performance_snapshots = [];
      loaded.schema_version = 47;
    }

    if (loaded.schema_version < 48) {
      // PCC Evolution Roadmap, Tier 3: Lessons Learned. Brand new register, nothing to
      // backfill on existing records — same pattern every other brand-new register in
      // this migration chain follows.
      if (!loaded.lessons_learned) loaded.lessons_learned = [];
      loaded.schema_version = 48;
    }

    if (loaded.schema_version < 49) {
      // PCC Evolution Roadmap, Tier 3: Knowledge Base. Brand new register, nothing to
      // backfill on existing records.
      if (!loaded.knowledge_base_articles) loaded.knowledge_base_articles = [];
      loaded.schema_version = 49;
    }

    if (loaded.schema_version < 50) {
      // PCC Evolution Roadmap, Tier 3 ("final polish"): these two windows used to be
      // hardcoded constants — backfilled to the exact same values so no existing
      // install's behavior changes on upgrade, only becomes editable going forward.
      if (loaded.settings.document_reminder_due_soon_days == null) loaded.settings.document_reminder_due_soon_days = 14;
      if (loaded.settings.action_centre_upcoming_days == null) loaded.settings.action_centre_upcoming_days = 30;
      loaded.schema_version = 50;
    }

    if (loaded.schema_version < 51) {
      // PCC Evolution Roadmap, Tier 3 ("final polish"): Report Template System. Brand
      // new register and two new settings metadata fields, nothing to backfill on
      // existing records — no install has ever had a logo or a saved report template
      // before this gate.
      if (!loaded.report_templates) loaded.report_templates = [];
      if (loaded.settings.company_logo_filename == null) loaded.settings.company_logo_filename = "";
      if (loaded.settings.company_logo_mime_type == null) loaded.settings.company_logo_mime_type = "";
      loaded.schema_version = 51;
    }

    if (loaded.schema_version < 52) {
      // UI/UX Overhaul, Gate 2 (Global Navigation): new sidebar-collapsed preference,
      // nothing to backfill on existing records — every existing install starts expanded
      // (the same behavior it already had, just now explicitly a setting instead of the
      // only option).
      if (loaded.settings.sidebar_collapsed == null) loaded.settings.sidebar_collapsed = false;
      loaded.schema_version = 52;
    }

    if (loaded.schema_version < 53) {
      // UI/UX Overhaul, Gate 7 (Desktop/Laptop Productivity — Density Control): new
      // spacing-density preference, same "explicit setting instead of the only option"
      // shape as Gate 2's sidebar_collapsed above. "comfortable" is today's existing
      // spacing values exactly (see [data-density] in styles.css), so every existing
      // install looks identical on upgrade until the user actually changes it.
      if (loaded.settings.density == null) loaded.settings.density = "comfortable";
      loaded.schema_version = 53;
    }

    if (loaded.schema_version < 54) {
      // Redesign Gate 6 (Global Project Context): new shared "current project" setting,
      // same "explicit setting instead of the only option" shape as Gates 2/7 above. ""
      // (no active project / "All Projects") is what every existing install already
      // behaves as today, so nothing changes on upgrade until the user picks a project.
      if (loaded.settings.active_project_id == null) loaded.settings.active_project_id = "";
      loaded.schema_version = 54;
    }

    if (loaded.schema_version < 55) {
      // Daily-Use Audit Phase 1: new cpm_calculated_fingerprint field (see
      // newSchedule()'s own comment). undefined on every existing schedule reads as
      // "never calculated" — correctly stale until the next real "Calculate Schedule",
      // since there's no way to know from here whether an old schedule's stored
      // float/critical-path values still match its current activities.
      (loaded.schedules || []).forEach(function (s) {
        if (s.cpm_calculated_fingerprint === undefined) s.cpm_calculated_fingerprint = null;
      });
      loaded.schema_version = 55;
    }

    if (loaded.schema_version < 56) {
      // Daily-Use Audit Phase 3 (field memory): new settings sub-object, nothing to
      // backfill — every existing install simply starts with no remembered names, same
      // as its forms already blank-start today.
      if (!loaded.settings.last_used_names) loaded.settings.last_used_names = {};
      loaded.schema_version = 56;
    }

    if (loaded.schema_version < 57) {
      // Daily-Use Audit Phase 5 (pinned projects): new settings field, nothing to
      // backfill — no install has ever pinned a project before this, same "starts
      // empty" treatment every other new settings array/object in this app gets.
      if (!loaded.settings.pinned_project_ids) loaded.settings.pinned_project_ids = [];
      loaded.schema_version = 57;
    }

    if (loaded.schema_version < 58) {
      // Company/Client/Project Management redesign: promote the free-text `company`/
      // `client` strings already on every project into independent Company/Client master
      // records, linked by id — see newCompany()/newClient() above and CLAUDE.md's spec.
      // A Client is exclusive to one Company, so dedup is scoped to (company name, client
      // name) pairs, not client name alone — two projects that already had the same
      // "company"/"client" text become the same Company/Client record (that's the same
      // real-world relationship under the old text-only model), but "PepsiCo" under two
      // different companies still becomes two separate Client records, per spec point 1.
      if (!loaded.companies) loaded.companies = [];
      if (!loaded.clients) loaded.clients = [];
      var companyIdByName = {};
      loaded.companies.forEach(function (c) {
        companyIdByName[c.name] = c.id;
      });
      var clientIdByCompanyAndName = {};
      loaded.clients.forEach(function (c) {
        clientIdByCompanyAndName[c.company_id + "::" + c.name] = c.id;
      });
      function findOrCreateCompany(name) {
        var key = name.trim();
        if (companyIdByName[key]) return companyIdByName[key];
        var company = newCompany({ name: key });
        loaded.companies.push(company);
        companyIdByName[key] = company.id;
        return company.id;
      }
      function findOrCreateClient(companyId, name) {
        var key = companyId + "::" + name.trim();
        if (clientIdByCompanyAndName[key]) return clientIdByCompanyAndName[key];
        var client = newClient({ company_id: companyId, name: name.trim() });
        loaded.clients.push(client);
        clientIdByCompanyAndName[key] = client.id;
        return client.id;
      }
      (loaded.projects || []).forEach(function (p) {
        if (p.company_id === undefined) p.company_id = "";
        if (p.client_id === undefined) p.client_id = "";
        if (!p.relationship_history) p.relationship_history = [];
        if (!p.company_id && p.company && p.company.trim()) {
          p.company_id = findOrCreateCompany(p.company);
        }
        // A client with no company text has nothing to be exclusive to — left unlinked
        // rather than inventing a placeholder company; the free-text `client` field is
        // untouched either way, so nothing is lost.
        if (!p.client_id && p.client && p.client.trim() && p.company_id) {
          p.client_id = findOrCreateClient(p.company_id, p.client);
        }
      });
      if (!loaded.settings.active_company_id) loaded.settings.active_company_id = "";
      if (!loaded.settings.active_client_id) loaded.settings.active_client_id = "";
      if (!loaded.settings.company_context_memory) loaded.settings.company_context_memory = {};
      loaded.schema_version = 58;
    }

    if (loaded.schema_version < 59) {
      // Planning & Scheduling-Centric Delay Management, Gate A/B: enriches every
      // existing Delay Record with the fuller model (status/category/responsibility/
      // cause structure/cross-links/timeline — see newDelayRecord()'s own header
      // comment) and backfills a delay_activity_links row for each one's existing
      // `activity_id`, so the new multi-activity list (spec point 9) is never empty for
      // a delay that already had its one activity — it just starts as a list of one.
      if (!loaded.delay_activity_links) loaded.delay_activity_links = [];
      var activitiesById = {};
      (loaded.activities || []).forEach(function (a) {
        activitiesById[a.id] = a;
      });
      (loaded.delay_records || []).forEach(function (r) {
        if (r.status === undefined) r.status = "open";
        if (r.delay_category === undefined) r.delay_category = "other";
        if (r.responsibility_classification === undefined) r.responsibility_classification = "unconfirmed";
        if (r.immediate_cause === undefined) r.immediate_cause = "";
        if (r.underlying_cause === undefined) r.underlying_cause = "";
        if (r.actual_impact_days === undefined) r.actual_impact_days = null;
        if (r.milestone_activity_id === undefined) r.milestone_activity_id = "";
        if (r.risk_id === undefined) r.risk_id = "";
        if (r.issue_id === undefined) r.issue_id = "";
        if (r.rfi_id === undefined) r.rfi_id = "";
        if (r.daily_log_id === undefined) r.daily_log_id = "";
        if (r.meeting_id === undefined) r.meeting_id = "";
        if (r.vendor_id === undefined) r.vendor_id = "";
        if (r.change_order_id === undefined) r.change_order_id = "";
        if (!r.status_history) r.status_history = [];

        // Best-effort historical snapshot: no earlier snapshot ever existed before this
        // gate, so the activity's CURRENT planned dates/float are used as the closest
        // available reconstruction — an honest limitation (there's no way to recover
        // what the schedule genuinely showed back when the delay was first identified),
        // not a fabricated exact history. Every delay created from this gate forward
        // gets a real point-in-time snapshot captured at link creation.
        if (r.activity_id) {
          var alreadyLinked = loaded.delay_activity_links.some(function (l) {
            return l.delay_id === r.id && l.activity_id === r.activity_id;
          });
          if (!alreadyLinked) {
            var act = activitiesById[r.activity_id];
            loaded.delay_activity_links.push(
              newDelayActivityLink({
                delay_id: r.id,
                activity_id: r.activity_id,
                project_id: r.project_id || (act ? act.project_id : ""),
                original_planned_start: act ? act.planned_start || "" : "",
                original_planned_finish: act ? act.planned_finish || "" : "",
                original_total_float: act && act.total_float != null ? act.total_float : null,
              })
            );
          }
        }
      });
      (loaded.recovery_actions || []).forEach(function (r) {
        if (r.actual_recovery_days === undefined) r.actual_recovery_days = null;
        if (r.delay_id === undefined) r.delay_id = "";
      });
      loaded.schema_version = 59;
    }

    if (loaded.schema_version < 60) {
      // Delay Management, Gate D (Mitigation & Recovery): mitigation_type/comments on
      // every existing Recovery Action — see newRecoveryAction()'s own header comment.
      (loaded.recovery_actions || []).forEach(function (r) {
        if (r.mitigation_type === undefined) r.mitigation_type = "other";
        if (r.comments === undefined) r.comments = "";
      });
      loaded.schema_version = 60;
    }

    if (loaded.schema_version < 61) {
      // Architecture Upgrade Phase 1 (Canonical Schedule Model). Every schedule created
      // before this gate was either hand-built or came through the Excel importer —
      // there's no ambiguity to preserve, so infer source_platform/source_format from
      // whether source_file_name was ever set, rather than defaulting everything to
      // "pcc" and silently mislabeling every already-imported Excel schedule.
      (loaded.schedules || []).forEach(function (s) {
        if (s.source_platform === undefined) {
          s.source_platform = s.source_file_name ? "excel" : "pcc";
        }
        if (s.source_format === undefined) {
          var m = s.source_file_name ? /\.([a-zA-Z0-9]+)$/.exec(s.source_file_name) : null;
          s.source_format = m ? m[1].toLowerCase() : null;
        }
        if (s.schedule_type === undefined) s.schedule_type = "current";
        if (s.schedule_owner === undefined) s.schedule_owner = "";
      });
      (loaded.activities || []).forEach(function (a) {
        if (a.codes === undefined) a.codes = {};
      });
      (loaded.wbs_items || []).forEach(function (w) {
        if (w.codes === undefined) w.codes = {};
      });
      // One default 5-day calendar per existing Project, so every already-imported
      // Activity has a real calendar to point at instead of the old `null` placeholder
      // (see newActivity()'s own comment on calendar_id). Purely representational —
      // this does NOT change scheduleCpmEngine.js's calendar-naive date math, so no
      // existing CPM/float/critical-path result changes as a result of this migration.
      if (!loaded.calendars) loaded.calendars = [];
      var defaultCalendarIdByProject = {};
      (loaded.projects || []).forEach(function (p) {
        var cal = newCalendar({
          project_id: p.id,
          name: "Default 5-Day Calendar",
          is_default: true,
        });
        loaded.calendars.push(cal);
        defaultCalendarIdByProject[p.id] = cal.id;
      });
      (loaded.activities || []).forEach(function (a) {
        if (!a.calendar_id && defaultCalendarIdByProject[a.project_id]) {
          a.calendar_id = defaultCalendarIdByProject[a.project_id];
        }
      });
      loaded.schema_version = 61;
    }

    if (loaded.schema_version < 62) {
      // Architecture Upgrade Phase 7 (Advanced Scheduling): calendar_aware defaults to
      // false for every existing schedule — see newSchedule()'s own comment. Turning
      // scheduleCpmEngine.js's calendar-awareness on by default here would silently
      // recalculate every existing schedule's dates/float the moment this migration ran.
      (loaded.schedules || []).forEach(function (s) {
        if (s.calendar_aware === undefined) s.calendar_aware = false;
      });
      loaded.schema_version = 62;
    }

    if (loaded.schema_version < 63) {
      // Architecture Upgrade Phase 7 (Advanced Scheduling, follow-on): constraints_enabled
      // defaults to false for every existing schedule — see newSchedule()'s own comment.
      (loaded.schedules || []).forEach(function (s) {
        if (s.constraints_enabled === undefined) s.constraints_enabled = false;
      });
      loaded.schema_version = 63;
    }

    if (loaded.schema_version < 64) {
      // Auto Baseline Delay Detection + Bidirectional Delay Comments: every existing
      // delay_records row backfilled with auto_generated:false (a record from before
      // this feature existed was, by definition, entered by hand — see newDelayRecord()'s
      // own comment) and comments:[] (see newDelayRecord()'s own comment on why this is
      // a single shared array, not split per view).
      (loaded.delay_records || []).forEach(function (r) {
        if (r.auto_generated === undefined) r.auto_generated = false;
        if (r.comments === undefined) r.comments = [];
      });
      loaded.schema_version = 64;
    }

    if (loaded.schema_version < 65) {
      // One-way hourly data mirror (Windows -> Android, read-only): two new settings,
      // both default to a fully-off state so no existing install starts silently writing
      // files anywhere without the user explicitly opting in and choosing a folder.
      if (loaded.settings) {
        if (loaded.settings.sync_mirror_enabled === undefined) loaded.settings.sync_mirror_enabled = false;
        if (loaded.settings.sync_mirror_folder_path === undefined) loaded.settings.sync_mirror_folder_path = "";
      }
      loaded.schema_version = 65;
    }

    if (loaded.schema_version < 66) {
      // Ollama AI integration (Electron/Windows only, pilot capability: Schedule
      // summarization): same fully-off-by-default posture as the data mirror's v65
      // migration just above — no existing install starts calling out to a local Ollama
      // server without the user explicitly enabling it and configuring a model.
      if (loaded.settings) {
        if (loaded.settings.ollama_enabled === undefined) loaded.settings.ollama_enabled = false;
        if (loaded.settings.ollama_host === undefined) loaded.settings.ollama_host = "http://localhost:11434";
        if (loaded.settings.ollama_model === undefined) loaded.settings.ollama_model = "";
      }
      loaded.schema_version = 66;
    }

    if (loaded.schema_version < 67) {
      // Time zone setting: every existing install starts on Automatic, which is exactly how
      // it already behaved (the device's own clock), so nothing changes until the user picks
      // a zone in Settings.
      if (loaded.settings && loaded.settings.time_zone === undefined) loaded.settings.time_zone = "";
      loaded.schema_version = 67;
    }

    if (loaded.schema_version < 68) {
      // Gate 4.1: saved Excel import column mappings. Every existing install starts with none,
      // so every import behaves exactly as before until the user ticks "Remember this mapping".
      if (loaded.settings && !Array.isArray(loaded.settings.import_column_mappings)) loaded.settings.import_column_mappings = [];
      loaded.schema_version = 68;
    }

    // Final safety net, after every versioned step: any top-level collection or settings/meta
    // key the file simply doesn't have gets its fresh-install default. The versioned steps
    // above only backfill what each schema bump INTRODUCED, so a file that was hand-edited,
    // produced by another tool, or saved partially could arrive without e.g. `documents` or
    // `risks` at all — importing one "succeeded" and then crashed 8 pages with
    // "Cannot read properties of undefined (reading 'filter')" (2026-09-24 audit). Only ever
    // ADDS what's missing (undefined/null), never overwrites a value that's there, so it's a
    // no-op on every normal export and idempotent.
    var defaults = emptyData();
    Object.keys(defaults).forEach(function (k) {
      if (k === "schema_version") return;
      var def = defaults[k];
      if (loaded[k] === undefined || loaded[k] === null) {
        loaded[k] = def;
      } else if (def && typeof def === "object" && !Array.isArray(def) && typeof loaded[k] === "object" && !Array.isArray(loaded[k])) {
        Object.keys(def).forEach(function (sk) {
          if (loaded[k][sk] === undefined) loaded[k][sk] = def[sk];
        });
      }
    });

    return loaded;
  }

  var data = null;
  var listeners = [];
  var persistListeners = [];
  var saveTimer = null;
  var corruptionRecovery = null; // { key, timestamp } set once, only if load() hits unparseable JSON
  // Set by load() when localStorage holds data from a newer build. While true nothing is
  // ever written to LOCAL_STORAGE_KEY, so the newer data can't be overwritten.
  var blockedByNewerVersion = false;
  var lastSavedChars = 0; // Gate H.3: length of the last string written, for the 80% warning

  function getLastSavedSize() {
    return lastSavedChars;
  }

  /** Characters used by every OTHER localStorage key (recovery backups etc.) plus the main
   * key's own name: they share the browser's quota with the app data. */
  function getOtherStorageChars() {
    var total = LOCAL_STORAGE_KEY.length;
    try {
      for (var i = 0; i < window.localStorage.length; i++) {
        var k = window.localStorage.key(i);
        if (k === null || k === LOCAL_STORAGE_KEY) continue;
        total += k.length + (window.localStorage.getItem(k) || "").length;
      }
    } catch (e) {
      // Storage unreadable: count nothing extra rather than block the user.
    }
    return total;
  }

  var CORRUPTED_BACKUP_PREFIX = "pcc_corrupted_backup_";

  function notifyListeners() {
    listeners.forEach(function (fn) {
      try {
        fn(data);
      } catch (e) {
        console.error("PCC store listener error", e);
      }
    });
  }

  // Bug fix (Daily-Use Audit, Phase 1): separate from notifyListeners() above, which
  // fires synchronously the instant data changes — layout.js used to update the
  // footer's "SAVED · <time>" label straight off that signal, so it could claim data
  // was saved up to 250ms before persistToLocalStorage() (debounced below) actually
  // ran. This fires only once the real write has been attempted, so a listener can
  // show an accurate "Saving…" -> "SAVED" transition instead.
  function notifyPersistListeners(ok) {
    persistListeners.forEach(function (fn) {
      try {
        fn(data, ok);
      } catch (e) {
        console.error("PCC store onPersisted listener error", e);
      }
    });
  }

  function persistToLocalStorage() {
    if (blockedByNewerVersion) {
      notifyPersistListeners(false);
      return;
    }
    var ok = true;
    try {
      var json = JSON.stringify(data);
      window.localStorage.setItem(LOCAL_STORAGE_KEY, json);
      lastSavedChars = json.length;
      data.meta.last_saved_at = new Date().toISOString();
    } catch (e) {
      ok = false;
      console.error("Could not save to browser storage", e);
      if (window.PCC.notify) {
        window.PCC.notify(
          "Could not autosave to this browser (storage may be full or blocked). Export your data now to be safe.",
          "error"
        );
      }
    }
    notifyPersistListeners(ok);
  }

  function scheduleSave() {
    notifyListeners();
    if (saveTimer) window.clearTimeout(saveTimer);
    saveTimer = window.setTimeout(function () {
      saveTimer = null;
      persistToLocalStorage();
    }, 250);
  }

  /** Writes a still-pending debounced save immediately. Without this, an edit made in the
   * last 250ms before the page closed, reloaded, or the app was backgrounded (and then
   * killed by Android) was silently lost — reproduced in real Chromium during the
   * 2026-09-24 audit. `pagehide` covers close/reload/navigation (including bfcache, where
   * `beforeunload` may not fire); `visibilitychange` → hidden covers a mobile app being
   * sent to the background, which is often the last event before the OS kills it. */
  function flushPendingSave() {
    if (!saveTimer) return;
    window.clearTimeout(saveTimer);
    saveTimer = null;
    persistToLocalStorage();
  }

  // Guarded: several unit tests evaluate store.js against a minimal stub `window` with no
  // event API (e.g. tests/test_store_schema_v54_migration.js) — there's nothing to flush
  // on close there, so skipping the hooks is correct, not a workaround.
  if (typeof window.addEventListener === "function") {
    window.addEventListener("pagehide", flushPendingSave);
    window.addEventListener("beforeunload", flushPendingSave);
  }
  if (typeof document !== "undefined" && typeof document.addEventListener === "function") {
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "hidden") flushPendingSave();
    });
  }

  function load() {
    var raw = null;
    try {
      raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    } catch (e) {
      console.error("Could not read browser storage", e);
    }
    if (raw) {
      try {
        var parsed = JSON.parse(raw);
        if (isFromNewerVersion(parsed)) {
          // Don't migrate, don't save: layout.js shows a blocking dialog whose only action
          // exports `raw` untouched (exportNewerVersionData) for the newer app.
          blockedByNewerVersion = true;
          data = emptyData();
          return;
        }
        data = migrate(parsed);
        return;
      } catch (e) {
        console.error("Stored data was corrupted, starting fresh.", e);
        // Preserve the raw unparseable string under its own key immediately, before
        // anything else touches storage, so it survives regardless of what the person
        // does next (including if they never see or dismiss the recovery banner). Kept
        // separate from LOCAL_STORAGE_KEY so a future normal save can never overwrite it.
        try {
          var recoveryKey = CORRUPTED_BACKUP_PREFIX + Date.now();
          window.localStorage.setItem(recoveryKey, raw);
          corruptionRecovery = { key: recoveryKey, timestamp: new Date().toISOString() };
        } catch (e2) {
          console.error("Could not preserve corrupted backup separately", e2);
          corruptionRecovery = { key: null, timestamp: new Date().toISOString() };
        }
      }
    }
    data = emptyData();
  }

  function get() {
    return data;
  }

  function onChange(fn) {
    listeners.push(fn);
  }

  /** See notifyPersistListeners()'s own comment — fires once the debounced write has
   * actually been attempted, not the instant data changes. fn receives (data, ok). */
  function onPersisted(fn) {
    persistListeners.push(fn);
  }

  /** Mutate data via a callback, then autosave + notify. */
  function update(mutator) {
    mutator(data);
    scheduleSave();
  }

  /** Daily-Use Audit Phase 3 (field memory) — see settings.last_used_names' own comment
   * in emptyData(). key is a short per-field id chosen by the calling page module (e.g.
   * "rfi_raised_by"), not a schema field name, so unrelated registers never collide. */
  function getLastUsedName(key) {
    return (data.settings.last_used_names && data.settings.last_used_names[key]) || "";
  }

  function rememberLastUsedName(key, value) {
    if (!value || !value.trim()) return;
    update(function (d) {
      d.settings.last_used_names = d.settings.last_used_names || {};
      d.settings.last_used_names[key] = value.trim();
    });
  }

  /** Every place a binary blob can currently live: Documents' `file_data`, and each
   * Daily Log entry's `photos[].file_data`. Returns get/set accessors rather than raw
   * values so callers can read AND write back into the same object graph \u2014 used by
   * export (read), import (write), and the one-time legacy-blob migration (both). */
  function collectBlobRefs(d) {
    var refs = [];
    (d.documents || []).forEach(function (doc) {
      refs.push({
        id: doc.id,
        get: function () {
          return doc.file_data;
        },
        set: function (v) {
          doc.file_data = v;
        },
      });
    });
    (d.daily_logs || []).forEach(function (log) {
      (log.photos || []).forEach(function (photo) {
        refs.push({
          id: photo.id,
          get: function () {
            return photo.file_data;
          },
          set: function (v) {
            photo.file_data = v;
          },
        });
      });
    });
    return refs;
  }

  /** One-time migration for data saved before blobs moved to IndexedDB: finds any
   * document/photo still carrying its file bytes inline in `file_data`, writes each to
   * IndexedDB, and nulls the field once that write succeeds \u2014 shrinking what
   * persistToLocalStorage() has to write from then on. Mutates the live `data` object
   * directly and persists when done, unlike exportToFile()'s deep-clone approach, since
   * this genuinely IS the migration of the live data, not a one-off snapshot of it.
   * Safe to call on data with nothing to migrate (resolves immediately, no-op). */
  function migrateLegacyInlineBlobsToIndexedDb() {
    var refs = collectBlobRefs(data).filter(function (r) {
      return !!r.get();
    });
    if (refs.length === 0) return Promise.resolve({ migrated: 0 });
    var writes = refs.map(function (r) {
      var val = r.get();
      return window.PCC.blobStore.putBlob(r.id, val).then(function () {
        r.set(null);
      });
    });
    return Promise.all(writes).then(function () {
      persistToLocalStorage();
      notifyListeners();
      return { migrated: refs.length };
    });
  }

  /** Async: gathers every blob (from IndexedDB, or inline for any not-yet-migrated
   * legacy record) into a deep-cloned copy of `data` and downloads that as the export
   * file \u2014 so the exported JSON stays fully self-contained and portable, same as
   * before this migration, even though the live in-memory/localStorage copy no longer
   * carries blobs inline. Never mutates the live `data`; persistToLocalStorage() at the
   * end still persists the original blob-free object. */
  /** Builds the same fully-resolved (blobs inlined) export JSON string exportToFile() and
   * the data mirror (src/js/dataMirror.js) both need, without exportToFile()'s own
   * save-dialog/download side effect — the one thing that differs between "download a
   * copy" and "silently write a mirror snapshot." Does not touch last_exported_at or
   * persist/notify; exportToFile() below still owns those, since they're specifically
   * about a user-initiated export, not every mirror write. */
  function buildExportJson() {
    var clone = JSON.parse(JSON.stringify(data));
    var refs = collectBlobRefs(clone).filter(function (r) {
      return !r.get();
    });
    var fetches = refs.map(function (r) {
      return window.PCC.blobStore
        .getBlob(r.id)
        .then(function (val) {
          r.set(val);
        })
        .catch(function () {
          r.set(null); // missing one photo shouldn't block the whole export
        });
    });
    return Promise.all(fetches).then(function () {
      return JSON.stringify(clone, null, 2);
    });
  }

  function exportToFile() {
    data.meta.last_exported_at = new Date().toISOString();
    return buildExportJson().then(function (json) {
      var blob = new Blob([json], { type: "application/json" });
      var stamp = localIsoDate();
      return window.PCC.nativeFile.save(blob, "project-data-" + stamp + ".json").then(function () {
        persistToLocalStorage();
        notifyListeners();
      });
    });
  }

  function getCorruptionRecovery() {
    return corruptionRecovery;
  }

  function isBlockedByNewerVersion() {
    return blockedByNewerVersion;
  }

  /** Saves the newer build's saved data exactly as stored, as a .json the newer app can
   * import. Read straight from localStorage, never from `data` (which is empty here). */
  function exportNewerVersionData() {
    var raw = null;
    try {
      raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    } catch (e) {
      raw = null;
    }
    if (!raw) return Promise.resolve(false);
    var blob = new Blob([raw], { type: "application/json" });
    return window.PCC.nativeFile.save(blob, "project-data-newer-version-" + localIsoDate() + ".json").then(function () {
      return true;
    });
  }

  /** Lists any preserved corrupted-backup snapshots left in localStorage, newest first.
   * These accumulate — one per corruption event — and are only ever removed by explicit
   * user action via deleteRecoveryBackup(), never automatically, since silently pruning
   * a person's last copy of lost data would defeat the entire point of this. */
  function listRecoveryBackups() {
    var keys = [];
    try {
      for (var i = 0; i < window.localStorage.length; i++) {
        var k = window.localStorage.key(i);
        if (k && k.indexOf(CORRUPTED_BACKUP_PREFIX) === 0) keys.push(k);
      }
    } catch (e) {
      console.error("Could not list recovery backups", e);
    }
    return keys.sort().reverse();
  }

  function downloadRecoveryBackup(key) {
    var raw;
    try {
      raw = window.localStorage.getItem(key);
    } catch (e) {
      raw = null;
    }
    if (raw === null || raw === undefined) return false;
    var blob = new Blob([raw], { type: "text/plain" });
    window.PCC.nativeFile.save(blob, key + ".txt");
    return true;
  }

  function deleteRecoveryBackup(key) {
    try {
      window.localStorage.removeItem(key);
    } catch (e) {
      console.error("Could not delete recovery backup", e);
    }
  }

  /** Shared commit tail for both importFromFile() and importFromSqliteBackup(): `migrated`
   * still carries any resolved blobs inline (as JSON import always has, and as the SQLite
   * Full Backup restore path re-inlines from its files/ folder before calling this), so
   * each one gets written to IndexedDB and nulled out of the record before it's committed
   * to `data` \u2014 otherwise import would re-inflate localStorage right back to the size
   * problem this whole migration exists to fix. */
  function writeInlineBlobsAndCommit(migrated, callback) {
    var refs = collectBlobRefs(migrated).filter(function (r) {
      return !!r.get();
    });

    // Gate H.3 pre-flight: measure what would be saved (file bytes go to IndexedDB, so they
    // don't count) and refuse BEFORE any blob is written or anything is committed. The
    // engine isn't in the mirror app's bundle, which never imports, so it's optional here.
    var engine = window.PCC.storageAnalyticsEngine;
    if (engine) {
      var inline = refs.map(function (r) {
        return r.get();
      });
      refs.forEach(function (r) {
        r.set(null);
      });
      var fit = engine.checkStorageFit(getOtherStorageChars(), JSON.stringify(migrated).length);
      refs.forEach(function (r, i) {
        r.set(inline[i]);
      });
      if (!fit.fits) {
        callback(new Error(engine.storageFullMessage(fit)));
        return;
      }
    }
    var writes = refs.map(function (r) {
      var val = r.get();
      return window.PCC.blobStore.putBlob(r.id, val).then(function () {
        r.set(null);
      });
    });

    Promise.all(writes)
      .then(function () {
        data = migrated;
        persistToLocalStorage();
        notifyListeners();
        callback(null);
      })
      .catch(function (e) {
        callback(new Error("Import partially failed while saving attached files: " + e.message));
      });
  }

  /** Shared by importFromFile() below and the data mirror's read side
   * (src/js/dataMirror.js, which reads a mirror snapshot as a plain string via
   * Capacitor's Filesystem API — no File object, so no FileReader involved). */
  function importFromJsonString(jsonText, callback) {
    var parsed;
    try {
      parsed = JSON.parse(jsonText);
      if (!parsed || typeof parsed !== "object" || !("schema_version" in parsed)) {
        throw new Error("This doesn't look like a Project Control Center data file.");
      }
    } catch (e) {
      callback(e);
      return;
    }

    var migrated;
    try {
      migrated = migrate(parsed);
    } catch (e) {
      callback(e);
      return;
    }

    writeInlineBlobsAndCommit(migrated, callback);
  }

  /** Callback-based, same public shape as before. Internally: an imported file still
   * carries blobs inline (exportToFile() always embeds them for portability), so
   * writeInlineBlobsAndCommit() writes each one to IndexedDB and nulls it out of the
   * record before committing to `data`. */
  function importFromFile(file, callback) {
    var reader = new FileReader();
    reader.onload = function () {
      importFromJsonString(reader.result, callback);
    };
    reader.onerror = function () {
      callback(new Error("Could not read that file."));
    };
    reader.readAsText(file);
  }

  /** Restore path for the PCC Architecture Upgrade's "Full Backup (SQLite)" feature
   * (src/js/sqliteBackupService.js): `parsedData` is sqliteMigrationEngine.exportToJson()'s
   * output \u2014 the full store.js shape, but with every document/daily-log-photo's
   * `file_data` still null (buildDatabase() never puts binary content in the SQLite
   * database itself \u2014 see that file's own header on why). `filesById` is
   * `{id: data URI string}` for every blob the backup's own files/ folder actually
   * contained (a blob unresolvable at backup time is simply absent here, same tolerance
   * archive.js's own export already has for a missing file). This re-inlines each
   * available file onto its record, then commits through the exact same
   * migrate()-then-write-blobs path importFromFile() uses \u2014 a SQLite Full Backup restore
   * is not a second, less-proven code path, it rejoins the existing one. */
  function importFromSqliteBackup(parsedData, filesById, callback) {
    if (!parsedData || typeof parsedData !== "object" || !("schema_version" in parsedData)) {
      callback(new Error("This doesn't look like a Project Control Center SQLite backup."));
      return;
    }

    var migrated;
    try {
      migrated = migrate(parsedData);
    } catch (e) {
      callback(e);
      return;
    }

    var restoredFileCount = 0;
    collectBlobRefs(migrated).forEach(function (r) {
      if (!r.get() && filesById[r.id]) {
        r.set(filesById[r.id]);
        restoredFileCount++;
      }
    });

    writeInlineBlobsAndCommit(migrated, function (err) {
      callback(err, err ? null : { restoredFileCount: restoredFileCount });
    });
  }

  function resetAll() {
    data = emptyData();
    persistToLocalStorage();
    notifyListeners();
  }

  load();

  window.PCC.store = {
    get: get,
    update: update,
    // Exposed for the "At a Glance" mirror app's read-only shim, which needs the exact
    // same schema migration chain a mirror JSON export goes through here, without pulling
    // in importFromJsonString's blobStore-writing side effect (that function is designed
    // to MOVE blobs out of the JSON into IndexedDB, the opposite of what a stateless
    // read-only viewer wants — it just needs the migrated object with blobs still inline).
    migrate: migrate,
    flushPendingSave: flushPendingSave,
    onChange: onChange,
    onPersisted: onPersisted,
    getLastUsedName: getLastUsedName,
    rememberLastUsedName: rememberLastUsedName,
    exportToFile: exportToFile,
    buildExportJson: buildExportJson,
    migrateLegacyInlineBlobsToIndexedDb: migrateLegacyInlineBlobsToIndexedDb,
    getCorruptionRecovery: getCorruptionRecovery,
    isFromNewerVersion: isFromNewerVersion,
    NEWER_VERSION_MESSAGE: NEWER_VERSION_MESSAGE,
    isBlockedByNewerVersion: isBlockedByNewerVersion,
    getLastSavedSize: getLastSavedSize,
    getOtherStorageChars: getOtherStorageChars,
    exportNewerVersionData: exportNewerVersionData,
    listRecoveryBackups: listRecoveryBackups,
    downloadRecoveryBackup: downloadRecoveryBackup,
    deleteRecoveryBackup: deleteRecoveryBackup,
    importFromFile: importFromFile,
    importFromJsonString: importFromJsonString,
    importFromSqliteBackup: importFromSqliteBackup,
    resetAll: resetAll,
    newProject: newProject,
    PROJECT_STATUSES: PROJECT_STATUSES,
    newCompany: newCompany,
    newClient: newClient,
    newDocument: newDocument,
    DOCUMENT_CATEGORIES: DOCUMENT_CATEGORIES,
    DOCUMENT_STATUSES: DOCUMENT_STATUSES,
    newDailyLog: newDailyLog,
    newDailyLogPhoto: newDailyLogPhoto,
    newRisk: newRisk,
    newMeeting: newMeeting,
    newMeetingAction: newMeetingAction,
    newMeetingRecording: newMeetingRecording,
    RISK_TYPES: RISK_TYPES,
    RISK_STATUSES: RISK_STATUSES,
    RISK_LEVELS: RISK_LEVELS,
    newRfi: newRfi,
    newRfiRevision: newRfiRevision,
    nextRfiNumber: nextRfiNumber,
    RFI_TYPES: RFI_TYPES,
    RFI_STATUSES: RFI_STATUSES,
    RFI_PRIORITIES: RFI_PRIORITIES,
    newChangeOrder: newChangeOrder,
    newChangeOrderRevision: newChangeOrderRevision,
    nextChangeOrderNumber: nextChangeOrderNumber,
    CHANGE_ORDER_STATUSES: CHANGE_ORDER_STATUSES,
    newDecision: newDecision,
    DECISION_STATUSES: DECISION_STATUSES,
    WAITING_ON_PARTIES: WAITING_ON_PARTIES,
    newSchedule: newSchedule,
    newWbsItem: newWbsItem,
    newActivity: newActivity,
    newRelationship: newRelationship,
    newCalendar: newCalendar,
    newScheduleBaseline: newScheduleBaseline,
    newRecoveryAction: newRecoveryAction,
    RECOVERY_ACTION_STATUSES: RECOVERY_ACTION_STATUSES,
    MITIGATION_TYPES: MITIGATION_TYPES,
    newDelayRecord: newDelayRecord,
    DELAY_RECORD_CAUSES: DELAY_RECORD_CAUSES,
    DELAY_RECORD_STATUSES: DELAY_RECORD_STATUSES,
    DELAY_CATEGORIES: DELAY_CATEGORIES,
    DELAY_RESPONSIBILITY_CLASSIFICATIONS: DELAY_RESPONSIBILITY_CLASSIFICATIONS,
    newDelayActivityLink: newDelayActivityLink,
    newSchedulePerformanceSnapshot: newSchedulePerformanceSnapshot,
    newLessonLearned: newLessonLearned,
    LESSON_LEARNED_CATEGORIES: LESSON_LEARNED_CATEGORIES,
    LESSON_LEARNED_IMPACT_TYPES: LESSON_LEARNED_IMPACT_TYPES,
    newKnowledgeBaseArticle: newKnowledgeBaseArticle,
    KNOWLEDGE_BASE_CATEGORIES: KNOWLEDGE_BASE_CATEGORIES,
    newReportTemplate: newReportTemplate,
    REPORT_TEMPLATE_TYPES: REPORT_TEMPLATE_TYPES,
    SCHEDULE_STATUSES: SCHEDULE_STATUSES,
    ACTIVITY_TYPES: ACTIVITY_TYPES,
    ACTIVITY_STATUSES: ACTIVITY_STATUSES,
    RELATIONSHIP_TYPES: RELATIONSHIP_TYPES,
    CALCULATION_MODES: CALCULATION_MODES,
    SCHEDULE_PLATFORMS: SCHEDULE_PLATFORMS,
    SCHEDULE_TYPES: SCHEDULE_TYPES,
    newCostBudgetItem: newCostBudgetItem,
    newCostActual: newCostActual,
    COST_CATEGORIES: COST_CATEGORIES,
    newExecutiveSummary: newExecutiveSummary,
    newWeeklyReview: newWeeklyReview,
    newResource: newResource,
    newResourceAssignment: newResourceAssignment,
    newResourceUnavailability: newResourceUnavailability,
    newPackage: newPackage,
    newCommitment: newCommitment,
    COMMITMENT_TYPES: COMMITMENT_TYPES,
    COMMITMENT_STATUSES: COMMITMENT_STATUSES,
    RESOURCE_TYPES: RESOURCE_TYPES,
    newVendor: newVendor,
    nextVendorCode: nextVendorCode,
    VENDOR_STATUSES: VENDOR_STATUSES,
    newVendorContact: newVendorContact,
    newVendorProjectLink: newVendorProjectLink,
    VENDOR_PROJECT_CONTRACT_STATUSES: VENDOR_PROJECT_CONTRACT_STATUSES,
    newVendorDocument: newVendorDocument,
    VENDOR_DOCUMENT_CATEGORIES: VENDOR_DOCUMENT_CATEGORIES,
    newVendorMeetingLink: newVendorMeetingLink,
    newVendorRfiLink: newVendorRfiLink,
    newVendorRiskLink: newVendorRiskLink,
    newVendorPerformance: newVendorPerformance,
    newVendorNote: newVendorNote,
    newDocumentType: newDocumentType,
    DOCUMENT_TYPE_CRITICALITY_LEVELS: DOCUMENT_TYPE_CRITICALITY_LEVELS,
    newProjectDocumentRequirement: newProjectDocumentRequirement,
    PROJECT_TEMPLATES: PROJECT_TEMPLATES,
  };
})();
