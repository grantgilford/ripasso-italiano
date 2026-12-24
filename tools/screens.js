#!/usr/bin/env node
/*
  Pictures of a unit's exercises, for looking at how they read and fit on a phone.
  Usage: node tools/screens.js u01 [u02 …] [--ids a,b] [--boxes 0,1,3] [--dark] [--width 390] [--seed 7] [--out folder] [path/to/index.html]

  For each unit it builds the unit's items at each box in turn (0, a new item's first exercise; then 1 and 3, by when most
  are typed), keeps one exercise of every kind not pictured at an earlier box, opens it in the real session screen as tools/test-items.js does, and
  takes two pictures at 390 pixels wide, the whole page however long: the question, and the answer panel after a wrong
  answer (typed or tapped as tools/lib/answer.js answers wrong). With --ids, every kind those items give instead.
  In test-output/screens/<unit>/ (not committed) it leaves:
    sheet-01.png …  two exercises a sheet, each its question beside its answer panel: the quickest way to look at them all
    list.txt        what each picture shows: the number, item id, kind, box, what was answered and the right answer
  Seeded, so a second run gives the same exercises. Changes nothing in index.html. Needs Playwright and Chromium.
*/
"use strict";
const fs = require("fs"), path = require("path");
const { loadPlaywright, serveApp } = require("./lib/browser");
const { answerOnScreen } = require("./lib/answer");

const args = process.argv.slice(2);
const VALUED = ["--ids", "--boxes", "--width", "--seed", "--out"];
const opt = (name) => { const i = args.indexOf(name); return i < 0 ? null : args[i + 1]; };
const ids = (opt("--ids") || "").split(",").filter(Boolean);
const boxes = (opt("--boxes") || "0,1,3").split(",").map(Number);
const width = Number(opt("--width")) || 390, seed = Number(opt("--seed")) || 7, dark = args.includes("--dark");
const units = args.filter((a, i) => !a.startsWith("--") && !VALUED.includes(args[i - 1]) && !a.endsWith(".html"));
const file = path.resolve(args.find(a => a.endsWith(".html")) || path.join(__dirname, "..", "index.html"));
if (!units.length && !ids.length || boxes.some(b => !(b >= 0 && b <= 7))) {
  console.log("Usage: node tools/screens.js u01 [u02 …] [--ids a,b] [--boxes 0,1,3] [--dark] [--width 390] [--seed 7] [--out folder] [path/to/index.html]");
  process.exit(1);
}

const SEEDER = (seed) => { let s = seed; Math.random = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

// In the page: the exercises to picture, one of every kind, at the first of the boxes that gives it, kept in window.__shots; returns what they are.
const build = ([list, boxes]) => {
  const shots = window.__shots = [], have = new Set();
  for (const box of boxes) {
    for (const it of shuffle(list.map(id => content.items[id]))) for (let k = 0; k < 4; k++) {
      const ex = makeExercise(it, Object.assign({}, rec(it.id), { box }));
      if (!ex) break;
      const key = ex.typeKey + "|" + ex.mode + "|" + (ex.mode === "spot" && ex.at < 0) + "|" + !!ex.fix;
      if (have.has(key)) continue;
      have.add(key); shots.push({ ex, box, id: it.id, unit: it.unit, kind: ex.typeKey + (ex.mode === "typed" ? "" : " (" + ex.mode + (ex.mode === "spot" && ex.at < 0 ? ", no mistake" : "") + ")") });
    }
  }
  return shots.map(({ box, id, kind }) => ({ box, id, kind }));
};
const open = (i) => {
  const { ex, unit } = window.__shots[i];
  session = { kind: "unit", unitId: unit, queue: [{ ex, repeat: false }], pos: 0, done: 0, total: 1, correct: 0, answered: 0, xp: 0, promoted: 0, missed: [], missedIds: new Set(), finished: false };
  S.screen = "session"; S.feedback = null; S.picked = null; S.bankPicked = []; S.retry = null; S.flagOpen = false; resetExState(); render();
};

(async () => {
  const { chromium } = loadPlaywright();
  const server = await serveApp(file), browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width, height: 844 }, colorScheme: dark ? "dark" : "light" });
  const page = await ctx.newPage(), sheet = await browser.newPage({ viewport: { width: 4 * width + 60, height: 900 } });
  await page.addInitScript(SEEDER, seed);
  await page.goto(`http://127.0.0.1:${server.address().port}/index.html`);
  await page.waitForFunction(() => typeof content !== "undefined" && content && content.byUnit && typeof S !== "undefined" && S.screen === "home");
  const root = path.resolve(opt("--out") || path.join(__dirname, "..", "test-output", "screens"));
  for (const u of units.concat(ids.length ? ["items"] : [])) {
    const list = u === "items" ? ids : await page.evaluate(u => (content.byUnit[u] || []).map(i => i.id), u);
    const unknown = u === "items" ? await page.evaluate(l => l.filter(id => !content.items[id]), list) : list.length ? [] : [u];
    if (unknown.length) { console.error("Not found: " + unknown.join(", ")); process.exitCode = 1; continue; }
    const shots = await page.evaluate(build, [list, boxes]), out = path.join(root, u), rows = [], cells = [];
    fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
    for (let i = 0; i < shots.length; i++) {
      const s = shots[i], n = String(i + 1).padStart(2, "0"), tag = `${s.id}, box ${s.box}`;
      const shot = async () => { await page.evaluate(() => Promise.all(document.getAnimations().map(a => a.finished.catch(() => 0)))); return (await page.screenshot({ fullPage: true })).toString("base64"); };
      await page.evaluate(open, i); const before = await shot();
      const r = await answerOnScreen(page, false, tag), after = r.problem ? null : await shot();
      rows.push(`${n}  ${s.id}  ${s.kind}, box ${s.box}  ${r.problem ? "NOT ANSWERED: " + r.problem : `answered “${r.done.fb.given}”, right answer “${r.done.correct}”`}`);
      cells.push(`<figure><figcaption>${n} · ${s.id} · ${s.kind.replace(/[<&]/g, "")} · box ${s.box}</figcaption><img src="data:image/png;base64,${before}">${after ? `<img src="data:image/png;base64,${after}">` : ""}</figure>`);
    }
    let sheets = 0;
    for (let i = 0; i < cells.length; i += 2) {
      await sheet.setContent(`<style>body{margin:10px;display:flex;gap:20px;align-items:flex-start;background:#888;font:15px sans-serif}figure{margin:0;display:grid;grid-template-columns:${width}px ${width}px;gap:10px;align-items:start}figcaption{grid-column:1/3;background:#fff;padding:4px 8px}</style>${cells[i]}${cells[i + 1] || ""}`);
      await sheet.screenshot({ path: path.join(out, `sheet-${String(++sheets).padStart(2, "0")}.png`), fullPage: true });
    }
    fs.writeFileSync(path.join(out, "list.txt"), rows.join("\n") + "\n");
    console.log(`${u}: ${shots.length} exercises on ${sheets} sheets in ${path.relative(process.cwd(), out)}`);
  }
  await browser.close(); server.close();
})().catch(e => { console.error(e); process.exit(1); });
