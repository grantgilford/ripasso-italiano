#!/usr/bin/env node
/*
  Changes, moves or removes existing items in the built-in content in index.html.

  Usage:  node tools/edit-items.js --replace items.json [--dry-run]
          node tools/edit-items.js --move moves.json [--dry-run]
          node tools/edit-items.js --remove ID --to NEWID [--remove ID2 --to NEWID2 …] [--dry-run]

  --replace items.json
      items.json is a JSON array of items (or an object with an "items" array), each in full as
      it will be stored: it replaces the item with the same id, where that item stands. Fields
      left out of the new version are dropped. Refused if an id is not an item of a pack written
      in index.html (a Verbs item is built from VERB_GYM: edit the verb there), appears twice, or
      moves to a unit of another pack. Prints what changed in each item (--dry-run also prints
      the old and new lines), and says when a change stops an item sharing progress with its
      copies in other units (the same exercise shares one record; see sameItemKey in the app).
      An item may carry "section", its lesson link as add-items.js takes it: it replaces the
      item's line in ITEM_SECTIONS (and is not stored on the item). Without one the link stays,
      unless the item moves to another unit, where one with a lesson needs a "section".

  --move moves.json
      Moves items to other units and leaves their ids, and so their saved progress, alone.
      moves.json is a JSON array (or an object with an "items" array) with one entry per item:
      { "id": …, "unit": the unit it moves to, "section": its new lesson link }, "section" as
      add-items.js takes it (the start of a heading of the new unit's lesson, "uXX#…" for another
      unit's, or null for no link); needed where the new unit has a lesson. Any other field given
      ("explanation", "mix"…) takes the place of the item's own; everything else on the item stays
      as it is. Each item goes straight after the last item of its new unit, in the order given,
      in whichever pack holds that unit. Prints where each item went and what changed in it
      (--dry-run also prints the old and new lines). Refused if an id is not an item of a pack
      written in index.html or appears twice, if the unit is not one of such a pack or is the one
      the item is in, if the link is missing or names no section, or if the progress of any item
      in the app would be kept in another record than it is now (which happens when an item passes
      a copy it shares a record with, or is changed so that it stops or starts being a copy).

  --remove ID --to NEWID
      Deletes item ID and adds ID_ALIASES[ID] = NEWID, so the progress saved for ID (on every
      device) moves to NEWID. Refused if ID is not an item of a pack written in index.html, or if
      NEWID is not an item that stays in the app. An alias that pointed at ID is pointed at NEWID
      too, since aliases must lead straight to a live item. ID's lesson link in ITEM_SECTIONS goes
      with it. Warns if ID's id appears anywhere else in index.html or the tests.

  All three run the app's own pack check (validatePack) on every pack they change and refuse, with
  nothing written, what it rejects; then load the changed app to make sure it still builds.
  The packs, ID_ALIASES and ITEM_SECTIONS are written back in the layout tools/format-content.js
  sets: one item, and one alias, per line, and one unit's links per line. --dry-run checks and reports but writes nothing.
  Afterwards run node tools/check-content.js, node tools/test-items.js on the units changed,
  and node tools/test-progress.js.
*/
"use strict";
const fs = require("fs");
const path = require("path");
const { loadApp } = require("./lib/load-app");
const src = require("./lib/content-source");

const args = process.argv.slice(2);
const DRY = args.includes("--dry-run");
const valueOf = flag => args.flatMap((a, i) => a === flag ? [args[i + 1]] : []);
const replaceFile = valueOf("--replace")[0], moveFile = valueOf("--move")[0];
const removes = valueOf("--remove"), tos = valueOf("--to");
const USAGE = "Usage: node tools/edit-items.js --replace items.json [--dry-run]\n       node tools/edit-items.js --move moves.json [--dry-run]\n       node tools/edit-items.js --remove ID --to NEWID [--remove ID2 --to NEWID2 …] [--dry-run]";
if ([replaceFile, moveFile, removes.length].filter(Boolean).length !== 1) { console.log(USAGE); process.exit(1); }
if (removes.length !== tos.length || removes.concat(tos).some(x => !x || x.startsWith("--"))) { console.error("Each --remove ID needs its own --to NEWID.\n" + USAGE); process.exit(1); }

