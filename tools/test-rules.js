#!/usr/bin/env node
/*
  The rules test: the learning rules, case by case (from 9.27).

  Usage:  node tools/test-rules.js [path/to/index.html] [--no-browser]

  Scheduling, the streak and the answer checker are the heart of the app, and until now they were tested
  only where a screen happened to show their result. This states what each must give, written out by
  hand here (never worked out from the app's own tables), and runs the app's own code against it, in
  Node (tools/lib/node-app.js: no browser, a few seconds), with the clock and Math.random fixed:

    1. Scheduling (applyResult, undoResult). A grammar word, a flashcard, a Verbs tense and a
       recognition-only item, at every box 0 to 7 (a new item with and without a record), answered right
       and wrong, due and not yet due, as a first answer and as a repeat, as a recognition and as a
       production exercise: the new box (up one when due, down two when wrong, never under 1 or over 7; a
       recognition answer never promotes an item past box 2 when it can be typed), the exact time of the
       next review (10 minutes, 1, 3, 7, 14, 30 and 60 days; from 3 days on moved by up to 10% either
       way), lapses, lastRight, lastWrong, lastSeen and seenCount, what the answer returns, and the day's
       xp, new items, new cards and counts by kind; then undoResult puts the record and the day back
       exactly.
    2. The streak and the calendar, in Europe/Tirane: the goal met exactly, missed today, missed
       yesterday, a changed goal; the limit on new items resetting at midnight; a session that runs past
       midnight; the two days the clocks change (29 March and 25 October 2026: a 23-hour and a 25-hour
       day); and a device that changes time zone.
    3. The answer checker (checkAnswer, and answerTyped where the exercise decides): a table of what was
       typed, the answers accepted, the options and the settings, against the result, its note and the
       answer the panel compares with: accents lenient and strict, apostrophes, typos on and off, a slip
       that makes another word, British and American spelling, contractions, a leading to / the / a,
       parts in brackets, digits as words, a subject pronoun added or left out, Accept my answer, the
       closest answer. And, through answerTyped itself, for every kind of typed exercise: a one-letter
       slip is forgiven in the kinds that forgive (flashcards, typed recall, translate, reply, listen)
       and never in the others (conjugation, fill in the blank, the Verbs section's forms…).
       From 9.64 also buon giorno, buona sera and buona notte as two words, taken for the usual one word with a note.
    3m. A flashcard typed in Italian: the noun with its article (la birra, una birra), a wrong article and the
       reason the panel gives, plurals, the months, words that are no noun (from 9.65).
    3n. A noun with one form for a man and a woman (il turista, la turista: "both", from 9.65): the feminine article is
       right in typed recall and in the Article drill and is never offered as a wrong option, and the answer panel says so;
       and a noun with more than one right plural (le ginocchia, i ginocchi: "plAlso") takes each of them.
    3o. Lines of the answer panel (explainFor, from 9.65): the right words in the wrong order said as such, not as a wrong
       word; a grid's note said once for all the boxes it covers; the article chosen, with its rule; no colon after a
       sentence that has its own stop.
    3p. The spelling of c and g (from 9.66): an h or an i missing or added after them is a mistake, with its reason
       (medichi, lagi, faccie, mangierò), while other slips are forgiven as before; the plurals with two spellings
       (valigie, valige); and the other right answers in the answer panel, three and a button for the rest.
    3q. stare + gerund for English “-ing” about now (from 9.68): Sto aspettando Marco is taken for “I'm waiting for Marco”
       beside Aspetto Marco, with pronouns, small adverbs, a greeting or a slip, in a translation, a reply and a question;
       refused with its reason for a plan (Sto partendo domani), a habit, a state (Sto restando a casa), venire, a rewrite
       and a blank; and refused with none where nothing certain can be said.
    3r. The endings that tell the groups of verbs apart (from 9.69): one for another is a mistake, with its reason (abitono,
       parlete, parlevo, parlarò; Prendano for Prendono, a real form, has its reason too), in every kind of exercise that
       forgives a slip, while a slip elsewhere in the verb, or in a noun or a participle, is forgiven as before.
    3s. Words that mean exactly the same (from 9.70): questa sera for stasera, qua for qui, là for lì, per piacere for per
       favore, mi spiace for mi dispiace, in a whole sentence, never in a blank, a word's own card or a set phrase (di qua, più in là).
       Also the pronoun the verb shows, after the word a reply opens with (Sì, noi abbiamo due figli) and after E in a question.
    3t. One of a reply's or a question's own wrong options, typed instead of chosen (from 9.70): never forgiven as a slip,
       and its note says why; and none of the course's is taken.
    3u. The two places of an unstressed pronoun (from 9.71): Può darmi una mano? for Mi può dare una mano?, Lo devo fare
       oggi for Devo farlo oggi, after potere, volere, dovere, sapere, andare a, venire a and the others that allow both,
       in a translation, a reply and a question; refused after other verbs, for si meaning one, for può darsi and in a command,
       and, with the reason, said twice (Mi può darmi) or between the verbs (Posso lo aprire).
    3v. A me piace and La pizza mi piace for Mi piace la pizza (from 9.71), with piacere and the verbs built like it; a me
       with its note; refused: A me mi piace (with the reason), a changed verb or person, Mi dispiace (I'm sorry).
    3w. Numbers (from 9.76): the figures typed for a number's word, with or without a point, a space or a comma between the
       thousands; how the prompt writes them; what the answer panel says of the word; that a number in figures where the
       item wants it in words stays wrong but says so (Ho 28 anni: 28 is ventotto); and a subject pronoun beside a question
       with a noun after its question word (Tu a che piano abiti?), never one of another person (Lei dove lavori? to a friend).
    3l. A greeting, a word that asks for attention or a name in front of a right reply or question (from 9.64),
       through answerTyped: what is taken in front of a friend's, a stranger's and several people's answer, what
       is refused and the reason the answer panel gives, and that no other kind of exercise takes one.
    3c. What the conjugation drill says after an answer in a compound tense (verbWhy, from 9.28): for
       the trapassato prossimo, the futuro anteriore and the condizionale passato, with avere, with
       essere and for a reflexive verb, the tense named, the auxiliary's tense and verb, whether the
       participle is regular and whether it agrees, and what the tense is for.
    3d. The agreement drill (agreementDrill, from 9.29): the adjective form and the gender the answer panel names, for
       a noun whose plural changes gender (il paio → le paia, l'uovo → le uova) and for ordinary ones.
    3j. The Wild card (from 9.59), for a new learner, with one unit begun, with five and with all of them, and with
       the day's new items used up: when a unit counts as begun (three questions of its own answered; a word shared
       with another unit, a mixed question and whatever came from the old Wild card unit don't count), how many
       questions are new and which, how many are mixed and when they may come, that they are spread evenly over the
       units begun and differ from session to session, the other lengths, and that being due or missed makes no odds.
    3k. A Continue unit that is no longer in the course (from 9.59): the Wild card unit (u17) becomes the last grammar
       unit, on loading, from a backup and from another device; any other becomes the first.
    3h. Which preposition? (from 9.33): the blank, the right choice and each wrong one's reason, for a few verbs.
    3g. stare + gerund (from 9.33): the verbs it leaves out, what it accepts, and a wrong answer's parts.
    3f. Build the compound (from 9.33): when it opens, what it accepts, and a wrong answer's parts, case by case.
    3e. The Verb sprint (from 9.32): the verb tenses it asks (box 2 and up, or box 1 and up while that gives fewer
       than 20; never a new one), never the same verb twice running; its clock (60 seconds, stopped while a wrong
       answer's right form is shown, over at nought); an answer right with or without its pronoun, and the Accents
       setting (parlero for parlerò, lenient and strict); Don't know; and what it keeps: progress exactly as it was (no
       record, no day of the log, the same streak), the best per length in itapp.sprint.v1 (never lowered, a damaged
       value ignored, a length other than 60, 90 or 120 refused), its misses as weak spots in itapp.vgmiss.v1 and a
       right answer healing one; leaving mid-round keeps nothing.

  Then, unless --no-browser, in the real app (Playwright and Chromium, the clock fixed, the device in
  Europe/Tirane): Today and Stats show the streak with the goal met exactly, the new day arrives at
  midnight on the day the clocks go back, and the same saved progress opened in another time zone.

  Changes nothing in index.html. Exits with code 1 if any check fails.
*/
"use strict";
process.env.TZ = "Europe/Tirane";
const fs = require("fs");
const os = require("os");
const path = require("path");
const { openApp, seeded } = require("./lib/node-app");
const { loadPlaywright, serveApp, checks } = require("./lib/browser");

const args = process.argv.slice(2);
const BROWSER = !args.includes("--no-browser");
const file = path.resolve(args.find(a => a.endsWith(".html")) || path.join(__dirname, "..", "index.html"));
const T = checks({ onlyFailures: true }), { check, section } = T;
const tally = (from) => console.log(`  ${T.total - from} checks`);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const show = (x) => JSON.stringify(x);

const app = openApp({ file, names: "verbWhy: typeof verbWhy === 'undefined' ? null : verbWhy, agreementDrill, explainFor, Store, vgId, meanTyped: typeof meanTyped === 'undefined' ? null : meanTyped, "
  + "spStart: typeof spStart === 'undefined' ? null : spStart, spCheck: typeof spCheck === 'undefined' ? null : spCheck, spNextForm: typeof spNextForm === 'undefined' ? null : spNextForm, "
  + "spTick: typeof spTick === 'undefined' ? null : spTick, spAbort: typeof spAbort === 'undefined' ? null : spAbort, spPool: typeof spPool === 'undefined' ? null : spPool, spPick: typeof spPick === 'undefined' ? null : spPick, "
  + "spSaved: typeof spSaved === 'undefined' ? null : spSaved, spSetLength: typeof spSetLength === 'undefined' ? null : spSetLength, spLeft: typeof spLeft === 'undefined' ? null : spLeft, "
  + "vgCompExercise: typeof vgCompExercise === 'undefined' ? null : vgCompExercise, vgCompParts: typeof vgCompParts === 'undefined' ? null : vgCompParts, vgVerbNamed, vgCompOpen: typeof vgCompOpen === 'undefined' ? null : vgCompOpen, vgStareExercise: typeof vgStareExercise === 'undefined' ? null : vgStareExercise, vgStareParts: typeof vgStareParts === 'undefined' ? null : vgStareParts, vgPrepExercise: typeof vgPrepExercise === 'undefined' ? null : vgPrepExercise, "
  + "SP: () => typeof SP === 'undefined' ? null : SP, sprintClock: typeof sprintClock === 'undefined' ? {} : sprintClock, resetVgMiss: () => { if (typeof VG_MISS !== 'undefined') VG_MISS = null; }, "
  + "placeGaps: typeof placeGaps === 'undefined' ? null : placeGaps, checkPlace: typeof checkPlace === 'undefined' ? null : checkPlace, checkMulti: typeof checkMulti === 'undefined' ? null : checkMulti, checkDialogue: typeof checkDialogue === 'undefined' ? null : checkDialogue, "
  + "begunUnits: typeof begunUnits === 'undefined' ? null : begunUnits, wildLast: typeof wildLast === 'undefined' ? null : wildLast, numberWhy: typeof numberWhy === 'undefined' ? null : numberWhy, numberWords: typeof numberWords === 'undefined' ? null : numberWords, figures: typeof figures === 'undefined' ? null : figures, sessionIds, startSession, itemSection, ID_ALIASES, mergeProgress, adoptRemote" });
const content = app.content();
console.log(`Rules test for ${path.basename(file)} (version ${app.version})`);

/* ------------------------------------------------------------------ 1. scheduling */
const MIN = 60000, HOUR = 3600000, DAY = 86400000;
// Written out by hand. A right answer to a due item: [the box it moves to, the time to its next review in ms, promoted]
const RIGHT = {
  0: [1, 600000, true],        // 10 minutes
  1: [2, 86400000, true],      // 1 day
  2: [3, 259200000, true],     // 3 days
  3: [4, 604800000, true],     // 7 days
  4: [5, 1209600000, true],    // 14 days
  5: [6, 2592000000, true],    // 30 days
  6: [7, 5184000000, true],    // 60 days
  7: [7, 5184000000, false],   // the top box: 60 days again
};
// A right answer to a recognition exercise (a choice, a card turned over) for an item that can also be typed: it reaches
// box 2 and no further, but is still put off by its own box's time.
const RIGHT_RECOGNITION = {
  0: [1, 600000, true], 1: [2, 86400000, true], 2: [2, 86400000, false], 3: [3, 259200000, false],
  4: [4, 604800000, false], 5: [5, 1209600000, false], 6: [6, 2592000000, false], 7: [7, 5184000000, false],
};
const WRONG = { 0: 1, 1: 1, 2: 1, 3: 1, 4: 2, 5: 3, 6: 4, 7: 5 }; // down two boxes, never under box 1; back in 10 minutes
// The spread from box 3 up: with Math.random() at 0 the review comes 10% sooner, at its top 10% later (to the millisecond below).
const SOONEST = { 259200000: 233280000, 604800000: 544320000, 1209600000: 1088640000, 2592000000: 2332800000, 5184000000: 4665600000 };
const LATEST = { 259200000: 285120000, 604800000: 665280000, 1209600000: 1330560000, 2592000000: 2851200000, 5184000000: 5702400000 };

const T0 = Date.UTC(2026, 10, 10, 9, 0); // 10 November 2026, 10:00 in Tirane
const DAY0 = "2026-11-10";
const first = (unit, ok) => (content.byUnit[unit] || []).find(ok);
const flashUnit = content.units.find(u => app.isFlashUnit(u.id)).id;
const ITEMS = { // [the item, the day's count a new one adds to, can it be typed?]
  word: [first("u01", i => i.type === "vocab"), "new", true],
  card: [first(flashUnit, i => i.type === "vocab"), "cards", true],
  verb: [content.byUnit.vb[0], null, true],
  sort: [Object.values(content.items).find(i => (i.type === "sort" || i.type === "match") && !app.isFlashUnit(i.unit)), "new", false],
};

function schedulingChecks() {
  section("1. Scheduling: applyResult and undoResult, case by case");
  const from = T.total;
  check("the items for the table exist (a grammar word, a flashcard, a Verbs tense, a recognition-only item)", Object.values(ITEMS).every(x => x[0]), show(Object.keys(ITEMS).filter(k => !ITEMS[k][0])));
  check("which of them can be typed (itemHasProduction)", Object.values(ITEMS).every(([it, , typed]) => app.itemHasProduction(it) === typed));
  let n = 0;
  const bad = [];
  for (const [name, [item, counts, typed]] of Object.entries(ITEMS)) for (const box of [0, 1, 2, 3, 4, 5, 6, 7]) for (const hasRec of box === 0 ? [false, true] : [true])
    for (const due of [true, false]) for (const correct of [true, false]) for (const repeat of [false, true]) for (const kind of ["production", "recognition"]) for (const dayBefore of [false, true]) {
      n++;
      const label = `${name}, box ${box}${hasRec ? "" : " (no record)"}, ${due ? "due" : "not due"}, ${correct ? "right" : "wrong"}, ${kind}${repeat ? ", a repeat" : ""}${dayBefore ? ", a day already begun" : ""}`;
      const p = app.reset();
      app.clock.t = T0; app.setRandom(() => 0.5); // 0.5: the spread adds nothing
      const id = app.pid(item.id), typeKey = kind === "production" ? "recall" : "meaning";
      const before = hasRec ? { box, due: due ? T0 - 1000 : T0 + 5 * DAY, lapses: 2, lastSeen: T0 - DAY, lastWrong: T0 - 3 * DAY, seenCount: 9, lastRight: T0 - DAY } : null;
      if (before) p.items[id] = Object.assign({}, before);
      const day0 = dayBefore ? { xp: 17, new: 3, cards: 2, t: { all: [5, 9], recall: [2, 4], cloze: [3, 5] } } : null;
      if (day0) p.days[DAY0] = JSON.parse(JSON.stringify(day0));
      const b = before || { box: 0, due: 0, lapses: 0, lastSeen: 0, lastWrong: 0, seenCount: 0, lastRight: 0 };

      // what must come out, by the rules as the header states them
      const want = Object.assign({}, b, { seenCount: b.seenCount + 1, lastSeen: T0 });
      let promoted = false, xp = 0;
      if (!repeat && correct) {
        const wasDue = box <= 1 || due; // boxes 0 and 1 move up within a session, whatever their time
        if (wasDue) { const [nb, wait, pr] = (kind === "recognition" && typed ? RIGHT_RECOGNITION : RIGHT)[box]; want.box = nb; want.due = T0 + wait; promoted = pr; }
        want.lastRight = T0; xp = kind === "production" ? 2 : 1;
      } else if (!repeat) { want.box = WRONG[box]; want.due = T0 + 600000; want.lapses = b.lapses + 1; want.lastWrong = T0; }
      else if (correct && box === 0) { want.box = 1; want.due = T0 + 600000; } // a repeat only lifts a new item to box 1
      const d0 = day0 || { xp: 0, new: 0 };
      const wantDay = { xp: (d0.xp || 0) + xp, new: (d0.new || 0) + (box === 0 && counts === "new" ? 1 : 0), cards: (d0.cards || 0) + (box === 0 && counts === "cards" ? 1 : 0) };
      const stat = (k) => { const s = (d0.t && d0.t[k]) || [0, 0]; return !repeat && (k === "all" || k === typeKey) ? [s[0] + (correct ? 1 : 0), s[1] + 1] : s; };
      const wantOut = { promoted, xp, before, dayDelta: { new: wantDay.new - (d0.new || 0), cards: wantDay.cards - (d0.cards || 0) }, typeKey: repeat ? null : typeKey, correct };

      const out = app.applyResult(item.id, correct, kind, repeat, typeKey);
      const got = p.items[id], day = p.days[DAY0] || {};
      const gotDay = { xp: day.xp || 0, new: day.new || 0, cards: day.cards || 0 }, st = (k) => (day.t && day.t[k]) || [0, 0];
      const problems = [];
      if (!same(got, want)) problems.push(`the record is ${show(got)}, not ${show(want)}`);
      if (!same(out, wantOut)) problems.push(`applyResult returned ${show(out)}, not ${show(wantOut)}`);
      if (!same(gotDay, wantDay)) problems.push(`the day is ${show(gotDay)}, not ${show(wantDay)}`);
      for (const k of ["all", "recall", "meaning", "cloze"]) if (!same(st(k), stat(k))) problems.push(`the day's count of ${k} is ${show(st(k))}, not ${show(stat(k))}`);
      if (Object.keys(p.days).length !== 1) problems.push(`days written: ${Object.keys(p.days).join(", ")}`);

      app.undoResult(item.id, out);
      const back = p.items[id] || null, dayBack = p.days[DAY0] || {};
      if (!same(back, before)) problems.push(`after undo the record is ${show(back)}, not ${show(before)}`);
      const undone = { xp: dayBack.xp || 0, new: dayBack.new || 0, cards: dayBack.cards || 0 }, was = { xp: d0.xp || 0, new: d0.new || 0, cards: d0.cards || 0 };
      if (!same(undone, was)) problems.push(`after undo the day is ${show(undone)}, not ${show(was)}`);
      for (const k of ["all", "recall", "meaning", "cloze"]) { const s = (dayBack.t && dayBack.t[k]) || [0, 0], w = (d0.t && d0.t[k]) || [0, 0]; if (!same(s, w)) problems.push(`after undo the day's count of ${k} is ${show(s)}, not ${show(w)}`); }
      if (Object.keys(p.items).length !== (before ? 1 : 0)) problems.push("after undo other records are left: " + Object.keys(p.items).join(", "));
      check(label, !problems.length, problems.join("\n"));
      if (problems.length) bad.push(label);
    }
  console.log(`  ${n} cases: ${Object.keys(ITEMS).join(", ")} × box 0–7 × due or not × right or wrong × first answer or repeat × production or recognition`);

  // the spread: at the bottom and the top of Math.random's range, and never at boxes 1 and 2
  const word = ITEMS.word[0], id = app.pid(word.id);
  for (const box of [0, 1, 2, 3, 4, 5, 6, 7]) {
    const wait = RIGHT[box][1];
    const due = (rnd) => { const p = app.reset(); app.clock.t = T0; app.setRandom(() => rnd); p.items[id] = { box, due: T0 - 1, lapses: 0, lastSeen: 0, lastWrong: 0, seenCount: 1, lastRight: 0 }; app.applyResult(word.id, true, "production", false, "recall"); return p.items[id].due - T0; };
    const lo = due(0), hi = due(0.999999999);
    if (wait < 259200000) check(`box ${box} right: the next review is exactly ${wait / MIN} minutes on, whatever Math.random gives`, lo === wait && hi === wait, `${lo} and ${hi} ms`);
    else check(`box ${box} right: the next review is between 10% sooner and 10% later than ${wait / DAY} days`, lo === SOONEST[wait] && hi <= LATEST[wait] && hi > LATEST[wait] - 1000, `${lo} to ${hi} ms, not ${SOONEST[wait]} to ${LATEST[wait]}`);
  }
  // a wrong answer is never spread
  { const p = app.reset(); app.clock.t = T0; app.setRandom(() => 0); p.items[id] = { box: 7, due: T0 - 1, lapses: 0, lastSeen: 0, lastWrong: 0, seenCount: 1, lastRight: 0 }; app.applyResult(word.id, false, "production", false, "recall");
    check("a wrong answer comes back in exactly 10 minutes, whatever Math.random gives", p.items[id].due === T0 + 600000 && p.items[id].box === 5, show(p.items[id])); }
  // two copies of one word share a record (an alias, a copy in another unit): the answer lands on the record's id
  { const copy = Object.keys(content.canon)[0];
    if (copy) { const p = app.reset(); app.clock.t = T0; app.applyResult(copy, true, "production", false, "recall"); check("an answer to a copy of a word lands on the record the copies share", same(Object.keys(p.items), [content.canon[copy]]), show(Object.keys(p.items))); } }
  // a walk: right six times as each review falls due, then wrong, then right again
  { const p = app.reset(); app.setRandom(() => 0.5); let t = T0; const seen = [];
    for (const step of ["right", "right", "right", "right", "right", "right", "right", "right", "wrong", "right"]) { app.clock.t = t; app.applyResult(word.id, step === "right", "production", false, "recall"); const r = p.items[id]; seen.push([r.box, r.due - t]); t = r.due; }
    const want = [[1, 600000], [2, 86400000], [3, 259200000], [4, 604800000], [5, 1209600000], [6, 2592000000], [7, 5184000000], [7, 5184000000], [5, 600000], [6, 2592000000]];
    check("a word answered right as each review falls due climbs 1, 2, 3, 4, 5, 6, 7, stays at 7, drops to 5 when wrong and climbs again", same(seen, want), show(seen));
    check("… with one lapse, ten answers seen, and lastRight after lastWrong", p.items[id].lapses === 1 && p.items[id].seenCount === 10 && p.items[id].lastRight > p.items[id].lastWrong && p.items[id].lastWrong > 0, show(p.items[id])); }
  tally(from);
}

