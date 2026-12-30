#!/usr/bin/env node
/*
  The course sweep: every exercise of every item, built and checked without a browser (from 9.27).

  Usage:  node tools/test-course.js [path/to/index.html] [--repeats 4] [--units u01,fc03,vb] [--seed 1]

  tools/test-items.js and tools/test-verbs.js answer exercises through the real screen, which is slow, so
  they can only ever cover a sample on each change. This runs the app's own code in Node
  (tools/lib/node-app.js) over the whole course in under a minute: for every item of every grammar unit,
  every vocab pack and the Verbs section, as a new item (box 0), a half-learned one (boxes 1 and 3) and a
  learned one (box 5), --repeats times each (4 by default) with Math.random seeded from the item's id (so
  every run builds the same exercises), with an Italian voice (so Listen and type is built), flashcards
  both ways, and every tense of the Verbs section started:

    built          an exercise is built, of a kind and a mode this test knows
    right answers  every answer the exercise accepts (ex.accepted: a typed answer, each cell of a verb
                   table, each blank of Complete the endings, a mistake's fix) is marked right by
                   checkAnswer with the very options answerTyped, checkTable and checkFields use; and the
                   first one typed through answerTyped itself is marked right
    options        the right answer is offered, once, among at least two options, all different, and
                   tapping it through answerOption is marked right
    wrong options  no wrong option is one the exercise accepts, and tapping one is marked wrong
    by tapping     a mistake to spot is a word of the sentence; every word to sort has one of the groups;
                   every pair to match is there once on each side; word order, and Build the rewrite (from
                   9.34), offers every word of the answer it wants, and no extra word is a word of any
                   accepted answer, so none can build one; and (from 9.35) neither is built for an answer of
                   fewer than three words, where the tiles give it away
    reasons        (from 9.34) every wrong option of a meaning choice, Pick the form and a chosen merged
                   preposition has its reason, which the answer panel shows as "You chose …"
    self-graded    (from 9.34) no exercise is a self-graded card (mode "flip", selfGrade), and a Verbs
                   New verb / New tense card is the only one read rather than answered; a new word, sentence,
                   rewrite, verb or preposition's first exercise is the one the plan gives it (FIRST below)
                   and explains itself
    other persons  a conjugation, and every typed form of the Verbs section: each different form of
                   another person in the same tense is refused
    other cards    a flashcard: the answers of a few other cards of its pack are refused, unless the
                   answer is one of the card's own
    nonsense       plain nonsense is refused everywhere something is typed

  Then, from 9.34, over every grammar-unit word, What does it mean? (meanType) built for it accepts every
  gloss it has, as a vocab pack card would.

  And from 9.64, over every reply and question: a greeting that suits anyone (Salve), and for a friend with a first
  name that name alone and after Scusa, are taken in front of its first answer; Scusi to that friend, and Scusa and
  Ciao to someone called Lei, are refused with a reason (unless the item lists them); and no wrong option becomes
  right with an opening in front.

  One check per unit and rule, with the first few failures listed. It also fails if far fewer exercises
  are built than the course has (items × 4 boxes × repeats), if the course has shrunk below 19,000 items,
  or if a kind of exercise is never built. At 9.26: 19,400 items, 310,400 exercises.

  The options answerTyped uses are written out here once (typedOptions) and compared, for a sample of
  every kind in every unit, with the options the app's answerTyped really hands checkAnswer, so the two
  cannot drift apart unnoticed.

  Changes nothing in index.html. Exits with code 1 if any check fails.
*/
"use strict";
const path = require("path");
const { openApp, seeded, hash } = require("./lib/node-app");
const { checks } = require("./lib/browser");

const args = process.argv.slice(2);
const opt = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : null; };
const REPEATS = Number(opt("--repeats") || 4), SEED = Number(opt("--seed") || 1);
const ONLY = (opt("--units") || "").split(",").filter(Boolean);
const file = path.resolve(args.find(a => a.endsWith(".html")) || path.join(__dirname, "..", "index.html"));
const BOXES = [0, 1, 3, 5];
const MIN_ITEMS = 19000; // the course at 9.26 has 19,400; far fewer means the content didn't load
const KINDS = ["intro", "meaning", "meanType", "transformBank", "article", "plural", "agreement", "recall", "conjugation", "bank", "cloze", "translate", "listen", "clock", "transform", "preparticle", "number",
  "spot", "sort", "match", "reply", "endings", "grammar", "flashcard", "vtable", "vpick", "vspot", "vmeaning", "vswitch", "vinf", "vtenseid", "vperson", "vaux", "vctx", "vfit", "vcomp", "vstare", "vprep",
  "ask", "place", "multi", "grid", "dialogue"]; // the practice types added in 9.36
