#!/usr/bin/env node
/*
  Test the tests: would the suites notice if the app broke? (from 9.27)

  Usage:  node tools/test-the-tests.js [--only id,id] [--suite test-rules.js] [--jobs 3] [--list] [--texts] [--no-speed] [--keep] [--out DIR]

  A test that passes says little unless it can fail. This holds a list of small faults, each a single
  exact replacement of text in a copy of index.html (the real file is never touched) with the suite
  that must catch it and a few words of the check that must fail. For each fault in turn it makes the
  copy, runs that suite on it, and reports:

    caught      the suite failed, and its output names the check expected
    SURVIVED    the suite passed on the broken copy: the suite needs strengthening
    WRONG CHECK the suite failed, but not on the check expected (it may have failed for another reason)
    NOT FOUND   the text to replace is not in index.html exactly once: the code has changed, so the
                fault needs writing again

  and exits with code 1 unless every fault is caught. Run it by hand after changing a suite, and
  after changing the code a fault touches; a scheduled workflow (.github/workflows/weekly.yml)
  runs it weekly, not on every pull request, since it runs a suite for each fault (129 of them at 9.69:
  about an hour on GitHub).

  The list began with the eight faults of the review at 9.26 (three the suites then caught, five they
  missed, which tools/test-rules.js now catches), and has at least one fault for every suite. When you
  add a suite, add a fault for it; when you fix a bug a suite missed, add the bug here as a fault.

  --only     run the faults named (see --list)
  --suite    run the faults of one suite
  --jobs     how many suites run at once (3 by default; browser suites slow each other down)
  --no-speed leave out the faults the speed test must catch (on a computer whose speed varies)
  --keep     keep the broken copies (in the system's temporary folder) to look at
  --out DIR  keep them, and each suite's output, in DIR
*/
"use strict";
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawn } = require("child_process");

const ROOT = path.join(__dirname, "..");
const args = process.argv.slice(2);
const opt = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : null; };
const ONLY = (opt("--only") || "").split(",").filter(Boolean), SUITE = opt("--suite"), JOBS = Number(opt("--jobs") || 3);
const LIST = args.includes("--list"), KEEP = args.includes("--keep") || !!opt("--out"), NO_SPEED = args.includes("--no-speed");

/* The faults. id: a short name; what: the fault in plain words; find → put: the one replacement (find must be in index.html
   exactly once); suite and args: what to run on the broken copy (its path is added); expect: text of the check that must fail. */
