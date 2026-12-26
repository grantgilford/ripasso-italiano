#!/usr/bin/env node
/*
  Tries answers a learner might type on an item, through the app's own answer checker (from 9.63), so a
  review knows which right answers are refused before adding any, and that they are taken afterwards.

  Usage:  node tools/try-answers.js ID "answer" ["another answer" …] [--refused] [path/to/index.html]
          node tools/try-answers.js --file tries.json [--refused] [--json]

    ID "answer" …   one item and the answers to try on it
    --file F        many at once: { "ID": ["answer", …], … } (F may be - for standard input)
    --refused       print only the answers that some exercise refuses
    --json          one line of JSON per answer: { id, answer, ok, tries: [{ kind, boxes, given, ok, note, … }] }

  For every exercise of the item where the learner types (at boxes 0, 1, 2, 3 and 5, and in the follow-up
  to a new item), it says whether the answer is taken and with what note, or which answer the panel would
  show beside it. Each exercise is built by makeExercise and answered through answerTyped (or, for boxes in
  a sentence or a grid, checkAnswer as those screens call it), with a new device's settings.

  What to write as the answer:
    a sentence      the whole sentence, or only what goes in its blank: either is tried in the blank and as
                    the translation ("tanto stanco" in Sono {molto stanco}. is also tried as Sono tanto
                    stanco.). A whole sentence that doesn't fit round the blank (or a short one with its full stop or
                    question mark: "Sei Marco?" for {Sei} tu Marco?) is tried as a translation only.
                    Word order is tried too, when the answer uses only words among its tiles.
    a transform     the whole rewrite; Build the rewrite's tiles are tried as word order's are
    endings, grid   the boxes in reading order, with | between them ("e | he"), or, for endings, the
                    whole sentence
    spot            the fix, typed after tapping the mistake
    place           the whole finished sentence (Add it); the gap it would tap is shown
    a word          the Italian (typed recall) or the English (What does it mean?): each is tried where that
                    language is typed, and an answer that is right in one of the two counts as right
    reply, ask      the whole reply or question

  Listen and type takes only the sentence it plays, so it is left out; so are the article, plural and
  agreement drills, whose answers come from the item's forms. Changes nothing in index.html. Exits with
  code 0 whatever the answers do (1 when an item doesn't exist or an answer can't be tried).
*/
"use strict";
const fs = require("fs");
const path = require("path");
const { openApp, seeded, hash } = require("./lib/node-app");

const args = process.argv.slice(2), VALUED = ["--file"];
const opt = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : null; };
const REFUSED = args.includes("--refused"), JSON_OUT = args.includes("--json");
const plain = args.filter((a, i) => !a.startsWith("--") && !VALUED.includes(args[i - 1]));
const htmlAt = plain.findIndex(a => a.endsWith(".html"));
const file = htmlAt >= 0 ? path.resolve(plain.splice(htmlAt, 1)[0]) : undefined;
const tries = opt("--file") ? JSON.parse(fs.readFileSync(opt("--file") === "-" ? 0 : opt("--file"), "utf8")) : plain.length > 1 ? { [plain[0]]: plain.slice(1) } : null;
if (!tries) { console.log("Usage: node tools/try-answers.js ID \"answer\" [\"another answer\" …] [--refused] [index.html]\n       node tools/try-answers.js --file tries.json [--refused] [--json]"); process.exit(1); }

const app = openApp({ file, names: "parseCloze, placeTokens, itemLabel" });
const { arr, normalize, deaccent, checkAnswer, parseCloze } = app, content = app.content();
app.clock.t = Date.UTC(2026, 10, 10, 9, 0);
app.setListen(() => false);
app.reset();

const BOXES = [0, 1, 2, 3, 5], RUNS = 40; // 40 builds of an item at a box give every kind it has there (the rarest is about one in ten)
const DERIVED = ["article", "plural", "agreement"]; // answered from the item's forms
const LABEL = { cloze: "Fill in the blank", translate: "Translate", bank: "Word order", transform: "Transform", transformBank: "Build the rewrite", recall: "Typed recall", meanType: "What does it mean?",
  reply: "Write the reply", ask: "Write the question", place: "Add it", spot: "Spot the mistake, the fix", endings: "Complete the endings", grid: "Fill the grid", conjugation: "Conjugation", flashcard: "Flashcard", number: "Number", clock: "Clock", preparticle: "Preposition + article" };

