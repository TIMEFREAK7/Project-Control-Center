// Gate 7.7 (2026-12-03): printed reports. Four outputs (Project status, Portfolio summary,
// Project Snapshot, Management Pack) open with a title block (what it is, its subject, dates in
// the app's format); every sheet carries "Page n of m"; paper is light whatever the screen theme;
// long tables run on with their header row; figures are right-aligned; money is never one sum
// across currencies. Print layout itself is checked by printing to PDF in Chromium (the gate's
// before/after sheets); this file checks the rules that make it.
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
const setSelect = (win, select, value) => {
  Object.getOwnPropertyDescriptor(win.HTMLSelectElement.prototype, "value").set.call(select, value);
  select.dispatchEvent(new win.Event("change", { bubbles: true }));
};

(async () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
  // The print rules as built into index.html (styles.css is inlined there).
  const printBlock = (html.match(/@media print \{[\s\S]*?\n\}/g) || []).join("\n");

  await check("every printed sheet carries 'Page n of m' (an @page bottom-right box)", () => {
    assert.ok(/@bottom-right\s*\{[^}]*content:\s*"Page " counter\(page\) " of " counter\(pages\)/.test(html), "no page counter in the built CSS");
  });
  await check("print hides the page's own screen heading and drops the full-height body (no blank last sheet)", () => {
    assert.ok(/#page-outlet h2\.focus-mode-hide\s*\{\s*display:\s*none/.test(printBlock), "screen heading still prints");
    assert.ok(/html,\s*body\s*\{\s*height:\s*auto/.test(printBlock), "body keeps its screen height in print");
    assert.ok(/min-height:\s*0 !important/.test(printBlock), "shell keeps min-height: 100vh in print");
  });
  await check("long tables: header row repeats, rows never split, sections no longer jump whole to the next sheet", () => {
    assert.ok(/\.report-doc thead\s*\{[^}]*display:\s*table-header-group/.test(printBlock));
    assert.ok(/\.report-doc tr\s*\{[^}]*break-inside:\s*avoid/.test(printBlock));
    assert.ok(!/\.report-doc__section\s*\{[^}]*break-inside:\s*avoid/.test(printBlock), "sections still break-inside: avoid");
  });
  await check("paper colours come from the light tokens, not a blanket black-on-white override", () => {
    assert.ok(!/color:\s*#000 !important/.test(printBlock), "old #000 override still there");
    assert.ok(!/\.report-doc \*\s*\{/.test(printBlock), "old .report-doc * override still there");
  });
  await check("reportsService sets no literal pixel font sizes inline", () => {
    const src = fs.readFileSync(path.join(__dirname, "..", "react", "src", "services", "reportsService.ts"), "utf8");
    assert.ok(!/fontSize\s*=\s*["']\d|font-size:\s*\d/.test(src), "literal font size in reportsService.ts");
  });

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
  const todayShown = () => win.PCC.dates.formatDate(win.PCC.dates.localIsoDate(new Date()));

  let riverside;
  S.update((d) => {
    d.settings.theme = "dark";
    riverside = S.newProject({ name: "Riverside Tower", client: "Riverside Developers", currency: "INR", contract_value: 4200000, status: "on_track", start_date: "2026-03-01", finish_date: "2027-09-30" });
    d.projects.push(riverside);
    d.projects.push(S.newProject({ name: "Harbour Hub", currency: "USD", contract_value: 1850000, status: "at_risk" }));
    d.change_orders.push(S.newChangeOrder({ project_id: riverside.id, number: "CO-001", title: "Extra waterproofing", cost_impact_amount: 185000, schedule_impact_days: 6, status: "approved" }));
    const s = S.newSchedule({ project_id: riverside.id, name: "Rev 2", status: "active", data_date: "2026-11-20" });
    d.schedules.push(s);
    d.activities.push(S.newActivity({ project_id: riverside.id, schedule_id: s.id, name: "Piling", activity_type: "task", duration: 10, planned_start: "2026-11-01", planned_finish: "2026-11-14" }));
    // Finish before start (a bad import): used to give the S-curve a negative weight.
    d.activities.push(S.newActivity({ project_id: riverside.id, schedule_id: s.id, name: "Handover", activity_type: "milestone", duration: 0, planned_start: "2026-11-08", planned_finish: "2026-05-15" }));
  });
  win.PCC.layout.refreshTitleBlock();
  await flush();

  await check("printing from dark mode prints light (beforeprint), and the screen goes back to dark after", () => {
    assert.strictEqual(doc.documentElement.getAttribute("data-theme"), "dark");
    win.dispatchEvent(new win.Event("beforeprint"));
    assert.strictEqual(doc.documentElement.getAttribute("data-theme"), "light");
    win.dispatchEvent(new win.Event("afterprint"));
    assert.strictEqual(doc.documentElement.getAttribute("data-theme"), "dark");
  });

  win.PCC.projectContext.set(riverside.id);
  await go("reports");
  await check("Project status report opens with a title block: kind, project, client, generated date in the app's format", () => {
    const tb = outlet().querySelector(".report-doc .report-doc__titleblock");
    assert.ok(tb, "no title block");
    assert.strictEqual(tb.querySelector(".report-doc__kind").textContent, "Project status report");
    assert.strictEqual(tb.querySelector("h2").textContent, "Riverside Tower");
    const meta = tb.querySelector(".report-doc__meta").textContent;
    assert.ok(meta.includes("Riverside Developers") && meta.includes("Generated " + todayShown()), "meta: " + meta);
  });
  await check("dates inside report tables are in the app's format, not YYYY-MM-DD", () => {
    const row = Array.from(outlet().querySelectorAll(".report-doc tr")).find((tr) => tr.textContent.startsWith("Finish Date"));
    assert.strictEqual(row.querySelectorAll("td")[1].textContent, win.PCC.dates.formatDate("2027-09-30"));
    assert.ok(!/\b20\d\d-\d\d-\d\d\b/.test(outlet().querySelector(".report-doc").textContent), "an ISO date is still shown");
  });
  await check("figure columns are right-aligned (.num); text columns are not", () => {
    const co = Array.from(outlet().querySelectorAll(".report-doc table")).find((t) => t.textContent.includes("CO-001"));
    assert.ok(co, "change order table missing");
    const heads = Array.from(co.querySelectorAll("th")).map((th) => th.textContent + ":" + th.classList.contains("num"));
    assert.deepStrictEqual(heads, ["Number:false", "Title:false", "Status:false", "Cost Impact:true", "Schedule Impact:true"]);
    assert.ok(co.querySelector("tbody td:nth-child(4)").classList.contains("num"));
  });

  const typeSelect = Array.from(outlet().querySelectorAll("select")).find((s) => Array.from(s.options).some((o) => o.textContent === "Portfolio Summary Report"));
  setSelect(win, typeSelect, Array.from(typeSelect.options).find((o) => o.textContent === "Portfolio Summary Report").value);
  await flush();
  await check("Portfolio summary has a title block and shows contract value per currency, never one sum", () => {
    const tb = outlet().querySelector(".report-doc .report-doc__titleblock");
    assert.ok(tb && tb.querySelector(".report-doc__kind").textContent === "Portfolio summary report");
    const row = Array.from(outlet().querySelectorAll(".report-doc tr")).find((tr) => tr.textContent.includes("Total Contract Value"));
    const cell = row.querySelectorAll("td")[1].textContent;
    assert.ok(cell.includes("INR ") && cell.includes("USD ") && cell.includes(" · "), "got: " + cell);
    assert.ok(!cell.includes((4200000 + 1850000).toLocaleString()), "summed across currencies: " + cell);
  });

  await go("executiveCenter");
  const tab = Array.from(outlet().querySelectorAll(".tab-btn")).find((b) => b.textContent === "Snapshot & Management Pack");
  tab.click();
  await flush();
  await check("Project Snapshot opens with a title block: data date and generated date in the app's format", () => {
    const tb = outlet().querySelector(".snapshot-doc .report-doc__titleblock");
    assert.ok(tb, "no title block");
    assert.strictEqual(tb.querySelector(".report-doc__kind").textContent, "Project snapshot");
    const meta = tb.querySelector(".report-doc__meta").textContent;
    assert.ok(meta.includes("Data date " + win.PCC.dates.formatDate("2026-11-20")) && meta.includes("Generated " + todayShown()), "meta: " + meta);
  });
  await check("Snapshot KPI figures are right-aligned", () => {
    const kpi = Array.from(outlet().querySelectorAll(".snapshot-doc table")).find((t) => t.textContent.includes("Critical Activities"));
    assert.ok(kpi.querySelector("th:nth-child(2)").classList.contains("num"));
  });

  const mode = outlet().querySelector('select[aria-label="Report mode"]');
  setSelect(win, mode, "pack");
  await flush();
  const cover = Array.from(outlet().querySelectorAll("label")).find((l) => l.textContent.trim() === "Cover Page");
  cover.querySelector("input").click();
  await flush();
  await check("Management Pack without its cover still opens with a title block", () => {
    const pack = outlet().querySelector(".report-doc:not(.snapshot-doc)");
    const tb = pack.querySelector(":scope > .report-doc__titleblock");
    assert.ok(tb, "no title block when the cover is off");
    assert.strictEqual(tb.querySelector(".report-doc__kind").textContent, "Management pack");
  });

  await check("Pack dates (status date) are in the app's format", () => {
    const row = Array.from(outlet().querySelectorAll(".report-doc tr")).find((tr) => tr.textContent.startsWith("Status Date"));
    assert.strictEqual(row.querySelectorAll("td")[1].textContent, win.PCC.dates.formatDate("2026-11-20"));
  });
  await check("S-curve leaves out an activity that finishes before it starts, and its grid uses a real token", () => {
    const section = Array.from(outlet().querySelectorAll(".report-doc__section")).find((s) => s.querySelector("h3") && s.querySelector("h3").textContent.startsWith("Progress Summary"));
    assert.ok(section, "S-curve section missing");
    assert.ok(/across 1 dated activity/.test(section.textContent), "caption: " + section.textContent.slice(0, 160));
    assert.ok(!section.innerHTML.includes("--grid-line"), "grid still uses the undefined --grid-line");
  });

  await check("no errors thrown", () => assert.deepStrictEqual(errors, []));
  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed > 0 ? 1 : 0);
})();