const FAULTS = [
  // ---- the eight of the review at 9.26
  { id: "option-always-right", what: "a tapped option is always marked right",
    find: `finishAnswer(opt === ex.correct, "", opt);`, put: `finishAnswer(true, "", opt);`,
    suite: "test-course.js", expect: "wrong options" },
  { id: "conditional-essere-forgotten", what: "the conjugation drill's explanation takes sarei, saresti… for a form of avere (9.28)",
    find: `sarò|sarai|sarà|saremo|sarete|saranno|sarei|saresti|sarebbe|saremmo|sareste|sarebbero|sia|siate|siano|fossi|fosse|fossimo|foste|fossero)$/.test(aux);`, put: `sarò|sarai|sarà|saremo|sarete|saranno|sia|siate|siano|fossi|fosse|fossimo|foste|fossero)$/.test(aux);`,
    suite: "test-rules.js", args: ["--no-browser"], expect: "condizionale passato of andare" },
  { id: "plural-gender-from-singular", what: "the agreement drill takes a noun's plural gender from its singular: le paia diversi (9.29)",
    find: `const fem = (pl) => pl ? noun.artPl === "le" : noun.gender === "f";`, put: `const fem = (pl) => noun.gender === "f";`,
    suite: "test-rules.js", args: ["--no-browser"], expect: "agreement: le paia" },
  { id: "typed-always-right", what: "a typed answer is always marked right",
    find: `finishAnswer(res.ok, res.note, text, res.closest);`, put: `finishAnswer(true, res.note, text, res.closest);`,
    suite: "test-rules.js", args: ["--no-browser"], expect: "a one-letter slip is never forgiven" },
  { id: "medichi-forgiven", what: "an h or an i missing or added after c or g is forgiven as a slip: medichi for medici (9.66)",
    find: `softHard(...pair, accepted[src[k]]) || `, put: ``,
    suite: "test-rules.js", args: ["--no-browser"], expect: "medichi" },
  { id: "valige-refused", what: "a plural dictionaries spell two ways is right in the usual spelling only: valige refused (9.66)",
    find: `const SPELT_TOO = { valige: "valigie", ciliege:`, put: `const SPELT_TOO = { ciliege:`,
    suite: "test-rules.js", args: ["--no-browser"], expect: "right, usually spelt valigie" },
  { id: "all-other-answers", what: "the answer panel lists every other right answer at once, not three and a button (9.66)",
    find: `while (first.length < 3 && first.length < rest.length)`, put: `while (first.length < rest.length)`,
    suite: "test-rules.js", args: ["--no-browser"], expect: "a button for the other two" },
  { id: "new-items-unlimited", what: "the daily limit on new items is never reached",
    find: `function newLeftToday() { return Math.max(0, (progress.settings.newPerDay || 10) - (today().new || 0)); }`, put: `function newLeftToday() { return 9999; }`,
    suite: "test-rules.js", args: ["--no-browser"], expect: "new items: 6 left after four new items" },
  { id: "wrong-drops-one-box", what: "a wrong answer drops the item one box, not two",
    find: `r.box = Math.max(1, r.box - 2); r.lapses++;`, put: `r.box = Math.max(1, r.box - 1); r.lapses++;`,
    suite: "test-rules.js", args: ["--no-browser"], expect: "word, box 4, due, wrong, production" },
  { id: "streak-needs-more-than-goal", what: "the streak counts a day only when the goal is beaten, not when it is met",
    find: `|| {}).xp >= goal;`, put: `|| {}).xp > goal;`,
    suite: "test-rules.js", args: ["--no-browser"], expect: "streak: the goal met exactly today" },
  { id: "accents-always-strict", what: "the Accents setting is ignored: always strict",
    find: `const lenient = progress.settings.accents !== "strict";`, put: `const lenient = false;`,
    suite: "test-rules.js", args: ["--no-browser"], expect: "Watch the accent: città" },
  { id: "not-due-still-promoted", what: "extra practice of an item not yet due moves it up a box",
    find: `const wasDue = r.box <= 1 || r.due <= t;`, put: `const wasDue = true;`,
    suite: "test-rules.js", args: ["--no-browser"], expect: "word, box 3, not due, right, production" },
  { id: "conjugation-forgives-typos", what: "a conjugation forgives a one-letter slip",
    find: `typeKey: "conjugation", kind: "production", mode: "typed", typos: false`, put: `typeKey: "conjugation", kind: "production", mode: "typed", typos: true`,
    suite: "test-rules.js", args: ["--no-browser"], expect: "conjugation: a one-letter slip is never forgiven" },
  { id: "sprint-clock-never-stops", what: "the Verb sprint's clock goes on running while a wrong answer's right form is shown (9.32)",
    find: `const spLeft = () => !SP ? 0 : SP.phase === "run" ? `, put: `const spLeft = () => !SP ? 0 : SP.phase !== "done" ? `,
    suite: "test-rules.js", args: ["--no-browser"], expect: "the clock stays where it stopped" },
  // ---- more of the learning rules (test-rules.js)
  { id: "typed-answer-one-xp", what: "a typed answer earns 1 xp, as a tapped one does",
    find: `xp = kind === "production" ? 2 : 1;`, put: `xp = 1;`,
    suite: "test-rules.js", args: ["--no-browser"], expect: "word, box 0 (no record), due, right, production" },
  { id: "day-named-a-month-early", what: "the day's name has the month one too low",
    find: `return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0")`, put: `return d.getFullYear() + "-" + String(d.getMonth()).padStart(2, "0")`,
    suite: "test-rules.js", args: ["--no-browser"], expect: "the app's day is 2026-11-10" },
  { id: "leading-a-not-dropped", what: "a leading a or an in an English answer is no longer set aside",
    find: `const normEn = (s) => foldEn(normalize(s).replace(/^(to|the|a|an) /, ""));`, put: `const normEn = (s) => foldEn(normalize(s).replace(/^(to|the) /, ""));`,
    suite: "test-rules.js", args: ["--no-browser"], expect: "\"a house\" for [\"house\"]" },
  { id: "undo-leaves-new-record", what: "undoing the first answer to a new item leaves its record behind",
    find: `if (res.before) progress.items[id] = res.before; else delete progress.items[id];`, put: `if (res.before) progress.items[id] = res.before;`,
    suite: "test-rules.js", args: ["--no-browser"], expect: "word, box 0 (no record), due, right, production" },
  // ---- the course sweep (test-course.js)
  { id: "meaning-without-right-option", what: "a meaning choice leaves the right answer out of its options",
    find: `const options = shuffle([itToEn ? en : it].concat(d.map(x => x.value)));`, put: `const options = shuffle(d.map(x => x.value));`,
    suite: "test-course.js", expect: ": options (" },
  // ---- progress (test-progress.js)
  { id: "merge-keeps-older-record", what: "a sync merge keeps the older of two records, so a device's newer answers are lost",
    find: `(!ra || (rb.lastSeen || 0) > (ra.lastSeen || 0))) { p.items[id] = Object.assign({}, rb)`, put: `(!ra || (rb.lastSeen || 0) < (ra.lastSeen || 0))) { p.items[id] = Object.assign({}, rb)`,
    suite: "test-progress.js", expect: "the more recently practised one wins" },
  { id: "sprint-counts-as-practice", what: "a right answer in the Verb sprint moves the verb tense on, as a session's would (9.32)",
    find: `if (res.ok) { R.right++; R.rights.push(c);`, put: `if (res.ok) { applyResult(c.i.id, true, "production", false, "vspot"); saveProgress(); R.right++; R.rights.push(c);`,
    suite: "test-progress.js", expect: "leaving the browser copy of progress exactly as it was" },
  { id: "cloud-record-reordered", what: "the cloud's packed record has box and due the other way round",
    find: `const packRec = (r) => [r.box || 0, r.due || 0, r.lapses || 0,`, put: `const packRec = (r) => [r.due || 0, r.box || 0, r.lapses || 0,`,
    suite: "test-progress.js", expect: "the cloud copy matches the browser copy" },
  { id: "cloud-shard-hash-changed", what: "records go to a different cloud shard",
    find: `% SHARDS).padStart(2, "0")`, put: `% (SHARDS - 1)).padStart(2, "0")`,
    suite: "test-progress.js", expect: "every record sits in the shard its id hashes to" },
  { id: "record-guard-lets-box-8", what: "the record guard lets a box of 8 through",
    find: `const b = Math.min(7, Math.max(0, Math.round(box)));`, put: `const b = Math.min(8, Math.max(0, Math.round(box)));`,
    suite: "test-progress.js", expect: "damaged records are repaired" },
  { id: "aliases-ignored", what: "a removed item's progress no longer moves to the item that replaced it",
    find: `function pid(id) { const a = ID_ALIASES[id] || id;`, put: `function pid(id) { const a = id;`,
    suite: "test-progress.js", expect: "no record is left under an old id" },
  // ---- storage (test-storage.js)
  { id: "storage-bucket-hash-changed", what: "the browser copy's records go to different buckets",
    find: `>>> 0 & (BUCKETS - 1);`, put: `>>> 1 & (BUCKETS - 1);`,
    suite: "test-storage.js", expect: "each record in the bucket its id hashes to" },
  { id: "two-windows-never-settle", what: "two windows holding a day in two forms (cards: 0, or none) write it back and forth without end", // the bug fixed in 9.27
    find: `    else if (plain && !sameData(da, m)) p.days[d] = m; //`, put: `    //`,
    suite: "test-storage.js", expect: "they settle on one form, and stop writing" },
  // ---- the interface (test-ui.js)
  { id: "more-right-closed-again", what: "the other right answers, opened, close again when the screen is drawn again (9.66)",
    find: `fb.more = true; more.hidden = false;`, put: `more.hidden = false;`,
    suite: "test-ui.js", args: ["--only", "newTypes"], expect: "stay open when the screen is drawn again" },
  { id: "chip-under-44px", what: "a lesson's chips are 40 px high, under the 44 px a finger needs",
    find: `.chip { flex: none; max-width: 270px; min-height: 44px;`, put: `.chip { flex: none; max-width: 270px; min-height: 40px;`,
    suite: "test-ui.js", expect: "every control is at least 44 × 44 px" },
  { id: "theme-not-applied", what: "choosing Light or Dark in Appearance changes nothing",
    find: `if (v === "light" || v === "dark") root.setAttribute("data-theme", v);`, put: `if (v === "light" || v === "dark") root.setAttribute("data-theme-x", v);`,
    suite: "test-ui.js", expect: "Appearance: Dark switches to the dark colours" },
  { id: "vmap-due-never-marked", what: "the Verb map never marks a tense as due (9.32)",
    find: `const r = rec(i.id), b = r.box, due = b >= 1 && r.due <= t;`, put: `const r = rec(i.id), b = r.box, due = false;`,
    suite: "test-ui.js", expect: "a verb's row: its cells in ladder order" },
  { id: "vmap-sheet-ignores-escape", what: "Escape no longer closes the Verb map's sheet (9.32)",
    find: `if (S.vsheet) { if (e.key === "Escape") closeVmSheet(); return; }`, put: `if (S.vsheet) { return; }`,
    suite: "test-ui.js", expect: "Escape closes it" },
  { id: "compare-bolds-nothing", what: "Compare on the Verbs reference never shows where two verbs differ (9.32)",
    find: `if (f && g && f !== "—" && g !== "—" && vgBuiltAs(a, f) !== vgBuiltAs(b, g)) marks[p] = true;`, put: `if (f && g && f !== "—" && g !== "—" && false) marks[p] = true;`,
    suite: "test-ui.js", expect: "the forms built differently in bold" },
  { id: "sprint-enter-ignored", what: "Enter in the Verb sprint's field no longer checks the answer (9.32)",
    find: `spa.onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); spCheck(spa.value); } };`, put: `spa.onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); } };`,
    suite: "test-ui.js", expect: "a right answer typed with Enter" },
  // ---- what the app keeps ready (test-speedups.js)
  { id: "counts-gone-stale", what: "the counts on Today, Units, Stats and You are not worked out again after an answer",
    find: `COUNTS = null; // whatever changed, the counts on Today, Units, Stats and You are worked out again`, put: `// whatever changed, the counts on Today, Units, Stats and You are worked out again`,
    suite: "test-speedups.js", expect: "the same counts after" },
  { id: "vmap-box4-learned", what: "the Verb map's tense rows count a tense in box 4 as learned (9.32)",
    find: `if (b >= 5) c.learned++;`, put: `if (b >= 4) c.learned++;`,
    suite: "test-speedups.js", expect: "the same counts" },
  { id: "ref-az-unsorted", what: "the Verbs reference's A–Z leaves the verbs in course order (9.32)",
    find: `if (how === "az") return list.slice().sort((a, b) => a.it.localeCompare(b.it, "it"));`, put: `if (how === "az") return list.slice();`,
    suite: "test-speedups.js", expect: "four orders" },
  { id: "copies-miscounted", what: "an exercise a unit has twice counts once among those started and learned (9.54)",
    find: `if (s) s.units.set(it.unit, (s.units.get(it.unit) || 0) + 1);`, put: `if (s) s.units.set(it.unit, 1);`,
    suite: "test-speedups.js", expect: "an exercise it holds twice as two items" },
  { id: "plain-text-loses-an-accent", what: "the quick way through normalize takes ù for punctuation: più becomes pi (9.54)",
    find: `.replace(/[^a-z0-9àâçèéêëìíîïòóôùúûü']+/g, " ")`, put: `.replace(/[^a-z0-9àâçèéêëìíîïòóôúûü']+/g, " ")`,
    suite: "test-speedups.js", expect: "normalize gives what 9.53's did" },
  { id: "glossary-all-laid-out", what: "every row of a glossary is laid out as it opens, however far down (9.54)",
    find: `.gitem { margin: 0 -16px; padding: 10px 16px; content-visibility: auto;`, put: `.gitem { margin: 0 -16px; padding: 10px 16px;`,
    suite: "test-speedups.js", expect: "only the rows of a glossary near the screen are laid out" },
  { id: "glossary-place-lost", what: "a glossary drawn again keeps only its scroll position, which is another row by then (9.54)",
    find: `else backToRow(row);`, put: `else backToRow(null);`,
    suite: "test-ui.js", args: ["--only", "tour"], expect: "a glossary drawn again stays at the same row" },
  // ---- sessions (test-sessions.js)
  { id: "same-kind-three-in-a-row", what: "a session lets the same kind of exercise come three times running", // in noTriples, which has the last word: planSession's own hint against a run is a refinement the rule doesn't depend on
    find: `const r = k === a ? run + 1 : 1; if (r > 2) return false;`, put: `const r = k === a ? run + 1 : 1; if (r > 3) return false;`,
    suite: "test-sessions.js", expect: "three times in a row" },
  { id: "verbs-hint-ignored", what: "a Verbs drill ignores the session's hint, so a verb tense can get the same kind as last time (9.31)",
    find: `  make[pickKey(T, opt)]();`, put: `  make[pickKey(T)]();`,
    suite: "test-sessions.js", expect: "so does a verb tense in a Verbs session" },
  { id: "focus-opens-locked-tense", what: "a focus session on the Verbs reference opens a tense whose tense before it isn't learned yet (9.31)",
    find: `const vgOpens = (i) => rec(i.id).box === 0 && vgUnlocked(i) && vgWithinCap(i);`, put: `const vgOpens = (i) => rec(i.id).box === 0 && vgWithinCap(i);`,
    suite: "test-sessions.js", expect: "no focus session opens a tense that hasn't opened" },
  { id: "sprint-weights-ignored", what: "the Verb sprint asks every form as often, ignoring weak spots and the tenses started last (9.32)",
    find: `out.push({ i, p, w: recent * (e ? 2 + Math.min(e[3], 3) : 1) });`, put: `out.push({ i, p, w: 1 });`,
    suite: "test-sessions.js", expect: "come up more often" },
  { id: "weak-spots-never-heal", what: "a verb form's weak spot never goes away, however often it is got right again (9.31)",
    find: `if (--e[3] <= 0) m.delete(k);`, put: `if (--e[3] <= 0) e[3] = 1;`,
    suite: "test-verbs.js", args: ["--verbs", "parlare"], expect: "a later right answer takes one off" },
  { id: "reflexive-judged-with-pronoun", what: "a reflexive verb's forms are judged with their pronouns, so alzati and mi alzo are underlined as irregular (9.31)",
    find: `      if (!refl) return x;
      if (t === "imperativo"`, put: `      if (refl || !refl) return x;
      if (t === "imperativo"`,
    suite: "test-verbs.js", args: ["--verbs", "parlare"], expect: "exactly those checked by hand" },
  { id: "ladder-cap-ignored", what: "Open new tenses up to is ignored: a tense after it still opens as new (9.31)",
    find: `const vgWithinCap = (item) => item.step <= vgCap();`, put: `const vgWithinCap = (item) => item.step <= 7;`,
    suite: "test-sessions.js", expect: "takes a newer tense as new" },
  { id: "summary-misses-new-tense", what: "a Verbs session's summary never says which tenses have opened (9.31)",
    find: `for (const id of now.open) if (!was.open.includes(id) && rec(id).box === 0) out.opened.push(content.items[id]);`, put: `for (const id of now.open) if (was.open.includes(id) && rec(id).box === 0) out.opened.push(content.items[id]);`,
    suite: "test-sessions.js", expect: "the summary says New tense open" },
  { id: "reviews-spread-30-percent", what: "reviews are spread by 30% either way, not 10%",
    find: `const SPREAD = 0.1;`, put: `const SPREAD = 0.3;`,
    suite: "test-sessions.js", expect: "within 10% of the interval" },
  // ---- wrong options (test-choices.js)
  { id: "trap-is-a-word-of-the-sentence", what: "a word order trap may be a word the sentence already has",
    find: `if (acc.words.has(k)) return false;`, put: ``,
    suite: "test-choices.js", expect: "no word of the sentence" },
  { id: "meaning-offers-same-word", what: "a meaning choice may offer a word with the same Italian as a wrong option",
    find: `if (!v || ownIt.has(word(i)) || words.has(pid(i.id))) continue;`, put: `if (!v || words.has(pid(i.id))) continue;`,
    suite: "test-choices.js", expect: "no wrong option is right" },
  { id: "mixups-not-first", what: "a meaning choice no longer offers the words the learner has mixed up with it first (9.30)",
    find: `const score = (i) => (mixed.has(pid(i.id)) ? 4 : 0) + (kin(i) ? 2 : 0)`, put: `const score = (i) => (kin(i) ? 2 : 0)`,
    suite: "test-choices.js", expect: "remembered mix-ups are offered first" },
  // ---- the installed copy (test-install.js)
  { id: "back-button-unhandled", what: "the Android back button is no longer handled away from Today",
    find: `const want = S.screen !== "home";`, put: `const want = false;`,
    suite: "test-install.js", expect: "Units → back → Today" },
  // ---- reports (test-reports.js)
  { id: "report-lines-changed", what: "a report's lines are written key = value, which read-reports.js doesn't read",
    find: `if (parts.length) lines.push(k + ": " + parts[0],`, put: `if (parts.length) lines.push(k + " = " + parts[0],`,
    suite: "test-reports.js", expect: "one key: value line per field" },
  // ---- content (check-content.js)
  { id: "verb-form-misspelt", what: "a verb form in a grammar unit is misspelt (rifaciamo)",
    find: `"forms":{"presente":["rifaccio","rifai","rifà","rifacciamo","rifate","rifanno"]}`, put: `"forms":{"presente":["rifaccio","rifai","rifà","rifaciamo","rifate","rifanno"]}`,
    suite: "check-content.js", expect: "rifaciamo" },
  { id: "blank-which-you", what: "a blank's hint names the verb but not which “you”, so sta and state are refused where stai is asked (9.70)",
    find: `"text":"Come {stai}?","hint":"stare, tu"`, put: `"text":"Come {stai}?","hint":"stare"`,
    suite: "check-content.js", expect: "Blanks whose hint doesn't say which" },
  { id: "multi-en-list", what: "a Which ones work? item gives its English as a list, of which only the first is shown (9.40)",
    find: `"id":"mu-u03-w01","unit":"u03","type":"multi","prompt":"Which of these say “I work”?","en":"I work."`, put: `"id":"mu-u03-w01","unit":"u03","type":"multi","prompt":"Which of these say “I work”?","en":["I work.","I'm working."]`,
    suite: "check-content.js", expect: "Which ones work?: English as a list" },
  { id: "multi-colon", what: "a Which ones work? question runs into its sentence after a colon: Which of these say: I work? (9.66)",
    find: `"prompt":"Which of these say “I work”?"`, put: `"prompt":"Which of these say: I work?"`,
    suite: "check-content.js", expect: "Which ones work?: a sentence after a colon" },
  { id: "english-unquoted", what: "a note in a unit put right for it names its English without quotation marks: molto means very (9.73)",
    find: `Before an adjective molto means “very” and never changes: molto luminoso.`, put: `Before an adjective molto means very and never changes: molto luminoso.`,
    suite: "check-content.js", expect: "English named without quotation marks" },
  { id: "family-member-flatly-drops", what: "an explanation says that a family member drops the article, with no “usually” (settled at 9.75)",
    find: `A family member in the singular usually drops the article before the possessive: mia sorella.`, put: `A family member in the singular drops the article before the possessive: mia sorella.`,
    suite: "check-content.js", expect: "Wordings settled otherwise" },
  { id: "percentages-flatly", what: "an explanation says that percentages take the article, with no “usually” (settled at 9.76)",
    find: `Percentages usually take the masculine article: il trenta per cento.`, put: `Percentages take the masculine article: il trenta per cento.`,
    suite: "check-content.js", expect: "Wordings settled otherwise" },
  { id: "compound-ne-not-elided", what: "the compound tenses never elide ne: se ne era andato (9.33)",
    find: `const last = pr[pr.length - 1], elide = (last === "ne" || last === "la") && /^[aeiouàèéìòùh]/i.test(a);`, put: `const last = pr[pr.length - 1], elide = last === "la" && /^[aeiouàèéìòùh]/i.test(a);`,
    suite: "check-content.js", expect: "compoundForms disagrees with the Verbs section" },
  { id: "compound-wrong-aux-tense", what: "the congiuntivo trapassato takes the condizionale of its auxiliary: sarei andato (9.33)",
    find: `congiuntivo_passato: "congiuntivo_presente", congiuntivo_trapassato: "congiuntivo_imperfetto" };`, put: `congiuntivo_passato: "congiuntivo_presente", congiuntivo_trapassato: "condizionale" };`,
    suite: "check-content.js", expect: "compoundForms disagrees with the hand-written tables" },
  { id: "gerund-from-infinitive", what: "the gerund is built on the infinitive, not the imperfetto: fare → fando (9.33)",
    find: `const io = String(v.f[2][0]).replace(`, put: `const io = (base.slice(0, -3) + (/are$/.test(base) ? "avo" : "evo")) || String(v.f[2][0]).replace(`,
    suite: "check-content.js", expect: "Gerunds that disagree with the hand-written list" },
  { id: "straight-quotes", what: "a note names an English word in straight quotation marks (9.63)",
    find: `faro is the noun “lighthouse”.`, put: `faro is the noun 'lighthouse'.`,
    suite: "check-content.js", expect: "Straight quotation marks" },
  { id: "straight-quotes-in-option", what: "a multiple choice's option has an English word in straight quotation marks (9.67)",
    find: `"options":["però can move to the end of the clause; ma cannot","ma is formal, però informal","però means “and”",`, put: `"options":["però can move to the end of the clause; ma cannot","ma is formal, però informal","però means 'and'",`,
    suite: "check-content.js", args: [], expect: "Straight quotation marks" },
  { id: "stare-pronoun-joined-anywhere", what: "stare + gerund accepts a reflexive pronoun for another person joined to the gerund: stanno lavandoti (9.33)",
    find: `const right = (gotBefore === pr.join(" ") && !tail) || (!gotBefore && tail && tail === want);`, put: `const right = (gotBefore === pr.join(" ") && !tail) || (!gotBefore && !!tail);`,
    suite: "test-rules.js", args: ["--no-browser"], expect: "stanno lavandoti" },
  { id: "takes-slot-one-late", what: "Which preposition? blanks the word after the preposition: Ho smesso di ___ (9.33)",
    find: `if (between.every((x, j) => toks[at + j] === x) && at + between.length < toks.length) return at + between.length;`, put: `if (between.every((x, j) => toks[at + j] === x) && at + between.length + 1 < toks.length) return at + between.length + 1;`,
    suite: "check-content.js", expect: "the preposition isn't right after the verb" },
  { id: "prep-none-typed-refused", what: "Which preposition? refuses none typed where nothing goes (9.33)",
    find: `accepted: e[0] ? [e[0]] : TAKES_NONE.slice(),`, put: `accepted: e[0] ? [e[0]] : ["zzz"],`,
    suite: "test-rules.js", args: ["--no-browser"], expect: "for no preposition, none, nothing or niente is right" },
  { id: "passato-remoto-ere-one-form", what: "regular -ere verbs get only -ei in the passato remoto, never -etti (9.33)",
    find: `const two = !/t$/.test(stem), or = (a, b) =>`, put: `const two = false, or = (a, b) =>`,
    suite: "check-content.js", expect: "passatoRemoto disagrees with the hand-written tables" },
  { id: "passato-remoto-not-searched", what: "Look up no longer finds a verb from its passato remoto (9.33)",
    find: `i.type === "vtense" && i.step === 0 && vgVerbNamed(i.it) ? prText(vgVerbNamed(i.it)) : ""];`, put: `""];`,
    suite: "test-speedups.js", expect: "find a verb from its passato remoto" },
  { id: "weak-spots-any-sentence", what: "a session aimed at the persons missed builds Verb in a sentence on another person's sentence (found at 9.33)",
    find: `sents = verbSentences(item).filter(x => !focusWeak || weak.includes(x.p))`, put: `sents = verbSentences(item)`,
    suite: "test-verbs.js", args: ["--verbs", "parlare,andare,mangiare,dormire"], expect: "Practise my weak spots" },
  { id: "compound-parts-agreement-silent", what: "Build the compound's explanation says the agreement is right when it isn't (9.33)",
    find: `out.push(ends.includes(gotEnd) ? ok("Agreement", agreeWhy + ".") : no("Agreement", agreeWhy + "."));`, put: `out.push(ok("Agreement", agreeWhy + "."));`,
    suite: "test-rules.js", args: ["--no-browser"], expect: "Build the compound: andare, lei" },
  // ---- through the screen (test-items.js, test-verbs.js)
  { id: "sort-check-inverted", what: "Sort the words marks a right sorting wrong",
    find: `finishAnswer(ex.item.rows.every((r, i) => ex.item.groups[sel[i]] === r.group)`, put: `finishAnswer(ex.item.rows.every((r, i) => ex.item.groups[sel[i]] !== r.group)`,
    suite: "test-items.js", args: ["u01", "--repeats", "1"], expect: "every right answer is marked right" },
  { id: "verb-table-checks-wrong-cell", what: "a verb table checks every cell against the io form",
    find: `const res = v.trim() ? checkAnswer(v, ex.accepted[p], { typos: false }) : { ok: false };`, put: `const res = v.trim() ? checkAnswer(v, ex.accepted[0], { typos: false }) : { ok: false };`,
    suite: "test-verbs.js", args: ["--verbs", "parlare"], expect: "every right answer is marked right" },
  { id: "word-order-any-order", what: "word order and Build the rewrite accept the right words in any order (9.35: the item test's wrong answer, the last word alone, let this through)",
    find: `const ok = q.ex.targetSeqs.some(t => t.join(" ") === seq);`, put: `const ok = q.ex.targetSeqs.some(t => t.slice().sort().join(" ") === seq.split(" ").sort().join(" "));`,
    suite: "test-items.js", args: ["u01", "--repeats", "1"], expect: "every wrong answer is marked wrong" },
  // ---- self-grading retired (9.34): every new item's first exercise is answered, and the Verbs card is read, not counted
  { id: "new-word-unexplained", what: "a new word's first exercise doesn't show its explanation after a right answer (9.34)",
    find: `if (introduce) return Object.assign(mcMeaning(ex, item, newWordToEn()), { showWhy: true });`, put: `if (introduce) return mcMeaning(ex, item, newWordToEn());`,
    suite: "test-course.js", args: ["--units", "u01"], expect: "self-graded" },
  { id: "rewrite-tile-from-answer", what: "Build the rewrite may offer a word of the answer as one of its two extra words (9.34)",
    find: `!own.has(deaccent(n)) && !SUBJ_PRONOUN.test(n)`, put: `!SUBJ_PRONOUN.test(n)`,
    suite: "test-course.js", args: ["--units", "u03,u14,u15"], expect: "by tapping" },
  { id: "rewrite-tiles-too-few", what: "Build the rewrite is built for a rewrite of one or two words, whose tiles give it away (9.35: Dammelo! was one tile of three)",
    find: `if (introduce && tileCount(ans[0]) >= TILES_MIN) return transformBank(ex, item);`, put: `if (introduce) return transformBank(ex, item);`,
    suite: "test-course.js", args: ["--units", "u13,u14"], expect: "the tiles give the answer away" },
  { id: "pick-form-reasonless", what: "Pick the form's wrong forms of the same tense have no reason (9.34)",
    find: `.map(x => PERSONS[x]).join(" and ")} form; \${PERSONS[p]} is \${right}.\`);`, put: `.map(x => PERSONS[x]).join(" and ")} form; \${PERSONS[p]} is \${right}.\` && "");`,
    suite: "test-course.js", args: ["--units", "u03"], expect: "reasons" },
  { id: "meantype-not-english", what: "What does it mean? checks the English as if it were Italian, so a gloss's bracket or leading to is refused (9.34)",
    find: `typeKey: "meanType", kind: "recognition", mode: "typed", typos: true, english: true,`, put: `typeKey: "meanType", kind: "recognition", mode: "typed", typos: true, english: false,`,
    suite: "test-course.js", args: ["--units", "u01,u02"], expect: "What does it mean? accepts every gloss" },
  { id: "verb-card-counts", what: "the Verbs section's New verb card counts as a right answer, with XP, as its Got it did until 9.33",
    find: `applyResult(ex.item.id, true, ex.kind, true, null); // as a repeat does`, put: `session.answered++; session.correct++; session.xp++; applyResult(ex.item.id, true, ex.kind, false, ex.typeKey); // as a repeat does`,
    suite: "test-verbs.js", args: ["--verbs", "parlare"], expect: "counts nothing" },
  // ---- the practice types added in 9.36, one each
  { id: "ask-pronoun-after-refused", what: "Write the question refuses a subject pronoun at the end of the question: Di dove sei tu? (9.36)",
    find: `  if (opts.question) { // Ask the question:`, put: `  if (false) { // Ask the question:`,
    suite: "test-rules.js", args: ["--no-browser"], expect: "Ask the question, typed: “Di dove sei tu?” is right" },
  { id: "opening-refused", what: "Write the question refuses a greeting and a name in front of a right question: Ciao Anna, sei libera oggi? (9.64)",
    find: `for (const o of opts.to ? openingsOff(text, opts.to) : []) {`, put: `for (const o of []) {`,
    suite: "test-rules.js", args: ["--no-browser"], expect: "To a friend: “Ciao Anna, sei libera oggi?” is right" },
  { id: "opening-any-register", what: "scusa and ciao are taken in front of a question to someone called Lei, scusi to a friend (9.64)",
    find: `if (!o.suits || !form ||`, put: `if (o.suits !== null ||`,
    suite: "test-course.js", args: ["--units", "u01"], expect: "Scusi to a friend, and Scusa or Ciao to someone called Lei, are refused" },
  { id: "opening-without-its-reason", what: "the answer panel doesn't say why a greeting that doesn't suit is wrong (9.64)",
    find: `(!fb.ok && ex.mode === "typed" && fb.note ? `, put: `(false ? `,
    suite: "test-ui.js", args: ["--only", "newTypes"], expect: "says that scusi is for someone you call Lei" },
  { id: "card-article-refused", what: "a flashcard typed in Italian refuses the noun with its article: la birra for beer (9.65)",
    find: `accepted: arr(item.it).concat(cardWithArticle(item)), shownAnswer`, put: `accepted: arr(item.it), shownAnswer`,
    suite: "test-rules.js", args: ["--no-browser"], expect: "typed “la birra” → right" },
  { id: "card-any-article", what: "a flashcard takes the noun with an article that isn't its own: il zaino (9.65)",
    find: `vowel ? "l'" : p === "nf" ? "la" : lo ? "lo" : "il"`, put: `vowel ? "l'" : p === "nf" ? "la" : "il"`,
    suite: "test-rules.js", args: ["--no-browser"], expect: "typed “lo zaino” → right" },
  { id: "plural-card-without-article", what: "a plural noun card has lost its article, so the app would take la forbici (9.65)",
    find: `"it":"forbici","en":["scissors"],"pos":"nf","art":"le"`, put: `"it":"forbici","en":["scissors"],"pos":"nf"`,
    suite: "check-content.js", args: [], expect: "Noun cards in -i with no art" },
  { id: "one-form-woman-refused", what: "a noun with one form for a man and a woman refuses the feminine article: la turista (9.65)",
    find: `accepted: [answer].concat(other || []), answer,`, put: `accepted: [answer], answer,`,
    suite: "test-rules.js", args: ["--no-browser"], expect: "turista, definite article: “la” → right" },
  { id: "one-form-two-right-options", what: "the Article drill offers il and la beside each other for turista, both right (9.65)",
    find: `a !== answer && a !== other`, put: `a !== answer`,
    suite: "test-rules.js", args: ["--no-browser"], expect: "turista, definite article: only one right article among the options" },
  { id: "second-plural-refused", what: "a noun's other right plural is refused: i ginocchi (9.65)",
    find: `accepted: toPl ? [pl].concat(arr(item.plAlso || [])) : [sing]`, put: `accepted: toPl ? [pl] : [sing]`,
    suite: "test-rules.js", args: ["--no-browser"], expect: "ginocchio, plural: “i ginocchi” → right" },
  { id: "old-wording-back", what: "an explanation says again that stanco keeps the h, which it never had (9.65)",
    find: `The feminine plural always adds an h: stanche.`, put: `The feminine plural always keeps the h: stanche.`,
    suite: "check-content.js", args: [], expect: "Wordings settled otherwise" },
  { id: "old-infinitive-wording-back", what: "an explanation says again that every infinitive ends in -are, -ere or -ire (9.67)",
    find: `"explanation":"Nearly every infinitive ends in -are, -ere or -ire`, put: `"explanation":"Every infinitive ends in -are, -ere or -ire`,
    suite: "check-content.js", args: [], expect: "Wordings settled otherwise" },
  { id: "infix-back", what: "an explanation speaks of the -isc- infix again, a word the course never explains (9.72)",
    find: `-isc- verbs keep -isc- in the tu imperative: pulisci!`, put: `-isc- verbs keep the infix in the tu imperative: pulisci!`,
    suite: "check-content.js", args: [], expect: "Wordings settled otherwise" },
  { id: "ista-without-both", what: "a noun in -ista has lost its “both”, so la giornalista would be refused (9.65)",
    find: `"it":"giornalista","en":["journalist"],"pos":"noun","gender":"m","art":"il","indef":"un","plural":"giornalisti","artPl":"i","both":true`, put: `"it":"giornalista","en":["journalist"],"pos":"noun","gender":"m","art":"il","indef":"un","plural":"giornalisti","artPl":"i"`,
    suite: "check-content.js", args: [], expect: "Nouns in -ista without" },
  { id: "english-option-unquoted", what: "after a wrong meaning the panel says “You chose well”, as if it were praise (9.67)",
    find: "`${youChose(\"“\" + fb.given + \"”\")} that is ${esc(w)}.`", put: "`${youChose(fb.given)} that is ${esc(w)}.`",
    suite: "test-rules.js", args: ["--no-browser"], expect: "the English word chosen stands in quotation marks" },
  { id: "blank-touches-word", what: "a blank written against the next word touches it, which gives bell' away in Che bell'uomo (9.73)",
    find: `.prompt .bgap { display: inline-block; width: .28em; }`, put: `.prompt .bgap { display: none; }`,
    suite: "test-ui.js", args: ["--only", "newTypes"], expect: "a blank written against the next word has a space after it" },
  { id: "hint-two-brackets", what: "a hint with a bracket of its own is shown inside a second pair (9.73)",
    find: "${/\\(/.test(item.cloze.hint) ? esc(item.cloze.hint) : `(${esc(item.cloze.hint)})`}", put: "(${esc(item.cloze.hint)})",
    suite: "test-ui.js", args: ["--only", "newTypes"], expect: "a hint with a bracket of its own" },
  { id: "glosses-said-twice", what: "the other meanings of a word are listed with the one already shown (9.67)",
    find: `enList(ex.item) : [answer]).filter(a => normalize(a) !== normalize(near));`, put: `enList(ex.item) : [answer]);`,
    suite: "test-ui.js", args: ["--only", "newTypes"], expect: "without the one already shown" },
  { id: "wrong-order-blamed", what: "right words in the wrong order get the reason of a word that wasn't used (9.65)",
    find: `return !fb.ok && !!fb.given && arr(ex.accepted).some(a => words(a) === words(fb.given)); };`, put: `return false; };`,
    suite: "test-rules.js", args: ["--no-browser"], expect: "the right words in another order are said to be right words" },
  { id: "grid-note-repeated", what: "a grid's note is said over and over, once for each wrong box (9.65)",
    find: `for (const [k, m] of missed) why.push(`, put: `for (const [k, m] of [...missed, ...missed]) why.push(`,
    suite: "test-rules.js", args: ["--no-browser"], expect: "a grid: one note for three boxes" },
  { id: "two-words-refused", what: "buon giorno, buona sera and buona notte are refused where one word is asked for (9.64)",
    find: `/i.test(before || "") ? m : (before || "") + good);`, put: `/i.test(before || "") ? m : m);`,
    suite: "test-rules.js", args: ["--no-browser"], expect: "\"Buon giorno, signora!\" for" },
  { id: "place-any-gap-right", what: "Where does it go? marks every gap right (9.36)",
    find: `finishAnswer(ex.gaps.some(x => x.gap === g), "",`, put: `finishAnswer(true, "",`,
    suite: "test-rules.js", args: ["--no-browser"], expect: "Where does it go?: gap 5 is wrong" },
  { id: "multi-subset-right", what: "Which ones work? counts some of the right options, without the others, as right (9.36)",
    find: `finishAnswer(opts.every((o, i) => o.ok === sel.includes(i)), "",`, put: `finishAnswer(sel.every(i => opts[i].ok), "",`,
    suite: "test-rules.js", args: ["--no-browser"], expect: "Which ones work?: ticking delle is wrong" },
  { id: "grid-one-box-enough", what: "Fill the grid counts the grid right when any one box is right (9.36)",
    find: `finishAnswer(Object.values(cells).every(c => c.ok), notes.join(" "), ex.item.rows.map(`, put: `finishAnswer(Object.values(cells).some(c => c.ok), notes.join(" "), ex.item.rows.map(`,
    suite: "test-ui.js", args: ["--only", "newTypes"], expect: "Fill the grid: a wrong box gives Not quite" },
  { id: "ask-anche-pronoun-dropped", what: "Ask the question accepts Sei di Roma anche? for Sei di Roma anche tu?, dropping the pronoun after anche (9.37)",
    find: `if (m && !/(^| )anche$/.test(m[1]) && fits(m[1]`, put: `if (m && fits(m[1]`,
    suite: "test-rules.js", args: ["--no-browser"], expect: "Ask the question, typed: “Sei di Roma anche?” is wrong" },
  { id: "dialogue-any-order", what: "Put it in order counts any order as right once every line is placed (9.36)",
    find: `finishAnswer(order.every((li, k) => li === k + 1), "",`, put: `finishAnswer(order.length === ex.slots, "",`,
    suite: "test-items.js", args: ["--ids", "dl-u14-z01,dl-u14-z02", "--repeats", "1"], expect: "every wrong answer is marked wrong" },
  // ---- the Wild card button, the unit that has gone, mixed questions and the Course review page (9.59)
  { id: "wild-begun-by-shared-words", what: "a unit counts as begun by words it shares with other units (9.59)",
    find: `WAS_WILD.has(id) || (s && s.units.size !== 1)) continue;`, put: `WAS_WILD.has(id)) continue;`,
    suite: "test-rules.js", args: ["--no-browser"], expect: "twelve words shared with other units begin none of them" },
  { id: "wild-past-the-daily-limit", what: "the Wild card takes new questions though today's are used up (9.59)",
    find: `const begun = begunUnits(), most = newLeftToday(),`, put: `const begun = begunUnits(), most = target,`,
    suite: "test-rules.js", args: ["--no-browser"], expect: "with none left today: twelve questions, every one already met" },
  { id: "wild-units-take-no-turns", what: "the Wild card takes one unit's questions until they run out before the next unit's (9.59)",
    find: `(a === null || turns.get(b) < turns.get(a))`, put: `a === null`,
    suite: "test-rules.js", args: ["--no-browser"], expect: "each comes up two or three times in twelve" },
  { id: "wild-mixed-too-soon", what: "the Wild card asks a mixed question when only one of its units has been begun (9.59)",
    find: `i.mix.every(x => turns.has(x))`, put: `i.mix.some(x => turns.has(x))`,
    suite: "test-rules.js", args: ["--no-browser"], expect: "no mixed one that draws on it" },
  { id: "wild-due-first", what: "the Wild card asks what is due first, as Review does (9.59)",
    find: `met: shuffle(all.filter(i => plain(i) && met(i.id)).map(i => i.id))`, put: `met: all.filter(i => plain(i) && met(i.id)).map(i => i.id).sort((a, b) => rec(a).due - rec(b).due)`,
    suite: "test-rules.js", args: ["--no-browser"], expect: "a question due and often missed comes no sooner" },
  { id: "wild-same-units-again", what: "the units left out of the last Wild card session don't come first in the next (9.59)",
    find: `const order = shuffle(begun).sort((a, b) => before(a) - before(b)),`, put: `const order = shuffle(begun),`,
    suite: "test-sessions.js", expect: "the units left out of one session all come up in the next" },
  { id: "stare-gerund-refused", what: "Sto aspettando Marco is refused where the item lists only Aspetto Marco (9.68)",
    find: `now: /^(?:translate|reply|ask)$/.test(ex.typeKey) ? ex.item : null`, put: `now: null`,
    suite: "test-rules.js", args: ["--no-browser"], expect: "“I'm waiting for Marco.” Sto aspettando Marco.: right" },
  { id: "stare-gerund-for-a-plan", what: "stare + gerund is taken for a plan: Quando stai partendo? (9.68)",
    find: `plan: !/\\bnow\\b/i.test(s) && ING_PLAN.test(`, put: `plan: false && ING_PLAN.test(`,
    suite: "test-rules.js", args: ["--no-browser"], expect: "“When are you leaving?” Quando stai partendo?: wrong, saying why" },
  { id: "stare-gerund-of-a-state", what: "stare + gerund is taken with a verb that says how things are: Sto restando in albergo (9.68)",
    find: `const state = x.verbs.find(v => STARE_STATE.has(v));`, put: `const state = "";`,
    suite: "test-rules.js", args: ["--no-browser"], expect: "Sto restando in albergo.: wrong, saying why" },
  { id: "gerund-ending-forgiven", what: "the other ending of a gerund passes as a slip: Sto partando (9.68)",
    find: ` || gerundEnd(...pair)))`, put: `))`,
    suite: "test-rules.js", args: ["--no-browser"], expect: "Sto partando per Roma.: wrong, saying why" },
  { id: "another-gerund-forgiven", what: "a slip that makes another verb's gerund is forgiven: Sto invitando un'email for inviando (9.68)",
    find: `if (g) addIt(g.bare); `, put: ``,
    suite: "test-rules.js", args: ["--no-browser"], expect: "Sto invitando un'email.: wrong" },
  { id: "verb-ending-forgiven", what: "the ending of another group of verbs passes as a slip: Abitono for Abitano (9.69)",
    find: ` || verbEnd(f, a);`, put: `;`,
    suite: "test-rules.js", args: ["--no-browser"], expect: "Abitono a Bologna. for Abitano a Bologna.: a mistake, with its reason" },
  { id: "verb-ending-too-strict", what: "any wrong vowel in the loro form counts as another group's ending: Se la caveno (9.69)",
    find: `if (last && last.index === at && t[at] !== "e")`, put: `if (last && last.index === at)`,
    suite: "test-rules.js", args: ["--no-browser"], expect: "Se la caveno. for Se la cavano.: still a slip, forgiven" },
  { id: "noun-taken-for-a-verb", what: "a slip in a noun spelt like a verb's form is refused with a reason about the verb: la saleva for la saliva (9.69)",
    find: `if (noun(a) && (aw.length === 1`, put: `if (false && (aw.length === 1`,
    suite: "test-rules.js", args: ["--no-browser"], expect: "la saleva for la saliva: still a slip, forgiven" },
  { id: "twins-refused", what: "Usciamo questa sera? is refused where the item lists only Usciamo stasera? (9.70)",
    find: `twins: /^(?:translate|transform|reply|ask|place)$/.test(ex.typeKey), ways:`, put: `twins: false, ways:`,
    suite: "test-rules.js", args: ["--no-browser"], expect: "translate: Questa sera resto qua. is right" },
  { id: "twins-in-a-set-phrase", what: "di qua passes for di qui, and so qua e là for qui e là (9.70)",
    find: `qua(?! e (?:là|la|lì|li)(?!\\p{L}))`, put: `qua`,
    suite: "test-rules.js", args: ["--no-browser"], expect: "qui e là for qua e là: wrong" },
  { id: "reply-pronoun-refused", what: "Sì, noi abbiamo due figli is refused where the item lists Sì, abbiamo due figli (9.70)",
    find: `typedOption(opts.to, typed) != null ? null : replyPronoun(t);`, put: `true ? null : null;`,
    suite: "test-rules.js", args: ["--no-browser"], expect: "Sì, noi abbiamo due figli. for Sì, abbiamo due figli.: right" },
  { id: "wrong-option-forgiven", what: "a reply's own wrong option, typed, passes as a slip: Sì, veno anch'io! (9.70)",
    find: `if (pair && opts.to && typedOption(opts.to, typed) != null) return`, put: `if (false) return`,
    suite: "test-rules.js", args: ["--no-browser"], expect: "Sì, veno anch'io!: Not quite, with the option's own note" },
  { id: "thousands-point-refused", what: "1.000.000 is refused for un milione, though the lesson writes it so (9.76)",
    find: `accepted: [...new Set([figures(item.value), String(item.value), item.value.toLocaleString("de-DE")])]`, put: `accepted: [String(item.value)]`,
    suite: "test-rules.js", args: ["--no-browser"], expect: "un milione: 1.000.000 is right" },
  { id: "mila-in-figures", what: "the card for diecimila is explained with 10mila (9.76)",
    find: "mille becomes -mila: ${head.slice(0, -4)} + -mila = ${head}.", put: "mille becomes -mila: ${k}mila.",
    suite: "test-rules.js", args: ["--no-browser"], expect: "the panel on diecimila" },
  { id: "figures-without-a-word", what: "Ho 28 anni is refused with nothing said, where the item wants the word (9.76)",
    find: `if (!res.ok && !res.note && !ex.english && /\\d/.test(text)) res.note = figuresWhy(`, put: `if (false) res.note = figuresWhy(`,
    suite: "test-rules.js", args: ["--no-browser"], expect: "translate: Ho 28 anni. for Ho ventotto anni.: wrong, for its figures alone" },
  { id: "figures-shorter-shown", what: "Ho 28 anni is answered with the shorter Ventotto anni, the nearer in letters (9.76)",
    find: `res.closest = arr(ex.accepted).find(a => took([a])) || res.closest; return true; });`, put: `return true; });`,
    suite: "test-rules.js", args: ["--no-browser"], expect: "the panel shows Ho ventotto anni., not the shorter" },
  { id: "tu-a-che-piano", what: "Tu a che piano abiti? is refused: any noun after che but a few stops the pronoun being seen (9.76)",
    find: `const v = leadVerb(q.replace(QUESTION_NOUN, "")) || leadVerb(`, put: `const v = leadVerb(`,
    suite: "test-rules.js", args: ["--no-browser"], expect: "Tu a che piano abiti? for A che piano abiti?: right" },
  { id: "third-in-figures-refused", what: "3rd is refused for third, though 3 passes for three (9.76)",
    find: '.replace(/\\b(\\d{1,6})(?:st|nd|rd|th)\\b/g, (m, d) => th(w(Number(d))))', put: "",
    suite: "test-rules.js", args: ["--no-browser"], expect: 'FAIL "3rd" for ["third"]' },
  { id: "quarantaanni", what: "quaranta typed in the blank of quarant'anni joins the noun: Ho quarantaanni (until 9.76)",
    find: `full && !/'$/.test(b) ? " " : /(^|`, put: `/(^|`,
    suite: "test-rules.js", args: ["--no-browser"], expect: "translate: Ho quaranta anni." },
  { id: "ordinal-after-noun", what: "the agreement drill puts an ordinal after its noun: i numeri ventesimi (until 9.76)",
    find: `const first = ORDINAL.test(item.forms[0]), counted`, put: `const first = false, counted`,
    suite: "test-rules.js", args: ["--no-browser"], expect: "agreement: primo goes before libro" },
  { id: "decimal-without-a-word", what: "4,5 typed for quattro virgola cinque is refused with no reason (until 9.76)",
    find: `(?:[. ]\\d{3})+|\\d{1,3},\\d{1,2}|\\d{1,6})(?!`, put: `(?:[. ]\\d{3})+|\\d{1,6})(?!`,
    suite: "test-rules.js", args: ["--no-browser"], expect: "translate: Fa 4,5." },
  { id: "long-correction-off-screen", what: "the right answer beside a long box of Complete the sentence runs off the screen (until 9.76)",
    find: `if (fix && long) { late.push(fix); return box; }`, put: ``,
    suite: "test-ui.js", args: ["--only", "newTypes"], expect: "Endings: no sentence of the course runs off its card" },
  { id: "last-gap-after-stop", what: "Where does it go?'s last gap stands after the full stop, alone on a line (until 9.76)",
    find: 'match(/^(.*?)([.!?…]*)$/);\n  return `<div class="plhead">', put: 'match(/^(.*)()$/);\n  return `<div class="plhead">',
    suite: "test-ui.js", args: ["--only", "newTypes"], expect: "Where does it go?: the last gap stands beside the last word" },
  { id: "syllables-broken", what: "a word shown in syllables breaks across lines: quat-TOR-di-ci (until 9.76)",
    find: `w => SYLLABLES.test(w) ? w.replace(/-/g, "\\u2011") : w`, put: `w => w`,
    suite: "test-ui.js", args: ["--only", "newTypes"], expect: "its syllables kept on one line" },
  { id: "figures-as-the-model", what: "a wrong answer in words is shown an accepted one in figures: il uno maggio → il 1º maggio (until 9.76)",
    find: `if (words && /\\d/.test(a)) return;`, put: ``,
    suite: "test-rules.js", args: ["--no-browser"], expect: "the answer shown for Oggi è il uno maggio." },
  { id: "percento-refused", what: "il dieci percento, in two words as a rule, is refused in one (9.76)",
    find: `, percento: "per cento" };`, put: ` };`,
    suite: "test-rules.js", args: ["--no-browser"], expect: "Il dieci percento." },
  { id: "lei-dove-lavori", what: "Lei dove lavori? passes for Dove lavori?, because che lei lavori is a form too (9.76)",
    find: `v.ps.asks.has(SUBJ_PERSON[p])`, put: `v.ps.has(SUBJ_PERSON[p])`,
    suite: "test-rules.js", args: ["--no-browser"], expect: "Lei dove lavori? for Dove lavori?: Not quite" },
  { id: "number-panel-bare", what: "a wrong answer to un milione is corrected as 1000000, with no points (9.76)",
    find: `|| ex.english && ex.typeKey !== "number") && fb.closest;`, put: `|| ex.english) && fb.closest;`,
    suite: "test-ui.js", args: ["--only", "newTypes"], expect: "the correction has them too" },
  { id: "ways-refused", what: "Può darmi una mano? is refused where the item lists only Mi può dare una mano? (9.71)",
    find: `ways: /^(?:translate|reply|ask)$/.test(ex.typeKey) ? ex.item : null }, res =`, put: `ways: null }, res =`,
    suite: "test-rules.js", args: ["--no-browser"], expect: "translate: Può darmi una mano domani? is right" },
  { id: "one-moved-as-a-pronoun", what: "si meaning one is moved to the infinitive: Può entrarsi? for Si può entrare? (9.71)",
    find: `PRON_ONE = /^(?:mi|ti|ci|vi|lo|la|li|le|gli|ne)$/;`, put: `PRON_ONE = /^(?:mi|ti|si|ci|vi|lo|la|li|le|gli|ne)$/;`,
    suite: "test-rules.js", args: ["--no-browser"], expect: "Può entrarsi? for Si può entrare?: wrong" },
  { id: "a-me-mi-without-its-reason", what: "A me mi piace is refused without saying why (9.71)",
    find: `{ note: pronounPlaceWhy(typed, (t) => checkAnswer(t, all, plain).ok) }`, put: `{ note: "" }`,
    suite: "test-rules.js", args: ["--no-browser"], expect: "A me mi piace la pizza. for Mi piace la pizza.: wrong, with its reason" },
  { id: "liked-first-refused", what: "La pizza mi piace is refused where the item lists only Mi piace la pizza (9.71)",
    find: `if (!/^(?:piac|interess|manc|serv)/.test(w[v]) || stop(v)) return;`, put: `return;`,
    suite: "test-rules.js", args: ["--no-browser"], expect: "La pizza mi piace. for Mi piace la pizza.: right" },
  { id: "a-me-shown-unasked", what: "a wrong answer to Sì, mi è piaciuta molto is shown Sì, a me è piaciuta molto (9.71)",
    find: `.filter(x => !x.stress || toWhom)`, put: ``,
    suite: "test-rules.js", args: ["--no-browser"], expect: "“Sì, mi è piaciuta molto.” is the answer shown" },
  { id: "endings-one-name", what: "Complete the endings keeps its name where a box wants a whole word (9.71)",
    find: `? "Complete the sentence" : "Complete the endings"`, put: `? "Complete the endings" : "Complete the endings"`,
    suite: "test-ui.js", args: ["--only", "newTypes"], expect: "Complete the sentence where a box wants a whole word" },
  { id: "wrong-sentence-read-out", what: "Add it reads its sentence out although it is wrong without its word (9.71)",
    find: `mode: "typed", typos: false, showWhy: introduce, say: goodWithout(item) ? item.it : null,`, put: `mode: "typed", typos: false, showWhy: introduce, say: item.it,`,
    suite: "test-ui.js", args: ["--only", "newTypes"], expect: "Add it: no speaker beside a sentence that is wrong without its a" },
  { id: "preposition-called-spare", what: "a sentence is read out before its answer although it lacks a preposition (9.71)",
    find: `const SPARE_WORD = /^(?:non|`, put: `const SPARE_WORD = /^(?:da|non|`,
    suite: "test-ui.js", args: ["--only", "readAloud"], expect: "read only the Italian they show" },
  { id: "dispiaccio-table", what: "Mi dispiace is answered with the table dispiaccio, dispiaci… (9.71)",
    find: `if (!SAYS_WHO_FOR.test(v.verb.it) || (v.p !== 2 && v.p !== 5)) return "";`, put: `return "";`,
    suite: "test-ui.js", args: ["--only", "newTypes"], expect: "the panel's table is mi dispiace, ti dispiace" },
  { id: "gone-unit-to-the-first", what: "a Continue unit of u17, which has gone, opens at the first unit (9.59)",
    find: `at === LAST_UNIT_GONE && goneTo() || (first ? first.id : null)`, put: `(first ? first.id : null)`,
    suite: "test-rules.js", args: ["--no-browser"], expect: "Continue at u17 opens at u18" },
  { id: "moved-record-written-back", what: "a removed question's record joined to another's isn't marked as the later, so a device on an earlier version and this one write their own back at each other (9.59)",
    find: `Object.assign({}, m, { lastSeen: Math.max(a.lastSeen || 0, b.lastSeen || 0) + 1 })`, put: `m`,
    suite: "test-progress.js", expect: "a device on the version before writes its own copies back" },
  { id: "mixed-question-too-early", what: "a mixed question is said to draw on fewer units than it does, so it sits after the last of them (9.59)",
    find: `"mix":["u05","u08","u15"]`, put: `"mix":["u05","u08"]`,
    suite: "check-content.js", expect: "so it belongs in the last of them" },
  { id: "mixed-practised-too-early", what: "Practise this section asks a mixed question from a later unit (9.59)",
    find: `if (!it.mix || hit.at.unit === u.id) hit.list.push(it.id);`, put: `hit.list.push(it.id);`,
    suite: "test-speedups.js", expect: "each item's lesson section, worked out in idle time" },
  { id: "review-page-not-searched", what: "Look up doesn't search the Course review page (9.59)",
    find: `for (const u of content.units.concat(REVIEW)) {`, put: `for (const u of content.units) {`,
    suite: "test-speedups.js", expect: "Look up finds the same lesson sections" },
  { id: "link-one-section-on", what: "a link to a lesson's section opens the section after it (9.59)",
    find: `data-tab="lesson" data-jump="\${Number(n) - 1}">\${t || esc(pageOf(id).title)}</a>`, put: `data-tab="lesson" data-jump="\${Number(n)}">\${t || esc(pageOf(id).title)}</a>`,
    suite: "test-ui.js", args: ["--only", "courseReview"], expect: "opens its lesson at its section" },
  { id: "review-link-one-section-on", what: "a link to one of the Course review page's own sections jumps to the section after it (9.61)",
    find: `class="xref" data-lsec="\${Number(n) - 1}">`, put: `class="xref" data-lsec="\${Number(n)}">`,
    suite: "test-ui.js", args: ["--only", "courseReview"], expect: "every link to one of the page's own sections" },
  { id: "review-example-no-english", what: "an Italian example on the Course review page has no English under it (9.61)",
    find: `"Domani parto.\\n~I'm leaving tomorrow."`, put: `"Domani parto."`,
    suite: "check-content.js", expect: "has no English under it" },
  { id: "phone-back-loses-the-place", what: "the phone's back button returns to the top of the screen, not to the place left (9.59)",
    find: `if (BACK_ON && "scrollRestoration" in history) history.scrollRestoration = "manual";`, put: ``,
    suite: "test-ui.js", args: ["--only", "courseReview"], expect: "and so does the phone's back button" },
  { id: "sort-sentence-squeezed", what: "a sentence to sort is squeezed beside its groups, and its words break in two (9.70)",
    find: `.sortrow .sw { flex: 1 1 auto;`, put: `.sortrow .sw { flex: 1 1 4.5em;`,
    suite: "test-ui.js", args: ["--only", "newTypes"], expect: "no word of the course is broken across two lines" },
  { id: "two-people-answers", what: "Ask the question says “Luca e Sara answers” over a reply from two people (9.70)",
    find: "${esc(item.who ? answers(item.who) : \"The reply\")}", put: "${esc(item.who ? item.who + \" answers\" : \"The reply\")}",
    suite: "test-ui.js", args: ["--only", "newTypes"], expect: "two people “answer”, and their names are joined in English" },
  { id: "grid-box-width-tells", what: "a grid's boxes are each as wide as their own answer, so sono and ho can be told apart before typing (9.72)",
    find: `w = widths[i].toFixed(2), cz`, put: `w = Math.max(2, ...b.accepted.map(chWidth)).toFixed(2), cz`,
    suite: "test-ui.js", args: ["--only", "newTypes"], expect: "every box of a column is as wide as the others" },
  { id: "match-slip-without-marks", what: "after a wrong pair, the two languages run together without quotation marks (9.72)",
    find: "return /[“”]/.test(t) ? t : `“${t}”`; }", put: "return t; }",
    suite: "test-ui.js", args: ["--only", "newTypes"], expect: "naming the slip" },
  { id: "grid-marks-beside-the-box", what: "a grid's ticks and crosses stand beside the boxes, so a marked grid is wider than the phone (9.63)",
    find: `.gridt .nw .gmark { position: relative; margin: -36px -10px 0 -12px;`, put: `.gridt .nw .gmark { position: relative; margin: 0;`,
    suite: "test-ui.js", args: ["--only", "newTypes"], expect: "no grid of the course is wider than the screen" },
  { id: "tapped-word-folded", what: "Spot the mistake names a tapped word in small letters, as the checker folds it: “You tapped anna” (found at 9.75)",
    find: `const w = bareWord(ex.tokens[ex.picked].w); why.push(`, put: `const w = ex.tokens[ex.picked].n; why.push(`,
    suite: "test-ui.js", args: ["--only", "newTypes"], expect: "names it as it stands in the sentence" },
  { id: "kids-as-i-ragazzi", what: "the line over an answer says “I ragazzi answer”, which reads as the English “I” (found at 9.75)",
    find: `.replace(/^i ragazzi$/i, "The kids")`, put: ``,
    suite: "test-ui.js", args: ["--only", "newTypes"], expect: "The kids answer" },
  { id: "flag-names-the-old-unit", what: "a report of a flag names the unit its question was in when it was flagged (9.59)",
    find: `return it ? it.unit : f.unit; };`, put: `return f.unit; };`,
    suite: "test-reports.js", expect: "a question that has moved since it was flagged" },
  // ---- other browsers (test-browsers.js; in Chromium where Firefox and WebKit aren't installed)
  { id: "backup-file-not-read", what: "choosing a backup file on Your data does nothing",
    find: `const prf = document.getElementById("progressFile"); if (prf) prf.onchange = `, put: `const prf = document.getElementById("progressFile"); if (prf) prf.onclick = `,
    suite: "test-browsers.js", expect: "a backup file chosen on Your data is merged in" },
  // ---- speed (test-perf.js); left out with --no-speed
  { id: "idle-work-in-long-slices", what: "work done while the phone is idle runs in slices of up to 400 ms",
    find: `const end = Date.now() + Math.max(5, Math.min(25, d && d.timeRemaining ? d.timeRemaining() : 25));`, put: `const end = Date.now() + 400;`,
    suite: "test-perf.js", expect: "figure(s) over budget" },
];

