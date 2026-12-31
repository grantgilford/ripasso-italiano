#!/usr/bin/env node
/*
  Content checks for index.html, following docs/italian-app-content-guide.md.

  Usage:  node tools/check-content.js [path/to/index.html] [--verbose]

  Reads the app's built-in content straight out of index.html (nothing is
  changed) and reports in two groups:
    PROBLEMS     break a rule in the guide; fix before republishing.
    WORTH A LOOK may be fine, but a person should check (for example a verb
                 form that differs from the regular pattern, which the guide
                 says to review by hand).
  Exits with code 1 when there are problems, so it can gate a change.
  --verbose prints every finding instead of the first 40 of each kind.
*/
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const { BOOT_MARK, STORE_MARK, inlineScripts, loadApp } = require("./lib/load-app");

const args = process.argv.slice(2);
const VERBOSE = args.includes("--verbose");
const file = args.find(a => !a.startsWith("--")) || path.join(__dirname, "..", "index.html");
const html = fs.readFileSync(file, "utf8");

/* ---------- report ---------- */
const found = { problem: {}, look: {} };
const problem = (kind, msg) => (found.problem[kind] = found.problem[kind] || []).push(msg);
const look = (kind, msg) => (found.look[kind] = found.look[kind] || []).push(msg);
const stats = {};
const count = (k, n = 1) => (stats[k] = (stats[k] || 0) + n);