const MODES = ["typed", "options", "vintro", "table", "spot", "sort", "match", "fields", "bank", "place", "multi", "grid", "dialogue"]; // no "flip": self-graded cards were retired in 9.34

const T = checks({ onlyFailures: true }), { check } = T;
const t0 = Date.now();
const app = openApp({ file, names: "compoundForms, vgVerbNamed, progressiveForms, meanTyped, explainFor, esc" });
const content = app.content(), { arr, normalize, deaccent, checkAnswer, enForms } = app;
console.log(`Course sweep for ${path.basename(file)} (version ${app.version}): every item at boxes ${BOXES.join(", ")}, ${REPEATS} times each, seed ${SEED}`);

app.clock.t = Date.UTC(2026, 10, 10, 9, 0);
app.setListen(() => true);
const blank = () => ({ box: 0, due: 0, lapses: 0, lastSeen: 0, lastWrong: 0, seenCount: 0, lastRight: 0 });
const started = {}; // every tense of the Verbs section started, so Change the tense, Which tense? and Which tense fits? can be built
for (const i of content.byUnit.vb || []) started[app.pid(i.id)] = Object.assign(blank(), { box: 3, due: app.clock.t + 864e5, seenCount: 3 });
const fresh = () => { const p = app.reset(); p.settings.fcDir = "both"; Object.assign(p.items, started); return p; };
let progress = fresh();

// The options answerTyped hands checkAnswer, written out once; compared below with what the app really uses.
const typedOptions = (ex) => ({ typos: !!ex.typos, english: !!ex.english, numWords: !!ex.numWords, itemId: ex.item.id, pronoun: ex.typeKey === "translate" ? arr(ex.item.en).join(" | ") : null, pronounAny: ex.typeKey === "reply" || ex.typeKey === "ask", question: ex.typeKey === "ask", to: ex.typeKey === "reply" || ex.typeKey === "ask" ? ex.item : null,
  now: ["translate", "reply", "ask"].includes(ex.typeKey) ? ex.item : null, plainPresent: ex.typeKey === "cloze" || ex.typeKey === "transform", twins: ["translate", "transform", "reply", "ask", "place"].includes(ex.typeKey), ways: ["translate", "reply", "ask"].includes(ex.typeKey) ? ex.item : null });
const STRICT = { typos: false }; // what checkTable and checkFields use
const key = (s) => deaccent(normalize(s));
const NONSENSE = ["zzqx kjhq"]; // tried once per item and box: a refusal is the slow path of checkAnswer (it looks for the closest answer)

// What a new item's first exercise must be (from 9.34, where each was a self-graded card before): the kind, with its mode where it
// is tapped. A word: Meaning, chosen; a sentence of three tiles or more: Word order; under three, the blank (chosen where it has
// options, else typed), or the translation where it has no blank; a rewrite of three tiles or more: Build the rewrite, under three
// (from 9.35) the typed rewrite; a verb: Pick the form; a preposition: the merged form, chosen. A tile is a word without the
// punctuation around it (a dash between two lines is none).
const tiles = (s) => String(s).split(/\s+/).map(w => w.replace(/^[^\p{L}\p{N}']+|[^\p{L}\p{N}']+$/gu, "")).filter(Boolean).length;
const FIRST = {
  vocab: () => "meaning (options)",
  sentence: (i) => tiles(arr(i.it)[0]) >= 3 ? "bank (bank)" : i.cloze && i.cloze.text ? (Array.isArray(i.cloze.options) && i.cloze.options.length >= 2 ? "cloze (options)" : "cloze") : "translate",
  transform: (i) => tiles(arr(i.answer)[0]) >= 3 ? "transformBank (bank)" : "transform",
  verb: () => "conjugation (options)",
  prep: () => "preparticle (options)",
  // the practice types added in 9.36: a question chosen where it has two wrong ones or more, a gap tapped, the rest as at every box
  ask: (i) => arr(i.options).filter(o => !arr(i.answer).some(a => normalize(a) === normalize(o))).length >= 2 ? "ask (options)" : "ask",
  place: () => "place", multi: () => "multi", grid: () => "grid", dialogue: () => "dialogue",
};
const units = content.units.filter(u => !ONLY.length || ONLY.includes(u.id));
for (const id of ONLY) if (!content.unitById[id]) { console.error(`${id} is not a unit.`); process.exit(1); }
const RULES = ["built", "self-graded", "right answers", "options", "wrong options", "reasons", "by tapping", "other persons", "other cards", "nonsense"];
const kinds = {}, modes = {};
let built = 0, items = 0, compared = 0;
const drift = [];

