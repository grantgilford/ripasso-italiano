#!/usr/bin/env node
/*
  Splits a unit into chunks for its reviewers (from 9.63): every item in full as it is stored, in the order
  of the unit's lesson, under the heading of the section that teaches it.

  Usage:  node tools/review-chunks.js u01 [--min 50] [--max 80] [--ids a,b,…] [--out folder] [path/to/index.html]

  Writes to test-output/review/<unit>/ (not committed), or to --out:
    lesson.md       the unit's whole lesson as plain text, its sections numbered as on the screen (examples,
                    tables, dialogues and corrections written out, the links as [text → u04#3])
    notes.md        the unit's title, description and notes
    chunk-1.md …    the items, one line of JSON each, by section (ITEM_SECTIONS) and then by type, so that
                    items on the same point stand together; items taught in another unit's lesson, and then
                    those with no section, come last
  and prints each chunk's sections, item count and size.

  A chunk ends where a section does if that keeps it between --min and --max items; a longer section runs on
  into the next chunk, under its heading again. --ids takes only those items (for a second look at some).
  Reads index.html and changes nothing in it.
*/
"use strict";
const fs = require("fs");
const path = require("path");
const { loadApp } = require("./lib/load-app");

const args = process.argv.slice(2), VALUED = ["--min", "--max", "--ids", "--out"];
const opt = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : null; };
const plain = args.filter((a, i) => !a.startsWith("--") && !VALUED.includes(args[i - 1]));
const file = plain.find(a => a.endsWith(".html")), unitId = plain.find(a => !a.endsWith(".html"));
const MIN = Number(opt("--min") || 50), MAX = Number(opt("--max") || 80), ONLY = opt("--ids") ? new Set(opt("--ids").split(",")) : null;
if (!unitId || !(MIN > 0 && MAX >= MIN)) { console.log("Usage: node tools/review-chunks.js u01 [--min 50] [--max 80] [--ids a,b] [--out folder] [index.html]"); process.exit(1); }

const app = loadApp("buildContent, LESSONS, ITEM_SECTIONS, getContent: () => content", file ? { file: path.resolve(file) } : {});
app.buildContent();
const content = app.getContent(), unit = content.unitById[unitId], links = app.ITEM_SECTIONS[unitId] || {};
if (!unit) { console.error(`No unit ${unitId}.`); process.exit(1); }
const arr = (x) => Array.isArray(x) ? x : x == null ? [] : [x];
const bare = (s) => String(s).replace(/\*+/g, "");
const sectionsOf = (u) => ((u === unitId && unit.lesson) || app.LESSONS[u] || { sections: [] }).sections;
const lesson = unit.lesson || app.LESSONS[unitId];

// ---- the lesson as plain text
const link = (s) => String(s).replace(/\[\[([^|\]]+)\|([^\]]+)\]\]/g, "[$2 → $1]");
function block(b) {
  if (typeof b === "string") return link(b);
  const out = [];
  if (b.h) out.push("### " + link(b.h));
  if (b.label || b.tip) out.push(`> ${b.label ? b.label + ": " : ""}${arr(b.tip).map(link).join(" ")}`);
  if (b.ex) out.push(b.ex.map(e => `- ${link(e[0])} = ${link(e[1])}`).join("\n"));
  if (b.table) out.push([b.head || []].concat(b.table).map(r => "| " + r.map(c => link(c).replace(/\n/g, " / ")).join(" | ") + " |").join("\n"));
  if (b.list) out.push(b.list.map((x, i) => `${b.ol ? i + 1 + "." : "-"} ${link(x)}`).join("\n"));
  if (b.dlg) out.push(b.dlg.map(l => `- ${l[0]}: ${link(l[1])} = ${link(l[2])}`).join("\n"));
  if (b.fix) out.push(b.fix.map(f => `- ✕ ${link(f[0])} → ✓ ${link(f[1])}  (${link(f[2])})`).join("\n"));
  const known = ["h", "label", "tip", "ex", "head", "it", "table", "list", "ol", "dlg", "fix"], rest = Object.keys(b).filter(k => !known.includes(k));
  if (rest.length) out.push(JSON.stringify(Object.fromEntries(rest.map(k => [k, b[k]])))); // a kind of block this doesn't know: as it is stored
  return out.join("\n");
}
const lessonText = lesson ? [`# ${unit.title}: the lesson`, link(lesson.intro || "")].concat(lesson.sections.map((s, i) => `## ${i + 1}. ${s.h}\n\n` + arr(s.b).map(block).join("\n\n"))).join("\n\n") + "\n" : "";
const notesText = `# ${unit.title}\n\n${unit.description || ""}\n\nThe unit's notes:\n\n` + arr(unit.notes).map((n, i) => `${i + 1}. ${n}`).join("\n") + "\n";