// Every exercise of the item where something is typed (or built from tiles), once each, with the boxes it is met at.
function exercisesOf(item) {
  const out = new Map();
  const add = (ex, where) => {
    if (!ex || DERIVED.includes(ex.typeKey)) return;
    if (!(ex.mode === "typed" || ex.mode === "bank" || ex.mode === "fields" || ex.mode === "grid" || (ex.mode === "spot" && ex.fix))) return;
    const key = ex.typeKey + "|" + (ex.mode === "bank" ? "" : JSON.stringify(ex.accepted) + (ex.tense || "") + (ex.person != null ? ex.person : ""));
    if (!out.has(key)) out.set(key, { ex, where: [] });
    const w = out.get(key).where; if (!w.includes(where)) w.push(where);
  };
  for (const box of BOXES) {
    app.setRandom(seeded(hash(item.id + "|" + box)));
    for (let k = 0; k < RUNS; k++) add(app.makeExercise(item, { box, due: 0, lapses: 0, lastSeen: 0, lastWrong: 0, seenCount: box ? 3 : 0, lastRight: 0 }), "box " + box);
    if (app.isFlashUnit(item.unit)) { // a card is typed both ways: English for the Italian, as a new device asks, and Italian for the English (from 9.65)
      const s = app.progress().settings, was = s.fcDir; s.fcDir = "en-it";
      add(app.makeExercise(item, { box, due: 0, lapses: 0, lastSeen: 0, lastWrong: 0, seenCount: box ? 3 : 0, lastRight: 0 }), "box " + box); s.fcDir = was;
    }
  }
  for (let k = 0; k < RUNS; k++) add(app.makeExercise(item, { box: 0, due: 0, lapses: 0, lastSeen: 0, lastWrong: 0, seenCount: 1, lastRight: 0 }, "production"), "follow-up");
  return [...out.values()];
}
const boxesText = (where) => { const n = where.filter(w => w.startsWith("box ")).map(w => w.slice(4)); return [n.length ? (n.length > 1 ? "boxes " : "box ") + n.join(", ") : "", where.includes("follow-up") ? "follow-up" : ""].filter(Boolean).join("; "); };