/* ------------------------------------------------------------------ 2. the streak and the calendar */
// Moments in Europe/Tirane, written as UTC by hand: CEST (summer) is UTC+2, CET (winter) UTC+1. In 2026 the clocks go
// forward on 29 March at 02:00 (to 03:00) and back on 25 October at 03:00 (to 02:00).
const utc = (y, mo, d, h, mi = 0, s = 0, ms = 0) => Date.UTC(y, mo - 1, d, h, mi, s, ms);
function calendarChecks() {
  section("2. The streak and the calendar (Europe/Tirane)");
  const from = T.total;
  const days = (o, goal) => { const p = app.reset(); if (goal != null) p.settings.goal = goal; for (const [k, xp] of Object.entries(o)) p.days[k] = { xp, new: 0 }; return p; };
  const noon = utc(2026, 11, 10, 11); // 10 November 2026, 12:00 in Tirane (winter time)
  app.clock.t = noon;
  check("the test's clock: the app's day is 2026-11-10", app.dayKey(app.clock.t) === "2026-11-10" && process.env.TZ === "Europe/Tirane", app.dayKey(app.clock.t));
  const streakOf = (o, goal) => { days(o, goal); return app.streak(); };
  const cases = [ // [what, the days' xp, the goal (30 unless given), the streak]
    ["no practice at all", {}, null, 0],
    ["the goal met exactly today (30 of 30)", { "2026-11-10": 30 }, null, 1],
    ["one short of the goal today (29 of 30)", { "2026-11-10": 29 }, null, 0],
    ["over the goal today", { "2026-11-10": 31 }, null, 1],
    ["met exactly three days running", { "2026-11-10": 30, "2026-11-09": 30, "2026-11-08": 30 }, null, 3],
    ["not yet met today, met yesterday and the day before: the streak stands until the day is over", { "2026-11-10": 12, "2026-11-09": 30, "2026-11-08": 45 }, null, 2],
    ["nothing today yet, met yesterday", { "2026-11-09": 30 }, null, 1],
    ["met today, missed yesterday, met the day before", { "2026-11-10": 30, "2026-11-09": 29, "2026-11-08": 30 }, null, 1],
    ["missed yesterday and not yet met today", { "2026-11-10": 5, "2026-11-09": 10, "2026-11-08": 50, "2026-11-07": 50 }, null, 0],
    ["a day with no record breaks it", { "2026-11-10": 30, "2026-11-08": 30 }, null, 1],
    ["across a month and a year's end is no different", { "2026-11-10": 30, "2026-11-09": 30, "2026-11-08": 30, "2026-11-07": 30, "2026-11-06": 30, "2026-11-05": 30, "2026-11-04": 30, "2026-11-03": 30, "2026-11-02": 30, "2026-11-01": 30, "2026-10-31": 30, "2026-10-30": 30 }, null, 12],
    ["days of 20 against a goal of 30", { "2026-11-10": 20, "2026-11-09": 20, "2026-11-08": 20 }, 30, 0],
    ["the goal lowered to 20: the same days now count", { "2026-11-10": 20, "2026-11-09": 20, "2026-11-08": 20 }, 20, 3],
    ["the goal raised to 50: days of 30 no longer count", { "2026-11-10": 30, "2026-11-09": 30 }, 50, 0],
    ["the goal raised to 50, today 50, earlier days 30", { "2026-11-10": 50, "2026-11-09": 30 }, 50, 1],
    ["a goal of 10 met exactly", { "2026-11-10": 10, "2026-11-09": 10 }, 10, 2],
  ];
  for (const [what, o, goal, want] of cases) { const got = streakOf(o, goal); check(`streak: ${what} → ${want}`, got === want, `streak() gave ${got}`); }
  { days({ "2026-12-31": 30, "2027-01-01": 30 }); app.clock.t = utc(2027, 1, 1, 11); check("streak: 31 December and 1 January → 2", app.streak() === 2, String(app.streak())); }

  // the limit on new items: counted by the day, and back in full at midnight
  const word = (k) => content.byUnit.u01.filter(i => i.type === "vocab" && !content.canon[i.id])[k];
  { const p = app.reset(); p.settings.newPerDay = 10; app.clock.t = utc(2026, 11, 10, 22, 50); // 23:50
    check("new items: 10 left on a day with none started", app.newLeftToday() === 10, String(app.newLeftToday()));
    for (let k = 0; k < 4; k++) app.applyResult(word(k).id, true, "recognition", false, "meaning");
    check("new items: 6 left after four new items", app.newLeftToday() === 6, String(app.newLeftToday()));
    app.applyResult(word(0).id, true, "production", false, "recall");
    check("new items: an item already started doesn't count again", app.newLeftToday() === 6, String(app.newLeftToday()));
    for (let k = 4; k < 12; k++) app.applyResult(word(k).id, true, "recognition", false, "meaning");
    check("new items: none left after twelve, never fewer than none", app.newLeftToday() === 0 && p.days["2026-11-10"].new === 12, `${app.newLeftToday()} left, ${p.days["2026-11-10"].new} counted`);
    app.clock.t = utc(2026, 11, 10, 22, 59, 59, 999);
    check("new items: still none a millisecond before midnight", app.newLeftToday() === 0);
    app.clock.t = utc(2026, 11, 10, 23, 0);
    check("new items: all 10 again at midnight", app.newLeftToday() === 10 && app.dayKey(app.clock.t) === "2026-11-11", `${app.newLeftToday()} left on ${app.dayKey(app.clock.t)}`);
    check("new items: yesterday's count is kept as it was", p.days["2026-11-10"].new === 12 && ((p.days["2026-11-11"] || {}).new || 0) === 0, show(p.days));
    p.settings.newPerDay = 3; app.applyResult(word(12).id, true, "recognition", false, "meaning");
    check("new items: a limit of 3 with one started leaves 2", app.newLeftToday() === 2, String(app.newLeftToday())); }

  // a session that runs past midnight: each answer counts on the day it is given, and the streak stands
  { const p = app.reset(); p.settings.goal = 4; p.days["2026-11-09"] = { xp: 4, new: 0 };
    app.clock.t = utc(2026, 11, 10, 22, 58); // 23:58
    app.applyResult(word(0).id, true, "production", false, "recall"); app.applyResult(word(1).id, true, "production", false, "recall");
    check("past midnight: two typed answers at 23:58 give the day 4 xp and meet a goal of 4", p.days["2026-11-10"].xp === 4 && app.streak() === 2, `${show(p.days["2026-11-10"])}, streak ${app.streak()}`);
    app.clock.t = utc(2026, 11, 10, 23, 2); // 00:02 the next day
    check("past midnight: at 00:02 the streak still stands (yesterday met, today not yet)", app.streak() === 2, String(app.streak()));
    const out = app.applyResult(word(2).id, true, "production", false, "recall");
    check("past midnight: an answer at 00:02 counts on the new day, and the old day keeps its own", p.days["2026-11-11"].xp === 2 && p.days["2026-11-11"].new === 1 && p.days["2026-11-10"].xp === 4 && p.days["2026-11-10"].new === 2, show(p.days));
    app.undoResult(word(2).id, out);
    check("past midnight: undoing it takes it off the new day only", p.days["2026-11-11"].xp === 0 && p.days["2026-11-11"].new === 0 && p.days["2026-11-10"].xp === 4, show(p.days));
    app.applyResult(word(2).id, true, "production", false, "recall"); app.applyResult(word(3).id, true, "production", false, "recall");
    check("past midnight: the goal met on the new day too makes the streak 3", app.streak() === 3, String(app.streak()));
    // the session's own bonus (5 xp as it ends) lands on the day it ends
    const ex = app.makeExercise(word(4), { box: 2 }, "production"); app.show(ex);
    app.clock.t = utc(2026, 11, 11, 22, 59); app.answerTyped(ex.accepted[0]); // 23:59 on the 11th
    const xp11 = p.days["2026-11-11"].xp;
    app.clock.t = utc(2026, 11, 11, 23, 0, 30); app.continueSession(); // 00:00:30 on the 12th
    check("past midnight: a session begun at 23:59 and finished after midnight gives its 5 xp bonus to the new day", p.days["2026-11-11"].xp === xp11 && p.days["2026-11-12"].xp === 5 && app.session().finished, show(p.days)); }

  // 25 October 2026: the clocks go back at 03:00 (01:00 UTC), so the day is 25 hours long
  { const p = app.reset();
    const moments = [["00:00", utc(2026, 10, 24, 22, 0)], ["01:59", utc(2026, 10, 24, 23, 59)], ["02:30, the first time", utc(2026, 10, 25, 0, 30)], ["02:30, the second time", utc(2026, 10, 25, 1, 30)], ["03:00", utc(2026, 10, 25, 2, 0)], ["23:59:59", utc(2026, 10, 25, 22, 59, 59)]];
    for (const [at, t] of moments) check(`25 October (clocks back): ${at} is 2026-10-25`, app.dayKey(t) === "2026-10-25", app.dayKey(t));
    check("25 October: a millisecond before it begins is 2026-10-24, and 25 hours later it is 2026-10-26", app.dayKey(utc(2026, 10, 24, 21, 59, 59, 999)) === "2026-10-24" && app.dayKey(utc(2026, 10, 25, 23, 0)) === "2026-10-26" && utc(2026, 10, 25, 23, 0) - utc(2026, 10, 24, 22, 0) === 25 * HOUR);
    p.settings.newPerDay = 10; app.clock.t = utc(2026, 10, 24, 22, 10); // 00:10 on the 25th
    for (let k = 0; k < 10; k++) app.applyResult(word(k).id, true, "recognition", false, "meaning");
    app.clock.t = utc(2026, 10, 25, 22, 50); // 23:50 the same day, 24 hours and 40 minutes later
    check("25 October: new items started at 00:10 still count at 23:50, over 24 hours later", app.newLeftToday() === 0, String(app.newLeftToday()));
    app.clock.t = utc(2026, 10, 25, 23, 0);
    check("25 October: the limit is back at the next midnight", app.newLeftToday() === 10, String(app.newLeftToday()));
    for (const [at, t] of [["on the 24th at noon", utc(2026, 10, 24, 10)], ["on the 25th at 02:30, the first time", utc(2026, 10, 25, 0, 30)], ["on the 25th at 02:30, the second time", utc(2026, 10, 25, 1, 30)], ["on the 25th at 23:30", utc(2026, 10, 25, 22, 30)], ["on the 26th at 00:30", utc(2026, 10, 25, 23, 30)], ["on the 26th at noon", utc(2026, 10, 26, 11)], ["on the 27th at 00:30", utc(2026, 10, 26, 23, 30)]]) {
      days({ "2026-10-22": 30, "2026-10-23": 30, "2026-10-24": 30, "2026-10-25": 30, "2026-10-26": 30 }); app.clock.t = t;
      const want = { "2026-10-24": 3, "2026-10-25": 4, "2026-10-26": 5, "2026-10-27": 5 }[app.dayKey(t)];
      check(`25 October: five days met from the 22nd, seen ${at} → ${want}`, app.streak() === want, String(app.streak()));
    }
    days({ "2026-10-24": 30, "2026-10-26": 30 }); app.clock.t = utc(2026, 10, 26, 11);
    check("25 October: the long day missed breaks the streak", app.streak() === 1, String(app.streak()));
    // a review set for one day later is 24 hours later by the clock, which on this day is an hour earlier on the wall
    app.reset(); app.clock.t = utc(2026, 10, 24, 10, 0); const id = app.pid(word(0).id); // noon on the 24th
    app.progress().items[id] = { box: 1, due: 0, lapses: 0, lastSeen: 0, lastWrong: 0, seenCount: 1, lastRight: 0 }; app.applyResult(word(0).id, true, "production", false, "recall");
    check("25 October: a one-day review set at noon on the 24th falls due 24 hours later (11:00 on the wall)", app.progress().items[id].due === utc(2026, 10, 25, 10, 0) && !app.isDue(word(0).id, utc(2026, 10, 25, 9, 59, 59, 999)) && app.isDue(word(0).id, utc(2026, 10, 25, 10, 0)), String(app.progress().items[id].due)); }

  // 29 March 2026: the clocks go forward at 02:00 (01:00 UTC), so the day is 23 hours long and 02:30 never comes
  { const moments = [["00:00", utc(2026, 3, 28, 23, 0)], ["01:59", utc(2026, 3, 29, 0, 59)], ["03:00", utc(2026, 3, 29, 1, 0)], ["23:59:59", utc(2026, 3, 29, 21, 59, 59)]];
    for (const [at, t] of moments) check(`29 March (clocks forward): ${at} is 2026-03-29`, app.dayKey(t) === "2026-03-29", app.dayKey(t));
    check("29 March: a millisecond before it begins is 2026-03-28, and 23 hours later it is 2026-03-30", app.dayKey(utc(2026, 3, 28, 22, 59, 59, 999)) === "2026-03-28" && app.dayKey(utc(2026, 3, 29, 22, 0)) === "2026-03-30" && utc(2026, 3, 29, 22, 0) - utc(2026, 3, 28, 23, 0) === 23 * HOUR);
    for (const [at, t] of [["on the 29th at 00:30", utc(2026, 3, 28, 23, 30)], ["on the 29th at 03:00", utc(2026, 3, 29, 1, 0)], ["on the 30th at 00:30", utc(2026, 3, 29, 22, 30)], ["on the 30th at 02:30 (a time the 29th never had)", utc(2026, 3, 30, 0, 30)], ["on the 30th at noon", utc(2026, 3, 30, 10)], ["on the 31st at 02:30", utc(2026, 3, 31, 0, 30)]]) {
      days({ "2026-03-26": 30, "2026-03-27": 30, "2026-03-28": 30, "2026-03-29": 30, "2026-03-30": 30 }); app.clock.t = t;
      const want = { "2026-03-29": 4, "2026-03-30": 5, "2026-03-31": 5 }[app.dayKey(t)];
      check(`29 March: five days met from the 26th, seen ${at} → ${want}`, app.streak() === want, String(app.streak()));
    }
    days({ "2026-03-28": 30, "2026-03-30": 30 }); app.clock.t = utc(2026, 3, 30, 10);
    check("29 March: the short day missed breaks the streak", app.streak() === 1, String(app.streak()));
    const p = app.reset(); p.settings.newPerDay = 10; app.clock.t = utc(2026, 3, 29, 0, 30); // 01:30
    for (let k = 0; k < 10; k++) app.applyResult(word(k).id, true, "recognition", false, "meaning");
    app.clock.t = utc(2026, 3, 29, 21, 50); const left = app.newLeftToday(); app.clock.t = utc(2026, 3, 29, 22, 0);
    check("29 March: the limit on new items lasts the 23-hour day and is back at the next midnight", left === 0 && app.newLeftToday() === 10, `${left}, then ${app.newLeftToday()}`); }

  // a device that changes time zone: the days are named by the device's own calendar, so the record of a day never
  // moves; what "today" is does
  { const met = { "2026-11-08": 30, "2026-11-09": 30, "2026-11-10": 30 };
    const moment = utc(2026, 11, 10, 22, 30); // 23:30 on the 10th in Tirane
    const inZone = (tz, fn) => { process.env.TZ = tz; try { return fn(); } finally { process.env.TZ = "Europe/Tirane"; } };
    for (const [tz, today, want] of [["Europe/Tirane", "2026-11-10", 3], ["Europe/London", "2026-11-10", 3], ["America/New_York", "2026-11-10", 3], ["America/Los_Angeles", "2026-11-10", 3], ["Asia/Tokyo", "2026-11-11", 3], ["Pacific/Auckland", "2026-11-11", 3], ["Asia/Kolkata", "2026-11-11", 3]]) {
      days(met); app.clock.t = moment;
      const got = inZone(tz, () => [app.dayKey(app.clock.t), app.streak()]);
      check(`a change of time zone: three days met in Tirane, opened in ${tz} at the same moment (${today} there) → streak ${want}`, same(got, [today, want]), show(got));
    }
    // flying west just after midnight: the device's calendar goes back a day; the streak counts up to that day, and
    // the day ahead counts once the calendar reaches it
    days(met); app.clock.t = utc(2026, 11, 9, 23, 30); // 00:30 on the 10th in Tirane, where the 10th is already met
    const east = app.streak();
    const west = inZone("America/Los_Angeles", () => [app.dayKey(app.clock.t), app.streak(), app.newLeftToday()]); // 15:30 on the 9th there
    check("a change of time zone: flying west to the day before, the streak counts up to that day (2), losing nothing", east === 3 && same(west.slice(0, 2), ["2026-11-09", 2]), `${east} in Tirane; in Los Angeles ${show(west)}`);
    app.clock.t = utc(2026, 11, 10, 20, 0); // noon on the 10th in Los Angeles
    check("a change of time zone: … and is 3 again when the 10th comes there", inZone("America/Los_Angeles", () => app.streak()) === 3);
    // an answer given there counts on that device's day
    { const p = days(met); app.clock.t = utc(2026, 11, 11, 2, 0); // 03:00 on the 11th in Tirane, 18:00 on the 10th in Los Angeles
      inZone("America/Los_Angeles", () => app.applyResult(word(0).id, true, "production", false, "recall"));
      check("a change of time zone: an answer counts on the day the device shows (the 10th in Los Angeles, though the 11th in Tirane)", p.days["2026-11-10"].xp === 32 && !p.days["2026-11-11"], show(p.days)); }
    // flying east past midnight: a new day, a fresh limit, and yesterday still counted
    { const p = days(met); p.days["2026-11-10"].new = 10; app.clock.t = moment;
      const got = inZone("Asia/Tokyo", () => [app.newLeftToday(), app.streak()]);
      check("a change of time zone: flying east into tomorrow gives a new day's limit of new items and keeps the streak", same(got, [10, 3]), show(got)); } }
  tally(from);
}

/* ------------------------------------------------------------------ 3. the answer checker */
function checkerChecks() {
  section("3. The answer checker: checkAnswer, case by case");
  const from = T.total;
  app.clock.t = T0; app.setRandom(seeded(3));
  const IT = {}, EN = { english: true }, TYPOS = { typos: true }, EN_TYPOS = { english: true, typos: true }, NUM = { english: true, numWords: true, typos: true };
  const eat = "I eat | I am eating";
  // [typed, accepted, options, settings (accents, typos), ok, note ("" for none), closest (wrong answers only, where it matters)]
  const LENIENT = {}, STRICT = { accents: "strict" }, NO_TYPOS = { typos: false }, STRICT_NO_TYPOS = { accents: "strict", typos: false };
  const table = [
    // the plain cases
    ["casa", ["casa"], IT, LENIENT, true, ""],
    ["Casa", ["casa"], IT, LENIENT, true, ""],
    ["  la   casa  ", ["la casa"], IT, LENIENT, true, ""],
    ["Ciao!", ["ciao"], IT, LENIENT, true, ""],
    ["come stai", ["Come stai?"], IT, LENIENT, true, ""],
    ["casa", ["la casa", "casa"], IT, LENIENT, true, ""],
    ["cane", ["casa"], IT, LENIENT, false, undefined, "casa"],
    ["", ["casa"], IT, LENIENT, false, undefined],
    ["   ", ["casa"], IT, LENIENT, false, undefined],
    ["?!", ["casa"], IT, LENIENT, false, undefined],
    // accents, lenient: accepted, with a reminder
    ["citta", ["città"], IT, LENIENT, true, "Watch the accent: città"],
    ["città", ["città"], IT, LENIENT, true, ""],
    ["CITTÀ", ["città"], IT, LENIENT, true, ""],
    ["perche", ["perché"], IT, LENIENT, true, "Watch the accent: perché"],
    ["perchè", ["perché"], IT, LENIENT, true, "Watch the accent: perché"],
    ["e", ["è"], IT, LENIENT, true, "Watch the accent: è"],
    ["è", ["e"], IT, LENIENT, true, "Watch the accent: e"],
    ["citta'", ["città"], IT, LENIENT, true, "Watch the accent: città"],
    ["piu", ["più"], IT, LENIENT, true, "Watch the accent: più"],
    ["lunedi", ["il lunedì", "lunedì"], IT, LENIENT, true, "Watch the accent: lunedì"],
    ["e una citta", ["È una città."], IT, LENIENT, true, "Watch the accent: È una città."],
    // accents, strict: refused, and the typo rule doesn't let them through either
    ["citta", ["città"], IT, STRICT, false, undefined, "città"],
    ["citta", ["città"], TYPOS, STRICT, false, undefined, "città"],
    ["città", ["città"], IT, STRICT, true, ""],
    ["perchè", ["perché"], TYPOS, STRICT, false, undefined],
    ["perche", ["perché"], TYPOS, STRICT, false, undefined],
    ["e", ["è"], IT, STRICT, false, undefined],
    ["citta'", ["città"], IT, STRICT, false, undefined],
    ["piu", ["più"], TYPOS, STRICT, false, undefined],
    // apostrophes must match
    ["l'amico", ["l'amico"], IT, LENIENT, true, ""],
    ["l’amico", ["l'amico"], IT, LENIENT, true, ""],
    ["l`amico", ["l'amico"], IT, LENIENT, true, ""],
    ["l amico", ["l'amico"], TYPOS, LENIENT, false, undefined],
    ["lamico", ["l'amico"], TYPOS, LENIENT, false, undefined],
    ["la amico", ["l'amico"], TYPOS, LENIENT, false, undefined],
    ["un amica", ["un'amica"], TYPOS, LENIENT, false, undefined],
    ["unamica", ["un'amica"], TYPOS, LENIENT, false, undefined],
    ["dell amico", ["dell'amico"], TYPOS, LENIENT, false, undefined],
    ["c è", ["c'è"], TYPOS, LENIENT, false, undefined],
    ["ce", ["c'è"], TYPOS, LENIENT, false, undefined],
    ["c'e", ["c'è"], IT, LENIENT, true, "Watch the accent: c'è"],
    ["l'amicco", ["l'amico"], TYPOS, LENIENT, true, "Check the spelling: l'amico"],
    ["un po'", ["un po'"], IT, LENIENT, true, ""],
    ["un po", ["un po'"], IT, STRICT, false, undefined],
    ["'zaino'", ["zaino"], IT, LENIENT, true, ""],
    // typos: one slip in a word of five letters or more, the last letter right
    ["ragazo", ["ragazzo"], TYPOS, LENIENT, true, "Check the spelling: ragazzo"],
    ["raggazzo", ["ragazzo"], TYPOS, LENIENT, true, "Check the spelling: ragazzo"],
    ["rahazzo", ["ragazzo"], TYPOS, LENIENT, true, "Check the spelling: ragazzo"],
    ["ragazo", ["ragazzo"], IT, LENIENT, false, undefined, "ragazzo"],
    ["ragazo", ["ragazzo"], TYPOS, NO_TYPOS, false, undefined, "ragazzo"],
    ["ragazo", ["ragazzo"], TYPOS, STRICT, true, "Check the spelling: ragazzo"],
    ["ragazo", ["ragazzo"], TYPOS, STRICT_NO_TYPOS, false, undefined],
    ["ragazzu", ["ragazzo"], TYPOS, LENIENT, false, undefined],
    ["ragaso", ["ragazzo"], TYPOS, LENIENT, false, undefined],
    ["rgazo", ["ragazzo"], TYPOS, LENIENT, false, undefined],
    ["caza", ["casa"], TYPOS, LENIENT, false, undefined],
    ["cas", ["casa"], TYPOS, LENIENT, false, undefined],
    ["il ragazo", ["il ragazzo"], TYPOS, LENIENT, true, "Check the spelling: il ragazzo"],
    ["il ragazo", ["ragazzo"], TYPOS, LENIENT, false, undefined],
    ["la ragazo simpatco", ["la ragazzo simpatico"], TYPOS, LENIENT, false, undefined],
    ["citá", ["città"], TYPOS, LENIENT, true, "Check the spelling: città"],
    ["buonjiorno", ["buongiorno"], TYPOS, LENIENT, true, "Check the spelling: buongiorno"],
    ["buongorno", ["buongiorno"], TYPOS, LENIENT, false, undefined, "buongiorno"], // an i missing after g is a mistake (3p)
    // a slip that makes another word of the course is a different word, never a typo
    ["quando", ["quanto"], TYPOS, LENIENT, false, undefined],
    ["siamo", ["siano"], TYPOS, LENIENT, false, undefined],
    ["ragazza", ["ragazzo"], TYPOS, LENIENT, false, undefined],
    ["night", ["right"], EN_TYPOS, LENIENT, false, undefined],
    ["house", ["horse"], EN_TYPOS, LENIENT, false, undefined],
    // English: typos, and British and American spelling
    ["beatiful", ["beautiful"], EN_TYPOS, LENIENT, true, "Check the spelling: beautiful"],
    ["beatiful", ["beautiful"], EN, LENIENT, false, undefined],
    ["beatiful", ["beautiful"], EN_TYPOS, NO_TYPOS, false, undefined],
    ["color", ["colour"], EN, LENIENT, true, ""],
    ["colour", ["color"], EN, LENIENT, true, ""],
    ["gray", ["grey"], EN, LENIENT, true, ""],
    ["goodbye for ever", ["goodbye (forever)"], EN, LENIENT, true, ""], ["forever", ["for ever"], EN, LENIENT, true, ""],
    ["thanks forever yone", ["thanks for everyone"], EN, LENIENT, false, ""],
    ["theater", ["theatre"], EN, LENIENT, true, ""],
    ["center", ["the centre"], EN, LENIENT, true, ""],
    ["to practice", ["to practise"], EN, LENIENT, true, ""],
    ["traveling", ["travelling"], EN, LENIENT, true, ""],
    ["to organize", ["to organise"], EN, LENIENT, true, ""],
    ["neighbor", ["neighbour"], EN, LENIENT, true, ""],
    ["favorite", ["favourite"], EN, LENIENT, true, ""],
    ["pajamas", ["pyjamas"], EN, LENIENT, true, ""],
    ["mom", ["mum"], EN, LENIENT, true, ""],
    ["colur", ["colour"], EN, LENIENT, false, undefined],
    // contractions
    ["I'm tired", ["I am tired"], EN, LENIENT, true, ""],
    ["I am tired", ["I'm tired"], EN, LENIENT, true, ""],
    ["I don't know", ["I do not know"], EN, LENIENT, true, ""],
    ["I cannot come", ["I can't come"], EN, LENIENT, true, ""],
    ["it is late", ["it's late"], EN, LENIENT, true, ""],
    ["we will see", ["we'll see"], EN, LENIENT, true, ""],
    ["I would like", ["I'd like"], EN, LENIENT, true, ""],
    ["they have gone", ["they've gone"], EN, LENIENT, true, ""],
    ["let us go", ["let's go"], EN, LENIENT, true, ""],
    ["I wont come", ["I won't come"], EN, LENIENT, false, undefined],
    // a leading to, the, a or an
    ["eat", ["to eat"], EN, LENIENT, true, ""],
    ["to eat", ["eat"], EN, LENIENT, true, ""],
    ["house", ["the house"], EN, LENIENT, true, ""],
    ["the house", ["house"], EN, LENIENT, true, ""],
    ["a house", ["house"], EN, LENIENT, true, ""],
    ["an apple", ["apple"], EN, LENIENT, true, ""],
    ["apple", ["an apple"], EN, LENIENT, true, ""],
    ["go", ["to go to"], EN, LENIENT, false, undefined],
    ["to go to", ["to go"], EN, LENIENT, false, undefined],
    ["la casa", ["casa"], IT, LENIENT, false, undefined], // Italian articles are part of the answer
    ["casa", ["la casa"], IT, LENIENT, false, undefined],
    // parts in brackets are optional; one's, my, your and someone, somebody are interchangeable in phrases
    ["to wake up", ["to wake (someone) up"], EN, LENIENT, true, ""],
    ["wake someone up", ["to wake (someone) up"], EN, LENIENT, true, ""],
    ["to wake somebody up", ["to wake (someone) up"], EN, LENIENT, true, ""],
    ["to wake him up", ["to wake (someone) up"], EN, LENIENT, true, ""],
    ["to wake", ["to wake (someone) up"], EN, LENIENT, false, undefined],
    ["nice", ["nice (of a person)"], EN, LENIENT, true, ""],
    ["nice of a person", ["nice (of a person)"], EN, LENIENT, true, ""],
    ["to brush my teeth", ["to brush one's teeth"], EN, LENIENT, true, ""],
    ["to brush your teeth", ["to brush one's teeth"], EN, LENIENT, true, ""],
    ["to brush teeth", ["to brush one's teeth"], EN, LENIENT, false, undefined],
    ["andato", ["andato (m)"], IT, LENIENT, true, ""],
    // digits as words, where the exercise allows it (flashcards)
    ["24", ["twenty-four"], NUM, LENIENT, true, ""],
    ["twenty four", ["24"], NUM, LENIENT, true, ""],
    ["twenty-four", ["twenty-four"], EN, LENIENT, true, ""],
    ["24", ["twenty-four"], EN_TYPOS, LENIENT, false, undefined],
    ["100", ["one hundred", "a hundred"], NUM, LENIENT, true, ""],
    ["2 o'clock", ["two o'clock"], NUM, LENIENT, true, ""],
    ["25", ["twenty-four"], NUM, LENIENT, false, undefined],
    ["1500", ["one thousand five hundred"], NUM, LENIENT, true, ""],
    ["3rd", ["third"], NUM, LENIENT, true, ""], ["23rd", ["twenty-third"], NUM, LENIENT, true, ""], ["20th", ["twentieth"], NUM, LENIENT, true, ""], ["12th", ["twelfth"], NUM, LENIENT, true, ""], ["100th", ["one hundredth"], NUM, LENIENT, true, ""], ["the 1st of May", ["the first of May"], NUM, LENIENT, true, ""],
    ["2nd", ["third"], NUM, LENIENT, false, undefined], ["3", ["third"], NUM, LENIENT, false, undefined], ["3rd", ["three"], NUM, LENIENT, false, undefined],
    // a subject pronoun the verb already shows may be added or left out, in translations (the English must have that subject)
    ["Io mangio", ["Mangio."], { pronoun: eat }, LENIENT, true, ""],
    ["mangio", ["Io mangio."], { pronoun: eat }, LENIENT, true, ""],
    ["Tu mangio", ["Mangio."], { pronoun: eat }, LENIENT, false, undefined],
    ["Lui mangio", ["Mangio."], { pronoun: eat }, LENIENT, false, undefined],
    ["Io mangio", ["Mangio."], IT, LENIENT, false, undefined],
    ["Lei mangia", ["Mangia."], { pronoun: "She eats" }, LENIENT, true, ""],
    ["Lui mangia", ["Mangia."], { pronoun: "She eats" }, LENIENT, false, undefined],
    ["Lei mangia", ["Mangia."], { pronoun: "He eats | He is eating" }, LENIENT, false, undefined],
    ["Lui mangia", ["Mangia."], { pronoun: "He eats | He is eating" }, LENIENT, true, ""],
    ["Noi mangiamo", ["Mangiamo."], { pronoun: "We eat" }, LENIENT, true, ""],
    ["Loro mangiano", ["Mangiano."], { pronoun: "They eat" }, LENIENT, true, ""],
    ["Tu mangi", ["Mangi?"], { pronoun: "Are you eating?" }, LENIENT, true, ""],
    ["Voi mangi", ["Mangi?"], { pronoun: "Are you eating?" }, LENIENT, false, undefined],
    ["Io non mangio", ["Non mangio."], { pronoun: "I don't eat" }, LENIENT, true, ""],
    ["Io mangio la mela", ["Mangio la mela."], { pronoun: "I eat the apple", typos: true }, LENIENT, true, ""],
    ["Io mangio la melaa", ["Mangio la mela."], { pronoun: "I eat the apple", typos: true }, LENIENT, false, undefined],
    // … and in replies, where there is no English to go by: the verb alone decides
    ["Io sto bene", ["Sto bene."], { pronounAny: true }, LENIENT, true, ""],
    ["Sto bene", ["Io sto bene."], { pronounAny: true }, LENIENT, true, ""],
    ["Tu sto bene", ["Sto bene."], { pronounAny: true }, LENIENT, false, undefined],
    ["Io sto bene", ["Sto bene."], IT, LENIENT, false, undefined],
    // buon giorno, buona sera and buona notte in two words, as dictionaries also have them (from 9.64); not a good day (un buon giorno)
    ["Buon giorno, signora!", ["Buongiorno, signora!"], IT, LENIENT, true, "Usually one word: buongiorno."],
    ["buona sera", ["buonasera"], TYPOS, LENIENT, true, "Usually one word: buonasera."],
    ["A domani, buona notte!", ["A domani, buonanotte!"], IT, STRICT, true, "Usually one word: buonanotte."],
    ["Buongiorno!", ["Buon giorno!"], IT, LENIENT, true, ""],
    ["Buon giorno!", ["Buon giorno!"], IT, LENIENT, true, ""],
    ["Buon giorno, e citta", ["Buongiorno, è città"], IT, LENIENT, true, "Usually one word: buongiorno. Watch the accent: Buongiorno, è città"],
    ["una buona sera", ["una buona serata"], TYPOS, LENIENT, false, undefined],
    ["buon giornata", ["buona giornata"], TYPOS, LENIENT, false, undefined],
    ["un buongiorno per partire", ["un buon giorno per partire"], TYPOS, LENIENT, false, undefined],
    ["un buon giorno", ["un buongiorno"], TYPOS, LENIENT, false, undefined],
    ["buona giorno", ["buongiorno"], IT, LENIENT, false, undefined],
    ["good morning", ["good evening"], EN, LENIENT, false, undefined],
    // … and an opening is only taken off where the item says so (3l)
    ["Ciao Anna, sto bene", ["Sto bene."], { pronounAny: true }, LENIENT, false, undefined],
    // the closest accepted answer is the one the panel compares with; a guess far from all of them gets the first
    ["torno a caza", ["Vado a casa.", "Torno a casa."], IT, LENIENT, false, undefined, "Torno a casa."],
    ["vado a caza", ["Vado a casa.", "Torno a casa."], IT, LENIENT, false, undefined, "Vado a casa."],
    ["boh", ["Vado a casa.", "Torno a casa."], IT, LENIENT, false, undefined, "Vado a casa."],
    ["xyzxyzxyzxyzxyz", ["Vado a casa.", "Torno a casa."], IT, LENIENT, false, undefined, "Vado a casa."],
    ["the hose", ["house", "home"], EN, LENIENT, false, undefined, "house"],
    ["hime", ["house", "home"], EN, LENIENT, false, undefined, "home"],
  ];
  const known = (w, en) => app.knownWords(en).has(w);
  check("the words the “another word” cases rely on are words of the course (quando, siamo, ragazza; night, house)", known("quando") && known("siamo") && known("ragazza") && known("night", true) && known("house", true));
  check("… and the slips forgiven are not (ragazo, buonjiorno, buongorno, beatiful)", !known("ragazo") && !known("buonjiorno") && !known("buongorno") && !known("beatiful", true));
  for (const [typed, accepted, opts, settings, ok, note, closest] of table) {
    const p = app.reset(); Object.assign(p.settings, settings);
    const r = app.checkAnswer(typed, accepted, opts);
    const how = `${show(typed)} for ${show(accepted)}${Object.keys(opts).length ? ", " + show(opts) : ""}${Object.keys(settings).length ? ", settings " + show(settings) : ""}`;
    const fine = r.ok === ok && (ok ? (r.note || "") === note : (closest === undefined || r.closest === closest) && (!String(typed).replace(/[^\p{L}\p{N}]/gu, "") || r.shown === accepted[0]));
    check(`${how} → ${ok ? "right" + (note ? ", “" + note + "”" : "") : "wrong" + (closest ? ", compared with “" + closest + "”" : "")}`, fine, `checkAnswer gave ${show(r)}`);
  }

  // Accept my answer: the learner's own synonym counts for that card, in English only
  { const card = ITEMS.card[0], other = content.byUnit[flashUnit].find(i => i.type === "vocab" && i.id !== card.id);
    const p = app.reset(); p.settings.fcDir = "it-en";
    const opts = (id) => ({ english: true, typos: true, numWords: true, itemId: id });
    check("Accept my answer: before, a made-up synonym is wrong", !app.checkAnswer("thingummy", card.en, opts(card.id)).ok);
    const ex = app.makeExercise(card, { box: 2 });
    const fb = app.answer(ex, "the Thingummy");
    check("Accept my answer: the card is a typed flashcard into English, answered wrong", ex.typeKey === "flashcard" && ex.english && fb.ok === false && p.items[app.pid(card.id)].box === 1 && p.items[app.pid(card.id)].lapses === 1, show({ typeKey: ex.typeKey, fb: { ok: fb.ok }, rec: p.items[app.pid(card.id)] }));
    app.acceptAnswer();
    const r = p.items[app.pid(card.id)], fb2 = app.S().feedback;
    check("Accept my answer: the wrong answer is taken back and counted right (box 1, no lapse, “accepted as a synonym”)", fb2.ok && fb2.note === "accepted as a synonym" && r.box === 1 && r.lapses === 0 && r.lastRight === T0 && r.lastWrong === 0, show({ fb: { ok: fb2.ok, note: fb2.note }, r }));
    check("Accept my answer: it is kept as the app stores it (small letters, no leading the)", same(p.synonyms, { [card.id]: ["thingummy"] }), show(p.synonyms));
    check("Accept my answer: the synonym is right from then on, with or without to, the or a", app.checkAnswer("thingummy", card.en, opts(card.id)).ok && app.checkAnswer("The thingummy", card.en, opts(card.id)).ok);
    check("Accept my answer: … but only for that card", !app.checkAnswer("thingummy", other.en, opts(other.id)).ok);
    check("Accept my answer: … and only as English (the Italian side of the card doesn't take it)", !app.checkAnswer("thingummy", card.it, { typos: true, itemId: card.id }).ok);
    check("Accept my answer: … and a slip in it is forgiven as in any answer", app.checkAnswer("thingumy", card.en, opts(card.id)).note === "Check the spelling: thingummy", show(app.checkAnswer("thingumy", card.en, opts(card.id)))); }
  tally(from);

  /* Through answerTyped, for each kind of typed exercise: is a one-letter slip forgiven? Written by hand, kind by kind. */
  section("3b. A one-letter slip, kind by kind, through answerTyped");
  const from2 = T.total;
  const FORGIVES = { flashcard: true, recall: true, translate: true, reply: true, listen: true, meanType: true, // What does it mean? (9.34): the flashcards' rules
    ask: true, place: false, // Ask the question forgives as Reply does; Add it, the typed Where does it go?, never (9.36)
    conjugation: false, cloze: false, clock: false, transform: false, preparticle: false, number: false, plural: false, agreement: false, article: false, spot: false,
    vmeaning: false, vswitch: false, vinf: false, vspot: false, vctx: false, vfit: false };
  // a slip the typo rule would forgive: one letter doubled or dropped inside a word of five letters or more, found by trying
  const slipOf = (ex, base) => {
    const first = String(app.arr(ex.accepted)[0]);
    const words = first.split(" ");
    for (let w = 0; w < words.length; w++) { const x = words[w]; if (x.replace(/[^\p{L}]/gu, "").length < 6) continue;
      for (let k = 1; k < x.length - 2; k++) for (const y of [x.slice(0, k) + x[k] + x.slice(k), x.slice(0, k) + x.slice(k + 1)]) {
        const typed = words.map((v, j) => j === w ? y : v).join(" ");
        const loose = app.checkAnswer(typed, ex.accepted, Object.assign({}, base, { typos: true })), tight = app.checkAnswer(typed, ex.accepted, Object.assign({}, base, { typos: false }));
        if (loose.ok && /^Check the spelling/.test(loose.note || "") && !tight.ok) return typed;
      } }
    return null;
  };
  app.setListen(() => true);
  const p = app.reset(); p.settings.fcDir = "both";
  const seenKinds = {}, wrongly = [];
  const pool = [];
  for (const u of content.units) { const items = content.byUnit[u.id] || []; const step = Math.max(1, Math.floor(items.length / (u.id === "vb" ? 400 : 60))); for (let k = 0; k < items.length; k += step) pool.push(items[k]); }
  for (const it of Object.values(content.items)) if (["ask", "place", "clock"].includes(it.type) && !pool.includes(it)) pool.push(it); // few of them, or few typed (clock, from 9.62: a sample left it to chance), so every one
  for (const item of pool) for (const box of [1, 2, 3, 5]) {
    if (item.type === "vtense") for (const t of app.VG_TENSES) { const x = content.items[app.vgId(item.it, t)]; if (x) p.items[app.pid(x.id)] = { box: 3, due: T0 + DAY, lapses: 0, lastSeen: 0, lastWrong: 0, seenCount: 1, lastRight: 0 }; }
    const ex = app.makeExercise(item, { box, due: 0, lapses: 0, lastSeen: 0, lastWrong: 0, seenCount: 3, lastRight: 0 });
    if (!ex || ex.mode !== "typed" || !(ex.typeKey in FORGIVES)) continue;
    if ((seenKinds[ex.typeKey] || 0) >= 25) continue;
    const base = { english: !!ex.english, numWords: !!ex.numWords, itemId: item.id };
    const typed = slipOf(ex, base); if (!typed) continue;
    seenKinds[ex.typeKey] = (seenKinds[ex.typeKey] || 0) + 1;
    const fb = app.answer(ex, typed), forgiven = !!fb.ok;
    if (forgiven !== FORGIVES[ex.typeKey] || (forgiven && !/^Check the spelling/.test(fb.note || ""))) wrongly.push(`${ex.typeKey} (${item.id}): “${typed}” for “${app.arr(ex.accepted)[0]}” was ${forgiven ? "accepted" + (fb.note ? " (" + fb.note + ")" : "") : "refused"}`);
    delete p.items[app.pid(item.id)];
  }
  // What does it mean? (from 9.34) comes at random only now and then, so each sampled grammar-unit word is asked it directly
  if (app.meanTyped) for (const item of pool) {
    if (item.type !== "vocab" || app.isFlashUnit(item.unit) || (seenKinds.meanType || 0) >= 25) continue;
    const ex = app.meanTyped({ item, note: "" }, item), base = { english: true, numWords: true, itemId: item.id };
    const typed = slipOf(ex, base); if (!typed) continue;
    seenKinds.meanType = (seenKinds.meanType || 0) + 1;
    const fb = app.answer(ex, typed);
    if (!fb.ok || !/^Check the spelling/.test(fb.note || "")) wrongly.push(`meanType (${item.id}): “${typed}” for “${app.arr(ex.accepted)[0]}” was ${fb.ok ? "accepted (" + fb.note + ")" : "refused"}`);
  } else delete FORGIVES.meanType; // a version before 9.34
  const typedKinds = Object.keys(FORGIVES).filter(k => k !== "spot" && k !== "article"); // a mistake's fix and an article are too short for a slip (five letters at least)
  check("spot the mistake and the article never forgive a slip either (their exercises are built with typos off)", pool.concat(content.byUnit.u01).every(item => [2, 3].every(box => { const ex = app.makeExercise(item, { box }); return !ex || !["spot", "article"].includes(ex.typeKey) || !ex.typos; })));
  const FEWEST = { place: 2 }; // Add it: two of the four seed items at 9.36 have a word long enough for a slip
  check("a slip was tried on every kind of typed exercise", typedKinds.every(k => seenKinds[k] >= (FEWEST[k] || 3)), "too few of: " + typedKinds.filter(k => !(seenKinds[k] >= (FEWEST[k] || 3))).map(k => `${k} (${seenKinds[k] || 0})`).join(", "));
  for (const k of typedKinds) check(`${k}: a one-letter slip is ${FORGIVES[k] ? "forgiven, with “Check the spelling”" : "never forgiven"} (${seenKinds[k] || 0} tried)`, !wrongly.some(w => w.startsWith(k + " ")), wrongly.filter(w => w.startsWith(k + " ")).slice(0, 5).join("\n"));
  app.setListen(() => false);
  tally(from2);
}