// ---- the items in lesson order
const TYPES = ["vocab", "verb", "number", "prep", "clock", "grammar_mc", "sentence", "transform", "spot", "endings", "reply", "ask", "place", "multi", "grid", "sort", "match", "dialogue"];
function placeOf(item) { // [order, heading]: the section that teaches it
  const at = links[item.id];
  if (at == null) return [1e6, "No section"];
  const [u, start] = String(at).includes("#") ? String(at).split("#") : [unitId, String(at)];
  const secs = sectionsOf(u), i = secs.findIndex(s => bare(s.h).startsWith(start));
  return u === unitId ? [i < 0 ? 9e5 : i, `${i + 1}. ${bare((secs[i] || { h: start }).h)}`] : [1e5 + (Number(u.slice(1)) || 0) * 100 + i, `${(content.unitById[u] || {}).title || u} (${u}), ${i + 1}. ${bare((secs[i] || { h: start }).h)}`];
}
const items = (content.byUnit[unitId] || []).filter(i => !ONLY || ONLY.has(i.id)).map((item, n) => { const [order, heading] = placeOf(item); return { item, n, order, heading }; })
  .sort((a, b) => a.order - b.order || TYPES.indexOf(a.item.type) - TYPES.indexOf(b.item.type) || a.n - b.n);

// ---- the cuts: about equal chunks, each cut moved to the nearest end of a section that keeps both sides within bounds
const chunks = [], want = Math.max(1, Math.ceil(items.length / ((MIN + MAX) / 2)));
for (let from = 0, left = want; from < items.length; left--) {
  const rest = items.length - from;
  if (left <= 1 || rest <= MAX) { chunks.push(items.slice(from)); break; }
  const ideal = rest / left, fits = (n) => n >= MIN && n <= MAX && rest - n >= MIN * (left - 1) && rest - n <= MAX * (left - 1);
  let best = Math.round(ideal);
  const ends = []; for (let n = MIN; n <= MAX && n < rest; n++) if (items[from + n - 1].order !== items[from + n].order && fits(n)) ends.push(n);
  if (ends.length) best = ends.sort((a, b) => Math.abs(a - ideal) - Math.abs(b - ideal))[0];
  chunks.push(items.slice(from, from + best)); from += best;
}

const out = path.resolve(opt("--out") || path.join(__dirname, "..", "test-output", "review", unitId));
fs.mkdirSync(out, { recursive: true });
for (const f of fs.readdirSync(out)) if (/^chunk-\d+\.md$/.test(f)) fs.unlinkSync(path.join(out, f)); // an earlier run's, which may have had more
if (lessonText) fs.writeFileSync(path.join(out, "lesson.md"), lessonText);
fs.writeFileSync(path.join(out, "notes.md"), notesText);
console.log(`${unit.title} (${unitId}): ${items.length} items in ${chunks.length} chunk(s), ${lesson ? lesson.sections.length + " lesson sections" : "no lesson"}, in ${path.relative(process.cwd(), out) || "."}/`);
chunks.forEach((c, k) => {
  let text = `# ${unit.title} (${unitId}), chunk ${k + 1} of ${chunks.length}: ${c.length} items\n`, last = null;
  const heads = [];
  for (const { item, heading } of c) {
    if (heading !== last) { text += `\n## ${heading}\n\n`; heads.push(heading + (k && last === null && chunks[k - 1][chunks[k - 1].length - 1].heading === heading ? " (continued)" : "")); last = heading; }
    const { pack, unit: u, ...stored } = item; // the unit is the same for all; pack is the app's own label
    text += JSON.stringify(stored) + "\n";
  }
  fs.writeFileSync(path.join(out, `chunk-${k + 1}.md`), text);
  console.log(`  chunk-${k + 1}.md  ${String(c.length).padStart(3)} items, ${Math.round(Buffer.byteLength(text) / 1024)} KB: ${heads.join("; ")}`);
});