const ROOT = path.join(__dirname, "..");
const index = path.join(ROOT, "index.html");
const html = fs.readFileSync(index, "utf8");
const app = loadApp("buildContent, validatePack, sectionTarget, lessonOf, getContent: () => content, pid", { html });
app.buildContent();
const content = app.getContent();
const packs = src.literalPacks(html);
const aliases = src.parseLiteral(html, "ID_ALIASES");
const links = src.parseLiteral(html, "ITEM_SECTIONS"), linksChanged = new Set(); // the units whose links change
// where an item is written: { name, pack, at } (its index in pack.items), or null
const locate = id => { for (const p of packs) { const at = p.pack.items.findIndex(i => i.id === id); if (at >= 0) return Object.assign({ at }, p); } return null; };
const notWritten = (id, otherwise) => content.items[id] ? `${id} is a Verbs item, built from VERB_GYM: change the verb there instead.` : `${id} is not an item; ${otherwise}.`;
// the ids that share one progress record with id (itself included), as the app counts them
const sharing = (c, pid, id) => Object.keys(c.items).filter(x => pid(x) === pid(id)).sort();

const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const readItems = file => {
  let items = JSON.parse(fs.readFileSync(file, "utf8"));
  if (!Array.isArray(items)) items = items.items;
  if (!Array.isArray(items) || !items.length) { console.error("No items found."); process.exit(1); }
  return items;
};
// what is wrong with a lesson link given for an item in a unit, or null
const linkProblem = (id, unit, section) =>
  !app.lessonOf(content.unitById[unit]) ? `${id}: unit "${unit}" has no lesson, so the item takes no "section".`
    : /^(\w+#)?\d+$/.test(String(section)) ? `${id}: "section" names a section by its heading, not its number.`
      : section !== null && !app.sectionTarget(unit, section) ? `${id}: "section": ${JSON.stringify(section)} doesn't name exactly one section.` : null;
// takes an item's link out of its unit's line, and puts one in: ITEM_SECTIONS as it will be written
const dropLink = (unit, id) => { if (links[unit] && has(links[unit], id)) { delete links[unit][id]; linksChanged.add(unit); } };
const setLink = (unit, id, section) => { (links[unit] = links[unit] || {})[id] = section; linksChanged.add(unit); };

const problems = [], report = [], changed = new Set();
let removed = [], replaced = [], moved = [];

if (replaceFile) {
  const items = readItems(replaceFile), seen = new Set();
  for (const it of items) {
    if (!it || !it.id) { problems.push(`an item without an id: ${JSON.stringify(it)}`); continue; }
    if (seen.has(it.id)) problems.push(`${it.id}: appears twice in ${replaceFile}.`);
    seen.add(it.id);
    const where = locate(it.id);
    if (!where) { problems.push(notWritten(it.id, "--replace only changes items that exist (add new ones with add-items.js)")); continue; }
    if (it.unit !== where.pack.items[where.at].unit && !where.pack.units.some(u => u.id === it.unit)) problems.push(`${it.id}: unit "${it.unit}" is not in ${where.name}, where the item is; an item can only move to a unit of its own pack.`);
    const given = has(it, "section"), { section, ...neu } = it, oldUnit = where.pack.items[where.at].unit;
    const wrong = given ? linkProblem(it.id, neu.unit, section) : app.lessonOf(content.unitById[neu.unit]) && neu.unit !== oldUnit ? `${it.id}: moves to ${neu.unit}, which has a lesson: give it a "section".` : null;
    if (wrong) problems.push(wrong);
    replaced.push({ old: where.pack.items[where.at], neu, where, section: given ? section : undefined, oldUnit });
  }
  if (!problems.length) {
    for (const r of replaced) {
      r.where.pack.items[r.where.at] = r.neu; changed.add(r.where.name);
      const before = links[r.oldUnit] && has(links[r.oldUnit], r.neu.id) ? links[r.oldUnit][r.neu.id] : undefined;
      if (r.neu.unit !== r.oldUnit) dropLink(r.oldUnit, r.neu.id);
      if (r.section !== undefined) setLink(r.neu.unit, r.neu.id, r.section);
      if (r.section !== undefined ? r.section !== before || r.neu.unit !== r.oldUnit : r.neu.unit !== r.oldUnit && before !== undefined) report.push(`${r.neu.id}: lesson link ${before === undefined ? "none" : JSON.stringify(before)} → ${r.section === undefined ? "none" : JSON.stringify(r.section)}`);
    }
  }
} else if (moveFile) {
  const seen = new Set();
  for (const m of readItems(moveFile)) {
    if (!m || !m.id) { problems.push(`an entry without an id: ${JSON.stringify(m)}`); continue; }
    if (seen.has(m.id)) problems.push(`${m.id}: appears twice in ${moveFile}.`);
    seen.add(m.id);
    const where = locate(m.id);
    if (!where) { problems.push(notWritten(m.id, "nothing to move")); continue; }
    const old = where.pack.items[where.at], { section, ...fields } = m;
    if (!m.unit) { problems.push(`${m.id}: needs a "unit", the one it moves to.`); continue; }
    if (m.unit === old.unit) { problems.push(`${m.id}: is in ${m.unit} already (to change it where it stands, use --replace).`); continue; }
    if (!packs.some(p => p.pack.units.some(u => u.id === m.unit))) { problems.push(`${m.id}: unit "${m.unit}" is not a unit of a pack written in index.html.`); continue; }
    const wrong = has(m, "section") ? linkProblem(m.id, m.unit, section) : app.lessonOf(content.unitById[m.unit]) ? `${m.id}: moves to ${m.unit}, which has a lesson: give it a "section" (null for no link).` : null;
    if (wrong) problems.push(wrong);
    moved.push({ old, neu: { ...old, ...fields }, where, section });
  }
  if (!problems.length) {
    const leaving = new Set(moved.map(r => r.neu.id));
    for (const p of packs) if (p.pack.items.some(i => leaving.has(i.id))) { p.pack.items = p.pack.items.filter(i => !leaving.has(i.id)); changed.add(p.name); }
    for (const p of src.placeItems(packs, moved.map(r => r.neu))) { changed.add(p.name); report.push(`${p.unit}: ${p.n} item(s) in ${p.name}, after ${p.anchor || "nothing (its first items)"}`); }
    for (const r of moved) {
      r.before = links[r.old.unit] && links[r.old.unit][r.neu.id];
      dropLink(r.old.unit, r.neu.id);
      if (r.section !== undefined) setLink(r.neu.unit, r.neu.id, r.section);
    }
  }
} else {
  const gone = new Set(removes);
  removes.forEach((id, k) => {
    const to = tos[k];
    const where = locate(id);
    if (!where) problems.push(notWritten(id, "nothing to remove"));
    if (removes.indexOf(id) !== k) problems.push(`${id} is removed twice.`);
    if (to === id) problems.push(`${id} can't hand its progress to itself.`);
    else if (!content.items[to]) problems.push(`${id} → ${to}: ${to} is not an item${aliases[to] ? ` (it is an alias of ${aliases[to]}: point at that instead)` : ""}.`);
    else if (gone.has(to)) problems.push(`${id} → ${to}: ${to} is being removed too.`);
    if (aliases[id]) problems.push(`${id} is already in ID_ALIASES (→ ${aliases[id]}).`);
    if (problems.length || !where) return;
    const old = where.pack.items[where.at], target = content.items[to];
    removed.push({ id, to, old, where });
    if (old.unit !== target.unit || old.type !== target.type) report.push(`note: ${id} (${old.type}, ${old.unit}) hands its progress to ${to} (${target.type}, ${target.unit}); make sure that is the item a learner of ${id} now practises.`);
  });
  if (!problems.length) {
    for (const r of removed) { r.where.pack.items = r.where.pack.items.filter(i => i.id !== r.id); changed.add(r.where.name); }
    for (const r of removed) dropLink(r.old.unit, r.id);
    for (const r of removed) {
      for (const [k, v] of Object.entries(aliases)) if (v === r.id) { aliases[k] = r.to; report.push(`ID_ALIASES: ${k} → ${r.id} now points at ${r.to}.`); }
      aliases[r.id] = r.to;
    }
  }
}
for (const { name, pack } of packs) if (changed.has(name)) problems.push(...app.validatePack(pack).map(p => `${name}: ${p}`));
if (problems.length) { console.error("Nothing written. Problems:\n- " + problems.join("\n- ")); process.exit(1); }

/* ---------- write, then load the result to be sure it still builds ---------- */
let out = html;
for (const { name, pack } of packs) if (changed.has(name)) out = src.writeConstant(out, name, pack);
if (removed.length) out = src.writeConstant(out, "ID_ALIASES", aliases);
if (linksChanged.size) { // each changed unit's links in the order of its items
  for (const u of linksChanged) {
    const order = packs.flatMap(p => p.pack.items).filter(i => i.unit === u).map(i => i.id), m = links[u] || {}, o = {};
    order.forEach(id => { if (has(m, id)) o[id] = m[id]; });
    links[u] = o;
  }
  out = src.writeConstant(out, "ITEM_SECTIONS", links);
}
let after;
try {
  after = loadApp("buildContent, getContent: () => content, pid", { html: out });
  after.buildContent();
} catch (e) { console.error("Nothing written: the changed app doesn't build:\n" + e.stack); process.exit(1); }
const contentAfter = after.getContent();

const changes = (a, b) => {
  const keys = [...new Set(Object.keys(a).concat(Object.keys(b)))];
  const out = keys.filter(k => !(k in b)).map(k => k + " dropped").concat(keys.filter(k => !(k in a)).map(k => k + " added"), keys.filter(k => k in a && k in b && JSON.stringify(a[k]) !== JSON.stringify(b[k])).map(k => k + " changed"));
  return out.length ? out.join(", ") : "no change";
};
if (moved.length) { // a move leaves every item's progress where it is
  const lost = Object.keys(content.items).filter(id => after.pid(id) !== app.pid(id));
  if (lost.length) { console.error("Nothing written: the progress of these items would be kept in another record than it is now:\n- " + lost.map(id => `${id}: in ${app.pid(id)} now, in ${after.pid(id)} after the move`).join("\n- ")); process.exit(1); }
}
for (const r of moved) {
  const name = packs.find(p => p.pack.items.includes(r.neu)).name, { unit: a, ...was } = r.old, { unit: b, ...now } = r.neu;
  report.push(`${r.neu.id}: ${a} → ${b} (${name}, line ${src.lineOf(out, `{"id":${JSON.stringify(r.neu.id)},`)}), lesson link ${r.before === undefined ? "none" : JSON.stringify(r.before)} → ${r.section === undefined ? "none" : JSON.stringify(r.section)}; ${changes(was, now)}`);
  if (DRY) report.push("  - " + JSON.stringify(r.old), "  + " + JSON.stringify(r.neu));
}
for (const r of replaced) {
  report.push(`${r.neu.id} (${r.where.name}, line ${src.lineOf(out, `{"id":${JSON.stringify(r.neu.id)},`)}): ${changes(r.old, r.neu)}`);
  if (DRY) report.push("  - " + JSON.stringify(r.old), "  + " + JSON.stringify(r.neu));
  const was = sharing(content, app.pid, r.neu.id), now = sharing(contentAfter, after.pid, r.neu.id);
  if (was.join() !== now.join()) report.push(`  note: ${r.neu.id} shared progress with ${was.filter(x => x !== r.neu.id).join(", ") || "nothing"}; now with ${now.filter(x => x !== r.neu.id).join(", ") || "nothing"}. Items that are the same exercise share one record; check that this is meant.`);
}
for (const r of removed) {
  const lands = after.pid(r.id);
  if (!contentAfter.items[lands]) { console.error(`Nothing written: ${r.id}'s progress would go to ${lands}, which is not an item.`); process.exit(1); }
  report.push(`${r.id} (${r.old.unit}, ${r.where.name}) removed; its progress goes to ${r.to}${lands !== r.to ? ` (and so to ${lands}, the copy whose record it shares)` : ""}.`);
  if (DRY) report.push("  - " + JSON.stringify(r.old));
  const shared = sharing(content, app.pid, r.id).filter(x => x !== r.id);
  if (shared.length && !shared.includes(r.to)) report.push(`  note: ${r.id} shared progress with ${shared.join(", ")} (the same exercise in another unit); --to ${shared[0]} would keep it together.`);
  const elsewhere = [["index.html", out]].concat(fs.readdirSync(path.join(ROOT, "tools")).filter(f => f.endsWith(".js")).map(f => ["tools/" + f, fs.readFileSync(path.join(ROOT, "tools", f), "utf8")]))
    .filter(([f, text]) => text.replace(/^ {2}"[^"\n]*": "[^"\n]*",?$/gm, "").includes(JSON.stringify(r.id))).map(([f]) => f); // aliases aside
  if (elsewhere.length) report.push(`  warning: "${r.id}" still appears in ${elsewhere.join(", ")}: check those places.`);
}
if (DRY) { console.log("Dry run, nothing written.\n" + report.join("\n")); process.exit(0); }
fs.writeFileSync(index, out);
console.log(report.join("\n") + "\nNow run node tools/check-content.js, node tools/test-items.js on the units changed, and node tools/test-progress.js.");