/* ------------------------------------------------------------------ 3l. what may stand in front of a reply or a question */
function openingChecks() {
  section("3l. A greeting or a name in front of a right reply or question (from 9.64)");
  const from = T.total;
  app.clock.t = T0; app.setRandom(seeded(64)); app.reset();
  // Made-up items, so that a change to the content changes nothing here. Each: the item's fields, then what is typed → true,
  // { note } for a right answer with a note that starts so, the start of the reason the answer panel gives, or "" for a plain refusal
  const unit = "u01", base = { unit, explanation: "x", options: [] };
  const friend = { type: "ask", who: "Anna", reply: "Sì, perché?", replyEn: "Yes, why?", cue: "Ask Anna (a friend) if she's free today.", answer: ["Sei libera oggi?"] };
  const lady = { type: "ask", who: "Una signora", reply: "Sono spagnola.", replyEn: "I'm Spanish.", cue: "Ask the lady (formal) whether she's Italian.", answer: ["È italiana?", "Lei è italiana?"] };
  const mr = { type: "ask", who: "Il signor Rossi", reply: "Domani.", replyEn: "Tomorrow.", cue: "Ask Mr Rossi (formal) when he's leaving.", answer: ["Quando parte?"] };
  const two = { type: "ask", who: "Luca", reply: "Sì!", replyEn: "Yes!", cue: "Ask Luca and Emma (two friends) if they're ready.", answer: ["Siete pronti?"] };
  const strangers = { type: "ask", who: "Due signori", reply: "Sì.", replyEn: "Yes.", cue: "Ask two strangers if they're sure.", answer: ["Siete sicuri?"] };
  const nobody = { type: "ask", reply: "Tra dieci minuti.", replyEn: "In ten minutes.", cue: "Ask when the bus is coming.", answer: ["Quando passa l'autobus?"] };
  const shop = { type: "ask", who: "Il negozio", reply: "Alle otto.", replyEn: "At eight.", cue: "Ask a shop what time it closes. (voi)", answer: ["A che ora chiudete?"] };
  const night = { type: "reply", who: "Luca", line: "Buonanotte!", lineEn: "Good night!", cue: "Say good night back.", answer: ["Buonanotte, a domani!"] };
  const marco = { type: "reply", who: "Marco", line: "Come sta Anna?", lineEn: "How's Anna?", cue: "Say she's tired.", answer: ["È stanca.", "No, è stanca."] };
  const waiter = { type: "reply", who: "Il cameriere", line: "Buonasera, desidera?", lineEn: "Good evening, what would you like? (formal)", cue: "Ask for a coffee.", answer: ["Vorrei un caffè."] };
  const mum = { type: "reply", who: "La mamma", line: "Dove vai?", lineEn: "Where are you going?", cue: "Say to school.", answer: ["A scuola."] };
  const doctor = { type: "reply", who: "Il medico", line: "Come sta?", lineEn: "How are you? (formal)", cue: "Say you're well.", answer: ["Sto bene, grazie."] };
  const greet = { type: "ask", who: "Anna", reply: "Bene, grazie!", replyEn: "Fine, thanks!", cue: "Say hi to Anna and ask how she is.", answer: ["Ciao, come stai?"] };
  const tired = { type: "reply", who: "Marco", line: "Sono stanco!", lineEn: "I'm tired!", cue: "Say something back.", answer: ["Sono stanca anch'io.", "No, sono stanca anch'io.", "Certo, sono stanca anch'io.", "Mi dispiace, sono stanca anch'io.", "Anch'io!"] };
  const neighbour = { type: "reply", who: "Una vicina", line: "Ciao, come stai?", lineEn: "Hi, how are you?", cue: "Say you're well.", answer: ["Sto bene."] };
  const colleague = { type: "ask", who: "Carla", reply: "Volentieri!", replyEn: "Gladly!", cue: "Ask a new colleague if you can use tu.", answer: ["Possiamo darci del tu?"] };
  const sister = { type: "reply", who: "Anna", line: "Questa è mia sorella Giulia.", lineEn: "This is my sister Giulia.", cue: "Say pleased to meet you to Giulia (your age).", answer: ["Piacere!"] };
  const sisters = { type: "ask", who: "Sara", reply: "Sì, alle due.", replyEn: "Yes, at two.", cue: "Ask Sara and her sister if they arrived late.", answer: ["Siete arrivate tardi?"] };
  const table = [
    ["a friend", friend, [["Sei libera oggi?", true], ["Ciao, sei libera oggi?", true], ["Ciao Anna, sei libera oggi?", true], ["Scusa, Anna, sei libera oggi?", true], ["Anna, scusa, sei libera oggi?", true],
      ["ehi anna sei libera oggi", true], ["Senti, scusa, sei libera oggi?", true], ["Buongiorno Anna! Tu sei libera oggi?", true], ["Anna sei libera oggi?", true], ["Buon giorno, sei libera oggi?", true],
      ["Scusi, sei libera oggi?", "Scusi is for someone you call Lei. Here you're speaking to someone you call tu: scusa."], ["Scusate, sei libera oggi?", "Scusate is for several people."],
      ["Ciao Maria, sei libera oggi?", ""], ["Ciao Anna, sei libero oggi?", ""], ["Ciao Anna", ""], ["Ciao ciao, sei libera oggi?", ""],
      ["Sei libera oggi, Anna?", true], ["Ciao, sei libera oggi, Anna?", true], ["Sei libera oggi, Maria?", ""], ["Sei libera oggi Anna?", true], ["Scusi, sei libera oggi, Anna?", "Scusi is for someone you call Lei."]]],
    ["a lady", lady, [["Scusi, è italiana?", true], ["Buongiorno signora, è italiana?", true], ["Buonasera, signora, scusi, Lei è italiana?", true], ["Mi scusi, è italiana?", true], ["Senta, scusi, è italiana?", true], ["Signora è italiana?", true],
      ["Ciao, è italiana?", "Ciao is for friends, family and children. Here you're speaking to someone you call Lei: buongiorno or buonasera."], ["Scusa signora, è italiana?", "Scusa is for someone you call tu. Here you're speaking to someone you call Lei: scusi."],
      ["Senti, è italiana?", "Senti is for someone you call tu. Here you're speaking to someone you call Lei: senta."], ["Signore, è italiana?", ""], ["Scusi, è italiano?", ""]]],
    ["Mr Rossi", mr, [["Signor Rossi, quando parte?", true], ["Scusi signor Rossi, quando parte?", true], ["Signore, quando parte?", true], ["Rossi, quando parte?", ""], ["Signor Bianchi, quando parte?", ""]]],
    ["two friends", two, [["Luca, Emma, siete pronti?", true], ["Ciao Luca ed Emma, siete pronti?", true], ["Ragazzi, siete pronti?", true], ["Scusate, siete pronti?", true], ["Ciao a tutti, siete pronti?", true], ["Siete pronti, ragazzi?", true], ["Ciao tutti, siete pronti?", "“Hi everyone” is ciao a tutti"], ["A tutti, siete pronti?", ""], ["Ragazze, siete pronti?", ""], ["Scusa, siete pronti?", "Scusa is for someone you call tu. Here you're speaking to several people: scusate."]]],
    ["two strangers", strangers, [["Scusate, signori, siete sicuri?", true], ["Signore, siete sicuri?", ""], ["Buongiorno, siete sicuri?", true], ["Ciao, siete sicuri?", "Ciao is for friends, family and children. Here you're speaking to people you don't know"], ["Scusi, siete sicuri?", "Scusi is for someone you call Lei. Here you're speaking to several people: scusate."]]],
    ["nobody named", nobody, [["Scusa, quando passa l'autobus?", true], ["Scusi, quando passa l'autobus?", true], ["Ciao, quando passa l'autobus?", true]]],
    ["a shop", shop, [["Scusi, a che ora chiudete?", true], ["Buongiorno, scusate, a che ora chiudete?", true], ["Ciao, a che ora chiudete?", "Ciao is for friends, family and children."]]],
    ["a good night", night, [["Ciao Luca, buonanotte, a domani!", true], ["Luca, buona notte, a domani!", true], ["Buonasera, buonanotte, a domani!", ""], ["Buonasera, a domani!", ""]]],
    ["about someone else", marco, [["Marco, è stanca.", true], ["Ciao Marco, è stanca.", true], ["No, Marco, è stanca.", true], ["Marco è stanca.", { note: "Put a comma after the name of the person you're speaking to: Marco, …" }], ["No, Marco è stanca.", { note: "Put a comma after the name" }], ["Anna, è stanca.", ""],
      ["È stanca, Marco.", true], ["È stanca Marco.", ""]]],
    ["about you", tired, [["Marco sono stanca anch'io.", true], ["No Marco, sono stanca anch'io.", true], ["Certo Marco, sono stanca anch'io.", true], ["Mi dispiace, Marco, sono stanca anch'io.", true], ["Marco anch'io!", true], ["Anch'io, Marco!", true], ["Anch'io Marco!", true], ["Sono stanca anch'io Marco.", true]]],
    ["a neighbour who says ciao", neighbour, [["Ciao, sto bene.", true], ["Signora, sto bene.", true], ["Scusi, sto bene.", "Scusi is for someone you call Lei."]]],
    ["a colleague, to ask for tu", colleague, [["Scusi Carla, possiamo darci del tu?", true], ["Scusa Carla, possiamo darci del tu?", true]]],
    ["a friend's sister", sister, [["Ciao Giulia, piacere!", true], ["Ciao Anna, piacere!", ""]]],
    ["two sisters", sisters, [["Ragazze, siete arrivate tardi?", true], ["Ragazzi, siete arrivate tardi?", ""]]],
    ["a waiter in the evening", waiter, [["Buonasera, vorrei un caffè.", true], ["Buongiorno, vorrei un caffè.", "The other person said buonasera, so buongiorno doesn't fit the time of day."], ["Salve, vorrei un caffè.", true]]],
    ["Mum", mum, [["Ciao mamma, a scuola.", true], ["Mamma, a scuola.", true], ["Scusi, a scuola.", "Scusi is for someone you call Lei."]]],
    ["a doctor", doctor, [["Buongiorno, dottore, sto bene, grazie.", true], ["Dottore, io sto bene, grazie.", true], ["Dottoressa, sto bene, grazie.", ""]]],
    ["where the greeting is asked for", greet, [["Ciao Anna, come stai?", true], ["Come stai?", ""], ["Scusa, come stai?", ""]]],
  ];
  let k = 0;
  for (const [who, item, tries] of table) for (const [typed, want] of tries) {
    const it = Object.assign({ id: "made-up-" + k++ }, base, item), ex = app.makeExercise(it, { box: 3, due: 0, lapses: 0, lastSeen: 0, lastWrong: 0, seenCount: 3, lastRight: 0 });
    content.items[it.id] = it;
    const fb = app.answer(ex, typed), ok = want === true || typeof want === "object", noted = String(fb.note || "");
    delete content.items[it.id];
    check(`To ${who}: “${typed}” is ${ok ? "right" + (want.note ? ", with a note" : "") : want ? "wrong, with its reason" : "wrong"}`, ok ? fb.ok === true && (!want.note || noted.startsWith(want.note)) : fb.ok === false && (want ? noted.startsWith(want) : !noted), show({ ok: fb.ok, note: fb.note }));
  }
  { // no other kind takes an opening: a translation with a name in front is another sentence
    const s = { id: "made-up-s", unit, type: "sentence", it: ["Sei libera oggi?"], en: ["Are you free today?"], explanation: "x" };
    app.setRandom(seeded(1)); let ex = null; for (let n = 0; n < 60 && !(ex && ex.typeKey === "translate"); n++) ex = app.makeExercise(s, { box: 5, due: 0, lapses: 0, lastSeen: 0, lastWrong: 0, seenCount: 3, lastRight: 0 });
    content.items[s.id] = s;
    check("a translation doesn't take one: “Ciao Anna, sei libera oggi?” is wrong for Are you free today?", ex.typeKey === "translate" && app.answer(ex, "Ciao Anna, sei libera oggi?").ok === false && app.answer(ex, "Sei libera oggi?").ok === true);
    delete content.items[s.id];
  }
  tally(from);
}

/* ------------------------------------------------------------------ 3m. a card's noun typed with its article */
{
  section("3m. A flashcard typed in Italian takes the noun with its article too (from 9.65)");
  const from = T.total;
  app.clock.t = T0; app.setRandom(seeded(65));
  const card = (it, pos, en, art) => Object.assign({ id: "fcx-" + it, unit: "fc01", type: "vocab", it, en: [en], pos }, art === undefined ? {} : { art });
  const wrong = (own) => `The word is right, but its article isn't: ${own}.`;
  // [card, { typed: true, the start of the note of a right answer or the reason for a wrong one, or false for a plain refusal }]
  const cases = [
    [card("birra", "nf", "beer"), { "birra": true, "la birra": true, "una birra": true, "La birra": true, "la bira": "Check the spelling: la birra", "il birra": wrong("la birra, una birra"), "le birra": wrong("la birra, una birra"), "l'birra": wrong("la birra, una birra"), "un'birra": wrong("la birra, una birra"), "labirra": false, "della birra": false, "la casa": false, "la": false }],
    [card("zaino", "nm", "rucksack"), { "lo zaino": true, "uno zaino": true, "il zaino": wrong("lo zaino, uno zaino"), "un zaino": wrong("lo zaino, uno zaino"), "la zaino": wrong("lo zaino, uno zaino") }],
    [card("scaffale", "nm", "shelf"), { "lo scaffale": true, "il scaffale": wrong("lo scaffale, uno scaffale") }],
    [card("sale", "nm", "salt"), { "il sale": true, "un sale": true, "lo sale": wrong("il sale, un sale") }],
    [card("psicologo", "nm", "psychologist"), { "lo psicologo": true, "uno psicologo": true }],
    [card("yogurt", "nm", "yoghurt"), { "lo yogurt": true }],
    [card("weekend", "nm", "weekend"), { "il weekend": true }],
    [card("uomo", "nm", "man"), { "l'uomo": true, "un uomo": true, "un'uomo": wrong("l'uomo, un uomo"), "lo uomo": wrong("l'uomo, un uomo"), "l uomo": false }],
    [card("hotel", "nm", "hotel"), { "l'hotel": true, "un hotel": true }],
    [card("acqua", "nf", "water"), { "l'acqua": true, "un'acqua": true, "la acqua": wrong("l'acqua, un'acqua"), "un acqua": wrong("l'acqua, un'acqua") }],
    [card("città", "nf", "city"), { "la città": true, "la citta": "Watch the accent: la città", "il citta": wrong("la città, una città") }],
    [card("collega", "nm/nf", "colleague"), { "il collega": true, "la collega": true, "un collega": true, "una collega": true, "lo collega": wrong("il collega, la collega, un collega, una collega") }],
    [card("insegnante", "nm/nf", "teacher"), { "l'insegnante": true, "un insegnante": true, "un'insegnante": true }],
    [card("carta d'identità", "nf", "identity card"), { "la carta d'identità": true }],
    [card("pantaloni", "nm", "trousers", "i"), { "i pantaloni": true, "pantaloni": true, "il pantaloni": wrong("i pantaloni"), "dei pantaloni": false }],
    [card("occhiali", "nm", "glasses", "gli"), { "gli occhiali": true, "l'occhiali": wrong("gli occhiali") }],
    [card("collant", "nm", "tights", ["i", "il"]), { "i collant": true, "il collant": true, "un collant": true }],
    [card("gennaio", "nm", "January", ""), { "gennaio": true, "il gennaio": "The word is right, but it takes no article on its own: gennaio." }],
    [card("rosso", "adj", "red"), { "rosso": true, "il rosso": false }],
    [card("insieme", "adv/nm", "together"), { "insieme": true, "l'insieme": false }],
    [card("dispiacere", "nm/v", "regret"), { "il dispiacere": true }],
    [card("potere", "nm/v", "to be able to"), { "potere": true, "il potere": "The word is right, but it takes no article on its own: potere." }],
  ];
  for (const [item, tries] of cases) for (const [typed, want] of Object.entries(tries)) {
    app.reset().settings.fcDir = "en-it"; content.items[item.id] = item;
    const ex = app.makeExercise(item, { box: 1, due: 0, lapses: 0, lastSeen: 0 }), fb = app.answer(ex, typed), ok = want === true || (typeof want === "string" && /^(Check|Watch)/.test(want));
    check(`“${item.en[0]}”, typed “${typed}” → ${ok ? "right" : "wrong"}${typeof want === "string" ? ", “" + want + "”" : ""}`, !ex.english && fb.ok === ok && (fb.note || "") === (typeof want === "string" ? want : ""), show({ ok: fb.ok, note: fb.note, retry: fb.retry }));
    delete content.items[item.id];
  }
  { // the panel goes on showing the bare word, and another word with the same English still earns another try when it has its article
    app.reset().settings.fcDir = "en-it";
    const cards = app.content().list.filter(i => app.isFlashUnit(i.unit) && i.type === "vocab"), beer = cards.find(i => i.it === "birra");
    const ex = app.makeExercise(beer, { box: 1, due: 0, lapses: 0, lastSeen: 0 });
    check("the beer card shows birra as its answer, without an article", ex.shownAnswer === "birra", show(ex.shownAnswer));
    const twin = cards.map(i => [i, app.makeExercise(i, { box: 1, due: 0, lapses: 0, lastSeen: 0 })]).find(([i, x]) => /^n[mf]$/.test(i.pos) && x.alts.some(a => a.forms.length > 1));
    const alt = twin && twin[1].alts.find(a => a.forms.length > 1), r = twin && app.answer(twin[1], alt.forms[1]);
    check("another card's noun with the same English earns another try with its article too", !!(r && /also means this/.test(r.retry || "")), show({ card: twin && twin[0].it, typed: alt && alt.forms[1], r }));
  }
  tally(from);
}