// A sentence and its blanks: a whole sentence gives what it has in each blank (null where it doesn't fit round them); what goes in the blank gives the sentence.
const words = (s) => normalize(s).split(" ").filter(Boolean);
const lit = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
function inBlanks(text, sentence) {
  const cz = parseCloze(text), src = cz.parts.map(p => words(p).map(w => lit(deaccent(w))).join(" "));
  const m = deaccent(normalize(sentence)).match(new RegExp("^" + src.map((p, i) => (i && p ? "\\s*" : "") + p + (i < cz.blanks.length ? (p ? "\\s*" : "") + "(.+?)" : "")).join("") + "$"));
  if (!m) return null;
  const n = normalize(sentence), d = deaccent(n); let at = 0; // the same letters with their accents, as typed
  return m.slice(1).map(b => { const i = d.indexOf(b, at); at = i + b.length; return d.length === n.length ? n.slice(i, at) : b; });
}
function filled(text, blanks) { const cz = parseCloze(text); return cz.parts.map((p, i) => p + (i < cz.blanks.length ? blanks[i] : "")).join("").replace(/(['’]) +(?=\p{L})/gu, "$1"); }

const verdict = (fb) => fb.retry ? { ok: false, note: "Try again: " + fb.retry } : fb.ok ? { ok: true, note: fb.note || "" } : { ok: false, note: [fb.closest ? "the panel shows “" + fb.closest + "”" : "", fb.note || ""].filter(Boolean).join("; ") };
function tryOn(item, ex, answer) { // [what was typed, the verdict], or [null, why it can't be tried here]
  if (ex.mode === "bank") {
    const want = words(answer), tiles = ex.tokens.map(t => t.n);
    for (const w of want) { const i = tiles.indexOf(w); if (i < 0) return [null, null]; tiles.splice(i, 1); }
    return [answer, { ok: ex.targetSeqs.some(t => t.join(" ") === want.join(" ")), note: "" }];
  }
  if (ex.mode === "fields" || ex.mode === "grid") {
    const boxes = ex.mode === "fields" ? ex.cz.blanks : ex.boxes.map(b => b.accepted);
    const given = answer.includes("|") || boxes.length === 1 && !(ex.mode === "fields" && inBlanks(item.text, answer)) ? answer.split("|").map(s => s.trim()) : ex.mode === "fields" ? inBlanks(item.text, answer) : null;
    if (!given || given.length !== boxes.length) return [null, `it has ${boxes.length} boxes: write what goes in each, with | between them`];
    const r = given.map((g, i) => checkAnswer(g, boxes[i], { typos: false }));
    return [given.join(" | "), { ok: r.every(x => x.ok), note: r.map((x, i) => x.ok ? x.note : `box ${i + 1} takes ${boxes[i].join(" or ")}`).filter(Boolean).join("; ") }];
  }
  if (ex.typeKey === "cloze" || ex.typeKey === "translate") {
    const text = item.cloze && item.cloze.text, n = text ? parseCloze(text).blanks.length : 0;
    let blanks = text ? inBlanks(text, answer) : null, whole = answer;
    const short = text && words(answer).length <= Math.max(2, words(arr(item.it)[0]).length * 0.6);
    if (!blanks && short && !/[.?!…]\s*$/.test(answer)) { // what goes in the blank, or a sentence far from the item's
      blanks = n === 1 ? [answer] : answer.includes("|") ? answer.split("|").map(s => s.trim()) : words(answer).length === n ? answer.trim().split(/\s+/) : null;
      if (blanks && blanks.length !== n) blanks = null;
      if (blanks) whole = filled(text, blanks);
    }
    if (ex.typeKey === "translate") return [whole, verdict(app.answer(ex, whole))];
    return blanks ? [blanks.join(" "), verdict(app.answer(ex, blanks.join(" ")))] : [null, "it doesn't fit round the blank, so it is tried as the translation only"];
  }
  return [answer, verdict(app.answer(ex, answer))];
}

let failed = 0;
for (const [id, list] of Object.entries(tries)) {
  const item = content.items[id];
  if (!item) { failed++; console.log(JSON_OUT ? JSON.stringify({ id, problem: "no such item" }) : `${id}: no such item`); continue; }
  const exs = exercisesOf(item), lines = [];
  for (const answer of arr(list)) {
    app.reset(); // each answer meets a new device: nothing kept from the one before
    const out = [];
    for (const { ex, where } of exs) {
      const [given, r] = tryOn(item, ex, answer);
      if (given == null) { if (r) out.push({ kind: ex.typeKey, boxes: boxesText(where), skipped: r }); continue; }
      out.push(Object.assign({ kind: ex.typeKey, boxes: boxesText(where), given }, ex.typeKey === "flashcard" ? { way: ex.english ? "into English" : "into Italian" } : {}, r));
    }
    const tried = out.filter(o => !o.skipped);
    // a word is typed in Italian in one exercise and in English in another: right in either is right
    const ok = tried.length > 0 && (item.type === "vocab" ? tried.some(o => o.ok) : tried.every(o => o.ok));
    if (!tried.length) failed++;
    if (JSON_OUT) { if (!REFUSED || !ok) console.log(JSON.stringify({ id, answer, ok, tries: out })); continue; }
    if (REFUSED && ok) continue;
    lines.push(`  “${answer}”: ${!tried.length ? "NOT TRIED (nothing is typed, or it doesn't fit)" : ok ? "accepted" : tried.some(o => o.ok) ? "REFUSED in some" : "REFUSED"}`);
    for (const o of out) {
      if (item.type === "vocab" && ok && !o.ok) continue;
      const name = (LABEL[o.kind] || o.kind) + (o.way ? ", " + o.way : "");
      lines.push(o.skipped ? `      · ${name}: ${o.skipped}` : `      ${o.ok ? "✓" : "✕"} ${name} (${o.boxes})${normalize(o.given) !== normalize(answer) ? `, as “${o.given}”` : ""}${o.note ? ": " + o.note : ""}`);
    }
    if (item.type === "place") {
      const toks = app.placeTokens(item), n = deaccent(normalize(answer));
      const g = [...Array(toks.length + 1).keys()].find(k => deaccent(normalize(toks.slice(0, k).concat(item.word, toks.slice(k)).join(" "))) === n);
      lines.push(g == null ? "      · no single gap gives it: it could only go in also" : `      · it is gap ${g} (${g === toks.length ? "at the end" : "before " + toks[g]})`);
    }
  }
  if (!JSON_OUT && lines.length) console.log(`${id} (${item.type}) ${app.itemLabel(item)}${arr(item.en)[0] ? " = " + arr(item.en)[0] : item.cue ? "  · " + item.cue : ""}\n${lines.join("\n")}`);
}
process.exitCode = failed ? 1 : 0;
