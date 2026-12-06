/*
  Answering the exercise on the screen as a learner would, by tapping and typing (for test-items and
  test-browsers): the app must be showing a session.

    const { answerOnScreen } = require("./lib/answer");
    const r = await answerOnScreen(page, true, "s-u01-01, box 1");   // true: the right answer; false: a wrong one
    r.done      what was on the screen once the answer was marked: { fb: { ok, given }, mode, typeKey, correct }
    r.problem   or what stopped it, as text: the right answer missing from the options, a screen it can't answer…

  Right: the right option, the first accepted answer typed, the wrong word tapped and its fix typed, each word
  sorted and each pair matched, every ending and every cell of a verb table filled in, the sentence's words
  tapped in order; from 9.36, a right gap tapped (Where does it go?), every right option ticked (Which ones work?),
  every box of a grid filled in, and a dialogue's lines tapped in order. Wrong, for those: a gap that isn't right,
  every wrong option ticked, nonsense in every box, the lines in reverse order. Wrong: a wrong option, nonsense typed, a word that isn't the mistake (or No mistake when there
  is one; or, where the fix is typed, the right word and then nonsense), every word in the wrong group, a slip
  before the pairs, nonsense in every ending and cell; and for word order and Build the rewrite (from 9.35, when
  "only the last word" turned out to be a one-word rewrite's whole answer), the first of these that the exercise
  doesn't accept: the words in reverse order, the words with the last one swapped for an extra word, the words
  with an extra word after them, the last word alone. If it accepts every one, that is a problem. A Verbs New
  verb / New tense card is read, not answered (from 9.34): its Continue is tapped and the next exercise answered.
  There are no self-graded cards to turn over from 9.34; finding one's buttons is a problem.
*/
"use strict";

// What is on the screen and what the exercise wants.
const state = (page) => page.evaluate(() => {
  const ex = current().ex;
  const vis = sel => { const e = document.querySelector(sel); return !!(e && e.offsetParent !== null && !e.disabled); };
  return { fb: S.feedback ? { ok: S.feedback.ok, given: S.feedback.given } : null, has: Object.fromEntries(["introDone", "reveal", "gotit", "missed"].map(a => [a, vis(`[data-act="${a}"]`)])),
    opts: vis("[data-opt]"), input: vis("#answer"), mode: ex.mode, typeKey: ex.typeKey,
    correct: String(ex.correct != null ? ex.correct : (Array.isArray(ex.accepted) ? ex.accepted[0] : ex.shownAnswer || "")).replace(/\u0001/g, "") };
});
const tapped = (page) => page.evaluate(() => { const e = current().ex; return { mode: e.mode, at: e.at, fix: e.fix, spotAt: S.spotAt, order: e.order, rows: e.mode === "sort" ? e.item.rows.map(r => e.item.groups.indexOf(r.group)) : null, groups: e.item.groups ? e.item.groups.length : 0, n: e.item.pairs ? e.item.pairs.length : 0, blanks: e.cz ? e.cz.blanks.map(b => b[0]) : [], tokens: e.tokens, target: e.targetSeqs && e.targetSeqs[0], targets: e.targetSeqs, accepted: e.accepted,
  cells: e.cells, forms: e.mode === "table" ? e.cells.map(p => [].concat(e.accepted[p])[0]) : null,
  gaps: e.gaps && e.gaps.map(g => g.gap), nGaps: e.tokens && e.mode === "place" ? e.tokens.length + 1 : 0, oks: e.mode === "multi" ? e.item.options.map(o => !!o.ok) : null,
  boxes: e.mode === "grid" ? e.boxes.map(b => b.accepted[0]) : null, slots: e.mode === "dialogue" ? e.slots : 0 }; });
/* A wrong answer to a word bank, whatever its length: the first of these the exercise doesn't accept (an accepted answer is a
   tile sequence equal to one of ex.targets, as the app checks it), or null. The right words in reverse order come first, so a
   check that ignored the order, or only asked that every word tapped be one of the answer's, would be caught; then an extra
   word in place of the last, the right words with an extra one after them, and the last word alone, for a bank of one word, a
   sentence whose reverse is also right, or one with no extra word. */
function wrongPicks(ex, picks) {
  const spare = ex.tokens.map((t, i) => i).filter(i => !picks.includes(i));
  const tries = [];
  if (picks.length > 1) tries.push(picks.slice().reverse());
  if (spare.length) tries.push(picks.slice(0, -1).concat(spare[0]), picks.concat(spare[0]));
  if (picks.length > 1) tries.push(picks.slice(-1));
  const accepted = new Set((ex.targets || [ex.target]).map(t => t.join(" ")));
  return tries.find(p => p.length && !accepted.has(p.map(i => ex.tokens[i].n).join(" "))) || null;
}
const optionsShown = (page) => page.$$eval("[data-opt]", es => es.map(e => e.getAttribute("data-opt")));
const clickOpt = (page, o) => page.click(`[data-opt="${o.replace(/["\\]/g, "\\$&")}"]`);