/* ------------------------------------------------------------------ 3n. one form for a man and a woman; two right plurals */
{
  section("3n. A noun with one form for a man and a woman, and one with two right plurals (from 9.65)");
  const from = T.total;
  app.clock.t = T0; app.reset(); app.setRandom(seeded(66));
  const noun = (it, en, art, indef, plural, artPl, more) => Object.assign({ id: "zz-" + it, unit: "u02", type: "vocab", it, en: [en], pos: "noun", gender: "m", art, indef, plural, artPl }, more);
  const box = (b) => ({ box: b, due: 0, lapses: 0, lastSeen: 0, lastWrong: 0, seenCount: 3, lastRight: 0 });
  const both = { both: true };
  const make = (item, key, b, want) => { for (let n = 0; n < 80; n++) { const ex = app.makeExercise(item, box(b), key); if (ex && ex.typeKey === key && want(ex)) return ex; } return null; };
  const asks = (label) => (ex) => ex.promptHtml.includes('<div class="hint">' + label + "</div>");
  // [noun, { drill: [label or null, { typed: right? }] }]
  const cases = [
    [noun("turista", "tourist", "il", "un", "turisti", "i", both), [["recall", null, { "il turista": 1, "la turista": 1, "lo turista": 0 }], ["article", "definite article", { il: 1, la: 1, lo: 0 }], ["article", "indefinite article", { un: 1, una: 1, uno: 0 }], ["article", "plural definite article", { i: 1, le: 0, gli: 0 }]]],
    [noun("cantante", "singer", "il", "un", "cantanti", "i", both), [["article", "plural definite article", { i: 1, le: 1, gli: 0 }]]],
    [noun("insegnante", "teacher", "l'", "un", "insegnanti", "gli", both), [["recall", null, { "l'insegnante": 1, "la insegnante": 0 }], ["article", "indefinite article", { un: 1, "un'": 1, una: 0 }], ["article", "plural definite article", { gli: 1, le: 1, i: 0 }]]],
    [noun("medico", "doctor", "il", "un", "medici", "i"), [["recall", null, { "il medico": 1, "la medico": 0 }], ["article", "definite article", { il: 1, la: 0 }]]],
    [noun("ginocchio", "knee", "il", "un", "ginocchia", "le", { plAlso: ["i ginocchi"] }), [["plural", null, { "le ginocchia": 1, "i ginocchi": 1, "i ginocchia": 0 }]]],
    [noun("braccio", "arm", "il", "un", "braccia", "le"), [["plural", null, { "le braccia": 1, "i bracci": 0 }]]],
  ];
  const c = app.content();
  for (const [item, drills] of cases) {
    c.items[item.id] = item;
    for (const [key, label, tries] of drills) {
      const ex = make(item, key, 5, x => label ? asks(label)(x) : key !== "plural" || x.toPl);
      for (const [typed, ok] of Object.entries(tries)) check(`${item.it}, ${label || key}: “${typed}” → ${ok ? "right" : "wrong"}`, !!ex && app.answer(ex, typed).ok === !!ok, ex ? show(ex.accepted) : "no exercise");
    }
    if (item.both) for (const label of ["definite article", "indefinite article", "plural definite article"]) {
      const right = { turista: ["il la", "un una", "i"], cantante: ["il la", "un una", "i le"], insegnante: ["l'", "un un'", "gli le"] }[item.it][["definite article", "indefinite article", "plural definite article"].indexOf(label)].split(" ");
      let seen = 0, twice = 0;
      for (let n = 0; n < 200; n++) { const ex = app.makeExercise(item, box(1), "article"); if (ex.typeKey !== "article" || !asks(label)(ex)) continue; seen++; if (ex.options.filter(o => right.includes(o)).length !== 1) twice++; }
      check(`${item.it}, ${label}: only one right article among the options`, seen > 10 && !twice, show({ seen, twice }));
    }
    delete c.items[item.id];
  }
  { const item = cases[0][0]; c.items[item.id] = item; const ex = make(item, "article", 5, asks("definite article")), why = ex ? app.explainFor(ex, { ok: false, given: "lo" }).why.join(" ") : ""; delete c.items[item.id];
    check("the panel says turista has one form, and gives la turista", why.includes("turista has one form for a man and a woman: for a woman, la turista."), show(why)); }
  tally(from);
}

