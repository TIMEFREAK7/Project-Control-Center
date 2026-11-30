// Gate 7.5e (2026-11-30): the Documents and system page pass (Documents, Document Types,
// Document Control Dashboard, Storage Management, Daily Log, Lessons Learned, Knowledge Base,
// Reports, Settings, Companies & Clients). Rows keep one visible action plus "⋯"; no sentence
// or explainer panel under a title; sentence-case labels; figures out of the code font; flat
// sections; empty states offer their action; dates in the app's format.
"use strict";
const fs = require("fs");
const path = require("path");
const assert = require("assert");
const { JSDOM } = require("jsdom");
const FDBFactory = require("fake-indexeddb/lib/FDBFactory");

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function flush() {
  for (let i = 0; i < 10; i++) await sleep(0);
}
let passed = 0;
let failed = 0;
async function check(label, fn) {
  try {
    await fn();
    passed++;
    console.log("PASS:", label);
  } catch (e) {
    failed++;
    console.log("FAIL:", label, "\n     ", e.message);
  }
}
const ACRONYMS = new Set(["BOQ", "ITP", "RFI", "AI"]);
const shouty = (t) => t.split(/[^A-Za-z]+/).some((w) => w.length >= 3 && w === w.toUpperCase() && /[A-Z]/.test(w) && !ACRONYMS.has(w));

