// Gate 4.1 (2026-12-03): saved Excel column mappings. Map a custom template once with
// "Remember this mapping" ticked; the next file with the same headings (case and spaces ignored,
// same order) skips the mapping step, says so on the review screen, and can be re-mapped. Settings
// lists saved mappings with Delete. Real bundled index.html, real upload through the file input.
"use strict";
const fs = require("fs");
const path = require("path");
const assert = require("assert");
const { JSDOM } = require("jsdom");
const FDBFactory = require("fake-indexeddb/lib/FDBFactory");
const { openScheduleMenu } = require("./scheduleMenu");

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

(async () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
  const dom = new JSDOM(html, { url: "http://localhost/", runScripts: "dangerously", resources: "usable", pretendToBeVisual: true });
  dom.window.indexedDB = new FDBFactory();
  dom.window.CompressionStream = CompressionStream;
  dom.window.DecompressionStream = DecompressionStream;
  dom.window.Response = Response;
  const errors = [];
  dom.window.onerror = (m) => errors.push(m);
  await new Promise((resolve) => {
    dom.window.document.addEventListener("DOMContentLoaded", () => resolve());
    if (dom.window.document.readyState !== "loading") resolve();
  });
  await flush();
  const win = dom.window;
  const S = win.PCC.store;
  const outlet = () => win.document.getElementById("page-outlet");
  const btn = (text) => Array.from(outlet().querySelectorAll("button")).find((b) => b.textContent.trim() === text);
  const panel = () => {
    const h = Array.from(win.document.querySelectorAll(".panel h3")).find((x) => x.textContent === "Import Schedule");
    return h ? h.closest(".panel") : null;
  };
  const setSelect = (el, value) => {
    Object.getOwnPropertyDescriptor(win.HTMLSelectElement.prototype, "value").set.call(el, value);
    el.dispatchEvent(new win.Event("change", { bubbles: true }));
  };
  // A plain copy: arrays from the page's own realm fail deepStrictEqual against Node arrays.
  const saved = () => JSON.parse(JSON.stringify(S.get().settings.import_column_mappings || []));
  const onMappingStep = () => outlet().textContent.includes("MAPS TO PCC FIELD");

  async function openImport() {
    win.PCC.router.go("schedule");
    await flush();
    await openScheduleMenu(win, "Import Schedule");
    btn("Import Schedule").click();
    await flush();
  }
  async function upload(headers, rows, name) {
    const sheet = win.XLSX.utils.aoa_to_sheet([headers].concat(rows));
    const wb = win.XLSX.utils.book_new();
    win.XLSX.utils.book_append_sheet(wb, sheet, "Sheet1");
    const buf = win.XLSX.write(wb, { bookType: "xlsx", type: "array" });
    const input = outlet().querySelector('input[type="file"]');
    Object.defineProperty(input, "files", { value: [new win.File([buf], name, { type: "application/octet-stream" })], configurable: true });
    input.dispatchEvent(new win.Event("change", { bubbles: true }));
    for (let i = 0; i < 50 && !onMappingStep() && !outlet().textContent.includes("Parsed "); i++) await sleep(10);
    await flush();
  }

  S.update((d) => d.projects.push(S.newProject({ name: "Template Project", status: "on_track" })));
  win.PCC.projectContext.set(S.get().projects[0].id);
  const HEADERS = ["Item Ref", "Item Title", "Kickoff"];
  const ROWS = [["A010", "Excavation", "2026-03-01"], ["A020", "Piling", "2026-03-10"]];

  await check("a fresh install has no saved mappings and Settings says so", async () => {
    assert.deepStrictEqual(saved(), []);
    win.PCC.router.go("settings");
    await flush();
    assert.ok(outlet().textContent.includes("Saved import mappings") && outlet().textContent.includes("None yet."));
  });

  await openImport();
  await upload(HEADERS, ROWS, "template-week1.xlsx");
  await check("custom headings open the mapping step with a 'Remember this mapping' tick, off by default", () => {
    assert.ok(onMappingStep(), outlet().textContent.slice(0, 200));
    const tick = Array.from(panel().querySelectorAll("label")).find((l) => l.textContent.includes("Remember this mapping"));
    assert.ok(tick, "no Remember tick");
    assert.strictEqual(tick.querySelector("input").checked, false);
  });

  await check("mapping with the tick on saves it (headings, mapping per column, signature)", async () => {
    const sels = Array.from(panel().querySelectorAll("select"));
    setSelect(sels[0], "external_id");
    setSelect(sels[1], "name");
    setSelect(sels[2], "planned_start");
    await flush();
    Array.from(panel().querySelectorAll("label")).find((l) => l.textContent.includes("Remember this mapping")).querySelector("input").click();
    await flush();
    btn("Continue").click();
    await flush();
    assert.ok(outlet().textContent.includes("2 activities will be imported"));
    assert.strictEqual(saved().length, 1);
    assert.deepStrictEqual(saved()[0].headers, HEADERS);
    assert.deepStrictEqual(saved()[0].mapping, ["external_id", "name", "planned_start"]);
    assert.ok(!outlet().textContent.includes("Columns matched with your saved mapping"), "first time is a manual mapping, not a saved one");
  });

  await openImport();
  await upload([" item ref ", "ITEM TITLE", "Kickoff"], [["B010", "Raft", "2026-04-01"]], "template-week2.xlsx");
  await check("the same headings next time (case and spaces ignored) skip the mapping step and say a saved mapping was used", () => {
    assert.ok(!onMappingStep(), "mapping step shown again");
    const t = outlet().textContent;
    assert.ok(t.includes("Columns matched with your saved mapping"), t.slice(0, 300));
    assert.ok(t.includes("Item Ref → Activity ID") || t.includes("item ref → Activity ID"), "mapping not shown: " + t.slice(0, 400));
    assert.ok(t.includes("1 activity will be imported"));
  });

  await check("'Change column mapping' goes back to the mapping step, pre-filled with the saved mapping", async () => {
    btn("Change column mapping").click();
    await flush();
    assert.ok(onMappingStep());
    const sels = Array.from(panel().querySelectorAll("select"));
    assert.deepStrictEqual(sels.map((s) => s.value), ["external_id", "name", "planned_start"]);
  });

  await check("the imported activities carry the saved mapping's fields", async () => {
    btn("Continue").click();
    await flush();
    Array.from(outlet().querySelectorAll("button")).find((b) => b.textContent.startsWith("Confirm Import")).click();
    for (let i = 0; i < 150 && !S.get().activities.some((a) => a.external_id === "B010"); i++) await sleep(20);
    const a = S.get().activities.find((x) => x.external_id === "B010");
    assert.ok(a, "B010 not imported");
    assert.strictEqual(a.name, "Raft");
    assert.strictEqual(a.planned_start, "2026-04-01");
  });

  await openImport();
  await upload(["Item Title", "Item Ref", "Kickoff"], [["Raft", "B010", "2026-04-01"]], "reordered.xlsx");
  await check("the same headings in a different order are a different template: mapping step as before", () => {
    assert.ok(onMappingStep());
  });

  await check("mapping without the tick saves nothing", async () => {
    const sels = Array.from(panel().querySelectorAll("select"));
    setSelect(sels[0], "name");
    setSelect(sels[1], "external_id");
    await flush();
    btn("Continue").click();
    await flush();
    assert.strictEqual(saved().length, 1);
  });

  await check("saving again for the same headings replaces the old entry", async () => {
    await openImport();
    await upload(HEADERS, ROWS, "template-week3.xlsx");
    btn("Change column mapping").click();
    await flush();
    setSelect(Array.from(panel().querySelectorAll("select"))[2], "");
    await flush();
    Array.from(panel().querySelectorAll("label")).find((l) => l.textContent.includes("Remember this mapping")).querySelector("input").click();
    await flush();
    btn("Continue").click();
    await flush();
    assert.strictEqual(saved().length, 1);
    assert.deepStrictEqual(saved()[0].mapping, ["external_id", "name", ""]);
  });

  await check("Settings lists the saved mapping with its headings and date, and Delete removes it", async () => {
    win.PCC.router.go("settings");
    await flush();
    const item = outlet().querySelector(".saved-mappings li");
    assert.ok(item && item.textContent.includes("Item Ref, Item Title, Kickoff") && item.textContent.includes("3 columns"), item && item.textContent);
    assert.ok(item.textContent.includes("saved " + win.PCC.dates.formatDate(saved()[0].saved_at)));
    item.querySelector("button").click();
    await flush();
    assert.deepStrictEqual(saved(), []);
    assert.ok(outlet().textContent.includes("None yet."));
  });

  await check("after Delete, the same headings open the mapping step again", async () => {
    await openImport();
    await upload(HEADERS, ROWS, "template-week4.xlsx");
    assert.ok(onMappingStep());
  });

  await check("headings PCC already recognises never use a saved mapping (no behaviour change)", async () => {
    await openImport();
    await upload(["Activity ID", "Activity Name"], [["C010", "Lift"]], "standard.xlsx");
    assert.ok(!onMappingStep() && !outlet().textContent.includes("Columns matched with your saved mapping"));
  });

  await check("no errors thrown", () => assert.deepStrictEqual(errors, []));
  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed > 0 ? 1 : 0);
})();