function run(fault, dir) {
  return new Promise((done) => {
    const src = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
    const n = src.split(fault.find).length - 1;
    if (n !== 1) return done({ result: "NOT FOUND", detail: n ? `the text is there ${n} times` : "the text is not in index.html", secs: 0 });
    const copy = path.join(dir, fault.id, "index.html");
    fs.mkdirSync(path.dirname(copy), { recursive: true });
    fs.writeFileSync(copy, src.replace(fault.find, () => fault.put));
    const t0 = Date.now();
    const child = spawn(process.execPath, [path.join(__dirname, fault.suite), copy, ...(fault.args || [])], { cwd: ROOT, env: Object.assign({}, process.env, { TEST_THE_TESTS: "1" }) });
    let out = "";
    child.stdout.on("data", d => out += d); child.stderr.on("data", d => out += d);
    const timer = setTimeout(() => child.kill("SIGKILL"), (fault.minutes || 20) * 60000);
    child.on("close", (code) => {
      clearTimeout(timer);
      const secs = Math.round((Date.now() - t0) / 1000);
      fs.writeFileSync(path.join(dir, fault.id, "output.txt"), out);
      const failing = out.split("\n").filter(l => /^\s*FAIL\b/.test(l)).map(l => l.trim());
      if (code === 0) return done({ result: "SURVIVED", detail: `${fault.suite} passed on the broken copy`, secs });
      if (code === null) return done({ result: "WRONG CHECK", detail: `${fault.suite} was stopped after ${fault.minutes || 20} minutes`, secs });
      if (!out.includes(fault.expect)) return done({ result: "WRONG CHECK", detail: `${fault.suite} failed, but nothing in its output says “${fault.expect}”` + (failing.length ? "; it failed: " + failing.slice(0, 3).join(" · ") : "; its last lines: " + out.trim().split("\n").slice(-3).join(" · ")), secs });
      done({ result: "caught", detail: failing.length ? `${failing.length} check${failing.length === 1 ? "" : "s"} failed` : "", secs });
    });
  });
}