/* ---------- 1. the script parses ---------- */
// One inline script is the app (it holds the boot section), and one is the storage script (from 9.26: it
// defines Store, the only way saved data is read or written). Any other inline script must be a small
// start-up snippet, such as the one in <head> that applies the Appearance setting before the first paint;
// each must parse too.
const scripts = inlineScripts(html);
const appScripts = scripts.filter(s => s.includes(BOOT_MARK));
if (appScripts.length !== 1) problem("Structure", `expected one inline app <script> (the one with the boot section), found ${appScripts.length}`);
const storeScripts = scripts.filter(s => s.includes(STORE_MARK));
if (storeScripts.length !== 1) problem("Structure", `expected one storage <script> (the one that defines Store), found ${storeScripts.length}`);
if (storeScripts.length === 1 && scripts.indexOf(storeScripts[0]) > scripts.indexOf(appScripts[0])) problem("Structure", "the storage <script> must come before the app's, which starts once Store.ready is kept");
for (const s of scripts.filter(s => !s.includes(BOOT_MARK))) {
  if (s.length > 2000 && !s.includes(STORE_MARK)) problem("Structure", `an extra inline <script> of ${s.length} characters; only small start-up snippets and the storage script may sit beside the app script`);
  try { new vm.Script(s, { filename: "index.html start-up <script>" }); }
  catch (e) { console.error("A start-up script does not parse:\n" + e.stack); process.exit(1); }
}
// Saved data goes through Store alone: outside the storage script nothing names the browser's storage, but for the
// snippet that reads (never writes) the theme before the first paint.
for (const s of scripts.filter(s => !s.includes(STORE_MARK))) {
  const isApp = s.includes(BOOT_MARK), names = [...new Set(s.match(/\b(?:localStorage|sessionStorage|indexedDB)\b/g) || [])];
  const readsTheme = !isApp && /ripasso\.boot\.v1/.test(s) && !/setItem|removeItem|\.clear\(|indexedDB|sessionStorage/.test(s);
  if (names.length && !readsTheme) problem("Structure", `${isApp ? "the app's script" : "a start-up snippet"} uses ${names.join(" and ")} directly; saved data is read and written only through Store (the storage script)`);
}
const code = appScripts[0] || "";
try { new vm.Script(code, { filename: "index.html <script>" }); }
catch (e) { console.error("The app's script does not parse:\n" + e.stack); process.exit(1); }
const srcTags = [...html.matchAll(/<script[^>]*\bsrc="([^"]+)"/g)].map(m => m[1]);
for (const s of srcTags) if (!/^https:\/\/cdnjs\.cloudflare\.com\//.test(s)) problem("Structure", `script loaded from outside cdnjs: ${s}`);

/* ---------- 2. load the content (and a few of the app's own helpers) ---------- */
const exportsExpr = "BUILTIN_PACKS, LESSONS, COURSE_REVIEW: typeof COURSE_REVIEW === 'undefined' ? null : COURSE_REVIEW, VERB_GYM, VG_TENSES, ID_ALIASES, buildContent, normalize, parseCloze, translationsOf, sectionTarget, getContent: () => content, ITEM_SECTIONS: typeof ITEM_SECTIONS === 'undefined' ? null : ITEM_SECTIONS, VERB_SENTENCES: typeof VERB_SENTENCES === 'undefined' ? null : VERB_SENTENCES, vsFind: typeof vsFind === 'undefined' ? null : vsFind, regForms, regJoin, compoundForms, COMPOUND_TENSES, gerundOf, progressiveForms, STARE_SKIP, takesFind, passatoRemoto, PASSATO_REMOTO: typeof PASSATO_REMOTO === 'undefined' ? null : PASSATO_REMOTO, PR_COUNT, PR_EXTRA, COMPOUND_SENTENCES: typeof COMPOUND_SENTENCES === 'undefined' ? null : COMPOUND_SENTENCES, checkAnswer, placeGaps: typeof placeGaps === 'undefined' ? null : placeGaps, gridParse: typeof gridParse === 'undefined' ? null : gridParse, gridFull: typeof gridFull === 'undefined' ? null : gridFull";
const appVersion = (code.match(/const APP_VERSION = "([^"]+)"/) || [])[1];
let app;
try { app = loadApp(exportsExpr, { html }); } // stops with a message if the boot section is missing
catch (e) { console.error("Could not load the app's content:\n" + e.stack); process.exit(1); }
app.buildContent();
const content = app.getContent();
const { LESSONS, VERB_GYM, VG_TENSES, ID_ALIASES, normalize } = app;
const INFINITIVES = new Set(VERB_GYM.map(v => normalize(v.it)));
const arr = x => Array.isArray(x) ? x : (x == null ? [] : [x]);

const units = content.unitById;
const allItems = app.BUILTIN_PACKS.flatMap(p => (p.items || []).map(it => Object.assign({ pack: p.pack }, it)));
const gramUnits = new Set(Object.values(units).filter(u => !u.mode).map(u => u.id));
const lessonOf = id => (units[id] && units[id].lesson) || LESSONS[id] || null;

/* ---------- 3. ids, units and aliases ---------- */
{
  const seen = {};
  for (const it of allItems) {
    count("items");
    if (seen[it.id]) problem("Ids", `${it.id} is defined twice (${seen[it.id]} and ${it.pack}); the later one silently replaces the earlier`);
    seen[it.id] = it.pack;
    if (!units[it.unit]) problem("Ids", `${it.id}: unit "${it.unit}" does not exist`);
  }
  for (const [oldId, newId] of Object.entries(ID_ALIASES)) {
    count("aliases");
    if (!content.items[newId]) problem("ID_ALIASES", `${oldId} → ${newId}, but ${newId} is not an item (progress would be lost)`);
    if (content.items[oldId]) look("ID_ALIASES", `${oldId} is mapped to ${newId} but is still an item itself`);
    if (ID_ALIASES[newId]) problem("ID_ALIASES", `${oldId} → ${newId} → ${ID_ALIASES[newId]}: aliases must point straight at a live item`);
  }
}

/* ---------- 4. wrong options and their notes ---------- */
// Shorthand the guide names as not good enough, plus anything this terse.
const BARE_NOTE = /^(no|wrong|incorrect|not a (form|word)|reversed|one word|two words)\.?$/i;
const SHORT_WORDS = 3;
function checkNote(where, option, note) {
  if (note == null || !String(note).trim()) { problem("Wrong options without a note", `${where}: “${option}” has no note`); return; }
  const n = String(note).trim();
  if (BARE_NOTE.test(n)) problem("Notes that are only shorthand", `${where}: “${option}” → “${n}”`);
  else if (n.split(/\s+/).length < SHORT_WORDS) look("Very short wrong-option notes", `${where}: “${option}” → “${n}”`);
}
const MAX_CLOZE_SHOWN = 3; // the app shows the answer plus the first three other options

for (const it of allItems) {
  const where = `${it.id} (${it.unit})`;
  if (it.type === "grammar_mc") {
    count("grammar questions");
    if (!it.explanation) problem("Missing explanations", `${where}: grammar question has no explanation`);
    if (!it.options.includes(it.answer)) problem("Answer not among the options", `${where}: “${it.answer}”`);
    const dup = it.options.filter((o, i) => it.options.findIndex(x => x.trim() === o.trim()) !== i);
    if (dup.length) problem("Repeated options", `${where}: ${dup.map(d => "“" + d + "”").join(", ")}`);
    const notes = it.distractorNotes || {};
    for (const o of it.options) if (o !== it.answer) { count("wrong options checked"); checkNote(where, o, notes[o]); }
    for (const k of Object.keys(notes)) if (!it.options.includes(k)) look("Notes for options that no longer exist", `${where}: note for “${k}”`);
  }
  if (it.type === "sentence") {
    count("sentences");
    if (!it.explanation) problem("Missing explanations", `${where}: sentence has no explanation`);
    for (const s of arr(it.it).concat(arr(it.en))) if (/"/.test(s)) problem("Straight quotation marks in sentences", `${where}: ${s}`);
    const cz = it.cloze;
    if (!cz) continue;
    if (!/\{[^}]+\}/.test(cz.text || "")) { problem("Cloze without a blank", where); continue; }
    { // the cloze, filled with its first answer, is one of the sentence's own versions
      const pc = app.parseCloze(cz.text);
      const filled = normalize(pc.parts.map((p, i) => p + (i < pc.blanks.length ? pc.blanks[i][0] : "")).join(""));
      if (!arr(it.it).some(s => normalize(s) === filled)) problem("Clozes that don't match their sentence", `${where}: “${cz.text}” filled in isn't among ${arr(it.it).map(s => "“" + s + "”").join(", ")}`);
    }
    // a blank for a verb: where the English is a plain “you”, the hint must say which (stare, tu), or a right sta or state is refused (9.70)
    if (INFINITIVES.has(normalize(cz.hint || "")) && arr(it.en).some(s => /\byou\b/i.test(s)) && !arr(it.en).some(s => /plural|formal|friend|madam|\bsir\b/i.test(s))
      && !/(^|[^\p{L}])(tu|voi|lei|ti|vi|te|tuo|tua|tuoi|tue|vostr\p{L}+)(?!\p{L})|^\p{Lu}\p{L}+, /iu.test(cz.text.replace(/\{[^}]*\}/g, "")) && /(i|te)$/.test(app.parseCloze(cz.text).blanks[0][0])) problem("Blanks whose hint doesn't say which “you”", `${where}: “${cz.text}” (${cz.hint}): say tu, voi or Lei in the hint`);
    if (!Array.isArray(cz.options)) continue;
    const parsed = app.parseCloze(cz.text);
    const first = parsed.blanks[0].map(normalize);
    const accepted = new Set(app.translationsOf(it).map(s => normalize(s.replace(/\u0001/g, ""))));
    const notes = cz.notes || {};
    cz.options.forEach((o, i) => {
      count("cloze options checked");
      if (first.includes(normalize(o))) problem("Wrong options that are accepted answers", `${where}: cloze option “${o}” is an accepted answer for the blank (the app silently drops it)`);
      else {
        const built = normalize(parsed.parts.map((p, j) => p + (j === 0 ? o : j < parsed.blanks.length ? parsed.blanks[j][0] : "")).join(""));
        if (accepted.has(built)) problem("Wrong options that are accepted answers", `${where}: cloze option “${o}” builds an accepted sentence`);
      }
      checkNote(where, o, notes[o]);
      if (i >= MAX_CLOZE_SHOWN) look("Cloze options never shown", `${where}: “${o}” (the app shows only the first ${MAX_CLOZE_SHOWN})`);
    });
    for (const k of Object.keys(notes)) if (!cz.options.includes(k)) look("Notes for options that no longer exist", `${where}: cloze note for “${k}”`);
  }
  if (it.type === "transform") {
    count("transforms");
    if (!it.explanation) problem("Missing explanations", `${where}: transform has no explanation`);
    if (arr(it.answer).some(a => normalize(a) === normalize(it.it))) problem("Transforms whose answer is the sentence unchanged", `${where}: “${it.it}”`);
    // from 9.16 the answer panel shows what the rewrite means, so every transform carries the English of its first answer
    if (!arr(it.en).length) problem("Transforms without English", `${where}: add "en", the English of “${arr(it.answer)[0]}” (shown after answering)`);
    for (const s of [it.it, ...arr(it.answer), ...arr(it.en)]) if (/"/.test(s)) problem("Straight quotation marks in sentences", `${where}: ${s}`);
  }
  // the exercise types added in v8.6 (docs/exercise-types.md)
  if (["spot", "sort", "match", "reply", "endings"].includes(it.type)) {
    count("v8.6 practice items");
    if (!it.explanation) problem("Missing explanations", `${where}: ${it.type} has no explanation`);
    const texts = it.type === "spot" ? [it.it, ...arr(it.en), ...arr(it.fix)] : it.type === "reply" ? [it.line, it.lineEn || "", ...arr(it.answer), ...arr(it.options)] : it.type === "endings" ? [it.text, ...arr(it.en)] : [];
    for (const s of texts) if (/"/.test(s)) problem("Straight quotation marks in sentences", `${where}: ${s}`);
  }
  if (it.type === "spot") {
    const toks = String(it.it || "").split(/\s+/).filter(Boolean).map(normalize);
    if (!arr(it.en).length) problem("Spot the mistake without English", `${where}: the English meaning is what tells the learner what the sentence should say`);
    if (it.wrong != null) {
      if (toks.filter(t => t === normalize(it.wrong)).length !== 1) problem("Spot the mistake: the wrong word isn't in the sentence once", `${where}: “${it.wrong}” in “${it.it}”`);
      if (!arr(it.fix).length) problem("Spot the mistake: no fix", where);
      for (const f of arr(it.fix)) if (f === it.wrong) problem("Spot the mistake: a fix that is the wrong word", `${where}: “${f}”`);
    }
    for (const k of Object.keys(it.notes || {})) {
      if (!toks.includes(normalize(k))) look("Notes for words not in the sentence", `${where}: note for “${k}”`);
      if (it.wrong != null && normalize(k) === normalize(it.wrong)) look("Notes for words not in the sentence", `${where}: a note for the wrong word itself is never shown (the explanation covers it)`);
    }
  }
  if (it.type === "reply") {
    const acc = new Set(arr(it.answer).map(normalize)), notes = it.notes || {};
    // from 9.16 the answer panel shows what the other person said in English
    if (!it.lineEn || !String(it.lineEn).trim()) problem("Replies without English", `${where}: add "lineEn", the English of “${it.line}” (shown after answering)`);
    if (arr(it.options).length === 1) look("Replies with a single wrong option", `${where}: the multiple choice needs at least two, so it is never shown`);
    for (const o of arr(it.options)) {
      count("wrong options checked");
      if (acc.has(normalize(o))) problem("Wrong options that are accepted answers", `${where}: reply option “${o}” is an accepted answer (the app silently drops it)`);
      checkNote(where, o, notes[o]);
    }
    for (const k of Object.keys(notes)) if (!arr(it.options).includes(k)) look("Notes for options that no longer exist", `${where}: reply note for “${k}”`);
  }
  if (it.type === "sort") {
    const seen = new Set();
    for (const r of arr(it.rows)) {
      count("sort rows checked");
      if (!r.note || r.note.trim().split(/\s+/).length < SHORT_WORDS) problem("Sort rows without a reason", `${where}: “${r.it}” needs a note saying why it belongs to ${r.group}`);
      if (seen.has(normalize(r.it))) problem("Repeated options", `${where}: “${r.it}” appears twice`);
      seen.add(normalize(r.it));
    }
    if (new Set(arr(it.groups)).size !== arr(it.groups).length) problem("Repeated options", `${where}: a group appears twice`);
    if (arr(it.groups).some(g => String(g).length > 14)) look("Sort groups that may not fit a phone", `${where}: keep group labels short (they share one row)`);
  }
  if (it.type === "match") {
    count("match pairs checked", arr(it.pairs).length);
    if (arr(it.pairs).length > 6) look("Match grids that may not fit a phone", `${where}: ${arr(it.pairs).length} pairs (4 or 5 fit best)`);
    if (arr(it.pairs).some(p => p.some(x => String(x).length > 28))) look("Match grids that may not fit a phone", `${where}: a side over 28 characters wraps onto several lines`);
  }
  if (it.type === "endings") {
    const pc = app.parseCloze(it.text || "");
    if (pc.blanks.some(b => b.some(x => !x))) problem("Endings with an empty blank", `${where}: “${it.text}”`);
    if (pc.blanks.length > 4) look("Endings with many blanks", `${where}: ${pc.blanks.length} blanks`);
  }
}

// The practice types added in 9.36 (docs/exercise-types.md; the authoring rules are the content guide's,
// "The practice types added in v9.36"): Ask the question, Where does it go?, Which ones work?, Fill the grid and
// Put it in order. What a machine can hold them to is here; that every right answer is listed, every wrong option
// or gap really wrong and every dialogue in one order only is for a reviewer.
const words = (s) => String(s || "").split(/\s+/).filter(Boolean);
const SAYS_WHO = /\b(friend|friends|stranger|strangers|several|people|both|all|colleague|colleagues|customer|client|guest|guests|teacher|doctor|waiter|shop ?assistant|neighbour|child|children|boss|formal|formally|informal|informally|Lei|tu|voi|him|her|them|someone|a man|a woman|the man|the woman|mum|dad|sister|brother|class|group|family)\b/i;
const ADDRESSED = /\b(sei|hai|vuoi|puoi|devi|sai|vai|fai|vieni|stai|ti|tuo|tua|tuoi|tue|siete|avete|volete|potete|venite|andate|fate|state|vi|vostro|vostra|Lei|La|Le|è|ha|vuole|può|viene|va|fa|sta)\b/;
const VG_TABLES = new Map(); // every form of a Verbs section tense → the verb and tense it comes from
for (const v of VERB_GYM) arr(v.f).forEach((forms, t) => { for (const f of arr(forms)) { const k = normalize(f); if (k && k !== "—") (VG_TABLES.get(k) || VG_TABLES.set(k, new Set()).get(k)).add(v.it + "|" + String(VG_TENSES[t]).replace(/_/g, " ")); } });
const multiRight = {}; // unit → how many options are right, item by item
for (const it of allItems) {
  if (!["ask", "place", "multi", "grid", "dialogue"].includes(it.type)) continue;
  const where = `${it.id} (${it.unit})`;
  count("9.36 practice items");
  if (!it.explanation) problem("Missing explanations", `${where}: ${it.type} has no explanation`);
  if (it.type === "ask") {
    for (const k of ["reply", "replyEn", "cue"]) if (!it[k] || !String(it[k]).trim()) problem("Ask the question: a required field is missing", `${where}: add "${k}"`);
    const ans = arr(it.answer), notes = it.notes || {}, opts = arr(it.options);
    if (!ans.length) problem("Ask the question: no question", where);
    for (const s of [it.reply, it.replyEn, ...ans, ...opts]) if (/"/.test(s || "")) problem("Straight quotation marks in sentences", `${where}: ${s}`);
    if (opts.length === 0) look("Ask the question with no options", `${where}: it is only ever typed (two or three options make Choose the question at boxes 0–1)`);
    else if (opts.length < 2 || opts.length > 3) problem("Ask the question: options not two or three", `${where}: ${opts.length} option${opts.length === 1 ? "" : "s"}`);
    for (const o of opts) {
      count("wrong options checked");
      if (app.checkAnswer(o, ans, { typos: false, pronounAny: true, question: true, to: it }).ok) problem("Wrong options that are accepted answers", `${where}: ask option “${o}” is accepted as a question`);
      checkNote(where, o, notes[o]);
    }
    for (const k of Object.keys(notes)) if (!opts.includes(k)) look("Notes for options that no longer exist", `${where}: ask note for “${k}”`);
    if (ans.some(a => ADDRESSED.test(a)) && !SAYS_WHO.test(it.cue || "")) look("Ask the question: the cue may not say who is asked", `${where}: “${it.cue}” (say a friend, a stranger, several people… where tu, Lei or voi would change the question)`);
  }
  if (it.type === "place") {
    for (const k of ["word", "add", "it", "en"]) if (!it[k] || !String(arr(it[k])[0] || "").trim()) problem("Where does it go?: a required field is missing", `${where}: add "${k}"`);
    const toks = words(it.it), gaps = app.placeGaps(it), right = new Set(gaps.map(g => g.gap)), notes = it.notes || {};
    for (const s of [it.it, it.word, ...arr(it.answer), ...arr(it.also), ...arr(it.en)]) if (/"/.test(s || "")) problem("Straight quotation marks in sentences", `${where}: ${s}`);
    if (toks.length > 9) problem("Where does it go?: a sentence over 9 words", `${where}: “${it.it}” has ${toks.length}`);
    if (/['’]$/.test(it.word || "") || /^['’]/.test(it.word || "")) problem("Where does it go?: a word that is elided or joined", `${where}: “${it.word}” (elision and joined forms belong in transforms)`);
    for (const a of arr(it.answer)) if (!gaps.some(g => g.answer === a)) problem("Where does it go?: an answer that isn't the sentence with the word added", `${where}: “${a}” isn't “${it.it}” with “${it.word}” at one gap`);
    for (const a of arr(it.also)) if (arr(it.answer).some(x => normalize(x) === normalize(a))) look("Where does it go?: also repeats an answer", `${where}: “${a}”`);
    for (const k of Object.keys(notes)) {
      if (k !== "*" && !(/^\d+$/.test(k) && Number(k) <= toks.length)) problem("Where does it go?: notes keyed by something other than a gap", `${where}: “${k}” (gaps are 0 to ${toks.length}, and "*" for the rest)`);
      else if (k !== "*" && right.has(Number(k))) look("Where does it go?: a note for a right gap", `${where}: gap ${k} is right, so its note is never shown`);
    }
    for (let g = 0; g <= toks.length; g++) if (!right.has(g) && notes[g] == null && notes["*"] == null) { problem("Where does it go?: a wrong gap without a reason", `${where}: gap ${g}, and there is no "*" note`); break; }
    for (const [k, v] of Object.entries(notes)) if (!String(v || "").trim()) problem("Where does it go?: an empty note", `${where}: “${k}”`);
  }
  if (it.type === "multi") {
    const opts = arr(it.options), n = opts.filter(o => o && o.ok).length;
    if (!arr(it.en).length) problem("Which ones work?: no English", where);
    // A sentence run on after a colon seems to be asked itself (Which of these say: The bike is new?): in “quotation marks” (Grant, from 9.66)
    if (/\b(says?|asks?|means?|answers?): /i.test(it.prompt || "")) problem("Which ones work?: a sentence after a colon", `${where}: ${it.prompt} (put the sentence in “quotation marks”: Which of these say “The bike is new”?)`);
    if (arr(it.en).length > 1) problem("Which ones work?: English as a list", `${where}: only the first entry is shown (“${arr(it.en)[0]}”); give one line: the options' English in order where that doesn't give the answer away, or else the prompt itself, which the app then doesn't repeat`);
    for (const s of [it.it || "", ...arr(it.en), ...opts.map(o => o && o.it)]) if (/"/.test(s || "")) problem("Straight quotation marks in sentences", `${where}: ${s}`);
    if (opts.length < 4 || opts.length > 5) problem("Which ones work?: options not four or five", `${where}: ${opts.length}`);
    if (!n || n === opts.length) problem("Which ones work?: no right or no wrong option", `${where}: ${n} of ${opts.length} right`);
    (multiRight[it.unit] = multiRight[it.unit] || []).push(n);
    const seen = new Set();
    for (const o of opts) {
      count("multi options checked");
      if (seen.has(normalize(o.it))) problem("Repeated options", `${where}: “${o.it}”`);
      seen.add(normalize(o.it));
      const len = words(o.it).length, most = it.it ? 4 : 9;
      if (len > most) problem("Which ones work?: an option too long", `${where}: “${o.it}” is ${len} words (at most ${most} ${it.it ? "to fill a gap" : "for a sentence"})`);
      if (o.ok && !String(o.note || "").trim()) problem("Which ones work?: a right option without a reason", `${where}: “${o.it}” needs a note saying why it works`);
      if (!o.ok) checkNote(where, o.it, o.note);
    }
    if (it.it && words(it.it).length > 9) problem("Which ones work?: a sentence over 9 words", `${where}: “${it.it}”`);
  }
  if (it.type === "grid") {
    const head = arr(it.head), rows = arr(it.rows), P = app.gridParse(it), full = app.gridFull(it), notes = it.notes || {};
    if (!it.prompt) problem("Fill the grid: no prompt", where);
    if (head.length < 3 || head.length > 4) problem("Fill the grid: not a label column and 2 or 3 columns", `${where}: ${head.length} columns in all`);
    if (rows.length < 3 || rows.length > 6) problem("Fill the grid: not 3 to 6 rows", `${where}: ${rows.length}`);
    const nb = P.boxes.length, cells = P.rows.flat(), given = cells.filter(cz => !cz.blanks.length).length;
    if (nb < 3 || nb > 8) problem("Fill the grid: not 3 to 8 boxes", `${where}: ${nb}`);
    if (given * 3 < cells.length) problem("Fill the grid: fewer than a third of the cells given", `${where}: ${given} of ${cells.length} (give enough for the pattern to show)`);
    if (P.boxes.some(b => b.accepted.some(x => !String(x).trim()))) problem("Fill the grid: an empty box", where);
    full.forEach((r, ri) => r.forEach(c => { if (c.length > 16) problem("Fill the grid: a cell too wide for a phone", `${where}: “${c}” (${c.length} characters; about 16 fit at 360 px)`); }));
    for (const r of rows) if (String(r[0]).length > 12) look("Fill the grid: a long row label", `${where}: “${r[0]}”`);
    const forms = new Set(P.boxes.flatMap(b => b.accepted.map(normalize)));
    for (const k of Object.keys(notes)) if (!forms.has(normalize(k))) look("Fill the grid: a note for no box", `${where}: “${k}” isn't the answer of any box`);
    for (let c = 0; c < head.length - 1; c++) { // a column that is one verb's tense repeats the Verbs section's table
      const col = full.map(r => normalize(r[c])), shared = col.map(x => VG_TABLES.get(x) || new Set());
      const one = [...(shared[0] || [])].find(vt => shared.every(s => s.has(vt)));
      if (one && col.length >= 3) problem("Fill the grid: a verb table", `${where}: column ${c + 1} is ${one.replace("|", "'s ")} (verb tables are the Verbs section's)`);
    }
  }
  if (it.type === "dialogue") {
    const lines = arr(it.lines), notes = arr(it.notes);
    if (!it.prompt) problem("Put it in order: no prompt", where);
    if (lines.length < 4 || lines.length > 6) problem("Put it in order: not 4 to 6 lines", `${where}: ${lines.length}`);
    lines.forEach((l, i) => {
      count("dialogue lines checked");
      if (!Array.isArray(l) || l.length !== 3 || l.some(x => !String(x || "").trim())) { problem("Put it in order: a line without speaker, Italian and English", `${where}: line ${i + 1}`); return; }
      if (l[1].length > 60) problem("Put it in order: a line over 60 characters", `${where}: line ${i + 1}, “${l[1]}”`);
      if (/"/.test(l[1] + l[2])) problem("Straight quotation marks in sentences", `${where}: ${l[1]}`);
      if (i && !String(notes[i] || "").trim()) problem("Put it in order: a line without a note", `${where}: line ${i + 1}, “${l[1]}” needs a note naming what ties it to its place`);
    });
    if (new Set(lines.map(l => normalize(l[1]))).size !== lines.length) problem("Repeated options", `${where}: two lines are the same`);
    if (notes.length && notes.length !== lines.length) problem("Put it in order: notes not one per line", `${where}: ${notes.length} notes for ${lines.length} lines`);
  }
}
for (const [u, ns] of Object.entries(multiRight)) if (ns.length >= 3 && new Set(ns).size === 1) look("Which ones work?: the same number right in every item", `${u}: ${ns.length} items, each with ${ns[0]} right (vary it, so the count never gives the answer away)`);

// The same English sentence in two units gets the same accepted Italian, so an answer is never right in one unit and wrong in the other.
// (A leading subject pronoun is ignored: translations accept one added or left out wherever the verb fits.)
{
  const byEn = {};
  for (const it of allItems) if (it.type === "sentence") for (const e of arr(it.en)) (byEn[normalize(e)] = byEn[normalize(e)] || []).push(it);
  for (const [en, list] of Object.entries(byEn)) {
    if (new Set(list.map(i => i.unit)).size < 2) continue;
    const acc = list.map(i => JSON.stringify([...new Set(app.translationsOf(i).map(s => normalize(s.replace(/\u0001/g, "")).replace(/^(io|tu|lui|lei|noi|voi|loro) /, "")))].sort()));
    if (new Set(acc).size > 1) look("Same English sentence, different accepted Italian", `“${en}”: ${list.map(i => `${i.id} (${arr(i.it).join(" / ")})`).join("; ")}`);
  }
}

/* ---------- 5. vocabulary data ---------- */
const REGISTER = /^\((neutral|mild|informal|slang|youth slang|vulgar|regional)(, [^)]+)?\)/;
for (const it of allItems) {
  if (it.type !== "vocab" || !gramUnits.has(it.unit)) continue;
  const where = `${it.id} (${it.unit})`;
  count("grammar-unit words");
  if (it.pos === "noun") {
    const have = ["art", "indef", "plural", "artPl"].filter(k => it[k]);
    if (have.length && have.length < 4) problem("Nouns with some but not all forms", `${where}: has ${have.join(", ")}`);
    // `both`: one form for a man and a woman, stored as masculine, so the app takes the feminine article too; `plAlso`: its other right plurals (both from 9.65)
    if (it.both !== undefined && !(it.both === true && it.gender === "m" && have.length === 4)) problem("Nouns with “both” that aren't masculine with all their forms", where);
    if (/ista$/.test(arr(it.it)[0]) && it.gender === "m" && have.length === 4 && !it.both) problem("Nouns in -ista without “both” (la turista would be refused)", `${where}: ${arr(it.it)[0]}`);
    if (it.plAlso !== undefined && !(Array.isArray(it.plAlso) && it.plAlso.length && it.plAlso.every(p => /^(i|gli|le) [^ ]/.test(p) && p !== `${it.artPl} ${it.plural}`))) problem("Nouns whose “plAlso” isn't a list of other plurals with their articles", `${where}: ${JSON.stringify(it.plAlso)}`);
  }
  if (it.forms && !(Array.isArray(it.forms) && it.forms.length === 4)) problem("Adjective forms not four", where);
  if (it.unit === "u18" && !REGISTER.test(it.note || "")) problem("Unit 18 notes without a register label", `${where}: ${it.it}`);
}

/* ---------- 5b. flashcard packs ---------- */
// Each flashcard pack adds new words: a word (its `it`, case and curly apostrophes aside; accents
// count, so metà and meta are two words) appears in one flashcard card only. pos codes are the
// guide's list, and a verb's first gloss (the English → Italian prompt) starts with "to".
const SINGULAR_I = /^(?:taxi|sci|brindisi|alibi|indomani|[a-z]*(?:si)|(?:asciuga|stuzzica|cava|attacca|batti|porta|appendi|scaccia|copri|salva|para|tosa|lava)[a-z]+)$/; // crisi, analisi, oasi…, and the verb + noun compounds
const FC_POS = new Set(["nm", "nf", "v", "adj", "adv", "pron", "prep", "conj", "num", "det", "int", "expr", "np", "vp", "advp"]);
{
  const flashUnits = new Set(Object.values(units).filter(u => u.mode === "flashcards").map(u => u.id));
  const seenWord = {};
  for (const it of allItems) {
    if (!flashUnits.has(it.unit)) continue;
    const where = `${it.id} (${it.unit})`;
    count("flashcard cards");
    if (!String(it.pos || "").split("/").every(p => FC_POS.has(p))) problem("Flashcard pos codes not in the guide", `${where}: “${it.pos}”`);
    if (!arr(it.en).length) problem("Flashcards without English", where);
    for (const w of arr(it.it)) {
      const k = String(w).toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, " ").trim();
      if (seenWord[k]) problem("Flashcard words repeated across packs", `“${w}” is ${seenWord[k]} and ${where}`);
      else seenWord[k] = where;
    }
    // A noun card takes its article too (from 9.65: la birra for beer). The app works it out from pos and the first letters, so a
    // plural (i pantaloni), a word with two and one that takes none carry it in art. The -i words below are singular as they stand.
    const isNoun = /^n[mf](\/|$)/.test(String(it.pos || "")), arts = arr(it.art), head = String(arr(it.it)[0]).split(" ")[0];
    if (it.art !== undefined && (!isNoun || !(it.art === "" || (arts.length && arts.every(a => ["il", "lo", "la", "l'", "i", "gli", "le"].includes(a)))))) problem("Flashcard art that is no noun's article", `${where}: ${JSON.stringify(it.art)}`);
    if (isNoun && it.art === undefined && /i$/.test(head) && !SINGULAR_I.test(head)) problem("Noun cards in -i with no art (a plural needs its article)", `${where}: ${arr(it.it)[0]}`);
    const en0 = String(arr(it.en)[0] || "");
    if (String(it.pos).split("/")[0] === "v" && !/^to /.test(en0)) look("Flashcard verbs whose prompt lacks “to”", `${where}: “${en0}”`);
  }
}

/* ---------- 6. unit notes and mixed questions ---------- */
for (const u of Object.values(units)) {
  if (u.mode) continue;
  const n = arr(u.notes).length;
  if (!n) problem("Units without notes", u.id);
  else if (n < 5 || n > 10) look("Unit notes outside 5–10", `${u.id}: ${n} notes`);
}
// A mixed question (from 9.59) needs the rules of two or more units: "mix" names them, in the order on screen, it sits in
// the last of them, so none of its rules is met before it is taught, and its explanation ends with their names in brackets.
// Any other question belongs to the unit whose rule it tests, and has no unit in brackets.
const UNIT_TAG = { u01: "Essere & basics", u02: "Nouns & articles", u03: "Present tense", u04: "Irregular verbs", u05: "Verb tenses", u06: "Adjectives", u19: "Possessives", u07: "Numbers", u08: "Adverbs", u09: "Questions", u10: "Prepositions", u11: "Conjunctions", u12: "Subjunctive", u20: "Compound tenses", u13: "Object pronouns", u21: "Quantities", u14: "Formal & informal", u15: "Time", u16: "Longer sentences", u22: "Passive & causative", u18: "Colloquial Italian" };
{
  const tags = new Set(Object.values(UNIT_TAG)), order = content.units.map(u => u.id);
  for (const id of gramUnits) if (!UNIT_TAG[id]) problem("Mixed questions", `${id} has no name in UNIT_TAG (tools/check-content.js) for the brackets of a mixed question`);
  for (const it of allItems) {
    const where = `${it.id} (${it.unit})`, ends = String(it.explanation || "").match(/\(([^()]*)\)\s*$/);
    const named = ends ? ends[1].split(/\s*;\s*/) : [];
    if (it.mix === undefined) {
      if (named.length && named.every(t => tags.has(t))) problem("Mixed questions", `${where}: the explanation ends with (${ends[1]}), but the item has no "mix"`);
      continue;
    }
    count("mixed questions");
    const mix = arr(it.mix), odd = mix.filter(id => !gramUnits.has(id));
    if (!Array.isArray(it.mix) || odd.length || new Set(mix).size !== mix.length || mix.length < 2) { problem("Mixed questions", `${where}: "mix" must name two or more grammar units, each once: ${JSON.stringify(it.mix)}`); continue; }
    if (mix.some((id, i) => i && order.indexOf(id) < order.indexOf(mix[i - 1]))) problem("Mixed questions", `${where}: "mix" isn't in the order on screen: ${mix.join(", ")}`);
    const last = mix.reduce((x, y) => order.indexOf(y) > order.indexOf(x) ? y : x);
    if (it.unit !== last) problem("Mixed questions", `${where}: it draws on ${mix.join(", ")}, so it belongs in the last of them, ${last}`);
    const want = mix.map(id => UNIT_TAG[id]).join("; ");
    if (!ends || named.join("; ") !== want) problem("Mixed questions", `${where}: the explanation must end with (${want}), but ends “${String(it.explanation || "").slice(-60)}”`);
  }
}

/* ---------- 7. lessons and the Course review page: links, markup, tables ---------- */
function lessonTexts(L) { // every string in a lesson, with the section it sits in
  const out = [];
  const walk = (x, sec) => { if (typeof x === "string") out.push([sec, x]); else if (Array.isArray(x)) x.forEach(y => walk(y, sec)); else if (x && typeof x === "object") for (const [k, v] of Object.entries(x)) if (k !== "it") walk(v, sec); };
  walk(L.intro, 0);
  (L.sections || []).forEach((s, i) => { walk(s.h, i + 1); walk(s.b, i + 1); });
  return out;
}
const REVIEW = "review"; // the Course review page (from 9.59), as links name it: [[review#15|the course review]]
const pageOf = id => id === REVIEW ? app.COURSE_REVIEW : lessonOf(id);
const sectionCount = id => { const L = pageOf(id); return L ? (L.sections || []).length + (arr(units[id] && units[id].notes).length ? 1 : 0) : 0; };
for (const uid of Object.keys(units).concat(REVIEW)) {
  const L = pageOf(uid);
  if (!L) { if (gramUnits.has(uid)) look("Grammar units without a lesson", uid); continue; }
  if (uid !== REVIEW) count("lessons");
  for (const [sec, t] of lessonTexts(L)) {
    const where = `${uid} lesson §${sec}`;
    for (const m of t.matchAll(/\[\[([^\]]*)\]\]/g)) {
      count("lesson links");
      const [target, text] = m[1].split("|");
      const lm = target.match(/^(\w*)(?:#(.+))?$/);
      if (!lm) { problem("Broken lesson links", `${where}: [[${m[1]}]]`); continue; }
      const unit = lm[1] || uid, secRef = lm[2];
      if (!units[unit] && unit !== REVIEW) { problem("Broken lesson links", `${where}: unit “${unit}” does not exist in [[${m[1]}]]`); continue; }
      if (secRef == null) continue;
      if (!/^\d+$/.test(secRef)) { problem("Broken lesson links", `${where}: [[${m[1]}]] names a heading; built-in lessons must hold section numbers`); continue; }
      const n = Number(secRef), max = sectionCount(unit);
      if (!pageOf(unit)) problem("Broken lesson links", `${where}: [[${m[1]}]] points into ${unit}, which has no lesson`);
      else if (n < 1 || n > max) problem("Broken lesson links", `${where}: [[${m[1]}]] but ${unit} has ${max} sections`);
      const said = (text || "").match(/\bsection (\d+)\b/i);
      if (said && Number(said[1]) !== n) problem("Link text names the wrong section", `${where}: “${text}” points to section ${n}`);
    }
    const bare = t.replace(/\[\[[^\]]*\]\]/g, "");
    if (/\[\[|\]\]/.test(bare)) problem("Stray markup in lessons", `${where}: unmatched [[ or ]] in “${bare.slice(0, 80)}”`);
    const singles = bare.replace(/\*\*/g, "").match(/\*/g);
    if (singles && singles.length % 2) problem("Stray markup in lessons", `${where}: odd number of * in “${bare.slice(0, 80)}…”`);
    if (/\*\*\*/.test(bare)) look("Bold ending with italic", `${where}: “${bare.match(/.{0,30}\*\*\*.{0,10}/)[0]}”`);
  }
  (L.sections || []).forEach((s, i) => (s.b || []).forEach(b => {
    if (b && b.table) {
      count("lesson tables");
      const w = Math.max(arr(b.head).length, ...b.table.map(r => r.length));
      if (w > 5) problem("Tables wider than a label column plus four", `${uid} lesson §${i + 1}: ${w} columns`);
    }
  }));
}

// The Course review page: every grammar unit's lesson is linked from it, and each section is a choice in a line or two, one
// small table or a few bullets (or a table and then a few), then its links, short enough to read in a minute or so (the mistakes
// and the reading aside). From 9.61 every example has its English: under it ("\n~"), or as the row's first cell where the table
// goes from English to Italian (no heading over the first column); and the first section, at least, names its part.
{
  const L = app.COURSE_REVIEW, secs = L && L.sections, LONG = 240, ROWS = 10, BULLETS = 4;
  if (!Array.isArray(secs) || !secs.length) problem("Course review page", "no const COURSE_REVIEW = {…}; after LESSONS");
  else {
    if (units[REVIEW]) problem("Course review page", `a unit has the page's id, "${REVIEW}"`);
    if (!secs[0].part) problem("Course review page", "the first section names no part, so the contents has no groups");
    const linked = new Set(), linksIn = b => lessonTexts({ sections: [{ h: "", b }] }).flatMap(([, t]) => [...t.matchAll(/\[\[(\w+)#\d+/g)].map(m => m[1]));
    secs.forEach((s, i) => {
      const where = `§${i + 1} “${s.h}”`, to = linksIn(s.b), reading = (s.b || []).some(b => b && b.ex), fix = (s.b || []).some(b => b && b.fix);
      count("Course review sections"); to.forEach(id => linked.add(id));
      if (reading) return;
      if (!to.length) problem("Course review page", `${where} links to no lesson section`);
      for (const b of s.b || []) if (b && b.fix) b.fix.forEach(r => { if (!linksIn([r]).length) problem("Course review page", `${where}: “${r[0]}” links to no lesson section`); });
      if (fix) return;
      const tables = (s.b || []).filter(b => b && b.table), lists = (s.b || []).filter(b => b && b.list);
      if (!tables.length && !lists.length || tables.length > 1 || lists.length > 1 || tables.some(b => b.table.length > ROWS) || lists.some(b => b.list.length > BULLETS)) look("Course review page", `${where}: ${tables.map(b => b.table.length + " rows").concat(lists.map(b => b.list.length + " bullets")).join(", ") || "no table or list"}; keep to one table of up to ${ROWS} rows, up to ${BULLETS} bullets, or one of each`);
      for (const b of tables) if (!(b.it || []).length) problem("Course review page", `${where}: its table marks no column as Italian`);
        else if (b.it.includes(0) || (b.head || [])[0]) for (const r of b.table) for (const j of b.it) { count("Course review examples"); if (!/\n~/.test(r[j])) problem("Course review page", `${where}: “${r[j]}” has no English under it`); }
      const words = lessonTexts({ sections: [s] }).map(x => x[1].replace(/\[\[[^\]|]*\|?([^\]]*)\]\]/g, "$1")).join(" ").split(/\s+/).filter(w => /[\p{L}\d]/u.test(w)).length;
      if (words > LONG) look("Course review page", `${where}: ${words} words; keep a section under ${LONG}, about a minute's reading and its examples`);
    });
    for (const id of gramUnits) if (!linked.has(id)) problem("Course review page", `no section links to ${id}, ${units[id].title}`);
  }
}

/* ---------- 7b. the lesson section that teaches each item (ITEM_SECTIONS) ---------- */
// Every item of a unit with a lesson names the section that teaches it, by a unique start of its heading (another unit's
// as "u13#Where the pronouns"), or is listed with null, unlinked on purpose. tools/link-sections.js proposes links.
{
  const links = app.ITEM_SECTIONS;
  const plainH = (h) => String(h).replace(/\[\[[^\]|]*\|?([^\]]*)\]\]/g, "$1").replace(/\*+/g, "").trim();
  if (!links || typeof links !== "object") problem("Item links", "no const ITEM_SECTIONS = {…}; after LESSONS");
  else {
    for (const [uid, map] of Object.entries(links)) {
      if (!units[uid]) { problem("Item links", `ITEM_SECTIONS has a line for “${uid}”, which is not a unit`); continue; }
      if (!lessonOf(uid)) problem("Item links", `ITEM_SECTIONS has a line for ${uid}, which has no lesson`);
      for (const [id, link] of Object.entries(map || {})) {
        if (!content.items[id]) { problem("Item links", `${uid}: ${id} is not an item (removed or renamed? drop its link)`); continue; }
        if (content.items[id].unit !== uid) problem("Item links", `${id} is listed under ${uid} but belongs to ${content.items[id].unit}`);
        if (link === null) { count("items left unlinked"); continue; }
        count("item links");
        if (typeof link !== "string" || !link.trim()) { problem("Item links", `${id}: ${JSON.stringify(link)} is not a heading (or null)`); continue; }
        if (/^(\w+#)?\d+$/.test(link)) { problem("Item links", `${id}: “${link}” is a section number; name the section by the start of its heading`); continue; }
        if (app.sectionTarget(uid, link)) continue;
        const m = link.match(/^(?:(\w+)#)?(.+)$/), tu = m[1] || uid;
        if (m[1] && !units[tu]) { problem("Item links", `${id}: “${link}” names unit ${tu}, which does not exist`); continue; }
        const L = lessonOf(tu), hits = L ? (L.sections || []).filter(x => plainH(x.h).startsWith(m[2])).length : 0;
        problem("Item links", `${id}: “${link}” ${!L ? `points into ${tu}, which has no lesson` : hits ? `starts ${hits} headings in ${tu}; give more of the heading` : `starts no heading in ${tu}`}`);
      }
    }
    for (const u of Object.values(units)) {
      if (u.mode || !lessonOf(u.id)) continue;
      const map = links[u.id] || {};
      for (const it of content.byUnit[u.id] || []) if (!Object.prototype.hasOwnProperty.call(map, it.id)) problem("Items without a lesson link", `${it.id} (${u.id}): link it to the section that teaches it in ITEM_SECTIONS (node tools/link-sections.js ${u.id} --missing proposes one), or list it with null`);
    }
  }
  for (const it of allItems) if (it.section !== undefined) problem("Item links", `${it.id}: a built-in item keeps its link in ITEM_SECTIONS, not in a "section" field`);
}

/* ---------- 8. British spelling, and quotation marks ---------- */
// Common American spellings. Only the first gloss of a word must be British
// (later glosses may add the American word), so later glosses aren't checked.
const AMERICAN = /\b(colou?r(?<!colour)(s|ed|ful)?|favor(ite|ites|s|ed)?|honor(s|ed)?|neighbor(s|hood)?|behavior|labor|flavor|humor|center(s|ed)?|theater(s)?|gray|traveler|traveling|traveled|canceled|canceling|jewelry|program(?!m)|catalog|dialog|apartment(s)?|elevator|sidewalk|vacation(s)?|cell ?phone|parking lot|zip code|faucet|garbage|trash can|realiz(e|ed|es|ing)|organiz(e|ed|es|ing)|recogniz(e|ed|es|ing)|apologiz(e|ed|es|ing)|practicing|license|defense|offense|mom)\b/i;
const AMERICAN_OK = /\b(program(me)?s? (in|on) (a )?computer|computer program)\b/i;
// An English word named in an explanation or a note stands in “curly” quotation marks, never 'straight' ones (from 9.63), which
// an apostrophe looks just like: called with every English text below.
const STRAIGHT = /(^|[\s(\[])'([A-Za-z][^'"]*(?:'[a-z][^'"]*)*)'(?=[\s.,;:)?!\]]|$)/;
// Rules once worded too strongly, or in a way that isn't so, put right in the whole course at 9.65 (the guide, rule 7: one wording
// per rule): each pattern with the wording settled on. Add to the list when a wording is settled and the old one could come back.
const SETTLED = [
  [/\bkeeps? (?:the|its) h\b(?! of)/i, "stanco and dialogo have no h to keep: the plural adds one, or keeps the hard sound"],
  [/borrowed words never/i, "borrowed words don't take -s in Italian (a few are written with one)"],
  [/(?<!most )(?<!most of those )(?:nouns in -ie|-ie nouns) (?:don't|never) change/i, "most nouns in -ie don't change (la moglie, le mogli)"],
  [/(?<!usually )(?<!most )(?:a country|countries) takes? (?:the|an) article/i, "countries usually take the article (Cuba, Malta and Israele don't)"],
  [/-tore becomes -trice/i, "-tore usually becomes -trice (il dottore, la dottoressa)"],
  [/only (?:ever )?comes before a feminine/i, "un' only goes with a feminine noun (it can stand before an adjective: un'altra casa)"],
  // from 9.67, the regular -are verbs
  [/(?<!nearly )\b(?:every|an|all) infinitives? ends?\b/i, "nearly every infinitive ends in -are, -ere or -ire (tradurre, porre and alzarsi don't)"],
  [/only the dictionary form/i, "the infinitive has uses of its own (Viaggiare è bello): “lavorare is the infinitive; the verb needs its ending”"],
  [/(?<!in the present )the h appears only before i\b/i, "in the present only: the h is back before e in the future (giocherò)"],
  [/a clock time takes alle/i, "a clock time usually takes alle (all'una, a mezzogiorno)"],
  [/\bbuon before a masculine/i, "buono shortens to buon wherever the article would be un (un buono studente)"],
  // from 9.72, the verb tenses
  [/\binfix\b/i, "say it in plain words: -isc- appears in every form but noi and voi"],
  [/(?<!nearly )\beverything else takes\b/i, "nearly everything else takes avere (riuscire and durare take essere)"],
  [/\b(?:clock )?times are plural\b/i, "le tre is plural (sono le tre); l'una, mezzogiorno and mezzanotte aren't"],
  // from 9.73, the adjectives
  [/\bfeminine vowel\b/i, "say: a feminine noun starting with a vowel (quell'amica)"],
  [/\bbackpack/i, "rucksack, across the course (Grant, 9.74); backpack stays as a second meaning of the word card"],
  [/qualche\b[^.]*\bmeaning is plural\b/i, "the meaning of qualche is usually plural (qualche giorno verrò is some day or other)"],
  // from 9.75, the possessives
  [/\bfamily (?:member|word)s?(?: in the singular)?(?: before (?:a|the) possessive)? (?:drops?|loses?) (?:the|its|their) article/i, "a family member in the singular usually drops the article (mio fratello maggiore, but la mia sorella maggiore; mia mamma and la mia mamma)"],
  // from 9.76, the numbers
  [/(?<!usually )\bpercentages? takes? (?:the|a) (?:masculine )?article/i, "a percentage usually takes the masculine article (dieci per cento alone is right too)"],
  [/\btell(?:ing)? time\b/i, "British English: telling the time"],
  [/(?<!usually )(?<!, with )\bno \*?di\*? before the month/i, "usually no di before the month (il due di giugno is right, if old-fashioned)"],
];
// An English word named after “means” stands in “quotation marks” too: “sapevo means I knew” reads as broken English (backlog, B-48).
// A problem in the units put right by hand (add a unit once it is clean); the others are only counted, and wait for their own review.
// What follows may also be plain words about the meaning (means the same, means that…); English in brackets needs no marks.
const QUOTED_UNITS = new Set(["u06", "u07", "u19"]);
const UNQUOTED = /\b(?:means?|meaning) (?!“|the same\b|that\b|both\b|is\b|here\b|with\b|when\b|and\b|or\b|has\b|changes?\b|it\b|just\b)[a-zA-Z][^.;:“]{0,30}/;
function unquoted(it, where, s) {
  const m = String(s).replace(/“[^”]*”/g, "“”").replace(/\([^)]*\)/g, "").match(UNQUOTED);
  if (!m) return;
  if (QUOTED_UNITS.has(it.unit)) problem("English named without quotation marks", `${where}: ${m[0]} (put the English in “quotation marks”)`);
  else count("notes in units not yet reviewed for it that name English without quotation marks (B-48)");
}
function british(where, s) {
  for (const [re, say] of SETTLED) if (re.test(s)) problem("Wordings settled otherwise (the guide, rule 7)", `${where}: “${String(s).match(re)[0]}”: ${say}`);
  const q = String(s).match(STRAIGHT);
  if (q) problem("Straight quotation marks", `${where}: '${q[2]}' should be “${q[2]}”`);
  const m = String(s).match(AMERICAN);
  if (m && !AMERICAN_OK.test(s)) look("Possible American spellings", `${where}: “${m[0]}” in “${String(s).slice(0, 90)}”`);
}
for (const it of allItems) {
  const where = `${it.id} (${it.unit})`;
  if (arr(it.en).length) british(where + " first gloss", arr(it.en)[0]);
  if (!/^(fc|vb)/.test(it.unit)) for (const x of [it.explanation, it.note, ...["distractorNotes", "notes"].flatMap(k => Object.values(it[k] || {})), ...Object.values((it.cloze && it.cloze.notes) || {}),
    ...["options", "rows"].flatMap(k => arr(it[k]).map(o => o && o.note))]) if (x) unquoted(it, where, x);
  for (const k of ["explanation", "note", "prompt", "task", "cue", "lineEn"]) if (it[k]) british(where, it[k]);
  for (const v of Object.values(it.distractorNotes || {})) british(where, v);
  // the options too, from 9.67 (a wrong one may say anything, so only its quotation marks are looked at)
  if (it.type === "grammar_mc") for (const o of arr(it.options)) { const q = String(o).match(STRAIGHT); if (q) problem("Straight quotation marks", `${where} option: '${q[2]}' should be “${q[2]}”`); }
  for (const v of Object.values((it.cloze && it.cloze.notes) || {})) british(where, v);
  if (["spot", "reply", "ask", "place", "grid"].includes(it.type)) for (const v of Object.values(it.notes || {})) british(where, v);
  if (it.type === "ask") british(where, it.replyEn || "");
  if (it.type === "place") british(where, it.add || "");
  if (it.type === "multi") for (const o of arr(it.options)) british(where, o.note || "");
  if (it.type === "dialogue") { for (const l of arr(it.lines)) british(where, l[2] || ""); for (const n of arr(it.notes)) british(where, n || ""); }
  for (const r of arr(it.rows)) british(where, r.note || "");
  if (it.type === "match" && it.right === "en") for (const p of arr(it.pairs)) british(where, p[1]);
}
for (const u of Object.values(units)) arr(u.notes).forEach(n => british(`${u.id} notes`, n));
for (const uid of Object.keys(units).concat(REVIEW)) { const L = pageOf(uid); if (L) for (const [sec, t] of lessonTexts(L)) british(`${uid} lesson §${sec}`, t.replace(/\*[^*]+\*/g, "")); }

/* ---------- 9. verb forms ---------- */
const P6 = ["io", "tu", "lui/lei", "noi", "voi", "loro"];
const vg = {}; for (const v of VERB_GYM) vg[v.it] = v;
const vgForms = (v, tense) => v.f[VG_TENSES.indexOf(tense)];
const AUX_PP = { a: ["ho", "hai", "ha", "abbiamo", "avete", "hanno"], e: ["sono", "sei", "è", "siamo", "siete", "sono"] };
// The auxiliary of each compound tense: the passato prossimo takes the present, the trapassato prossimo the imperfetto,
// the futuro anteriore the futuro and the condizionale passato the condizionale (the compound tenses unit, from 9.28).
const AUX_OF = {
  passato_prossimo: AUX_PP,
  trapassato_prossimo: { a: ["avevo", "avevi", "aveva", "avevamo", "avevate", "avevano"], e: ["ero", "eri", "era", "eravamo", "eravate", "erano"] },
  futuro_anteriore: { a: ["avrò", "avrai", "avrà", "avremo", "avrete", "avranno"], e: ["sarò", "sarai", "sarà", "saremo", "sarete", "saranno"] },
  condizionale_passato: { a: ["avrei", "avresti", "avrebbe", "avremmo", "avreste", "avrebbero"], e: ["sarei", "saresti", "sarebbe", "saremmo", "sareste", "sarebbero"] },
};

// Pronominal verbs (alzarsi, metterci, andarsene, farcela) put pronouns in front of each form;
// strip them to check the verb itself: "mi alzo" → "alzo", "se n'è andato" → "è andato".
const PRONOMINAL = /^(.*r)(si|ci|ne|la|sene|sela|cela|cene)$/;
const baseInf = inf => { const m = inf.match(PRONOMINAL); return m ? m[1] + "e" : inf; };
const isPron = inf => PRONOMINAL.test(inf);
const strip = (f, pron) => pron ? String(f).replace(/^(?:(?:mi|ti|si|ci|vi|me|te|se|ce|ve) )?(?:(?:la|lo|li|le|ne) |[lnmtscv]')?/, "") : String(f);
// "andato/a" is one form with an agreement variant; "va'/vai" are two forms.
const variants = f => String(f).split("/").filter((part, i) => i === 0 || !/^[aeio]$/.test(part));

// The regular pattern: the app's own (from 9.31 one copy, regForms and regJoin in index.html, which also marks the forms that
// break it in the Verbs tables): the -are, -ere and -ire endings on the infinitive's stem, with the -are spelling rules
// (-care/-gare keep the hard sound, cerchi; -ciare/-giare drop the i before e or i, mangi, mangerò; other -iare verbs drop it
// before i unless it is stressed, studi but invii, so both are accepted there) and -isc-. The checks below compare the four
// tenses they always have; the subjunctives and the commands are checked by the rules further down, from the verb's forms.
const join = app.regJoin;
const REGULAR_CHECKED = new Set(["presente", "imperfetto", "futuro", "condizionale"]);
const regular = (inf, conj, tense) => REGULAR_CHECKED.has(tense) ? app.regForms(inf, conj, tense) : null;
const conjOfGroup = { "-are": "are", "-ere": "ere", "-ire": "ire", "-ire (-isc-)": "isc" };
const conjOfFam = { are: "are", cg: "are", iare: "are", ere: "ere", erepp: "ere", ire: "ire", irepp: "ire", isc: "isc" };
// Correct forms the regular pattern doesn't produce, checked by hand.
const REVIEWED = {
  sciare: "keeps its stressed i: scii, scierò",
  cucire: "keeps the i so the c stays soft: cucio, cuciono",
  sedere: "e becomes ie in the stressed forms (siedo, mi siedo); future siederò or sederò",
};

function compareRegular(where, inf, conj, tense, forms, note = "") {
  const base = baseInf(inf);
  const exp = regular(base, conj, tense);
  if (!exp) return;
  if (REVIEWED[base]) { count("forms of hand-reviewed verbs skipped"); return; }
  const diffs = [];
  forms.forEach((f, p) => {
    if (f === "—") return;
    count("forms checked against the regular rules");
    const got = variants(f).map(x => strip(x, isPron(inf)));
    if (got.some(g => exp[p].includes(g))) return;
    // A shortened future (vedere → vedrò, condizionale vedrei) keeps the -ere label, as in the
    // Verbs section, as long as the verb's note says so.
    if (conj === "ere" && /^(futuro|condizionale)$/.test(tense) && got.includes(base.slice(0, -3) + exp[p][0].slice(base.length - 2)) && /futur/i.test(note)) { count("shortened futures named in the note"); return; }
    diffs.push(`${P6[p]} “${f}” (pattern: ${exp[p][0]})`);
  });
  if (diffs.length) look("Verb forms that differ from the regular pattern", `${where}, labelled regular ${conj === "isc" ? "-ire (-isc-)" : "-" + conj}, ${tense.replace("_", " ")}: ${diffs.join("; ")}`);
}
// Compound tenses: the auxiliary fits the person, and the participle is the same in all six,
// agreeing where the auxiliary is essere.
function checkCompound(where, inf, forms, tense, pp, aux) {
  const AUX = AUX_OF[tense];
  forms.forEach((f, p) => {
    if (f === "—") return;
    count("compound forms checked");
    const bare = strip(f, isPron(inf));
    const sp = bare.indexOf(" ");
    const a = bare.slice(0, sp), part = bare.slice(sp + 1);
    if (![AUX.a[p], AUX.e[p]].includes(a) || (aux && a !== AUX[aux][p])) { problem("Compound tenses with the wrong auxiliary", `${where} ${tense} ${P6[p]}: “${f}”`); return; }
    if (!pp) return;
    const root = pp.slice(0, -1), sing = p < 3;
    const ok = a === AUX.a[p] ? [pp] : sing ? [root + "o/a", root + "o", root + "a"] : [root + "i/e", root + "i", root + "e"];
    if (!ok.includes(part)) problem("Compound tenses with the wrong participle", `${where} ${tense} ${P6[p]}: “${f}” (participle ${pp})`);
  });
}

// (a) The Verbs section itself: regular families follow the rules; compound tenses are well formed.
for (const v of VERB_GYM) {
  const where = `Verbs section: ${v.it}`;
  VG_TENSES.forEach((t, i) => {
    // only the imperativo may be missing: verbs whose commands aren't used in practice (potere, piacere) have none
    if (!v.f[i]) { if (t === "imperativo") count("Verbs section verbs without commands"); else problem("Verbs section gaps", `${where}: no ${t}`); return; }
    if (v.f[i].length !== 6) problem("Verb tables without six forms", `${where} ${t}`);
    if (t === "passato_prossimo") checkCompound(where, v.it, v.f[i], t, v.pp, v.aux);
    else if (conjOfFam[v.fam]) compareRegular(where, v.it, conjOfFam[v.fam], t, v.f[i]);
  });
}

// (a0) The compound tenses (from 9.33): the app builds them (compoundForms, the one copy) from a verb's auxiliary, participle
// and pronouns and the auxiliaries' own tables. Built for the passato prossimo, it must give every verb's own table in
// VERB_GYM exactly, which proves the method on all 500 verbs; and for 15 verbs every form of the five compound tenses must
// equal the tables below, written out by hand (andarsene, farcela and metterci among them, with their fixed pronouns).
const COMPOUND_BY_HAND = { // trapassato prossimo | futuro anteriore | condizionale passato | congiuntivo passato | congiuntivo trapassato
  essere: ["ero stato/a, eri stato/a, era stato/a, eravamo stati/e, eravate stati/e, erano stati/e",
    "sarò stato/a, sarai stato/a, sarà stato/a, saremo stati/e, sarete stati/e, saranno stati/e",
    "sarei stato/a, saresti stato/a, sarebbe stato/a, saremmo stati/e, sareste stati/e, sarebbero stati/e",
    "sia stato/a, sia stato/a, sia stato/a, siamo stati/e, siate stati/e, siano stati/e",
    "fossi stato/a, fossi stato/a, fosse stato/a, fossimo stati/e, foste stati/e, fossero stati/e"],
  avere: ["avevo avuto, avevi avuto, aveva avuto, avevamo avuto, avevate avuto, avevano avuto",
    "avrò avuto, avrai avuto, avrà avuto, avremo avuto, avrete avuto, avranno avuto",
    "avrei avuto, avresti avuto, avrebbe avuto, avremmo avuto, avreste avuto, avrebbero avuto",
    "abbia avuto, abbia avuto, abbia avuto, abbiamo avuto, abbiate avuto, abbiano avuto",
    "avessi avuto, avessi avuto, avesse avuto, avessimo avuto, aveste avuto, avessero avuto"],
  andare: ["ero andato/a, eri andato/a, era andato/a, eravamo andati/e, eravate andati/e, erano andati/e",
    "sarò andato/a, sarai andato/a, sarà andato/a, saremo andati/e, sarete andati/e, saranno andati/e",
    "sarei andato/a, saresti andato/a, sarebbe andato/a, saremmo andati/e, sareste andati/e, sarebbero andati/e",
    "sia andato/a, sia andato/a, sia andato/a, siamo andati/e, siate andati/e, siano andati/e",
    "fossi andato/a, fossi andato/a, fosse andato/a, fossimo andati/e, foste andati/e, fossero andati/e"],
  venire: ["ero venuto/a, eri venuto/a, era venuto/a, eravamo venuti/e, eravate venuti/e, erano venuti/e",
    "sarò venuto/a, sarai venuto/a, sarà venuto/a, saremo venuti/e, sarete venuti/e, saranno venuti/e",
    "sarei venuto/a, saresti venuto/a, sarebbe venuto/a, saremmo venuti/e, sareste venuti/e, sarebbero venuti/e",
    "sia venuto/a, sia venuto/a, sia venuto/a, siamo venuti/e, siate venuti/e, siano venuti/e",
    "fossi venuto/a, fossi venuto/a, fosse venuto/a, fossimo venuti/e, foste venuti/e, fossero venuti/e"],
  fare: ["avevo fatto, avevi fatto, aveva fatto, avevamo fatto, avevate fatto, avevano fatto",
    "avrò fatto, avrai fatto, avrà fatto, avremo fatto, avrete fatto, avranno fatto",
    "avrei fatto, avresti fatto, avrebbe fatto, avremmo fatto, avreste fatto, avrebbero fatto",
    "abbia fatto, abbia fatto, abbia fatto, abbiamo fatto, abbiate fatto, abbiano fatto",
    "avessi fatto, avessi fatto, avesse fatto, avessimo fatto, aveste fatto, avessero fatto"],
  alzarsi: ["mi ero alzato/a, ti eri alzato/a, si era alzato/a, ci eravamo alzati/e, vi eravate alzati/e, si erano alzati/e",
    "mi sarò alzato/a, ti sarai alzato/a, si sarà alzato/a, ci saremo alzati/e, vi sarete alzati/e, si saranno alzati/e",
    "mi sarei alzato/a, ti saresti alzato/a, si sarebbe alzato/a, ci saremmo alzati/e, vi sareste alzati/e, si sarebbero alzati/e",
    "mi sia alzato/a, ti sia alzato/a, si sia alzato/a, ci siamo alzati/e, vi siate alzati/e, si siano alzati/e",
    "mi fossi alzato/a, ti fossi alzato/a, si fosse alzato/a, ci fossimo alzati/e, vi foste alzati/e, si fossero alzati/e"],
  andarsene: ["me n'ero andato/a, te n'eri andato/a, se n'era andato/a, ce n'eravamo andati/e, ve n'eravate andati/e, se n'erano andati/e",
    "me ne sarò andato/a, te ne sarai andato/a, se ne sarà andato/a, ce ne saremo andati/e, ve ne sarete andati/e, se ne saranno andati/e",
    "me ne sarei andato/a, te ne saresti andato/a, se ne sarebbe andato/a, ce ne saremmo andati/e, ve ne sareste andati/e, se ne sarebbero andati/e",
    "me ne sia andato/a, te ne sia andato/a, se ne sia andato/a, ce ne siamo andati/e, ve ne siate andati/e, se ne siano andati/e",
    "me ne fossi andato/a, te ne fossi andato/a, se ne fosse andato/a, ce ne fossimo andati/e, ve ne foste andati/e, se ne fossero andati/e"],
  farcela: ["ce l'avevo fatta, ce l'avevi fatta, ce l'aveva fatta, ce l'avevamo fatta, ce l'avevate fatta, ce l'avevano fatta",
    "ce l'avrò fatta, ce l'avrai fatta, ce l'avrà fatta, ce l'avremo fatta, ce l'avrete fatta, ce l'avranno fatta",
    "ce l'avrei fatta, ce l'avresti fatta, ce l'avrebbe fatta, ce l'avremmo fatta, ce l'avreste fatta, ce l'avrebbero fatta",
    "ce l'abbia fatta, ce l'abbia fatta, ce l'abbia fatta, ce l'abbiamo fatta, ce l'abbiate fatta, ce l'abbiano fatta",
    "ce l'avessi fatta, ce l'avessi fatta, ce l'avesse fatta, ce l'avessimo fatta, ce l'aveste fatta, ce l'avessero fatta"],
  metterci: ["ci avevo messo, ci avevi messo, ci aveva messo, ci avevamo messo, ci avevate messo, ci avevano messo",
    "ci avrò messo, ci avrai messo, ci avrà messo, ci avremo messo, ci avrete messo, ci avranno messo",
    "ci avrei messo, ci avresti messo, ci avrebbe messo, ci avremmo messo, ci avreste messo, ci avrebbero messo",
    "ci abbia messo, ci abbia messo, ci abbia messo, ci abbiamo messo, ci abbiate messo, ci abbiano messo",
    "ci avessi messo, ci avessi messo, ci avesse messo, ci avessimo messo, ci aveste messo, ci avessero messo"],
  finire: ["avevo finito, avevi finito, aveva finito, avevamo finito, avevate finito, avevano finito",
    "avrò finito, avrai finito, avrà finito, avremo finito, avrete finito, avranno finito",
    "avrei finito, avresti finito, avrebbe finito, avremmo finito, avreste finito, avrebbero finito",
    "abbia finito, abbia finito, abbia finito, abbiamo finito, abbiate finito, abbiano finito",
    "avessi finito, avessi finito, avesse finito, avessimo finito, aveste finito, avessero finito"],
  passare: ["avevo passato, avevi passato, aveva passato, avevamo passato, avevate passato, avevano passato",
    "avrò passato, avrai passato, avrà passato, avremo passato, avrete passato, avranno passato",
    "avrei passato, avresti passato, avrebbe passato, avremmo passato, avreste passato, avrebbero passato",
    "abbia passato, abbia passato, abbia passato, abbiamo passato, abbiate passato, abbiano passato",
    "avessi passato, avessi passato, avesse passato, avessimo passato, aveste passato, avessero passato"],
  nascere: ["ero nato/a, eri nato/a, era nato/a, eravamo nati/e, eravate nati/e, erano nati/e",
    "sarò nato/a, sarai nato/a, sarà nato/a, saremo nati/e, sarete nati/e, saranno nati/e",
    "sarei nato/a, saresti nato/a, sarebbe nato/a, saremmo nati/e, sareste nati/e, sarebbero nati/e",
    "sia nato/a, sia nato/a, sia nato/a, siamo nati/e, siate nati/e, siano nati/e",
    "fossi nato/a, fossi nato/a, fosse nato/a, fossimo nati/e, foste nati/e, fossero nati/e"],
  piacere: ["ero piaciuto/a, eri piaciuto/a, era piaciuto/a, eravamo piaciuti/e, eravate piaciuti/e, erano piaciuti/e",
    "sarò piaciuto/a, sarai piaciuto/a, sarà piaciuto/a, saremo piaciuti/e, sarete piaciuti/e, saranno piaciuti/e",
    "sarei piaciuto/a, saresti piaciuto/a, sarebbe piaciuto/a, saremmo piaciuti/e, sareste piaciuti/e, sarebbero piaciuti/e",
    "sia piaciuto/a, sia piaciuto/a, sia piaciuto/a, siamo piaciuti/e, siate piaciuti/e, siano piaciuti/e",
    "fossi piaciuto/a, fossi piaciuto/a, fosse piaciuto/a, fossimo piaciuti/e, foste piaciuti/e, fossero piaciuti/e"],
  morire: ["ero morto/a, eri morto/a, era morto/a, eravamo morti/e, eravate morti/e, erano morti/e",
    "sarò morto/a, sarai morto/a, sarà morto/a, saremo morti/e, sarete morti/e, saranno morti/e",
    "sarei morto/a, saresti morto/a, sarebbe morto/a, saremmo morti/e, sareste morti/e, sarebbero morti/e",
    "sia morto/a, sia morto/a, sia morto/a, siamo morti/e, siate morti/e, siano morti/e",
    "fossi morto/a, fossi morto/a, fosse morto/a, fossimo morti/e, foste morti/e, fossero morti/e"],
  potere: ["avevo potuto, avevi potuto, aveva potuto, avevamo potuto, avevate potuto, avevano potuto",
    "avrò potuto, avrai potuto, avrà potuto, avremo potuto, avrete potuto, avranno potuto",
    "avrei potuto, avresti potuto, avrebbe potuto, avremmo potuto, avreste potuto, avrebbero potuto",
    "abbia potuto, abbia potuto, abbia potuto, abbiamo potuto, abbiate potuto, abbiano potuto",
    "avessi potuto, avessi potuto, avesse potuto, avessimo potuto, aveste potuto, avessero potuto"],
};
{
  for (const v of VERB_GYM) {
    count("verbs whose passato prossimo compoundForms rebuilds");
    const got = app.compoundForms(v, "passato_prossimo");
    if (!got || got.join(", ") !== v.f[1].join(", ")) problem("Compound tenses: compoundForms disagrees with the Verbs section", `${v.it} passato prossimo: built “${(got || []).join(", ")}”, the table has “${v.f[1].join(", ")}”`);
  }
  for (const [inf, rows] of Object.entries(COMPOUND_BY_HAND)) {
    if (!vg[inf]) { problem("Compound tenses written by hand", `${inf} is not in VERB_GYM`); continue; }
    app.COMPOUND_TENSES.forEach((t, k) => {
      const want = rows[k].split(", "), got = app.compoundForms(vg[inf], t) || [];
      want.forEach((w, p) => { count("compound forms checked against the hand-written tables"); if (got[p] !== w) problem("Compound tenses: compoundForms disagrees with the hand-written tables", `${inf} ${t.replace(/_/g, " ")} ${P6[p]}: built “${got[p]}”, by hand “${w}”`); });
    });
  }
  if (Object.keys(COMPOUND_BY_HAND).length !== 15) problem("Compound tenses written by hand", `expected 15 verbs, found ${Object.keys(COMPOUND_BY_HAND).length}`);
  // the units' compound tables (the tenses unit's trapassato, the compound tenses unit's three, the subjunctive unit's
  // congiuntivo passato) must agree with what the Verbs section builds for the same verb
  for (const it of allItems.filter(i => i.type === "verb" && vg[i.it])) for (const t of app.COMPOUND_TENSES) {
    const forms = it.forms && it.forms[t]; if (!Array.isArray(forms)) continue;
    const got = app.compoundForms(vg[it.it], t);
    forms.forEach((f, p) => { count("unit compound forms checked against compoundForms"); if (f !== got[p]) problem("Compound tenses: a unit disagrees with compoundForms", `${it.id} (${it.unit}) ${t.replace(/_/g, " ")} ${P6[p]}: the unit has “${f}”, compoundForms builds “${got[p]}”`); });
  }
}

const STARE = { presente_progressivo: ["sto", "stai", "sta", "stiamo", "state", "stanno"], passato_progressivo: ["stavo", "stavi", "stava", "stavamo", "stavate", "stavano"] };
// (a0b) The gerund and stare + gerund (from 9.33): gerundOf builds every gerund on the stem of the verb's imperfetto. Where
// that differs from the infinitive's stem + -ando or -endo (fare → facendo, and every -rre verb), the gerund must be in the list
// below, written by hand; the longer sentences unit's progressive tables and its lesson must agree; and progressiveForms must
// give the tables written out by hand for five verbs, the pronouns before stare and joined to the gerund.
const GERUND_BY_HAND = { fare: "facendo", rifare: "rifacendo", farcela: "facendocela", dire: "dicendo", disdire: "disdicendo", bere: "bevendo",
  tradurre: "traducendo", produrre: "producendo", ridurre: "riducendo", introdurre: "introducendo", condurre: "conducendo",
  proporre: "proponendo", supporre: "supponendo", comporre: "componendo", distrarre: "distraendo", riempire: "riempiendo" };
const LESSON_GERUNDS = { parlare: "parlando", prendere: "prendendo", dormire: "dormendo", finire: "finendo", capire: "capendo", pulire: "pulendo", fare: "facendo", dire: "dicendo",
  bere: "bevendo", tradurre: "traducendo", essere: "essendo", avere: "avendo", andare: "andando", uscire: "uscendo", venire: "venendo" }; // the u16 lesson's, The gerund: forms
const PROGRESSIVE_BY_HAND = { // the presente progressivo, the pronouns before stare | joined to the gerund
  parlare: "sto parlando, stai parlando, sta parlando, stiamo parlando, state parlando, stanno parlando",
  alzarsi: "mi sto alzando, ti stai alzando, si sta alzando, ci stiamo alzando, vi state alzando, si stanno alzando | sto alzandomi, stai alzandoti, sta alzandosi, stiamo alzandoci, state alzandovi, stanno alzandosi",
  andarsene: "me ne sto andando, te ne stai andando, se ne sta andando, ce ne stiamo andando, ve ne state andando, se ne stanno andando | sto andandomene, stai andandotene, sta andandosene, stiamo andandocene, state andandovene, stanno andandosene",
  farcela: "ce la sto facendo, ce la stai facendo, ce la sta facendo, ce la stiamo facendo, ce la state facendo, ce la stanno facendo | sto facendocela, stai facendocela, sta facendocela, stiamo facendocela, state facendocela, stanno facendocela",
  metterci: "ci sto mettendo, ci stai mettendo, ci sta mettendo, ci stiamo mettendo, ci state mettendo, ci stanno mettendo | sto mettendoci, stai mettendoci, sta mettendoci, stiamo mettendoci, state mettendoci, stanno mettendoci",
};
{
  for (const v of VERB_GYM) {
    count("gerunds built");
    const g = app.gerundOf(v), base = baseInf(v.it);
    if (!g) { problem("Gerunds", `${v.it}: gerundOf builds none`); continue; }
    const byStem = /(are|ere|ire)$/.test(base) ? base.slice(0, -3) + (/are$/.test(base) ? "ando" : "endo") : null;
    if (GERUND_BY_HAND[v.it]) { count("gerunds checked against the hand-written list"); if (g.full !== GERUND_BY_HAND[v.it]) problem("Gerunds that disagree with the hand-written list", `${v.it}: built “${g.full}”, by hand “${GERUND_BY_HAND[v.it]}”`); }
    else if (g.bare !== byStem) problem("Gerunds off the infinitive's stem, not checked by hand", `${v.it}: “${g.bare}” (the infinitive's stem gives “${byStem || "nothing"}”); if it is right, add it to GERUND_BY_HAND`);
  }
  for (const k of Object.keys(GERUND_BY_HAND)) if (!vg[k]) problem("Gerunds that disagree with the hand-written list", `${k} is not in VERB_GYM`);
  const u16 = JSON.stringify(LESSONS.u16 || {});
  for (const [inf, ger] of Object.entries(LESSON_GERUNDS)) {
    count("gerunds checked against the longer sentences unit's lesson");
    if (!u16.includes(ger)) problem("Gerunds and the longer sentences unit", `the lesson no longer gives ${ger} (${inf}); update LESSON_GERUNDS with it`);
    if (vg[inf] && app.gerundOf(vg[inf]).full !== ger) problem("Gerunds and the longer sentences unit", `${inf}: the lesson gives “${ger}”, gerundOf builds “${app.gerundOf(vg[inf]).full}”`);
  }
  for (const it of allItems.filter(i => i.type === "verb" && i.forms && vg[i.it])) for (const t of Object.keys(STARE)) {
    const forms = it.forms[t]; if (!Array.isArray(forms)) continue;
    const ger = app.gerundOf(vg[it.it]).bare, want = t === "presente_progressivo" ? app.progressiveForms(vg[it.it]).map(x => x.main) : STARE[t].map(st => st + " " + ger);
    forms.forEach((f, p) => { count("unit progressive forms checked against gerundOf"); if (f !== want[p]) problem("Gerunds and the longer sentences unit", `${it.id} ${t} ${P6[p]}: the unit has “${f}”, the gerund built gives “${want[p]}”`); });
  }
  for (const [inf, text] of Object.entries(PROGRESSIVE_BY_HAND)) {
    const [main, alt] = text.split(" | ").map(x => x.split(", ")), got = app.progressiveForms(vg[inf]);
    main.forEach((w, p) => { count("progressive forms checked against the hand-written tables"); if (got[p].main !== w || (got[p].alt || undefined) !== (alt ? alt[p] : undefined)) problem("stare + gerund: progressiveForms disagrees with the hand-written tables", `${inf} ${P6[p]}: built “${got[p].main}”${got[p].alt ? " | “" + got[p].alt + "”" : ""}, by hand “${w}”${alt ? " | “" + alt[p] + "”" : ""}`); });
  }
  for (const k of app.STARE_SKIP) if (!vg[k]) problem("stare + gerund", `STARE_SKIP names ${k}, which is not in VERB_GYM`);
}

// (a0c) Which preposition a verb takes (from 9.33): each entry of a verb's takes is [a, di, da or "" (none), an Italian example,
// its English, and the words between the verb and the preposition where there are any (avere bisogno di)]. The preposition
// stands right after a form of the verb (the app's own takesFind, so the drill blanks exactly what is checked here); for
// none, the next word is no preposition. Then every claim the grammar units and the Verbs section's notes make about the
// preposition a verb takes before an infinitive must be one of that verb's entries.
{
  const PREPS = ["a", "di", "da", ""], words = (x) => String(x).split(/\s+/).filter(Boolean);
  let withTakes = 0;
  for (const v of VERB_GYM) {
    if (v.takes === undefined) continue;
    withTakes++;
    if (!Array.isArray(v.takes) || !v.takes.length) { problem("Prepositions (takes)", `${v.it}: takes must be a list of [preposition, Italian, English]`); continue; }
    v.takes.forEach((e, k) => {
      count("preposition examples checked");
      const tag = `${v.it} takes ${k + 1}`;
      if (!Array.isArray(e) || e.length < 3 || e.length > 4 || !PREPS.includes(e[0]) || typeof e[1] !== "string" || typeof e[2] !== "string" || (e.length === 4 && typeof e[3] !== "string")) { problem("Prepositions (takes)", `${tag}: write it as ["a", "di", "da" or "", Italian, English] (and the words between, if any)`); return; }
      const at = app.takesFind(v, e), toks = words(e[1]).map(normalize);
      if (at < 0) problem("Prepositions (takes): no form of the verb before the preposition", `${tag}: “${e[1]}” has no form of ${v.it}${e[3] ? " + “" + e[3] + "”" : ""} followed by another word`);
      else if (e[0] && toks[at] !== e[0]) problem("Prepositions (takes): the preposition isn't right after the verb", `${tag}: “${e[1]}” has “${toks[at]}” after the verb, not ${e[0]}`);
      else if (!e[0] && /^(a|ad|di|da)$/.test(toks[at])) problem("Prepositions (takes): the preposition isn't right after the verb", `${tag}: “${e[1]}” is listed with none, but ${toks[at]} follows the verb`);
      if (!e[2].trim()) problem("Prepositions (takes)", `${tag}: no English`);
      else { const m = e[2].match(AMERICAN); if (m && !AMERICAN_OK.test(e[2])) problem("Prepositions (takes): American spelling", `${tag}: “${m[0]}” in “${e[2]}”`); }
      for (const x of [e[1], e[2]]) if (/"/.test(x)) problem("Straight quotation marks in sentences", `${tag}: ${x}`);
      if (words(e[1]).length > 9) problem("Prepositions (takes): examples over 9 words", `${tag}: “${e[1]}”`);
    });
  }
  count("verbs with prepositions (takes)", withTakes);
  if (withTakes < 75) look("Prepositions (takes)", `only ${withTakes} verbs have takes; the aim is about 80`);
  // the claims elsewhere: [verb, preposition, where]
  const claims = [], V = "([a-zàèéìòù]+(?:are|ere|ire|rre|rsi))";
  const say = (verb, prep, where) => { if (vg[verb]) claims.push([verb, prep, where]); };
  const scan = (text, where) => {
    for (const m of text.matchAll(new RegExp(`\\b${V} (a|di) \\+ (?:an? )?infinitive`, "g"))) say(m[1], m[2], where);
    for (const m of text.matchAll(new RegExp(`\\b${V} takes (a|di) before an infinitive`, "g"))) say(m[1], m[2], where);
    for (const m of text.matchAll(new RegExp(`\\b${V} (?:takes|\\+) (?:a|the) bare infinitive|\\b${V} \\+ infinitive with no link word|\\b${V} takes the infinitive with no link word`, "g"))) say(m[1] || m[2] || m[3], "", where);
    for (const m of text.matchAll(/\b((?:[a-z]+, )*[a-z]+) and ([a-z]+) take a bare infinitive/g)) for (const x of m[1].split(", ").concat(m[2])) say(x, "", where);
  };
  for (const it of allItems) {
    if (!gramUnits.has(it.unit)) continue;
    const where = `${it.id} (${it.unit})`;
    scan(JSON.stringify(it).replace(/\\"/g, '"'), where);
    if (it.type === "sort" && /before the infinitive/.test(it.prompt || "")) for (const r of it.rows || []) {
      const grp = { a: "a", di: "di", nothing: "" }[r.group];
      if (grp === undefined) continue;
      if (vg[r.it]) say(r.it, grp, where); else { const m = String(r.note || "").match(new RegExp(`^${V} takes (a|di)\\b`)); if (m) say(m[1], m[2], where); }
    }
    if (it.type === "grammar_mc") {
      const q = String(it.prompt || "");
      let m = q.match(/^Which (?:verb )?(?:takes|needs) (a|di) before an infinitive\?$/);
      if (m) { say(it.answer, m[1], where); const o = String(it.explanation || "").match(/the others take (a|di)\b/); if (o) for (const x of it.options) if (x !== it.answer) say(x, o[1], where); }
      m = q.match(/^([a-z]+) \+ infinitive takes:$/); if (m) say(m[1], it.answer === "nothing" ? "" : it.answer, where);
    }
  }
  for (const v of VERB_GYM) if (v.note) scan(v.note, `the Verbs section's note on ${v.it}`);
  for (const [verb, prep, where] of claims) {
    count("claims about prepositions checked against takes");
    const v = vg[verb];
    if (!v.takes) look("Prepositions: the units name a verb that has no takes", `${where} says ${verb} takes ${prep || "nothing"} before an infinitive`);
    else if (!v.takes.some(e => e[0] === prep)) problem("Prepositions: a unit and takes disagree", `${where} says ${verb} takes ${prep || "nothing"} before an infinitive; takes has ${v.takes.map(e => e[0] || "nothing").join(", ")}`);
  }
}

// (a0d) The passato remoto, for reading (from 9.33): passatoRemoto builds the regular forms; it must give the tables below,
// written out by hand. Every verb the reference shows it for whose family is irregular (aux, irr, erepp, comp, futs, contr,
// pron) is either in PASSATO_REMOTO, written by hand, or listed below as regular after all. The hand-written ones follow
// the 1-3-3 pattern (io, lui/lei and loro on one stem: feci, fece, fecero; tu, noi and voi from the imperfetto's stem:
// facesti, facemmo, faceste), but for the few named; any not yet reviewed by hand is listed for review.
const PR_REGULAR_BY_HAND = {
  parlare: "parlai, parlasti, parlò, parlammo, parlaste, parlarono",
  cercare: "cercai, cercasti, cercò, cercammo, cercaste, cercarono",
  mangiare: "mangiai, mangiasti, mangiò, mangiammo, mangiaste, mangiarono",
  credere: "credei/credetti, credesti, credé/credette, credemmo, credeste, crederono/credettero",
  ripetere: "ripetei, ripetesti, ripeté, ripetemmo, ripeteste, ripeterono",
  dovere: "dovei/dovetti, dovesti, dové/dovette, dovemmo, doveste, doverono/dovettero",
  dormire: "dormii, dormisti, dormì, dormimmo, dormiste, dormirono",
  finire: "finii, finisti, finì, finimmo, finiste, finirono",
  alzarsi: "mi alzai, ti alzasti, si alzò, ci alzammo, vi alzaste, si alzarono",
  andarsene: "me ne andai, te ne andasti, se ne andò, ce ne andammo, ve ne andaste, se ne andarono",
  farcela: "ce la feci, ce la facesti, ce la fece, ce la facemmo, ce la faceste, ce la fecero",
};
const PR_REGULAR_AFTER_ALL = new Set(["andare", "uscire", "potere", "dovere", "salire", "andarsene"]); // irregular families, regular in the passato remoto: checked by hand
// the hand-written tables reviewed by hand: all 40 at 9.33, by a reviewer who hadn't written them (perdere and bere then gained
// their less common standard forms, perdei/perdetti and bevetti); a table added later is listed for review until it is added here
const PR_REVIEWED = new Set(("essere avere fare stare dare venire dire volere sapere prendere mettere scrivere leggere chiudere rispondere chiedere decidere sorridere perdere dispiacere "
  + "correre spendere bere rimanere tenere scegliere piacere rivedere vincere rifare piangere scendere rompere accendere ridere nascondere discutere vedere nascere vivere").split(" "));
const PR_NOT_133 = new Set(["essere"]), PR_TU_OWN = new Set(["essere", "stare", "dare"]); // fui, fu, furono; stesti, desti, fosti
{
  const PR = app.PASSATO_REMOTO || {}, REG_FAMS = new Set(["are", "cg", "iare", "ere", "ire", "isc", "refl"]);
  const shown = VERB_GYM.slice(0, app.PR_COUNT).concat(app.PR_EXTRA.map(x => vg[x]).filter(Boolean));
  for (const [inf, text] of Object.entries(PR_REGULAR_BY_HAND)) {
    const got = app.passatoRemoto(vg[inf]) || [];
    text.split(", ").forEach((w, p) => { count("passato remoto forms checked against the hand-written tables"); if (got[p] !== w) problem("Passato remoto: passatoRemoto disagrees with the hand-written tables", `${inf} ${P6[p]}: built “${got[p]}”, by hand “${w}”`); });
  }
  for (const v of shown) {
    count("passato remoto tables shown");
    const base = baseInf(v.it), fam = v.fam;
    if (!app.passatoRemoto(v)) problem("Passato remoto", `${v.it}: no table built`);
    else if (!PR[base] && !REG_FAMS.has(fam) && !PR_REGULAR_AFTER_ALL.has(v.it)) problem("Passato remoto: an irregular family not decided by hand", `${v.it} (${fam}): write its passato remoto in PASSATO_REMOTO, or, if it is regular after all, add it to PR_REGULAR_AFTER_ALL`);
  }
  for (const [inf, forms] of Object.entries(PR)) {
    count("passato remoto tables written by hand");
    if (!vg[inf] && !VERB_GYM.some(v => baseInf(v.it) === inf)) problem("Passato remoto", `PASSATO_REMOTO has ${inf}, which no verb in VERB_GYM is built on`);
    else if (!shown.some(v => baseInf(v.it) === inf)) look("Passato remoto: written but never shown", `${inf} is beyond the verbs the reference shows the passato remoto for`);
    if (!Array.isArray(forms) || forms.length !== 6 || forms.some(f => typeof f !== "string" || !f)) { problem("Passato remoto", `${inf}: six forms, as strings`); continue; }
    const alts = forms.map(f => f.split("/"));
    if (!PR_NOT_133.has(inf)) alts[0].forEach((io, k) => { // io, lui/lei and loro on one stem (a regular -ei beside them: perdei, perdé, perderono)
      const x = io.replace(/i$/, ""), reg = /ei$/.test(io) ? [io.slice(0, -2) + "é", io.slice(0, -2) + "erono"] : [x + "e", x + "ero"];
      if (alts[2][k] !== reg[0] || alts[5][k] !== reg[1]) problem("Passato remoto: not the 1-3-3 pattern", `${inf}: ${io}, ${alts[2][k]}, ${alts[5][k]} don't share one stem (${x}-: ${x}e, ${x}ero)`);
    });
    const impf = vg[inf] && String(vg[inf].f[2][0]).replace(/vo$/, "");
    if (impf && !PR_TU_OWN.has(inf)) [[1, "sti"], [3, "mmo"], [4, "ste"]].forEach(([p, e]) => { if (forms[p] !== impf + e) problem("Passato remoto: tu, noi or voi not regular", `${inf} ${P6[p]}: “${forms[p]}”, the imperfetto's stem gives “${impf + e}”`); });
    if (!PR_REVIEWED.has(inf)) look("Passato remoto written by hand, to review", `${inf}: ${forms.join(", ")}`);
  }
}

// (a1) The Verbs section's English: the From English drill shows a verb's first gloss and accepts every verb
// that lists it, so verbs sharing a first gloss must be true synonyms. Pairs checked by hand:
const SAME_FIRST_GLOSS = new Set(["buttare/lanciare", "capire/comprendere", "chiedere/domandare", "cominciare/iniziare", "credere/ritenere",
  "cucinare/cuocere", "dimenticare/dimenticarsi", "mandare/inviare", "notare/accorgersi", "restituire/rendere", "ricordare/ricordarsi",
  "spostare/muovere", "stare/restare/rimanere"]);
{
  const byGloss = {};
  for (const v of VERB_GYM) {
    const en0 = String(arr(v.en)[0] || "");
    if (!/^to /.test(en0)) problem("Verbs section glosses", `${v.it}: the first gloss “${en0}” should start with “to” (it is the From English prompt)`);
    (byGloss[en0.toLowerCase()] = byGloss[en0.toLowerCase()] || []).push(v.it);
    // a verb flagged as taking both auxiliaries is skipped by the essere-or-avere question, so its note must say when each is used
    if (v.both && !(/essere/.test(v.note || "") && /avere/.test(v.note || ""))) problem("Verbs section glosses", `${v.it}: takes both auxiliaries, but its note doesn't say when essere and when avere`);
  }
  for (const [g, list] of Object.entries(byGloss)) if (list.length > 1 && !SAME_FIRST_GLOSS.has(list.join("/"))) look("Verbs sharing a first gloss (From English accepts both)", `“${g}”: ${list.join(", ")}; if they aren't true synonyms, add a bracket to one gloss, otherwise add them to SAME_FIRST_GLOSS`);
}

// (a2) Reflexive verbs, and compound verbs labelled -ere or -ire: the verb inside the pronouns
// follows the rules of its conjugation too (an -ire verb may take -isc-, as its io form shows).
for (const v of VERB_GYM) {
  const comp = v.fam === "comp" && conjOfGroup[v.group];
  if (v.fam !== "refl" && !comp) continue;
  const base = baseInf(v.it);
  const io = strip(v.f[0][0], isPron(v.it));
  const conj = comp ? conjOfGroup[v.group] : /are$/.test(base) ? "are" : /ere$/.test(base) ? "ere" : /isco$/.test(io) ? "isc" : "ire";
  VG_TENSES.forEach((t, i) => { if (t !== "passato_prossimo" && v.f[i]) compareRegular(`Verbs section: ${v.it}`, v.it, conj, t, v.f[i], v.note); });
}

// (b) The units: agree with the Verbs section, follow the rules, and the derived tenses
// (subjunctive, imperative, progressive) follow from the verb's other forms.
const CONG_PRES_IRR = ["sia", "abbia", "sappia", "dia", "stia", "debba", "vada", "faccia", "rifaccia"];
const IRR_SUBJ = new Set(CONG_PRES_IRR.concat(CONG_PRES_IRR.map(x => x + "no")));
const IMPER_TU_IRR = ["sii", "abbi", "sappi", "di'", "va'", "fa'", "da'", "sta'", "vai", "fai", "dai", "stai", "rifai"];
const IMPER_VOI_IRR = ["siate", "abbiate", "sappiate"];
const CONG_IMPF_IRR = { essere: "fo", dare: "de", stare: "ste" };
// Commands of pronominal verbs other than reflexives, checked by hand: the pronouns join the end of
// tu, noi and voi (va' + te + ne → vattene) and go before Lei and Loro.
const PRON_COMMANDS = { andarsene: "—, vattene, se ne vada, andiamocene, andatevene, se ne vadano" };
const CONG_AUX = { ho: "abbia", hai: "abbia", ha: "abbia", abbiamo: "abbiamo", avete: "abbiate", hanno: "abbiano", sono: null, sei: "sia", "è": "sia", siamo: "siamo", siete: "siate" };

// Present subjunctive from the present: the io stem + -i (regular -are verbs) or -a (all others),
// noi as in the present, voi from noi, loro from the singular.
function congPresRule(presB, areLike) {
  const io = presB[0].replace(/o$/, ""), noi = presB[3];
  const sing = areLike ? join(io, "i", true) : [io + "a"];
  return [sing, sing, sing, [noi], [noi.replace(/iamo$/, "iate")], sing.map(s => s + "no")];
}

// The Verbs section's commands and subjunctives go through the same checks as the units' (vgCheck marks
// them, so they are not compared with themselves). Their group follows the family: -are families take the
// -are rules, the irregular families (irr, comp, contr, pron, aux) take the -a subjunctive.
const VG_DERIVED = ["imperativo", "congiuntivo_presente", "congiuntivo_imperfetto"];
const vgCheckItems = VERB_GYM.map(v => {
  const forms = {};
  for (const t of VG_DERIVED) if (vgForms(v, t)) forms[t] = vgForms(v, t);
  const group = ["are", "cg", "iare"].includes(v.fam) ? "-are" : conjOfFam[v.fam] || v.fam === "refl" ? undefined : "irregular";
  return { id: `Verbs section: ${v.it}`, unit: "vb", it: v.it, group, forms, vgCheck: true };
});
for (const it of allItems.filter(i => i.type === "verb").concat(vgCheckItems)) {
  const where = it.vgCheck ? it.id : `${it.id} (${it.unit})`;
  const ref = vg[it.it], pron = isPron(it.it), base = baseInf(it.it);
  const tenses = it.forms || {};
  const conj = conjOfGroup[it.group] || (ref && conjOfFam[ref.fam]) || null;
  const areLike = conj === "are" || (!conj && it.group !== "irregular" && /are$/.test(base));
  const pres = tenses.presente || (ref && vgForms(ref, "presente"));
  const presB = pres && pres.map(f => strip(variants(f)[0], pron));
  const impf = tenses.imperfetto || (ref && vgForms(ref, "imperfetto"));
  const pp = tenses.passato_prossimo || (ref && vgForms(ref, "passato_prossimo"));
  const cpRule = presB && congPresRule(presB, areLike);
  count("unit verbs");
  for (const [t, forms] of Object.entries(tenses)) {
    if (!Array.isArray(forms) || forms.length !== 6) { problem("Verb tables without six forms", `${where} ${t}`); continue; }
    if (ref && VG_TENSES.includes(t) && !it.vgCheck) {
      if (!vgForms(ref, t)) { problem("Verb forms that disagree with the Verbs section", `${where} ${t}: the unit has this tense, the Verbs section has none`); continue; }
      vgForms(ref, t).forEach((g, p) => {
        count("forms shared with the Verbs section");
        if (forms[p] !== g) problem("Verb forms that disagree with the Verbs section", `${where} ${t} ${P6[p]}: unit has “${forms[p]}”, Verbs section has “${g}”`);
      });
    }
    if (conjOfGroup[it.group] || /^(reflexive|-rsi)$/.test(it.group)) { if (conj) compareRegular(where, it.it, conj, t, forms, it.note); }
    if (AUX_OF[t]) checkCompound(where, it.it, forms, t, ref && ref.pp, ref && ref.aux);
    if (t === "congiuntivo_presente" && cpRule && REVIEWED[base]) count("forms of hand-reviewed verbs skipped");
    else if (t === "congiuntivo_presente" && cpRule) {
      forms.forEach((f, p) => {
        if (f === "—") return;
        count("subjunctive forms checked");
        const g = variants(f).map(x => strip(x, pron));
        if (g.some(x => cpRule[p].includes(x))) return;
        if (g.some(x => IRR_SUBJ.has(x))) { count("irregular subjunctive forms (reviewed by hand, per the guide)"); return; }
        look("Subjunctive forms that differ from the rule", `${where} presente ${P6[p]}: “${f}”, the rule gives “${cpRule[p][0]}”`);
      });
    }
    if (t === "congiuntivo_imperfetto" && impf) {
      const stem = CONG_IMPF_IRR[it.it] || strip(impf[0], pron).replace(/vo$/, "");
      const exp = ["ssi", "ssi", "sse", "ssimo", "ste", "ssero"].map(e => stem + e);
      forms.forEach((f, p) => {
        if (f === "—") return;
        count("subjunctive forms checked");
        if (!variants(f).map(x => strip(x, pron)).includes(exp[p])) look("Subjunctive forms that differ from the rule", `${where} imperfetto ${P6[p]}: “${f}”, the rule gives “${exp[p]}”`);
      });
    }
    if (t === "congiuntivo_passato" && pp) {
      forms.forEach((f, p) => {
        if (f === "—") return;
        count("subjunctive forms checked");
        const src = String(pp[p]);
        const aux = src.split(" ").find(w => w in CONG_AUX);
        const exp = src.replace(new RegExp("(^| )" + aux + "(?= )"), "$1" + (aux === "sono" ? (p === 0 ? "sia" : "siano") : CONG_AUX[aux]));
        if (f !== exp) look("Subjunctive forms that differ from the rule", `${where} passato ${P6[p]}: “${f}”, the rule gives “${exp}”`);
      });
    }
    // Imperative: tu from the present (-are verbs: the lui form; others: the tu form), Lei and
    // loro from the present subjunctive, noi and voi as in the present. A reflexive pronoun is
    // joined to the end of tu, noi and voi, and goes before Lei and loro.
    if (t === "imperativo" && !presB) look("Imperatives with nothing to check against", `${where}: no present tense here or in the Verbs section, so “${forms.slice(1).join(", ")}” went unchecked`);
    if (t === "imperativo" && PRON_COMMANDS[it.it]) {
      if (forms.join(", ") === PRON_COMMANDS[it.it]) count("pronominal commands checked by hand");
      else problem("Imperative forms that differ from the rule", `${where}: “${forms.join(", ")}”, checked by hand as “${PRON_COMMANDS[it.it]}”`);
    } else if (t === "imperativo" && presB) {
      const cp = tenses.congiuntivo_presente ? tenses.congiuntivo_presente.map(f => strip(variants(f)[0], pron)) : null;
      const refl = /si$/.test(it.it);
      const lei = cp ? [cp[2]] : cpRule[2], loro = cp ? [cp[5]] : cpRule[5];
      const raw = [[], [/are$/.test(base) ? presB[2] : presB[1]], lei, [presB[3]], [presB[4]], loro];
      const exp = raw.map((list, p) => list.map(b => !refl ? b : p === 1 ? b + "ti" : p === 3 ? b + "ci" : p === 4 ? b + "vi" : "si " + b));
      forms.forEach((f, p) => {
        if (p === 0) { if (f !== "—") problem("Imperatives with an io form", `${where}: “${f}”`); return; }
        if (f === "—") return;
        count("imperative forms checked");
        const g = variants(f).map(x => x.trim());
        if (g.some(x => exp[p].includes(x))) return;
        const bare = g.map(x => (refl ? x.replace(/(ti|ci|vi)$/, "").replace(/^si /, "") : x));
        if ((p === 1 && bare.some(x => IMPER_TU_IRR.includes(x))) || (p === 4 && bare.some(x => IMPER_VOI_IRR.includes(x))) || ((p === 2 || p === 5) && bare.some(x => IRR_SUBJ.has(x)))) { count("irregular imperative forms (reviewed by hand, per the guide)"); return; }
        look("Imperative forms that differ from the rule", `${where} ${P6[p]}: “${f}”, the rule gives “${exp[p][0]}”`);
      });
    }
    if (STARE[t]) {
      const ger = strip(forms[0], pron).split(" ").slice(1).join(" ");
      forms.forEach((f, p) => {
        count("progressive forms checked");
        const want = STARE[t][p] + " " + ger;
        if (strip(f, pron) !== want) problem("Progressive forms that don't match stare + gerund", `${where} ${t} ${P6[p]}: “${f}”, expected “${want}”`);
      });
      if (!/(ando|endo)$/.test(ger)) look("Progressive forms with an unusual gerund", `${where} ${t}: “${ger}”`);
    }
  }
}

/* ---------- 9b. the Verbs section's example sentences (VERB_SENTENCES) ---------- */
// Each verb's sentences, [tense, person, Italian, English, clue, also], as the content guide sets out (The Verbs section):
// one per tense the verb has, the form for that tense and person in the Italian as whole words in a row (the app's own
// vsFind, so the drills blank exactly what is checked here), the clue in the Italian, 4 to 9 words, British English, and
// no sentence twice or copied from a grammar unit. Rare words go to the look list: the ranks come from
// tools/pack-levels.js, and the words below, everyday ones the frequency list ranks low, have been reviewed.
if (app.VERB_SENTENCES) {
  const VS = app.VERB_SENTENCES, T8 = VG_TENSES.map(t => t.replace(/_/g, " ")), words = s => String(s).split(/\s+/).filter(Boolean);
  const { rankOf } = require("./pack-levels");
  const EVERYDAY = new Set(("signora signore subito figli figlie torta telegiornale lotteria cameriere camerieri professoressa trecento pulsante yoga puntuali puntuale cenare ceniamo raccomando timido pescare freschissimo"
    + " dubito stanchissima cartolina cartoline modulo ombrello sedici astronauta cornetto nuotare glielo grammatica morbido piova pizzeria zaino"
    + " guance raffreddore timida garage purché cuoco pigri bisognava postino zoo panettone conviene maglione atterrati ambulanza trasloco barista tortellini lasagne parcheggiato rileggeste cravatta cappotti peccatore"
    + " pigro prudente stivali cappotto pioveva auguro cassetto ascensore tango stanchissimo nevica zampa veterinario guanti nevicasse"
    + " sugo piccante marmellata camino condizionata gnocchi hobby erre ottocento"
    + " terrazza sciare tacchi navigatore pandemia ali pareva dentista campeggio scivola trattoria bocciati sospettava burocrazia gladiatori bullismo campanello campanella"
    + " diciotto preside vaccini zanzara ragno ballerina auguravo pianoforte gita fritta tiramisù ciliegie zampe spaghetti bagnata"
    + " fragole invito era dubitavo carbonara scontato ricomincerei basilico casetta epidemia annoiavo telefonare"
    + " gemelli sushi controllore tramonto semafori lockdown asciugamano presidi tondo"
    + " semaforo strisce vaccino formiche soffitto lottavano gesso palline candeline buffo infermiera suocera"
    + " pescatori bollette pioverà gemelle casco brindisi calmo eleganza fulmini insalata pesto"
    + " disturberai lavastoviglie bambole guasto frigo ricicla drago allegra asciutto vetrina ciclisti"
    + " merende gomito salotto poster bollirà pepe nevicava zucchine melanzane bollente spogliatoi parrucchiere cipolla umidità tosse scacchi lettino ingiusto lavatrice telefonava"
    + " campanile principiante termosifoni tatto capriccio crosta quaderni calze sorellina parcheggerai salatissimo riaprirete"
    + " barzelletta gentilezza infermiere anatre vespa gelato vulcano cugine fresche confetti gattino rubinetto caldaia caramelle coinquilino lenzuola asciugamani onomastico scudetto pompieri champagne esige sciocchezza"
    + " chiacchierare mattone stampante sportello preferibile tessera ragni cognata lavagna balena plurali distrazione oroscopo capitano crociera domattina elettricista baffi barbiere pediatra"
    + " novanta tredici soffitta buche doveroso inquina curriculum barbecue salsicce piccioni passanti sponsor quaranta scogli bagnino arcobaleno allergia concorso volontariato emoziona calcetto poltrona"
    + " studentesse maglioni costanza torte istruttore fastidioso castagne coperchio fagioli tasto tasti ricotta colorati ragù noci graffiti bucare prenotazione aosta carrello ghiacciata infermieri prosecco duramente brodo impasto"
    + " ombrellone siccità cuochi stagista chiosco triplo scorciatoia pistacchio commuove conchiglie gradino malinteso animatore pestassero bottoni sarta sarte orlo cucire timidi fortissimo rifugio jeans camerino paesino galline schiaffo abbandonati ritorno pagelle moduli suoceri riciclare fisso furgone stage indiscreto antipasto pedina ginnastica monolocale"
    + " dopodomani carrelli esigo rubata conveniva stampanti cavo televisore traslocato scontrino gonna quaderno sincerità menù erasmus importava riparte"
    + " duecento prenotazioni violino prof zanzare telefonando peggior scadrà antenne condominio buffet picnic ammalasse elettricisti furbi frenasse onestà signor quiz"
    + " bancomat pile esigeva microonde stufa zuppa bollire coi detesto congiuntivo atterra scrivania grembiule pigiama cactus giardiniere maleducato acustico fax calzini sandali tapparelle tovaglie").split(" "));
  const STOP = new Set("il lo la i gli le l' un uno una un' di a da in con su per tra fra e o che non si mi ti ci vi ne me te ce ve se del della dei delle dello degli al alla ai alle allo agli dal dalla dai dalle nel nella nei nelle sul sulla sui è ad ed".split(" "));
  const formOf = new Map(); for (const v of VERB_GYM) for (const t of v.f) for (const f of t || []) for (const w of words(f.replace(/\/\S+$/, ""))) if (!formOf.has(normalize(w))) formOf.set(normalize(w), v.it);
  const rank = w => Math.min(...[w, w.replace(/i$/, "o"), w.replace(/i$/, "io"), w.replace(/e$/, "a"), w.replace(/i$/, "e"), w.replace(/a$/, "o"), w.replace(/essa$/, "e"), w.replace(/issim([oaie])$/, "$1"), w.replace(/^\p{L}+'/u, ""), w.replace(/([aei])ss(i|e|imo|ero)$/, "$1re")].map(x => rankOf(x)).concat(formOf.has(w) ? [rankOf(formOf.get(w))] : []));
  const NAMES = new Set("Anna Marco Luca Sara Giulia Paolo Chiara Elena Marta Davide Matteo Francesca Giorgio Laura Roberto Luigi Maria Giovanni Silvia Andrea Federica Simone Alessandro Valentina Stefano".split(" "));
  const SUBJ = /(^|\s)(che|se|magari|come se|nel caso|benché|sebbene|purché|affinché|perché|prima che|a meno che|senza che|qualunque|qualsiasi|chiunque|ovunque|dovunque|non importa (?:quando|cosa|quale|chi|dove|come))(\s|$)/i;
  const known = new Map(); // a sentence (normalised) → where it first is
  for (const it of allItems) {
    if (units[it.unit] && (units[it.unit].mode === "flashcards" || units[it.unit].mode === "verbs")) continue;
    for (const s of arr(it.it).concat(it.type === "transform" || it.type === "reply" ? arr(it.answer) : [], it.line ? [it.line] : [])) if (typeof s === "string") known.set(normalize(s), `${it.id} (a grammar-unit sentence)`);
  }
  let without = [];
  for (const v of VERB_GYM) if (!VS[v.it]) without.push(v.it);
  for (const [inf, list] of Object.entries(VS)) {
    const v = vg[inf];
    if (!v) { problem("Verb sentences", `“${inf}” is not a verb in VERB_GYM`); continue; }
    if (!Array.isArray(list)) { problem("Verb sentences", `${inf}: its value must be a list of sentences`); continue; }
    const has = new Set(), persons = new Set();
    list.forEach((s, k) => {
      count("verb sentences checked");
      const [t, p, itx, en, clue, also] = Array.isArray(s) ? s : [];
      const where = `${inf} sentence ${k + 1}`;
      if (!Array.isArray(s) || s.length < 5 || s.length > 6 || typeof itx !== "string" || typeof clue !== "string") { problem("Verb sentences", `${where}: write it as [tense, person, Italian, English, clue] or [tense, person, Italian, English, clue, also]`); return; }
      if (!Number.isInteger(t) || t < 0 || t > 7) { problem("Verb sentences", `${where}: tense ${JSON.stringify(t)} is not 0–7`); return; }
      const tl = T8[t], tag = `${inf} ${tl}, ${t === 5 ? ["—", "tu", "Lei", "noi", "voi", "Loro"][p] : P6[p]}: “${itx}”`;
      if (!v.f[t]) { problem("Verb sentences", `${tag}: ${inf} has no ${tl}`); return; }
      if (!Number.isInteger(p) || p < 0 || p > 5 || !v.f[t][p] || v.f[t][p] === "—") { problem("Verb sentences", `${tag}: person ${JSON.stringify(p)} has no form in the ${tl}`); return; }
      has.add(t); persons.add(p);
      const item = content.items["vg-" + inf + "-" + VG_TENSES[t]];
      const hit = item && app.vsFind(item, p, itx);
      if (!hit) problem("Verb sentences: the form isn't in the sentence", `${tag}: needs “${v.f[t][p]}”${v.alts && v.alts[VG_TENSES[t]] && v.alts[VG_TENSES[t]][p] ? " or “" + v.alts[VG_TENSES[t]][p] + "”" : ""} as whole words in a row (no word between the auxiliary and the participle)`);
      if (typeof en !== "string" || !en.trim()) problem("Verb sentences", `${tag}: no English`);
      else { const m = en.match(AMERICAN); if (m && !AMERICAN_OK.test(en)) problem("Verb sentences: American spelling", `${tag}: “${m[0]}” in “${en}”`); }
      for (const x of [itx, en || ""]) if (/"/.test(x)) problem("Straight quotation marks in sentences", `${where}: ${x}`);
      const toks = words(itx).map(normalize);
      for (const part of clue.split("…").map(x => x.trim()).filter(Boolean)) {
        const cw = words(part).map(normalize);
        if (!toks.some((_, i) => cw.every((w, j) => toks[i + j] === w))) problem("Verb sentences: the clue isn't in the sentence", `${tag}: clue “${part}”`);
      }
      if (also !== undefined) {
        if (!Array.isArray(also) || !also.length) problem("Verb sentences", `${tag}: also must be a list of tense numbers (leave it out when there are none)`);
        else for (const a of also) if (a === t || !Number.isInteger(a) || !v.f[a]) problem("Verb sentences: also", `${tag}: also names ${a === t ? "the sentence's own tense" : Number.isInteger(a) && a >= 0 && a <= 7 ? "the " + T8[a] + ", which " + inf + " lacks" : JSON.stringify(a)}`);
      }
      const n = words(itx).length;
      if (n > 9) problem("Verb sentences over 9 words", `${tag} (${n} words)`);
      if (n < 4) look("Verb sentences under 4 words", tag);
      const key = normalize(itx);
      if (known.has(key)) problem("Verb sentences repeated", `${tag} is also ${known.get(key)}`);
      else known.set(key, `${inf} sentence ${k + 1}`);
      if (t === 5 && hit && hit.at > 0 && toks[hit.at - 1] === "non") problem("Verb sentences: negative commands", `${tag}: a negative tu command is non + the infinitive; write an affirmative command`);
      if (t >= 6 && hit && !SUBJ.test(words(itx).slice(0, hit.at).join(" "))) look("Verb sentences: a subjunctive without che or a conjunction before it", tag);
      const formW = new Set(hit ? words(hit.variant).map(normalize) : []);
      words(itx).forEach((w0, wi) => {
        const w = normalize(w0); if (!w || formW.has(w) || STOP.has(w) || EVERYDAY.has(w.replace(/^\p{L}+'(?=\p{L})/u, "")) || (wi > 0 && /^\p{Lu}/u.test(w0)) || NAMES.has(w0.replace(/[^\p{L}]/gu, ""))) return; // names aside
        if (/^\d+$/.test(w)) return; // a year or a number in figures
        const r = rank(w); if (r > 5000) look("Verb sentences: rare words", `${tag}: “${w}” (rank ${r >= 19000 ? "beyond 19,000" : r})`);
      });
    });
    const need = v.f.map((x, i) => x ? i : -1).filter(i => i >= 0 && !has.has(i));
    if (need.length) problem("Verb sentences: tenses without a sentence", `${inf}: no sentence for the ${need.map(i => T8[i]).join(", ")}`);
    if (persons.size < 4 && !/third person/i.test(v.note || "")) look("Verb sentences: few persons", `${inf}: only ${[...persons].map(p => P6[p]).join(", ")}`);
  }
  count("verbs with sentences", Object.keys(VS).length);
  // (9b2) The compound tenses' sentences (COMPOUND_SENTENCES, from 9.33): the same format and the same checks, the tense
  // being a place in COMPOUND_TENSES and the form compoundForms's (or its ne kept whole, or a second participle), found by the
  // app's own vsFind; each verb with sentences has one for every compound tense.
  const CS = app.COMPOUND_SENTENCES, CT = app.COMPOUND_TENSES;
  if (CS) for (const [inf, list] of Object.entries(CS)) {
    const v = vg[inf];
    if (!v) { problem("Compound sentences", `“${inf}” is not a verb in VERB_GYM`); continue; }
    if (!Array.isArray(list)) { problem("Compound sentences", `${inf}: its value must be a list of sentences`); continue; }
    const has = {}, persons = new Set();
    list.forEach((s, k) => {
      count("compound sentences checked");
      const [t, p, itx, en, clue, also] = Array.isArray(s) ? s : [];
      const where = `${inf} compound sentence ${k + 1}`;
      if (!Array.isArray(s) || s.length < 5 || s.length > 6 || typeof itx !== "string" || typeof clue !== "string") { problem("Compound sentences", `${where}: write it as [tense, person, Italian, English, clue] or [tense, person, Italian, English, clue, also]`); return; }
      if (!Number.isInteger(t) || t < 0 || t >= CT.length) { problem("Compound sentences", `${where}: tense ${JSON.stringify(t)} is not 0–${CT.length - 1}`); return; }
      if (!Number.isInteger(p) || p < 0 || p > 5) { problem("Compound sentences", `${where}: person ${JSON.stringify(p)} is not 0–5`); return; }
      const tl = CT[t].replace(/_/g, " "), tag = `${inf} ${tl}, ${P6[p]}: “${itx}”`, forms = app.compoundForms(v, CT[t]);
      has[t] = (has[t] || 0) + 1; persons.add(p);
      const alt = app.compoundForms(v, CT[t], true), alts = forms.map((f, q) => (alt && alt[q]) || (/\bn'/.test(f) ? f.replace(/\bn'/, "ne ") : null));
      const hit = app.vsFind({ forms, alts }, p, itx);
      if (!hit) problem("Compound sentences: the form isn't in the sentence", `${tag}: needs “${forms[p]}” as whole words in a row (no word between the auxiliary and the participle)`);
      if (typeof en !== "string" || !en.trim()) problem("Compound sentences", `${tag}: no English`);
      else { const m = en.match(AMERICAN); if (m && !AMERICAN_OK.test(en)) problem("Compound sentences: American spelling", `${tag}: “${m[0]}” in “${en}”`); }
      for (const x of [itx, en || ""]) if (/"/.test(x)) problem("Straight quotation marks in sentences", `${where}: ${x}`);
      const toks = words(itx).map(normalize);
      for (const part of clue.split("…").map(x => x.trim()).filter(Boolean)) {
        const cw = words(part).map(normalize);
        if (!toks.some((_, i) => cw.every((w, j) => toks[i + j] === w))) problem("Compound sentences: the clue isn't in the sentence", `${tag}: clue “${part}”`);
      }
      if (also !== undefined && (!Array.isArray(also) || !also.length || also.some(a => a === t || !Number.isInteger(a) || a < 0 || a >= CT.length))) problem("Compound sentences: also", `${tag}: also must list other compound tenses by number (leave it out when there are none)`);
      const n = words(itx).length;
      if (n > 9) problem("Compound sentences over 9 words", `${tag} (${n} words)`);
      if (n < 4) look("Compound sentences under 4 words", tag);
      const key = normalize(itx);
      if (known.has(key)) problem("Compound sentences repeated", `${tag} is also ${known.get(key)}`);
      else known.set(key, where);
      if (t >= 3 && hit && !SUBJ.test(words(itx).slice(0, hit.at).join(" ")) && !/(^|\s)non so (cosa|dove|se|chi|come|quando)(\s|$)/.test(words(itx).slice(0, hit.at).join(" ").toLowerCase())) look("Compound sentences: a subjunctive without che or a conjunction before it", tag);
      const formW = new Set(hit ? words(hit.variant).map(normalize) : []);
      words(itx).forEach((w0, wi) => {
        const w = normalize(w0); if (!w || formW.has(w) || STOP.has(w) || EVERYDAY.has(w.replace(/^\p{L}+'(?=\p{L})/u, "")) || (wi > 0 && /^\p{Lu}/u.test(w0)) || NAMES.has(w0.replace(/[^\p{L}]/gu, ""))) return;
        if (/^\d+$/.test(w)) return;
        const r = rank(w); if (r > 5000) look("Compound sentences: rare words", `${tag}: “${w}” (rank ${r >= 19000 ? "beyond 19,000" : r})`);
      });
    });
    const need = CT.map((x, i) => i).filter(i => !has[i]);
    if (need.length) problem("Compound sentences: tenses without a sentence", `${inf}: no sentence for the ${need.map(i => CT[i].replace(/_/g, " ")).join(", ")}`);
    if (persons.size < 4) look("Compound sentences: few persons", `${inf}: only ${[...persons].map(q => P6[q]).join(", ")}`);
  }
  if (CS) count("verbs with compound sentences", Object.keys(CS).length);
  // From 9.24 every verb in VERB_GYM has its sentences, so a verb without them (a new verb, or one whose line was lost) is a
  // problem, not just worth a look: the New verb card, the answer panel and the two sentence drills all need one
  if (without.length) problem("Verb sentences: verbs without sentences", `${without.length} of ${VERB_GYM.length}: ${without.join(", ")} (in VERB_GYM order)`);
}

/* ---------- 10. release notes: CHANGES and CHANGELOG.md ---------- */
// Every version says what changed twice: in CHANGES beside APP_VERSION, shown once on Today as What's new (so one or two
// plain sentences), and in its line at the top of CHANGELOG.md (newest first).
{
  const changes = (code.match(/^const CHANGES = ("(?:[^"\\]|\\.)*");/m) || [])[1];
  if (changes == null) problem("Release notes", "no const CHANGES = \"…\"; beside APP_VERSION (What's new on Today)");
  else {
    const text = String(vm.runInNewContext(changes)).trim();
    const sentences = text.split(/(?<=[.!?])\s+/).filter(Boolean).length;
    if (!text) problem("Release notes", "CHANGES is empty: say in a sentence or two what this version changes");
    else if (sentences > 2 || text.length > 280) problem("Release notes", `CHANGES should be one or two plain sentences (it has ${sentences} sentences, ${text.length} characters)`);
    if (/[<>]/.test(text)) problem("Release notes", "CHANGES is plain text, without HTML");
  }
  const logFile = [path.join(path.dirname(file), "CHANGELOG.md"), path.join(__dirname, "..", "CHANGELOG.md")].find(f => fs.existsSync(f));
  const versions = logFile ? [...fs.readFileSync(logFile, "utf8").matchAll(/^- \*\*([^*]+)\*\*/gm)].map(m => m[1]) : [];
  if (!logFile) problem("Release notes", "no CHANGELOG.md beside index.html");
  else if (versions[0] !== appVersion) problem("Release notes", `the newest line in CHANGELOG.md is for ${versions[0] || "no version"}, not ${appVersion}: add this version's line at the top`);
  else if (new Set(versions).size !== versions.length) problem("Release notes", "CHANGELOG.md has two lines for the same version");
}

/* ---------- 11. layout: one entry per line ---------- */
// The content constants are laid out one unit, item, note, lesson section, verb and alias per line
// (tools/format-content.js), so a pull request shows a change as the lines it changes, and
// add-items and edit-items, which write that layout, change only the lines they mean to.
try {
  const layout = require("./lib/content-source");
  for (const name of layout.contentNames(html)) {
    if (layout.findLiteral(html, name).text !== layout.formatConstant(name, layout.parseLiteral(html, name))) problem("Layout", `${name} is not laid out one entry per line: run node tools/format-content.js`);
  }
} catch (e) { problem("Layout", e.message); }

// Each fault of tools/test-the-tests.js changes an exact piece of index.html: when that piece is rewritten the fault tests nothing,
// and until 9.73 only the run of an hour every Monday noticed. Not on the broken copies that test makes itself.
if (!process.env.TEST_THE_TESTS && path.resolve(file) === path.join(__dirname, "..", "index.html")) {
  const r = require("child_process").spawnSync(process.execPath, [path.join(__dirname, "test-the-tests.js"), "--texts"], { encoding: "utf8" });
  if (r.status) for (const l of (r.stdout + r.stderr).trim().split("\n")) problem("A fault whose text has changed (write it again in tools/test-the-tests.js)", l);
}

/* ---------- report ---------- */
const LIMIT = 40;
function printGroup(title, group) {
  const kinds = Object.keys(group);
  const total = kinds.reduce((n, k) => n + group[k].length, 0);
  console.log(`\n${title}: ${total}`);
  for (const k of kinds.sort()) {
    console.log(`\n  ${k} (${group[k].length})`);
    const list = VERBOSE ? group[k] : group[k].slice(0, LIMIT);
    for (const m of list) console.log("    - " + m);
    if (list.length < group[k].length) console.log(`    … and ${group[k].length - list.length} more (run with --verbose to see all)`);
  }
  return total;
}
console.log(`Content check for ${path.relative(process.cwd(), file) || file} (app version ${appVersion || "?"})`);
console.log("Checked: " + Object.entries(stats).map(([k, v]) => `${v} ${k}`).join(", "));
const nProblems = printGroup("PROBLEMS", found.problem);
printGroup("WORTH A LOOK", found.look);
console.log(nProblems ? `\n${nProblems} problem(s) found.` : "\nNo problems found.");
process.exit(nProblems ? 1 : 0);
