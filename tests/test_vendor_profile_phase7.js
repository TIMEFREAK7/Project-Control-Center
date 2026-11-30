// Gate 7.5f (2026-11-30): the Vendor Profile page pass. Rows with more than one action keep
// one visible button plus "⋯" (Projects, Contacts, Performance: Edit / Remove; Documents:
// View visible, New Revision / Delete in "⋯"); sentence-case labels (Overview's were forced to
// capitals in code); dates in the app's format; empty tabs offer their action; real plurals;
// Overview and the tab summaries are flat.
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
const ACRONYMS = new Set(["GST", "PAN", "RFI", "RFIS", "TQ", "BOQ", "ISO", "MTC"]);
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
  const btn = (text, root) => Array.from((root || outlet()).querySelectorAll("button")).find((b) => b.textContent.trim() === text);
  const open = async (vendorId, tab) => {
    win.PCC.vendors.openProfile(vendorId, tab);
    win.PCC.router.go("vendors");
    await flush();
  };

  // ---- an empty vendor: every tab's empty state offers its action ----
  let emptyId, fullId;
  S.update((d) => {
    d.projects.push(S.newProject({ name: "Pune Tower", status: "on_track" }));
    const v = S.newVendor({ vendor_code: "V-9", vendor_name: "Blank Supplies", status: "active" });
    d.vendors.push(v);
    emptyId = v.id;
  });
  await flush();
  const EMPTY = [
    ["projects", "+ Link Project"],
    ["contacts", "+ Add Contact"],
    ["documents", "+ Upload Document"],
    ["meetings", "+ Link Existing Meeting"],
    ["rfis", "+ Link Existing RFI / TQ"],
    ["risks", "+ Link Existing Risk"],
    ["performance", "+ Add Review"],
    ["lookahead", "Go to Portfolio"],
    ["activities", "Go to Schedule"],
  ];
  for (const [tab, label] of EMPTY) {
    await check("empty " + tab + " tab: the empty state offers " + label, async () => {
      await open(emptyId, tab);
      const es = outlet().querySelector(".empty-state");
      assert.ok(es && btn(label, es), "got: " + (es && es.textContent));
    });
  }

  // ---- a full vendor ----
  S.update((d) => {
    const p = d.projects[0];
    const s = S.newSchedule({ project_id: p.id, name: "Rev 0" });
    d.schedules.push(s);
    const v = S.newVendor({ vendor_code: "V-1", vendor_name: "Apex Steel", company_name: "Apex Steel Pvt Ltd", gst_number: "27ABCDE1234F1Z5", status: "active", next_follow_up_date: "2026-12-07" });
    d.vendors.push(v);
    fullId = v.id;
    d.vendor_project_links.push(S.newVendorProjectLink({ vendor_id: v.id, project_id: p.id, role: "Fabricator", contract_status: "active" }));
    d.vendor_contacts.push(S.newVendorContact({ vendor_id: v.id, name: "R. Kulkarni", designation: "PM", is_primary: true }));
    d.vendor_documents.push(S.newVendorDocument({ vendor_id: v.id, filename: "iso-cert.pdf", category: "other", custom_category_label: "ISO certificate", document_group_id: "vg1", revision_number: 0, upload_date: "2026-11-02T09:00:00Z", expiry_date: "2026-11-10" }));
    const m = S.newMeeting({ project_id: p.id, title: "Steel coordination", meeting_date: "2026-11-05" });
    d.meetings.push(m);
    d.vendor_meeting_links.push(S.newVendorMeetingLink({ vendor_id: v.id, meeting_id: m.id }));
    d.vendor_performance.push(S.newVendorPerformance({ vendor_id: v.id, project_id: p.id, quality_rating: 4, delivery_rating: 3, communication_rating: 4, safety_rating: 5, review_date: "2026-11-12", reviewed_by: "Site PM" }));
    const t = S.newDocumentType({ name: "Mill test certificate", code: "MTC" });
    d.document_types.push(t);
    d.project_document_requirements.push(S.newProjectDocumentRequirement({ project_id: p.id, document_type_id: t.id, vendor_id: v.id, planned_submission_date: "2026-12-01" }));
    d.activities.push(S.newActivity({ project_id: p.id, schedule_id: s.id, name: "Erect steel", activity_type: "task", duration: 10, planned_start: "2026-12-03", planned_finish: "2026-12-16", vendor_id: v.id }));
  });
  await flush();

  const ROWS = [
    ["projects", [], ["Edit", "Remove"]],
    ["contacts", [], ["Edit", "Remove"]],
    ["performance", [], ["Edit", "Remove"]],
    ["documents", ["View / Download"], ["New Revision", "Delete"]],
  ];
  for (const [tab, visible, menu] of ROWS) {
    await check(tab + " tab: one visible action per row, the rest in ⋯", async () => {
      await open(fullId, tab);
      const row = outlet().querySelector(".project-card");
      assert.ok(row, "no row");
      const loose = Array.from(row.querySelectorAll(".btn")).map((b) => b.textContent.trim());
      assert.deepStrictEqual(loose, visible);
      row.querySelector('[aria-label="More actions"]').click();
      await flush();
      assert.deepStrictEqual(Array.from(row.querySelectorAll(".card-menu__item")).map((b) => b.textContent.trim()), menu);
    });
  }

  await check("Overview: sentence-case labels, flat section, follow-up date in the app's format", async () => {
    await open(fullId, "overview");
    const labels = Array.from(outlet().querySelectorAll("p.text-secondary")).map((e) => e.textContent);
    assert.ok(labels.indexOf("Vendor code") !== -1, "labels: " + labels.slice(0, 5));
    assert.deepStrictEqual(labels.filter(shouty), []);
    assert.ok(outlet().textContent.indexOf("2026-12-07") === -1, "raw ISO follow-up date");
    assert.ok(outlet().textContent.indexOf(win.PCC.dates.formatDate("2026-12-07")) !== -1);
    const boxed = Array.from(outlet().querySelectorAll(".panel")).filter((p) => !p.classList.contains("panel--flat"));
    assert.strictEqual(boxed.length, 0, "Overview still boxed");
  });

  const DATES = [
    ["documents", ["2026-11-02", "2026-11-10"], "(expired)"],
    ["meetings", ["2026-11-05"], null],
    ["performance", ["2026-11-12"], "1 review"],
    ["lookahead", ["2026-12-01"], "across 1 project"],
    ["activities", ["2026-12-03"], "1 activity assigned across 1 project"],
  ];
  for (const [tab, isos, phrase] of DATES) {
    await check(tab + " tab: dates in the app's format, no capitals" + (phrase ? ", reads '" + phrase + "'" : ""), async () => {
      await open(fullId, tab);
      const text = outlet().textContent;
      isos.forEach((iso) => assert.ok(text.indexOf(iso) === -1, "raw ISO " + iso));
      if (phrase) assert.ok(text.indexOf(phrase) !== -1, "missing '" + phrase + "' in: " + text.slice(0, 300));
      assert.ok(text.indexOf("(s)") === -1, "word(s) left");
      const caps = Array.from(outlet().querySelectorAll("p, strong, span")).filter((e) => e.children.length === 0).map((e) => e.textContent).filter(shouty);
      assert.deepStrictEqual(caps, []);
    });
  }

  await check("no 'word(s)' or forced capitals left in Vendors.tsx", () => {
    const src = fs.readFileSync(path.join(__dirname, "..", "react", "src", "pages", "Vendors.tsx"), "utf8");
    const bad = [];
    src.split("\n").forEach((l, i) => {
      if (!/^\s*(\/\/|\*)/.test(l) && (/[a-z]\((s|ies)\)/.test(l) || /toUpperCase\(\)/.test(l))) bad.push(i + 1);
    });
    assert.deepStrictEqual(bad, []);
  });

  await check("no uncaught errors", () => {
    assert.deepStrictEqual(errors, []);
  });

  console.log("\n" + passed + " passed, " + failed + " failed");
  process.exit(failed ? 1 : 0);
})();