/* ------------------------------------------------------------------ 3o. what the answer panel says about the mistake made */
{
  section("3o. The answer panel names the mistake that was made (from 9.65)");
  const from = T.total;
  const plain = (h) => String(h).replace(/<[^>]+>/g, "").replace(/&#39;/g, "'").replace(/\s+/g, " ").trim();
  const said = (ex, fb) => app.explainFor(ex, Object.assign({ ok: false }, fb)).why.map(plain);
  const s = { id: "zz-s", unit: "u02", type: "sentence", it: ["Gli orologi sono vecchi."], en: ["The watches are old."], cloze: { text: "{Gli} orologi sono vecchi.", hint: "article" }, explanation: "Because." };
  const near = { w: "I", why: "orologi takes gli." }, bank = { item: s, typeKey: "bank", mode: "bank", accepted: s.it, nearMiss: near };
  check("word order: the right words in another order are said to be right words", same(said(bank, { given: "sono vecchi Gli orologi" }), ["Right words, wrong order.", "Because."]), show(said(bank, { given: "sono vecchi Gli orologi" })));
  check("word order: the near-miss, used, is still named", same(said(bank, { given: "I orologi sono vecchi" }), ["You chose I: orologi takes gli.", "Because."]), show(said(bank, { given: "I orologi sono vecchi" })));
  check("word order: with a word left out it isn't called an order mistake", said(bank, { given: "Gli orologi vecchi" })[0] === "Near miss: orologi takes gli.", show(said(bank, { given: "Gli orologi vecchi" })));
  const t = { id: "zz-t", unit: "u02", type: "transform", it: "Il nome è lungo.", task: "Make it plural", answer: ["I nomi sono lunghi."], explanation: "Because." }, build = { item: t, typeKey: "transformBank", mode: "bank", accepted: t.answer, nearMiss: { w: "Gli", why: "nomi takes i." } };
  check("build the rewrite: the same", same(said(build, { given: "lunghi sono I nomi" }), ["Right words, wrong order.", "Because."]), show(said(build, { given: "lunghi sono I nomi" })));
  const g = { id: "zz-g", unit: "u02", type: "grid", prompt: "il or la?", notes: { la: "For a woman, la.", il: "For a man, il." } }, boxes = ["la", "il", "la", "la"].map(a => ({ accepted: [a] }));
  const grid = { item: g, typeKey: "grid", mode: "grid", boxes, lastCells: [{ ok: false, given: "il" }, { ok: true, given: "il" }, { ok: false, given: "lo" }, { ok: false, given: "il" }] };
  check("a grid: one note for three boxes, with what was typed in them, each once", same(said(grid, {}), ["la (not il, lo): For a woman, la."]), show(said(grid, {})));
  const v = { id: "zz-v", unit: "u02", type: "vocab", it: "bugia", en: ["lie"], pos: "noun", gender: "f", art: "la", indef: "una", plural: "bugie", artPl: "le" }, art = { item: v, typeKey: "article", mode: "options", answer: "la" };
  check("the article: the one chosen has its rule, before the right one's", (w => w[0] === "You chose l': l' is the singular article before a vowel, for both genders." && w[1].startsWith("la is"))(said(art, { given: "l'" })), show(said(art, { given: "l'" })));
  check("the article: one that isn't an article gets no such line", said(art, { given: "zz" })[0].startsWith("la is"), show(said(art, { given: "zz" })));
  const re = { id: "zz-r", unit: "u02", type: "reply", answer: ["Il francese è difficile."], options: ["La francese è difficile."], notes: { "La francese è difficile.": "francese is masculine here." } };
  check("a whole sentence chosen: no colon after its full stop", said({ item: re, typeKey: "reply", mode: "options" }, { given: "La francese è difficile." })[0] === "You chose La francese è difficile. francese is masculine here.", show(said({ item: re, typeKey: "reply", mode: "options" }, { given: "La francese è difficile." })));
  const well = { id: "zz-w", unit: "u03", type: "vocab", it: "bene", en: ["well"], pos: "adverb" }, bread = { id: "zz-p", unit: "u03", type: "vocab", it: "pane", en: ["bread"], pos: "noun" }, mean = (o) => ({ item: bread, typeKey: "meaning", mode: "options", optionSources: { [o]: well } });
  check("a wrong meaning: the English word chosen stands in quotation marks (“You chose well” read as praise)", said(mean("well"), { given: "well" })[0] === "You chose “well”: that is bene.", show(said(mean("well"), { given: "well" })));
  check("a wrong meaning: an Italian word chosen doesn't", said(mean("bene"), { given: "bene" })[0] === "You chose bene: it means well.", show(said(mean("bene"), { given: "bene" })));
  const so = { id: "zz-o", unit: "u02", type: "sort", prompt: "The article, or nothing?", groups: ["the article", "nothing"], rows: [{ it: "… gatti sono pigri.", group: "the article", note: "In general." }] };
  check("sort: no “not nothing” when there are only two groups", said({ item: so, typeKey: "sort", order: [0], lastSel: { 0: 1 } }, {})[0] === "… gatti sono pigri: the article. In general.", show(said({ item: so, typeKey: "sort", order: [0], lastSel: { 0: 1 } }, {})));
  tally(from);
}

/* ------------------------------------------------------------------ 3q. stare + gerund for English “-ing” about now */
function progressiveChecks() {
  section("3q. stare + gerund for English “-ing” about now (from 9.68)");
  const from = T.total;
  app.clock.t = T0; app.reset();
  const NOW = "stare + gerund stresses that it's going on now, or these days", PLAN = "For a plan, or with a day or a time,", OTHER = "stare + gerund is only for something going on right now", NO_ING = "The English here isn't am, is or are + “-ing”", WAY = "stare + gerund with venire only means on the way",
    KEEP = "This exercise is for the plain present", STATE = (v) => `${v} says how things are`;
  const sen = (en, ...it) => ({ type: "sentence", it, en: [].concat(en) }), rew = (it, task, ...answer) => ({ type: "transform", it, task, answer, en: "x" });
  const ask = (cue, reply, ...answer) => ({ type: "ask", who: "Anna", reply, replyEn: "x", cue, answer, options: [] }), say = (cue, line, lineEn, ...answer) => ({ type: "reply", who: "Anna", line, lineEn, cue, answer, options: [] });
  // Made-up items: the item, then what is typed → the start of the note of a right answer ({ ok }), of the reason it is refused, or "" for a plain refusal
  const ok = { ok: NOW }, table = [
    [sen("I'm waiting for Marco.", "Aspetto Marco."), [["Sto aspettando Marco.", ok], ["Io sto aspettando Marco", ok], ["Sto aspetando Marco.", { ok: "Check the spelling: Sto aspettando Marco. " + NOW }], ["Sta aspettando Marco.", ""], ["Sono aspettando Marco.", ""], ["Sto aspettare Marco.", ""], ["Sto aspettendo Marco.", "-are verbs have -ando in the gerund: aspettando."], ["Aspetto Marco.", { ok: "" }]]],
    [sen("I'm waiting for him.", "Lo aspetto.", "L'aspetto."), [["Lo sto aspettando.", ok], ["Sto aspettandolo.", ok], ["Sto lo aspettando.", ""], ["Sto aspettando.", ""]]],
    [sen("I wait for Marco every day.", "Aspetto Marco ogni giorno."), [["Sto aspettando Marco ogni giorno.", NO_ING]]],
    [sen("I'm leaving tomorrow.", "Parto domani."), [["Sto partendo domani.", PLAN]]],
    [sen("They're coming tomorrow.", "Vengono domani."), [["Stanno venendo domani.", PLAN]]],
    [sen("I'm leaving for Rome.", "Parto per Roma."), [["Sto partendo per Roma.", ok], ["Sto partando per Roma.", "Only -are verbs have -ando in the gerund; the others have -endo: partendo."], ["Sto partedo per Roma.", { ok: "Check the spelling" }]]],
    [sen("What are you doing?", "Cosa fai?"), [["Cosa stai facendo?", ok], ["Cosa stai facando?", "fare is irregular here: its gerund is facendo."]]],
    [sen("When are you leaving?", "Quando parti?"), [["Quando stai partendo?", PLAN]]],
    [sen("I'm sending an email.", "Invio un'email."), [["Sto inviando un'email.", ok], ["Sto invitando un'email.", ""]]],
    [sen("They're selling the house.", "Vendono la casa."), [["Stanno vendendo la casa.", ok], ["Stanno venendo la casa.", ""]]],
    [sen("I'm waiting for her.", "La aspetto."), [["Sto aspettandola.", ok], ["Sto aspettendola.", "-are verbs have -ando in the gerund: aspettando."]]],
    [sen("How long have you been studying it?", "Da quanto tempo lo studi?", "Lo studio?"), [["Da quanto tempo lo stai studiando?", ok], ["Lo sto studiando?", ok]]],
    [sen("How's your studying going?", "Come procede lo studio?"), [["Come procede lo sto studiando?", ""]]],
    [sen("The baby's asleep.", "Il bambino dorme."), [["Il bambino sta dormendo.", NO_ING]]],
    [sen("Ssh, the baby's asleep.", "Il bambino dorme.", "Zitto, il bambino sta dormendo."), [["Il bambino sta dormendo.", ""]]],
    [sen("I love travelling.", "Viaggio volentieri."), [["Sto viaggiando volentieri.", OTHER]]],
    [sen("We're cooking tonight.", "Stasera cuciniamo."), [["Stasera stiamo cucinando.", PLAN]]],
    [sen("I'm working now; I'll call you tonight.", "Adesso lavoro: ti chiamo stasera."), [["Adesso sto lavorando: ti chiamo stasera.", ok]]],
    [sen("It's going to rain.", "Piove."), [["Sta piovendo.", OTHER]]],
    [sen("I'm going to the cinema.", "Vado al cinema."), [["Sto andando al cinema.", ok]]],
    [sen("I'm staying at a hotel.", "Resto in albergo."), [["Sto restando in albergo.", STATE("restare")]]],
    [sen("I'm having a meeting.", "Ho una riunione."), [["Sto avendo una riunione.", STATE("avere")]]],
    [sen("I'm coming too.", "Vengo anch'io."), [["Sto venendo anch'io.", WAY]]],
    [sen("The train is coming.", "Arriva il treno.", "Il treno viene."), [["Sta arrivando il treno.", ok], ["Il treno sta venendo.", WAY]]],
    [sen("This film is boring.", "Questo film annoia."), [["Questo film sta annoiando.", NO_ING]]],
    [sen("I'm washing my hands.", "Mi lavo le mani."), [["Mi sto lavando le mani.", ok], ["Sto lavandomi le mani.", ok]]],
    [sen("Are you leaving? (to a friend)", "Te ne vai?"), [["Te ne stai andando?", ok], ["Stai andandotene?", ok]]],
    [sen("He isn't sleeping any more.", "Non dorme più."), [["Non sta dormendo più.", ok], ["Non sta più dormendo.", ok]]],
    [sen("I've been studying Italian for a year.", "Studio l'italiano da un anno."), [["Sto studiando l'italiano da un anno.", ok]]],
    [sen("It's raining, so I'm staying at home.", "Piove, quindi resto a casa."), [["Sta piovendo, quindi resto a casa.", ok], ["Sta piovendo, quindi sto restando a casa.", STATE("restare")]]],
    [sen("I'm looking for someone who speaks English.", "Cerco qualcuno che parli inglese."), [["Sto cercando qualcuno che parli inglese.", ok], ["Cerco qualcuno che stia parlando inglese.", ""]]],
    [sen("It's strange that Paolo isn't eating.", "È strano che Paolo non mangi."), [["È strano che Paolo non stia mangiando.", ok], ["È strano che Paolo non sta mangiando.", ""]]],
    [sen("Eat your pasta, it's getting cold!", "Mangia la pasta, che si fredda!"), [["Sta mangiando la pasta, che si fredda!", ""]]],
    [sen("I'm closing the door.", "Chiudo la porta."), [["Sto chiudendo la porta.", ok], ["Chiudo la sta portando.", ""]]],
    [sen("She's saying you're right.", "Dice che hai ragione."), [["Sta dicendo che hai ragione.", ok], ["Sta facendo che hai ragione.", ""]]],
    [ask("Ask Anna (a friend) what she's doing.", "Studio.", "Cosa fai?", "Che cosa fai?"), [["Cosa stai facendo?", ok], ["Ciao Anna, che cosa stai facendo?", ok], ["Scusi, cosa stai facendo?", "Scusi is for someone you call Lei."], ["Cosa sta facendo?", ""]]],
    [ask("Ask Anna (a friend) if she's throwing a party.", "Sì, sabato.", "Fai una festa?"), [["Stai facendo una festa?", PLAN]]],
    [say("Say you're cooking.", "Che fai?", "What are you doing?", "Cucino."), [["Sto cucinando.", ok]]],
    [say("Say for a year.", "Da quanto studi l'italiano?", "How long have you been studying Italian?", "Da un anno.", "Lo studio da un anno."), [["Lo sto studiando da un anno.", ok]]],
    [say("Say Marco is driving.", "Chi guida stasera?", "Who's driving tonight?", "Guida Marco."), [["Sta guidando Marco.", PLAN]]],
    [rew("Aspetto Marco.", "Replace Marco with a pronoun", "Lo aspetto."), [["Lo sto aspettando.", KEEP], ["Lo aspettando.", ""]]],
  ];
  const seen = { sentence: "translate", ask: "ask", reply: "reply", transform: "transform" };
  let k = 0;
  const build = (item, kind) => { app.setRandom(seeded(68)); for (let n = 0; n < 200; n++) { const ex = app.makeExercise(item, { box: 5, due: 0, lapses: 0, lastSeen: 0, lastWrong: 0, seenCount: 3, lastRight: 0 }); if (ex.typeKey === kind && ex.mode === "typed") return ex; } return null; };
  for (const [made, tries] of table) {
    const item = Object.assign({ id: "made-up-stare-" + k++, unit: "u01", explanation: "x" }, made), ex = build(item, seen[item.type]);
    content.items[item.id] = item;
    for (const [typed, want] of tries) {
      const fb = ex ? app.answer(ex, typed) : {}, note = String(fb.note || ""), right = typeof want === "object", start = right ? want.ok : want;
      check(`“${[].concat(item.type === "sentence" ? item.en : item.cue || item.task)[0]}” ${typed}: ${right ? "right" : "wrong"}${start ? ", saying why" : ""}`, !!ex && fb.ok === right && (start ? note.startsWith(start) : note === ""), show(fb.ok) + " " + note);
    }
    delete content.items[item.id];
  }
  { // a blank asks for the form itself
    const item = Object.assign({ id: "made-up-stare-blank", unit: "u01", explanation: "x" }, sen("I'm waiting for Marco.", "Aspetto Marco."), { cloze: { text: "{Aspetto} Marco.", hint: "aspettare" } }), ex = build(item, "cloze");
    content.items[item.id] = item;
    const fb = ex ? app.answer(ex, "Sto aspettando") : {};
    check("in a blank for one form, Sto aspettando is refused, saying that the plain present is asked for", !!ex && fb.ok === false && String(fb.note).startsWith(KEEP), show(fb.note));
    delete content.items[item.id];
  }
  tally(from);
}

/* ------------------------------------------------------------------ 3r. a verb's ending from another group of verbs */
function verbEndChecks() {
  section("3r. The ending of another group of verbs is a mistake, with its reason (from 9.69)");
  const from = T.total, TYPOS = { typos: true };
  const LORO = (c, e, w) => `-${c} verbs have -${e} for loro: ${w}.`, VOI = (c, e, w) => `-${c} verbs have -${e} for voi: ${w}.`, IN = (c, e, t, w) => `-${c} verbs have -${e} in the ${t}: ${w}.`, WERE = (w) => `The loro form ends in -ano in the imperfetto: ${w}.`, ODD = (v, w) => `${v} is irregular here: ${w}.`;
  // [typed, the right answer, the reason the panel gives]
  const WRONG = [
    ["Parlono italiano.", "Parlano italiano.", LORO("are", "ano", "parlano")], ["Abitono a Bologna.", "Abitano a Bologna.", LORO("are", "ano", "abitano")], ["Loro mangiono qui.", "Loro mangiano qui.", LORO("are", "ano", "mangiano")],
    ["Si alzono presto.", "Si alzano presto.", LORO("are", "ano", "alzano")], ["Mi aspettono", "Mi aspettano.", LORO("are", "ano", "aspettano")], ["M'aspettono", "M'aspettano.", LORO("are", "ano", "aspettano")],
    ["Prendano il treno.", "Prendono il treno.", LORO("ere", "ono", "prendono")], ["Partano domani.", "Partono domani.", LORO("ire", "ono", "partono")], ["Vengano anche loro.", "Vengono anche loro.", LORO("ire", "ono", "vengono")],
    ["Spero che parlano piano.", "Spero che parlino piano.", LORO("are", "ino", "parlino").replace("loro", "loro in the congiuntivo presente")], ["È meglio che vadino via.", "È meglio che vadano via.", ODD("andare", "vadano")],
    ["Parlete italiano?", "Parlate italiano?", VOI("are", "ate", "parlate")], ["Prendate il treno?", "Prendete il treno?", VOI("ere", "ete", "prendete")], ["Dormete bene?", "Dormite bene?", VOI("ire", "ite", "dormite")], ["Avate fame?", "Avete fame?", VOI("ere", "ete", "avete")],
    ["Alzetevi!", "Alzatevi!", VOI("are", "ate", "alzate")], ["Portetemi il conto.", "Portatemi il conto.", VOI("are", "ate", "portate")], ["Proponate un film?", "Proponete un film?", ODD("proporre", "proponete")],
    ["Parlevo con Anna.", "Parlavo con Anna.", IN("are", "avo", "imperfetto", "parlavo")], ["Lavorevamo insieme.", "Lavoravamo insieme.", IN("are", "avamo", "imperfetto", "lavoravamo")], ["Dormevo.", "Dormivo.", IN("ire", "ivo", "imperfetto", "dormivo")], ["Facavo colazione.", "Facevo colazione.", ODD("fare", "facevo")],
    ["Parlavono piano.", "Parlavano piano.", WERE("parlavano")], ["Erono stanchi.", "Erano stanchi.", WERE("erano")], ["C'erono tutti.", "C'erano tutti.", WERE("erano")],
    ["Parlarò con Anna.", "Parlerò con Anna.", IN("are", "erò", "futuro", "parlerò")], ["Prendirò il treno.", "Prenderò il treno.", IN("ere", "erò", "futuro", "prenderò")], ["Finerò domani.", "Finirò domani.", IN("ire", "irò", "futuro", "finirò")],
    ["Parlarei con lui.", "Parlerei con lui.", IN("are", "erei", "condizionale", "parlerei")], ["Se parlessi bene…", "Se parlassi bene…", IN("are", "assi", "congiuntivo imperfetto", "parlassi")],
  ];
  for (const settings of [{}, { accents: "strict" }]) for (const [typed, right, why] of WRONG) {
    Object.assign(app.reset().settings, settings);
    const r = app.checkAnswer(typed, [right], TYPOS);
    check(`${typed} for ${right}${settings.accents ? " (strict accents)" : ""}: a mistake, with its reason`, !r.ok && r.note === why, `checkAnswer gave ${show(r)}`);
  }
  // A slip in the stem, or in what every group has alike, is forgiven as before; and so is one in a noun, an adjective or a participle that looks like a verb's form
  for (const [typed, right] of [["Abtano a Bologna.", "Abitano a Bologna."], ["Ablitano a Bologna.", "Abitano a Bologna."], ["Ordenano una pizza.", "Ordinano una pizza."], ["Parloamo piano.", "Parliamo piano."], ["Parlerobbe con lui.", "Parlerebbe con lui."], ["Se la caveno.", "Se la cavano."],
    ["Non parliete.", "Non parliate."], ["Studio l'italiono.", "Studio l'italiano."], ["Guardo le partete.", "Guardo le partite."], ["Sono invitete.", "Sono invitate."], ["la saleva", "la saliva"], ["È leggaro.", "È leggero."], ["trattono", "trattino"], ["il passeggano", "il passeggino"]]) {
    app.reset(); const r = app.checkAnswer(typed, [right], TYPOS);
    check(`${typed} for ${right}: still a slip, forgiven`, r.ok && r.note === "Check the spelling: " + right, `checkAnswer gave ${show(r)}`);
  }
  { app.reset(); const r = app.checkAnswer("Abitono qui.", ["Vivono qui.", "Abitano qui."], TYPOS); check("the panel compares with the answer it is one letter from", !r.ok && r.closest === "Abitano qui.", show(r)); }
  { app.reset(); const r = app.checkAnswer("Parlaro con Anna.", ["Parlerò con Anna."], TYPOS); check("Parlaro for Parlerò, with the accent missing too: a mistake, with its reason", !r.ok && r.note === IN("are", "erò", "futuro", "parlerò"), show(r)); }
  { app.reset(); const r = app.checkAnswer("Perche abitono qui?", ["Perché abitano qui?"], TYPOS); check("Perche abitono qui?, with another word's accent missing: a mistake, with its reason", !r.ok && r.note === LORO("are", "ano", "abitano"), show(r)); }
  { app.reset(); const r = app.checkAnswer("Prendano il treno.", ["Prendono il treno.", "Prendano il treno."], TYPOS); check("a form that is an accepted answer is right, whatever it is one letter from", r.ok && !r.note, show(r)); }
  { app.reset(); const r = app.checkAnswer("Ciao Anna, abitono qui.", ["Abitano qui."], { typos: true, to: { type: "reply", who: "Anna", answer: ["Abitano qui."] } }); check("behind a greeting it is a mistake too, with its reason", !r.ok && r.note === LORO("are", "ano", "abitano"), show(r)); }
  { Object.assign(app.reset().settings, { typos: false }); const r = app.checkAnswer("Abitono qui.", ["Abitano qui."], TYPOS); check("with Typo tolerance off it is a mistake like any other", !r.ok, show(r)); }
  { app.reset(); const r = app.checkAnswer("the piono", ["the piano"], { english: true, typos: true }); check("the rule is for Italian: a slip in English is forgiven", r.ok, show(r)); }
  { // through answerTyped, in each kind that forgives a slip
    const item = { id: "made-up-ending", unit: "u01", type: "sentence", it: ["Abitano a Bologna."], en: ["They live in Bologna."], explanation: "x" }; content.items[item.id] = item;
    for (const kind of ["translate", "listen"]) {
      let ex = null; app.reset(); app.setListen(() => true); app.setRandom(seeded(69));
      for (let n = 0; n < 400 && !ex; n++) { const e = app.makeExercise(item, { box: 5, due: 0, lapses: 0, lastSeen: 0, lastWrong: 0, seenCount: 3, lastRight: 0 }); if (e.typeKey === kind && e.mode === "typed") ex = e; }
      const fb = ex ? app.answer(ex, "Abitono a Bologna.") : {}, slip = ex ? app.answer(ex, "Abtano a Bologna.") : {};
      app.setListen(() => false);
      check(`${kind}: Abitono is Not quite, saying why, and Abtano a slip`, !!ex && fb.ok === false && fb.note === LORO("are", "ano", "abitano") && slip.ok === true, show([!!ex, fb.ok, fb.note, slip.ok]));
    }
    delete content.items[item.id];
  }
  tally(from);
}

/* ------------------------------------------------------------------ 3s. words that mean the same; 3t. a wrong option that is typed; 3u. and 3v. the other ways of saying a sentence */
function twinChecks() {
  section("3s. Words that mean exactly the same: stasera and questa sera, qui and qua (from 9.70)");
  let from = T.total;
  const TWINS = { typos: true, twins: true };
  for (const [typed, right] of [["Usciamo questa sera?", "Usciamo stasera?"], ["Questa sera esco.", "Stasera esco."], ["Stasera esco.", "Questa sera esco."], ["Questa mattina piove.", "Stamattina piove."], ["Lavora questa notte.", "Lavora stanotte."],
    ["Sono qua.", "Sono qui."], ["Sono qui.", "Sono qua."], ["Qua dentro fa caldo.", "Qui dentro fa caldo."], ["Il museo è là.", "Il museo è lì."], ["Un caffè, per piacere.", "Un caffè, per favore."], ["Per cortesia, parli piano.", "Per favore, parli piano."],
    ["Per piacere, vieni qua questa sera.", "Per favore, vieni qui stasera."], ["Questa sera io esco.", "Stasera io esco."], ["Mi spiace, non posso.", "Mi dispiace, non posso."], ["Ti dispiace se apro?", "Ti spiace se apro?"]]) {
    app.reset(); const r = app.checkAnswer(typed, [right], TWINS);
    check(`${typed} for ${right}: right`, r.ok && !r.note, show(r));
  }
  for (const [typed, right] of [["di qua e di qui", "di qua e di là"], ["qui e là", "qua e là"], ["Vieni di qua.", "Vieni di lì."], ["Più in lì.", "Più in là."], ["Abito là.", "Abito qui."], ["Questa sera usciamo?", "Usciamo domani?"], ["la sera", "stasera"], ["Che piacere!", "Che favore!"], ["Mi piace.", "Mi spiace."], ["Mi spiace.", "Mi piace."], ["dall'acqua", "dall'acqui"]]) {
    app.reset(); const r = app.checkAnswer(typed, [right], { twins: true });
    check(`${typed} for ${right}: wrong`, !r.ok, show(r));
  }
  { app.reset(); const r = app.checkAnswer("questa sera", ["stasera"], { typos: true }); check("a blank, or a word's own card, asks for the word itself", !r.ok, show(r)); }
  { app.reset(); const r = app.checkAnswer("Loro questa sera mangiono qua.", ["Loro stasera mangiano qui."], TWINS); check("a mistake beside one keeps its reason", !r.ok && /^-are verbs have -ano for loro/.test(r.note || "") && r.closest === "Loro stasera mangiano qui.", show(r)); }
  { app.reset(); const r = app.checkAnswer("Questa sera ressto a casa.", ["Stasera resto a casa."], TWINS); check("a slip beside one is forgiven, with the spelling to check", r.ok && /^Check the spelling/.test(r.note || ""), show(r)); }
  { app.reset(); const r = app.checkAnswer("Ciao Anna, sono qua.", ["Sono qui."], { typos: true, twins: true, to: { type: "reply", who: "Anna", answer: ["Sono qui."] } }); check("behind a greeting it is right too", r.ok, show(r)); }
  { app.reset(); const r = app.checkAnswer("this evening", ["stasera"], { english: true, twins: true }); check("only in Italian", !r.ok, show(r)); }
  { // through answerTyped: every kind that asks for a whole sentence, and not a blank
    const item = { id: "made-up-twin", unit: "u01", type: "sentence", it: ["Stasera resto qui."], en: ["I'm staying here tonight."], cloze: { text: "Stasera resto {qui}.", hint: "here" }, explanation: "x" }; content.items[item.id] = item;
    for (const [kind, text, ok] of [["translate", "Questa sera resto qua.", true], ["cloze", "qua", false]]) {
      let ex = null; app.reset(); app.setRandom(seeded(70));
      for (let n = 0; n < 600 && !ex; n++) { const e = app.makeExercise(item, { box: 5, due: 0, lapses: 0, lastSeen: 0, lastWrong: 0, seenCount: 3, lastRight: 0 }); if (e.typeKey === kind && e.mode === "typed") ex = e; }
      const fb = ex ? app.answer(ex, text) : {};
      check(`${kind}: ${text} is ${ok ? "right" : "Not quite"}`, !!ex && fb.ok === ok, show([!!ex, fb.ok, fb.note]));
    }
    delete content.items[item.id];
  }

  { // the pronoun the verb shows, after the word a reply opens with, and after E in a question (from 9.70)
    const reply = (typed, right) => { app.reset(); return app.checkAnswer(typed, [right], { typos: true, pronounAny: true, twins: true }); }, ask = (typed, right) => { app.reset(); return app.checkAnswer(typed, [right], { typos: true, pronounAny: true, question: true, twins: true }); };
    for (const [typed, right] of [["Sì, noi abbiamo due figli.", "Sì, abbiamo due figli."], ["Sì, abbiamo due figli.", "Sì, noi abbiamo due figli."], ["Perché io ho fretta!", "Perché ho fretta!"], ["No, grazie, io non ho fame.", "No, grazie, non ho fame."], ["Certo, noi veniamo!", "Certo, veniamo!"]]) check(`${typed} for ${right}: right`, reply(typed, right).ok, show(reply(typed, right)));
    for (const [typed, right] of [["Sì, voi abbiamo due figli.", "Sì, abbiamo due figli."], ["No, lui non ho fame.", "No, non ho fame."], ["Sì, noi.", "Sì."]]) check(`${typed} for ${right}: wrong`, !reply(typed, right).ok, show(reply(typed, right)));
    for (const [typed, right] of [["E tu dove lavori?", "Dove lavori?"], ["E Lei che lavoro fa?", "Che lavoro fa?"], ["Lei che mestiere fa?", "Che mestiere fa?"]]) check(`${typed} for ${right}: right`, ask(typed, right).ok, show(ask(typed, right)));
    for (const [typed, right] of [["E tu dove lavorano?", "Dove lavorano?"], ["E voi che lavoro fa?", "Che lavoro fa?"]]) check(`${typed} for ${right}: wrong`, !ask(typed, right).ok, show(ask(typed, right)));
  }
  tally(from);

  section("3t. One of the item's own wrong options, typed, is never a slip (from 9.70)");
  from = T.total;
  const reply = { id: "made-up-option", unit: "u01", type: "reply", who: "Anna", line: "Vieni con noi?", lineEn: "Are you coming with us?", cue: "Say yes, you're coming too.", answer: ["Sì, vengo anch'io!"], options: ["Sì, veno anch'io!", "Sì, viene anch'io!"], notes: { "Sì, veno anch'io!": "venire takes a g: vengo.", "Sì, viene anch'io!": "viene is for he or she." }, explanation: "x" };
  const ask = { id: "made-up-option-ask", unit: "u01", type: "ask", who: "Anna", cue: "Ask Anna if she's coming.", reply: "Sì, vengo.", replyEn: "Yes, I'm coming.", answer: ["Vieni?"], options: ["Veni?", "Viene?"], notes: { "Veni?": "The stem changes: vieni.", "Viene?": "viene is for he or she." }, explanation: "x" };
  for (const [item, typed, note] of [[reply, "Sì, veno anch'io!", "venire takes a g: vengo."], [reply, "si veno anch'io", "venire takes a g: vengo."], [reply, "Ciao Anna, sì, veno anch'io!", "venire takes a g: vengo."], [ask, "Veni?", "The stem changes: vieni."]]) {
    content.items[item.id] = item; app.reset(); app.setRandom(seeded(71));
    let ex = null; for (let n = 0; n < 600 && !ex; n++) { const e = app.makeExercise(item, { box: 5, due: 0, lapses: 0, lastSeen: 0, lastWrong: 0, seenCount: 3, lastRight: 0 }); if (e.typeKey === item.type && e.mode === "typed") ex = e; }
    const fb = ex ? app.answer(ex, typed) : {}, why = ex ? String([].concat(app.explainFor(ex, fb).why || []).join(" ")) : "";
    check(`${typed}: Not quite, with the option's own note`, !!ex && fb.ok === false && why.includes("You typed") && why.includes(note), show([!!ex, fb.ok, why]));
    const other = item === ask ? "Vienni?" : "Sì, venggo anch'io!", slip = ex ? app.answer(ex, other) : {};
    check(`… and ${other}, a slip that isn't one of the options, is still forgiven`, slip.ok === true, show(slip));
    delete content.items[item.id];
  }
  { // every reply and question of the course: none of its wrong options is taken, whatever the settings forgive, but for a missing or added accent alone
    let n = 0; const bad = []; app.reset();
    for (const it of content.list) if ((it.type === "reply" || it.type === "ask") && it.options) for (const o of it.options) {
      n++; const r = app.checkAnswer(o, it.answer, { typos: true, pronounAny: true, question: it.type === "ask", to: it, now: it, twins: true, ways: it });
      if (r.ok && !/^Watch the accent/.test(r.note || "")) bad.push(`${it.id} ${o}`);
    }
    check(`none of the ${n} wrong options of the course's replies and questions is taken when typed`, n > 1500 && !bad.length, bad.slice(0, 5).join(" | "));
  }
  tally(from);

  section("3u. The two places of an unstressed pronoun: Mi può dare, Può darmi (from 9.71)");
  from = T.total;
  const say = (typed, right, more) => { app.reset(); return app.checkAnswer(typed, [].concat(right), Object.assign({ typos: true, twins: true, ways: Object.assign({ id: "made-up-ways", type: "sentence", en: ["x"] }, more) }, {})); };
  // each pair both ways: whichever of the two an item lists, the other is right
  for (const [a, b] of [["Mi può dare una mano?", "Può darmi una mano?"], ["Lo devo fare oggi.", "Devo farlo oggi."], ["Ci possiamo sedere?", "Possiamo sederci?"], ["Non la posso aprire.", "Non posso aprirla."],
    ["Me lo puoi ripetere?", "Puoi ripetermelo?"], ["Glielo devo dire.", "Devo dirglielo."], ["Ce la posso fare!", "Posso farcela!"], ["Me ne devo andare.", "Devo andarmene."], ["Se ne vuole andare.", "Vuole andarsene."], ["Ne vorrei due, ma ne posso comprare solo uno.", "Ne vorrei due, ma posso comprarne solo uno."],
    ["Lo sai fare?", "Sai farlo?"], ["Ti vado a prendere un caffè.", "Vado a prenderti un caffè."], ["Quando mi vieni a trovare?", "Quando vieni a trovarmi?"], ["Lo comincio a capire.", "Comincio a capirlo."], ["Lo comincio ad amare.", "Comincio ad amarlo."], ["Lo finisco di leggere stasera.", "Finisco di leggerlo stasera."], ["Me ne sto per andare.", "Sto per andarmene."],
    ["Mi vuoi venire a trovare?", "Vuoi venire a trovarmi?"], ["Vuoi venirmi a trovare?", "Vuoi venire a trovarmi?"], ["Non lo posso più mangiare.", "Non posso più mangiarlo."], ["Lo devo proporre al capo.", "Devo proporlo al capo."], ["Lo devo tradurre oggi.", "Devo tradurlo oggi."], ["La devo incontrare domani.", "Devo incontrarla domani."], ["La devo far riparare.", "Devo farla riparare."],
    ["Ti posso offrire un caffè, Anna?", "Posso offrirti un caffè, Anna?"], ["Scusi, professore, Le vorrei fare una domanda.", "Scusi, professore, vorrei farLe una domanda."]]) for (const [typed, right] of [[a, b], [b, a]]) {
    const res = say(typed, right); check(`${typed} for ${right}: right`, res.ok && !res.note, show(res));
  }
  { const res = say("Si vuole sedere, signora?", "Vuole sedersi, signora?"); check("si may go in front (Si vuole sedere?), but one in front, which mostly means one, isn't moved", res.ok, show(res)); }
  for (const [typed, right, why] of [["Non la riesco ad aprire.", "Non riesco ad aprirla.", ""], ["Lo provo a fare.", "Provo a farlo.", ""], ["Può entrarsi?", "Si può entrare?", ""], ["Può pagarsi con la carta?", "Si può pagare con la carta?", ""], ["Si può dare che venga.", "Può darsi che venga.", ""], ["Vado a mangiarci spesso.", "Ci vado a mangiare spesso.", ""],
    ["Mi vieni a trovare!", "Vieni a trovarmi!", ""], ["Ci può andarsi a piedi?", "Ci si può andare a piedi?", ""], ["Può darti una mano?", "Mi può dare una mano?", ""], ["Può dare una mano?", "Mi può dare una mano?", ""], ["Mi piace farlo.", "Mi piace fare.", ""],
    ["Mi può darmi una mano?", "Mi può dare una mano?", "The pronoun has two possible places, but only one at a time: before può, or on the end of dare (darmi)."], ["Mi può darmi una mano?", "Può darmi una mano?", "The pronoun has two possible places, but only one at a time: before può, or on the end of dare (darmi)."],
    ["Posso lo aprire?", "Posso aprirlo?", "The pronoun never stands between the two verbs: it goes before posso, or on the end of aprire (aprirlo)."], ["Può me lo dare?", "Me lo può dare?", "The pronoun never stands between the two verbs: it goes before può, or on the end of dare (darmelo)."]]) {
    const res = say(typed, right); check(`${typed} for ${right}: wrong${why ? ", with its reason" : ""}`, !res.ok && (res.note || "") === why, show(res));
  }
  { const res = say("Può darmi la valiggia?", "Mi può dare la valigia?"); check("a slip beside it is forgiven, with the spelling to check", res.ok && res.note === "Check the spelling: Può darmi la valigia?", show(res)); }
  { const res = say("Può darmi una mano questa sera, per piacere?", "Mi può dare una mano stasera, per favore?"); check("beside words that mean the same it is right too", res.ok, show(res)); }
  { const res = say("Può darmi un mano?", "Mi può dare una mano?"); check("a wrong answer is compared with the version nearest to it", !res.ok && res.closest === "Può darmi una mano?", show(res)); }
  // through answerTyped: the kinds that ask for a sentence of the learner's own; not a blank, a rewrite or a word to add, which may ask for the place itself
  const WAYS = [["translate", { type: "sentence", it: ["Mi può dare una mano domani?"], en: ["Can you give me a hand tomorrow? (formal)"], cloze: { text: "{Mi può dare} una mano domani?", hint: "potere, Lei" } }, "Può darmi una mano domani?", true], ["cloze", null, "Può darmi", false],
    ["reply", { type: "reply", who: "Anna", line: "Quando lo fai?", lineEn: "When are you doing it?", cue: "Say you have to do it today.", answer: ["Devo farlo oggi."], options: ["Devo lo fare oggi.", "Devo farla oggi."], notes: {} }, "Ciao Anna, lo devo fare oggi.", true],
    ["ask", { type: "ask", who: "Il signore", cue: "Ask the man (formally) to give you a hand.", reply: "Certo!", replyEn: "Of course!", answer: ["Mi può dare una mano?"], options: ["Mi può darmi una mano?", "Può mi dare una mano?"], notes: {} }, "Scusi, può darmi una mano?", true],
    ["transform", { type: "transform", it: "Voglio comprarlo.", task: "Put the pronoun before the verb", answer: ["Lo voglio comprare."], en: "I want to buy it." }, "Voglio comprarlo.", false],
    ["place", { type: "place", word: "lo", add: "it", it: "Voglio comprare domani.", answer: ["Lo voglio comprare domani."], also: [], en: "I want to buy it tomorrow.", notes: { "*": "x" } }, "Voglio comprarlo domani.", false]];
  const typedOnce = (kind, item, text) => {
    content.items[item.id] = item; app.reset(); app.setRandom(seeded(72));
    let ex = null; for (let n = 0; n < 900 && !ex; n++) { const e = app.makeExercise(item, { box: 5, due: 0, lapses: 0, lastSeen: 0, lastWrong: 0, seenCount: 3, lastRight: 0 }); if (e.typeKey === kind && e.mode === "typed") ex = e; }
    const fb = ex ? app.answer(ex, text) : {}; delete content.items[item.id]; return [!!ex, fb];
  };
  let last = null;
  for (const [kind, made, text, ok] of WAYS) {
    last = made ? Object.assign({ id: "made-up-ways-" + kind, unit: "u01", explanation: "x" }, made) : last;
    const [built, fb] = typedOnce(kind, last, text); check(`${kind}: ${text} is ${ok ? "right" : "Not quite"}`, built && fb.ok === ok, show([built, fb.ok, fb.note]));
  }
  tally(from);

  section("3v. A me piace la pizza and La pizza mi piace for Mi piace la pizza (from 9.71)");
  from = T.total;
  const STRESS = (long, short) => `${long} stresses the person; ${short} is the plain way to say it.`;
  for (const [typed, right, note, more] of [["A me piace la pizza.", "Mi piace la pizza.", STRESS("a me", "mi")], ["La pizza mi piace.", "Mi piace la pizza.", ""], ["A me piacciono i gatti.", "Mi piacciono i gatti.", STRESS("a me", "mi")], ["I gatti mi piacciono.", "Mi piacciono i gatti.", ""],
    ["A noi non piace il freddo.", "Non ci piace il freddo.", STRESS("a noi", "ci")], ["Il freddo non ci piace.", "Non ci piace il freddo.", ""], ["A te piace Roma?", "Ti piace Roma?", STRESS("a te", "ti")], ["Roma ti piace?", "Ti piace Roma?", ""], ["Viaggiare mi piace molto.", "Mi piace molto viaggiare.", ""],
    ["Sì, a me piace molto.", "Sì, mi piace molto.", STRESS("a me", "mi")], ["È bello, ma a me sembra caro.", "È bello, ma mi sembra caro.", STRESS("a me", "mi")], ["Il film mi è piaciuto.", "Mi è piaciuto il film.", ""], ["A voi è piaciuto il film?", "Vi è piaciuto il film?", STRESS("a voi", "vi")],
    ["A me mancano i miei amici.", "Mi mancano i miei amici.", STRESS("a me", "mi")], ["I miei amici mi mancano.", "Mi mancano i miei amici.", ""], ["A me serve un caffè.", "Mi serve un caffè.", STRESS("a me", "mi")], ["La politica non mi interessa.", "Non mi interessa la politica.", ""], ["La musica anni '80 mi piace.", "Mi piace la musica anni '80.", ""],
    ["A lui piace la musica.", "Gli piace la musica.", STRESS("a lui", "gli"), { en: ["He likes music."] }], ["A loro piace la musica.", "Gli piace la musica.", STRESS("a loro", "gli"), { en: ["They like music."] }], ["A lei piacciono i gatti.", "Le piacciono i gatti.", STRESS("a lei", "le"), { en: ["She likes cats."] }], ["Signora, a Lei piace il vino?", "Signora, Le piace il vino?", STRESS("a Lei", "Le"), { en: ["Do you like wine, madam?"] }]]) {
    const res = say(typed, right, more); check(`${typed} for ${right}: right${note ? ", with a note" : ""}`, res.ok && (res.note || "") === note, show(res));
  }
  const TWICE = (long, short, whom) => `${long} and ${short} both mean to ${whom}: people often say both, but in writing use one of them.`;
  for (const [typed, right, why, more] of [["A me mi piace la pizza.", "Mi piace la pizza.", TWICE("a me", "mi", "me")], ["A noi non ci piace il freddo.", "Non ci piace il freddo.", TWICE("a noi", "ci", "us")], ["Me piace la pizza.", "Mi piace la pizza.", ""], ["Io piace la pizza.", "Mi piace la pizza.", ""], ["A me piace i gatti.", "Mi piacciono i gatti.", ""], ["I gatti mi piace.", "Mi piacciono i gatti.", ""],
    ["A te piace la pizza.", "Mi piace la pizza.", ""], ["A lei piace la musica.", "Gli piace la musica.", "", { en: ["He likes music."] }], ["A loro piace la musica.", "Gli piace la musica.", "", { en: ["He likes music."] }], ["A me dispiace, non posso.", "Mi dispiace, non posso.", ""], ["Un'idea buona mi sembra.", "Mi sembra un'idea buona.", ""], ["A noi mancherebbe!", "Ci mancherebbe!", ""], ["Una penna mi serve.", "Mi serve una penna.", ""], ["La pizza mi piace che fai.", "Mi piace la pizza che fai.", ""]]) {
    const res = say(typed, right, more); check(`${typed} for ${right}: wrong${why ? ", with its reason" : ""}`, !res.ok && (res.note || "") === why, show(res));
  }
  // the right answer a wrong one is shown: the learner's own way of saying it put right, never a me to someone who didn't type it
  for (const [typed, right, shown] of [["Sì, la cena mi è piaciuta molto.", "Sì, mi è piaciuta molto.", "Sì, mi è piaciuta molto."], ["Ti è piaciuto la pizza?", "Ti è piaciuta la pizza?", "Ti è piaciuta la pizza?"], ["A me piacciono la pizza.", "Mi piace la pizza.", "A me piace la pizza."], ["Può darmi una mani domani?", "Mi può dare una mano domani?", "Può darmi una mano domani?"]]) {
    const res = say(typed, right); check(`${typed} for ${right}: wrong, and “${shown}” is the answer shown`, !res.ok && res.closest === shown, show(res));
  }
  { // word order: what is liked may come first there too, from the same tiles
    const item = { id: "made-up-liked", unit: "u01", type: "sentence", it: ["Mi piace la musica italiana."], en: ["I like Italian music."], cloze: { text: "Mi {piace} la musica italiana.", hint: "piacere" }, explanation: "x" }; content.items[item.id] = item; app.reset(); app.setRandom(seeded(73));
    let ex = null; for (let n = 0; n < 600 && !ex; n++) { const e = app.makeExercise(item, { box: 1, due: 0, lapses: 0, lastSeen: 0, lastWrong: 0, seenCount: 3, lastRight: 0 }); if (e.typeKey === "bank") ex = e; }
    check("word order takes La musica italiana mi piace as well as Mi piace la musica italiana", !!ex && ["la musica italiana mi piace", "mi piace la musica italiana"].every(x => ex.targetSeqs.some(q => q.join(" ") === x)), ex && show(ex.targetSeqs));
    delete content.items[item.id];
  }
  tally(from);
}

/* ------------------------------------------------------------------ 3w. numbers */
{
  section("3w. Numbers in figures and in words, and Tu a che piano abiti? (from 9.76)");
  const from = T.total;
  const typedAs = (item, kind, want, box = 3) => { // the exercise of this kind, typed, built from a made-up item
    content.items[item.id] = item; app.reset(); app.setRandom(seeded(76));
    let ex = null; for (let n = 0; n < 900 && !ex; n++) { const e = app.makeExercise(item, { box, due: 0, lapses: 0, lastSeen: 0, lastWrong: 0, seenCount: 3, lastRight: 0 }); if (e.typeKey === kind && e.mode === "typed" && (!want || want(e))) ex = e; }
    return ex;
  };
  const num = (value, it, alt) => ({ id: "made-up-number", unit: "u07", type: "number", value, it, alt });
  // the word shown, the figures typed: with no mark, or a point, a space or a comma between the thousands, and nowhere else
  for (const [value, it, right, wrong, shown] of [
    [28, "ventotto", ["28"], ["82", "2.8", "ventotto"], "28"], [750, "settecentocinquanta", ["750"], ["7.50", "75"], "750"],
    [1500, "millecinquecento", ["1500", "1.500", "1 500", "1,500"], ["1,5", "15.00", "150.0", "15000"], "1500"], [10000, "diecimila", ["10000", "10.000", "10 000", "10,000"], ["1.000", "100.00", "10mila"], "10.000"],
    [1000000, "un milione", ["1000000", "1.000.000", "1 000 000", "1,000,000"], ["100.000", "1.00.000", "1.000", "10.000.000"], "1.000.000"], [1000000000, "un miliardo", ["1000000000", "1.000.000.000"], ["1.000.000"], "1.000.000.000"]]) {
    const item = num(value, it), ex = typedAs(item, "number", e => e.english);
    check(`${it}: the figures are corrected as ${shown}, and its prompt in words shows them so`, !!ex && ex.shownAnswer === shown && (typedAs(item, "number", e => !e.english) || { promptHtml: "" }).promptHtml.includes(">" + shown + "<"), ex && show([ex.shownAnswer]));
    for (const t of right) check(`${it}: ${t} is right`, app.answer(ex, t).ok, t);
    for (const t of wrong) check(`${it}: ${t} is Not quite`, !app.answer(ex, t).ok, t);
  }
  // what the panel says of a number's word: it names the word, never a mix of figures and letters (10mila), and never another one
  for (const [value, word, says] of [[15, "quindici", "11 to 16 put the unit first, then -dici: quin- (cinque) + -dici = quindici."], [13, "tredici", "11 to 16 put the unit first, then -dici: tre + -dici = tredici."], [28, "ventotto", "The tens word drops its last vowel before uno and otto: venti + otto = ventotto."],
    [100, "cento", "cento needs no word for “one” in front of it, and it never changes (duecento, novecento)."], [1000, "mille", "mille needs no word for “one” in front of it; after another number it becomes -mila (duemila)."],
    [10000, "diecimila", "After another number, mille becomes -mila: dieci + -mila = diecimila."], [300000, "trecentomila", "After another number, mille becomes -mila: trecento + -mila = trecentomila."],
    [1861, "milleottocentosessantuno", "mille needs no word for “one” in front of it; after another number it becomes -mila (duemila). The rest is attached, with no “and”: mille + ottocentosessantuno, all one word."],
    [2000000, "due milioni", "milione (plural milioni) is a noun: it needs un, due… in front of it, and di before another noun (un milione di euro)."], [1000000000, "un miliardo", "miliardo (plural miliardi) is a noun: it needs un, due… in front of it, and di before another noun (un miliardo di euro)."]])
    check(`the panel on ${word}`, !!app.numberWhy && app.numberWhy(value, word).join(" ") === says, app.numberWhy && app.numberWhy(value, word).join(" "));
  // any number below a million as one word, against words written by hand
  for (const [n, w] of [[0, "zero"], [1, "uno"], [23, "ventitré"], [68, "sessantotto"], [100, "cento"], [101, "centouno"], [180, "centottanta"], [208, "duecentootto"], [389, "trecentottantanove"], [999, "novecentonovantanove"], [1001, "milleuno"], [1999, "millenovecentonovantanove"], [2026, "duemilaventisei"], [30000, "trentamila"], [100000, "centomila"], [345678, "trecentoquarantacinquemilaseicentosettantotto"]])
    check(`${n} in words: ${w}`, !!app.numberWords && app.numberWords(n) === w, app.numberWords && app.numberWords(n));
  // figures where the item wants the word: still wrong, and the panel says that this alone is the matter
  const HERE = (...pairs) => `Write the number in words here: ${pairs.join(", ")}.`;
  const SENT = (it, en, cloze) => ({ id: "made-up-figures", unit: "u07", type: "sentence", it: [].concat(it), en: [en], cloze: { text: cloze, hint: "x" }, explanation: "x" });
  for (const [item, kind, typed, ok, note] of [
    [SENT("Ho ventotto anni.", "I am twenty-eight.", "Ho {ventotto} anni."), "translate", "Ho 28 anni.", false, HERE("28 is ventotto")], [SENT("Ho ventotto anni.", "I am twenty-eight.", "Ho {ventotto} anni."), "cloze", "28", false, HERE("28 is ventotto")],
    [SENT("Ho ventotto anni.", "I am twenty-eight.", "Ho {ventotto} anni."), "translate", "Ho 29 anni.", false, ""], [SENT("Ho ventun anni.", "I am twenty-one.", "Ho {ventun} anni."), "translate", "Ho 21 anni.", false, HERE("21 is ventun")], [SENT("Ho trent'anni.", "I am thirty.", "Ho {trent'}anni."), "translate", "Ho 30 anni.", false, HERE("30 is trent'")],
    [SENT("Vorrei un caffè.", "I'd like a coffee.", "Vorrei {un} caffè."), "translate", "Vorrei 1 caffè.", false, HERE("1 is un")], [SENT("Il computer costa duemila euro.", "The computer costs two thousand euros.", "Il computer costa {duemila} euro."), "translate", "Il computer costa 2.000 euro.", false, HERE("2.000 is duemila")],
    [SENT("Il computer costa duemila euro.", "The computer costs two thousand euros.", "Il computer costa {duemila} euro."), "translate", "Il computer costa 200 euro.", false, ""], [SENT("Costa nove euro e novanta.", "It costs €9.90.", "Costa nove euro e {novanta}."), "translate", "Costa 9,90 euro.", false, ""],
    [SENT(["Il mio compleanno è il due giugno.", "Il mio compleanno è il 2 giugno."], "My birthday is on the second of June.", "Il mio compleanno è il {due} giugno."), "translate", "Il mio compleanno è il 2 giugno.", true, ""],
    [SENT("Abito al quarto piano.", "I live on the fourth floor.", "Abito al {quarto} piano."), "translate", "Abito al 4º piano.", false, ""],
    [SENT("Fa quattro virgola cinque.", "It's four point five.", "Fa {quattro} virgola cinque."), "translate", "Fa 4,5.", false, HERE("4,5 is quattro virgola cinque")], [SENT("Fa quattro virgola cinque.", "It's four point five.", "Fa {quattro} virgola cinque."), "translate", "Fa 4,6.", false, ""],
    [SENT("Fa due virgola zero cinque.", "It's two point oh five.", "Fa {due} virgola zero cinque."), "translate", "Fa 2,05.", false, HERE("2,05 is due virgola zero cinque")],
    [SENT("Ho quarant'anni.", "I'm forty.", "Ho {quarant'|quaranta }anni."), "translate", "Ho quaranta anni.", true, ""], [SENT("Ho quarant'anni.", "I'm forty.", "Ho {quarant'|quaranta }anni."), "translate", "Ho quarant'anni.", true, ""]]) {
    const ex = typedAs(item, kind), fb = ex ? app.answer(ex, typed) : {}; check(`${kind}: ${typed} for ${item.it[0]}: ${ok ? "right" : note ? "wrong, for its figures alone" : "wrong, with nothing said of figures"}`, !!ex && fb.ok === ok && (fb.note || "") === note, show([!!ex, fb.ok, fb.note]));
  }
  // and the answer shown beside it is the same sentence in words, not a shorter one that happens to be nearer
  { const ex = typedAs(SENT(["Ventotto anni.", "Ho ventotto anni."], "I am twenty-eight.", "Ho {ventotto} anni."), "translate"), fb = ex ? app.answer(ex, "Ho 28 anni.") : {};
    check("Ho 28 anni.: the panel shows Ho ventotto anni., not the shorter Ventotto anni.", !!ex && fb.ok === false && fb.closest === "Ho ventotto anni.", show([!!ex, fb.ok, fb.closest])); }
  // words never get a correction in figures, which would hide the word being taught: Oggi è il uno maggio was shown il 1º maggio
  for (const [typed, list, model] of [["Oggi è il uno maggio.", ["Oggi è il primo maggio.", "Oggi è il 1º maggio."], "Oggi è il primo maggio."], ["Oggi è il 2º maggio.", ["Oggi è il primo maggio.", "Oggi è il 1º maggio."], "Oggi è il 1º maggio."],
    ["Aspetto il bus da dici minuti.", ["Aspetto l'autobus da dieci minuti.", "Aspetto il bus da 10 minuti.", "Aspetto il bus da dieci minuti."], "Aspetto il bus da dieci minuti."]]) {
    const r = app.checkAnswer(typed, list, {}); check(`the answer shown for ${typed}: ${model}`, r.ok === false && r.closest === model, r.closest);
  }
  check("the panel on milleuno leaves room for mille e uno", !!app.numberWhy && / usually one word\.$/.test(app.numberWhy(1001, "milleuno").join(" ")) && / with no “and”: mille \+ due, all one word\.$/.test(app.numberWhy(1002, "milledue").join(" ")), app.numberWhy && app.numberWhy(1001, "milleuno").join(" "));
  // a subject pronoun beside a question whose question word has a noun after it, and never one of another person
  const ASK = (a, cue) => ({ id: "made-up-ask", unit: "u07", type: "ask", who: "Luca", cue, reply: "x", replyEn: "x", answer: [a], options: ["y", "z"], notes: {}, explanation: "x" });
  for (const [answer, typed, ok] of [["A che piano abiti?", "Tu a che piano abiti?", true], ["A che piano abiti?", "A che piano abiti tu?", true], ["A che piano abiti?", "Lui a che piano abiti?", false], ["A che piano abiti?", "Lei a che piano abiti?", false], ["Che voto hai preso?", "Tu che voto hai preso?", true], ["Che voto hai preso?", "Io che voto hai preso?", false],
    ["Quanti fratelli hai?", "E tu quanti fratelli hai?", true], ["Quanti fratelli ha, signora?", "Lei quanti fratelli ha, signora?", true], ["Che numero di scarpe porta?", "Lei che numero di scarpe porta?", true], ["Che numero di scarpe porta?", "Tu che numero di scarpe porta?", false], ["In che anno è nato, signor Neri?", "Lei in che anno è nato, signor Neri?", true],
    ["Dove lavori?", "Tu dove lavori?", true], ["Dove lavori?", "Lei dove lavori?", false], ["Dove lavori?", "Dove lavori lei?", false], ["Quando torni a casa?", "Lei quando torni a casa?", false], ["Dove lavora?", "Lei dove lavora?", true], ["Dove lavorate?", "Voi dove lavorate?", true], ["Dove andiamo?", "Noi dove andiamo?", true]]) {
    const ex = typedAs(ASK(answer, "Ask."), "ask"), fb = ex ? app.answer(ex, typed) : {}; check(`${typed} for ${answer}: ${ok ? "right" : "Not quite"}`, !!ex && fb.ok === ok, show([!!ex, fb.ok, fb.note]));
  }
  for (const id of ["made-up-number", "made-up-figures", "made-up-ask"]) delete content.items[id];
  tally(from);
}

/* ------------------------------------------------------------------ 3p. the spelling of c and g; three other right answers */
{
  section("3p. An h or an i missing or added after c or g is a mistake; three other right answers (from 9.66)");
  const from = T.total, TYPOS = { typos: true };
  const HARD = (w, c, v) => `${w} has an h after the ${c}: without it, ${c} before ${v} has the soft sound.`, SOFT = (w, c, v) => `${w} has no h after the ${c}: with one, ${c} before ${v} has the hard sound.`;
  // [typed, the right answer, the reason the panel gives]
  const WRONG = [
    ["I medichi sono bravi.", "I medici sono bravi.", SOFT("medici", "c", "i")], ["gli amichi", "gli amici", SOFT("amici", "c", "i")], ["gli psicologhi", "gli psicologi", SOFT("psicologi", "g", "i")],
    ["I lagi sono grandi", "I laghi sono grandi.", HARD("laghi", "g", "i")], ["Sono stanci.", "Sono stanchi.", HARD("stanchi", "c", "i")], ["ciesa", "chiesa", HARD("chiesa", "c", "i")],
    ["percé", "perché", HARD("perché", "c", "e")], ["pagerò io", "pagherò io", HARD("pagherò", "g", "e")], ["parceggio", "parcheggio", HARD("parcheggio", "c", "e")], ["giaccio", "ghiaccio", HARD("ghiaccio", "g", "i")],
    ["Le faccie sono rosse", "Le facce sono rosse.", "facce has no i before the e: c is already soft before e."], ["le spiaggie", "le spiagge", "spiagge has no i before the e: g is already soft before e."],
    ["Mangierò la pizza.", "Mangerò la pizza.", "Mangerò has no i before the e: g is already soft before e."],
    ["la scenza", "la scienza", "scienza is written with an i before the e."],
    ["buongorno", "buongiorno", "buongiorno has an i after the g: without it, g before o has the hard sound."], ["la camica", "la camicia", null], ["mangamo", "mangiamo", "mangiamo has an i after the g: without it, g before a has the hard sound."],
    ["la bancha", "la banca", "banca has no h after the c: c is already hard before a."], ["l'amicho", "l'amico", "l'amico has no h after the c: c is already hard before o."],
    ["la musicia", "la musica", "musica has no i after the c: with one, c before a has the soft sound."],
  ];
  for (const settings of [{}, { accents: "strict" }]) for (const [typed, right, why] of WRONG) {
    Object.assign(app.reset().settings, settings);
    const r = app.checkAnswer(typed, [right], TYPOS);
    check(`${typed} for ${right}${settings.accents ? " (strict accents)" : ""}: a mistake${why ? ", with its reason" : ""}`, !r.ok && (why === null || settings.accents || r.note === why), `checkAnswer gave ${show(r)}`);
  }
  // Other slips are forgiven as before, and so is one in a name
  for (const [typed, right] of [["I medicci sono bravi.", "I medici sono bravi."], ["chisa", "chiesa"], ["ghiacio", "ghiaccio"], ["cioccolatto", "cioccolato"], ["camicia bianga", "camicia bianca"], ["Le vecche case", "Le vecchie case"], ["Giorgio e Gulia", "Giorgio e Giulia"]]) {
    app.reset(); const r = app.checkAnswer(typed, [right], TYPOS);
    check(`${typed} for ${right}: still a slip, forgiven`, r.ok && r.note === "Check the spelling: " + right, `checkAnswer gave ${show(r)}`);
  }
  { app.reset(); const r = app.checkAnswer("le bancha", ["la banca", "le banche"], TYPOS); check("le bancha for la banca or le banche: right for neither", !r.ok, show(r)); }
  { app.reset(); const r = app.checkAnswer("yogurt", ["yoghurt"], { english: true, typos: true }); check("the rule is for Italian: yogurt for yoghurt gets no such reason", !/after the g/.test(r.note || ""), show(r)); }
  { Object.assign(app.reset().settings, { typos: false }); const r = app.checkAnswer("medichi", ["medici"], TYPOS); check("with Typo tolerance off it is a mistake like any other", !r.ok, show(r)); }
  { app.reset(); const r = app.checkAnswer("Buongiorno Anna, i medichi", ["I medici."], { typos: true, to: { type: "reply", who: "Anna", answer: ["I medici."] } }); check("behind a greeting it is a mistake too", !r.ok, show(r)); }
  // The plurals dictionaries spell two ways: the less usual one is right, everywhere, with the usual one named
  for (const [typed, right, usual] of [["Le valige sono pronte.", "Le valigie sono pronte.", "valigie"], ["Ciliege", "ciliegie", "ciliegie"], ["le giacche grige", "le giacche grigie", "grigie"], ["le provincie", "le province", "province"], ["Il dieci percento.", "Il dieci per cento.", "per cento"]]) {
    app.reset(); const r = app.checkAnswer(typed, [right], {});
    check(`${typed} for ${right}: right, usually spelt ${usual}`, r.ok && r.note === `Usually spelt ${usual}.`, show(r));
  }
  { app.reset(); const r = app.checkAnswer("le camice", ["le camicie"], TYPOS); check("le camice isn't one of them: camicie keeps its i", !r.ok, show(r)); }
  // Three other right answers, then the button. The one given, or shown after a mistake, isn't among them.
  const it = { id: "zz-re", unit: "u02", type: "reply", line: "?", answer: ["È bella.", "È molto bella.", "Bella.", "La casa è bella.", "La casa nuova è bella e grande.", "È bella la casa."], explanation: "Because." };
  const plain = (h) => String(h).replace(/<button.*/, "").replace(/<span id="moreRight"[^>]*hidden>.*/, "").replace(/<[^>]+>/g, "").trim(), rest = (h) => ((String(h).match(/hidden> · (.*?)<\/span>/) || [])[1] || "").split(" · ").filter(Boolean);
  const facts = (item, fb) => app.explainFor({ item, typeKey: item.type, mode: "typed", accepted: item.answer, correct: item.answer[0] }, fb).facts || "";
  const list = (h) => plain(h).replace(/^Also right: /, "").split(" · ");
  const ok = facts(it, { ok: true, given: "La casa è bella" }), bad = facts(it, { ok: false, given: "Bello", closest: "Bella." });
  check("after a right answer: three others, the item's main answer first, and a button for the other two", list(ok).length === 3 && list(ok)[0] === "È bella." && / data-act="moreRight">and 2 more</.test(ok) && rest(ok).length === 2, ok);
  check("… the one given isn't listed", !list(ok).concat(rest(ok)).includes("La casa è bella."), ok);
  check("… and every other answer is there, once", same(list(ok).concat(rest(ok)).sort(), it.answer.filter(a => a !== "La casa è bella.").sort()), ok);
  check("after a wrong answer: the one shown isn't listed", list(bad).length === 3 && !list(bad).concat(rest(bad)).includes("Bella.") && rest(bad).length === 2, bad);
  check("once opened, all of them stay, with no button", ((h) => !/<button/.test(h) && !/hidden/.test(h) && plain(h).split(" · ").length === 5)(facts(it, { ok: true, given: "La casa è bella", more: true })));
  const few = Object.assign({}, it, { answer: it.answer.slice(0, 4) }), one = Object.assign({}, it, { answer: it.answer.slice(0, 1) });
  check("three others or fewer: no button", ((h) => list(h).length === 3 && !/<button/.test(h))(facts(few, { ok: true, given: "Bella" })), facts(few, { ok: true, given: "Bella" }));
  check("one answer only: no such line", facts(one, { ok: true, given: "È bella" }) === "", facts(one, { ok: true, given: "È bella" }));
  tally(from);
}

/* ------------------------------------------------------------------ 3c. the conjugation drill's explanation of a compound tense */
// Written out by hand: the tables as the compound tenses unit holds them, and the words the explanation must have.
function compoundChecks() {
  section("3c. The conjugation drill's explanation of a compound tense (verbWhy)");
  const from = T.total;
  if (!app.verbWhy) { check("the app has verbWhy", false); return; }
  const A = {
    trapassato_prossimo: { a: ["avevo", "avevi", "aveva", "avevamo", "avevate", "avevano"], e: ["ero", "eri", "era", "eravamo", "eravate", "erano"] },
    futuro_anteriore: { a: ["avrò", "avrai", "avrà", "avremo", "avrete", "avranno"], e: ["sarò", "sarai", "sarà", "saremo", "sarete", "saranno"] },
    condizionale_passato: { a: ["avrei", "avresti", "avrebbe", "avremmo", "avreste", "avrebbero"], e: ["sarei", "saresti", "sarebbe", "saremmo", "sareste", "sarebbero"] },
    passato_prossimo: { a: ["ho", "hai", "ha", "abbiamo", "avete", "hanno"], e: ["sono", "sei", "è", "siamo", "siete", "sono"] },
  };
  const PRON = ["mi", "ti", "si", "ci", "vi", "si"];
  const table = (tense, aux, pp, refl) => A[tense][aux].map((a, p) => (refl ? PRON[p] + " " : "") + a + " " + (aux === "a" ? pp : pp.slice(0, -1) + (p < 3 ? "o/a" : "i/e")));
  const USE = { trapassato_prossimo: "had already happened before another past moment", futuro_anteriore: "a guess about the past", condizionale_passato: "what would have happened" };
  const CASES = [ // [infinitive, group, participle, auxiliary, tense, person, what the explanation must say]
    ["andare", "irregular", "andato", "e", "condizionale_passato", 0, ["Condizionale passato = conditional of essere (sarei, io)", "Regular participle: andare → andato", "the participle agrees with the subject"]],
    ["fare", "irregular", "fatto", "a", "condizionale_passato", 2, ["Condizionale passato = conditional of avere (avrebbe, lui/lei)", "fare has an irregular participle: fatto", "the participle does not change"]],
    ["arrivare", "-are", "arrivato", "e", "futuro_anteriore", 3, ["Futuro anteriore = future of essere (saremo, noi)", "Regular participle: arrivare → arrivato", "the participle agrees with the subject"]],
    ["finire", "-ire (-isc-)", "finito", "a", "futuro_anteriore", 0, ["Futuro anteriore = future of avere (avrò, io)", "Regular participle: finire → finito", "the participle does not change"]],
    ["vedere", "-ere", "visto", "a", "trapassato_prossimo", 5, ["Trapassato prossimo = imperfetto of avere (avevano, loro)", "vedere has an irregular participle: visto", "the participle does not change"]],
    ["uscire", "irregular", "uscito", "e", "trapassato_prossimo", 4, ["Trapassato prossimo = imperfetto of essere (eravate, voi)", "the participle agrees with the subject"]],
    ["alzarsi", "reflexive", "alzato", "e", "condizionale_passato", 0, ["alzarsi is reflexive", "the pronoun mi (matching io)", "reflexive verbs always take essere", "Condizionale passato = conditional of essere (sarei, io)", "Regular participle: alzare → alzato"]],
    ["divertirsi", "reflexive", "divertito", "e", "futuro_anteriore", 1, ["divertirsi is reflexive", "the pronoun ti (matching tu)", "Futuro anteriore = future of essere (sarai, tu)"]],
    ["accorgersi", "reflexive", "accorto", "e", "trapassato_prossimo", 3, ["accorgersi is reflexive", "the pronoun ci (matching noi)", "Trapassato prossimo = imperfetto of essere (eravamo, noi)", "accorgere has an irregular participle: accorto"]],
    ["parlare", "-are", "parlato", "a", "passato_prossimo", 0, ["Passato prossimo = present of avere (ho, io)", "Regular participle: parlare → parlato"]],
  ];
  for (const [it, group, pp, aux, tense, p, must] of CASES) {
    const item = { it, group, forms: { [tense]: table(tense, aux, pp, /si$/.test(it)) } };
    const said = String(app.verbWhy(item, tense, p)), want = must.concat(USE[tense] || []);
    const lacks = want.filter(w => !said.includes(w)), extra = Object.entries(USE).filter(([t, w]) => t !== tense && said.includes(w)).map(([, w]) => w);
    check(`${tense.replace(/_/g, " ")} of ${it}, ${["io", "tu", "lui/lei", "noi", "voi", "loro"][p]} (${item.forms[tense][p]}): the auxiliary, the participle and what the tense is for`, !lacks.length && !extra.length,
      (lacks.length ? "lacks: " + lacks.join(" | ") : "") + (extra.length ? " has another tense's use: " + extra.join(" | ") : "") + "\n    it says: " + said);
  }
  tally(from);
}

/* ------------------------------------------------------------------ 3d. the agreement drill's noun, singular and plural */
// Written out by hand: a noun, its number, and the adjective form and gender the drill must give. A few nouns change gender
// in the plural (il paio → le paia, l'uovo → le uova), so the plural's gender comes from its article (from 9.29).
function agreementChecks() {
  section("3d. The agreement drill's noun, singular and plural (agreementDrill)");
  const from = T.total, c = app.content(), keep = c.byUnit.zz;
  const adj = { id: "zz-diverso", unit: "zz", type: "vocab", it: "diverso", en: ["different"], pos: "adjective", forms: ["diverso", "diversa", "diversi", "diverse"] };
  const N = {
    paio: { it: "paio", en: ["pair"], pos: "noun", gender: "m", art: "il", indef: "un", plural: "paia", artPl: "le" },
    uovo: { it: "uovo", en: ["egg"], pos: "noun", gender: "m", art: "l'", indef: "un", plural: "uova", artPl: "le" },
    libro: { it: "libro", en: ["book"], pos: "noun", gender: "m", art: "il", indef: "un", plural: "libri", artPl: "i" },
    casa: { it: "casa", en: ["house"], pos: "noun", gender: "f", art: "la", indef: "una", plural: "case", artPl: "le" },
  };
  const CASES = [ // [noun, plural?, the phrase, the form, the gender the explanation must name]
    ["paio", true, "le paia", "diverse", "feminine plural"], ["paio", false, "il paio", "diverso", "masculine singular"],
    ["uovo", true, "le uova", "diverse", "feminine plural"], ["uovo", false, "l'uovo", "diverso", "masculine singular"],
    ["libro", true, "i libri", "diversi", "masculine plural"], ["casa", true, "le case", "diverse", "feminine plural"],
  ];
  try {
    for (const [n, pl, phrase, form, g] of CASES) {
      const noun = Object.assign({ id: "zz-" + n, unit: "zz", type: "vocab" }, N[n]);
      c.byUnit.zz = [noun, noun, noun, noun];
      app.setRandom(() => (pl ? 0.1 : 0.9));
      const ex = app.agreementDrill({ item: adj, note: "" }, adj);
      const why = ex ? app.explainFor(ex, { ok: false, given: "" }).why.join(" ") : "";
      check(`agreement: ${phrase} + diverso → ${form}, explained as ${g}`, !!ex && same(ex.accepted, [form]) && ex.answerInContext === phrase + " " + form && why.includes(g + " form: " + form),
        ex ? `gave ${show(ex.accepted)} in “${ex.answerInContext}”; says: ${why}` : "no exercise");
    }
    // an ordinal, and ultimo, before the noun with the article that goes with it (from 9.76: until then “i numeri ventesimi”); only primo and ultimo in the plural
    const ORD = (it) => ({ id: "zz-" + it, unit: "zz", type: "vocab", it, en: ["x"], pos: "adjective", forms: [it, it.slice(0, -1) + "a", it.slice(0, -1) + "i", it.slice(0, -1) + "e"] });
    c.byUnit.zz = ["paio", "paio", "paio", "paio"].map(n => Object.assign({ id: "zz-" + n, unit: "zz", type: "vocab" }, N[n])); app.setRandom(seeded(3));
    const counted = new Set(); for (let i = 0; i < 60; i++) counted.add(app.agreementDrill({ item: ORD("ventesimo"), note: "" }, ORD("ventesimo")).answerInContext);
    check("agreement: an ordinal takes only nouns that things are counted by, whatever the unit has (never la ventesima metà)", counted.size >= 6 && [...counted].every(x => /^(?:il ventesimo|la ventesima) (?:anno|giorno|settimana|mese|volta|numero|piano|pagina|lezione|strada|porta|casa|libro|treno|domanda|persona)$/.test(x)), [...counted].join(", "));
    for (const [n, ord, pl, before, after, form, whole] of [
      ["libro", "primo", true, "i ", " libri", "primi", "i primi libri"], ["casa", "primo", false, "la ", " casa", "prima", "la prima casa"], ["casa", "ultimo", true, "le ", " case", "ultime", "le ultime case"],
      ["libro", "ultimo", false, "l'", " libro", "ultimo", "l'ultimo libro"], ["libro", "ultimo", true, "gli ", " libri", "ultimi", "gli ultimi libri"], ["casa", "ottavo", false, "l'", " casa", "ottava", "l'ottava casa"],
      ["libro", "secondo", true, "il ", " libro", "secondo", "il secondo libro"], ["libro", "ventesimo", true, "il ", " libro", "ventesimo", "il ventesimo libro"], ["casa", "undicesimo", true, "l'", " casa", "undicesima", "l'undicesima casa"]]) {
      const noun = Object.assign({ id: "zz-" + n, unit: "zz", type: "vocab" }, N[n]); c.byUnit.zz = [noun, noun, noun, noun]; app.setRandom(() => (pl ? 0.1 : 0.9));
      const ex = app.agreementDrill({ item: ORD(ord), note: "" }, ORD(ord)), shown = ex ? ex.promptHtml.replace(/<div.*$/, "").replace(/<span class="blank">.*?<\/span>/, "_").replace(/&#39;/g, "'") : "";
      check(`agreement: ${ord} goes before ${n}: ${whole}`, !!ex && shown === before + "_" + after && same(ex.accepted, [form]) && ex.answerInContext === whole && app.explainFor(ex, { ok: false, given: "" }).why.join(" ").replace(/&#39;/g, "'").includes(`${form} goes before the noun.`), ex ? `shown “${shown}”, gave ${show(ex.accepted)} in “${ex.answerInContext}”` : "no exercise");
    }
  } finally { if (keep) c.byUnit.zz = keep; else delete c.byUnit.zz; app.setRandom(seeded(1)); }
  tally(from);
}

/* ------------------------------------------------------------------ 3e. the Verb sprint */
// Written out by hand: which verb tenses a sprint asks from, how its clock runs and stops, what an answer is checked against
// (with the Accents setting), and what it keeps: a best score per length and the weak spots, never progress (from 9.32).
function sprintChecks() {
  section("3e. The Verb sprint: its forms, its clock, its answers and what it keeps (from 9.32)");
  const from = T.total;
  if (!app.spStart) { check("the sprint is in this version", false); return; }
  const mem = {}, realGet = app.Store.get, realSet = app.Store.set; // a stand-in for the device's storage (Node keeps nothing)
  app.Store.get = (k) => k in mem ? JSON.parse(mem[k]) : null; app.Store.set = (k, v) => { mem[k] = JSON.stringify(v); };
  const clk = { t: 1000 }; app.sprintClock.now = () => clk.t;
  try {
    app.clock.t = T0; app.setRandom(seeded(5)); app.resetVgMiss();
    const vb = content.byUnit.vb, presente = vb.filter(i => i.tense === "presente");
    const put = (i, box, seen = 4) => { app.progress().items[app.pid(i.id)] = { box, due: T0 + DAY, lapses: 0, lastSeen: T0 - DAY, lastWrong: 0, seenCount: seen, lastRight: T0 - DAY }; };
    // the forms it asks: box 2 and up, or box 1 and up while that gives fewer than 20
    app.reset(); presente.slice(0, 10).forEach(i => put(i, 3)); presente.slice(10, 15).forEach(i => put(i, 1));
    let pool = app.spPool().items.map(i => i.id).sort();
    check("sprint: 10 verb tenses at box 2 and up are fewer than 20, so it asks the 15 started, box 1 too, and nothing new", same(pool, presente.slice(0, 15).map(i => i.id).sort()), show(pool));
    presente.slice(15, 25).forEach(i => put(i, 2));
    pool = app.spPool().items.map(i => i.id).sort();
    check("sprint: with 20 at box 2 and up it asks only those", same(pool, presente.slice(0, 10).concat(presente.slice(15, 25)).map(i => i.id).sort()), show(pool.length));
    // its clock, and an answer right
    const before = JSON.stringify(app.progress()), streak0 = app.streak();
    app.spSetLength(60); app.spStart();
    let R = app.SP();
    check("sprint: a 60-second round starts with 60 seconds", R.phase === "run" && R.left === 60000 && app.spLeft() === 60000);
    let verbs = new Set(), last = null, twice = 0;
    for (let k = 0; k < 40; k++) { app.spPick(R); if (R.cur.i.it === last) twice++; last = R.cur.i.it; verbs.add(R.cur.i.id); }
    check("sprint: never the same verb twice running, and only the forms of the tenses in its pool", !twice && [...verbs].every(id => pool.includes(id)), show({ twice }));
    clk.t += 5000;
    check("sprint: five seconds on, 55 are left", app.spLeft() === 55000);
    const cur = () => app.SP().cur, form = (c) => c.i.forms[c.p];
    let c = cur(); app.spCheck(form(c));
    check("sprint: the form typed right counts, and the next comes at once", app.SP().right === 1 && app.SP().answered === 1 && app.SP().phase === "run" && cur() !== c, show({ right: app.SP().right, phase: app.SP().phase }));
    c = cur(); app.spCheck(vgPerson(c) + " " + form(c));
    check("sprint: …with its subject pronoun too", app.SP().right === 2);
    // the Accents setting: parlerò typed parlero
    const fut = content.items[app.vgId("parlare", "futuro")];
    app.SP().cur = { i: fut, p: 0, w: 1 }; app.progress().settings.accents = "lenient"; app.spCheck("parlero");
    check("sprint: accents lenient: parlero for parlerò is right, with a note", app.SP().right === 3 && /parlerò/.test(app.SP().last.note), show(app.SP().last));
    app.SP().cur = { i: fut, p: 0, w: 1 }; app.progress().settings.accents = "strict"; app.spCheck("parlero");
    check("sprint: accents strict: parlero is wrong, and the clock stops", app.SP().phase === "wrong" && app.SP().right === 3 && app.SP().misses.length === 1, show({ phase: app.SP().phase }));
    app.progress().settings.accents = "lenient";
    const stopped = app.spLeft(); clk.t += 30000; app.spTick();
    check("sprint: while the right form is shown the clock stays where it stopped, thirty seconds later", app.spLeft() === stopped && app.SP().phase === "wrong", show({ stopped, now: app.spLeft() }));
    app.spNextForm(); clk.t += 10000;
    check("sprint: Next starts it again where it stopped", app.SP().phase === "run" && app.spLeft() === stopped - 10000, show(app.spLeft()));
    c = cur(); app.spCheck("", true);
    check("sprint: Don't know counts as a miss, and stops the clock too", app.SP().phase === "wrong" && app.SP().misses.length === 2 && app.SP().answered === 5);
    app.spNextForm();
    clk.t += stopped; app.spTick();
    R = app.SP();
    check("sprint: when the clock reaches nought the round is over", R.phase === "done" && R.left === 0);
    check("sprint: …and progress is exactly as before: no record, no day of the log, the same streak", JSON.stringify(app.progress()).replace(/"accents":"(lenient|strict)"/, "") === before.replace(/"accents":"(lenient|strict)"/, "") && app.streak() === streak0 && !Object.keys(app.progress().days).length);
    const kept = app.spSaved();
    check("sprint: the best for 60 seconds is kept on the device (3 right)", kept.best[60] === 3 && kept.len === 60 && R.newBest, show(mem["itapp.sprint.v1"]));
    const miss = JSON.parse(mem["itapp.vgmiss.v1"] || "[]");
    check("sprint: its misses are noted as weak spots, once each (parlerò, io; the one not known)", miss.length === 2 && miss.some(e => e[0] === "parlare" && e[1] === 3 && e[2] === 0 && e[3] === 1) && miss.some(e => e[0] === c.i.it && e[2] === c.p), show(miss));
    // a right answer heals a weak spot; a worse round keeps the best; leaving mid-round keeps nothing
    app.spStart(); app.SP().cur = { i: fut, p: 0, w: 1 }; app.spCheck("parlerò"); clk.t += 70000; app.spTick();
    const healed = JSON.parse(mem["itapp.vgmiss.v1"]);
    check("sprint: parlerò typed right in a later round heals that weak spot", !healed.some(e => e[0] === "parlare" && e[1] === 3 && e[2] === 0) && healed.length === 1, show(healed));
    check("sprint: …and one right in a round doesn't lower the best of 3", app.spSaved().best[60] === 3 && !app.SP().newBest);
    const was = mem["itapp.vgmiss.v1"], best = mem["itapp.sprint.v1"];
    app.spStart(); c = cur(); app.spCheck("zzz"); app.spNextForm(); c = cur(); app.spCheck(form(c));
    check("sprint: leaving mid-round ends it", app.spAbort("left") === true && app.SP() === null);
    check("sprint: …keeping nothing: no weak spot and no best", mem["itapp.vgmiss.v1"] === was && mem["itapp.sprint.v1"] === best);
    // the length, and a damaged value
    app.spSetLength(90); app.spStart();
    check("sprint: a 90-second round, the length kept with the bests", app.SP().left === 90000 && JSON.parse(mem["itapp.sprint.v1"]).len === 90 && JSON.parse(mem["itapp.sprint.v1"])["60"] === 3);
    app.spAbort(); app.spSetLength(45);
    check("sprint: a length other than 60, 90 or 120 is refused", app.spSaved().len === 90);
    mem["itapp.sprint.v1"] = JSON.stringify({ 60: -3, 90: "lots", 120: 2.5, len: 45 });
    check("sprint: a damaged value is ignored: no bests, and 60 seconds", same(app.spSaved(), { best: {}, len: 60 }));
    mem["itapp.sprint.v1"] = "[1,2"; let ok = true; try { ok = same(app.spSaved(), { best: {}, len: 60 }); } catch (e) { ok = false; }
    check("sprint: …and so is one that isn't even an object", ok);
  } finally {
    app.Store.get = realGet; app.Store.set = realSet; app.spAbort(); app.resetVgMiss(); app.reset(); app.clock.t = null; app.setRandom(seeded(1));
  }
  tally(from);
}
function vgPerson(c) { return ["io", "tu", "lui", "noi", "voi", "loro"][c.p]; } // a subject pronoun the answer may start with (lui for lui/lei)

/* ------------------------------------------------------------------ 3h. Which preposition? */
// Written out by hand (from 9.33): for a few verbs, the example asked, the right choice, and what a wrong choice's reason must say.
function prepDrillChecks() {
  section("3h. Which preposition?: the blank, the right choice, and each wrong one's reason (from 9.33)");
  const from = T.total;
  if (!app.vgPrepExercise) { check("Which preposition? is in this version", false); return; }
  try {
    const build = (verb, k, box) => { const item = content.items[app.vgId(verb, "presente")], ex = { item, note: "" }, n = (app.vgVerbNamed(verb).takes || []).length; app.setRandom(() => (k + 0.5) / n); return app.vgPrepExercise(ex, item, box) ? ex : null; };
    const plain = (h) => String(h).replace(/<span class="blank">&nbsp;<\/span>/g, "___").replace(/<[^>]+>/g, " ").replace(/&#39;/g, "'").replace(/\s+/g, " ").trim();
    const why = (ex, chose) => { const fb = ex.mode === "options" ? app.pick(ex, chose) : app.answer(ex, chose); return { ok: fb.ok, text: plain(app.explainFor(ex, fb).why.join(" ")) }; };
    // [verb, which example, the prompt's sentence, the right choice, a wrong choice, words its reason must have]
    const CASES = [
      ["pensare", 0, "Penso ___ te.", "a", "di", ["pensare + di is for something else (Penso di partire: I'm thinking of leaving)", "pensare takes a here"]],
      ["pensare", 1, "Penso ___ partire.", "di", "a", ["pensare + a is for something else (Penso a te", "pensare takes di here"]],
      ["volere", 0, "Voglio ___ partire.", "none", "a", ["volere takes the infinitive straight after it, with no preposition", "The modals"]],
      ["smettere", 0, "Ho smesso ___ fumare.", "di", "none", ["smettere needs di before an infinitive", "di goes after many verbs of deciding, trying, hoping, stopping"]],
      ["cominciare", 0, "Comincio ___ capire.", "a", "di", ["cominciare doesn't take di here: it takes a", "Verbs of starting, learning, helping"]],
      ["avere", 0, "Ho bisogno ___ aiuto.", "di", "da", ["da means from, at someone's place or depending on, which doesn't fit after avere here: it takes di"]],
      ["cercare", 1, "Cerco ___ le chiavi.", "none", "di", ["cercare + di is for something else (Cerco di dormire: I'm trying to sleep)"]],
      ["venire", 1, "Vengo ___ una famiglia numerosa.", "da", "a", ["venire + a is for something else (Vengo a trovarti domani"]],
    ];
    for (const [verb, k, sentence, right, wrong, must] of CASES) {
      const ex = build(verb, k, 2), p = ex && plain(ex.promptHtml), w = ex && why(ex, wrong), r = ex && build(verb, k, 2), okR = r && why(r, right);
      check(`Which preposition?: ${verb}, “${sentence}” → ${right}; ${wrong} is wrong, and says why`, !!ex && p.startsWith(sentence) && ex.correct === right && !w.ok && must.every(m => w.text.includes(m)) && okR.ok, ex ? `prompt: ${p}\n    right: ${ex.correct}\n    says: ${w.text}` : "no exercise");
    }
    let ex = build("volere", 0, 4);
    const ok = (t) => app.checkAnswer(t, ex.accepted, { typos: false }).ok;
    check("Which preposition?: typed from box 4; for no preposition, none, nothing or niente is right, and a, di and da are wrong", ex.mode === "typed" && ok("none") && ok("nothing") && ok("niente") && !ok("a") && !ok("di") && !ok("da"), show(ex.accepted));
    ex = build("smettere", 0, 3);
    check("Which preposition?: chosen at box 3", ex.mode === "options");
  } finally { app.reset(); app.setRandom(seeded(1)); }
  tally(from);
}

/* ------------------------------------------------------------------ 3g. stare + gerund */
// Written out by hand (from 9.33): which verbs the drill leaves out, what it accepts (both places for the pronouns of a verb
// that has them), and a wrong answer part by part.
function stareDrillChecks() {
  section("3g. stare + gerund: which verbs, what it accepts, and a wrong answer part by part (from 9.33)");
  const from = T.total;
  if (!app.vgStareExercise) { check("stare + gerund is in this version", false); return; }
  try {
    const at = (verb, p) => { const item = content.items[app.vgId(verb, "presente")], ex = { item, note: "" }; app.setRandom(() => (p + 0.5) / 6); return app.vgStareExercise(ex, item) ? ex : null; };
    const acc = (x, a) => app.checkAnswer(a, x.accepted, { typos: false }).ok;
    for (const verb of ["essere", "avere", "stare", "sapere", "conoscere", "potere", "dovere", "volere", "piacere", "sembrare", "costare", "bastare", "servire", "mancare"]) check(`stare + gerund: not for ${verb}, which sounds wrong in the progressive`, !at(verb, 0));
    let ex = at("mangiare", 3);
    check("stare + gerund: mangiare · noi → stiamo mangiando, with or without noi, and nothing else", !!ex && ["stiamo mangiando", "noi stiamo mangiando"].every(a => acc(ex, a)) && !acc(ex, "sto mangiando") && !acc(ex, "stiamo mangiato") && !acc(ex, "mangiamo"), ex && show(ex.accepted));
    ex = at("fare", 4);
    check("stare + gerund: fare · voi → state facendo (the stem of facevo)", !!ex && acc(ex, "state facendo") && !acc(ex, "state fando"), ex && show(ex.accepted));
    ex = at("lavarsi", 0);
    check("stare + gerund: lavarsi · io → mi sto lavando or sto lavandomi", !!ex && acc(ex, "mi sto lavando") && acc(ex, "sto lavandomi") && !acc(ex, "sto lavando") && !acc(ex, "mi sto lavandomi"), ex && show(ex.accepted));
    ex = at("andarsene", 5);
    check("stare + gerund: andarsene · loro → se ne stanno andando or stanno andandosene", !!ex && acc(ex, "se ne stanno andando") && acc(ex, "stanno andandosene") && !acc(ex, "si stanno andando"), ex && show(ex.accepted));
    ex = at("farcela", 1);
    check("stare + gerund: farcela · tu → ce la stai facendo or stai facendocela", !!ex && acc(ex, "ce la stai facendo") && acc(ex, "stai facendocela"), ex && show(ex.accepted));
    ex = at("riempire", 2);
    check("stare + gerund: riempire · lui/lei → sta riempiendo (the i of riempio stays)", !!ex && acc(ex, "sta riempiendo") && !acc(ex, "sta riempendo"), ex && show(ex.accepted));
    const CASES = [ // [verb, person, typed, the parts ✓ or ✕ in order]
      ["mangiare", 3, "siamo mangiando", "✕ stare ✓ Gerund"],
      ["mangiare", 3, "stavamo mangiando", "✕ stare ✓ Gerund"],
      ["mangiare", 3, "sto mangiando", "✕ stare ✓ Gerund"],
      ["mangiare", 3, "stiamo mangiato", "✓ stare ✕ Gerund"],
      ["dire", 0, "sto dicendo", "✓ stare ✓ Gerund"],
      ["dire", 0, "sto dendo", "✓ stare ✕ Gerund"],
      ["lavarsi", 5, "stanno lavando", "✓ stare ✓ Gerund ✕ Pronoun"],
      ["lavarsi", 5, "stanno lavandoti", "✓ stare ✓ Gerund ✕ Pronoun"],
      ["lavarsi", 5, "si stanno lavando", "✓ stare ✓ Gerund ✓ Pronoun"],
      ["andarsene", 0, "mi sto andando", "✓ stare ✓ Gerund ✕ Pronoun"],
    ];
    for (const [verb, p, typed, want] of CASES) {
      const parts = app.vgStareParts(app.vgVerbNamed(verb), p, typed).map(x => x.replace(/<[^>]+>/g, "")), got = parts.map(x => x.split(":")[0]).join(" ");
      check(`stare + gerund: ${verb}, ${["io", "tu", "lui/lei", "noi", "voi", "loro"][p]}, “${typed}”: ${want}`, got === want, "got: " + got + "\n    " + parts.join("\n    "));
    }
  } finally { app.setRandom(seeded(1)); }
  tally(from);
}

/* ------------------------------------------------------------------ 3f. Build the compound */
// Written out by hand (from 9.33): when the drill opens (the auxiliaries' matching simple tense started), what it accepts (either
// ending where the person doesn't show the subject's gender; only lei's where the prompt names lei), and its verdict on a wrong
// answer, part by part: each part ✓ or ✕.
function compoundDrillChecks() {
  section("3f. Build the compound: when it opens, what it accepts, and a wrong answer part by part (from 9.33)");
  const from = T.total;
  if (!app.vgCompExercise) { check("Build the compound is in this version", false); return; }
  try {
    app.clock.t = T0; app.reset();
    const put = (verb, tense, box) => { app.progress().items[app.pid(app.vgId(verb, tense))] = { box, due: T0 + DAY, lapses: 0, lastSeen: T0 - DAY, lastWrong: 0, seenCount: 3, lastRight: T0 - DAY }; };
    check("Build the compound: no compound tense opens before the auxiliaries' simple tenses are started", !app.vgCompOpen("trapassato_prossimo") && !app.vgCompOpen("futuro_anteriore"));
    put("essere", "imperfetto", 1);
    check("…nor with only essere's imperfetto started: avere's is needed too", !app.vgCompOpen("trapassato_prossimo"));
    put("avere", "imperfetto", 2);
    check("…with both imperfetti started, the trapassato prossimo opens, and only it", app.vgCompOpen("trapassato_prossimo") && !app.vgCompOpen("futuro_anteriore") && !app.vgCompOpen("congiuntivo_trapassato"));
    // what it accepts: andare, trapassato prossimo (the only tense open); persons by the random draw
    const pp = content.items[app.vgId("andare", "passato_prossimo")];
    const build = (rs) => { let k = 0; app.setRandom(() => rs[Math.min(k++, rs.length - 1)]); const ex = { item: pp, note: "" }; return app.vgCompExercise(ex, pp) ? ex : null; };
    let ex = build([0, 0.55, 0.9]); // tense: the first; person: noi (3 of 6); the ending can't be fixed
    const acc = (x, a) => app.checkAnswer(a, x.accepted, { typos: false }).ok;
    check("Build the compound: andare · noi · trapassato prossimo accepts eravamo andati and eravamo andate, with or without noi", !!ex && ex.ctense === "trapassato_prossimo" && ex.person === 3 && ["eravamo andati", "eravamo andate", "noi eravamo andati"].every(a => acc(ex, a)) && !acc(ex, "eravamo andato") && !acc(ex, "siamo andati") && !acc(ex, "avevamo andato"), ex && show(ex.accepted));
    ex = build([0, 0.4, 0.9]); // person lui/lei; the ending drawn: lei
    check("Build the compound: andare · lei · trapassato prossimo accepts only era andata", !!ex && ex.person === 2 && ex.fix === 1 && /lei/.test(ex.shownAnswer) && acc(ex, "era andata") && acc(ex, "lei era andata") && !acc(ex, "era andato") && !acc(ex, "lui era andata"), ex && show([ex.shownAnswer, ex.accepted]));
    // a wrong answer, part by part: [verb, tense, person, lei (1) or lui (0) or neither, typed, the parts ✓ or ✕ in order]
    const CASES = [
      ["andare", "trapassato_prossimo", 2, 1, "era andato", "✓ Auxiliary ✓ Its tense ✓ Participle ✕ Agreement"],
      ["andare", "futuro_anteriore", 3, null, "avremo andato", "✕ Auxiliary ✓ Its tense ✓ Participle ✕ Agreement"],
      ["andare", "congiuntivo_passato", 3, null, "siamo andati", "✓ Auxiliary ✓ Its tense ✓ Participle ✓ Agreement"],
      ["fare", "condizionale_passato", 0, null, "avrò fatto", "✓ Auxiliary ✕ Its tense ✓ Participle ✓ Agreement"],
      ["fare", "trapassato_prossimo", 4, null, "avevate facuto", "✓ Auxiliary ✓ Its tense ✕ Participle"],
      ["fare", "trapassato_prossimo", 4, null, "avevi fatto", "✓ Auxiliary ✕ Its person ✓ Participle ✓ Agreement"],
      ["alzarsi", "congiuntivo_passato", 1, null, "sia alzato", "✕ Pronoun ✓ Auxiliary ✓ Its tense ✓ Participle ✓ Agreement"],
      ["alzarsi", "trapassato_prossimo", 0, null, "mi avevo alzato", "✓ Pronoun ✕ Auxiliary ✓ Its tense ✓ Participle ✓ Agreement"],
      ["farcela", "trapassato_prossimo", 3, null, "ce l'avevamo fatto", "✓ Pronoun ✓ Auxiliary ✓ Its tense ✓ Participle ✕ Agreement"],
      ["andarsene", "trapassato_prossimo", 2, 0, "se ne era andato", "✓ Pronoun ✓ Auxiliary ✓ Its tense ✓ Participle ✓ Agreement"],
      ["metterci", "futuro_anteriore", 5, null, "avranno messo", "✕ Pronoun ✓ Auxiliary ✓ Its tense ✓ Participle ✓ Agreement"],
      ["finire", "congiuntivo_trapassato", 0, null, "fossi finito", "✓ Auxiliary ✓ Its tense ✓ Participle ✓ Agreement"], // finire takes either: essere is right too (the review at 9.33)
      ["passare", "trapassato_prossimo", 3, null, "eravamo passato", "✓ Auxiliary ✓ Its tense ✓ Participle ✕ Agreement"], // …and with essere the participle agrees
    ];
    for (const [verb, tense, p, fix, typed, want] of CASES) {
      const parts = app.vgCompParts(app.vgVerbNamed(verb), tense, p, fix, typed).map(x => x.replace(/<[^>]+>/g, ""));
      const got = parts.map(x => x.split(":")[0]).join(" ");
      check(`Build the compound: ${verb}, ${fix === 1 ? "lei" : fix === 0 ? "lui" : ["io", "tu", "lui/lei", "noi", "voi", "loro"][p]}, ${tense.replace(/_/g, " ")}, “${typed}”: ${want}`, got === want, "got: " + got + "\n    " + parts.join("\n    "));
    }
    // a verb that takes either auxiliary, and a modal: essere is right too (from the review at 9.33)
    put("avere", "futuro", 1); put("essere", "futuro", 1); put("avere", "condizionale", 1); put("essere", "condizionale", 1);
    const pass = content.items[app.vgId("passare", "passato_prossimo")], pot = content.items[app.vgId("potere", "passato_prossimo")];
    const buildFor = (item, rs) => { let k = 0; app.setRandom(() => rs[Math.min(k++, rs.length - 1)]); const ex = { item, note: "" }; return app.vgCompExercise(ex, item) ? ex : null; };
    ex = buildFor(pass, [0, 0.55, 0.9]); // the first open tense, the trapassato prossimo; noi
    check("Build the compound: passare · noi · trapassato prossimo accepts avevamo passato and, as passare takes either, eravamo passati or passate, saying when", !!ex && ex.ctense === "trapassato_prossimo" && ["avevamo passato", "eravamo passati", "eravamo passate"].every(a => acc(ex, a)) && !acc(ex, "eravamo passato") && /sono passato da Marco/.test(ex.okLine || ""), ex && show([ex.accepted, ex.okLine]));
    ex = buildFor(pot, [0.7, 0.05, 0.9]); // condizionale passato; io
    check("Build the compound: potere · io · condizionale passato accepts avrei potuto and sarei potuto, saying a modal borrows essere before a verb that takes it", !!ex && ex.ctense === "condizionale_passato" && acc(ex, "avrei potuto") && acc(ex, "sarei potuto") && acc(ex, "sarei potuta") && /sarei potuto\/a venire/.test(ex.okLine || ""), ex && show([ex.ctense, ex.accepted, ex.okLine]));
    const why = app.vgCompParts(app.vgVerbNamed("andare"), "futuro_anteriore", 3, null, "avremo andato").map(x => x.replace(/<[^>]+>/g, "")).join(" ");
    check("Build the compound: the parts name what is right: essere for andare, the futuro saremo, the participle andato, noi → andati or andate", /andare takes essere/.test(why) && /saremo/.test(why) && /regular, -are → -ato/.test(why) && /andati or andate/.test(why), why);
  } finally { app.reset(); app.clock.t = null; app.setRandom(seeded(1)); }
  tally(from);
}

/* ------------------------------------------------------------------ 3i. the practice types added in 9.36 */
// Written out by hand, on items made up here (not the course's, which may change): which exercise each box gives, what a typed
// question and an added word accept, which gaps are right, that Which ones work? needs exactly the right set and Put it in order
// exactly the item's order, and that a wrong choice, gap or option is explained.
function practiceTypesChecks() {
  section("3i. Ask the question, Where does it go?, Which ones work? and Put it in order: what each accepts (from 9.36)");
  const from = T.total;
  if (!app.placeGaps) { check("the practice types added in 9.36 are in this version", false); return; }
  const at = (box) => ({ box, due: 0, lapses: 0, lastSeen: box ? T0 - DAY : 0, lastWrong: 0, seenCount: box ? 3 : 0, lastRight: 0 });
  const plain = (h) => String(h).replace(/<[^>]+>/g, "").replace(/&#39;/g, "'").replace(/\s+/g, " ").trim();
  const made = [], item = (it) => { content.items[it.id] = it; made.push(it.id); return it; }; // answering one looks it up, as for any item
  try {
    app.clock.t = T0; app.reset();
    const ASK = item({ id: "aq-test-01", unit: "u09", type: "ask", who: "Luca", reply: "Sono di Bologna.", replyEn: "I'm from Bologna.", cue: "Ask Luca (a friend) where he's from.",
      answer: ["Di dove sei?", "Da dove vieni?"], options: ["Dove sei?", "Di dov'è?", "Da dove sei?"],
      notes: { "Dove sei?": "That asks where he is now.", "Di dov'è?": "That is the Lei form; Luca is a friend.", "Da dove sei?": "With essere, origin takes di." }, explanation: "Where someone comes from: di dove + essere, or da dove + venire." });
    const mode = (item, box) => { const ex = app.makeExercise(item, at(box)); return ex.typeKey + " " + ex.mode + (ex.showWhy ? " explained" : ""); };
    check("Ask the question: chosen at boxes 0 and 1 (explained at 0, as a new item), typed from box 2", [0, 1, 2, 5].map(b => mode(ASK, b)).join(" · ") === "ask options explained · ask options · ask typed · ask typed", [0, 1, 2, 5].map(b => mode(ASK, b)).join(" · "));
    const one = item(Object.assign({}, ASK, { id: "aq-test-02", options: ["Dove sei?"] }));
    check("Ask the question: with fewer than two wrong questions, only ever typed", [0, 1].every(b => mode(one, b).startsWith("ask typed")));
    let ex = app.makeExercise(ASK, at(0));
    check("Ask the question: the options are the first question and every wrong one", ex.options.slice().sort().join(" | ") === ["Di dove sei?", "Dove sei?", "Di dov'è?", "Da dove sei?"].sort().join(" | ") && ex.correct === "Di dove sei?", ex.options.join(" | "));
    const chose = app.pick(ex, "Di dov'è?"), why = plain(app.explainFor(ex, chose).why.join(" "));
    check("Ask the question: a wrong choice is wrong, with its note and the explanation", !chose.ok && why.includes("You chose Di dov'è? That is the Lei form; Luca is a friend.") && why.includes("di dove + essere"), why);
    // typed: [answer, right?, the note it must carry, if any]
    const TYPED = [["Di dove sei?", true], ["di dove sei", true], ["Da dove vieni?", true], ["Tu di dove sei?", true], ["Di dove sei tu?", true], ["Da dove vieni tu", true],
      ["Da dove vienni?", true, "Check the spelling"], ["Dove sei?", false], ["Di dov'è?", false], ["Da dove sei?", false], ["Lei di dove sei?", false], ["Di dove sei lei?", false], ["Di dove siete?", false]];
    for (const [typed, right, note] of TYPED) {
      const fb = app.answer(app.makeExercise(ASK, at(3)), typed);
      check(`Ask the question, typed: “${typed}” is ${right ? "right" + (note ? " (" + note + ")" : "") : "wrong"}`, !!fb.ok === right && (!note || String(fb.note || "").startsWith(note)), show(fb));
    }
    const ANCHE = item({ id: "aq-test-03", unit: "u01", type: "ask", who: "Luca", reply: "Sì, anch'io!", replyEn: "Yes, me too!", cue: "Ask Luca (a friend) if he's from Rome too.",
      answer: ["Sei di Roma anche tu?"], options: ["Sei anche di Roma?"], notes: { "Sei anche di Roma?": "That asks whether he's from Rome as well as somewhere else." }, explanation: "After anche the pronoun is always said." });
    for (const [typed, right] of [["Sei di Roma anche tu?", true], ["Sei di Roma anche?", false], ["Tu sei di Roma anche?", false]]) {
      const fb = app.answer(app.makeExercise(ANCHE, at(3)), typed);
      check(`Ask the question, typed: “${typed}” is ${right ? "right" : "wrong"} (the pronoun after anche is never left out, from 9.37)`, !!fb.ok === right, show(fb));
    }
    const PLACE = item({ id: "pl-test-01", unit: "u08", type: "place", word: "mai", add: "never", it: "Non sono stato a Roma.", answer: ["Non sono mai stato a Roma.", "Non sono stato mai a Roma."], also: [], en: "I've never been to Rome.",
      notes: { "0": "mai never comes before non.", "*": "mai goes between the auxiliary and the participle, or straight after the participle." }, explanation: "non … mai wraps round the verb." });
    check("Where does it go?: the right gaps are found by adding the word (before stato, before a)", app.placeGaps(PLACE).map(g => g.gap + " " + g.answer).join(" · ") === "2 Non sono mai stato a Roma. · 3 Non sono stato mai a Roma.", show(app.placeGaps(PLACE)));
    check("Where does it go?: tapped at boxes 0 and 1 (explained at 0), Add it typed from box 2", [0, 1, 2, 5].map(b => mode(PLACE, b)).join(" · ") === "place place explained · place place · place typed · place typed", [0, 1, 2, 5].map(b => mode(PLACE, b)).join(" · "));
    const tap = (g) => { const x = app.makeExercise(PLACE, at(0)); app.show(x); app.S().placeAt = g; app.checkPlace(); const fb = app.S().feedback || { ok: false }; return { fb, why: plain(app.explainFor(x, fb).why.join(" ")) }; };
    const GAPS = [[0, false, "You put mai before Non: mai never comes before non."], [1, false, "You put mai before sono: mai goes between"], [2, true], [3, true], [4, false, "You put mai before Roma: mai goes between"], [5, false, "You put mai at the end: mai goes between"]];
    for (const [g, right, says] of GAPS) { const r = tap(g); check(`Where does it go?: gap ${g} is ${right ? "right" : "wrong, and says so: " + says}`, !!r.fb.ok === right && (!says || r.why.includes(says)), r.why); }
    const PIU = item({ id: "pl-test-02", unit: "u08", type: "place", word: "più", add: "any more", it: "Mio padre non fuma.", answer: ["Mio padre non fuma più."], en: "My father doesn't smoke any more.", notes: { "*": "più goes after the verb." }, explanation: "non … più." });
    const ADD = [[PLACE, "Non sono mai stato a Roma", true], [PLACE, "non sono stato mai a roma.", true], [PLACE, "Non sono stato a Roma mai.", false], [PLACE, "Mai non sono stato a Roma.", false],
      [PLACE, "Non sono mai stato a Rooma.", false], [PIU, "Mio padre non fuma piu", true, "Watch the accent"], [PIU, "Mio padre non fuma.", false]];
    for (const [item, typed, right, note] of ADD) {
      const fb = app.answer(app.makeExercise(item, at(3)), typed);
      check(`Add it, typed: “${typed}” is ${right ? "right" + (note ? " (" + note + ")" : "") : "wrong"} (exact spelling, accents lenient, no slip forgiven)`, !!fb.ok === right && (!note || String(fb.note || "").startsWith(note)), show(fb));
    }
    app.progress().settings.accents = "strict";
    check("Add it, typed: with Accents set to strict, “Mio padre non fuma piu” is wrong", !app.answer(app.makeExercise(PIU, at(3)), "Mio padre non fuma piu").ok);
    app.progress().settings.accents = "lenient";
    const MULTI = item({ id: "mu-test-01", unit: "u21", type: "multi", prompt: "Which fill the gap?", it: "Ho comprato ___ mele.", en: "I bought some apples.",
      options: [{ it: "delle", ok: true, note: "the partitive." }, { it: "alcune", ok: true, note: "alcune agrees with mele." }, { it: "qualche", ok: false, note: "qualche takes a singular noun." }, { it: "dei", ok: false, note: "dei is masculine." }], explanation: "Some with a plural noun." });
    const tick = (sel) => { const x = app.makeExercise(MULTI, at(2)); app.show(x); app.S().multiSel = sel; app.checkMulti(); const fb = app.S().feedback || { ok: false, none: true }; return { x, fb, why: fb.none ? "" : plain(app.explainFor(x, fb).why.join(" ")) }; };
    check("Which ones work?: at every box, ticked (recognition), never saying how many", [0, 2, 5].every(b => { const x = app.makeExercise(MULTI, at(b)); return x.mode === "multi" && x.kind === "recognition" && /Tick every one that works/.test(x.promptHtml) && !/\b(two|2)\b/.test(plain(x.promptHtml)); }));
    const TICKS = [[[0, 1], true], [[1, 0], true], [[0], false, "alcune (you missed it): alcune agrees with mele."], [[0, 1, 2], false, "qualche (you ticked it): qualche takes a singular noun."], [[2, 3], false, "dei (you ticked it): dei is masculine."]];
    for (const [sel, right, says] of TICKS) { const r = tick(sel); check(`Which ones work?: ticking ${sel.map(i => MULTI.options[i].it).join(" and ")} is ${right ? "right" : "wrong, and says: " + says}`, !!r.fb.ok === right && (!says || r.why.includes(says)) && (!says || MULTI.options.every(o => r.why.includes(o.note))), r.why); }
    check("Which ones work?: Check does nothing with nothing ticked", tick([]).fb.none === true);
    const DLG = item({ id: "dl-test-01", unit: "u14", type: "dialogue", prompt: "At the chemist's",
      lines: [["Farmacista", "Buongiorno, mi dica.", "Good morning, how can I help?"], ["Cliente", "Ha qualcosa per il mal di gola?", "Have you got anything for a sore throat?"], ["Farmacista", "Sì, provi queste pastiglie.", "Yes, try these lozenges."], ["Cliente", "Quante ne devo prendere?", "How many should I take?"]],
      notes: ["", "answers mi dica.", "answers the request.", "ne stands for the pastiglie."], explanation: "Each line hangs on the one before." });
    const order = (o) => { const x = app.makeExercise(DLG, at(1)); app.show(x); app.S().dlgOrder = o; app.checkDialogue(); const fb = app.S().feedback || { ok: false, none: true }; return { x, fb, why: fb.none ? "" : plain(app.explainFor(x, fb).why.join(" ")) }; };
    let never = true; for (let k = 0; k < 60; k++) { app.setRandom(seeded(k)); const x = app.makeExercise(DLG, at(k % 4)); if (x.pool.join() === "1,2,3") never = false; } app.setRandom(seeded(1));
    check("Put it in order: the lines after the first are never offered already in order (60 draws)", never);
    const ORDERS = [[[1, 2, 3], true], [[2, 1, 3], false, "Ha qualcosa per il mal di gola? is line 2, not 3: answers mi dica."], [[1, 3, 2], false, "Quante ne devo prendere? is line 4, not 3: ne stands for the pastiglie."]];
    for (const [o, right, says] of ORDERS) { const r = order(o); check(`Put it in order: lines ${o.map(i => i + 1).join(", ")} after the first is ${right ? "right" : "wrong, and says: " + says}`, !!r.fb.ok === right && (!says || r.why.includes(says)), r.why); }
    check("Put it in order: Check does nothing until every line is placed", order([1, 2]).fb.none === true);
  } finally { for (const id of made) delete content.items[id]; app.reset(); app.clock.t = null; app.setRandom(seeded(1)); }
  tally(from);
}

/* ------------------------------------------------------------------ 3j. the Wild card */
// Written out by hand: what a session is made of, for learners who have begun nothing, one unit, five and all of them.
function wildChecks() {
  section("3j. The Wild card: units begun, new and mixed questions, and an even spread (from 9.59)");
  const from = T.total;
  if (!app.begunUnits) { check("the new Wild card is in this version", false); return; }
  const mem = {}, realGet = app.Store.get, realSet = app.Store.set; // a stand-in for the device's storage (Node keeps nothing)
  app.Store.get = (k) => k in mem ? JSON.parse(mem[k]) : null; app.Store.set = (k, v) => { if (k === "itapp.wild.v1") mem[k] = JSON.stringify(v); return true; };
  const item = (id) => content.items[id], all = content.units.filter(u => !u.mode).map(u => u.id); // the grammar units
  const use = {}; for (const i of content.list) (use[app.pid(i.id)] = use[app.pid(i.id)] || new Set()).add(i.unit); // the units that use each record
  const heirs = new Set(Object.entries(app.ID_ALIASES).filter(([id]) => id.includes("-u17-")).map(([, to]) => to)); // the items that took over a removed Wild card question's progress
  const own = (u) => content.byUnit[u].filter(i => !i.mix && !i.id.includes("-u17-") && !heirs.has(i.id) && use[app.pid(i.id)].size === 1);
  const meet = (items, o = {}) => items.forEach((i, k) => { app.progress().items[app.pid(i.id)] = Object.assign({ box: 1 + k % 5, due: T0 + DAY, lapses: 0, lastSeen: T0 - DAY, lastWrong: 0, seenCount: 2, lastRight: T0 - DAY }, typeof o === "function" ? o(k) : o); });
  // a learner who has met n questions of their own in each unit named, with so many new items left today
  const learner = (met, { left = 10, length = 12, at = "u01", of } = {}) => {
    const p = app.reset(); p.currentUnit = at; p.settings.lessonLength = length; p.settings.newPerDay = 20; app.today().new = 20 - left; delete mem["itapp.wild.v1"];
    for (const [u, n] of Object.entries(met)) meet(own(u).slice(0, n), of);
  };
  const isNew = (id) => app.rec(id).box === 0, units = (ids) => ids.map(id => item(id).unit), kinds = (ids) => ({ n: ids.length, new: ids.filter(isNew).length, mixed: ids.filter(id => item(id).mix).length });
  const session = () => { app.startSession("wild"); const s = app.session(), ids = s ? s.queue.map(q => q.ex.item.id) : []; app.setSession(null); app.S().screen = "test"; return ids; }; // as the button starts it
  const many = (n) => Array.from({ length: n }, session);
  const seen = (rs, k) => [...new Set(rs.map(r => kinds(r)[k]))].sort((a, b) => a - b); // the different numbers of new (or mixed) questions over many sessions
  const tally2 = (list) => list.reduce((m, x) => (m[x] = (m[x] || 0) + 1, m), {});
  const every = Object.fromEntries(all.map(u => [u, 30]));
  try {
    app.clock.t = T0; app.setRandom(seeded(59));
    // when a unit counts as begun
    learner({ u15: 2 });
    check("begun: two of the Time unit's own questions answered are not enough", same(app.begunUnits(), []), show(app.begunUnits()));
    meet([own("u15")[5]]);
    check("begun: a third is", same(app.begunUnits(), ["u15"]), show(app.begunUnits()));
    learner({}); meet(content.list.filter(i => i.unit === "u06" && use[app.pid(i.id)].size > 1).slice(0, 12));
    check("begun: twelve words shared with other units begin none of them", same(app.begunUnits(), []), show(app.begunUnits()));
    learner({ u15: 6 }); const lent = own("u15").slice(0, 4); lent.forEach(i => { i.mix = ["u05", "u15"]; }); const asMixed = app.begunUnits(); lent.forEach(i => { delete i.mix; }); // as if four of the six were mixed ones
    check("begun: mixed questions don't count", same(asMixed, []) && same(app.begunUnits(), ["u15"]), show(asMixed));
    learner({}); meet(content.byUnit.u15.filter(i => !i.mix && i.id.includes("-u17-"))); meet([...heirs].map(item).filter(i => i.unit === "u15"));
    check("begun: nor do questions that came from the old Wild card unit, or hold the progress of one", Object.keys(app.progress().items).length >= 6 && same(app.begunUnits(), []), show(app.begunUnits()));
    learner({}); meet(content.byUnit.vb.slice(0, 20)); meet(content.byUnit[flashUnit].slice(0, 20));
    check("begun: nor Verbs tenses and flashcards", same(app.begunUnits(), []), show(app.begunUnits()));
    learner(every);
    check(`begun: all ${all.length} grammar units, in the order on screen`, same(app.begunUnits(), all), show(app.begunUnits()));

    // a new learner
    const place = (id) => { const at = app.itemSection(id); return at && at.unit === item(id).unit ? at.index : 99; }; // the lesson section that teaches it, or 99 for another unit's or none
    const inOrder = (u, ids) => { // the new questions of unit u among ids come from the earliest sections that had any
      const fresh = ids.filter(id => item(id).unit === u && isNew(id)), left = content.byUnit[u].filter(i => !i.mix && isNew(i.id) && !fresh.some(id => app.pid(id) === app.pid(i.id)));
      return fresh.length > 0 && Math.max(...fresh.map(place)) <= Math.min(...left.map(i => place(i.id)));
    };
    learner({}); let s = session();
    check("nothing begun: ten new questions, today's allowance, all from the Continue unit", same(kinds(s), { n: 10, new: 10, mixed: 0 }) && units(s).every(u => u === "u01"), show([kinds(s), units(s)]));
    check("…in the order of its lesson", inOrder("u01", s), show(s.map(place)));
    learner({}, { left: 20, at: "u15" }); s = session();
    check("nothing begun, twenty left today and Continue at Time: twelve new questions from Time, none of them mixed", same(kinds(s), { n: 12, new: 12, mixed: 0 }) && units(s).every(u => u === "u15"), show([kinds(s), units(s)]));
    learner({ u03: 2 }); s = session();
    check("nothing begun but two questions met: those two and ten new ones", same(kinds(s), { n: 12, new: 10, mixed: 0 }) && units(s).filter(u => u === "u03").length === 2, show([kinds(s), units(s)]));
    learner({}, { left: 0 });
    check("nothing begun and none left today: nothing to practise", session().length === 0);

    // one unit begun
    learner({ u02: 40 }); let rs = many(60);
    check("one unit begun, 40 met: twelve questions, all from it", rs.every(r => r.length === 12 && units(r).every(u => u === "u02")));
    check("…two or three of them new, sometimes two and sometimes three", same(seen(rs, "new"), [2, 3]), show(seen(rs, "new")));
    learner({ u02: 4 }); s = session();
    check("one unit begun, only four met: those four, and new ones to fill the session, in the order of its lesson", same(kinds(s), { n: 12, new: 8, mixed: 0 }) && units(s).every(u => u === "u02") && inOrder("u02", s), show([kinds(s), s.map(place)]));
    learner({ u02: 4 }, { left: 3 }); s = session();
    check("…with three left today: those four and three new, a shorter session", same(kinds(s), { n: 7, new: 3, mixed: 0 }), show(kinds(s)));
    learner({ u02: 4 }, { left: 0 }); s = session();
    check("…with none left today: those four alone", same(kinds(s), { n: 4, new: 0, mixed: 0 }), show(kinds(s)));

    // five begun, one of them practised far more than the others
    learner({ u01: 300, u02: 5, u03: 5, u04: 5, u05: 5 }); rs = many(100);
    const share = tally2(rs.flatMap(units)), spread = rs.map(r => Object.values(tally2(units(r))));
    check("five units begun: each comes up two or three times in twelve, however much it has been practised", rs.every(r => r.length === 12) && spread.every(c => c.length === 5 && c.every(n => n === 2 || n === 3)), show(spread.find(c => c.length !== 5 || c.some(n => n < 2 || n > 3))));
    check("…and over a hundred sessions each has its fifth of the questions", Object.values(share).every(n => n >= 230 && n <= 250), show(share));
    check("…never one from a unit that hasn't been begun, and no mixed one, as each draws on another unit", rs.flat().every(id => ["u01", "u02", "u03", "u04", "u05"].includes(item(id).unit)) && same(seen(rs, "mixed"), [0]));
    check("…never the same question twice in a session", rs.every(r => new Set(r.map(app.pid)).size === r.length));

    // all of them begun
    learner(every); rs = many(210);
    check("every unit begun: twelve questions from twelve different units", rs.every(r => new Set(units(r)).size === 12 && r.length === 12));
    check("…two or three of them new", same(seen(rs, "new"), [2, 3]), show(seen(rs, "new")));
    check("…two of them mixed", same(seen(rs, "mixed"), [2]), show(seen(rs, "mixed")));
    check("…and any two sessions in a row cover every unit, those that sat one out coming first in the next", rs.every((r, k) => !k || new Set(units(r).concat(units(rs[k - 1]))).size === all.length));
    const each = tally2(rs.flatMap(units));
    check("…so that over 210 sessions no unit has many more questions than another (120 each on average)", all.every(u => each[u] >= 105 && each[u] <= 135), show(each));
    learner(every, { left: 0 }); rs = many(40);
    check("…with none left today: twelve questions, every one already met", rs.every(r => r.length === 12) && same(seen(rs, "new"), [0]), show(seen(rs, "new")));
    learner(every, { left: 1 }); rs = many(40);
    check("…with one left today: one new", rs.every(r => r.length === 12) && same(seen(rs, "new"), [1]), show(seen(rs, "new")));
    for (const [length, fresh, mixed] of [[8, [1, 2], 1], [16, [3, 4], 3], [24, [5], 4], [32, [6, 7], 5]]) {
      learner(every, { length, left: 20 }); rs = many(60);
      const even = rs.every(r => { const c = all.map(u => units(r).filter(x => x === u).length); return Math.max(...c) - Math.min(...c) <= 1; });
      check(`…at ${length} questions: ${fresh.join(" or ")} new and ${mixed} mixed, and no unit twice before every other has had a turn`, rs.every(r => r.length === length) && same(seen(rs, "new"), fresh) && same(seen(rs, "mixed"), [mixed]) && even, show([seen(rs, "new"), seen(rs, "mixed"), even]));
    }

    // mixed questions wait for every unit they draw on; met ones come too
    learner(Object.assign({}, every, { u05: 2 })); rs = many(100);
    const mixes = rs.flat().filter(id => item(id).mix);
    check("every unit begun but Verb tenses: no question from it, and no mixed one that draws on it", rs.flat().every(id => item(id).unit !== "u05" && !(item(id).mix || []).includes("u05")) && mixes.length === 200, show(mixes.length));
    learner(every); meet(content.list.filter(i => i.mix)); app.today().new = 20; rs = many(60);
    check("mixed questions already met come when no new ones may", same(seen(rs, "mixed"), [2]) && same(seen(rs, "new"), [0]), show([seen(rs, "mixed"), seen(rs, "new")]));

    // due or not, missed or not
    learner(every, { left: 0, of: (k) => k % 2 ? { due: T0 - DAY, lapses: 4, box: 1 } : { due: T0 + 9 * DAY, lapses: 0, box: 6 } }); rs = many(210);
    const weak = rs.flat().filter(id => app.rec(id).lapses).length / rs.flat().length;
    check("a question due and often missed comes no sooner than one that isn't (half of each met, about half of each asked)", weak > 0.46 && weak < 0.54, show(weak));

    // the units of the last session, kept on the device
    learner(every); s = session();
    check("the units of a session are kept in itapp.wild.v1, one entry a question", same(JSON.parse(mem["itapp.wild.v1"]).sort(), units(s).sort()), mem["itapp.wild.v1"]);
    const kept = mem["itapp.wild.v1"]; app.sessionIds("wild");
    check("…when it starts, not when the summary looks whether another round is left", mem["itapp.wild.v1"] === kept);
    for (const bad of ['{"u01":3}', '"u01"', "[1,null,{}]", '["u99","fc01"]', "{not json"]) { mem["itapp.wild.v1"] = bad; let n = 0; try { n = session().length; } catch (e) { n = String(e); } check(`…and a damaged value, ${bad}, does no harm`, n === 12, n); }
    app.Store.set = () => { throw new Error("refused"); };
    let n = 0; try { n = session().length; } catch (e) { n = String(e); }
    check("…nor does a device that refuses to keep it", n === 12, n);
  } finally { app.Store.get = realGet; app.Store.set = realSet; app.setSession(null); app.S().screen = "test"; app.reset(); app.clock.t = null; app.setRandom(seeded(1)); }
  tally(from);
}

/* ------------------------------------------------------------------ 3k. a Continue unit that has gone */
function goneUnitChecks() {
  section("3k. A Continue unit that is no longer in the course (from 9.59)");
  const from = T.total, LAST = "u18"; // Colloquial Italian & slang, the last grammar unit once the Wild card unit went
  const grammar = content.units.filter(u => !u.mode).map(u => u.id);
  check("the Wild card unit is gone: no unit, no item in it, and Colloquial Italian comes last", !content.unitById.u17 && !(content.byUnit.u17 || []).length && grammar[grammar.length - 1] === LAST, show(grammar));
  const load = (unit) => { app.reset().currentUnit = unit; app.buildContent(); return app.progress().currentUnit; };
  for (const [unit, to] of [["u17", LAST], ["u05", "u05"], [LAST, LAST], ["u99", "u01"], [null, "u01"], ["fc01", "u01"], ["vb", "u01"]]) check(`Continue at ${unit === null ? "no unit" : unit} opens at ${to}`, load(unit) === to, load(unit));
  app.setProgress(app.mergeProgress(app.reset(), { v: 2, items: {}, days: {}, currentUnit: "u17", updatedAt: Date.now() })); app.buildContent();
  check("a backup made at the Wild card unit opens at the last unit", app.progress().currentUnit === LAST, app.progress().currentUnit);
  app.reset().currentUnit = "u05"; app.adoptRemote({ items: {}, days: {}, currentUnit: "u17", updatedAt: Date.now() + 1000 });
  check("another device at the Wild card unit brings this one to the last unit", app.progress().currentUnit === LAST, app.progress().currentUnit);
  app.reset(); tally(from);
}

/* ------------------------------------------------------------------ 4. in the real app */
async function browserChecks() {
  section("4. In the real app: the streak, midnight and a change of time zone (Chromium, the clock fixed)");
  const from = T.total;
  const { chromium } = loadPlaywright();
  const server = await serveApp(file), url = `http://127.0.0.1:${server.address().port}/index.html`;
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "ripasso-rules-"));
  const ready = "typeof content !== 'undefined' && content && typeof S !== 'undefined' && S.screen === 'home'";
  const errors = [];
  const open = async (timezoneId, time) => {
    const ctx = await chromium.launchPersistentContext(profile, { viewport: { width: 390, height: 844 }, timezoneId, locale: "en-GB" });
    const page = ctx.pages()[0] || await ctx.newPage();
    page.on("pageerror", e => errors.push(String(e)));
    await page.clock.install({ time });
    await page.goto(url); await page.waitForFunction(ready);
    return { ctx, page };
  };
  const streakShown = (page) => page.evaluate(() => { S.screen = "stats"; render(); const row = [...document.querySelectorAll(".rows > *")].map(e => e.textContent).find(t => /^Streak/.test(t)) || ""; S.screen = "home"; render(); return row.replace(/^Streak\s*/, ""); });
  try {
    // 24 October 2026, 23:58 in Tirane; the goal of 30 met exactly on the 22nd, 23rd and 24th
    let { ctx, page } = await open("Europe/Tirane", utc(2026, 10, 24, 21, 58));
    await page.evaluate(async () => {
      const p = defaultProgress(); p.settings.goal = 30;
      for (const d of ["2026-10-22", "2026-10-23", "2026-10-24"]) p.days[d] = { xp: 30, new: 10 };
      p.days["2026-10-21"] = { xp: 29, new: 0 }; p.updatedAt = Date.now();
      Store.set("itapp.progress.v1", p); Store.set("itapp.seen.v1", APP_VERSION); await Store.flush();
    });
    await page.reload(); await page.waitForFunction(ready);
    let got = await page.evaluate(() => ({ day: dayKey(now()), streak: streak(), left: newLeftToday(), zone: Intl.DateTimeFormat().resolvedOptions().timeZone }));
    check("the browser is in Europe/Tirane at 23:58 on 24 October 2026", got.zone === "Europe/Tirane" && got.day === "2026-10-24", show(got));
    check("the goal met exactly three days running is a streak of 3, and Stats says “3 days”", got.streak === 3 && await streakShown(page) === "3 days", `${got.streak}, shown “${await streakShown(page)}”`);
    const pill = () => page.evaluate(() => [document.querySelector(".pill.streak").textContent.trim(), document.querySelector(".home-meta .ring").getAttribute("aria-label")]);
    check("Today shows “3 day streak” and the day's 30 of 30 XP", same(await pill(), ["3 day streak", "Today: 30 of 30 XP"]), show(await pill()));
    check("no new items are left on the 24th (10 of 10 started)", got.left === 0, String(got.left));
    // midnight: the day the clocks go back begins
    await page.clock.setFixedTime(utc(2026, 10, 24, 22, 0, 5));
    got = await page.evaluate(() => { render(); return { day: dayKey(now()), streak: streak(), left: newLeftToday(), counts: counts().day }; });
    check("at midnight the new day (25 October) begins: the streak stands, the new items are back, and the counts are for the new day", got.day === "2026-10-25" && got.streak === 3 && got.left === 10 && got.counts === "2026-10-25", show(got));
    check("… and Today, drawn again, shows the streak of 3 and 0 of 30 XP", same(await pill(), ["3 day streak", "Today: 0 of 30 XP"]), show(await pill()));
    // an answer in the hour that comes twice, then the end of the 25-hour day
    await page.clock.setFixedTime(utc(2026, 10, 25, 1, 30));
    got = await page.evaluate(async () => { const id = content.byUnit.u01.find(i => i.type === "vocab").id; for (let k = 0; k < 15; k++) applyResult(id, true, "production", false, "recall"); await Store.flush(); return { day: dayKey(now()), xp: today().xp, streak: streak() }; });
    check("15 typed answers at 02:30 (the second time) on 25 October count on that day and meet the goal exactly: streak 4", got.day === "2026-10-25" && got.xp === 30 && got.streak === 4, show(got));
    await page.clock.setFixedTime(utc(2026, 10, 25, 22, 59, 59));
    check("at 23:59:59 on the 25-hour day it is still 25 October", await page.evaluate(() => dayKey(now())) === "2026-10-25");
    await page.clock.setFixedTime(utc(2026, 10, 25, 23, 0, 1));
    got = await page.evaluate(() => ({ day: dayKey(now()), streak: streak() }));
    check("a second past the next midnight it is 26 October and the streak is 4", got.day === "2026-10-26" && got.streak === 4, show(got));
    await ctx.close();
    // the same device, the same saved progress, now in Los Angeles: 14:00 on the 25th there (23:00 in Tirane)
    ({ ctx, page } = await open("America/Los_Angeles", utc(2026, 10, 25, 21, 0)));
    got = await page.evaluate(() => ({ day: dayKey(now()), streak: streak(), days: Object.keys(progress.days).sort(), zone: Intl.DateTimeFormat().resolvedOptions().timeZone }));
    check("opened in Los Angeles, the saved days are all there and the streak is still 4", got.zone === "America/Los_Angeles" && got.day === "2026-10-25" && got.streak === 4 && same(got.days, ["2026-10-21", "2026-10-22", "2026-10-23", "2026-10-24", "2026-10-25"]) && await streakShown(page) === "4 days", show(got));
    await ctx.close();
    // … and in Tokyo, where it is already the 26th (06:00)
    ({ ctx, page } = await open("Asia/Tokyo", utc(2026, 10, 25, 21, 0)));
    got = await page.evaluate(() => ({ day: dayKey(now()), streak: streak(), left: newLeftToday() }));
    check("opened in Tokyo, where it is already the 26th: the streak is 4 and a new day's items are offered", got.day === "2026-10-26" && got.streak === 4 && got.left === 10, show(got));
    await ctx.close();
    check("no script errors", !errors.length, errors.slice(0, 5).join("\n"));
  } finally { server.close(); fs.rmSync(profile, { recursive: true, force: true }); }
  tally(from);
}

(async () => {
  schedulingChecks();
  calendarChecks();
  checkerChecks();
  openingChecks();
  compoundChecks();
  agreementChecks();
  sprintChecks();
  compoundDrillChecks();
  stareDrillChecks();
  progressiveChecks();
  verbEndChecks();
  twinChecks();
  prepDrillChecks();
  practiceTypesChecks();
  wildChecks();
  goneUnitChecks();
  if (BROWSER) await browserChecks(); else console.log("\n(--no-browser: the checks in the real app were left out)");
  T.summary();
})().catch(e => { T.stopped(e); T.summary(); });