for (const u of units) {
  const list = content.byUnit[u.id] || [], bad = {}, tried = {};
  for (const r of RULES) { bad[r] = []; tried[r] = 0; }
  const fail = (rule, item, box, ex, what) => bad[rule].push(`${item.id}, box ${box}${ex ? ", " + ex.typeKey : ""}: ${what}`);
  const sampled = {}; // kinds whose options have been compared with the app's own, in this unit
  const others = list.filter(i => i.type === "vocab"); // for the flashcard check
  for (const item of list) {
    items++;
    for (const box of BOXES) {
      const rnd = seeded(hash(item.id + "|" + box + "|" + SEED));
      app.setRandom(rnd);
      for (let k = 0; k < REPEATS; k++) {
        tried.built++;
        let ex = null;
        try { ex = app.makeExercise(item, Object.assign(blank(), { box, seenCount: box ? 3 : 0 })); } catch (e) { fail("built", item, box, null, "makeExercise threw " + (e && e.message)); continue; }
        if (!ex) { fail("built", item, box, null, "no exercise is built"); continue; }
        if (!KINDS.includes(ex.typeKey) || !MODES.includes(ex.mode)) { fail("built", item, box, ex, `a kind or mode this test doesn't know (${ex.typeKey}, ${ex.mode})`); continue; }
        tried["self-graded"]++;
        if (ex.selfGrade || ex.mode === "flip" || "backHtml" in ex) fail("self-graded", item, box, ex, "a self-graded card");
        if (ex.mode === "vintro" && (item.type !== "vtense" || box !== 0)) fail("self-graded", item, box, ex, "a card to read, not a Verbs tense's introduction");
        if (!ex.promptHtml || (ex.mode === "vintro" && !ex.introHtml)) fail("built", item, box, ex, "nothing to show");
        if (box === 0 && FIRST[item.type] && !app.isFlashUnit(item.unit)) { // a new item's first exercise (from 9.34): the plan's, explaining itself
          tried["self-graded"]++;
          const want = FIRST[item.type](item);
          if (want !== ex.typeKey + (ex.mode === "options" || ex.mode === "bank" ? " (" + ex.mode + ")" : "")) fail("self-graded", item, box, ex, `a new ${item.type}'s first exercise is ${ex.typeKey} (${ex.mode}), not ${want}`);
          if (!ex.showWhy) fail("self-graded", item, box, ex, "a new item's first exercise doesn't explain itself");
        }
        built++; kinds[ex.typeKey] = (kinds[ex.typeKey] || 0) + 1; modes[ex.mode] = (modes[ex.mode] || 0) + 1;
        const id = app.pid(item.id), saved = progress.items[id];
        const restore = () => { if (saved) progress.items[id] = saved; else delete progress.items[id]; };

        if (ex.mode === "typed") {
          const o = typedOptions(ex), acc = arr(ex.accepted);
          tried["right answers"]++;
          if (!acc.length) fail("right answers", item, box, ex, "no accepted answer");
          for (const a of acc) if (!checkAnswer(a, ex.accepted, o).ok) fail("right answers", item, box, ex, `its own answer “${a}” is refused`);
          if (!sampled[ex.typeKey] || k === 0 && box === 3) { // through answerTyped itself: the first answer is right, and the options are the ones written out above
            const used = app.usedOptions(ex, acc[0]), fb = app.S().feedback;
            if (!fb || !fb.ok) fail("right answers", item, box, ex, `“${acc[0]}” typed through answerTyped is marked wrong`);
            if (JSON.stringify(used) !== JSON.stringify(o)) drift.push(`${ex.typeKey} (${item.id}): answerTyped used ${JSON.stringify(used)}, this test ${JSON.stringify(o)}`);
            sampled[ex.typeKey] = true; compared++; restore();
          }
          if (k === 0) tried.nonsense++;
          if (k === 0) for (const x of NONSENSE) if (checkAnswer(x, ex.accepted, o).ok) fail("nonsense", item, box, ex, `“${x}” is accepted`);
          // every different form of another person in the same tense
          // (Build the compound, from 9.33: the other persons of the compound tense asked; for lui or lei named, the other ending too)
          const forms = ex.typeKey === "conjugation" ? item.forms[ex.tense] : ex.typeKey === "vcomp" ? app.compoundForms(app.vgVerbNamed(item.it), ex.ctense) : ex.typeKey === "vstare" ? app.progressiveForms(app.vgVerbNamed(item.it)).map(x => x.main) : item.type === "vtense" && ex.person != null && ex.typeKey !== "vinf" ? item.forms : null;
          if (ex.typeKey === "vstare") app.progressiveForms(app.vgVerbNamed(item.it)).forEach((x, q) => { // the other placement of the pronouns, for another person (stai lavandoti for loro)
            if (q !== ex.person && x.alt && !acc.map(normalize).includes(normalize(x.alt)) && checkAnswer(x.alt, ex.accepted, o).ok) fail("other persons", item, box, ex, `“${x.alt}” (${app.PERSONS[q]}) is accepted for ${app.PERSONS[ex.person]}`); });
          if (ex.typeKey === "vcomp" && ex.fix != null) {
            const other = app.formVariants(forms[ex.person])[1 - ex.fix];
            if (checkAnswer(other, ex.accepted, o).ok) fail("other persons", item, box, ex, `“${other}”, the other ending, is accepted though the prompt names ${["lui", "lei"][ex.fix]}`);
          }
          if (forms) {
            tried["other persons"]++;
            const own = new Set(acc.map(normalize));
            forms.forEach((f, q) => { if (q === ex.person || !f || f === "—" || f === "-") return;
              for (const v of app.formVariants(f)) if (!own.has(normalize(v)) && checkAnswer(v, ex.accepted, o).ok) fail("other persons", item, box, ex, `“${v}” (${app.PERSONS[q]}) is accepted for ${app.PERSONS[ex.person]} (“${acc[0]}”)`); });
          }
          if (ex.typeKey === "flashcard" && k < 2) { // each way (it is built both ways), three other cards
            tried["other cards"]++;
            const en = !!ex.english, own = new Set(en ? arr(item.en).flatMap(e => enForms(String(e))) : arr(item.it).map(key));
            for (let n = 0; n < 3; n++) {
              const other = others[Math.floor(rnd() * others.length)]; if (!other || app.pid(other.id) === id) continue;
              const ans = String(arr(en ? other.en : other.it)[0]), mine = en ? enForms(ans).some(f => own.has(f)) : own.has(key(ans));
              if (!mine && checkAnswer(ans, ex.accepted, o).ok) fail("other cards", item, box, ex, `“${ans}”, the answer of ${other.id}, is accepted for “${acc[0]}”`);
            }
          }
        } else if (ex.mode === "table") {
          tried["right answers"]++; if (k === 0) { tried.nonsense++; tried["other persons"]++; } // a table is the same on every repeat
          for (const p of ex.cells) {
            const acc = arr(ex.accepted[p]), own = new Set(acc.map(normalize));
            if (!acc.length) fail("right answers", item, box, ex, `no answer for ${app.PERSONS[p]}`);
            for (const a of acc) if (!checkAnswer(a, acc, STRICT).ok) fail("right answers", item, box, ex, `its own answer “${a}” (${app.PERSONS[p]}) is refused`);
            if (k === 0) for (const x of NONSENSE) if (checkAnswer(x, acc, STRICT).ok) fail("nonsense", item, box, ex, `“${x}” is accepted`);
            if (k === 0) item.forms.forEach((f, q) => { if (q === p || !f || f === "—" || f === "-") return;
              for (const v of app.formVariants(f)) if (!own.has(normalize(v)) && checkAnswer(v, acc, STRICT).ok) fail("other persons", item, box, ex, `“${v}” (${app.PERSONS[q]}) is accepted for ${app.PERSONS[p]}`); });
          }
        } else if (ex.mode === "fields") {
          tried["right answers"]++; tried.nonsense++;
          if (!ex.cz.blanks.length) fail("right answers", item, box, ex, "no blanks");
          for (const b of ex.cz.blanks) {
            for (const a of b) if (!checkAnswer(a, b, STRICT).ok) fail("right answers", item, box, ex, `its own ending “${a}” is refused`);
            for (const x of NONSENSE) if (checkAnswer(x, b, STRICT).ok) fail("nonsense", item, box, ex, `“${x}” is accepted`);
          }
        } else if (ex.mode === "options") {
          tried.options++; tried["wrong options"]++;
          const opts = ex.options || [], n = opts.filter(o => o === ex.correct).length;
          if (n !== 1) fail("options", item, box, ex, `the right answer “${ex.correct}” is offered ${n} times (${opts.join(" | ")})`);
          if (opts.length < 2) fail("options", item, box, ex, "fewer than two options");
          if (new Set(opts).size !== opts.length) fail("options", item, box, ex, `two options are the same (${opts.join(" | ")})`);
          // A wrong option must not be an answer. A tap is compared exactly, so options a capital or an accent apart are
          // deliberate (Anna è Italiana. beside italiana, rifa beside rifà): accents count here, and a rule question's
          // options need only be different. Elsewhere a wrong option must not be one the exercise would accept if typed.
          if (ex.typeKey !== "grammar") {
            const english = ex.typeKey === "meaning" && arr(item.en).includes(ex.correct);
            const right = english ? arr(item.en) : arr(ex.accepted).length ? arr(ex.accepted).concat(ex.correct) : [ex.correct];
            progress.settings.accents = "strict";
            for (const o of opts) if (o !== ex.correct && checkAnswer(o, right, { english, typos: false }).ok) fail("wrong options", item, box, ex, `the wrong option “${o}” is accepted (the answer is “${ex.correct}”)`);
            progress.settings.accents = "lenient";
          }
          const reasons = ex.optionNotes || (ex.typeKey === "meaning" ? Object.fromEntries(Object.entries(ex.optionSources || {}).map(([o, i]) => [o, i && arr(i.en).length ? "that is " + arr(i.it)[0] : ""])) : null);
          if (reasons || ["conjugation", "preparticle", "meaning"].includes(ex.typeKey)) { // every wrong option has its reason (from 9.34: the new exercises' too)
            tried.reasons++;
            for (const o of opts) {
              if (o === ex.correct) continue;
              const r = reasons && reasons[o];
              if (!r || !/\S{2,}.*\s.*\S{2,}/.test(r) || /^(no|wrong|not a (form|word))\.?$/i.test(r.trim())) { fail("reasons", item, box, ex, `the wrong option “${o}” has no reason`); continue; }
              if (k === 0 && box === 0) { const why = app.explainFor(ex, { ok: false, given: o }).why.join(" "), en = ex.typeKey === "meaning" && arr(ex.optionSources[o].it)[0] !== o, said = o.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/'/g, "&#39;"); // an English meaning stands in quotation marks (from 9.67)
                if (!why.includes("You chose " + (en ? `“${said}”` : said))) fail("reasons", item, box, ex, `choosing “${o}” isn't explained in the answer panel`); }
            }
          }
          if (k === 0) { // through answerOption itself
            if (n === 1 && !app.pick(ex, ex.correct).ok) fail("options", item, box, ex, `“${ex.correct}” tapped through answerOption is marked wrong`);
            restore();
            const wrong = opts.find(o => o !== ex.correct);
            if (wrong != null && app.pick(ex, wrong).ok) fail("wrong options", item, box, ex, `“${wrong}” tapped through answerOption is marked right`);
            restore();
          }
        } else if (ex.mode === "spot") {
          tried["by tapping"]++;
          if (item.wrong == null ? ex.at !== -1 : !(ex.at >= 0 && ex.at < ex.tokens.length)) fail("by tapping", item, box, ex, `the mistake “${item.wrong}” is not a word of “${item.it}”`);
          if (ex.fix) {
            tried["right answers"]++; tried.nonsense++;
            const o = typedOptions(ex);
            for (const a of arr(ex.accepted)) if (!checkAnswer(a, ex.accepted, o).ok) fail("right answers", item, box, ex, `its own fix “${a}” is refused`);
            if (!arr(ex.accepted).length) fail("right answers", item, box, ex, "no fix to type");
            if (checkAnswer(item.wrong, ex.accepted, o).ok) fail("right answers", item, box, ex, `the mistake itself, “${item.wrong}”, typed back is accepted`);
            for (const x of NONSENSE) if (checkAnswer(x, ex.accepted, o).ok) fail("nonsense", item, box, ex, `“${x}” is accepted`);
          }
        } else if (ex.mode === "sort") {
          tried["by tapping"]++;
          if (!item.rows.every(r => item.groups.includes(r.group))) fail("by tapping", item, box, ex, "a word's group is not one of the groups");
          if (ex.order.slice().sort((a, b) => a - b).join() !== item.rows.map((r, i) => i).join()) fail("by tapping", item, box, ex, "not every word is shown once");
          if (new Set(item.groups).size !== item.groups.length || item.groups.length < 2) fail("by tapping", item, box, ex, "fewer than two different groups");
        } else if (ex.mode === "match") {
          tried["by tapping"]++;
          const all = item.pairs.map((p, i) => i).join();
          if (ex.left.slice().sort((a, b) => a - b).join() !== all || ex.right.slice().sort((a, b) => a - b).join() !== all) fail("by tapping", item, box, ex, "not every pair is shown once on each side");
          for (const side of [0, 1]) if (new Set(item.pairs.map(p => normalize(p[side]))).size !== item.pairs.length) fail("by tapping", item, box, ex, "two pairs have the same " + (side ? "right" : "left") + " side, so either could be tapped");
        } else if (ex.mode === "place") { // Where does it go?: each right gap makes an answer; at least one gap is wrong, and has its reason
          tried["by tapping"]++; tried.reasons++;
          const n = ex.tokens.length, right = new Set(ex.gaps.map(g => g.gap)), notes = item.notes || {};
          if (!ex.gaps.length) fail("by tapping", item, box, ex, `no gap of “${item.it}” makes an answer with “${item.word}”`);
          if (right.size > n) fail("by tapping", item, box, ex, "every gap is right");
          for (const g of ex.gaps) if (!arr(item.answer).includes(g.answer)) fail("by tapping", item, box, ex, `gap ${g.gap} makes “${g.answer}”, not an answer`);
          if (k === 0) for (let g = 0; g <= n; g++) {
            const wrong = !right.has(g), r = wrong && (notes[g] != null ? notes[g] : notes["*"]);
            if (wrong && !String(r || "").trim()) fail("reasons", item, box, ex, `gap ${g} is wrong and has no reason`);
            if (wrong && box === 0) { ex.picked = g; const why = app.explainFor(ex, { ok: false, given: "" }).why.join(" "); delete ex.picked; if (!why.includes("You put ")) fail("reasons", item, box, ex, `tapping gap ${g} isn't explained in the answer panel`); }
          }
        } else if (ex.mode === "multi") { // Which ones work?: every option shown once, at least one right and one wrong, each with its reason in the panel
          tried["by tapping"]++; tried.reasons++;
          const opts = item.options, right = opts.filter(o => o.ok).length;
          if (ex.order.slice().sort((a, b) => a - b).join() !== opts.map((o, i) => i).join()) fail("by tapping", item, box, ex, "not every option is shown once");
          if (!right || right === opts.length) fail("by tapping", item, box, ex, `${right} of ${opts.length} options right`);
          if (k === 0) { ex.lastSel = []; const why = app.explainFor(ex, { ok: false, given: "" }).why.join(" "); delete ex.lastSel;
            for (const o of opts) if (!o.note || !why.includes(app.esc(o.note))) fail("reasons", item, box, ex, `“${o.it}” has no reason in the answer panel`); }
        } else if (ex.mode === "grid") { // Fill the grid: every box's forms accepted as checkGrid checks them, nonsense refused
          tried["right answers"]++; tried.nonsense++;
          if (ex.boxes.length < 1) fail("right answers", item, box, ex, "no boxes");
          for (const b of ex.boxes) {
            for (const a of b.accepted) if (!checkAnswer(a, b.accepted, STRICT).ok) fail("right answers", item, box, ex, `its own form “${a}” is refused`);
            for (const x of NONSENSE) if (checkAnswer(x, b.accepted, STRICT).ok) fail("nonsense", item, box, ex, `“${x}” is accepted`);
          }
        } else if (ex.mode === "dialogue") { // Put it in order: every line after the first offered once, never already in order
          tried["by tapping"]++;
          const rest = item.lines.map((l, i) => i).slice(1);
          if (ex.pool.slice().sort((a, b) => a - b).join() !== rest.join()) fail("by tapping", item, box, ex, "not every line after the first is offered once");
          if (ex.pool.join() === rest.join()) fail("by tapping", item, box, ex, "the lines are offered already in order");
          if (ex.slots !== rest.length) fail("by tapping", item, box, ex, `${ex.slots} places for ${rest.length} lines`);
        } else if (ex.mode === "bank") {
          tried["by tapping"]++;
          const have = ex.tokens.map(t => t.n), want = ex.targetSeqs[0];
          const left = have.slice(), missing = want.filter(w => { const i = left.indexOf(w); if (i < 0) return true; left.splice(i, 1); return false; });
          if (missing.length) fail("by tapping", item, box, ex, `the words offered lack “${missing.join(" ")}”`);
          if (want.length < 3) fail("by tapping", item, box, ex, `only ${want.length} word${want.length === 1 ? "" : "s"} to tap: the tiles give the answer away (three or more, from 9.35)`);
          if (left.length !== 2 && unitHasSpare(u.id, ex.typeKey)) fail("by tapping", item, box, ex, `${left.length} extra words, not two`);
          if (left.some(w => ex.targetSeqs.some(t => t.join(" ") === want.concat(w).join(" ")))) fail("by tapping", item, box, ex, "an extra word makes another accepted sentence");
          // no extra word is a word of any accepted answer, so none can build one (from 9.34; the check compares words exactly,
          // as the app does, so e beside è or te beside tè is a fair trap)
          const words = new Set(ex.targetSeqs.flat()), inAnswer = left.filter(w => words.has(w));
          if (inAnswer.length) fail("by tapping", item, box, ex, `the extra word${inAnswer.length > 1 ? "s" : ""} “${inAnswer.join(" ")}” ${inAnswer.length > 1 ? "are words" : "is a word"} of an accepted answer`);
          if (ex.typeKey === "transformBank") {
            if (ex.mode !== "bank" || ex.kind !== "recognition" || box !== 0) fail("by tapping", item, box, ex, "Build the rewrite other than a new transform's tapped exercise");
            if (ex.targetSeqs.length !== arr(item.answer).length) fail("by tapping", item, box, ex, "not every answer is accepted");
            const enHtml = String(arr(item.en)[0] || "").replace(/&/g, "&amp;").replace(/'/g, "&#39;"); // the English, unless the task itself quotes it ("Say 'in 2020'")
            if (enHtml && !String(item.task).includes(arr(item.en)[0]) && String(ex.promptHtml).includes(enHtml)) fail("by tapping", item, box, ex, "its English is in the prompt");
          }
        }
      }
    }
  }
  for (const r of RULES) if (tried[r] || bad[r].length) {
    const all = [...new Set(bad[r])];
    check(`${u.id} ${u.title}: ${r} (${tried[r].toLocaleString("en-GB")})`, !all.length, all.slice(0, 8).join("\n") + (all.length > 8 ? `\n… and ${all.length - 8} more` : ""));
  }
  progress = fresh();
}
function unitHasSpare(unitId, kind) { // a unit with very few sentences (or, for Build the rewrite, rewrites and sentences) can't always give two extra words
  return (content.byUnit[unitId] || []).filter(i => i.type === "sentence" || (kind === "transformBank" && i.type === "transform")).length >= 6;
}

// What does it mean? (from 9.34): built for every grammar-unit word, it accepts every gloss the word has, typed as the app
// hands it to checkAnswer, and each with a leading to, the or a dropped and its bracket left out, as a vocab pack card does.
if (!ONLY.length || ONLY.some(u => !/^(fc|vb)/.test(u))) {
  const refused = [], gr = Object.values(content.items).filter(i => i.type === "vocab" && !app.isFlashUnit(i.unit) && (!ONLY.length || ONLY.includes(i.unit)));
  let n = 0;
  for (const item of gr) {
    const ex = app.meanTyped({ item, note: "" }, item), o = typedOptions(ex);
    for (const g of arr(item.en)) {
      const bare = String(g).replace(/\([^)]*\)/g, " ").replace(/\s+/g, " ").trim(), cut = bare.replace(/^(to|the|a|an) /i, "");
      const short = /^(to|the|a|an) /i.test(cut) ? bare : cut; // one leading to, the or a is optional (to the right of → the right of is typed with its to)
      for (const t of new Set([g, bare, short])) { n++; if (!checkAnswer(t, ex.accepted, o).ok) refused.push(`${item.id}: “${t}” (${g})`); }
    }
    if (ex.kind !== "recognition" || ex.mode !== "typed" || !ex.english) refused.push(`${item.id}: not a recognition exercise typed in English`);
  }
  check(`What does it mean? accepts every gloss of every grammar-unit word (${gr.length.toLocaleString("en-GB")} words, ${n.toLocaleString("en-GB")} answers)`, gr.length > 0 && !refused.length, refused.slice(0, 8).join("\n"));
}