(async () => {
  const ids = FAULTS.map(f => f.id);
  if (new Set(ids).size !== ids.length) { console.error("Two faults share an id."); process.exit(2); }
  for (const id of ONLY) if (!ids.includes(id)) { console.error(`No fault is called ${id} (see --list).`); process.exit(2); }
  const faults = FAULTS.filter(f => (!ONLY.length || ONLY.includes(f.id)) && (!SUITE || f.suite === SUITE) && !(NO_SPEED && f.suite === "test-perf.js"));
  // Only that each fault's text is still in index.html, once: a line changed since would make the fault test nothing. No suite runs,
  // so it takes no time: check-content.js asks for it every time (from 9.73).
  if (args.includes("--texts")) {
    const src = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
    const gone = FAULTS.map(f => [f, src.split(f.find).length - 1]).filter(([, n]) => n !== 1);
    for (const [f, n] of gone) console.log(`${f.id}: its text ${n ? `is there ${n} times` : "is no longer in index.html"}: ${f.find.slice(0, 90)}`);
    process.exit(gone.length ? 1 : 0);
  }
  if (LIST) { for (const f of FAULTS) console.log(`${f.id.padEnd(30)} ${f.suite.padEnd(18)} ${f.what}`); return; }
  const suites = [...new Set(FAULTS.map(f => f.suite))];
  console.log(`Test the tests: ${faults.length} fault${faults.length === 1 ? "" : "s"}, each in its own copy of index.html, ${JOBS} at a time`);
  const dir = opt("--out") ? path.resolve(opt("--out")) : fs.mkdtempSync(path.join(os.tmpdir(), "ripasso-faults-"));
  fs.mkdirSync(dir, { recursive: true });
  const results = new Array(faults.length);
  let next = 0;
  const t0 = Date.now();
  await Promise.all(Array.from({ length: Math.max(1, JOBS) }, async () => {
    while (next < faults.length) {
      const k = next++, f = faults[k];
      results[k] = await run(f, dir);
      console.log(`  ${results[k].result === "caught" ? "ok  " : "FAIL"} ${f.id}: ${results[k].result}${results[k].result === "caught" ? "" : " — " + results[k].detail} (${f.suite}, ${results[k].secs} s)`);
    }
  }));
  console.log("\nfault".padEnd(32) + "suite".padEnd(19) + "result".padEnd(13) + "time");
  faults.forEach((f, k) => console.log(f.id.padEnd(31) + f.suite.padEnd(19) + results[k].result.padEnd(13) + String(results[k].secs).padStart(4) + " s"));
  const bad = faults.filter((f, k) => results[k].result !== "caught");
  if (!ONLY.length && !SUITE) { // every suite has a fault of its own
    const all = fs.readdirSync(__dirname).filter(n => /^test-.*\.js$/.test(n) && n !== "test-the-tests.js").concat("check-content.js");
    const none = all.filter(s => !suites.includes(s));
    if (none.length) { console.log(`\nNo fault for: ${none.join(", ")}. Every suite needs at least one.`); bad.push(...none); }
  }
  if (KEEP || bad.length) console.log(`\nThe broken copies and each suite's output are in ${dir}`); else fs.rmSync(dir, { recursive: true, force: true });
  console.log(bad.length ? `\n${bad.length} fault(s) not caught. Where a fault survived, strengthen the suite; where its text was not found, write the fault again.` : `\nAll ${faults.length} faults were caught, in ${Math.round((Date.now() - t0) / 1000)} s.`);
  process.exit(bad.length ? 1 : 0);
})();