(async () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
  const dom = new JSDOM(html, { url: "http://localhost/", runScripts: "dangerously", resources: "usable", pretendToBeVisual: true });
  dom.window.indexedDB = new FDBFactory();
  const errors = [];
  dom.window.onerror = (m) => errors.push(m);
  await new Promise((resolve) => {
    dom.window.document.addEventListener("DOMContentLoaded", () => resolve());
    if (dom.window.document.readyState !== "loading") resolve();
  });
  await flush();
  const win = dom.window;
  const doc = win.document;
  const S = win.PCC.store;
  const outlet = () => doc.getElementById("page-outlet");
  const go = async (route) => { win.PCC.router.go(route); await flush(); };
  const btn = (text, root) => Array.from((root || outlet()).querySelectorAll("button")).find((b) => b.textContent.trim() === text);
  // Under the page title there is no sentence and no boxed explainer paragraph.
  const noSubtitle = () => {
    const h = outlet().querySelector("h2");
    const next = h && h.nextElementSibling;
    if (!next) return true;
    if (next.tagName === "P") return false;
    return !(next.classList.contains("panel") && next.children.length === 1 && next.children[0].tagName === "P");
  };
  const ROUTES = ["documents", "documentTypes", "documentControlDashboard", "storageManagement", "dailylog", "lessonsLearned", "knowledgeBase", "reports", "settings", "organizations"];

  // ---- no projects at all ----
  await check("Reports with no project: an empty state with Go to Portfolio", async () => {
    await go("reports");
    const es = outlet().querySelector(".empty-state");
    assert.ok(es && btn("Go to Portfolio", es), "got: " + (es && es.textContent));
  });

  // ---- empty states (one project, nothing else) ----
  // A fresh store seeds a starter list of document types; clear it to see that page's empty state.
  S.update((d) => {
    d.projects.push(S.newProject({ name: "Empty Co", status: "on_track" }));
    d.document_types = [];
  });
  await flush();
  const EMPTY = [
    ["documents", "+ Add Document"],
    ["documentTypes", "+ Add Document Type"],
    ["documentControlDashboard", "Go to Portfolio"],
    ["dailylog", "+ Add Daily Log"],
    ["lessonsLearned", "+ Add Lesson Learned"],
    ["knowledgeBase", "+ Add Article"],
    ["organizations", "+ Add Company"],
  ];
  for (const [route, label] of EMPTY) {
    await check(route + " empty: the empty state offers " + label + ", with no 'Click …' line", async () => {
      await go(route);
      const es = outlet().querySelector(".empty-state");
      assert.ok(es && btn(label, es), "got: " + (es && es.textContent));
      assert.ok(es.textContent.indexOf("Click") === -1, "instruction left: " + es.textContent);
    });
  }
  await check("Documents empty: no loose primary button beside the empty state", async () => {
    await go("documents");
    assert.deepStrictEqual(Array.from(outlet().querySelectorAll(".btn--primary")).map((b) => b.textContent.trim()), []);
  });

  // ---- seed ----
  S.update((d) => {
    const p = d.projects[0];
    p.name = "Pune Tower";
    const m = S.newMeeting({ project_id: p.id, title: "Kick-off", meeting_date: "2026-01-03" });
    d.meetings.push(m);
    const t = S.newDocumentType({ name: "Bill of Quantities", code: "BOQ", category: "Commercial" });
    d.document_types.push(t);
    d.project_document_requirements.push(S.newProjectDocumentRequirement({ project_id: p.id, document_type_id: t.id, planned_submission_date: "2020-01-01" }));
    d.daily_logs.push(S.newDailyLog({ project_id: p.id, log_date: "2026-01-04", weather: "Sunny", activities: "Pour slab" }));
    d.lessons_learned.push(S.newLessonLearned({ project_id: p.id, title: "Order rebar early", category: "procurement_vendor", impact_type: "negative", date_identified: "2026-01-05", source_meeting_id: m.id }));
    d.knowledge_base_articles.push(S.newKnowledgeBaseArticle({ title: "Pour checklist", category: "checklist_template", body: "Check forms", filename: "list.pdf", file_size: 2000 }));
    const c = S.newCompany({ name: "Acme Group" });
    d.companies.push(c);
    d.clients.push(S.newClient({ company_id: c.id, name: "Acme Retail" }));
    d.documents.push(S.newDocument({ project_id: p.id, filename: "boq-rev0.xlsx", category: "other", status: "draft", uploaded_at: "2026-01-06T10:00:00Z", document_group_id: "g1", revision_number: 0 }));
  });
  await flush();

  const ROWS = [
    ["dailylog", ".project-card", ["Edit", "Clone", "Delete"]],
    ["lessonsLearned", ".project-card", ["Edit", "Clone", "Delete"]],
    ["knowledgeBase", ".project-card", ["Edit", "Delete"]],
    ["documentTypes", ".detail-card", ["Edit", "Delete"]],
  ];
  for (const [route, sel, items] of ROWS) {
    await check(route + ": rows have no loose Edit/Clone/Delete; ⋯ holds them", async () => {
      await go(route);
      const row = outlet().querySelector(sel);
      assert.ok(row, "no row");
      const loose = Array.from(row.querySelectorAll(".btn")).map((b) => b.textContent.trim()).filter((x) => x === "Edit" || x === "Clone" || x === "Delete");
      assert.deepStrictEqual(loose, []);
      row.querySelector('[aria-label="More actions"]').click();
      await flush();
      assert.deepStrictEqual(Array.from(row.querySelectorAll(".card-menu__item")).map((b) => b.textContent.trim()), items);
    });
  }

  await check("Companies & Clients: company and client cards keep one visible action; Edit/Archive sit in ⋯", async () => {
    await go("organizations");
    const card = outlet().querySelector(".panel:not(.empty-state)");
    const loose = Array.from(card.querySelectorAll(".btn")).map((b) => b.textContent.trim()).filter((x) => x === "Edit" || x === "Archive");
    assert.deepStrictEqual(loose, []);
    card.querySelector('[aria-label="More actions"]').click();
    await flush();
    assert.deepStrictEqual(Array.from(card.querySelectorAll(".card-menu__item")).map((b) => b.textContent.trim()), ["Edit", "Archive"]);
  });

  for (const route of ROUTES) {
    await check(route + ": no sentence or explainer panel under the title", async () => {
      await go(route);
      assert.ok(noSubtitle(), "subtitle still there: " + (outlet().querySelector("h2").nextElementSibling || {}).textContent);
    });
  }

  await check("Document Control Dashboard: sentence-case figures not in the code font, flat sections", async () => {
    await go("documentControlDashboard");
    const labels = Array.from(outlet().querySelectorAll(".kpi-card__label")).map((e) => e.textContent);
    assert.ok(labels.length === 4, "labels: " + labels);
    assert.deepStrictEqual(labels.filter(shouty), []);
    assert.strictEqual(outlet().querySelectorAll(".kpi-card__value.mono").length, 0, "figures still mono");
    const boxed = Array.from(outlet().querySelectorAll(".panel")).filter((p) => !p.classList.contains("panel--flat") && !p.classList.contains("empty-state"));
    assert.strictEqual(boxed.length, 0, boxed.length + " boxed sections");
  });

  await check("Storage Management: sentence-case figure strip, no boxed tiles or sections", async () => {
    await go("storageManagement");
    assert.deepStrictEqual(Array.from(outlet().querySelectorAll(".kpi-card__label")).map((e) => e.textContent).filter((t) => /\b[A-Z][a-z]+ [A-Z]/.test(t)), []);
    const boxed = Array.from(outlet().querySelectorAll(".panel")).filter((p) => !p.classList.contains("panel--flat"));
    assert.strictEqual(boxed.length, 0, boxed.map((p) => (p.querySelector("h3") || p).textContent.slice(0, 30)).join(" | "));
  });

  const DETAILS = [
    ["dailylog", ["2026-01-04"]],
    ["lessonsLearned", ["2026-01-05", "2026-01-03"]],
    ["knowledgeBase", []],
  ];
  for (const [route, isoDates] of DETAILS) {
    await check(route + " details: sentence-case labels" + (isoDates.length ? ", dates in the app's format" : ""), async () => {
      await go(route);
      btn("Details").click();
      await flush();
      const labels = Array.from(outlet().querySelectorAll(".detail-item__label, .attention-item__meta, .project-card__meta")).map((e) => e.textContent);
      assert.deepStrictEqual(labels.filter(shouty), []);
      const text = outlet().textContent;
      isoDates.forEach((iso) => assert.ok(text.indexOf(iso) === -1, "raw ISO date " + iso));
    });
  }

  await check("Documents preview: sentence-case labels", async () => {
    await go("documents");
    const labels = Array.from(outlet().querySelectorAll(".doc-register-preview .detail-item__label, .doc-register-preview label")).map((e) => e.textContent);
    assert.ok(labels.length > 0, "no preview labels");
    assert.deepStrictEqual(labels.filter(shouty), []);
  });

  await check("Settings: today's date in the app's format; sentence-case section headings", async () => {
    await go("settings");
    const line = Array.from(outlet().querySelectorAll("p")).find((p) => p.textContent.indexOf("Today:") === 0);
    assert.ok(line, "no Today line");
    assert.ok(!/\d{4}-\d\d-\d\d/.test(line.textContent), "raw ISO date: " + line.textContent);
    assert.ok(line.textContent.indexOf(win.PCC.dates.formatDate(win.PCC.dates.localIsoDate())) !== -1, line.textContent);
    const titleCase = Array.from(outlet().querySelectorAll("h3")).map((h) => h.textContent).filter((t) => /^[A-Z][a-z]+ (& )?[A-Z][a-z]/.test(t));
    assert.deepStrictEqual(titleCase, []);
  });

  await check("no 'word(s)' text left in the ten pages' source", () => {
    const dir = path.join(__dirname, "..", "react", "src", "pages");
    const bad = [];
    for (const f of ["Documents.tsx", "DocumentTypes.tsx", "DocumentControlDashboard.tsx", "StorageManagement.tsx", "DailyLog.tsx", "LessonsLearned.tsx", "KnowledgeBase.tsx", "Reports.tsx", "Settings.tsx", "Organizations.tsx"]) {
      fs.readFileSync(path.join(dir, f), "utf8").split("\n").forEach((l, i) => {
        if (!/^\s*(\/\/|\*)/.test(l) && /[a-z]\((s|ies)\)/.test(l)) bad.push(f + ":" + (i + 1));
      });
    }
    assert.deepStrictEqual(bad, []);
  });

  await check("no uncaught errors", () => {
    assert.deepStrictEqual(errors, []);
  });

  console.log("\n" + passed + " passed, " + failed + " failed");
  process.exit(failed ? 1 : 0);
})();