// A greeting or a name in front of a right reply or question (from 9.64), on every item of the two types; the cases one by
// one are in test-rules.js (3l). Whom each item speaks to is worked out here in the plainest cases only.
{
  const list = content.list.filter(i => (i.type === "reply" || i.type === "ask") && (!ONLY.length || ONLY.includes(i.unit)));
  const refused = [], taken = [], silent = [], options = [], GREETING = /^(?:ciao|salve|buon|arrived)/i;
  let friends = 0, strangers = 0, wrong = 0;
  for (const item of list) {
    const acc = arr(item.answer), ex = { typos: false, itemId: item.id, pronoun: null, pronounAny: true, question: item.type === "ask", to: item };
    const said = String(item.cue || "") + String(item.lineEn || ""), who = String(item.who || ""), several = item.type === "ask" && / and (?:\p{Lu}\p{Ll}+ \(|her )|\beveryone\b|\b(?:two|several|your friends|the group)\b/u.test(said);
    const friend = /^\p{Lu}\p{Ll}+$/u.test(who) && who !== "Signora" && !/\bformal|\bask a (?:new )?colleague\b|\byou to \p{Lu}/iu.test(said) && !several, lei = /\(formal\)|\(formally\)/.test(said) && /^(?:Il|La|Un|Una) /.test(who) && !several;
    const first = acc.find(a => !GREETING.test(a)), low = first && first[0].toLowerCase() + first.slice(1), listed = (re) => acc.some(a => re.test(a));
    const yes = (t) => { if (!checkAnswer(t, acc, ex).ok) refused.push(`${item.id}: “${t}”`); };
    const no = (t) => { const r = checkAnswer(t, acc, ex); if (r.ok) taken.push(`${item.id}: “${t}”`); else if (!r.note) silent.push(`${item.id}: “${t}”`); };
    if (first) {
      yes(`Salve, ${low}`);
      if (friend) { friends++; yes(`Scusa ${who}, ${low}`); yes(`${who}, ${low}`); if (!listed(/^scusi/i)) no(`Scusi, ${low}`); }
      if (lei) { strangers++; yes(`Scusi, ${low}`); if (!listed(/^scusa/i)) no(`Scusa, ${low}`); if (!listed(/^ciao/i)) no(`Ciao, ${low}`); }
    }
    for (const o of arr(item.options)) { wrong++; if (!checkAnswer(o, acc, ex).ok) for (const p of [friend ? who : "Salve", lei ? "Scusi" : "Scusa"]) if (checkAnswer(`${p}, ${o}`, acc, ex).ok) options.push(`${item.id}: “${p}, ${o}”`); }
  }
  const few = (l) => l.slice(0, 8).join("\n");
  if (list.length) {
    check(`a greeting, or a friend's name, is taken in front of a right reply or question (${list.length.toLocaleString("en-GB")} items, ${friends} to a friend, ${strangers} to someone called Lei)`, !refused.length && (ONLY.length || (friends > 500 && strangers > 80)), few(refused));
    check("… Scusi to a friend, and Scusa or Ciao to someone called Lei, are refused", !taken.length, few(taken));
    check("… and the answer panel says why", !silent.length, few(silent));
    check(`no wrong option is taken with an opening in front of it (${wrong.toLocaleString("en-GB")} options)`, !options.length, few(options));
  }
}

const secs = Math.round((Date.now() - t0) / 1000), expected = items * BOXES.length * REPEATS;
console.log(`  ${items.toLocaleString("en-GB")} items, ${built.toLocaleString("en-GB")} exercises built and checked in ${secs} s`);
console.log("  by kind: " + KINDS.map(k => `${k} ${kinds[k] || 0}`).join(", "));
console.log("  by mode: " + MODES.map(k => `${k} ${modes[k] || 0}`).join(", "));
check(`the options this test checks typed answers with are the ones answerTyped uses (${compared.toLocaleString("en-GB")} compared)`, !drift.length && compared > 0, drift.slice(0, 5).join("\n"));
if (!ONLY.length) {
  check(`the course has at least ${MIN_ITEMS.toLocaleString("en-GB")} items (${items.toLocaleString("en-GB")})`, items >= MIN_ITEMS);
  check(`an exercise was built for every item, box and repeat (${built.toLocaleString("en-GB")} of ${expected.toLocaleString("en-GB")})`, built >= 0.999 * expected && built >= MIN_ITEMS * BOXES.length * REPEATS);
  const never = KINDS.filter(k => !kinds[k]);
  check("every kind of exercise is built", !never.length, "never built: " + never.join(", "));
}
T.summary();