// One step towards an answer, right or wrong. Returns a problem as text, or "".
async function step(page, st, right, tag) {
  if (st.has.introDone) { await page.click('[data-act="introDone"]'); return ""; } // a Verbs card to read: on to the next exercise
  if (st.has.reveal || st.has.gotit || st.has.missed) return `${tag}, ${st.typeKey}: a self-graded card (Show answer, Got it or Missed), retired in 9.34`;
  if (["spot", "sort", "match", "fields", "bank", "table", "place", "multi", "grid", "dialogue"].includes(st.mode)) {
    const ex = await tapped(page);
    if (ex.mode === "place") { // Where does it go?: a right gap; wrong, the first gap that isn't right
      const g = right ? ex.gaps[0] : [...Array(ex.nGaps).keys()].find(k => !ex.gaps.includes(k));
      if (g == null) return `${tag}, place: ${right ? "no gap is right" : "every gap is right"}`;
      await page.click(`[data-gap="${g}"]`); await page.click('[data-act="checkPlace"]');
    } else if (ex.mode === "multi") { // Which ones work?: every right option ticked; wrong, every wrong one
      for (const i of ex.oks.map((ok, i) => ok === right ? i : -1).filter(i => i >= 0)) await page.click(`[data-multi="${i}"]`);
      await page.click('[data-act="checkMulti"]');
    } else if (ex.mode === "grid") { // Fill the grid: every box
      for (let i = 0; i < ex.boxes.length; i++) await page.fill(`#gbx${i}`, right ? ex.boxes[i] : "zz");
      await page.click('[data-act="checkGrid"]');
    } else if (ex.mode === "dialogue") { // Put it in order: the lines in order; wrong, in reverse
      const order = [...Array(ex.slots).keys()].map(k => k + 1);
      for (const li of right ? order : order.reverse()) await page.click(`[data-dpick="${li}"]`);
      await page.click('[data-act="checkDialogue"]');
    } else if (ex.mode === "table") { // a verb table: every cell
      for (let i = 0; i < ex.cells.length; i++) await page.fill(`#vt${ex.cells[i]}`, right ? ex.forms[i] : "zzqx");
      await page.click('[data-act="checkTable"]');
    } else if (ex.mode === "spot") {
      if (ex.spotAt != null) { await page.fill("#answer", right ? [].concat(ex.accepted)[0] : "zzqx"); await page.click('[data-act="check"]'); } // the typing step
      else if (right || ex.fix) { if (ex.at < 0) await page.click('[data-act="nomistake"]'); else await page.click(`[data-spot="${ex.at}"]`); } // wrong, with a fix to type: the right word, then nonsense
      else if (ex.at < 0) await page.click('[data-spot="0"]'); // wrong: a word of a sentence with no mistake
      else await page.click('[data-act="nomistake"]');         // wrong: No mistake, when there is one
    } else if (ex.mode === "sort") {
      for (const ri of ex.order) await page.click(`[data-sort="${ri}:${right ? ex.rows[ri] : (ex.rows[ri] + 1) % ex.groups}"]`);
      await page.click('[data-act="checkSort"]');
    } else if (ex.mode === "match") {
      if (!right) { await page.click('[data-match="L0"]'); await page.click('[data-match="R1"]'); } // a slip first: the first left with the second right
      for (let i = 0; i < ex.n; i++) { await page.click(`[data-match="L${i}"]`); await page.click(`[data-match="R${i}"]`); }
    } else if (ex.mode === "fields") {
      for (let i = 0; i < ex.blanks.length; i++) await page.fill(`#fld${i}`, right ? ex.blanks[i] : "zz");
      await page.click('[data-act="checkFields"]');
    } else { // word order and Build the rewrite: the words of the first accepted answer in order; wrong: see wrongPicks above
      const used = new Set(), picks = [];
      for (const w of ex.target) {
        const i = ex.tokens.findIndex((t, j) => t.n === w && !used.has(j));
        if (i < 0) return `${tag}, word order: the words offered lack “${w}”`;
        used.add(i); picks.push(i);
      }
      const taps = right ? picks : wrongPicks(ex, picks);
      if (!taps) return `${tag}, word order: no wrong answer can be made from the tiles (${ex.tokens.map(t => t.w).join(" · ")})`;
      for (const i of taps) await page.click(`[data-pick="${i}"]`);
      await page.click('[data-act="checkBank"]');
    }
    return "";
  }
  if (st.opts) {
    const opts = await optionsShown(page);
    if (!opts.includes(st.correct)) return `${tag}, ${st.typeKey}: the right answer “${st.correct}” isn't among the options (${opts.join(" | ")})`;
    if (opts.length < 2) return `${tag}, ${st.typeKey}: only one option`;
    await clickOpt(page, right ? st.correct : opts.find(o => o !== st.correct)); return "";
  }
  if (st.input) { await page.fill("#answer", right ? st.correct : "zzqx"); await page.click('[data-act="check"]'); return ""; }
  return `${tag}: a screen this test can't answer (${st.typeKey}, ${st.mode})`;
}
async function answerOnScreen(page, right, tag = "") { // { done: the state with feedback } or { problem }
  for (let k = 0; k < 14; k++) {
    const st = await state(page);
    if (st.fb) return { done: st };
    const problem = await step(page, st, right, tag);
    if (problem) return { problem };
  }
  return { problem: `${tag}: no answer was recorded` };
}

module.exports = { answerOnScreen, state };
