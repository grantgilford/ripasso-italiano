#!/usr/bin/env node
/*
  Interface test for index.html: the Ripasso look in docs/design-system.md.

  Usage:  node tools/test-ui.js [path/to/index.html] [--headed] [--only newTypes,verbsScreens]
          (--only, from 9.33: only the parts named, for a quicker run while working: tour, readTheRule,
          newTypes, readAloud, reports, storage, courseReview, verbsScreens, verbMap, referenceUpgrade,
          sprint;
          the whole run, with no --only, is the one that counts)

  Opens the real app in a headless browser (Playwright + Chromium), with some
  practice already saved, in light and dark at 390 × 844 and 360 × 740, and at
  325 px wide (a 390 px phone with text zoomed to 120%). It checks that:

    1. every screen is reachable by tapping: the tab bar, the Units filter, a
       unit's Lesson and Glossary, the section chips, the You rows (Stats,
       Settings, Your data at its sections), and the back arrows;
       choosing a unit: tapping any unit's card on Units opens it in place
       with Practise and Read lesson (one open at a time, the tapped card
       staying put and clear of the tab bar), and Practise makes a grammar
       unit the current unit, so Today's Continue card follows the unit
       practised last; a unit's last new items move it on to the next;
    2. there are no script errors and no requests outside the file (the fonts,
       icons and favicon are embedded);
    3. nothing is hidden behind the tab bar, nothing scrolls sideways, and every
       button, menu and text field is at least 44 × 44 px;
    4. a practice session hides the tab bar, and after Check the answer panel
       shows "Correct" or "Not quite" with its Continue button on screen; the
       summary that ends it has Another round beside Back to Today (from 9.5),
       and Stats its 7-day forecast;
    5. Appearance (Light / Dark / Auto) sets the colours, survives a reload and
       leaves saved progress untouched;
    6. the "Lo sapevi?" card keeps its tidbit across redraws, picks afresh on
       a new load, and steps aside when Today would not fit above the tab bar;
    7. there is room above the keyboard: at Pixel 8 size (412 × 915) the
       exercise type sits in the session's top row, the answer box says "Your
       answer" inside it, and Don't know and Check end within the top 460 px
       (about what the phone leaves above its keyboard) on at least 95% of
       typed questions, and on every typed Verb in a sentence and Which tense
       fits? (from 9.20) and What does it mean? (from 9.34);
    8. read aloud, with a stand-in for the phone's voices: the speakers in the
       lessons, glossary, verb tables, Look up, Today and a practice session
       read their Italian with the Italian voice; a prompt's speaker reads only
       Italian the prompt already shows, never the answer (checked on every
       item), and the answer panel's only Italian from the item; tapping a
       speaker keeps the answer field focused; a second tap or leaving the
       screen stops it; Off · Normal · Slow is kept per device and leaves
       progress untouched; and with no Italian voice, or no speech at all, the
       speakers are hidden or never drawn and You says why;
    9. the exercise types added in v8.6 (docs/exercise-types.md) work by tapping
       and typing in light and dark at 360 px and at 120% text: Spot the
       mistake (a right word tapped, the wrong word tapped and typed right, No
       mistake), Sort the words, Match the pairs, Choose / Write the reply,
       Complete the endings (Enter moves between blanks), Listen and type (Play,
       Slow, and Can't listen now, which costs nothing) and Make it plural, and
       (from 9.20) the Verbs section's Verb in a sentence (chosen and typed, the
       other agreement ending refused with its reason) and Which tense fits?
       (chosen and typed, with no English or tense in the prompt, a tense listed
       in also accepted with a note), each with the 44 px and no-sideways-scroll
       rules and the right answer panel, the completed sentence in it;
   10. What's new: a new device starts with this version seen (no card); after
       the version changes Today shows "What's new in <version>" with CHANGES,
       as its only notice, in the layout rules, until Got it is tapped, which is
       remembered per device in itapp.seen.v1 (never in progress); a device with
       progress from before 9.1 gets it too, and so does the copy in claude.ai;
   11. Read the rule and Practise this section (from 9.6), in light and dark at
       390 and 360 px and at 120% text: the answer panel shows "Read the rule:
       N · heading" after a wrong answer and on a new item's first exercise
       (right or wrong), never for a learned item answered right, an item left
       unlinked or a vocab card; tapping it opens that lesson section in a sheet
       over the session, drawn as the lesson draws it, within the screen, its
       text scrolling inside it (never the page, never sideways), with the
       focus inside, the session behind out of reach and Enter not moving on;
       Close, a tap beside the sheet, Escape and the back button each close it,
       with the session, its answer and saved progress exactly as before and
       the focus back on Read the rule (and back then still asks before
       leaving the session); a link in the sheet to a lesson section opens that
       section in the sheet, a link to a whole unit is plain text, and its
       speakers read their Italian; every lesson section with items linked to
       it ends with "Practise this section (N items)", which starts a session
       of those items only (Another round at the end gives another), and is
       disabled, saying why, when its items are all new and today's new items
       are used up.
   12. reports (from 9.19), in light and dark at 390 and 360 px and at 120% text,
       with window.open replaced so a report link opens nothing (its address is
       kept and checked): Report it after Flag this item, Suggest it for
       everyone after Accept my answer, each flag's Report beside Remove and
       "Reported on <date>", Report all, Suggest and Suggest all, the problems
       the app noticed with Report and Clear, Report an app problem (asking for
       a description first), the learning summary's Copy and Save as a text
       file, and the You rows that lead to them; the report sheet's note (a
       public page, what it holds, a GitHub account or Copy), within the
       screen, with the focus inside, the screen behind out of reach and 44 px
       controls, closed by Close, Escape, a tap beside it and the back button;
       each link's form, title and fields, within 6,000 characters and holding
       nothing else (no progress, settings or other flags); Copy, the box to
       select and copy by hand where copying is refused, Copy where a link
       can't open, and Copy plus an empty form when a report is too long; an
       email link where REPORT_TO has only an address, only Copy where it has
       neither; and the problems the app noticed: a thrown error and an
       unhandled rejection kept in itapp.errors.v1 with their message, place,
       screen, version and time, the last 20, a repeated one counted, kept out
       of progress and backups, and harmless when damaged or refused.
   13. storage (from 9.26), in light and dark at 390 and 360 px and at 120%
       text: Your data's Storage card, after Sync (which storage is in use, how
       much is saved and the room left, when the data was moved, and Merge in
       the copy from before the move while that copy is on the device), and
       Today's notices about where progress is kept, each as the only notice
       and within the layout rules: Saving the older way (no IndexedDB), Saved
       progress couldn't be opened (IndexedDB unavailable after the move) and
       Progress saved by an older version (the old copy changed since the
       move). What the storage itself does is tools/test-storage.js's.
   14. the Verbs section's new screens (from 9.31), in light and dark at 390 and
       360 px and at 120% text, reached by tapping (Units › Verbs › Read lesson):
       the reference's Practise a tense chips (eight, each with its number of
       verbs started), Practise this family under each family's heading, and
       Practise this verb in an opened row, each within the layout rules; a
       chip starts a session of that tense, the back button then asks before
       leaving, and the summary names the focus; the back arrow returns to
       Units. An opened row's irregular forms are underlined, dotted, with the
       legend under the first table that has them. The summary of a Verbs
       session lists a verb missed under Verbs you missed, with Practise this
       verb, which starts a session of it. Stats' Verbs: weak spots card (You › Stats), empty with its
       button disabled and saying why, then with misses saved: the bars by
       person and by tense, each with its label and number, the cells missed
       most, and Practise my weak spots, which starts that session.
   15. the Course review page (from 9.59), in light and dark at 390 and 360 px
       and at 120% text, reached by tapping: its card on Rules, above the list
       of units, saying what it is; the page, under the Rules tab, drawn as a
       lesson is (introduction, contents, a chip and a heading for each
       section, Continue reading on coming back) and within the layout rules;
       that it is no unit (no number, no Practise, no Glossary, nothing in
       Units or in the course); every link in it opens the lesson it names, at
       that section, whose back arrow, and the phone's back button, return to
       the same place on the page, also after going on to another lesson; its
       own back arrow returns to Rules; the last unit's lesson ends with a
       Course review button in place of Next lesson, which opens it; Look up
       finds what is on it, after the units' lessons, and opens it at that
       section; and a link to it in a rule sheet opens its section in the
       sheet, without the session noticing.

  Changes nothing in index.html. Exits with code 1 if any check fails.
*/
"use strict";
const path = require("path");
const { loadPlaywright, serveApp, checks, stored, save, saveText, storedRows } = require("./lib/browser");
// The saved progress as the storage holds it, part by part, as one text: the same text means nothing in it was written.
const savedProgress = async (page) => JSON.stringify(Object.entries(await storedRows(page) || {}).filter(([k]) => k.startsWith("itapp.progress.v1")).sort());

const args = process.argv.slice(2);
const HEADED = args.includes("--headed");
const ONLY = (() => { const i = process.argv.indexOf("--only"); return i >= 0 ? String(process.argv[i + 1] || "").split(",").filter(Boolean) : null; })();
const want = (part) => !ONLY || ONLY.includes(part);
const file = path.resolve(args.find((a, i) => !a.startsWith("--") && args[i - 1] !== "--only") || path.join(__dirname, "..", "index.html"));

const { chromium } = loadPlaywright();

const results = checks({ onlyFailures: true }), { check } = results; // VERBOSE=1 prints every check

const ready = "typeof content !== 'undefined' && content && typeof S !== 'undefined' && S.screen === 'home'";
// Some saved practice, so every screen has something on it: units learned and under way, cards, verbs, mistakes, a streak, a flag.
function seedProgress() {
  const T = Date.now(), D = 864e5, items = {};
  const put = (id, box, extra) => { items[id] = Object.assign({ box, due: T + (box - 3) * D, lapses: 0, lastSeen: T - D, lastWrong: 0, seenCount: 4, lastRight: T - D }, extra || {}); };
  content.byUnit.u01.forEach(i => put(i.id, 6));
  for (const u of ["u02", "u03", "u04"]) content.byUnit[u].forEach((i, k) => put(i.id, k % 10 ? 5 : 2));
  content.byUnit.u05.forEach((i, k) => { if (k % 3 === 0) put(i.id, 1 + (k % 6)); });
  content.byUnit.fc01.slice(0, 200).forEach((i, k) => put(i.id, 1 + (k % 6)));
  content.byUnit.vb.slice(0, 40).forEach((i, k) => put(i.id, 1 + (k % 6)));
  Object.keys(items).slice(0, 6).forEach(id => { items[id].lastWrong = T - 3600e3; items[id].lastRight = 0; items[id].lapses = 2; });
  const days = {};
  for (let d = 0; d < 10; d++) days[dayKey(T - d * D)] = { xp: d ? 40 : 12, new: 5, t: { all: [20, 23] } };
  const flags = { "g-u01-02": { id: "g-u01-02", unit: "u01", exercise: "Grammar", prompt: "Sono can mean:", given: "", expected: "x", note: "", createdAt: T, updatedAt: T } };
  Store.set("itapp.progress.v1", { v: 2, items, days, flags, currentUnit: "u05", settings: defaultProgress().settings, updatedAt: T, settingsUpdatedAt: T });
  return Store.flush(); // stored before the page is loaded again
}

async function openApp(browser, origin, { width, height, scheme, init, touch, permissions }) {
  const context = await browser.newContext({ viewport: { width, height }, colorScheme: scheme, hasTouch: !!touch, permissions: permissions || [] });
  if (init) await context.addInitScript(init);
  const page = await context.newPage();
  page.errors = []; page.outside = [];
  page.on("pageerror", e => page.errors.push(String(e)));
  page.on("request", r => { const u = r.url(); if (!u.startsWith(origin) && !u.startsWith("data:") && !u.startsWith("blob:")) page.outside.push(u); });
  await page.goto(origin + "/index.html");
  await page.waitForFunction(ready);
  await page.evaluate(seedProgress);
  await page.reload();
  await page.waitForFunction(ready);
  await page.evaluate(() => document.fonts.ready);
  return { page, context };
}
const screen = page => page.evaluate("S.screen");
const listedUnits = page => page.$$eval(".ulist > *", es => es.map(e => e.dataset.upick || e.querySelector("[data-unit]")?.dataset.unit)); // the units on Units, in order
/* Waiting (from 9.27): never for a length of time, always for the thing waited for. settle: the screen has been drawn
   again (two frames) and nothing on it is still moving (the answer panel sliding up, a sheet opening) and, after an answer, the panel's Continue can be tapped. until: a
   condition asked again and again until it holds (false if it never does, so the check that follows fails and says why). */
const settle = (page) => page.evaluate(() => new Promise(done => { const still = () => document.getAnimations().every(a => a.playState !== "running") && (typeof S === "undefined" || !S.feedback || Date.now() - (S.answeredAt || 0) > 350); /* …and Continue is live: the app ignores it for a moment after an answer, against a double tap */ let n = 0; const look = () => { if (++n >= 2 && (still() || n > 240)) done(); else requestAnimationFrame(look); }; requestAnimationFrame(look); }));
async function until(fn, ms = 5000) { const end = Date.now() + ms; for (;;) { if (await fn()) return true; if (Date.now() > end) return false; await new Promise(r => setTimeout(r, 20)); } }
async function tap(page, selector) { await page.click(selector); await settle(page); }

// Layout rules that hold on every screen with a tab bar.
async function layout(page, label, { zoomOnly } = {}) {
  const r = await page.evaluate(() => {
    const out = { sideways: document.documentElement.scrollWidth > window.innerWidth + 1, hidden: "", small: [] };
    const bar = document.querySelector(".tabbar");
    window.scrollTo(0, document.documentElement.scrollHeight);
    if (bar) {
      const limit = bar.getBoundingClientRect().top + 0.5;
      const kids = [...app.children].filter(e => e !== bar && e.offsetParent !== null && !e.hidden);
      const last = kids[kids.length - 1];
      if (last && last.getBoundingClientRect().bottom > limit) out.hidden = (last.className || last.tagName) + ` ends at ${Math.round(last.getBoundingClientRect().bottom)}, tab bar starts at ${Math.round(limit)}`;
    }
    for (const el of app.querySelectorAll("button, select, input[type=text], textarea")) {
      if (el.offsetParent === null && !el.closest(".tabbar")) continue; // not shown (a closed section, a hidden file picker)
      const rc = el.getBoundingClientRect();
      if (rc.height < 43.5 || rc.width < 43.5) out.small.push(`${el.tagName.toLowerCase()} “${(el.textContent || el.getAttribute("aria-label") || el.id).trim().slice(0, 24)}” ${Math.round(rc.width)}×${Math.round(rc.height)}`);
    }
    /* Contrast (from 9.27): every piece of text against what is behind it, from the computed colours. Body text needs
       4.5:1; large text (24 px, or 18.66 px bold) 3:1, as WCAG has it. Colours with some transparency are laid over what
       is beneath; text on a picture or a gradient, and controls that are switched off, are left out. */
    const rgba = (c) => { const m = String(c).match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[,/ ]+/).filter(Boolean).map(Number); return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1]; };
    const over = (top, under) => { const a = top[3]; return [0, 1, 2].map(i => top[i] * a + under[i] * (1 - a)).concat(1); };
    const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
    const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
    const behind = (el) => { // the colour behind an element: its own and its ancestors' backgrounds, laid over each other; null on a picture
      const layers = [];
      for (let e = el; e; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.backgroundImage !== "none") return null; const c = rgba(cs.backgroundColor); if (c && c[3] > 0) { layers.push(c); if (c[3] === 1) break; } }
      let base = [255, 255, 255, 1];
      for (const c of layers.reverse()) base = over(c, base);
      return base;
    };
    out.faint = []; out.texts = 0;
    const seen = new Set();
    const tw = document.createTreeWalker(app, NodeFilter.SHOW_TEXT);
    while (tw.nextNode()) {
      const el = tw.currentNode.parentElement;
      if (!tw.currentNode.nodeValue.trim() || !el || seen.has(el)) continue;
      seen.add(el);
      if (!el.getClientRects().length || el.closest("[disabled], [aria-hidden=true], .vh, script, style")) continue;
      const cs = getComputedStyle(el);
      if (cs.visibility !== "visible" || Number(cs.opacity) === 0) continue;
      let fg = rgba(cs.color); const bg = behind(el);
      if (!fg || !bg) continue;
      let op = 1; for (let e = el; e && e !== document.body; e = e.parentElement) op *= Number(getComputedStyle(e).opacity);
      fg = over([fg[0], fg[1], fg[2], fg[3] * op], bg);
      const px = parseFloat(cs.fontSize), large = px >= 24 || (px >= 18.66 && Number(cs.fontWeight) >= 700), need = large ? 3 : 4.5, r = ratio(fg, bg);
      out.texts++;
      if (r < need - 0.005) out.faint.push(`“${tw.currentNode.nodeValue.trim().slice(0, 28)}” (${el.tagName.toLowerCase()}${el.className && typeof el.className === "string" ? "." + el.className.trim().split(/\s+/).join(".") : ""}, ${Math.round(px)} px): ${r.toFixed(2)}:1, needs ${need}:1 — ${cs.color} on rgb(${bg.slice(0, 3).map(Math.round).join(", ")})`);
    }
    window.scrollTo(0, 0);
    return out;
  });
  check(`${label}: nothing scrolls sideways`, !r.sideways);
  check(`${label}: text stands out from what is behind it (4.5:1; large text 3:1)`, r.texts > 0 && !r.faint.length, [...new Set(r.faint)].slice(0, 10).join("\n") + (r.faint.length > 10 ? `\n… and more (${r.faint.length} in all)` : ""));
  if (zoomOnly) return;
  check(`${label}: nothing is hidden behind the tab bar`, !r.hidden, r.hidden);
  check(`${label}: every control is at least 44 × 44 px`, !r.small.length, r.small.slice(0, 8).join("\n"));
}

/* The Verbs section's new screens (from 9.31): reached by tapping, in each layout, within the layout rules. */
async function verbsScreens(browser, origin) {
  for (const [width, height, scheme, label] of [[390, 844, "light", "390×844 light"], [390, 844, "dark", "390×844 dark"], [360, 740, "light", "360×740 light"], [360, 740, "dark", "360×740 dark"], [325, 703, "light", "120% text"]]) {
    const L = (t) => `Verbs, ${label}: ${t}`, opts = label === "120% text" ? { zoomOnly: true } : {};
    const { page, context } = await openApp(browser, origin, { width, height, scheme });
    await tap(page, '.tab[data-go="units"]'); await tap(page, '[data-useg="verbs"]'); if (!(await page.$('.ucard [data-ref="vb"]'))) await tap(page, '.ulist [data-upick="vb"]'); await tap(page, '.ucard [data-ref="vb"]');
    check(L("Units › Verbs › Read lesson opens the Verbs reference"), (await screen(page)) === "reference" && (await page.evaluate("S.refUnit")) === "vb");
    const chips = await page.evaluate(() => [...document.querySelectorAll(".tchip")].map(b => ({ t: b.dataset.vfocus, text: b.textContent, off: b.disabled })));
    check(L("Practise a tense has a chip for each of the eight tenses, each saying how many verbs have it started"), chips.length === 8 && chips.every(c => /^vtense:/.test(c.t) && /\d+ started$/.test(c.text)), JSON.stringify(chips));
    check(L("Practise this family sits under every family's heading"), await page.evaluate(() => [...document.querySelectorAll('[data-vfocus^="vfam:"]')].length === Object.keys(VERB_FAMILIES).length && [...document.querySelectorAll('[data-vfocus^="vfam:"]')].every(b => b.closest("section.group").querySelector("h2"))));
    await layout(page, L("the Verbs reference"), opts);
    await tap(page, 'details.vref[data-verb="andare"] summary');
    check(L("an opened row starts with Practise this verb"), await page.evaluate(() => { const b = document.querySelector('details.vref[data-verb="andare"] [data-vfocus="vverb:andare"]'); return !!b && b.offsetParent !== null && !b.disabled; }));
    check(L("its irregular forms are underlined (dotted, in the accent colour), with the legend under the first table that has them"), await page.evaluate(() => {
      const d = document.querySelector('details.vref[data-verb="andare"]'), u = d.querySelector("u.irr"), k = d.querySelector(".vkey"), accent = getComputedStyle(d.querySelector(".vgo button")).color; // a secondary button's text is the accent colour
      return !!u && getComputedStyle(u).textDecorationStyle === "dotted" && getComputedStyle(u).textDecorationColor === accent && !!k && k.offsetParent !== null && /Underlined: breaks the pattern/.test(k.textContent) && !!k.previousElementSibling.querySelector("u.irr");
    }));
    await layout(page, L("the Verbs reference with a row open"), opts);
    await tap(page, '[data-vfocus="vtense:presente"]');
    check(L("a tense chip starts a session of that tense"), (await screen(page)) === "session" && await page.evaluate(() => session.kind === "vtense" && session.unitId === "presente" && session.queue.every(q => q.ex.item.tense === "presente")));
    await page.goBack(); await settle(page);
    check(L("…in which the back button asks before leaving"), (await page.evaluate("S.leaveAsk")) && !!(await page.$("#sheetBg")));
    await tap(page, '[data-act="stay"]');
    await page.evaluate(() => { for (let n = 0; S.screen === "session" && n < 300; n++) { if (!S.feedback) finishAnswer(n > 0 || current().repeat, "", ""); continueSession(); } render(); }); await settle(page); // the first one missed
    check(L("its summary names the focus"), (await screen(page)) === "summary" && /^Focus: presente$/.test(await page.textContent(".sumfocus")));
    check(L("…and lists the verb missed under Verbs you missed, with Practise this verb"), await page.evaluate(() => { const b = document.querySelector(".vmiss [data-vfocus]"); return !!b && b.offsetParent !== null && b.dataset.vfocus === "vverb:" + session.missed[0].item.it; }));
    await layout(page, L("the summary of a focus session"), opts);
    await tap(page, '.vmiss [data-vfocus]');
    check(L("…which starts a session of that verb"), (await screen(page)) === "session" && await page.evaluate(() => session.kind === "vverb"));
    await page.evaluate(() => { session = null; S.screen = "home"; render(); }); await settle(page);
    await page.evaluate(() => { S.screen = "reference"; S.refUnit = "vb"; render(); });
    await tap(page, '.hdr .back[data-go="units"]');
    check(L("the back arrow returns to Units"), (await screen(page)) === "units");
    // Stats: Verbs: weak spots, empty and then with misses
    await page.evaluate(() => { Store.remove("itapp.vgmiss.v1"); VG_MISS = null; });
    await tap(page, '.tab[data-go="you"]'); await tap(page, '.statcard[data-go="stats"]');
    check(L("Stats has Verbs: weak spots, saying none yet, with Practise my weak spots disabled and saying why"), await page.evaluate(() => { const c = document.querySelector(".weak"), b = document.querySelector('[data-start="vweak"]'); return !!c && /None yet/.test(c.textContent) && !!b && b.disabled && !!document.getElementById(b.getAttribute("aria-describedby")); }));
    await page.evaluate(() => { const t = Date.now(); Store.set("itapp.vgmiss.v1", [["andare", 3, 4, 4, t], ["andare", 3, 1, 2, t], ["fare", 0, 0, 3, t], ["venire", 4, 5, 2, t], ["essere", 6, 2, 1, t], ["dire", 1, 3, 2, t], ["potere", 3, 0, 1, t], ["bere", 2, 4, 1, t], ["sapere", 0, 5, 2, t]]); VG_MISS = null; render(); });
    await settle(page);
    const wk = await page.evaluate(() => { const c = document.querySelector(".weak"), rows = [...c.querySelectorAll(".wkrow")]; return { rows: rows.length, labelled: rows.every(r => r.querySelector(".wk-l").textContent.trim() && /^\d+$/.test(r.querySelector(".wk-n").textContent)), top: c.querySelectorAll(".wk-top li").length, first: (c.querySelector(".wk-top li") || {}).textContent }; });
    check(L("…and with misses: a bar for each person and each tense, each with its label and number, and the 8 cells missed most, most first"), wk.rows === 14 && wk.labelled && wk.top === 8 && /^voi · andare · futuro: andrete, missed 4 times$/.test(wk.first), JSON.stringify(wk));
    await layout(page, L("Stats with Verbs: weak spots"), opts);
    await tap(page, '[data-start="vweak"]');
    check(L("Practise my weak spots starts that session"), (await screen(page)) === "session" && await page.evaluate(() => session.kind === "vweak" && session.queue.every(q => vgWeakIds().includes(q.ex.item.id))));
    await page.evaluate(() => { for (let n = 0; S.screen === "session" && n < 300; n++) { if (!S.feedback) finishAnswer(true, "", ""); continueSession(); } render(); }); await settle(page);
    check(L("…and its summary names it"), /^Focus: your weak spots$/.test(await page.textContent(".sumfocus")));
    await tap(page, '.sumbtns [data-go="home"]');
    check(L("no script errors"), !page.errors.length, page.errors.join("\n"));
    await context.close();
    console.log(`  Verbs screens checked, ${label}`);
  }
}

/* The Course review page (from 9.59): its card on Rules, the page itself, every link in it and the ways back, the last unit's
   button, Look up and a rule sheet's link to it. From 9.61 also its contents in named groups, the Contents button beside the
   chips, its links to its own sections, and that no link under "In full" breaks across two lines. */
async function courseReview(browser, origin) {
  let first = true;
  for (const [width, height, scheme, label] of [[390, 844, "light", "390×844 light"], [390, 844, "dark", "390×844 dark"], [360, 740, "light", "360×740 light"], [360, 740, "dark", "360×740 dark"], [325, 703, "light", "120% text"]]) {
    const L = (t) => `Course review, ${label}: ${t}`, opts = label === "120% text" ? { zoomOnly: true } : {};
    const { page, context } = await openApp(browser, origin, { width, height, scheme });
    const onPage = () => page.evaluate(() => S.screen === "reference" && S.refUnit === "review" && !!document.querySelector(".lesson") && document.querySelector("h1").textContent === "Course review");
    const top = (sel) => page.evaluate((sel) => { const e = document.querySelector(sel); return e ? Math.round(e.getBoundingClientRect().top) : null; }, sel);
    // its card on Rules
    await tap(page, '.tab[data-go="rules"]');
    const card = await page.evaluate(() => { const c = document.getElementById("rulesreview"), list = document.getElementById("rulestop"); if (!c || !list) return null; return { above: !!(c.compareDocumentPosition(list) & Node.DOCUMENT_POSITION_FOLLOWING), seen: c.getBoundingClientRect().bottom < innerHeight, label: c.querySelector(".label").textContent, line: c.querySelector(".muted").textContent, inList: [...list.querySelectorAll("button")].some(b => /Course review/.test(b.textContent)) }; });
    check(L("Rules has a Course review card at the top, above the list of units and not in it, saying what it is"), card && card.above && card.seen && !card.inList && card.label === "Course review" && card.line.length > 30, JSON.stringify(card));
    await tap(page, "#rulesreview");
    check(L("it opens the Course review page, with Rules still the current tab"), (await onPage()) && !!(await page.$('.tab[data-go="rules"][aria-current="page"]')) && (await page.$$('.tab[aria-current="page"]')).length === 1);
    // drawn as a lesson is, and no unit
    const p = await page.evaluate(() => { const q = (s) => [...document.querySelectorAll(s)], t = (e) => e.textContent.replace(/\u2011/g, "-").trim(); return { sections: COURSE_REVIEW.sections.map(s => plainText(s.h)), chips: q(".chips .chip").map(t), toc: q(".toc .tocb").map(e => t(e.querySelector("span:last-child"))), heads: q(".lsec h2 span:last-child").map(t), lead: !!document.querySelector(".lesson .lead"), cont: !!document.querySelector(".lesson > .wide[data-lsec]"),
      unitish: q("[data-unit], [data-practise], [data-reftab], [data-setunit], .pill, .eyebrow").length, article: q("article.card.reading .lesson").length }; });
    check(L("it reads as a lesson does: an introduction, the contents, and a chip and a heading for each section"), p.lead && p.article === 1 && p.sections.length >= 15 && [p.chips, p.toc, p.heads].every(x => x.join("|") === p.sections.join("|")), JSON.stringify(p));
    check(L("it is no unit: no number, no Practise, no Glossary, and nothing to continue on a first visit"), p.unitish === 0 && !p.cont, String(p.unitish));
    check(L("…and nothing of it is in the course or in Units"), await page.evaluate(() => !content.units.some(u => u.id === "review" || /course review/i.test(u.title)) && !content.unitById.review && !Object.values(content.items).some(i => i.unit === "review") && !/course review/i.test(renderUnits())));
    await layout(page, L("the page"), opts);
    // its groups, and the button that returns to them
    const g = await page.evaluate(() => { const t = (e) => e.textContent.trim(), want = COURSE_REVIEW.sections.map((s, i) => s.part && `${s.part} > ${i}`).filter(Boolean);
      return { want, toc: [...document.querySelectorAll(".toc .tocpart")].map(e => `${t(e)} > ${e.nextElementSibling.dataset.lsec}`), heads: [...document.querySelectorAll(".lsec .lpart")].map(e => `${t(e)} > ${e.parentElement.id.slice(5)}`), first: [...document.querySelectorAll(".lsec .lpart")].every(e => e === e.parentElement.firstElementChild && e.nextElementSibling.matches("h2")) }; });
    check(L("the contents is in named groups, each name also above its first section's heading"), g.want.length >= 4 && g.want[0].endsWith("> 0") && g.first && [g.toc, g.heads].every(x => x.join() === g.want.join()), JSON.stringify(g));
    await page.evaluate(() => document.getElementById("lsec-12").scrollIntoView()); await settle(page);
    const btn = await page.evaluate(() => { const b = document.querySelector('.refbar.rv > [data-lsec="toc"]'), k = b && b.getBoundingClientRect(), c = document.querySelector(".refbar.rv .chips").getBoundingClientRect(); return b && { name: b.getAttribute("aria-label"), w: k.width, h: k.height, seen: k.left >= 0 && k.top >= 0 && k.right <= c.left, row: Math.abs((k.top + k.bottom) / 2 - (c.top + c.bottom) / 2) }; });
    check(L("a Contents button stays in view beside the chips, big enough to tap"), btn && btn.name === "Contents" && btn.w >= 44 && btn.h >= 44 && btn.seen && btn.row <= 3, JSON.stringify(btn));
    await tap(page, '.refbar.rv > [data-lsec="toc"]');
    const toc = await page.evaluate(() => ({ top: document.getElementById("toclabel").getBoundingClientRect().top, bar: document.querySelector(".refbar").getBoundingClientRect().bottom }));
    check(L("…and jumps back to the contents, just under the bar"), toc.top >= toc.bar - 1 && toc.top < toc.bar + 60, JSON.stringify(toc));
    const broken = await page.evaluate(() => [...document.querySelectorAll(".lsec > p:last-child a.xref")].filter(a => new Set([...a.getClientRects()].map(r => Math.round(r.top / 8))).size > 1).map(a => a.textContent));
    check(L("no link under In full breaks across two lines"), !broken.length, broken.join(", "));
    // its chips
    await tap(page, '.chips .chip[data-lsec="8"]');
    const chip = await page.evaluate(() => ({ marked: !!document.querySelector('.chips .chip[data-lsec="8"][aria-current="true"]'), top: document.getElementById("lsec-8").getBoundingClientRect().top, bar: document.querySelector(".refbar").getBoundingClientRect().bottom }));
    check(L("a chip jumps to its section, just under the row of chips, and is marked as the one in view"), chip.marked && chip.top >= chip.bar - 1 && chip.top < chip.bar + 60, JSON.stringify(chip));
    // a link to a lesson and the ways back
    const link = '#lsec-8 a.xref:nth-of-type(2)', at = await page.evaluate((sel) => { const a = document.querySelector(sel); return { ref: a.dataset.ref, jump: a.dataset.jump, title: content.unitById[a.dataset.ref].title }; }, link), place = async () => ({ on: await onPage(), top: await top(link) });
    await page.evaluate((sel) => document.querySelector(sel).scrollIntoView({ block: "center" }), link); await settle(page);
    const was = await place();
    const there = () => page.evaluate((at) => ({ unit: S.screen === "reference" && S.refUnit === at.ref, title: document.querySelector("h1").textContent === at.title, top: document.getElementById("lsec-" + at.jump).getBoundingClientRect().top, back: (document.querySelector(".hdr .back") || { getAttribute() {} }).getAttribute("aria-label"), rules: !!document.querySelector('.tab[data-go="rules"][aria-current="page"]') }), at);
    const near = (a, b) => a.on && b.on && Math.abs(a.top - b.top) <= 2;
    await tap(page, link);
    const go = await there();
    check(L("a link opens the lesson it names, at its section, with a back arrow to Course review"), go.unit && go.title && go.top >= 0 && go.top < 260 && go.back === "Back to Course review", JSON.stringify(go));
    await tap(page, ".hdr .back");
    check(L("the back arrow returns to the same place on the page"), near(was, await place()), JSON.stringify([was, await place()]));
    await tap(page, link); await page.goBack(); await settle(page);
    check(L("…and so does the phone's back button"), near(was, await place()), JSON.stringify([was, await place()]));
    await tap(page, link); await tap(page, '.lesson a.xref[data-jump]'); // on from that lesson to another
    check(L("…also from a lesson opened from that one"), await page.evaluate(() => S.refUnit !== "review")); await tap(page, ".hdr .back");
    check(L("…which goes back to the page, where it was left"), near(was, await place()), JSON.stringify([was, await place()]));
    await tap(page, ".hdr .back");
    check(L("the page's own back arrow returns to Rules"), (await screen(page)) === "rules");
    await tap(page, "#rulesreview");
    check(L("on coming back it offers Continue reading"), await page.evaluate(() => { const b = document.querySelector(".lesson > .wide[data-lsec]"); return !!b && /^Continue reading\d+\. /.test(b.textContent); }));
    if (first) { // every link, once: to the page's own sections, then to the lessons
      const own = await page.evaluate(async () => {
        const bad = [], drawn = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))), want = [...JSON.stringify(COURSE_REVIEW).matchAll(/\[\[#(\d+)\|/g)].map(m => Number(m[1]) - 1), all = [...document.querySelectorAll(".lesson a.xref[data-lsec]")];
        if (want.join() !== all.map(a => a.dataset.lsec).join()) bad.push(`drawn to ${all.map(a => a.dataset.lsec)}, written to ${want}`);
        for (let i = 0; i < all.length; i++) {
          all[i].scrollIntoView({ block: "center" }); all[i].click(); await drawn();
          const t = document.getElementById("lsec-" + want[i]), top = t && t.getBoundingClientRect().top;
          if (S.refUnit !== "review" || !(top >= 0 && top < 160)) bad.push(`${all[i].textContent} → ${want[i] + 1}: top ${top}`);
        }
        return { n: all.length, bad };
      });
      check(L(`every link to one of the page's own sections (${own.n}) jumps to it`), own.n >= 10 && !own.bad.length, own.bad.join("\n"));
      const r = await page.evaluate(async () => {
        const out = { n: 0, bad: [], units: new Set() }, drawn = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))), links = () => [...document.querySelectorAll(".lesson a.xref[data-ref]")], all = links().length;
        const want = [...JSON.stringify(COURSE_REVIEW).matchAll(/\[\[(\w+)#(\d+)\|/g)].map(m => m[1] + "#" + m[2]), got = links().map(a => a.dataset.ref + "#" + (Number(a.dataset.jump) + 1)); // where the page's text says each goes, in order
        if (want.join() !== got.join()) out.bad.push(`drawn as ${got.find((x, i) => x !== want[i])}, written as ${want.find((x, i) => x !== got[i])}`);
        for (let i = 0; i < all; i++) {
          let a = links()[i]; a.scrollIntoView({ block: "center" });
          const { ref, jump } = a.dataset, name = `${a.textContent} → ${ref}#${Number(jump) + 1}`, y = a.getBoundingClientRect().top; a.click(); await drawn();
          const t = document.getElementById("lsec-" + jump), u = content.unitById[ref], top = t && t.getBoundingClientRect().top;
          out.n++; out.units.add(ref);
          if (S.refUnit !== ref || !u || !t || !t.querySelector("h2") || !(top >= 0 && top < 260 || window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 8)) out.bad.push(`${name}: top ${top}`);
          document.querySelector(".hdr .back").click(); await drawn();
          a = links()[i];
          if (S.refUnit !== "review" || Math.abs(a.getBoundingClientRect().top - y) > 2) out.bad.push(`${name}: back at ${a.getBoundingClientRect().top}, was ${y}`);
        }
        return { n: out.n, bad: out.bad, missing: content.units.filter(u => LESSONS[u.id] && !out.units.has(u.id)).map(u => u.id) };
      });
      check(L(`every link on the page (${r.n}) opens its lesson at its section, and goes back to where it was tapped`), r.n >= 100 && !r.bad.length, r.bad.slice(0, 8).join("\n"));
      check(L("…and every grammar unit has one"), !r.missing.length, r.missing.join());
    }
    // the last unit's lesson
    const last = await page.evaluate(() => content.units.filter(u => !u.mode && LESSONS[u.id]).slice(-1)[0].id);
    await page.evaluate((id) => { S.screen = "units"; S.unitPick = id; render(); }, last); await settle(page);
    await tap(page, `.ucard [data-ref="${last}"]`);
    check(L("the last unit's lesson ends with a Course review button in place of Next lesson"), last === "u18" && await page.evaluate(() => { const b = [...document.querySelectorAll("#app button.wide")].pop(); return b.dataset.ref === "review" && /^Course review/.test(b.textContent) && !/Next lesson/.test(document.getElementById("app").textContent); }));
    await layout(page, L("the last unit's lesson"), opts);
    await tap(page, 'button.wide[data-ref="review"]');
    check(L("…which opens the page"), await onPage());
    // Look up
    await tap(page, '.tab[data-go="lookup"]');
    await page.fill("#lookupBox", "una ditta il cui direttore"); await page.waitForSelector('#lookupResults a[data-ref="review"]', { timeout: 5000 }).catch(() => { });
    check(L("Look up finds a sentence that is only on the page"), await page.evaluate(() => { const a = document.querySelectorAll("#lookupResults a.xref"); return a.length === 1 && a[0].dataset.ref === "review" && a[0].closest(".hit").querySelector(".unit").textContent === "Course review" && /Bologna/.test(a[0].textContent); }), await page.textContent("#lookupResults"));
    await tap(page, '#lookupResults a[data-ref="review"]');
    check(L("…and opens it at that section"), (await onPage()) && await page.evaluate(() => { const t = document.getElementById("lsec-" + (COURSE_REVIEW.sections.length - 1)).getBoundingClientRect().top; return t >= 0 && t < 200; }));
    await tap(page, '.tab[data-go="lookup"]');
    await page.fill("#lookupBox", "piacere"); await until(() => page.evaluate(() => /piacere/i.test(document.getElementById("lookupResults").textContent) && document.querySelectorAll('#lookupResults a.xref').length > 4));
    const hits = await page.evaluate(() => [...document.querySelectorAll("#lookupResults a.xref")].map(a => a.dataset.ref));
    check(L("…listing the units' own lessons before it"), hits.includes("review") && hits.indexOf("review") === hits.filter(x => x !== "review").length && hits.filter(x => x !== "review").length > 1, hits.join());
    // a rule sheet's link to it
    await page.evaluate(() => { // an item whose section links to the page: its exercise answered wrong
      const linked = Object.values(content.items).find(i => { const at = itemSection(i.id); return at && /\[\[review#\d+\|/.test(JSON.stringify(lessonOf(content.unitById[at.unit]).sections[at.index].b)); });
      session = { kind: "unit", unitId: linked.unit, queue: [{ ex: makeExercise(linked, rec(linked.id)), repeat: false }], pos: 0, done: 0, total: 1, correct: 0, answered: 0, xp: 0, promoted: 0, missed: [], missedIds: new Set(), finished: false };
      S.screen = "session"; S.feedback = null; S.rule = null; S.leaveAsk = false; S.retry = null; resetExState(); render(); finishAnswer(false, "", "zzz");
    }); await settle(page);
    await tap(page, '.fb [data-act="rule"]');
    const wants = await page.evaluate(() => { const a = document.querySelector('.rulesheet a[data-ref="review"]'); return a && { n: Number(a.dataset.jump) + 1, h: plainText(COURSE_REVIEW.sections[Number(a.dataset.jump)].h) }; });
    await tap(page, '.rulesheet a[data-ref="review"]');
    const sheet = await page.evaluate(() => { const k = document.querySelector(".rulesheet"); return k && { t: k.querySelector("#rule-t").textContent.replace(/\s+/g, " ").trim(), eyebrow: k.querySelector(".eyebrow").textContent, links: k.querySelectorAll(".rs-body a.xref").length }; });
    check(L("a rule sheet's link to it opens its section in the sheet, over the session"), wants && sheet && sheet.t === `${wants.n} ${wants.h}` && sheet.eyebrow === "Course review" && sheet.links > 0 && (await screen(page)) === "session" && (await page.evaluate("session.pos")) === 0, JSON.stringify([wants, sheet]));
    await layout(page, L("the page's section in a rule sheet"), { zoomOnly: true });
    await tap(page, '[data-act="ruleClose"]');
    check(L("no script errors"), !page.errors.length && !page.outside.length, page.errors.concat(page.outside).join("\n"));
    await context.close(); first = false;
    console.log(`  Course review checked, ${label}`);
  }
}

/* The Verb map (from 9.32): reached from Units' Verbs card and from the Verbs reference, in each layout, within the layout
   rules; its tense rows, cells, filters, sorting and rows drawn as it scrolls; and the sheet a row opens. */
async function verbMap(browser, origin) {
  for (const [width, height, scheme, label] of [[390, 844, "light", "390×844 light"], [390, 844, "dark", "390×844 dark"], [360, 740, "light", "360×740 light"], [360, 740, "dark", "360×740 dark"], [325, 703, "light", "120% text"]]) {
    const L = (t) => `Verb map, ${label}: ${t}`, opts = label === "120% text" ? { zoomOnly: true } : {};
    const { page, context } = await openApp(browser, origin, { width, height, scheme });
    await page.evaluate(() => { // andare: presente learned, passato prossimo learned and due, so imperfetto can open and the rest are locked
      const T = Date.now(), put = (t, box, due) => { progress.items[pid(vgId("andare", t))] = { box, due, lapses: 0, lastSeen: T - 864e5, lastWrong: 0, seenCount: 5, lastRight: T - 864e5 }; };
      put("presente", 6, T + 9 * 864e5); put("passato_prossimo", 5, T - 3600e3); saveProgress(); render();
    });
    await tap(page, '.tab[data-go="units"]'); await tap(page, '[data-useg="verbs"]'); if (!(await page.$('.ucard [data-go="vmap"]'))) await tap(page, '.ulist [data-upick="vb"]');
    await tap(page, '.ucard [data-go="vmap"]');
    check(L("Units › Verbs › Verb map opens the map, under the Units tab"), (await screen(page)) === "vmap" && (await page.getAttribute('.tab[aria-current="page"]', "data-go")) === "units");
    const tenses = await page.evaluate(() => { const st = counts().verbs.byTense; return [...document.querySelectorAll("[data-vmtense]")].map(b => ({ t: b.dataset.vmtense, text: b.querySelector(".vmt-n").textContent + " | " + b.querySelector(".vmt-c").textContent, want: `${TENSE_LABEL[b.dataset.vmtense]} | learned ${fmtN(st[b.dataset.vmtense].learned)} of ${fmtN(st[b.dataset.vmtense].total)} · started ${fmtN(st[b.dataset.vmtense].started)}`, pressed: b.getAttribute("aria-pressed") })); });
    check(L("a row for each of the eight tenses, in ladder order, each saying how many verbs have it learned and started"), tenses.length === 8 && tenses.map(x => x.t).join() === await page.evaluate("VG_TENSES.join()") && tenses.every(x => x.text === x.want && x.pressed === "false"), JSON.stringify(tenses.filter(x => x.text !== x.want).slice(0, 2)));
    await layout(page, L("the Verb map"), opts);
    const first = await page.evaluate(() => ({ rows: document.querySelectorAll(".vmrow").length, verbs: VERB_GYM.length }));
    check(L("opening it draws only the first rows"), first.rows === 40 && first.rows < first.verbs, JSON.stringify(first));
    await page.evaluate(() => { const b = document.querySelector('.vmrow[data-vmverb="andare"]'); b.scrollIntoView({ block: "center" }); });
    const andare = await page.evaluate(() => { const b = document.querySelector('.vmrow[data-vmverb="andare"]'), r = b.getBoundingClientRect(); return { label: b.getAttribute("aria-label"), cells: [...b.querySelectorAll(".vc")].map(c => c.className.replace(/^vc /, "") + (c.textContent ? ":" + c.textContent : "")), h: r.height, hidden: b.querySelector(".vm-c").getAttribute("aria-hidden"), gloss: b.querySelector(".vm-g").textContent }; });
    check(L("a verb's row: its cells in ladder order (learned with ✓, due with its mark, new, locked), and an aria-label that says them"), andare.label === "andare: presente learned; passato prossimo learned, due; imperfetto new; five locked" && andare.cells.join() === "b5:✓,b5 due:✓,open,lock,lock,lock,lock,lock" && andare.hidden === "true" && andare.gloss === "to go", JSON.stringify(andare));
    check(L("…the whole row is the tap target, at least 44 px high"), andare.h >= 44, String(andare.h));
    const boxRow = await page.evaluate(() => { const v = VERB_GYM.find(x => verbTenses(x).some(i => rec(i.id).box >= 1 && rec(i.id).box <= 4)), i = verbTenses(v).find(i => rec(i.id).box >= 1 && rec(i.id).box <= 4), k = VG_TENSES.indexOf(i.tense), b = document.querySelector(`.vmrow[data-vmverb="${v.it}"]`), c = b && b.querySelectorAll(".vc")[k], r = rec(i.id); return { ok: !!c && c.classList.contains("b" + r.box) && c.textContent === String(r.box) && c.classList.contains("due") === (r.due <= Date.now()) && b.getAttribute("aria-label").includes(`${TENSE_LABEL[i.tense]} box ${r.box}${r.due <= Date.now() ? ", due" : ""}`), v: v.it }; });
    check(L("a tense in box 1–4 shows its box number, and says it"), boxRow.ok, boxRow.v);
    // the status filter, with and without a tense
    const due = await page.evaluate(() => { const t = Date.now(); return VERB_GYM.filter(v => verbTenses(v).some(i => rec(i.id).box >= 1 && rec(i.id).due <= t)).length; });
    check(L("the Due chip counts the verbs with a tense due"), (await page.textContent('[data-vmstatus="due"] .fchip-n')) === String(due), await page.textContent('[data-vmstatus="due"]'));
    await tap(page, '[data-vmstatus="due"]');
    const dueRows = await page.evaluate(() => ({ pressed: document.querySelector('[data-vmstatus="due"]').getAttribute("aria-pressed"), labels: [...document.querySelectorAll(".vmrow")].map(b => b.getAttribute("aria-label")), sum: document.getElementById("vmSum").textContent }));
    check(L("…and shows only those"), dueRows.pressed === "true" && dueRows.labels.length === Math.min(40, due) && dueRows.labels.every(x => x.includes(", due")) && dueRows.sum === `${due} of ${await page.evaluate("fmtN(VERB_GYM.length)")} verbs with a tense due`, JSON.stringify(dueRows).slice(0, 300));
    await tap(page, '[data-vmtense="passato_prossimo"]');
    const pp = await page.evaluate(() => { const t = Date.now(), want = VERB_GYM.filter(v => { const i = content.items[vgId(v.it, "passato_prossimo")]; return i && rec(i.id).box >= 1 && rec(i.id).due <= t; }).map(v => v.it); return { want, got: [...document.querySelectorAll(".vmrow")].map(b => b.dataset.vmverb), pressed: document.querySelector('[data-vmtense="passato_prossimo"]').getAttribute("aria-pressed"), head: (document.querySelector(".vmh.on") || {}).textContent, sum: document.getElementById("vmSum").textContent }; });
    check(L("tapping a tense makes Due mean that tense (its row pressed, its column marked)"), pp.pressed === "true" && pp.head === "pp" && pp.got.join() === pp.want.slice(0, 40).join() && /with the passato prossimo due$/.test(pp.sum), JSON.stringify(pp).slice(0, 300));
    await tap(page, '[data-vmtense="passato_prossimo"]');
    check(L("…and tapping it again goes back to any tense"), await page.evaluate(() => document.querySelector('[data-vmtense="passato_prossimo"]').getAttribute("aria-pressed") === "false" && !document.querySelector(".vmh.on") && /with a tense due$/.test(document.getElementById("vmSum").textContent)));
    await tap(page, '[data-vmstatus="all"]');
    // text, family and sort
    await page.fill("#vmFilter", "andrò"); await until(() => page.evaluate(() => /matching/.test(document.getElementById("vmSum").textContent))); await settle(page);
    const typed = await page.evaluate(() => ({ focus: document.activeElement.id, rows: [...document.querySelectorAll(".vmrow")].map(b => b.dataset.vmverb), want: VERB_GYM.filter(v => verbText(v).includes(normalize("andrò"))).map(v => v.it) }));
    check(L("typing a form finds its verb, redrawing only the results (the field keeps the focus)"), typed.focus === "vmFilter" && typed.rows.includes("andare") && typed.rows.join() === typed.want.join(), JSON.stringify(typed));
    await page.fill("#vmFilter", ""); await until(() => page.evaluate(() => !/matching/.test(document.getElementById("vmSum").textContent)));
    await page.selectOption("#vmFam", "isc"); await settle(page);
    check(L("the family menu leaves that family's verbs"), await page.evaluate(() => { const r = [...document.querySelectorAll(".vmrow")].map(b => b.dataset.vmverb); return r.length > 0 && r.length === VERB_GYM.filter(v => v.fam === "isc").length && r.every(x => VERB_GYM.find(v => v.it === x).fam === "isc"); }));
    await page.selectOption("#vmFam", ""); await page.selectOption("#vmSort", "az"); await settle(page);
    check(L("sorting A–Z"), await page.evaluate(() => { const r = [...document.querySelectorAll(".vmrow")].map(b => b.dataset.vmverb); return r.join() === VERB_GYM.map(v => v.it).sort((a, b) => a.localeCompare(b, "it")).slice(0, 40).join(); }));
    await page.selectOption("#vmSort", "weak"); await settle(page);
    const weak = await page.evaluate(() => { const avg = (v) => { const b = verbTenses(v).map(i => rec(i.id).box).filter(x => x >= 1); return b.length ? b.reduce((a, x) => a + x, 0) / b.length : Infinity; }; const want = VERB_GYM.map((v, k) => [v, avg(v), k]).sort((a, b) => a[1] - b[1] || a[2] - b[2]).map(x => x[0].it); return { got: [...document.querySelectorAll(".vmrow")].map(b => b.dataset.vmverb), want: want.slice(0, 40) }; });
    check(L("sorting weakest first: the lowest average box among the tenses started, verbs with none started last"), weak.got.join() === weak.want.join(), JSON.stringify(weak).slice(0, 300));
    await page.selectOption("#vmSort", "course"); await settle(page);
    check(L("course order is the Verbs section's own"), await page.evaluate(() => [...document.querySelectorAll(".vmrow")].map(b => b.dataset.vmverb).join() === VERB_GYM.slice(0, 40).map(v => v.it).join()));
    const all = await until(async () => { await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight)); return page.evaluate(() => document.querySelectorAll(".vmrow").length === VERB_GYM.length); }, 20000);
    check(L("the other rows are drawn as the grid scrolls near its end, every verb once"), all && await page.evaluate(() => new Set([...document.querySelectorAll(".vmrow")].map(b => b.dataset.vmverb)).size === VERB_GYM.length && !document.getElementById("vmMore")));
    await layout(page, L("the Verb map, every row drawn"), opts);
    // the sheet
    await page.evaluate(() => document.querySelector('.vmrow[data-vmverb="andare"]').scrollIntoView({ block: "center" }));
    const openSheet = async () => { await tap(page, '.vmrow[data-vmverb="andare"]'); return page.evaluate(() => !!document.getElementById("vmBg") && S.vsheet === "andare"); };
    check(L("tapping a row opens its sheet"), await openSheet());
    const sh = await page.evaluate(() => {
      const bg = document.getElementById("vmBg"), k = bg.querySelector(".sheet"), r = k.getBoundingClientRect(), body = k.querySelector(".rs-body"), v = VERB_GYM.find(x => x.it === "andare");
      const secs = [...k.querySelectorAll(".vms-t")];
      return { inside: r.top >= 0 && r.bottom <= innerHeight + 0.5 && r.left >= 0 && r.right <= innerWidth + 0.5 && r.height <= innerHeight * 0.88 + 1, focus: k.contains(document.activeElement), inert: [...app.children].every(c => c === bg || c.inert),
        title: k.querySelector("#vm-t").textContent, first: (body.querySelector("[data-vfocus]") || {}).dataset?.vfocus, secs: secs.length, want: verbTenses(v).length,
        each: secs.every((s, n) => s.querySelector(".conjtable") && s.querySelector(`[data-vfocus="vtense:${verbTenses(v)[n].tense}"]`) && s.querySelector("h3").textContent.startsWith(TENSE_LABEL[verbTenses(v)[n].tense])),
        status: secs[0] && secs[0].querySelector("h3").textContent, sentences: k.querySelectorAll(".fb-ctx").length, hasSentences: !!(VERB_SENTENCES.andare || []).length,
        scrolls: getComputedStyle(body).overflowY, sideways: document.documentElement.scrollWidth > innerWidth + 1 || body.scrollWidth > body.clientWidth + 1,
        small: [...k.querySelectorAll("button")].filter(b => b.offsetParent && (b.getBoundingClientRect().height < 43.5 || b.getBoundingClientRect().width < 43.5)).map(b => b.textContent || b.getAttribute("aria-label")) };
    });
    check(L("the sheet: within the screen, the focus inside it, the map behind out of reach"), sh.inside && sh.focus && sh.inert, JSON.stringify(sh));
    check(L("…with Practise this verb first, then each tense with its status, its table and Practise this tense"), sh.title === "andare" && sh.first === "vverb:andare" && sh.secs === sh.want && sh.each && sh.status === "presente · learned", JSON.stringify(sh));
    check(L("…the tense's example sentences, where they exist"), !sh.hasSentences || sh.sentences > 0, String(sh.sentences));
    check(L("…scrolling inside it, never sideways, every control 44 px"), sh.scrolls === "auto" && !sh.sideways && !sh.small.length, JSON.stringify(sh.small));
    await layout(page, L("the Verb map's sheet"), { zoomOnly: true });
    const closed = async (how) => { await settle(page); return page.evaluate(() => ({ open: !!document.getElementById("vmBg") || !!S.vsheet, screen: S.screen, focus: document.activeElement && document.activeElement.dataset.vmverb, inert: [...app.children].some(c => c.inert) })); };
    await tap(page, '[data-act="vmClose"]');
    let c = await closed();
    check(L("Close closes it, the focus back on the row"), !c.open && c.screen === "vmap" && c.focus === "andare" && !c.inert, JSON.stringify(c));
    await openSheet(); await page.mouse.click(Math.round(width / 2), 6); c = await closed();
    check(L("a tap beside it closes it"), !c.open && c.screen === "vmap" && c.focus === "andare", JSON.stringify(c));
    await openSheet(); await page.keyboard.press("Escape"); c = await closed();
    check(L("Escape closes it"), !c.open && c.screen === "vmap" && c.focus === "andare", JSON.stringify(c));
    await openSheet(); await page.goBack(); c = await closed();
    check(L("the back button closes it, staying on the map"), !c.open && c.screen === "vmap" && c.focus === "andare", JSON.stringify(c));
    await page.goBack(); await settle(page);
    check(L("…and back again returns to Units"), (await screen(page)) === "units");
    // from the reference, and a focus session from the sheet
    await tap(page, '.ucard [data-ref="vb"]');
    await tap(page, '.vtools [data-go="vmap"]');
    check(L("the Verbs reference's Verb map opens it too"), (await screen(page)) === "vmap");
    await tap(page, '.hdr .back');
    check(L("…and its back arrow returns to the Verbs reference"), (await screen(page)) === "reference" && (await page.evaluate("S.refUnit")) === "vb");
    await tap(page, '.vtools [data-go="vmap"]');
    await page.evaluate(() => document.querySelector('.vmrow[data-vmverb="andare"]').scrollIntoView({ block: "center" }));
    await openSheet(); await tap(page, '#vmBg [data-vfocus="vtense:imperfetto"]');
    check(L("the sheet's Practise this tense starts a session of that tense"), (await screen(page)) === "session" && await page.evaluate(() => session.kind === "vtense" && session.unitId === "imperfetto" && !S.vsheet && !document.getElementById("vmBg")));
    await page.evaluate(() => { session = null; S.screen = "vmap"; render(); }); await settle(page);
    await page.evaluate(() => document.querySelector('.vmrow[data-vmverb="andare"]').scrollIntoView({ block: "center" }));
    await openSheet(); await tap(page, '#vmBg [data-vfocus="vverb:andare"]');
    check(L("…and Practise this verb one of the verb"), (await screen(page)) === "session" && await page.evaluate(() => session.kind === "vverb" && session.unitId === "andare"));
    await page.evaluate(() => { session = null; S.screen = "home"; render(); }); await settle(page);
    check(L("no script errors"), !page.errors.length, page.errors.join("\n"));
    await context.close();
    console.log(`  Verb map checked, ${label}`);
  }
}

/* The Verbs reference's upgrade (from 9.32): the Verb map's squares in each closed row, the sort menu, and Compare in an
   opened row, in each layout, within the layout rules. */
async function referenceUpgrade(browser, origin) {
  for (const [width, height, scheme, label] of [[390, 844, "light", "390×844 light"], [390, 844, "dark", "390×844 dark"], [360, 740, "light", "360×740 light"], [360, 740, "dark", "360×740 dark"], [325, 703, "light", "120% text"]]) {
    const L = (t) => `Verbs reference, ${label}: ${t}`, opts = label === "120% text" ? { zoomOnly: true } : {};
    const { page, context } = await openApp(browser, origin, { width, height, scheme });
    await page.evaluate(() => {
      const T = Date.now(), put = (t, box, due) => { progress.items[pid(vgId("andare", t))] = { box, due, lapses: 0, lastSeen: T - 864e5, lastWrong: 0, seenCount: 5, lastRight: T - 864e5 }; };
      put("presente", 6, T + 9 * 864e5); put("passato_prossimo", 5, T - 3600e3); saveProgress(); render();
    });
    await tap(page, '.tab[data-go="units"]'); await tap(page, '[data-useg="verbs"]'); if (!(await page.$('.ucard [data-ref="vb"]'))) await tap(page, '.ulist [data-upick="vb"]'); await tap(page, '.ucard [data-ref="vb"]');
    const row = await page.evaluate(() => { const d = document.querySelector('details.vref[data-verb="andare"]'), s = d.querySelector("summary"); return { cells: [...s.querySelectorAll(".vref-c .vc")].map(c => c.className.replace(/^vc /, "") + (c.textContent ? ":" + c.textContent : "")), hidden: s.querySelector(".vref-c").getAttribute("aria-hidden"), say: (s.querySelector(".vh") || {}).textContent, lines: s.querySelectorAll("div.small").length, all: document.querySelectorAll("details.vref summary .vref-c").length === VERB_GYM.length }; });
    check(L("each closed row shows the Verb map's squares in place of the line of statuses"), row.all && row.cells.join() === "b5:✓,b5 due:✓,open,lock,lock,lock,lock,lock" && row.hidden === "true" && !row.lines, JSON.stringify(row));
    check(L("…while a screen reader still hears that line, with what is due"), /^presente box 6 ✓ · passato prossimo box 5 ✓, due · imperfetto new · futuro locked/.test(row.say || ""), row.say);
    await layout(page, L("the reference with its squares"), opts);
    // the sort menu
    const order = async (how) => { await page.selectOption("#refSort", how); await settle(page); return page.evaluate(() => ({ rows: [...document.querySelectorAll("details.vref")].map(d => d.dataset.verb), heads: [...document.querySelectorAll("#refResults h2")].map(h => h.textContent), fam: document.querySelectorAll('#refResults [data-vfocus^="vfam:"]').length })); };
    let o = await order("az");
    check(L("sorting A–Z: one list, in alphabetical order, without the family headings"), o.heads.join() === "Verbs, A–Z" && !o.fam && o.rows.join() === await page.evaluate(() => VERB_GYM.map(v => v.it).sort((a, b) => a.localeCompare(b, "it")).join()), JSON.stringify(o.heads));
    o = await order("course");
    check(L("…in course order"), o.heads.join() === "Verbs, in course order" && o.rows.join() === await page.evaluate(() => VERB_GYM.map(v => v.it).join()));
    o = await order("weak");
    check(L("…weakest first: andare (two tenses learned) after the verbs started lower, before those not started"), o.heads.join() === "Verbs, weakest first" && await page.evaluate((rows) => { const avg = (v) => { const b = verbTenses(v).map(i => rec(i.id).box).filter(x => x >= 1); return b.length ? b.reduce((a, x) => a + x, 0) / b.length : Infinity; }; const a = rows.map(x => avg(VERB_GYM.find(v => v.it === x))); return a.every((x, k) => !k || x >= a[k - 1]) && Number.isFinite(a[0]) && a[a.length - 1] === Infinity; }, o.rows));
    await page.fill("#refFilter", "andrò"); await until(() => page.evaluate(() => document.querySelectorAll("#refResults details.vref[open]").length > 0)); await settle(page);
    check(L("…and a filter keeps the order chosen, redrawing only the results"), await page.evaluate(() => document.activeElement.id === "refFilter" && [...document.querySelectorAll("#refResults h2")].map(h => h.textContent).join() === "Verbs, weakest first" && !!document.querySelector('#refResults details.vref[data-verb="andare"][open] .conjtable')));
    await page.fill("#refFilter", ""); await until(() => page.evaluate(() => !document.querySelector("#refResults details.vref[open]")));
    o = await order("family");
    check(L("…and by family again, with Practise this family under each heading"), o.fam === await page.evaluate("Object.keys(VERB_FAMILIES).length") && o.heads.length === o.fam);
    // Compare
    await page.evaluate(() => document.querySelector('details.vref[data-verb="sapere"]').scrollIntoView({ block: "start" }));
    await tap(page, 'details.vref[data-verb="sapere"] summary');
    check(L("an opened row has Compare with another verb, under Practise this verb, closed"), await page.evaluate(() => { const d = document.querySelector('details.vref[data-verb="sapere"] details.vcmp'); return !!d && !d.open && d.previousElementSibling.matches(".vgo") && d.children.length === 1; }));
    await tap(page, 'details.vref[data-verb="sapere"] details.vcmp summary');
    const sugg = await page.evaluate(() => [...document.querySelectorAll('details.vref[data-verb="sapere"] .vcmp-b > .fchips:not(.vcmp-hits) [data-vcmp]')].map(b => b.dataset.vcmp));
    check(L("…offering the verb it is mixed up with first (sapere: conoscere), then those sharing a meaning"), sugg[0] === "conoscere" && await page.evaluate((s) => s.slice(1).every(x => arr(VERB_GYM.find(v => v.it === "sapere").en).some(e => (vgIndex().byGloss[normEn(e)] || []).includes(x))), sugg), JSON.stringify(sugg));
    await tap(page, 'details.vref[data-verb="sapere"] [data-vcmp="conoscere"]');
    const cmp = await page.evaluate(() => {
      const out = document.querySelector('details.vref[data-verb="sapere"] .vcmp-out'), secs = [...out.querySelectorAll(".vcmp-t")];
      const pres = secs[0], tables = pres ? [...pres.querySelectorAll(".conjtable")] : [];
      const said = (el) => [...el.childNodes].map(n => n.nodeType === 3 ? n.nodeValue : n.classList.contains("vh") ? "" : said(n)).join(""); // without what only a screen reader hears
      const bold = (t) => [...t.querySelectorAll("b")].map(said);
      return { secs: secs.length, want: VG_TENSES.filter(t => vgItem("sapere", t) || vgItem("conoscere", t)).length, names: pres && [...pres.querySelectorAll(".vcmp-v")].map(x => x.textContent).join(), boldA: tables[0] && bold(tables[0]), boldB: tables[1] && bold(tables[1]), said: [...out.querySelectorAll(".conjtable b")].every(b => b.querySelector(":scope > .vh") && b.querySelector(":scope > .vh").textContent === " (differs)"),
        stacked: tables.length === 2 && tables[1].getBoundingClientRect().top >= tables[0].getBoundingClientRect().bottom, pressed: document.querySelector('details.vref[data-verb="sapere"] [data-vcmp="conoscere"]').getAttribute("aria-pressed") };
    });
    check(L("…which shows both verbs' tables tense by tense, the chip pressed"), cmp.secs === cmp.want && cmp.names === "sapere,conoscere" && cmp.pressed === "true", JSON.stringify(cmp));
    check(L("…the forms built differently in bold, on both sides, each with “(differs)” for a screen reader (sapete and conoscete, one ending on each stem, not)"), cmp.boldA.join() === "so,sai,sa,sappiamo,sanno" && cmp.boldB.join() === "conosco,conosci,conosce,conosciamo,conoscono" && cmp.said, JSON.stringify(cmp));
    check(L("…one table under the other on a phone"), cmp.stacked);
    await page.fill('details.vref[data-verb="sapere"] .vcmp-in', "potere"); await until(() => page.evaluate(() => !!document.querySelector('details.vref[data-verb="sapere"] .vcmp-hits [data-vcmp="potere"]')));
    check(L("…another verb found by its name, the field keeping the focus"), await page.evaluate(() => document.activeElement.classList.contains("vcmp-in")));
    await page.fill('details.vref[data-verb="sapere"] .vcmp-in', "to work"); await until(() => page.evaluate(() => !!document.querySelector('details.vref[data-verb="sapere"] .vcmp-hits [data-vcmp="lavorare"]')));
    await page.evaluate(() => { document.querySelector('details.vref[data-verb="sapere"]').open = false; });
    await page.evaluate(() => document.querySelector('details.vref[data-verb="parlare"]').scrollIntoView({ block: "start" }));
    await tap(page, 'details.vref[data-verb="parlare"] summary'); await tap(page, 'details.vref[data-verb="parlare"] details.vcmp summary');
    await page.fill('details.vref[data-verb="parlare"] .vcmp-in', "to work"); await until(() => page.evaluate(() => !!document.querySelector('details.vref[data-verb="parlare"] .vcmp-hits [data-vcmp="lavorare"]')));
    await tap(page, 'details.vref[data-verb="parlare"] .vcmp-hits [data-vcmp="lavorare"]');
    check(L("…and two verbs of one pattern (parlare, lavorare) show nothing in bold"), await page.evaluate(() => { const out = document.querySelector('details.vref[data-verb="parlare"] .vcmp-out'); return out.querySelectorAll(".vcmp-t").length === 8 && !out.querySelector(".conjtable b"); }));
    await layout(page, L("the reference with a comparison open"), opts);
    check(L("an opened row starts with its gerund and participle (9.33)"), await page.evaluate(() => (document.querySelector('details.vref[data-verb="parlare"] .vger') || {}).textContent === "gerundio: parlando · participio: parlato"));
    check(L("…and a verb with prepositions, under its name, its Takes lines (9.33)"), await page.evaluate(() => { const t = document.querySelector('details.vref[data-verb="parlare"] .vtakes'); return !!t && t.querySelector(".eyebrow").textContent === "Takes" && t.querySelector(".vtk .it b").textContent === "di" && /We're talking about football/.test(t.textContent) && t === document.querySelector('details.vref[data-verb="parlare"] summary').nextElementSibling; }));
    check(L("…and a ninth table, the passato remoto, for reading, with what it is for (9.33)"), await page.evaluate(() => { const row = document.querySelector('details.vref[data-verb="parlare"]'), lab = [...row.querySelectorAll(":scope > .small.muted")].find(d => d.textContent === "passato remoto · for reading"); if (!lab) return false; const t = lab.nextElementSibling.querySelector(".conjtable") || lab.nextElementSibling; return /parlai/.test(t.textContent) && /parlarono/.test(t.textContent) && /recognise rather than use/.test(row.textContent); }));
    // the Compound tenses (from 9.33): closed under the eight tables, drawn when opened, five tables built by compoundForms with their sentences
    check(L("an opened row has Compound tenses under its eight tables, closed and not yet drawn"), await page.evaluate(() => { const d = document.querySelector('details.vref[data-verb="parlare"] details.vcg'); return !!d && !d.open && d.children.length === 1 && d.querySelector("summary").textContent === "Compound tenses"; }));
    await page.evaluate(() => document.querySelector('details.vref[data-verb="parlare"] details.vcg').scrollIntoView({ block: "center" }));
    await tap(page, 'details.vref[data-verb="parlare"] details.vcg summary');
    const cg = await page.evaluate(() => {
      const d = document.querySelector('details.vref[data-verb="parlare"] details.vcg'), secs = [...d.querySelectorAll(".vcg-t")], v = vgVerbNamed("parlare");
      const cells = (t) => [...t.querySelectorAll(".conjtable > div")].map(r => r.textContent.slice(r.querySelector("span").textContent.length).trim());
      return { heads: secs.map(x => x.querySelector("h4").textContent), right: secs.every((x, k) => cells(x).join() === compoundForms(v, COMPOUND_TENSES[k]).join()), persons: secs[3] && secs[3].querySelector(".conjtable span").textContent,
        sentences: secs.map(x => x.querySelectorAll(".fb-ctx").length), underlined: d.querySelectorAll("u.irr").length };
    });
    check(L("…opened, the five compound tenses in order, each table as compoundForms builds it, the subjunctives labelled che io…"), cg.heads.join() === "trapassato prossimo,futuro anteriore,condizionale passato,congiuntivo passato,congiuntivo trapassato" && cg.right && cg.persons === "che io", JSON.stringify(cg));
    check(L("…with the example sentences under each table, and nothing underlined for a regular participle"), cg.sentences.join() === "2,2,2,2,2" && !cg.underlined, JSON.stringify(cg));
    await layout(page, L("the reference with its compound tenses open"), opts);
    if (label === "390×844 light") {
      await page.setViewportSize({ width: 700, height: 900 }); await settle(page);
      check("Verbs reference, 700 px wide: Compare puts the two tables side by side", await page.evaluate(() => { const t = [...document.querySelector('details.vref[data-verb="parlare"] .vcmp-t').querySelectorAll(".conjtable")]; return t.length === 2 && Math.abs(t[0].getBoundingClientRect().top - t[1].getBoundingClientRect().top) < 2 && t[1].getBoundingClientRect().left > t[0].getBoundingClientRect().right; }));
      await page.setViewportSize({ width, height }); await settle(page);
    }
    check(L("no script errors"), !page.errors.length, page.errors.join("\n"));
    await context.close();
    console.log(`  Verbs reference upgrade checked, ${label}`);
  }
}

/* The Verb sprint (from 9.32): reached from Units' Verbs card and from the Verbs reference, in each layout, played by typing
   with a stand-in for its clock (window.__t, moved by the test), so no check waits a minute; what it keeps, and leaving it. */
async function sprint(browser, origin) {
  for (const [width, height, scheme, label] of [[390, 844, "light", "390×844 light"], [390, 844, "dark", "390×844 dark"], [360, 740, "light", "360×740 light"], [360, 740, "dark", "360×740 dark"], [325, 703, "light", "120% text"]]) {
    const L = (t) => `Verb sprint, ${label}: ${t}`, opts = label === "120% text" ? { zoomOnly: true } : {};
    const { page, context } = await openApp(browser, origin, { width, height, scheme });
    await page.evaluate(() => { window.__t = 0; sprintClock.now = () => window.__t; Store.remove("itapp.vgmiss.v1"); VG_MISS = null; });
    const kept = () => page.evaluate(async () => { await Store.flush(); return JSON.stringify([Store.get("itapp.sprint.v1"), Store.get("itapp.vgmiss.v1")]); });
    const progressBefore = await savedProgress(page);
    await tap(page, '.tab[data-go="units"]'); await tap(page, '[data-useg="verbs"]'); if (!(await page.$('.ucard [data-go="sprint"]'))) await tap(page, '.ulist [data-upick="vb"]');
    await tap(page, '.ucard [data-go="sprint"]');
    const opened = await page.evaluate(() => ({ screen: S.screen, tab: (document.querySelector('.tab[aria-current="page"]') || {}).dataset?.go, start: !!document.querySelector('[data-act="spStart"]:not([disabled])'), len: (document.querySelector('[data-splen][aria-pressed="true"]') || {}).dataset?.splen, text: document.querySelector(".sp-info").textContent }));
    check(L("Units › Verbs › Sprint opens its screen: the length, the best (none yet) and Start"), opened.screen === "sprint" && opened.tab === "units" && opened.start && opened.len === "60" && /Best for 60 seconds: none yet/.test(opened.text), JSON.stringify(opened));
    await layout(page, L("the sprint's first screen"), opts);
    await tap(page, '.hdr .back');
    check(L("…its back arrow returns to Units"), (await screen(page)) === "units");
    await tap(page, '.ucard [data-ref="vb"]'); await tap(page, '.vtools [data-go="sprint"]');
    check(L("the Verbs reference's Sprint opens it too"), (await screen(page)) === "sprint");
    await tap(page, '[data-splen="90"]');
    check(L("choosing 90 s says the best for 90 seconds"), await page.evaluate(() => document.querySelector('[data-splen="90"]').getAttribute("aria-pressed") === "true" && /Best for 90 seconds/.test(document.querySelector(".sp-info").textContent)));
    await tap(page, '[data-splen="60"]');
    await tap(page, '[data-act="spStart"]');
    const run = await page.evaluate(() => ({ phase: SP && SP.phase, bar: !!document.querySelector(".tabbar"), focus: document.activeElement.id, clock: document.getElementById("spClock").textContent, prompt: document.getElementById("spPrompt").textContent, want: `${SP.cur.i.it} · ${vgPerson(SP.cur.i.tense, SP.cur.p)} · ${TENSE_LABEL[SP.cur.i.tense]}` }));
    check(L("Start: the clock at 60, no tab bar, the field focused, and a prompt like “andare · noi · futuro”"), run.phase === "run" && !run.bar && run.focus === "spAnswer" && run.clock === "60" && run.prompt.startsWith(run.want), JSON.stringify(run));
    await layout(page, L("a sprint under way"), opts);
    // right, by typing
    // typed as a learner types it, one accepted answer (sono stato for the table's sono stato/a), never the table's own spelling
    const { typed, form: right } = await page.evaluate(() => ({ typed: vgAcc(SP.cur.i, SP.cur.p)[0], form: SP.cur.i.forms[SP.cur.p] }));
    const first = await page.evaluate(() => SP.cur.i.it);
    await page.evaluate(() => { window.__t = 4000; spTick(); });
    await page.type("#spAnswer", typed); await page.keyboard.press("Enter"); await settle(page);
    const r1 = await page.evaluate(() => ({ score: document.getElementById("spScore").textContent, last: document.getElementById("spLast").textContent, focus: document.activeElement.id, value: document.getElementById("spAnswer").value, verb: SP.cur.i.it, clock: document.getElementById("spClock").textContent }));
    check(L("a right answer typed with Enter: the score goes up and the next form comes at once, the field empty and still focused"), r1.score === "1 right" && r1.last.includes(right) && r1.focus === "spAnswer" && r1.value === "" && r1.verb !== first && r1.clock === "56", JSON.stringify(r1));
    // an accent key types into the field
    await page.click('.accentbar [data-ch="ò"]');
    check(L("an accent key types into the sprint's field"), (await page.inputValue("#spAnswer")) === "ò");
    await page.fill("#spAnswer", "");
    // wrong, by typing
    const missed = await page.evaluate(() => ({ form: SP.cur.i.forms[SP.cur.p], shown: vgPerson(SP.cur.i.tense, SP.cur.p) + " " + SP.cur.i.forms[SP.cur.p], why: (() => { const d = document.createElement("div"); d.innerHTML = spWhy(SP.cur); return d.textContent; })(), id: SP.cur.i.id, p: SP.cur.p }));
    await page.type("#spAnswer", "zzz"); await page.keyboard.press("Enter"); await settle(page);
    await page.evaluate(() => { window.__t = 34000; spTick(); }); await settle(page);
    const w = await page.evaluate(() => { const f = document.querySelector(".spfix"); return { phase: SP.phase, title: f && f.querySelector(".fb-title").textContent, text: f && f.textContent.replace(/\u2011/g, "-"), /* the screen's non-breaking hyphens, as plain ones */ clock: document.getElementById("spClock").textContent, focus: document.activeElement.dataset.act, input: document.getElementById("spAnswer").disabled && document.getElementById("spAnswer").value }; });
    check(L("a wrong answer: “Not quite” with ✕, the right form, what was typed and why, Next focused"), w.phase === "wrong" && w.title === "Not quite" && w.text.includes("Answer: " + missed.shown) && w.text.includes("You typed: zzz") && missed.why.length > 10 && w.text.includes(missed.why) && w.focus === "spNext" && w.input === "zzz", JSON.stringify(w));
    check(L("…and the clock stops while it shows (still 56 thirty seconds later)"), w.clock === "56");
    await layout(page, L("a sprint's wrong answer"), opts);
    await page.keyboard.press("Enter"); await settle(page);
    check(L("Enter moves on, the clock going again from where it stopped"), await page.evaluate(() => SP.phase === "run" && document.activeElement.id === "spAnswer" && Math.ceil(spLeft() / 1000) === 56));
    await page.evaluate(() => { window.__t = 34000 + 57000; spTick(); }); await settle(page);
    const done = await page.evaluate(() => ({ title: (document.querySelector("h1") || {}).textContent, bigs: [...document.querySelectorAll(".sumcard .big")].map(b => b.textContent), best: !!document.querySelector(".sp-best"), rows: [...document.querySelectorAll(".mrow")].map(r => r.textContent), bar: !!document.querySelector(".tabbar") }));
    check(L("when the clock runs out: Time's up, 1 right, 50% accuracy, a new best, and the form missed with what was typed"), done.title === "Time's up" && done.bigs.join() === "1,50%,1" && done.best && done.rows.length === 1 && done.rows[0].includes(missed.form) && done.rows[0].includes("You typed zzz") && !done.bar, JSON.stringify(done));
    const k = JSON.parse(await kept());
    check(L("…the best kept on this device, and the form missed noted as a weak spot"), JSON.stringify(k[0]) === JSON.stringify({ 60: 1, len: 60 }) && Array.isArray(k[1]) && k[1].length === 1 && k[1][0][0] === missed.id.replace(/^vg-|-[a-z_]+$/g, "") && k[1][0][2] === missed.p, JSON.stringify(k));
    check(L("…and saved progress is untouched"), (await savedProgress(page)) === progressBefore);
    await layout(page, L("the sprint's end"), opts);
    await page.evaluate(() => { Object.defineProperty(document, "hidden", { configurable: true, get: () => true }); document.dispatchEvent(new Event("visibilitychange")); delete document.hidden; }); await settle(page);
    check(L("putting the app away on the end screen keeps it"), await page.evaluate(() => SP && SP.phase === "done" && document.querySelector("h1").textContent === "Time's up"));
    await tap(page, '[data-act="spPractise"]');
    check(L("Practise these starts an ordinary Verbs session of the verb tense missed"), (await screen(page)) === "session" && await page.evaluate((id) => session.kind === "vsprint" && session.queue.every(q => q.ex.item.id === id), missed.id));
    await page.evaluate(() => { session = null; S.screen = "reference"; S.refUnit = "vb"; render(); }); await settle(page);
    // leaving mid-round keeps nothing: the back button, ✕, and the app put away
    const before = await kept();
    await tap(page, '.vtools [data-go="sprint"]'); await tap(page, '[data-act="spStart"]');
    await page.fill("#spAnswer", "zzz"); await page.keyboard.press("Enter"); await settle(page);
    await page.goBack(); await settle(page);
    check(L("the back button mid-round leaves the sprint for the Verbs reference"), (await screen(page)) === "reference" && await page.evaluate("SP === null"));
    await tap(page, '.vtools [data-go="sprint"]'); await tap(page, '[data-act="spStart"]'); await tap(page, '[data-act="spQuit"]');
    check(L("✕ stops it, back on the first screen, saying nothing was kept"), await page.evaluate(() => S.screen === "sprint" && SP === null && /nothing from it was kept/.test(document.querySelector(".flash").textContent)));
    await tap(page, '[data-act="spStart"]');
    await page.evaluate(() => { Object.defineProperty(document, "hidden", { configurable: true, get: () => true }); document.dispatchEvent(new Event("visibilitychange")); delete document.hidden; }); await settle(page);
    check(L("putting the app away mid-round ends it too"), await page.evaluate(() => SP === null && /put away/.test(document.querySelector(".flash").textContent)));
    check(L("…and none of the three kept anything"), (await kept()) === before);
    // Settings, and a damaged value
    await page.evaluate(() => { S.screen = "settings"; render(); }); await settle(page);
    await page.selectOption("#s-sprintLen", "120");
    await page.evaluate(() => { S.screen = "sprint"; render(); }); await settle(page);
    check(L("Settings › Verb sprint length chooses it too"), await page.evaluate(() => document.querySelector('[data-splen="120"]').getAttribute("aria-pressed") === "true"));
    await saveText(page, "itapp.sprint.v1", "{\"60\": \"lots\", \"len\": 45"); await page.reload(); await page.waitForFunction(ready);
    await page.evaluate(() => { S.screen = "sprint"; render(); }); await settle(page);
    check(L("a damaged itapp.sprint.v1 is harmless: 60 seconds, no best"), await page.evaluate(() => document.querySelector('[data-splen="60"]').getAttribute("aria-pressed") === "true" && /none yet/.test(document.querySelector(".sp-info").textContent)));
    check(L("…and is never part of progress"), await page.evaluate(() => !/sprint/.test(JSON.stringify(progress)) && !/sprint/.test(backupText())));
    await page.evaluate(() => { const put = IDBObjectStore.prototype.put; IDBObjectStore.prototype.put = function (v, k) { if (k === "itapp.sprint.v1") throw new DOMException("no room", "QuotaExceededError"); return put.call(this, v, k); }; window.__t = 0; sprintClock.now = () => window.__t; });
    await tap(page, '[data-act="spStart"]');
    await page.fill("#spAnswer", await page.evaluate(() => vgAcc(SP.cur.i, SP.cur.p)[0])); await page.keyboard.press("Enter");
    await page.evaluate(() => { window.__t = 61000; spTick(); }); await settle(page);
    check(L("a device that refuses to store itapp.sprint.v1: the round still ends with its score, and no script error"), !page.errors.length && await page.evaluate(() => SP && SP.phase === "done" && SP.right === 1 && document.querySelector("h1").textContent === "Time's up"), page.errors.join("\n"));
    check(L("no script errors"), !page.errors.length, page.errors.join("\n"));
    await context.close();
    console.log(`  Verb sprint checked, ${label}`);
  }
  { // room above the keyboard, at Pixel 8 size, as for every typed question
    const { page, context } = await openApp(browser, origin, { width: 412, height: 915, scheme: "light" });
    await page.evaluate(() => { S.screen = "sprint"; render(); }); await settle(page);
    await tap(page, '[data-act="spStart"]');
    const bottom = await page.evaluate(() => Math.max(document.querySelector('[data-act="spCheck"]').getBoundingClientRect().bottom, document.querySelector('[data-act="spGiveup"]').getBoundingClientRect().bottom));
    check(`Verb sprint: Don't know and Check end within the top 460 px at 412 × 915, above a Pixel 8's keyboard (${Math.round(bottom)})`, bottom <= 460);
    await context.close();
  }
}

/* Storage (from 9.26): Your data's Storage card and Today's notices about where progress is kept, in each layout.
   What the storage does is tools/test-storage.js's; this is how it is shown. Each case is set up by a script run before
   the page's own: a device that had progress before 9.26 (so the first opening moves it), one with no IndexedDB, and
   one whose IndexedDB can't be opened once the move has been made. */
async function storage(browser, origin) {
  const BEFORE = `if (!localStorage.getItem("ripasso.boot.v1") && !localStorage.getItem("itapp.progress.v1")) localStorage.setItem("itapp.progress.v1", JSON.stringify({ v: 2, items: {}, days: {}, flags: {}, settings: {}, updatedAt: 1 }));`;
  const NO_IDB = `Object.defineProperty(window, "indexedDB", { get() { return undefined; }, configurable: true });`;
  const LOST_AFTER = BEFORE + `if (/"idb":[0-9]/.test(localStorage.getItem("ripasso.boot.v1") || "")) { ${NO_IDB} }`;
  const notice = (page) => page.evaluate(() => { const all = [...document.querySelectorAll("#app .notice")]; return all.length === 1 ? all[0].id + ": " + all[0].textContent : all.length + " notices"; });
  const card = async (page) => { await page.evaluate(() => { S.screen = "data"; S.report = null; render(); }); await page.waitForFunction(() => { const e = document.getElementById("store-use"); return e && e.textContent; }, null, { timeout: 5000 }).catch(() => { }); return (await page.textContent("#sec-storage")).replace(/\s+/g, " ").trim(); };
  for (const [width, height, scheme, label] of [[390, 844, "light", "390×844 light"], [360, 740, "dark", "360×740 dark"], [325, 703, "light", "120% text"]]) {
    const L = (t) => `Storage, ${label}: ${t}`, opts = label === "120% text" ? { zoomOnly: true } : {};
    { // the usual case, on a device that had progress before 9.26
      const { page, context } = await openApp(browser, origin, { width, height, scheme, init: BEFORE });
      check(L("with the data in IndexedDB, Today has no notice about storage"), !/n-store/.test(await notice(page)), await notice(page));
      const text = await card(page);
      check(L("Your data has the Storage card straight after Sync"), await page.evaluate(() => { const s = [...document.querySelectorAll("#app .dsec")].map(e => e.id); return s[0] === "sec-sync" && s[1] === "sec-storage"; }));
      check(L("it names the storage, what is saved and the room left, and when the data was moved"), /^Storage Saved in this device's database \(IndexedDB\)\. \d+(\.\d)? (KB|MB) saved, with room for about \d+(\.\d)? (MB|GB) more\. Moved here from the browser's older storage on /.test(text), text);
      check(L("it offers Merge in the copy from before the move, as a secondary button"), await page.evaluate(() => { const b = document.querySelector('#sec-storage [data-act="mergeOld"]'); return !!b && !b.classList.contains("primary") && /Merge in the copy from before the move/.test(b.textContent); }));
      await layout(page, L("Your data"), opts);
      // an older version saves to the old copy: Today's notice, with its two buttons
      await page.evaluate(() => localStorage.setItem("itapp.progress.v1", JSON.stringify({ v: 2, items: { "zz-older": { box: 1, due: 1, lapses: 0, lastSeen: Date.now(), lastWrong: 0, seenCount: 1, lastRight: 1 } }, days: {}, flags: {}, settings: {}, updatedAt: Date.now() })));
      await page.reload(); await page.waitForFunction(ready);
      await page.waitForFunction(() => Store.status().oldChanged, null, { timeout: 15000 }).catch(() => { });
      const n = await notice(page);
      check(L("when an older version has saved to the old copy, Today's one notice says so, with Merge it in and Later"), /^n-store: Progress saved by an older version/.test(n) && await page.evaluate(() => { const b = [...document.querySelectorAll("#n-store button")]; return b.length === 2 && b[0].classList.contains("primary") && b[0].dataset.act === "mergeOld" && b[1].dataset.act === "oldLater"; }), n);
      await layout(page, L("Today with that notice"), opts);
      await tap(page, '#n-store [data-act="mergeOld"]');
      check(L("Merge it in opens Your data, which says it is merged in"), (await screen(page)) === "data" && /merged in/.test(await page.textContent("#sec-sync")) && await page.evaluate(() => !!progress.items["zz-older"]));
      await layout(page, L("Your data after merging"), opts);
      check(L("no script errors"), !page.errors.length, page.errors.join("\n"));
      await context.close();
    }
    { // no IndexedDB: saving the older way
      const { page, context } = await openApp(browser, origin, { width, height, scheme, init: NO_IDB });
      const n = await notice(page);
      check(L("without IndexedDB, Today's one notice says Saving the older way, with Got it"), /^n-store: Saving the older way/.test(n) && await page.evaluate(() => { const b = [...document.querySelectorAll("#n-store button")]; return b.length === 1 && b[0].classList.contains("primary") && b[0].dataset.act === "storeSeen"; }), n);
      await layout(page, L("Today, saving the older way"), opts);
      check(L("…and the Storage card says so, with no move or old copy to speak of"), /^Storage Saved in the browser's older storage, as before version 9\.26\. .* Ripasso will try again each time it opens\. \d+(\.\d)? (KB|MB) saved, with room for about \d+(\.\d)? MB more\.$/.test(await card(page)), await card(page));
      await layout(page, L("Your data, saving the older way"), opts);
      check(L("no script errors, saving the older way"), !page.errors.length, page.errors.join("\n"));
      await context.close();
    }
    { // the move made, and IndexedDB can't be opened: not saving
      const { page, context } = await openApp(browser, origin, { width, height, scheme, init: LOST_AFTER });
      const n = await notice(page);
      check(L("when the saved progress can't be opened, Today's one notice says so, with Try again"), /^n-store: Saved progress couldn't be opened/.test(n) && await page.evaluate(() => { const b = [...document.querySelectorAll("#n-store button")]; return b.length === 1 && b[0].dataset.act === "reloadApp"; }), n);
      await layout(page, L("Today, not saving"), opts);
      check(L("…and the Storage card says it isn't saving"), /^Storage Not saving: this device's database \(IndexedDB\), where your progress is kept, couldn't be opened\./.test(await card(page)), await card(page));
      await layout(page, L("Your data, not saving"), opts);
      check(L("no script errors, not saving"), !page.errors.length, page.errors.join("\n"));
      await context.close();
    }
    console.log(`  Storage checked, ${label}`);
  }
}

async function tour(page, label, opts = {}) {
  const L = (s) => `${label} ${s}`;
  // Today
  check(L("Today is the first screen, with the Today tab current"), (await screen(page)) === "home" && await page.$('.tab[data-go="home"][aria-current="page"]'));
  check(L("Today has the Continue card and the four tiles"), await page.$('.hero[data-start="continue"]') && (await page.$$('.tile[data-start]')).length === 4 && await page.$('[data-start="wild"]'));
  await layout(page, L("Today"), opts);
  // Units, its filter and the unit screen
  await tap(page, '.tab[data-go="units"]');
  check(L("the Units tab opens Units"), (await screen(page)) === "units" && await page.$('.tab[data-go="units"][aria-current="page"]'));
  await layout(page, L("Units"), opts);
  await tap(page, '[data-useg="vocab"]');
  const vocab = await listedUnits(page);
  check(L("the Vocab filter lists the vocab packs"), vocab.length && vocab.every(id => /^fc/.test(id)), vocab.join());
  await tap(page, '[data-useg="verbs"]');
  check(L("the Verbs filter lists the Verbs unit"), (await listedUnits(page)).join() === "vb");
  await tap(page, '[data-useg="grammar"]');
  check(L("the current unit's card has Practise and Read lesson"), await page.$('.ucard [data-unit="u05"]') && await page.$('.ucard [data-ref="u05"][data-tab="lesson"]'));
  await tap(page, '.ucard [data-ref="u05"]');
  check(L("Read lesson opens the unit's lesson, with Units still the current tab"), (await screen(page)) === "reference" && await page.$(".lesson") && await page.$('.tab[data-go="units"][aria-current="page"]'));
  const chips = await page.$$(".chips .chip"), secs = await page.$$(".lsec");
  check(L("there is one section chip per lesson section"), chips.length && chips.length === secs.length, `${chips.length} chips, ${secs.length} sections`);
  await tap(page, '.chips .chip[data-lsec="3"]'); await settle(page);
  check(L("a section chip jumps to its section and is marked as the one in view"), await page.$('.chips .chip[data-lsec="3"][aria-current="true"]') && await page.evaluate(() => { const t = document.getElementById("lsec-3").getBoundingClientRect().top; return t > 0 && t < 260; }));
  await layout(page, L("Lesson"), opts);
  await tap(page, '[data-reftab="glossary"]');
  check(L("the Glossary tab shows the filter and the unit's items"), await page.$("#refFilter") && await page.$(".gloss"));
  await layout(page, L("Glossary"), opts);
  // the place in a long glossary (from 9.54, when its rows out of sight have only about their height): the row at the top of the screen stays there
  await page.evaluate(async () => { // down to the 200th row a few at a time, as a finger would, so the rows passed have been laid out
    const all = document.querySelectorAll(".gitem"), drawn = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    for (let i = 0; i <= 200; i += 4) { all[i].scrollIntoView(); await drawn(); }
  }); await settle(page);
  const place = () => page.evaluate(() => Math.round(10 * document.querySelectorAll(".gitem")[200].getBoundingClientRect().top) / 10);
  const at = await place(), near = (top) => Math.abs(top - at) <= 3;
  await page.evaluate("render()"); await settle(page);
  const redrawn = await place();
  check(L("a glossary drawn again stays at the same row"), Math.abs(at) < 60 && near(redrawn), `its top at ${at} px, then ${redrawn}`);
  await tap(page, '.tab[data-go="home"]'); await tap(page, '.tab[data-go="units"]'); await tap(page, '.ucard [data-ref="u05"]'); await tap(page, '[data-reftab="glossary"]'); await settle(page);
  const back = await place();
  check(L("…and on coming back to it from Today"), near(back), `its top at ${at} px, then ${back}`);
  await tap(page, '.hdr .back[data-go="units"]');
  check(L("the back arrow returns to Units"), (await screen(page)) === "units");
  await tap(page, '.ulist [data-upick="u02"]');
  check(L("tapping another unit's card opens it in place, with Practise and Read lesson"), (await screen(page)) === "units" && (await page.$$(".ucard")).length === 1 && await page.$('.ucard [data-unit="u02"]') && await page.$('.ucard [data-ref="u02"][data-tab="lesson"]'));
  await layout(page, L("Units, another card open"), opts);
  await tap(page, '.ucard [data-ref="u02"]');
  check(L("its Read lesson opens that unit"), (await screen(page)) === "reference" && (await page.evaluate("S.refUnit")) === "u02");
  check(L("another unit offers Make this my Continue unit"), await page.$('[data-setunit="u02"]'));
  // Rules and Look up
  await tap(page, '.tab[data-go="rules"]');
  check(L("the Rules tab opens Rules"), (await screen(page)) === "rules" && (await page.$$(".rule")).length > 10);
  await layout(page, L("Rules"), opts);
  await tap(page, '.tab[data-go="lookup"]');
  await page.fill("#lookupBox", "andare"); await page.waitForSelector("#lookupResults .hit", { timeout: 3000 }).catch(() => { }); // results come once typing pauses
  check(L("Look up finds andare, and the search box keeps the focus"), (await screen(page)) === "lookup" && (await page.$$(".hit")).length > 0 && (await page.evaluate(() => document.activeElement && document.activeElement.id)) === "lookupBox");
  await layout(page, L("Look up"), opts);
  // You and its sub-screens
  await tap(page, '.tab[data-go="you"]');
  check(L("the You tab opens You"), (await screen(page)) === "you" && await page.$('[data-appearance="auto"]'));
  await layout(page, L("You"), opts);
  await tap(page, '.statcard[data-go="stats"]');
  check(L("the Stats card opens Stats, with You still the current tab"), (await screen(page)) === "stats" && await page.$('.tab[data-go="you"][aria-current="page"]'));
  check(L("Stats shows the next 7 days: seven columns and a table by kind"), (await page.$$(".fc-plot .fc-col")).length === 7 && (await page.$$(".fc-table tbody tr")).length === 7);
  await layout(page, L("Stats"), opts);
  await tap(page, '.hdr .back[data-go="you"]');
  await tap(page, '.srow[data-go="settings"]:not([data-to])');
  check(L("More settings opens Settings with all 14 options"), (await screen(page)) === "settings" && (await page.$$("select[data-set]")).length === 14 && !!(await page.$('select[data-set="verbTenseCap"]'))); // from 9.31, Open new tenses up to
  await layout(page, L("Settings"), opts);
  await tap(page, '.hdr .back[data-go="you"]');
  await tap(page, '.srow[data-to="sec-flags"]');
  check(L("Flagged items opens Your data at the flagged items"), (await screen(page)) === "data" && await page.evaluate(() => { const t = document.getElementById("sec-flags").getBoundingClientRect().top; return t >= -1 && t < 100; }));
  check(L("Your data keeps backup, import and Reset all progress"), await page.$('[data-act="exportProgress"]') && await page.$('[data-act="importProgress"]') && await page.$('[data-act="reset"]'));
  await layout(page, L("Your data"), opts);
  await tap(page, '.hdr .back[data-go="you"]');
  await tap(page, '.srow[data-to="sec-packs"]');
  check(L("Content packs opens Your data with the packs section open"), (await screen(page)) === "data" && await page.evaluate(() => document.getElementById("sec-packs").open));
  await tap(page, '.tab[data-go="home"]');
  check(L("the Today tab returns to Today"), (await screen(page)) === "home");
  // A practice session and its answer panel
  await tap(page, '.hero[data-start="continue"]');
  check(L("Continue starts a session with no tab bar"), (await screen(page)) === "session" && !(await page.$(".tabbar")));
  for (let step = 0; step < 4; step++) {
    const mode = await page.evaluate(() => current().ex.mode);
    if (mode === "typed") { await page.fill("#answer", "zzzz"); await tap(page, '[data-act="check"]'); }
    else if (mode === "options") { const wrong = await page.evaluate(() => { const ex = current().ex; return ex.options.find(o => o !== ex.correct); }); await page.click(`[data-opt="${wrong.replace(/["\\]/g, "\\$&")}"]`); }
    else if (mode === "vintro") { await tap(page, '[data-act="introDone"]'); continue; }
    else await page.evaluate(() => finishAnswer(false, "", ""));
    await settle(page);
    const p = await page.evaluate(() => { const fb = document.querySelector(".fb"), c = document.querySelector('.fb [data-act="continue"]'); if (!fb || !c) return null; const r = c.getBoundingClientRect(); return { title: fb.querySelector(".fb-title").textContent, onScreen: r.top >= 0 && r.bottom <= window.innerHeight + 0.5, icon: !!fb.querySelector(".fb-icon svg") }; });
    check(L(`after Check (${mode}) the answer panel shows its heading and icon, with Continue on screen`), p && /^(Not quite|Correct)$/.test(p.title) && p.icon && p.onScreen, JSON.stringify(p));
    await tap(page, '[data-act="continue"]');
    if ((await screen(page)) !== "session") break;
  }
  if ((await screen(page)) === "session") { await tap(page, '[data-go="quit"]'); }
  else await tap(page, '[data-go="home"]');
  check(L("leaving a session returns to Today with the tab bar"), (await screen(page)) === "home" && await page.$(".tabbar"));
  // the summary at the end of a session: Another round beside Back to Today
  await tap(page, '.hero[data-start="continue"]');
  await page.evaluate(() => { for (let n = 0; S.screen === "session" && n < 300; n++) { if (!S.feedback) finishAnswer(true, "", ""); continueSession(); } render(); });
  const sb = await page.evaluate(() => { const a = document.querySelector('.sumbtns [data-act="again"]'), h = document.querySelector('.sumbtns [data-go="home"]'); if (!a || !h) return null; const ra = a.getBoundingClientRect(), rh = h.getBoundingClientRect(); return { level: Math.abs(ra.top - rh.top) < 1, order: ra.right <= rh.left, tabbar: !!document.querySelector(".tabbar") }; });
  check(L("the summary has Another round and Back to Today side by side, and no tab bar"), sb && sb.level && sb.order && !sb.tabbar, JSON.stringify(sb));
  await layout(page, L("Summary"), opts);
  await tap(page, '[data-go="home"]');
  check(L("Back to Today returns to Today"), (await screen(page)) === "home");
}

/* ---------- Read the rule and Practise this section (from 9.6) ---------- */
async function readTheRule(browser, origin) {
  const said = (page) => page.evaluate(() => window.__said.slice());
  for (const [width, height, scheme, label] of [[390, 844, "light", "390×844 light"], [360, 740, "dark", "360×740 dark"], [325, 703, "light", "120% text"]]) {
    const L = (t) => `Read the rule, ${label}: ${t}`;
    const { page, context } = await openApp(browser, origin, { width, height, scheme, init: fakeSpeech(VOICES) });
    // the items: new and learned ones with a link, one left unlinked, one linked to a long section, one whose section links to another unit's
    const ids = await page.evaluate(() => {
      const linked = (u) => (content.byUnit[u] || []).filter(i => itemSection(i.id) && itemSection(i.id).unit === u);
      const textOf = (at) => JSON.stringify(lessonOf(content.unitById[at.unit]).sections[at.index].b).length;
      const unlinked = Object.entries(ITEM_SECTIONS).flatMap(([u, m]) => Object.keys(m).filter(id => m[id] === null))[0];
      return {
        fresh: linked("u05").find(i => !progress.items[pid(i.id)]).id,
        learned: linked("u05").find(i => (progress.items[pid(i.id)] || {}).box >= 3).id,
        unlinked, card: content.byUnit.fc01[0].id,
        long: linked("u05").sort((a, b) => textOf(itemSection(b.id)) - textOf(itemSection(a.id)))[0].id,
        xref: Object.values(content.items).find(i => { const at = itemSection(i.id); return at && /\[\[\w+#\d+\|/.test(JSON.stringify(lessonOf(content.unitById[at.unit]).sections[at.index].b)) && /\[\[\w+\|/.test(JSON.stringify(lessonOf(content.unitById[at.unit]).sections[at.index].b)); }) || null,
      };
    });
    if (ids.xref) ids.xref = ids.xref.id;
    // a session of two exercises, the first for id with its record as saved; then answered right or wrong
    const start = (id) => page.evaluate((id) => {
      const other = content.byUnit.u05.find(i => i.id !== id && itemSection(i.id)), mk = (it) => ({ ex: makeExercise(it, rec(it.id)), repeat: false });
      session = { kind: "unit", unitId: "u05", queue: [mk(content.items[id]), mk(other)], pos: 0, done: 0, total: 2, correct: 0, answered: 0, xp: 0, promoted: 0, missed: [], missedIds: new Set(), finished: false };
      S.screen = "session"; S.feedback = null; S.rule = null; S.leaveAsk = false; S.retry = null; resetExState(); render(); window.scrollTo(0, 0);
    }, id);
    const answer = async (ok) => { await page.evaluate((ok) => finishAnswer(ok, "", ok ? "" : "zzz"), ok); await settle(page); };
    const ruleText = () => page.evaluate(() => { const b = document.querySelector('.fb [data-act="rule"]'); return b ? b.textContent.replace(/\u2011/g, "-").trim() : null; }); // a word ending's hyphen is drawn unbreakable
    const expect = (id) => page.evaluate((id) => { const at = itemSection(id), L = lessonOf(content.unitById[at.unit]); return `Read the rule: ${at.index + 1} · ${plainText(L.sections[at.index].h)}`; }, id);
    const snap = () => page.evaluate(() => JSON.stringify({ pos: session.pos, done: session.done, answered: session.answered, correct: session.correct, xp: session.xp, queue: session.queue.map(q => q.ex.item.id + ":" + q.ex.typeKey + ":" + !!q.repeat), fb: [S.feedback.ok, S.feedback.given, S.feedback.intro], screen: S.screen, saved: localStorage.getItem("itapp.progress.v1") }));
    const sheet = () => page.evaluate(() => {
      const bg = document.getElementById("ruleBg"), k = bg && bg.querySelector(".rulesheet"), body = k && k.querySelector(".rs-body");
      if (!k) return null;
      const r = k.getBoundingClientRect(), small = [...k.querySelectorAll("button")].filter(b => b.offsetParent !== null).map(b => b.getBoundingClientRect()).filter(c => c.width < 43.5 || c.height < 43.5).length;
      return { title: k.querySelector("#rule-t").textContent.replace(/\u2011/g, "-").replace(/\s+/g, " ").trim(), eyebrow: k.querySelector(".eyebrow").textContent, inside: r.top >= -0.5 && r.bottom <= window.innerHeight + 0.5 && r.left >= -0.5 && r.right <= window.innerWidth + 0.5,
        focus: k.contains(document.activeElement), behind: [...app.children].filter(c => c !== bg).every(c => c.inert), small, sideways: body.scrollWidth > body.clientWidth + 1 || document.documentElement.scrollWidth > window.innerWidth + 1,
        bodyText: body.textContent.replace(/\u2011/g, "-").replace(/\s+/g, " ").trim(), close: !!k.querySelector('[data-act="ruleClose"]'), bg: getComputedStyle(k).backgroundColor };
    });
    const lessonText = (id) => page.evaluate((id) => { // the section as the lesson screen draws it, without its heading and its Practise button
      const at = itemSection(id), was = [S.screen, S.refUnit, S.refTab], box = document.createElement("div");
      box.innerHTML = lessonHtml(content.unitById[at.unit], lessonOf(content.unitById[at.unit]));
      const sec = box.querySelector("#lsec-" + at.index); sec.querySelector("h2").remove(); const go = sec.querySelector(".secgo"); if (go) go.remove();
      return sec.textContent.replace(/\u2011/g, "-").replace(/\s+/g, " ").trim();
    }, id);

    // when the panel offers it
    await start(ids.fresh); await answer(true);
    check(L("a new item's first exercise, answered right, offers Read the rule: N · heading"), (await ruleText()) === (await expect(ids.fresh)), `${await ruleText()} / ${await expect(ids.fresh)}`);
    await start(ids.learned); await answer(true);
    check(L("a learned item answered right does not offer it"), (await ruleText()) === null);
    await start(ids.learned); await answer(false);
    check(L("a wrong answer offers it"), (await ruleText()) === (await expect(ids.learned)));
    await layout(page, L("the answer panel with Read the rule"), { zoomOnly: true });
    check(L("Read the rule is at least 44 px tall, on the panel's card colour"), await page.$eval('.fb [data-act="rule"]', b => { const r = b.getBoundingClientRect(); return r.height >= 43.5 && r.width >= 43.5 && getComputedStyle(b).backgroundColor !== getComputedStyle(b.closest(".fb")).backgroundColor; }));
    check(L("…and a wrong answer leaves Continue on screen"), await page.$eval('.fb [data-act="continue"]', c => { const r = c.getBoundingClientRect(); return r.top >= 0 && r.bottom <= window.innerHeight + 0.5; }));
    await start(ids.unlinked); await answer(false);
    check(L("an item left unlinked on purpose does not offer it"), (await ruleText()) === null);
    await start(ids.card); await answer(false);
    check(L("a vocab card (no lesson) does not offer it"), (await ruleText()) === null);

    // the sheet
    await start(ids.long); await answer(false);
    const before = await snap();
    await tap(page, '.fb [data-act="rule"]');
    let k = await sheet();
    const want = await page.evaluate((id) => { const at = itemSection(id), u = content.unitById[at.unit]; return { title: `${at.index + 1} ${plainText(lessonOf(u).sections[at.index].h)}`, eyebrow: `${unitEyebrow(u)} · ${u.title}` }; }, ids.long);
    check(L("tapping it opens the section in a sheet over the session, with its number, heading and unit"), k && k.title === want.title && k.eyebrow === want.eyebrow && (await screen(page)) === "session", JSON.stringify(k && [k.title, k.eyebrow]) + " / " + JSON.stringify(want));
    check(L("the sheet shows the section as the lesson draws it"), k && k.bodyText === (await lessonText(ids.long)) && k.bodyText.length > 200);
    check(L("the sheet sits within the screen, nothing scrolls sideways, and its buttons are at least 44 px"), k && k.inside && !k.sideways && !k.small, JSON.stringify(k && { inside: k.inside, sideways: k.sideways, small: k.small }));
    check(L("the sheet has Close, on a card that isn't see-through"), k && k.close && !/rgba\(.*, 0\)|transparent/.test(k.bg), k && k.bg);
    check(L("the focus moves into the sheet, and the session behind is out of reach"), k && k.focus && k.behind);
    const scroll = await page.evaluate(() => { const b = document.querySelector(".rs-body"), y = window.scrollY; b.scrollTop = 300; return { scrolls: b.scrollHeight > b.clientHeight && b.scrollTop > 0, page: window.scrollY === y }; });
    check(L("a long section scrolls inside the sheet, not the page behind"), scroll.scrolls && scroll.page, JSON.stringify(scroll));
    await page.keyboard.press("Enter"); await settle(page);
    check(L("Enter in the sheet doesn't move the session on"), !!(await sheet()) && (await page.evaluate("session.pos")) === 0);
    await tap(page, '[data-act="ruleClose"]');
    check(L("Close closes it, leaving the session, its answer and saved progress as they were"), !(await sheet()) && (await snap()) === before && !(await page.evaluate("S.rule")));
    check(L("…with the focus back on Read the rule, and the session reachable again"), await page.evaluate(() => document.activeElement && document.activeElement.dataset.act === "rule" && ![...app.children].some(c => c.inert)));
    await tap(page, '.fb [data-act="rule"]');
    await page.mouse.click(4, 4); await settle(page);
    check(L("a tap beside the sheet closes it"), !(await sheet()) && (await snap()) === before);
    await tap(page, '.fb [data-act="rule"]');
    await page.keyboard.press("Escape"); await settle(page);
    check(L("Escape closes it"), !(await sheet()) && (await snap()) === before);
    await tap(page, '.fb [data-act="rule"]');
    await page.goBack(); await settle(page);
    check(L("the back button closes it, staying in the session"), !(await sheet()) && (await screen(page)) === "session" && (await snap()) === before && !(await page.evaluate("S.leaveAsk")));
    await page.goBack(); await settle(page);
    check(L("…and back again still asks before leaving the session"), (await page.evaluate("S.leaveAsk")) && !!(await page.$("#sheetBg")));
    await tap(page, '[data-act="stay"]');
    await tap(page, '[data-act="continue"]');
    check(L("Continue then moves the session on as usual"), (await page.evaluate("session.pos")) === 1 && (await screen(page)) === "session");

    // links and speakers in the sheet
    if (ids.xref) {
      await start(ids.xref); await answer(false);
      await tap(page, '.fb [data-act="rule"]');
      const links = await page.evaluate(() => ({ jump: [...document.querySelectorAll(".rs-body a[data-jump]")].map(a => [a.dataset.ref, Number(a.dataset.jump)]), whole: document.querySelectorAll(".rs-body a[data-ref]:not([data-jump])").length }));
      check(L("in the sheet a link to a whole unit is plain text"), links.whole === 0 && links.jump.length > 0, JSON.stringify(links));
      const [ref, jump] = links.jump[0];
      await page.locator(".rs-body a[data-jump]").first().scrollIntoViewIfNeeded();
      await tap(page, ".rs-body a[data-jump]");
      const moved = await page.evaluate(() => ({ rule: S.rule, title: document.querySelector("#rule-t") && document.querySelector("#rule-t").textContent.replace(/\u2011/g, "-").replace(/\s+/g, " ").trim(), screen: S.screen }));
      const t2 = await page.evaluate(([u, i]) => `${i + 1} ${plainText(lessonOf(content.unitById[u]).sections[i].h)}`, [ref, jump]);
      check(L("a link to a lesson section opens that section in the sheet, still in the session"), moved.rule && moved.rule.unit === ref && moved.rule.index === jump && moved.title === t2 && moved.screen === "session", JSON.stringify(moved) + " / " + t2);
    } else check(L("an item whose section links to other lessons exists, to try links in the sheet"), false);
    await page.evaluate(() => { window.__said.length = 0; });
    const spk = await page.$(".rs-body [data-say]");
    if (spk) { await spk.scrollIntoViewIfNeeded(); await spk.click(); await settle(page); }
    const heard = await said(page), wantSay = spk ? await spk.evaluate(b => b.dataset.say) : null;
    check(L("a speaker in the sheet reads its Italian with the Italian voice"), !!spk && heard.length >= 1 && heard[0].text === wantSay && heard[0].lang === "it-IT", JSON.stringify(heard));
    await tap(page, '[data-act="ruleClose"]');
    await tap(page, '[data-go="quit"]');

    // Practise this section, at the end of each section with linked items
    await page.evaluate(() => { session = null; S.screen = "reference"; S.refUnit = "u05"; S.refTab = "lesson"; render(); });
    const secs = await page.evaluate(() => [...document.querySelectorAll(".lsec")].map((el, i) => {
      const b = el.querySelector(".secgo button"), key = "u05#" + i, n = i < lessonOf(content.unitById.u05).sections.length ? uniqueByPid(sectionItems(key)).length : 0;
      return { i, n, text: b ? b.textContent : null, last: !b || el.lastElementChild === b.closest(".secgo"), key: b ? b.dataset.practise : null };
    }));
    check(L("every lesson section with linked items ends with Practise this section (N items), and only those"), secs.every(x => x.n ? x.text === `Practise this section (${x.n} item${x.n === 1 ? "" : "s"})` && x.last && x.key === "u05#" + x.i : x.text === null) && secs.filter(x => x.n).length >= 10, JSON.stringify(secs.filter(x => x.n ? x.text !== `Practise this section (${x.n} item${x.n === 1 ? "" : "s"})` || !x.last : x.text !== null)));
    await layout(page, L("the lesson with Practise this section"), { zoomOnly: true });
    const pick = secs.filter(x => x.n >= 4).sort((a, b) => b.n - a.n)[0];
    await page.locator(`[data-practise="${pick.key}"]`).scrollIntoViewIfNeeded();
    await tap(page, `[data-practise="${pick.key}"]`);
    const ses = await page.evaluate((key) => ({ screen: S.screen, kind: session && session.kind, unitId: session && session.unitId, all: session && session.queue.every(q => { const at = itemSection(q.ex.item.id); return at && at.unit + "#" + at.index === key; }), n: session && session.queue.length }), pick.key);
    check(L("Practise this section starts a session of that section's items only"), ses.screen === "session" && ses.kind === "section" && ses.unitId === pick.key && ses.all && ses.n > 0, JSON.stringify(ses));
    await page.evaluate(() => { for (let n = 0; S.screen === "session" && n < 300; n++) { if (!S.feedback) finishAnswer(true, "", ""); continueSession(); } render(); });
    await tap(page, '[data-act="again"]');
    check(L("Another round gives another session of the same section"), (await page.evaluate((key) => S.screen === "session" && session.kind === "section" && session.unitId === key && session.queue.every(q => { const at = itemSection(q.ex.item.id); return at && at.unit + "#" + at.index === key; }), pick.key)));
    await tap(page, '[data-go="quit"]');
    // a lesson whose items are all new, with today's new items used up
    const shut = await page.evaluate(() => {
      const u = content.units.find(x => !isSideUnit(x.id) && lessonOf(x) && content.byUnit[x.id].every(i => !progress.items[pid(i.id)]));
      progress.days[dayKey(now())] = Object.assign(progress.days[dayKey(now())] || { xp: 0 }, { new: progress.settings.newPerDay }); saveProgress();
      S.screen = "reference"; S.refUnit = u.id; S.refTab = "lesson"; render();
      const bs = [...document.querySelectorAll(".secgo button")], fresh = (b) => uniqueByPid(sectionItems(b.dataset.practise)).every(id => rec(id).box === 0);
      const why = (b) => b.getAttribute("aria-describedby") && /all new/.test(document.getElementById(b.getAttribute("aria-describedby")).textContent);
      return { unit: u.id, shut: bs.filter(fresh).length, disabled: bs.filter(fresh).every(b => b.disabled && why(b) && !sessionIds("section", b.dataset.practise).length), open: bs.filter(b => !fresh(b)).every(b => !b.disabled && !why(b) && sessionIds("section", b.dataset.practise).length) };
    });
    check(L("when a section's items are all new and today's new items are used up, its button is disabled and says why (the others stay open)"), shut.shut > 0 && shut.disabled && shut.open, JSON.stringify(shut));
    check(L("no script errors"), !page.errors.length, page.errors.join("\n"));
    await context.close();
  }
  console.log("  Read the rule and Practise this section checked");
}

/* ---------- the exercise types added in v8.6 ---------- */
// Each one is put in front of the learner as a one-item session and answered right and wrong by tapping
// and typing, in light and dark at 360 px and with text at 120% (325 px wide), with a stand-in Italian voice.
const TENSE_NAMES = { trapassato_prossimo: "trapassato prossimo", futuro_anteriore: "futuro anteriore", condizionale_passato: "condizionale passato", congiuntivo_passato: "congiuntivo passato", congiuntivo_trapassato: "congiuntivo trapassato" }; // the compound tenses (9.33), as the prompt names them
async function newTypes(browser, origin) {
  for (const [width, height, scheme, label] of [[360, 740, "light", "360×740 light"], [360, 740, "dark", "360×740 dark"], [325, 703, "light", "120% text"]]) {
    const L = (t) => `New types, ${label}: ${t}`;
    const { page, context } = await openApp(browser, origin, { width, height, scheme, init: fakeSpeech(VOICES) });
    const one = (id, box = 0, how = null) => page.evaluate(([id, box, how]) => { // how: "listen" or "plural" builds that drill directly, "noListen" never the listening one
      const item = content.items[id], r = { box, due: 0, lapses: 0, lastSeen: 0, lastWrong: 0, seenCount: 0 };
      const ex = how === "listen" ? listenDrill({ item, note: "" }, item) : how === "plural" ? pluralDrill({ item, note: "" }, item) : how === "meanType" ? meanTyped({ item, note: "" }, item) : makeExercise(item, r, null, { noListen: how === "noListen" });
      session = { kind: "unit", queue: [{ ex, repeat: false }], pos: 0, done: 0, total: 1, correct: 0, answered: 0, xp: 0, promoted: 0, missed: [], missedIds: new Set(), finished: false };
      S.screen = "session"; S.feedback = null; S.retry = null; S.picked = null; S.bankPicked = []; resetExState(); render(); window.scrollTo(0, 0); // as continueSession does
      return { mode: ex.mode, typeKey: ex.typeKey, at: ex.at, fix: ex.fix, accepted: ex.accepted, order: ex.order, n: item.pairs ? item.pairs.length : 0, rows: item.rows && item.groups ? item.rows.map(r => item.groups.indexOf(r.group)) : [],
        options: ex.options, correct: ex.correct, tokens: ex.tokens, target: ex.targetSeqs && ex.targetSeqs[0], prompt: document.querySelector(".prompt") ? document.querySelector(".prompt").textContent.replace(/\s+/g, " ") : "" };
    }, [id, box, how]);
    const panel = async () => { await settle(page); return page.evaluate(() => { const fb = document.querySelector(".fb"), c = document.querySelector('.fb [data-act="continue"]'); if (!fb || !c) return null; const r = c.getBoundingClientRect(); return { title: fb.querySelector(".fb-title").textContent, onScreen: r.top >= 0 && r.bottom <= window.innerHeight + 0.5, text: fb.textContent.replace(/\s+/g, " ") }; }); };
    const ok = (p, title) => !!p && p.title === title && p.onScreen;

    // Spot the mistake: a correct word tapped, then the wrong word tapped and typed right, and No mistake
    let ex = await one("sp-u01-z01", 2);
    await layout(page, L("Spot the mistake"));
    await tap(page, '[data-spot="0"]');
    let p = await panel();
    check(L("Spot the mistake: tapping a word that is right gives Not quite, names it as it stands in the sentence (from 9.75), and says it was right"), ok(p, "Not quite") && /You tapped Anna:/.test(p.text), JSON.stringify(p));
    ex = await one("sp-u01-z01", 2);
    await tap(page, `[data-spot="${ex.at}"]`);
    check(L("Spot the mistake: tapping the wrong word asks for the right one"), await page.$("#answer") && /Replace\s+stanco\s+with/.test(await page.textContent(".field")));
    await layout(page, L("Spot the mistake, typing the fix"));
    await page.fill("#answer", "stanca"); await page.press("#answer", "Enter");
    p = await panel();
    check(L("Spot the mistake: typing it right, with Enter, gives Correct and the corrected sentence"), ok(p, "Correct") && /Anna è stanca/.test(p.text), JSON.stringify(p));
    await one("sp-u01-w03", 0); await tap(page, '[data-act="nomistake"]'); p = await panel();
    check(L("Spot the mistake: No mistake on a right sentence gives Correct"), ok(p, "Correct"), JSON.stringify(p));
    ex = await one("sp-u01-z06", 0); await tap(page, '[data-act="nomistake"]'); p = await panel();
    check(L("The line over a question’s answer: “The kids answer”, never “I ragazzi answer”, which begins like the English “I” (from 9.75); an expression with a note has no line that says only “expression”, and one with none says to learn it as a whole"), await page.evaluate(() => answers("I ragazzi") === "The kids answer" && answers("Luca e Sara") === "Luca and Sara answer" && answers("La mamma") === "La mamma answers" && content.items["v-u19-colpa-mia"].note && !vocabFacts(content.items["v-u19-colpa-mia"], true) && vocabFacts(content.items["v-u15-y-prima-o-poi"], true) === "a phrase to learn as a whole"));
    check(L("Spot the mistake: No mistake on a wrong sentence gives Not quite, naming the mistake, with the right word in bold (from 9.75)"), ok(p, "Not quite") && /You chose No mistake/.test(p.text) && (await page.$$eval(".fb b", bs => bs.map(b => b.textContent))).includes(ex.accepted[0]), JSON.stringify(p));

    // A number: its figures with points between the thousands, in the prompt, the correction and the glossary (from 9.76)
    for (let n = 0; n < 40; n++) { ex = await one("n-1000000", 3); if (/write in digits/.test(ex.prompt)) break; }
    await page.fill("#answer", "100.000"); await page.press("#answer", "Enter"); p = await panel();
    check(L("Number: un milione typed wrong in figures, and the correction has them too, 1.000.000, with the reason about milione"), ok(p, "Not quite") && /1\.000\.000/.test(p.text) && !/1000000/.test(p.text) && /milione \(plural milioni\) is a noun/.test(p.text), JSON.stringify(p));
    for (let n = 0; n < 40; n++) { ex = await one("n-10000", 3); if (/in words/.test(ex.prompt)) break; }
    check(L("Number: the prompt for diecimila is written 10.000"), /10\.000/.test(ex.prompt), ex.prompt);
    await page.fill("#answer", "10mila"); await page.press("#answer", "Enter"); p = await panel();
    check(L("Number: 10mila for diecimila gives Not quite, and the reason names the word"), ok(p, "Not quite") && /dieci \+ -?.?mila = diecimila/.test(p.text), JSON.stringify(p));

    // Sort the words
    ex = await one("so-u02-z01");
    await layout(page, L("Sort the words"));
    check(L("Sort the words: Check waits until every word has a group"), await page.$eval('[data-act="checkSort"]', b => b.disabled));
    for (const ri of ex.order) await tap(page, `[data-sort="${ri}:${ex.rows[ri]}"]`);
    await tap(page, '[data-act="checkSort"]'); p = await panel();
    check(L("Sort the words: all right gives Correct"), ok(p, "Correct"), JSON.stringify(p));
    ex = await one("so-u02-z01");
    for (const ri of ex.order) await tap(page, `[data-sort="${ri}:${ri === ex.order[0] ? (ex.rows[ri] + 1) % 4 : ex.rows[ri]}"]`);
    await tap(page, '[data-act="checkSort"]'); p = await panel();
    check(L("Sort the words: one wrong gives Not quite, with every row's right group marked and the reason"), ok(p, "Not quite") && (await page.$$(".sortseg .right")).length === ex.order.length && (await page.$$(".sortseg .wrong")).length === 1 && /, not /.test(p.text), JSON.stringify(p));
    ex = await one("so-u19-t01"); // its groups end in “…”
    for (const ri of ex.order) await tap(page, `[data-sort="${ri}:${1 - ex.rows[ri]}"]`);
    await tap(page, '[data-act="checkSort"]'); p = await panel();
    check(L("Sort the words: a group whose name ends in “…” gets no full stop after it in the panel (from 9.75)"), ok(p, "Not quite") && /dovere: proprio… bisogna is/.test(p.text), JSON.stringify(p));

    const broken = await page.evaluate(() => { // every sort of the course (9.70): no word is broken in two for want of room beside the groups
      const out = [], range = document.createRange();
      for (const it of content.list.filter(i => i.type === "sort")) {
        const ex = makeExercise(it, Object.assign({}, rec(it.id), { box: 0 }));
        session = { kind: "unit", unitId: it.unit, queue: [{ ex, repeat: false }], pos: 0, done: 0, total: 1, correct: 0, answered: 0, xp: 0, promoted: 0, missed: [], missedIds: new Set(), finished: false }; S.screen = "session"; S.feedback = null; render();
        for (const sw of document.querySelectorAll(".sortrow .sw")) for (const m of sw.textContent.matchAll(/[\p{L}'’]+/gu)) {
          range.setStart(sw.firstChild, m.index); range.setEnd(sw.firstChild, m.index + m[0].length);
          if (new Set([...range.getClientRects()].map(r => Math.round(r.top))).size > 1) out.push(`${it.id}: ${m[0]}`);
        }
      }
      return out;
    });
    check(L("Sort the words: no word of the course is broken across two lines"), !broken.length, broken.length + ": " + broken.slice(0, 6).join("; "));

    // Fill in the blank (9.73): every blank of the course written against the next word (Che bell'uomo) has a space after it, as any other
    // blank has, or the line touching the word gives the elided form away; and a hint with a bracket of its own has no second pair round it
    const blanks = await page.evaluate(() => {
      const touching = [], doubled = []; let joined = 0, bracketed = 0;
      for (const it of content.list.filter(i => i.type === "sentence" && i.cloze && i.cloze.text)) {
        const meets = /(^|\s)\{[^}]*\}\p{L}/u.test(it.cloze.text), bracket = /\(/.test(it.cloze.hint || "");
        if (!meets && !bracket) continue;
        let ex = null;
        for (let k = 0; k < 60 && !(ex && ex.typeKey === "cloze"); k++) ex = makeExercise(it, Object.assign({}, rec(it.id), { box: 1 }), { noListen: true });
        if (ex.typeKey !== "cloze") { touching.push(it.id + ": never a blank"); continue; }
        if (bracket) { bracketed++; const h = ex.promptHtml.match(/<div class="hint">([^<]*)</); if (!h || /^\(.*\(/.test(h[1])) doubled.push(`${it.id}: ${h && h[1]}`); }
        if (meets) {
          joined++;
          session = { kind: "unit", unitId: it.unit, queue: [{ ex, repeat: false }], pos: 0, done: 0, total: 1, correct: 0, answered: 0, xp: 0, promoted: 0, missed: [], missedIds: new Set(), finished: false }; S.screen = "session"; S.feedback = null; render();
          for (const b of document.querySelectorAll(".prompt .blank")) {
            let n = b.nextSibling; while (n && !n.textContent) n = n.nextSibling;
            if (!n || n.nodeType !== 3 || !/^\p{L}/u.test(n.data)) continue;
            const r = document.createRange(); r.setStart(n, 0); r.setEnd(n, 1);
            const x = r.getBoundingClientRect(), y = b.getBoundingClientRect();
            if (Math.abs(x.bottom - y.bottom) < 20 && x.left - y.right < 4) touching.push(`${it.id}: ${Math.round(x.left - y.right)} px`);
          }
        }
      }
      return { touching, doubled, joined, bracketed };
    });
    check(L("Fill in the blank: a blank written against the next word has a space after it, in every sentence of the course"), blanks.joined > 15 && !blanks.touching.length, JSON.stringify([blanks.joined, blanks.touching.slice(0, 6)]));
    check(L("Fill in the blank: a hint with a bracket of its own has no second pair round it"), blanks.bracketed > 100 && !blanks.doubled.length, JSON.stringify([blanks.bracketed, blanks.doubled.slice(0, 6)]));

    // Match the pairs
    ex = await one("ma-u01-z01");
    await layout(page, L("Match the pairs"));
    await tap(page, '[data-match="L0"]'); await tap(page, '[data-match="R1"]');
    check(L("Match the pairs: a wrong pair is marked, with a cross"), (await page.$$(".mchip.bad")).length === 2 && (await page.$$(".mchip.bad .smark")).length === 2);
    for (let i = 0; i < ex.n; i++) { await tap(page, `[data-match="L${i}"]`); await tap(page, `[data-match="R${i}"]`); }
    p = await panel();
    check(L("Match the pairs: after a slip, finishing gives Not quite, naming the slip, with every pair numbered"), ok(p, "Not quite") && /You matched “io” with “sei”/.test(p.text) && (await page.$$(".mchip .mn")).length === 2 * ex.n, JSON.stringify(p));
    ex = await one("ma-u01-z01");
    for (let i = ex.n - 1; i >= 0; i--) { await tap(page, `[data-match="R${i}"]`); await tap(page, `[data-match="L${i}"]`); }
    p = await panel();
    check(L("Match the pairs: matching all, from either side, gives Correct"), ok(p, "Correct"), JSON.stringify(p));

    // Replies: choose at first, written later (a subject pronoun may be added)
    ex = await one("re-u01-z01", 0);
    check(L("Reply: a new one offers the replies to choose from"), ex.mode === "options" && (await page.$$("[data-opt]")).length === 4);
    await layout(page, L("Choose the reply"));
    await page.click('[data-opt="Si chiama Anna."]'); p = await panel();
    check(L("Reply: a wrong choice gives Not quite with its note"), ok(p, "Not quite") && /You chose Si chiama Anna/.test(p.text), JSON.stringify(p));
    ex = await one("re-u01-z01", 3);
    await page.fill("#answer", "Io mi chiamo Anna"); await page.press("#answer", "Enter"); p = await panel();
    check(L("Reply: a written reply with the subject pronoun added gives Correct"), ex.mode === "typed" && ok(p, "Correct"), JSON.stringify(p));

    // Three other right answers, and a button for the rest (from 9.66)
    ex = await one("re-u02-w12", 3);
    await page.fill("#answer", "La gente gentile"); await page.press("#answer", "Enter"); p = await panel();
    const others = () => page.evaluate(() => { const f = document.querySelector(".fb .facts"), b = f && f.querySelector(".more"), r = b && b.getBoundingClientRect(); return !f ? null : { text: f.innerText.replace(/\s+/g, " ").trim(), n: f.innerText.replace(/and \d+ more/, "").split(" · ").length, button: b ? b.textContent : "", h: r ? r.height : 0, focus: document.activeElement === f.querySelector("#moreRight"), wide: document.documentElement.scrollWidth > innerWidth }; });
    let o3 = await others();
    check(L("Also right: three other answers and a button for the rest, 44 px high"), ok(p, "Not quite") && !!o3 && o3.n === 3 && /^Also right: /.test(o3.text) && /^and \d+ more$/.test(o3.button) && o3.h >= 44, JSON.stringify([o3, p]));
    await layout(page, L("Also right, closed"));
    const said3 = o3 && +(o3.button.match(/\d+/) || [0])[0];
    await tap(page, '[data-act="moreRight"]'); o3 = await others();
    check(L("Also right: the button shows them all, takes the focus to them and goes"), !!o3 && o3.n === 3 + said3 && !o3.button && o3.focus && !o3.wide, JSON.stringify(o3));
    await layout(page, L("Also right, open"));
    await page.evaluate(() => render()); o3 = await others();
    check(L("Also right: they stay open when the screen is drawn again"), !!o3 && o3.n === 3 + said3 && !o3.button, JSON.stringify(o3));

    // Complete the endings: by that name where the boxes want endings, Complete the sentence where one wants a whole word (from 9.71)
    ex = await one("en-u04-11", 1);
    check(L("Endings: Complete the sentence where a box wants a whole word (Oggi fa freddo, e io ho freddo)"), (await page.textContent(".sbar-type")).trim() === "Complete the sentence", await page.textContent(".sbar-type"));
    await layout(page, L("Complete the sentence"));
    ex = await one("en-u01-z01", 1);
    check(L("Endings: Complete the endings where every box wants the end of a word"), (await page.textContent(".sbar-type")).trim() === "Complete the endings", await page.textContent(".sbar-type"));
    await layout(page, L("Complete the endings"));
    check(L("Endings: the first blank has the focus"), (await page.evaluate(() => document.activeElement && document.activeElement.id)) === "fld0");
    await page.keyboard.type("e"); await page.keyboard.press("Enter");
    check(L("Endings: Enter moves to the next blank"), (await page.evaluate(() => document.activeElement && document.activeElement.id)) === "fld1");
    await page.keyboard.type("he"); await page.keyboard.press("Enter"); p = await panel();
    check(L("Endings: all right gives Correct, and the panel reads the whole sentence"), ok(p, "Correct") && (await page.$eval(".fb-head [data-say]", b => b.dataset.say)) === "Le ragazze sono stanche.", JSON.stringify(p));
    await one("en-u01-z01", 1);
    await page.fill("#fld0", "e"); await page.fill("#fld1", "e"); await tap(page, '[data-act="checkFields"]'); p = await panel();
    check(L("Endings: a wrong ending gives Not quite, with the right one beside it"), ok(p, "Not quite") && (await page.$$(".fldfix")).length === 1, JSON.stringify(p));
    const past = await page.evaluate(() => { // every one of the course (9.76): asked, and with every box marked wrong, its right answer beside it, never wider than the screen
      const out = [];
      for (const it of content.list.filter(i => i.type === "endings")) {
        const ex = makeExercise(it, Object.assign({}, rec(it.id), { box: 1 })); if (ex.mode !== "fields") continue;
        for (const fb of [null, { ok: false, given: "x", correct: "x" }]) {
          session = { kind: "unit", unitId: it.unit, queue: [{ ex, repeat: false }], pos: 0, done: 0, total: 1, correct: 0, answered: 0, xp: 0, promoted: 0, missed: [], missedIds: new Set(), finished: false };
          S.screen = "session"; S.feedback = fb; S.retry = null; S.flagOpen = false; if (!fb) resetExState(); else { ex.lastCells = {}; ex.cz.blanks.forEach((b, i) => { ex.lastCells[i] = { ok: false, given: "x" }; }); } render();
          const card = document.querySelector(".prompt-card").getBoundingClientRect(), o = Math.max(document.documentElement.scrollWidth - window.innerWidth, ...[...document.querySelectorAll(".prompt .fldfix, .prompt input")].map(e => e.getBoundingClientRect().right - card.right));
          if (o > 1) out.push(`${it.id}${fb ? " marked" : ""}: ${Math.round(o)} px`);
        }
      }
      return out;
    });
    check(L("Endings: no sentence of the course runs off its card, asked or marked with the right answers beside the boxes"), !past.length, past.length + ": " + past.slice(0, 6).join("; "));

    // Listen and type, and Can't listen now
    ex = await one("s-u01-01", 3, "listen");
    await layout(page, L("Listen and type"));
    await page.evaluate(() => { window.__said.length = 0; });
    await tap(page, ".listen .say"); await until(() => page.evaluate(() => window.__said.length >= 1)); await tap(page, ".listen .slowbtn"); await until(() => page.evaluate(() => window.__said.length >= 2 && window.__said[window.__said.length - 1].rate === 0.65)); // a new utterance starts 80 ms after the one it stops
    const heard = await page.evaluate(() => window.__said.slice());
    check(L("Listen and type: Play reads the sentence, Slow reads it slowly"), heard.length >= 2 && heard[0].text === "Sono stanco." && heard[heard.length - 1].rate === 0.65 && heard[0].rate !== 0.65, JSON.stringify(heard));
    const before = await page.evaluate(() => JSON.stringify(progress.items[pid("s-u01-01")] || null));
    await tap(page, '[data-act="noListen"]');
    const swapped = await page.evaluate(() => ({ listen: !!current().ex.listen, id: current().ex.item.id, no: session.noListen }));
    check(L("Listen and type: Can't listen now swaps it for another exercise on the same item, at no cost"), !swapped.listen && swapped.id === "s-u01-01" && swapped.no && before === await page.evaluate(() => JSON.stringify(progress.items[pid("s-u01-01")] || null)), JSON.stringify(swapped));
    ex = await one("s-u01-01", 3, "listen");
    await page.fill("#answer", "sono stanco"); await page.press("#answer", "Enter"); p = await panel();
    check(L("Listen and type: typing what was heard gives Correct, with the meaning"), ok(p, "Correct"), JSON.stringify(p));

    // Make it plural / singular
    ex = await one("v-u02-x-dito", 3, "plural");
    await layout(page, L("Make it plural"));
    await page.fill("#answer", ex.accepted[0]); await page.press("#answer", "Enter"); p = await panel();
    check(L("Plural drill: the right form gives Correct"), ok(p, "Correct"), JSON.stringify(p));
    ex = await one("v-u02-x-dito", 3, "plural");
    await page.fill("#answer", "i diti"); await page.press("#answer", "Enter"); p = await panel();
    check(L("Plural drill: a wrong form gives Not quite, with the noun's forms"), ok(p, "Not quite") && /il dito · un dito · le dita/.test(p.text), JSON.stringify(p));

    // A new item's first exercise (from 9.34; a self-graded card before): answered right and wrong on the screen, with the keys
    const wrongKey = (ex) => String(ex.options.findIndex(o => o !== ex.correct) + 1), rightKey = (ex) => String(ex.options.indexOf(ex.correct) + 1);
    const explained = () => page.evaluate(() => !!document.querySelector(".fb .why, .fb .facts, .fb table, .fb .conjtable, .fb .preptable"));
    await page.evaluate(() => { window.__flipDir = progress.settings.flipDir; progress.settings.flipDir = "IT→EN"; });
    ex = await one("v-tu", 0);
    await layout(page, L("a new word: Meaning"));
    check(L("a new word: its first exercise is Meaning, four choices, the Italian shown (Settings: Italian → English)"), ex.typeKey === "meaning" && ex.mode === "options" && ex.options.length === 4 && /\btu\b/.test(ex.prompt), JSON.stringify(ex));
    await page.keyboard.press(rightKey(ex)); p = await panel();
    check(L("a new word: the right choice, by its number key, gives Correct with the word's facts"), ok(p, "Correct") && await explained(), JSON.stringify(p));
    await page.evaluate(() => { progress.settings.flipDir = "EN→IT"; });
    ex = await one("v-tu", 0);
    check(L("a new word: English → Italian shows the English and offers the Italian"), ex.typeKey === "meaning" && ex.options.includes("tu") && /you/.test(ex.prompt), JSON.stringify(ex));
    await page.keyboard.press(wrongKey(ex)); p = await panel();
    check(L("a new word: a wrong choice gives Not quite, saying what was chosen"), ok(p, "Not quite") && /You chose/.test(p.text), JSON.stringify(p));
    await page.evaluate(() => { progress.settings.flipDir = window.__flipDir; });
    ex = await one("v-tu", 1, "meanType");
    await layout(page, L("What does it mean?"));
    check(L("What does it mean?: the Italian shown, with a speaker, and an English answer box"), /^tu\s*type its meaning in English/.test(ex.prompt) && !!(await page.$(".prompt-card [data-say]")) && !!(await page.$("#answer")), JSON.stringify(ex));
    await page.fill("#answer", "you"); await page.press("#answer", "Enter"); p = await panel();
    check(L("What does it mean?: one of its glosses, with Enter, gives Correct"), ok(p, "Correct"), JSON.stringify(p));
    await one("v-tu", 1, "meanType"); await page.fill("#answer", "they"); await page.press("#answer", "Enter"); p = await panel();
    check(L("What does it mean?: a wrong one gives Not quite, with every gloss and Accept my answer"), ok(p, "Not quite") && /you \(informal, singular\)/.test(p.text) && !!(await page.$('.fb [data-act="accept"]')), JSON.stringify(p));
    await one("v-bene", 1, "meanType"); await page.fill("#answer", "bread"); await page.press("#answer", "Enter"); p = await panel();
    check(L("What does it mean?: the other glosses follow as “Also right”, without the one already shown"), ok(p, "Not quite") && /Answer: well(?!,)/.test(p.text) && /Also right: fine(?!,)/.test(p.text), JSON.stringify(p));
    ex = await one("s-u02-01", 0);
    await layout(page, L("a new sentence: Word order"));
    const tapWords = async (ex, right) => { const used = new Set(), picks = ex.target.map(w => { const i = ex.tokens.findIndex((t, j) => t.n === w && !used.has(j)); used.add(i); return i; }); for (const i of right ? picks : picks.slice(-1)) await tap(page, `[data-pick="${i}"]`); };
    await tapWords(ex, true); await page.keyboard.press("Enter"); p = await panel();
    check(L("a new sentence: its first exercise is Word order; the words in order, with Enter, give Correct and the explanation"), ex.mode === "bank" && ex.typeKey === "bank" && ok(p, "Correct") && /zaino starts with z/.test(p.text), JSON.stringify(p));
    ex = await one("s-u01-02", 0);
    check(L("a new sentence of two words, its blank without options: the blank, typed"), ex.typeKey === "cloze" && ex.mode === "typed", JSON.stringify(ex));
    ex = await one("t-u03-z02", 0);
    await layout(page, L("Build the rewrite"));
    check(L("Build the rewrite: the sentence and the task, never the English, with the answer's words and two more"), /Tu lavori a Roma/.test(ex.prompt) && /Change the subject to loro/.test(ex.prompt) && !/They work in Rome/.test(ex.prompt) && ex.tokens.length === ex.target.length + 2, JSON.stringify(ex));
    await tapWords(ex, true); await page.keyboard.press("Enter"); p = await panel();
    check(L("Build the rewrite: the new sentence in order gives Correct, with its English and the explanation, its syllables kept on one line"), ok(p, "Correct") && /They work in Rome/.test(p.text) && /stressed la\u2011VO\u2011ra\u2011no/.test(p.text), JSON.stringify(p));
    ex = await one("t-u03-z02", 0); await tapWords(ex, false); await tap(page, '[data-act="checkBank"]'); p = await panel();
    check(L("Build the rewrite: a wrong order gives Not quite, with the right sentence"), ok(p, "Not quite") && /Loro lavorano a Roma/.test(p.text), JSON.stringify(p));
    ex = await one("vb-parlare", 0);
    await layout(page, L("Pick the form"));
    check(L("Pick the form: the infinitive, person and tense, the meaning and group, and four forms"), ex.typeKey === "conjugation" && ex.mode === "options" && ex.options.length === 4 && /parlare · \S+ · presente/.test(ex.prompt) && /to speak, to talk · .are/.test(ex.prompt), JSON.stringify(ex));
    await page.keyboard.press(rightKey(ex)); p = await panel();
    check(L("Pick the form: the right form gives Correct, with the whole table"), ok(p, "Correct") && /parlo/.test(p.text) && /parlano/.test(p.text) && await explained(), JSON.stringify(p));
    ex = await one("vb-parlare", 0); await page.keyboard.press(wrongKey(ex)); p = await panel();
    check(L("Pick the form: a wrong form gives Not quite, saying whose form it is"), ok(p, "Not quite") && /You chose \S+: that is the/.test(p.text), JSON.stringify(p));
    ex = await one("p-u10-di", 0);
    await layout(page, L("a new preposition: the merged form"));
    check(L("a new preposition: di + an article and a noun, four merged forms"), ex.typeKey === "preparticle" && ex.mode === "options" && ex.options.length === 4 && ex.options.every(o => /^d/.test(o)), JSON.stringify(ex));
    await page.keyboard.press(wrongKey(ex)); p = await panel();
    check(L("a new preposition: a wrong form gives Not quite, with its reason and the preposition's table"), ok(p, "Not quite") && /You chose \S+: that is di \+/.test(p.text) && await explained(), JSON.stringify(p));
    ex = await one("p-u10-di", 0); await page.keyboard.press(rightKey(ex)); p = await panel();
    check(L("a new preposition: the right form gives Correct, with the table"), ok(p, "Correct") && await explained(), JSON.stringify(p));

    // Verbs in a sentence (from 9.20): Verb in a sentence and Which tense fits?, each chosen and typed, right and wrong
    const verb = (id, box, key) => page.evaluate(([id, box, key]) => {
      const it = content.items[id];
      for (const t of VG_TENSES) { const x = content.items[vgId(it.it, t)]; if (x) progress.items[pid(x.id)] = Object.assign({}, rec(x.id), { box: 3 }); } // every tense started
      for (const a of ["essere", "avere"]) for (const t of VG_TENSES) { const x = content.items[vgId(a, t)]; if (x) progress.items[pid(x.id)] = Object.assign({}, rec(x.id), { box: Math.max(1, rec(x.id).box) }); } // so the compound tenses open (9.33)
      let ex = null;
      for (let k = 0; k < 500 && (!ex || ex.typeKey !== key); k++) ex = makeExercise(it, { box, due: 0, lapses: 0, lastSeen: 0, lastWrong: 0, seenCount: 3 });
      session = { kind: "verbs", unitId: "vb", queue: [{ ex, repeat: false }], pos: 0, done: 0, total: 1, correct: 0, answered: 0, xp: 0, promoted: 0, missed: [], missedIds: new Set(), finished: false };
      S.screen = "session"; S.feedback = null; S.retry = null; resetExState(); render(); window.scrollTo(0, 0);
      return { key: ex.typeKey, mode: ex.mode, correct: ex.correct, options: ex.options || [], accepted: ex.accepted, sentence: ex.vs && ex.vs.it, en: ex.vs && ex.vs.en, clue: ex.vs && ex.vs.clue, ctense: ex.ctense, person: ex.person, fix: ex.fix, pp: it.forms[ex.person], shown: ex.shownAnswer, prompt: document.querySelector(".prompt").textContent.replace(/\s+/g, " "), speaker: !!document.querySelector(".prompt-card [data-say]") };
    }, [id, box, key]);
    const sentenceCard = () => page.evaluate(() => { const c = document.querySelector(".fb .fb-ctx"); return c ? { text: c.querySelector(".it").textContent, bold: (c.querySelector(".it b") || {}).textContent || "", en: c.querySelector(".ctx-en").textContent, say: (c.querySelector("[data-say]") || {}).dataset ? c.querySelector("[data-say]").dataset.say : null, head: (document.querySelector(".fb-head [data-say]") || {}).dataset ? document.querySelector(".fb-head [data-say]").dataset.say : null } : null; });
    let v = await verb("vg-andare-passato_prossimo", 1, "vctx");
    check(L("Verb in a sentence: at box 1, four options, the form blanked, the verb, person and tense and the English shown, and no speaker"), v.key === "vctx" && v.mode === "options" && v.options.length === 4 && !v.prompt.includes(v.correct) && v.prompt.includes("andare · loro · passato prossimo") && v.prompt.includes(v.en) && !v.speaker, JSON.stringify(v));
    await layout(page, L("Verb in a sentence, chosen"));
    await tap(page, `[data-opt="${v.options.find(o => o !== v.correct)}"]`); p = await panel();
    let card = await sentenceCard();
    check(L("Verb in a sentence: a wrong option gives Not quite with its reason, the completed sentence with the form in bold, and the panel reads the sentence"), ok(p, "Not quite") && /You chose/.test(p.text) && card && card.text === v.sentence && card.bold === v.correct && card.say === v.sentence && card.head === v.sentence, JSON.stringify({ p, card }));
    v = await verb("vg-andare-passato_prossimo", 1, "vctx");
    await tap(page, `[data-opt="${v.correct}"]`); p = await panel();
    check(L("Verb in a sentence: the right option gives Correct, with the verb's meaning"), ok(p, "Correct") && /andare: to go/.test(p.text), JSON.stringify(p));
    v = await verb("vg-arrivare-passato_prossimo", 2, "vctx");
    check(L("Verb in a sentence: from box 2 it is typed"), v.mode === "typed" && await page.$("#answer"), JSON.stringify(v));
    await layout(page, L("Verb in a sentence, typed"));
    await page.fill("#answer", "è arrivato"); await page.press("#answer", "Enter"); p = await panel();
    check(L("Verb in a sentence: the other agreement ending is refused, with the reason"), ok(p, "Not quite") && /agrees with the subject, which here is feminine singular: è arrivata/.test(p.text) && p.text.includes(v.clue + " points to a finished event"), JSON.stringify(p));
    v = await verb("vg-arrivare-passato_prossimo", 2, "vctx");
    await page.fill("#answer", "è arrivata"); await page.press("#answer", "Enter"); p = await panel();
    check(L("Verb in a sentence: the sentence's own form, typed with Enter, gives Correct"), ok(p, "Correct"), JSON.stringify(p));
    v = await verb("vg-andare-futuro", 3, "vfit");
    check(L("Which tense fits?: at box 3, options in other tenses, with only the verb and the person: no English, no tense named, no speaker"), v.key === "vfit" && v.mode === "options" && v.options.length >= 3 && v.prompt.includes("andare · noi") && !v.prompt.includes(v.en) && !/futuro|presente|imperfetto|passato|condizionale|congiuntivo/.test(v.prompt) && !v.speaker, JSON.stringify(v));
    await layout(page, L("Which tense fits?, chosen"));
    await tap(page, `[data-opt="${v.options.find(o => o !== v.correct)}"]`); p = await panel();
    card = await sentenceCard();
    check(L("Which tense fits?: a wrong tense gives Not quite, saying why it doesn't fit and what the clue points to, then the sentence and its English"), ok(p, "Not quite") && /You chose .*: that is the /.test(p.text) && p.text.includes(v.clue + " points to the future: futuro") && card && card.en === v.en, JSON.stringify({ p, card }));
    v = await verb("vg-andare-futuro", 3, "vfit");
    await tap(page, `[data-opt="${v.correct}"]`); p = await panel();
    check(L("Which tense fits?: the right form gives Correct"), ok(p, "Correct"), JSON.stringify(p));
    v = await verb("vg-andare-futuro", 4, "vfit");
    check(L("Which tense fits?: from box 4 it is typed"), v.mode === "typed" && await page.$("#answer"), JSON.stringify(v));
    await layout(page, L("Which tense fits?, typed"));
    await page.fill("#answer", "andiamo"); await page.press("#answer", "Enter"); p = await panel();
    check(L("Which tense fits?: typed, a tense the sentence lists in also is right, with a note"), ok(p, "Correct") && /andiamo works too: the presente often covers the near future/.test(p.text), JSON.stringify(p));
    v = await verb("vg-andare-futuro", 4, "vfit");
    await page.fill("#answer", "andavamo"); await page.press("#answer", "Enter"); p = await panel();
    check(L("Which tense fits?: typed, another tense is refused, with why it doesn't fit"), ok(p, "Not quite") && /You wrote andavamo: that is the imperfetto, for the past as background/.test(p.text), JSON.stringify(p));

    // stare + gerund (from 9.33): typed from the verb, the person and "right now"; both places for the pronouns of a reflexive verb
    v = await verb("vg-lavarsi-presente", 3, "vstare");
    check(L("stare + gerund: typed, the prompt naming the verb, the person and right now, with the English"), v.key === "vstare" && v.mode === "typed" && await page.$("#answer") && /lavarsi · \S+ · right now/.test(v.prompt) && v.prompt.includes("to wash"), JSON.stringify(v));
    await layout(page, L("stare + gerund"));
    await page.fill("#answer", "sono lavando"); await page.press("#answer", "Enter"); p = await panel();
    check(L("stare + gerund: essere and no pronoun give Not quite, part by part: stare, the gerund, the pronoun's two places"), ok(p, "Not quite") && /✕ stare: sono is essere; the progressive is built with stare/.test(p.text) && /✓ Gerund: lavare → lavando/.test(p.text) && /✕ Pronoun: missing: .*the first is more common/.test(p.text), JSON.stringify(p));
    v = await verb("vg-lavarsi-presente", 3, "vstare");
    await page.fill("#answer", v.accepted.find(a => !/^(mi|ti|si|ci|vi) /.test(a) && !/^(io|tu|lui|lei|noi|voi|loro) /.test(a))); await page.press("#answer", "Enter"); p = await panel();
    check(L("stare + gerund: the pronoun joined to the gerund is right too, and the panel says the other place is more common"), ok(p, "Correct") && /the first is more common/.test(p.text), JSON.stringify(p));

    // Which preposition? (from 9.33): the example with its preposition blanked; a, di, da or none chosen, then typed
    v = await verb("vg-smettere-presente", 2, "vprep");
    check(L("Which preposition?: at box 2, a, di, da and none offered, the preposition blanked, the English shown"), v.key === "vprep" && v.mode === "options" && v.options.join() === "a,di,da,none" && /Ho smesso\s*di?\s*fumare|Ho smesso fumare/.test(v.prompt.replace(/\s+/g, " ")) && !/smesso di fumare/.test(v.prompt) && v.prompt.includes("I've stopped smoking"), JSON.stringify(v));
    await layout(page, L("Which preposition?, chosen"));
    await tap(page, '[data-opt="a"]'); p = await panel();
    check(L("Which preposition?: a wrong choice gives Not quite with its reason, and the verb's family of prepositions"), ok(p, "Not quite") && /You chose a: smettere doesn't take a here: it takes di/.test(p.text) && /smettere takes di here/.test(p.text) && /di goes after many verbs/.test(p.text), JSON.stringify(p));
    v = await verb("vg-volere-presente", 4, "vprep");
    check(L("Which preposition?: from box 4 it is typed"), v.mode === "typed" && await page.$("#answer"), JSON.stringify(v));
    await layout(page, L("Which preposition?, typed"));
    await page.fill("#answer", "none"); await page.press("#answer", "Enter"); p = await panel();
    check(L("Which preposition?: typed, none is right where nothing goes (Voglio partire)"), ok(p, "Correct"), JSON.stringify(p));

    // Build the compound (from 9.33): a compound tense typed from the verb, the person and the tense; a wrong answer explained part by part
    // the passato prossimo is typed below as the wrong answer, so not for noi in the congiuntivo passato, where the two are the same
    // (siamo andati): drawn again then (found at 9.35, about one run in six across the five layouts; this test isn't seeded)
    for (let k = 0; k < 50 && (!v || v.key !== "vcomp" || v.accepted.includes(v.pp.replace(/\/[ae]$/, ""))); k++) v = await verb("vg-andare-passato_prossimo", 3, "vcomp");
    check(L("Build the compound: typed, the prompt naming the verb, the person and a compound tense, with the English"), v.key === "vcomp" && v.mode === "typed" && await page.$("#answer") && v.prompt.includes("andare · ") && v.prompt.includes(TENSE_NAMES[v.ctense]) && v.prompt.includes("to go"), JSON.stringify(v));
    await layout(page, L("Build the compound"));
    await page.fill("#answer", v.pp.replace(/\/[ae]$/, "")); await page.press("#answer", "Enter"); p = await panel();
    check(L("Build the compound: the passato prossimo typed instead gives Not quite, part by part: the auxiliary right, its tense wrong, the participle and its agreement, and what the tense is for"), ok(p, "Not quite") && /✓ Auxiliary: andare takes essere/.test(p.text) && /✕ Its tense: .* is the presente, which makes the passato prossimo; the .* takes the /.test(p.text) && /✓ Participle: andat/.test(p.text) && /Agreement: with essere the participle agrees with the subject/.test(p.text) && p.text.includes(TENSE_NAMES[v.ctense]), JSON.stringify(p));
    v = await verb("vg-andare-passato_prossimo", 3, "vcomp");
    await page.fill("#answer", v.accepted[0]); await page.press("#answer", "Enter"); p = await panel();
    card = await sentenceCard();
    check(L("Build the compound: the right form gives Correct, with an example sentence of that compound tense"), ok(p, "Correct") && card && !!card.bold && !!card.en, JSON.stringify({ p, card }));

    // The practice types added in 9.36, each answered right and wrong by tapping and typing
    const cur = () => page.evaluate(() => { const e = current().ex, it = e.item; return { gaps: e.gaps && e.gaps.map(g => g.gap), n: e.tokens ? e.tokens.length : 0, oks: it.options && it.type === "multi" ? it.options.map(o => !!o.ok) : null,
      boxes: e.boxes ? e.boxes.map(b => b.accepted[0]) : null, slots: e.slots || 0, lines: it.lines || null }; });
    const focused = () => page.evaluate(() => document.activeElement && document.activeElement.id);
    // Ask the question: chosen when new, written later; the exchange in full after the answer
    ex = await one("aq-u09-z01", 0);
    check(L("Ask the question: a new one shows the reply and the cue, and offers questions to choose from"), ex.typeKey === "ask" && ex.mode === "options" && ex.options.length === 4 && /Luca answers\s*Sono di Bologna\./.test(ex.prompt) && /Ask Luca \(a friend\)/.test(ex.prompt), JSON.stringify(ex));
    await layout(page, L("Choose the question"));
    await page.click('[data-opt="Dove sei?"]'); p = await panel();
    check(L("Ask the question: a wrong choice gives Not quite, with its note, the right question and the reply with its English"), ok(p, "Not quite") && /You chose Dove sei\?/.test(p.text) && /Di dove sei\?/.test(p.text) && /Sono di Bologna\./.test(p.text) && /I'm from Bologna\./.test(p.text), JSON.stringify(p));
    await layout(page, L("Choose the question, answered"));
    ex = await one("aq-u09-z01", 3);
    check(L("Ask the question: written from box 3"), ex.mode === "typed" && !!(await page.$("#answer")) && /write the question in Italian/.test(ex.prompt), JSON.stringify(ex));
    await layout(page, L("Write the question"));
    await page.fill("#answer", "Tu di dove sei"); await page.press("#answer", "Enter"); p = await panel();
    check(L("Ask the question: written with a subject pronoun added and no question mark, it gives Correct, with what was typed and the reply"), ok(p, "Correct") && /You: tu di dove sei/i.test(p.text) && /Sono di Bologna/.test(p.text), JSON.stringify(p));
    ex = await one("aq-u09-z01", 3);
    await page.fill("#answer", "Dove sei?"); await page.press("#answer", "Enter"); p = await panel();
    check(L("Ask the question: a wrong question written gives Not quite, with the right one and the explanation"), ok(p, "Not quite") && /Di dove sei\?/.test(p.text) && /di dove \+ essere/.test(p.text), JSON.stringify(p));

    // a greeting or a name in front (from 9.64): taken where it suits, else refused with its reason under what was typed; buon giorno in two words
    ex = await one("aq-u09-z01", 3);
    await page.fill("#answer", "Buon giorno Luca, di dove sei?"); await page.press("#answer", "Enter"); p = await panel();
    check(L("Ask the question: a greeting and the friend's name in front give Correct, and buon giorno in two words its note"), ok(p, "Correct") && /Usually one word: buongiorno\./.test(p.text), JSON.stringify(p));
    ex = await one("aq-u09-z01", 3);
    await page.fill("#answer", "Scusi, di dove sei?"); await page.press("#answer", "Enter"); p = await panel();
    check(L("Ask the question: Scusi to a friend gives Not quite, and says that scusi is for someone you call Lei"), ok(p, "Not quite") && /You typed: Scusi, di dove sei\?/.test(p.text) && /Scusi is for someone you call Lei\. Here you're speaking to someone you call tu: scusa\./.test(p.text), JSON.stringify(p));
    await layout(page, L("Write the question, the greeting wrong"));

    ex = await one("aq-u04-t03", 0); // two people answer, named in English (9.70)
    check(L("Ask the question: two people “answer”, and their names are joined in English"), /^Luca and Sara answer$/.test(await page.textContent(".prompt .who")), await page.textContent(".prompt .who"));

    // Where does it go?: a gap tapped when new, the whole sentence typed later
    ex = await one("pl-u08-z04", 0);
    let c = await cur();
    check(L("Where does it go?: the word above the sentence, a 44 px gap before each word and at the end, the English beneath"), ex.mode === "place" && (await page.$$(".plgap")).length === c.n + 1 && /mai\s*tap where it goes/.test(ex.prompt) && /I've never been to Rome/.test(ex.prompt), JSON.stringify(ex));
    const stray = await page.evaluate(() => content.list.filter(i => i.type === "place").map(it => { // every one of the course (9.76): the last gap beside the last word, the full stop after it
      const box = document.createElement("div"); box.className = "prompt placep"; box.style.width = document.querySelector(".prompt.placep").getBoundingClientRect().width + "px"; box.innerHTML = placePrompt(makeExercise(it, Object.assign({}, rec(it.id), { box: 0 })), null); document.querySelector(".prompt-card").appendChild(box);
      const gaps = [...box.querySelectorAll(".plgap")], last = gaps[gaps.length - 1], word = last.previousElementSibling, stop = last.nextElementSibling, r = last.getBoundingClientRect(), w = word.getBoundingClientRect();
      const bad = !/[^.!?…]$/.test(word.textContent) || (stop ? !/^[.!?…]+$/.test(stop.textContent) : /[.!?…]$/.test(it.it)) || (Math.abs((r.top + r.bottom) - (w.top + w.bottom)) > 6 && w.width + r.width + 12 < box.clientWidth); box.remove(); return bad ? it.id : ""; }).filter(Boolean));
    check(L("Where does it go?: the last gap stands beside the last word, before the full stop, in every one of the course"), !stray.length, stray.length + ": " + stray.slice(0, 6).join(", "));
    check(L("Where does it go?: Check waits for a gap"), await page.$eval('[data-act="checkPlace"]', b => b.disabled));
    await layout(page, L("Where does it go?"));
    await tap(page, `[data-gap="${c.n}"]`);
    check(L("Where does it go?: a tapped gap shows the word in place, pressed"), await page.$eval(`[data-gap="${c.n}"]`, b => b.textContent.trim() === "mai" && b.getAttribute("aria-pressed") === "true") && !(await page.$eval('[data-act="checkPlace"]', b => b.disabled)));
    await tap(page, '[data-act="checkPlace"]'); p = await panel();
    check(L("Where does it go?: a wrong gap gives Not quite, the finished sentence with a tick, the learner's with a cross, and the gap's note"), ok(p, "Not quite") && /You put mai at the end/.test(p.text) && (await page.$$(".plin.ok")).length === 1 && (await page.$$(".plin.bad")).length === 1 && /Also right: Non sono stato mai a Roma/.test(p.text), JSON.stringify(p));
    await layout(page, L("Where does it go?, answered"));
    ex = await one("pl-u08-z04", 0); c = await cur();
    await tap(page, `[data-gap="${c.gaps[0]}"]`); await tap(page, '[data-act="checkPlace"]'); p = await panel();
    check(L("Where does it go?: the right gap gives Correct"), ok(p, "Correct"), JSON.stringify(p));
    ex = await one("pl-u08-z04", 3);
    check(L("Add it: from box 3 the sentence and its English, with the word's English to add, typed"), ex.mode === "typed" && /Add: never/.test(ex.prompt) && !/Add: mai/.test(ex.prompt) && !!(await page.$("#answer")), JSON.stringify(ex));
    await layout(page, L("Add it"));
    await page.fill("#answer", "Non sono stato mai a Roma"); await page.press("#answer", "Enter"); p = await panel();
    check(L("Add it: the other right place, typed, gives Correct"), ok(p, "Correct"), JSON.stringify(p));
    // the question's speaker reads the sentence only where it is good Italian without its word (from 9.71): never “Non riesco trovare il telefono”
    for (const [id, word, said] of [["pl-u01-w01", null, true], ["pl-u04-w03", "a", false]]) for (const box of [0, 3]) {
      ex = await one(id, box);
      const kind = box ? "Add it" : "Where does it go?";
      check(L(`${kind}: ${said ? "a speaker beside a sentence that is right without its word" : `no speaker beside a sentence that is wrong without its ${word}`}`), !!(await page.$(".prompt-card [data-say]")) === said, JSON.stringify(ex));
      if (said) continue;
      await tap(page, '[data-act="giveup"]'); p = await panel();
      check(L(`${kind}: …and the answer panel's speaker reads it whole`), (await page.$eval(".fb-head [data-say]", b => b.dataset.say)) === "Non riesco a trovare il telefono.", JSON.stringify(p));
    }

    // Mi dispiace: the panel's table says who with the pronoun, the verb staying the same (from 9.71), never dispiaccio, dispiaci…
    for (const [id, box, title, rows] of [["s-u04-z61", 0, "Word order", ["mi dispiace*", "ti dispiace", "gli, le dispiace", "ci dispiace", "vi dispiace", "gli dispiace"]],
      ["s-u04-z61", 1, "Fill in the blank", ["mi dispiace*", "ti dispiace", "gli, le dispiace", "ci dispiace", "vi dispiace", "gli dispiace"]],
      ["s-u04-23", 1, "another sentence", null]]) {
      ex = await one(id, box, "noListen"); await tap(page, '[data-act="giveup"]'); p = await panel();
      const got = await page.$$eval(".fb .conjtable > div", ds => ds.map(d => `${d.querySelector("span").textContent} ${d.lastChild.textContent}${d.querySelector("b") ? "*" : ""}`));
      if (rows) check(L(`Mi dispiace, ${title}: the panel's table is mi dispiace, ti dispiace…, the sentence's own in bold, and says that the pronoun says who`), JSON.stringify(got) === JSON.stringify(rows) && /the pronoun says who: to me, to you/.test(p.text), JSON.stringify([got, p.text]));
      else check(L("Mi dispiace: a sentence with an ordinary verb keeps the table of its six persons"), got.length === 6 && /^io /.test(got[0]) && !/the pronoun says who/.test(p.text), JSON.stringify([got, p.text]));
      await layout(page, L(`Mi dispiace, ${title}, answered`));
    }

    // Which ones work?: tick every one that works
    ex = await one("mu-u21-z01", 0); c = await cur();
    check(L("Which ones work?: the sentence with its gap, the English and Tick every one that works, never how many"), ex.mode === "multi" && /Ho comprato\s*gap\s*mele\./.test(ex.prompt) && /I bought some apples/.test(ex.prompt) && /Tick every one that works/.test(ex.prompt) && (await page.$$("[data-multi]")).length === c.oks.length, JSON.stringify(ex));
    check(L("Which ones work?: Check waits for a tick"), await page.$eval('[data-act="checkMulti"]', b => b.disabled));
    await layout(page, L("Which ones work?"));
    for (let i = 0; i < c.oks.length; i++) if (c.oks[i]) await tap(page, `[data-multi="${i}"]`);
    check(L("Which ones work?: a ticked option is pressed, with its box ticked"), await page.evaluate(() => [...document.querySelectorAll("[data-multi]")].every(b => (b.getAttribute("aria-pressed") === "true") === !!b.querySelector(".mbox svg"))));
    await tap(page, '[data-act="checkMulti"]'); p = await panel();
    check(L("Which ones work?: exactly the right ones gives Correct"), ok(p, "Correct"), JSON.stringify(p));
    ex = await one("mu-u21-z01", 0); c = await cur();
    await tap(page, `[data-multi="${c.oks.indexOf(true)}"]`); await tap(page, `[data-multi="${c.oks.indexOf(false)}"]`); await tap(page, '[data-act="checkMulti"]'); p = await panel();
    check(L("Which ones work?: one right, one wrong ticked gives Not quite, every option with a tick or cross, the one ticked wrongly and the one missed marked, and every note"), ok(p, "Not quite") && (await page.$$(".mopt .omark")).length === c.oks.length && (await page.$$(".mopt.right.missed")).length === 1 && (await page.$$(".mopt.wrong")).length === 1 && /\(you ticked it\)/.test(p.text) && /\(you missed it\)/.test(p.text), JSON.stringify(p));
    await layout(page, L("Which ones work?, answered"));

    // Fill the grid: typed box by box, Enter moving on
    ex = await one("gr-u06-z02", 1); c = await cur();
    check(L("Fill the grid: a table with its boxes, the first box focused"), ex.mode === "grid" && (await page.$$(".gridt input[data-gbx]")).length === c.boxes.length && (await focused()) === "gbx0", JSON.stringify(ex));
    await layout(page, L("Fill the grid"));
    for (let i = 0; i < c.boxes.length; i++) { await page.keyboard.type(c.boxes[i]); if (i < c.boxes.length - 1) { await page.keyboard.press("Enter"); if ((await focused()) !== "gbx" + (i + 1)) break; } }
    check(L("Fill the grid: Enter moves to the next box"), (await focused()) === "gbx" + (c.boxes.length - 1));
    await page.keyboard.press("Enter"); p = await panel();
    check(L("Fill the grid: every box right gives Correct, with the finished table and a speaker for each row"), ok(p, "Correct") && (await page.$$(".fb .gridt.done tbody tr")).length === 6 && (await page.$$(".fb .gridt.done [data-say]")).length === 6, JSON.stringify(p));
    await layout(page, L("Fill the grid, answered"));
    ex = await one("gr-u06-z02", 1); c = await cur();
    for (let i = 0; i < c.boxes.length; i++) await page.fill(`#gbx${i}`, i === 1 ? "quel" : c.boxes[i]);
    await tap(page, '[data-act="checkGrid"]'); p = await panel();
    check(L("Fill the grid: a wrong box gives Not quite, crossed with the cell as it should be beneath, the others ticked, and its note"), ok(p, "Not quite") && (await page.$$(".gridt .gmark.bad")).length === 1 && (await page.$$(".gridt .gfix")).length === 1 && /quello zaino/.test(await page.$eval(".gridt .gfix", e => e.textContent)) && /zaino takes lo/.test(p.text), JSON.stringify(p));
    await layout(page, L("Fill the grid, a box wrong"));
    const wide = await page.evaluate(() => { // every grid of the course (9.63): marked right or wrong, never wider than it was, and never wider than the screen
      const out = [], uneven = [], w = () => document.querySelector(".gridcard .gridt").getBoundingClientRect().width;
      for (const it of content.list.filter(i => i.type === "grid")) {
        const ex = makeExercise(it, Object.assign({}, rec(it.id), { box: 0 }));
        const show = (fb) => { session = { kind: "unit", unitId: it.unit, queue: [{ ex, repeat: false }], pos: 0, done: 0, total: 1, correct: 0, answered: 0, xp: 0, promoted: 0, missed: [], missedIds: new Set(), finished: false }; S.screen = "session"; S.feedback = fb; S.retry = null; S.flagOpen = false; if (!fb) resetExState(); render(); };
        const side = (what) => { const o = document.documentElement.scrollWidth - window.innerWidth; if (o > 1) out.push(`${it.id} ${what}: ${o} px past the screen`); };
        show(null); side("asked"); const asked = w();
        for (let c = 1; c < it.head.length; c++) { // from 9.72: a box standing alone in its cell is as wide as the others of its column, so its width tells nothing
          const alone = ex.boxes.map((b, i) => [b, i]).filter(([b]) => b.c === c && !ex.grid[b.r][c - 1].parts.join("").trim() && ex.grid[b.r][c - 1].blanks.length === 1).map(([, i]) => document.getElementById("gbx" + i).getBoundingClientRect().width);
          if (Math.max(...alone) - Math.min(...alone) > 1) uneven.push(`${it.id} column ${c}: ${alone.map(Math.round).join(", ")} px`);
        }
        for (const ok of [true, false]) {
          ex.lastCells = {}; ex.boxes.forEach((b, i) => { ex.lastCells[i] = { ok, given: ok ? b.accepted[0] : "x" }; });
          show({ ok, given: "x", correct: "x" }); side(ok ? "right" : "wrong"); if (w() > asked + 1) out.push(`${it.id} ${ok ? "right" : "wrong"}: ${Math.round(w() - asked)} px wider once marked`);
        }
      }
      return { out, uneven };
    });
    check(L("Fill the grid: no grid of the course is wider than the screen, asked or marked, nor grows when it is marked"), !wide.out.length, wide.out.length + ": " + wide.out.slice(0, 5).join("; "));
    check(L("Fill the grid: every box of a column is as wide as the others, wherever it stands alone in its cell"), !wide.uneven.length, wide.uneven.length + ": " + wide.uneven.slice(0, 5).join("; "));

    // Put it in order: the first line in place, the others tapped into numbered places, speakers hidden until the answer
    ex = await one("dl-u14-z01", 0); c = await cur();
    const speakers = [...new Set(c.lines.map(l => l[0]))];
    const shownBefore = ex.prompt + (await page.textContent(".dslots")) + (await page.textContent(".dpool"));
    check(L("Put it in order: the first line in place, a numbered place for each of the others, no speaker named"), ex.mode === "dialogue" && (await page.$$(".dslot")).length === c.lines.length && (await page.$$(".dpool .dcard")).length === c.slots && !speakers.some(sp => shownBefore.includes(sp)), JSON.stringify(ex));
    check(L("Put it in order: Check waits until every line is placed"), await page.$eval('[data-act="checkDialogue"]', b => b.disabled));
    await layout(page, L("Put it in order"));
    await tap(page, '[data-dpick="2"]');
    check(L("Put it in order: a tapped line goes to the next place"), (await page.$$(".dslot .dcard.placed")).length === 1);
    await tap(page, '[data-dunpick="2"]');
    check(L("Put it in order: tapping a placed line takes it back"), (await page.$$(".dslot .dcard.placed")).length === 0 && (await page.$$(".dpool .dcard")).length === c.slots);
    for (let i = 1; i <= c.slots; i++) await tap(page, `[data-dpick="${i}"]`);
    await tap(page, '[data-act="checkDialogue"]'); p = await panel();
    check(L("Put it in order: the item's order gives Correct, with the whole exchange, speakers and English"), ok(p, "Correct") && (await page.$$(".fb .xchg .xl")).length === c.lines.length && speakers.every(sp => p.text.includes(sp)) && c.lines.every(l => p.text.includes(l[2])), JSON.stringify(p));
    await layout(page, L("Put it in order, answered"));
    ex = await one("dl-u14-z01", 0); c = await cur();
    for (let i = c.slots; i >= 1; i--) await tap(page, `[data-dpick="${i}"]`);
    await tap(page, '[data-act="checkDialogue"]'); p = await panel();
    check(L("Put it in order: another order gives Not quite, each misplaced line crossed and its note naming its place"), ok(p, "Not quite") && (await page.$$(".dslot.wrong")).length >= 2 && /is line \d, not \d/.test(p.text), JSON.stringify(p));

    check(L("no script errors"), !page.errors.length, page.errors.join("\n"));
    await context.close();
  }
  console.log("  New exercise types checked");
}

/* ---------- read aloud ---------- */
// A stand-in for the phone's speech, run in the page before the app: it lists the given voices, plays each
// utterance for 300 ms in turn, and records what was read (window.__said) and how often it was stopped.
/* ---------- Reports (from 9.19) ---------- */
const REPORT_KEYS = ["kind", "app version", "copy", "item", "unit", "exercise", "shown", "expected", "given", "note", "screen", "browser", "errors"]; // all a report may hold
const fieldsOf = (text) => { const out = {}; let last = null; for (const l of String(text).split("\n")) { const m = l.match(/^([a-z][a-z ]*[a-z]): (.*)$/); if (m) { out[m[1]] = m[2]; last = m[1]; } else if (last && l.startsWith("  ")) out[last] += "\n" + l.trim(); } return out; };
const linkOf = (u) => { const x = new URL(u); return { base: x.origin + x.pathname, keys: [...x.searchParams.keys()], template: x.searchParams.get("template"), title: x.searchParams.get("title"), report: x.searchParams.get("report"), subject: x.searchParams.get("subject"), body: x.searchParams.get("body"), length: u.length }; };
async function reports(browser, origin) {
  // window.open is replaced, so a report link opens nothing: the address it was given is kept to be checked (window.__openFails: as a view that can't open links)
  const stub = () => { window.__opened = []; window.open = (u) => { window.__opened.push(String(u)); return window.__openFails ? null : {}; }; };
  for (const [width, height, scheme, label] of [[390, 844, "light", "390×844 light"], [360, 740, "dark", "360×740 dark"], [325, 703, "light", "120% text"]]) {
    const L = (t) => `Reports, ${label}: ${t}`;
    const { page, context } = await openApp(browser, origin, { width, height, scheme, init: stub, permissions: ["clipboard-read", "clipboard-write"] });
    const start = page.url(), V = await page.evaluate("APP_VERSION");
    const opened = () => page.evaluate(() => window.__opened.slice());
    const clip = () => page.evaluate(() => navigator.clipboard.readText());
    const sheet = () => page.evaluate(() => {
      const bg = document.getElementById("reportBg"), k = bg && bg.querySelector(".reportsheet");
      if (!k) return null;
      const r = k.getBoundingClientRect(), box = k.querySelector("#reportText");
      return { head: k.querySelector("#rp-t").textContent, line: k.querySelector("#rp-d").textContent, long: !!k.querySelector("#rp-long"), state: (k.querySelector(".rp-state") || {}).textContent || "",
        text: S.rsheet.text, box: box ? { value: box.value, selected: box.selectionStart === 0 && box.selectionEnd === box.value.length && document.activeElement === box } : null,
        acts: [...k.querySelectorAll("button[data-act]")].map(b => b.dataset.act), github: (k.querySelector('[data-act="rpGithub"]') || {}).textContent || "",
        inside: r.top >= -0.5 && r.bottom <= window.innerHeight + 0.5 && r.left >= -0.5 && r.right <= window.innerWidth + 0.5, focus: k.contains(document.activeElement),
        behind: [...app.children].filter(c => c !== bg).every(c => c.inert), sideways: document.documentElement.scrollWidth > window.innerWidth + 1 || k.scrollWidth > k.clientWidth + 1,
        small: [...k.querySelectorAll("button, summary, textarea")].filter(b => b.offsetParent !== null).map(b => [b.textContent.trim().slice(0, 20), b.getBoundingClientRect()]).filter(([, c]) => c.width < 43.5 || c.height < 43.5).map(([t, c]) => `${t} ${Math.round(c.width)}×${Math.round(c.height)}`) };
    });
    const sheetOk = (k) => k && k.inside && k.focus && k.behind && !k.sideways && !k.small.length;
    const toData = async (sec) => { await page.evaluate((sec) => { S.screen = "data"; S.scrollTo = sec; render(); }, sec); await settle(page); };
    const safe = (text) => Object.keys(fieldsOf(text)).every(k => REPORT_KEYS.includes(k)) && !/"box"|lapses|settings|currentUnit|synonyms/.test(text);

    // 1. A content problem from the answer panel: Flag this item, then Report it
    const itemId = "s-u05-03";
    await page.evaluate((id) => {
      const it = content.items[id];
      session = { kind: "unit", unitId: it.unit, queue: [{ ex: makeExercise(it, rec(id)), repeat: false }], pos: 0, done: 0, total: 1, correct: 0, answered: 0, xp: 0, promoted: 0, missed: [], missedIds: new Set(), finished: false };
      S.screen = "session"; S.feedback = null; S.rule = null; S.leaveAsk = false; S.retry = null; resetExState(); render(); finishAnswer(false, "", "zzz");
    }, itemId);
    await settle(page);
    await tap(page, '[data-act="flagOpen"]');
    await page.fill("#flagNote", "The answer looks wrong to me");
    await tap(page, '[data-act="flagSave"]');
    check(L("after Save flag, the answer panel says Flagged and offers Report it, at least 44 px"), await page.evaluate(() => /Flagged\./.test(document.querySelector(".fb-actions").textContent) && (() => { const b = document.querySelector('.fb [data-act="reportFlag"]'); if (!b) return false; const r = b.getBoundingClientRect(); return r.width >= 43.5 && r.height >= 43.5; })()));
    await layout(page, L("the answer panel with Report it"), { zoomOnly: true });
    const before = await page.evaluate(() => JSON.stringify({ pos: session.pos, answered: session.answered, fb: [S.feedback.ok, S.feedback.given] }));
    await tap(page, '.fb [data-act="reportFlag"]');
    let k = await sheet();
    check(L("Report it opens the report sheet over the session"), k && k.head === "Report this item" && (await screen(page)) === "session", JSON.stringify(k && k.head));
    check(L("the sheet says the page will be public, what the report holds, and that it needs a GitHub account (otherwise Copy)"), k && /public page/.test(k.line) && /GitHub account/.test(k.line) && /use Copy/.test(k.line) && /holds the exercise, the answers and your note, and nothing about you or your progress/.test(k.line), k && k.line);
    check(L("it offers Open GitHub, Copy and Close (no email: REPORT_TO has none)"), k && k.acts.join() === "rpGithub,rpCopy,rpClose", k && k.acts.join());
    check(L("the sheet sits within the screen, takes the focus, keeps the session out of reach, and its controls are 44 px"), sheetOk(k), JSON.stringify(k && { inside: k.inside, focus: k.focus, behind: k.behind, sideways: k.sideways, small: k.small }));
    await tap(page, ".rp-text summary");
    check(L("See the report shows the report itself"), await page.evaluate(() => { const p = document.querySelector(".rp-text pre"); return !!p && p.offsetParent !== null && p.textContent === S.rsheet.text && p.textContent.startsWith("Ripasso report 1\n"); }));
    await tap(page, '[data-act="rpGithub"]');
    let urls = await opened(), u = urls.length === 1 && linkOf(urls[0]), f = u && fieldsOf(u.report || "");
    const want = await page.evaluate((id) => { const it = content.items[id], ex = current().ex; return { unit: `u05 (${content.unitById.u05.title})`, exercise: ex.type, expected: ex.shownAnswer || ex.correct || "" }; }, itemId);
    check(L("Open GitHub opens the repository's new-issue form, content-problem.yml, filled in through the address, within 6,000 characters"), u && u.base === "https://github.com/grantgilford/ripasso-italiano/issues/new" && u.template === "content-problem.yml" && u.keys.join() === "template,title,report" && u.length <= 6000, JSON.stringify(urls).slice(0, 300));
    check(L("…the title starts with the unit and the item id"), u && u.title.startsWith(`u05 · ${itemId} · `), u && u.title);
    check(L("…and the report carries the right fields"), f && u.report.startsWith("Ripasso report 1\n") && f.kind === "content problem" && f["app version"] === V && f.copy === "browser" && f.item === itemId && f.unit === want.unit && f.exercise === want.exercise && f.expected === want.expected && f.given === "zzz" && f.note === "The answer looks wrong to me" && f.shown, JSON.stringify(f));
    check(L("…and nothing else (no progress, settings or other flags)"), u && safe(u.report), u && u.report);
    check(L("the link opened nothing here: the page stayed, with no new tab and nothing loaded from outside"), page.url() === start && context.pages().length === 1 && !page.outside.length, page.outside.join());
    k = await sheet();
    check(L("the sheet then says GitHub has opened, and the flag is marked reported"), k && /GitHub has opened with the report filled in/.test(k.state) && await page.evaluate(() => { const f = progress.flags[flagId(current().ex)]; return f.reportedAt > 0 && Store.get("itapp.progress.v1").flags[flagId(current().ex)].reportedAt === f.reportedAt; }), k && k.state);
    await tap(page, '[data-act="rpClose"]');
    check(L("Close closes it, leaving the session as it was, and the panel says Flagged and reported"), !(await sheet()) && (await page.evaluate(() => JSON.stringify({ pos: session.pos, answered: session.answered, fb: [S.feedback.ok, S.feedback.given] }))) === before && await page.evaluate(() => /Flagged and reported\./.test(document.querySelector(".fb-actions").textContent) && ![...app.children].some(c => c.inert)));

    // 2. A missing answer: Accept my answer, then Suggest it for everyone
    const card = await page.evaluate(() => {
      progress.settings.fcDir = "it-en";
      const it = content.byUnit.fc01[3], ex = makeExercise(it, rec(it.id));
      session = { kind: "flashcards", unitId: "fc01", queue: [{ ex, repeat: false }], pos: 0, done: 0, total: 1, correct: 0, answered: 0, xp: 0, promoted: 0, missed: [], missedIds: new Set(), finished: false };
      S.screen = "session"; S.feedback = null; S.retry = null; resetExState(); render();
      return { id: it.id, it: [].concat(it.it).join(" / "), en: [].concat(it.en).join(" · "), type: ex.type };
    });
    await page.fill("#answer", "a learner's own answer"); await tap(page, '[data-act="check"]'); await settle(page);
    await tap(page, '[data-act="accept"]');
    check(L("after Accept my answer, the panel offers Suggest it for everyone, at least 44 px"), await page.evaluate(() => { const b = document.querySelector('.fb [data-act="suggest"]'); if (!b) return false; const r = b.getBoundingClientRect(); return r.width >= 43.5 && r.height >= 43.5; }));
    await tap(page, '.fb [data-act="suggest"]');
    k = await sheet();
    check(L("Suggest it for everyone opens the sheet, saying what it holds"), k && k.head === "Suggest this answer" && /the card, its answers and what you typed/.test(k.line) && sheetOk(k), JSON.stringify(k && [k.head, k.line, k.small]));
    await tap(page, '[data-act="rpGithub"]');
    urls = await opened(); u = linkOf(urls[urls.length - 1]); f = fieldsOf(u.report || "");
    check(L("…its link opens missing-answer.yml with the card, its answers and what was typed"), u.template === "missing-answer.yml" && u.title.startsWith(`fc01 · ${card.id} · missing answer: `) && f.kind === "missing answer" && f.item === card.id && f.shown === card.it && f.expected === card.en && f.given === "a learner's own answer" && f.exercise === card.type && safe(u.report) && u.length <= 6000, JSON.stringify(f));
    await page.keyboard.press("Escape"); await settle(page);
    check(L("Escape closes the sheet"), !(await sheet()));
    await page.evaluate(() => { session = null; S.feedback = null; S.screen = "home"; render(); });

    // 3. Your data: flagged items, each with Report beside Remove, and Report all
    await page.evaluate(() => {
      const T = Date.now(), mk = (id, unit, n, extra) => ({ id, unit, exercise: "Typed recall", prompt: "prompt " + n, expected: "answer " + n, given: "given " + n, note: n % 2 ? "note " + n : "", createdAt: T - n, updatedAt: T - n, version: APP_VERSION, ...extra });
      progress.flags.f1 = mk("v-fiore", "u02", 1); progress.flags.f2 = mk("v-zaino", "u02", 2); progress.flags.f3 = mk("g-u01-02", "u01", 3, { reportedAt: T - 864e5 });
      saveProgress();
    });
    await toData("sec-flags");
    const rows = await page.evaluate(() => [...document.querySelectorAll("#sec-flags .frow")].map(r => ({ report: !!r.querySelector("[data-reportflag]"), remove: !!r.querySelector("[data-unflag]"), level: (() => { const a = r.querySelector("[data-reportflag]"), b = r.querySelector("[data-unflag]"); return a && b && Math.abs(a.getBoundingClientRect().top - b.getBoundingClientRect().top) < 2; })(), reported: /Reported on \d+ \w+ \d{4}/.test(r.textContent) })));
    check(L("every flag has Report beside Remove"), rows.length >= 4 && rows.every(r => r.report && r.remove && r.level), JSON.stringify(rows));
    check(L("a reported flag says Reported on <date>, and only those"), rows.filter(r => r.reported).length === 2, JSON.stringify(rows.map(r => r.reported)));
    check(L("the old wording about asking Claude is gone"), !(await page.evaluate(() => /Ask Claude/.test(document.body.textContent))));
    await layout(page, L("Your data, flagged items"));
    const unrep = await page.evaluate(() => unreportedFlags().length);
    check(L("Report all names how many are not yet reported"), new RegExp(`^Report all ${unrep} not yet reported$`).test(await page.textContent('[data-act="reportFlags"]')), await page.textContent('[data-act="reportFlags"]'));
    await tap(page, '[data-act="reportFlags"]');
    k = await sheet();
    check(L("Report all opens one sheet for them all"), k && k.head === `Report ${unrep} items` && sheetOk(k), JSON.stringify(k && [k.head, k.small]));
    await tap(page, '[data-act="rpCopy"]');
    k = await sheet();
    check(L("Copy copies the report, and says so"), (await clip()) === k.text && /^Copied\./.test(k.state) && !k.box, k.state);
    check(L("…one report per flag, in one text"), (k.text.match(/^Ripasso report 1$/gm) || []).length === unrep && safe(k.text));
    await tap(page, '[data-act="rpGithub"]');
    urls = await opened(); u = linkOf(urls[urls.length - 1]);
    check(L("…and Open GitHub fills them all into one issue"), u.template === "content-problem.yml" && (u.report.match(/^Ripasso report 1$/gm) || []).length === unrep && u.length <= 6000 && /items · content problems$/.test(u.title), u.title);
    await tap(page, '[data-act="rpClose"]');
    check(L("…after which every flag says it was reported, and Report all is gone"), await page.evaluate(() => !unreportedFlags().length && !document.querySelector('[data-act="reportFlags"]') && [...document.querySelectorAll("#sec-flags .frow")].every(r => /Reported on/.test(r.textContent))));
    // too long for a link: Copy plus an empty form, with a note to paste
    await page.evaluate(() => { const T = Date.now(); for (let n = 0; n < 60; n++) progress.flags["long" + n] = { id: "v-fiore", unit: "u02", exercise: "Typed recall", prompt: "a long one " + n, expected: "il fiore", given: "la fiore", note: "This note is long on purpose, so that sixty of them make a report too long for a link. ".repeat(2), createdAt: T + n, updatedAt: T + n }; saveProgress(); render(); });
    await tap(page, '[data-act="reportFlags"]');
    k = await sheet();
    check(L("a report too long for a link says so, and offers Copy and open GitHub"), k && k.long && k.github === "Copy and open GitHub" && sheetOk(k), JSON.stringify(k && [k.long, k.github, k.small]));
    await tap(page, '[data-act="rpGithub"]');
    urls = await opened(); u = linkOf(urls[urls.length - 1]); k = await sheet();
    check(L("…which copies it and opens the form with only its title, saying to paste it in"), (await clip()) === k.text && u.template === "content-problem.yml" && u.keys.join() === "template,title" && u.length <= 6000 && /paste the report into the Report box/.test(k.state), k.state);
    // closing it: a tap beside it, and the back button
    await tap(page, '[data-act="rpClose"]');
    await tap(page, '[data-reportflag="f1"]');
    await page.mouse.click(4, 4); await settle(page);
    check(L("a tap beside the sheet closes it, and the focus goes back to Report"), !(await sheet()) && await page.evaluate(() => document.activeElement && document.activeElement.dataset.reportflag === "f1"));
    await tap(page, '[data-reportflag="f1"]');
    await page.goBack(); await settle(page);
    check(L("the back button closes the sheet and stays on Your data"), !(await sheet()) && (await screen(page)) === "data");
    // copying refused, and a view that can't open links
    await tap(page, '[data-reportflag="f1"]');
    await page.evaluate(() => { window.__openFails = true; });
    await tap(page, '[data-act="rpGithub"]');
    k = await sheet();
    check(L("where a link can't open, the report is copied instead, and the sheet says so"), /can't open links, so the report has been copied/.test(k.state) && (await clip()) === k.text && !k.box, k.state);
    await page.evaluate(() => { window.__openFails = false; navigator.clipboard.writeText = () => Promise.reject(new Error("not allowed")); document.execCommand = () => false; });
    await tap(page, '[data-act="rpCopy"]');
    k = await sheet();
    check(L("where copying isn't allowed, Copy shows the report in a box, selected, to copy by hand"), k.box && k.box.value === k.text && k.box.selected && /Copying isn't allowed here/.test(k.state) && sheetOk(Object.assign({}, k, { focus: true })), JSON.stringify(k && [k.state, k.box && k.box.selected, k.small]));
    await tap(page, '[data-act="rpClose"]');

    // 4. Accepted answers, each with Suggest, and Suggest all
    await page.evaluate(() => { const b = content.byUnit.fc01[5]; progress.synonyms[b.id] = ["another answer"]; saveProgress(); render(); });
    await toData("sec-answers");
    const acc = await page.evaluate(() => [...document.querySelectorAll("#sec-answers [data-suggest]")].map(b => b.closest(".frow").textContent));
    const asKept = await page.evaluate(() => normEn("a learner's own answer")); // kept as answers are compared: "a" and "to" left off, small letters
    check(L("Your data lists the accepted answers, each with Suggest"), acc.length === 2 && acc.some(t => t.includes("→ " + asKept)) && acc.some(t => /another answer/.test(t)), JSON.stringify(acc));
    await tap(page, `[data-suggest="${card.id}"]`);
    urls = await opened(); await tap(page, '[data-act="rpGithub"]');
    u = linkOf((await opened()).slice(-1)[0]); f = fieldsOf(u.report);
    check(L("Suggest sends that answer as a missing answer"), u.template === "missing-answer.yml" && f.item === card.id && f.given === asKept, JSON.stringify(f));
    await tap(page, '[data-act="rpClose"]');
    await tap(page, '[data-act="suggestAll"]');
    await tap(page, '[data-act="rpGithub"]');
    u = linkOf((await opened()).slice(-1)[0]);
    check(L("Suggest all sends them together"), u.template === "missing-answer.yml" && (u.report.match(/^Ripasso report 1$/gm) || []).length === 2 && safe(u.report));
    await tap(page, '[data-act="rpClose"]');
    await layout(page, L("Your data, accepted answers"));

    // 5. App problems: the problems the app noticed, Report and Clear, and Report an app problem
    await page.evaluate(() => { const T = Date.now(); Store.set("itapp.errors.v1", [1, 2, 3].map(n => ({ m: "TypeError: test problem " + n, at: "index.html:100:" + n, screen: "units", v: APP_VERSION, t: T - (4 - n) * 1000, n: n === 3 ? 3 : undefined }))); S.screen = "you"; render(); }); // kept oldest first, as the app keeps them
    await tap(page, '.srow[data-to="sec-problems"]');
    check(L("You → Report a problem opens Your data at Problems the app noticed (3)"), (await screen(page)) === "data" && /Problems the app noticed \(3\)/.test(await page.textContent("#sec-problems")) && await page.evaluate(() => { const t = document.getElementById("sec-problems").getBoundingClientRect().top; return t >= -1 && t < 120; }));
    await layout(page, L("Your data, problems"));
    await tap(page, '[data-act="reportErrors"]');
    k = await sheet();
    check(L("Report opens the sheet, saying it holds the errors, the version and the browser"), k && k.head === "Report an app problem" && /the problems the app noticed, the app's version and your browser/.test(k.line) && sheetOk(k));
    await tap(page, '[data-act="rpGithub"]');
    u = linkOf((await opened()).slice(-1)[0]); f = fieldsOf(u.report);
    check(L("…its link opens app-problem.yml with the browser and the three errors, newest first"), u.template === "app-problem.yml" && u.title.startsWith(`app · ${V} · `) && f.kind === "app problem" && /Chrome \d+/.test(f.browser) && f.errors.split("\n").length === 3 && /test problem 3 · index\.html:100:3 · 3 times$/.test(f.errors.split("\n")[0]) && f.screen === "units" && safe(u.report), JSON.stringify(f));
    await tap(page, '[data-act="rpClose"]');
    await tap(page, '[data-act="clearErrors"]');
    check(L("Clear empties the list, on this device"), /Problems the app noticed \(0\)/.test(await page.textContent("#sec-problems")) && (await stored(page, "itapp.errors.v1")) === null);
    await tap(page, '[data-act="reportApp"]');
    check(L("Report an app problem with nothing written asks for a description first"), !(await sheet()) && /First write what looks or works wrong/.test(await page.textContent("#sec-problems")) && await page.evaluate(() => document.activeElement.id === "problemNote"));
    await page.evaluate(() => { S.screen = "rules"; render(); S.screen = "you"; render(); S.screen = "data"; S.scrollTo = "sec-problems"; render(); });
    await page.fill("#problemNote", "The Rules screen jumps\nwhen I scroll");
    await tap(page, '[data-act="reportApp"]');
    await tap(page, '[data-act="rpGithub"]');
    u = linkOf((await opened()).slice(-1)[0]); f = fieldsOf(u.report);
    check(L("…with a description, it sends it, the screen the learner came from and the browser"), u.template === "app-problem.yml" && f.note === "The Rules screen jumps\nwhen I scroll" && f.screen === "rules" && f.browser && !f.errors && u.title === `app · ${V} · The Rules screen jumps when I scroll`, JSON.stringify(f));
    await tap(page, '[data-act="rpClose"]');
    check(L("…and the box is emptied once it is sent"), (await page.inputValue("#problemNote")) === "");

    // 6. Where REPORT_TO sends reports: no GitHub, an email address, neither
    await page.evaluate(() => { REPORT_TO.github = ""; REPORT_TO.email = "reports@example.org"; });
    await tap(page, '[data-reportflag="f1"]');
    k = await sheet();
    check(L("with only an email address, the sheet offers Email and Copy"), k.acts.join() === "rpEmail,rpCopy,rpClose" && /Email opens your mail app/.test(k.line), k.acts.join());
    await tap(page, '[data-act="rpEmail"]');
    u = linkOf((await opened()).slice(-1)[0]);
    check(L("…and Email opens a mailto: with the title and the report"), (await opened()).slice(-1)[0].startsWith("mailto:reports@example.org?") && u.subject && u.subject.startsWith("u02 · v-fiore · ") && u.body === k.text);
    await tap(page, '[data-act="rpClose"]');
    await page.evaluate(() => { REPORT_TO.email = ""; });
    await tap(page, '[data-reportflag="f1"]');
    k = await sheet();
    check(L("with neither, only Copy"), k.acts.join() === "rpCopy,rpClose" && /^Copy the report/.test(k.line), k.acts.join());
    await tap(page, '[data-act="rpClose"]');
    await page.evaluate(() => { REPORT_TO.github = "grantgilford/ripasso-italiano"; });

    // 7. The learning summary: copied, and saved as a text file
    await page.evaluate(() => { S.screen = "you"; render(); });
    await tap(page, '.srow[data-to="sec-summary"]');
    check(L("You → Learning summary opens Your data at the summary"), (await screen(page)) === "data" && await page.evaluate(() => { const t = document.getElementById("sec-summary").getBoundingClientRect().top; return t >= -1 && t < 120; }));
    await page.reload(); await page.waitForFunction(ready); // the clipboard as the browser has it
    await page.evaluate(() => { S.screen = "data"; S.scrollTo = "sec-summary"; render(); });
    await tap(page, '[data-act="summaryCopy"]');
    const sum = await clip(), wantSum = await page.evaluate(() => learningSummary());
    check(L("Copy my learning summary copies it, and says so"), sum === wantSum && /Copied/.test(await page.textContent("#sec-summary")));
    check(L("…with the most-missed items, the weakest kinds and units, each unit and the mix-ups"), /^# Ripasso learning summary, /.test(sum) && ["## Overall", "## The 30 most-missed items", "## Weakest kinds of exercise, last 30 days", "## Weakest units, last 30 days", "## Each unit: items started, learned and due", "## Words mixed up"].every(h => sum.includes(h)) && /never sends it/.test(sum), sum.slice(0, 400));
    const [dl] = await Promise.all([page.waitForEvent("download", { timeout: 3000 }).catch(() => null), tap(page, '[data-act="summarySave"]')]);
    const saved = dl && require("fs").readFileSync(await dl.path(), "utf8");
    check(L("Save as a text file saves the same text as a .txt file"), dl && /^ripasso-learning-summary-\d{4}-\d\d-\d\d\.txt$/.test(dl.suggestedFilename()) && saved === wantSum, dl && dl.suggestedFilename());
    await layout(page, L("Your data, learning summary"));

    check(L("no script errors"), !page.errors.length, page.errors.slice(0, 3).join("\n"));
    check(L("nothing loaded from outside the file"), !page.outside.length, page.outside.slice(0, 3).join("\n"));
    await context.close();
    console.log(`  Reports checked, ${label}`);
  }

  /* Problems the app noticed: script errors and unhandled rejections kept on the device (itapp.errors.v1), the last 20 */
  {
    const { page, context } = await openApp(browser, origin, { width: 390, height: 844, scheme: "light" });
    const kept = () => stored(page, "itapp.errors.v1");
    const progressBefore = await savedProgress(page);
    const keeps = (n, last) => until(async () => { const e = await kept(); return !!e && e.length === n && (!last || last.test(e[e.length - 1].m) ); });
    await page.evaluate(() => { setTimeout(() => { throw new TypeError("a test error"); }); });
    await keeps(1);
    let e = await kept(), V = await page.evaluate("APP_VERSION");
    check("Errors: a thrown error is kept, with its message, place, screen, version and time", e && e.length === 1 && /a test error/.test(e[0].m) && typeof e[0].at === "string" && e[0].screen === "home" && e[0].v === V && Math.abs(e[0].t - Date.now()) < 60000, JSON.stringify(e));
    await page.evaluate(() => { Promise.reject(new Error("a test rejection")); });
    await keeps(2);
    e = await kept();
    check("Errors: an unhandled rejection is kept too", e.length === 2 && /Error: a test rejection/.test(e[1].m), JSON.stringify(e[1]));
    await page.evaluate(() => { for (let n = 0; n < 25; n++) setTimeout(() => { throw new Error("test error " + n); }); });
    await keeps(20, /test error 24/);
    e = await kept();
    check("Errors: the list is capped at the last 20", e.length === 20 && /test error 24/.test(e[19].m) && /test error 5/.test(e[0].m), JSON.stringify(e.map(x => x.m)).slice(0, 300));
    await page.evaluate(() => { const f = () => { throw new Error("the same error"); }; for (let n = 0; n < 3; n++) setTimeout(f); });
    await until(async () => { const e = await kept(); return /the same error/.test(e[19].m) && e[19].n === 3; });
    e = await kept();
    check("Errors: the same error again and again is kept once, with how many times", /the same error/.test(e[19].m) && e[19].n === 3 && !/the same error/.test(e[18].m), JSON.stringify(e.slice(-2)));
    check("Errors: saved progress is untouched, and they are not part of progress (so never synced) or a backup", (await savedProgress(page)) === progressBefore && await page.evaluate(() => !/test error|errors\.v1/.test(JSON.stringify(progress)) && !/test error/.test(backupText())));
    await saveText(page, "itapp.errors.v1", "{damaged"); // a row that can't be read, as the app next opens
    await page.reload(); await page.waitForFunction(ready);
    await page.evaluate(() => { S.screen = "data"; render(); });
    check("Errors: a damaged list counts as none, and Your data still draws", /Problems the app noticed \(0\)/.test(await page.textContent("#sec-problems")));
    await page.evaluate(() => { setTimeout(() => { throw new Error("after the damage"); }); }); await keeps(1);
    e = await kept();
    check("Errors: …and keeping one starts a new list", e && e.length === 1 && /after the damage/.test(e[0].m));
    const n = page.errors.length;
    await page.evaluate(() => { IDBObjectStore.prototype.put = function () { throw new DOMException("no room", "QuotaExceededError"); }; setTimeout(() => { throw new Error("storage refused"); }); });
    await until(async () => page.errors.length >= n + 1); await settle(page);
    check("Errors: a device that refuses to store them simply forgets, with no further error", page.errors.length === n + 1 && (await kept()).length === 1);
    await context.close();
    console.log("  Problems the app noticed checked");
  }
}

function fakeSpeech(voices) {
  if (voices === null) return `Object.defineProperty(window, "speechSynthesis", { value: undefined, configurable: true }); window.SpeechSynthesisUtterance = undefined;`;
  return `(() => {
    const voices = ${JSON.stringify(voices)}, said = window.__said = [], queue = [];
    let cur = null, timer = 0;
    const next = () => {
      cur = queue.shift() || null; fake.speaking = !!cur; fake.pending = queue.length > 0;
      if (!cur) return;
      said.push({ text: cur.text, lang: cur.lang, rate: cur.rate, voice: cur.voice ? cur.voice.name : null });
      timer = setTimeout(() => { const u = cur; next(); if (u.onend) u.onend({}); }, 300);
    };
    const fake = { speaking: false, pending: false, paused: false, cancels: 0,
      getVoices: () => voices.map(v => Object.assign({ localService: true, default: false, voiceURI: v.name }, v)),
      speak(u) { queue.push(u); if (!cur) next(); else fake.pending = true; },
      cancel() { fake.cancels++; clearTimeout(timer); const was = [cur].concat(queue.splice(0)).filter(Boolean); cur = null; fake.speaking = fake.pending = false; was.forEach(u => u.onerror && u.onerror({ error: "interrupted" })); },
      resume() { }, pause() { }, addEventListener() { }, removeEventListener() { } };
    Object.defineProperty(window, "speechSynthesis", { value: fake, configurable: true });
    window.SpeechSynthesisUtterance = function (t) { this.text = t; this.lang = ""; this.rate = 1; this.voice = null; };
  })();`;
}
const VOICES = [{ name: "English (test)", lang: "en-GB" }, { name: "Italiano (test)", lang: "it-IT" }];

async function readAloud(browser, origin) {
  const said = (page) => page.evaluate(() => window.__said.slice());
  const clearSaid = (page) => page.evaluate(() => { window.__said.length = 0; });
  const visible = (page, sel) => page.$$eval(sel, es => es.filter(e => e.offsetParent !== null).length);
  const { page, context } = await openApp(browser, origin, { width: 390, height: 844, scheme: "light", init: fakeSpeech(VOICES), touch: true });
  const speakerText = (sel) => page.$eval(sel, b => b.dataset.say);
  const parts = (t) => page.evaluate(t => speakable(t), t);

  // Today, the lesson, its dialogue and its "wrong → right" pairs
  check("Read aloud: the Lo sapevi? card has a speaker for its Italian", await page.$("#tipcard .tip-h [data-say]"));
  await page.evaluate(() => { S.refUnit = "u01"; S.refTab = "lesson"; S.screen = "reference"; render(); });
  const lex = await page.$$eval(".lex > div", ds => ds.map(d => ({ it: d.querySelector(".lit").textContent.trim(), say: !!d.querySelector(".lit [data-say]") })));
  check("Read aloud: every lesson example has a speaker", lex.length && lex.every(x => x.say), `${lex.filter(x => !x.say).length} of ${lex.length} without`);
  check("Read aloud: every dialogue has Listen to the dialogue, and a speaker on each line", (await page.$$(".dlg")).length && (await page.$$eval(".dlg", ds => ds.every(d => d.querySelector(".dlg-all") && [...d.querySelectorAll(".lit")].every(l => l.querySelector("[data-say]"))))));
  check("Read aloud: the right version of each “wrong → right” pair has a speaker, the wrong one none", (await page.$$eval(".lfix .fx", fs => fs.length && fs.every(f => f.querySelector(".yes [data-say]") && !f.querySelector(".no [data-say]")))));
  await page.locator(".lex .lit [data-say]").first().scrollIntoViewIfNeeded();
  const first = await page.$eval(".lex .lit [data-say]", b => speakable(b.dataset.say));
  await clearSaid(page); await page.tap(".lex .lit [data-say]");
  let s1 = await said(page);
  check("Read aloud: a lesson example is read in Italian, with the Italian voice, at Normal speed", first.join() === lex[0].it && s1.length === 1 && s1[0].text === lex[0].it && s1[0].lang === "it-IT" && s1[0].voice === "Italiano (test)" && s1[0].rate === 0.9, JSON.stringify(s1) + " / " + lex[0].it);
  check("Read aloud: the speaker that is playing shows it", await page.$(".lex .lit [data-say].on"));
  await until(() => page.evaluate(() => !document.querySelector(".lex .lit [data-say].on")));
  check("Read aloud: …and goes back to the speaker when it ends", !(await page.$(".lex .lit [data-say].on")));
  const lines = await page.$eval(".dlg", d => [...d.querySelectorAll(".lit [data-say]")].flatMap(b => speakable(b.dataset.say)));
  await page.locator(".dlg-all").first().scrollIntoViewIfNeeded();
  await clearSaid(page); await page.tap(".dlg-all");
  check("Read aloud: Listen to the dialogue reads it line by line and offers Stop", (await page.$(".dlg-all.on")) && (await page.$eval(".dlg-all.on .lbl-stop", e => e.offsetParent !== null)));
  await until(async () => (await said(page)).length >= 2); // two lines read, the rest still to come
  const cancels = await page.evaluate(() => speechSynthesis.cancels);
  await page.tap(".dlg-all");
  s1 = await said(page);
  check("Read aloud: the lines come in order, and a second tap stops them", s1.length >= 2 && s1.length < lines.length && s1.every((x, i) => x.text === lines[i]) && (await page.evaluate(() => speechSynthesis.cancels)) > cancels && !(await page.$(".dlg-all.on")) && !(await page.evaluate(() => speechSynthesis.speaking)), JSON.stringify(s1.map(x => x.text)) + "\n" + JSON.stringify(lines));
  await page.tap(".dlg-all"); await until(() => page.evaluate(() => speechSynthesis.speaking || !!sayNow));
  await page.evaluate(() => { S.refTab = "glossary"; render(); });
  check("Read aloud: switching to another screen stops the reading", !(await page.evaluate(() => speechSynthesis.speaking || !!sayNow)));

  // the glossary, verb tables and Look up
  await page.evaluate(() => { S.refUnit = "u02"; S.refTab = "glossary"; render(); });
  const nouns = await page.$$eval(".gloss td.it", ts => ts.map(t => ({ text: t.firstChild.textContent.trim(), say: t.querySelector("[data-say]") && t.querySelector("[data-say]").dataset.say })));
  check("Read aloud: every glossary word has a speaker reading the word beside it", nouns.length > 20 && nouns.every(n => n.say === n.text), JSON.stringify(nouns.filter(n => n.say !== n.text).slice(0, 3)));
  await page.evaluate(() => { S.refUnit = "u03"; render(); });
  await clearSaid(page); await page.evaluate(() => document.querySelector(".conj > .say").click());
  const table = (await said(page)).map(x => x.text);
  await until(async () => (await said(page)).length >= 6 && !(await page.evaluate(() => speechSynthesis.speaking)), 15000); // the whole table read
  const all = (await said(page)).map(x => x.text);
  check("Read aloud: a verb table is read one person at a time (io …, tu …)", table.length === 1 && /^io \S/.test(table[0]) && all.length === 6 && /^tu \S/.test(all[1]), all.join(" | "));
  await page.evaluate(() => { S.refUnit = "vb"; render(); [...document.querySelectorAll("details.vref")].slice(0, 12).forEach(d => { d.open = true; }); }); // a verb's tables are drawn when its row opens
  await settle(page);
  const cmd = await page.evaluate(() => { const d = document.createElement("div"); d.innerHTML = vgTableHtml(vgItem("andare", "imperativo"), "imperativo"); const b = d.querySelector(".conj > .say"); return b && speakable(conjRead(b)).join(" | "); });
  check("Read aloud: in the Verbs section, commands are read bare (va', vada, andiamo…, no “tu va'”)", cmd === "va' | vada | andiamo | andate | vadano", cmd);
  const subj = await page.evaluate(() => { const b = [...document.querySelectorAll(".conj > .say")].find(x => /^che io /.test(conjRead(x))); return b && conjRead(b); });
  check("Read aloud: the subjunctive is read in its che clause (che io …)", !!subj, subj);
  await page.evaluate(() => { S.screen = "lookup"; S.lookup = "libro"; render(); });
  check("Read aloud: Look up results have speakers", (await page.$$(".hit [data-say]")).length > 0);

  // a practice session: the prompt's speaker, the answer field keeps the focus, the answer panel
  await page.evaluate(() => { progress.settings.fcDir = "it-en"; startSession("unit", "fc01"); });
  let ex = await page.evaluate(() => ({ say: current().ex.say, it: arr(current().ex.item.it)[0], mode: current().ex.mode }));
  check("Read aloud: a flashcard showing the Italian has a speaker for it", ex.say === ex.it && await page.$(".prompt-card [data-say]"), JSON.stringify(ex));
  await page.fill("#answer", "abc");
  await clearSaid(page); await page.tap(".prompt-card [data-say]");
  check("Read aloud: tapping it reads the word and leaves the answer field focused, with what was typed", (await said(page)).map(x => x.text).join() === ex.it && (await page.evaluate(() => document.activeElement && document.activeElement.id)) === "answer" && (await page.inputValue("#answer")) === "abc");
  await page.click(".prompt-card [data-say]");
  check("Read aloud: …with a mouse too", (await page.evaluate(() => document.activeElement && document.activeElement.id)) === "answer");
  await page.click('[data-act="check"]'); await settle(page);
  const fbSay = await speakerText(".fb-head [data-say]").catch(() => null);
  check("Read aloud: the answer panel has a speaker for the Italian", fbSay === ex.it, fbSay);
  await clearSaid(page); await page.tap(".fb-head [data-say]");
  check("Read aloud: …and Continue keeps the focus, so Enter still moves on", (await said(page)).length === 1 && (await page.evaluate(() => document.activeElement && document.activeElement.dataset.act)) === "continue");
  await page.evaluate(() => { session = null; S.feedback = null; S.screen = "home"; render(); });

  // every item: a prompt reads only Italian it shows; the answer panel only Italian from the item itself
  const r = await page.evaluate(() => {
    const text = (h) => { const d = document.createElement("div"); d.innerHTML = String(h || "").replace(/</g, " <"); return normalize(d.textContent); };
    const words = (x) => normalize(x).replace(/'/g, "' ").split(" ").filter(Boolean); // l'amico is l' + amico
    const dataWords = (item, ex) => {
      const own = [item, ex.noun].filter(Boolean).flatMap(i => [i.it, i.forms, i.allForms, i.plural, i.art, i.indef, i.artPl, i.answer, i.alt, i.cloze && i.cloze.text,
        i.fix, i.line, i.type === "endings" ? endingsFull(i) : null, i.rows && i.rows.map(r => [r.it, r.say]), i.pairs && i.pairs.map(p => i.right === "en" ? p[0] : p), // the v8.6 types
        i.reply, i.word, i.also, i.type === "multi" ? i.options.map(o => o.it) : null, i.type === "grid" ? gridFull(i) : null, i.type === "dialogue" ? i.lines.map(l => l[1]) : null]) // the types of 9.36
        .concat(ex.typeKey === "agreement" && ex.first ? ["il", "la", "l'", "i", "gli", "le"] : []) // from 9.76 an ordinal stands before the noun, and the article fits the ordinal: l'ottavo giorno (which article, test-rules checks in 3d)
        .concat(item.type === "prep" ? [PREP_TABLE[item.it]] : []) // a preposition's merged forms (della, nello…) come from the app's table
        .concat(item.type === "vtense" && typeof VERB_SENTENCES !== "undefined" ? (VERB_SENTENCES[item.it] || []).map(x => x[2]) : []) // a verb's example sentences (from 9.20)
        .concat(item.type === "vtense" && typeof compoundForms === "function" ? (() => { const v = vgVerbNamed(item.it); // from 9.33: what the new drills read, built from the verb's own data
          return [COMPOUND_TENSES.map(t => compoundForms(v, t).flatMap(formVariants)), progressiveForms(v).map(x => [x.main, x.alt]), (v.takes || []).map(e => e[1]), (COMPOUND_SENTENCES[item.it] || []).map(x => x[2])]; })() : []);
      return new Set(words(JSON.stringify(own).replace(/[{}|]/g, " ")).concat(["io", "tu", "lui", "lei", "noi", "voi", "loro", "che"]));
    };
    const keep = [progress.settings.fcDir, progress.settings.flipDir], bad = [], typesRead = new Set();
    // words no sentence is right without: a place question whose word is one of these may not be read out before it is answered (from 9.71)
    const NEEDED = new Set("a di da in con su per tra fra al allo alla ai agli alle del dello della dei degli delle dal dalla nel nella sul sulla lo la li le gli ne ci vi mi ti si che chi cui è ha ho hanno sono".split(" "));
    let n = 0, prompts = 0, panels = 0, listens = 0, placeRead = 0, placeSilent = 0;
    for (const [fcDir, flipDir] of [["it-en", "IT→EN"], ["en-it", "EN→IT"]]) { // flipDir: a new word's Meaning, either way (from 9.34; a flip card's side before)
      progress.settings.fcDir = fcDir; progress.settings.flipDir = flipDir;
      for (const item of Object.values(content.items)) for (const box of [0, 1, 3]) for (let k = 0; k < 2; k++) {
        const ex = makeExercise(item, { box, due: 0, lapses: 0, lastSeen: 0, lastWrong: 0, seenCount: 0 }); if (!ex) continue;
        n++;
        const where = `${item.id} (${ex.type})`;
        if (ex.say) {
          prompts++; typesRead.add(ex.typeKey);
          if (/^<span class="en">/.test(ex.promptHtml)) bad.push(`${where}: the prompt is English but has a speaker`);
          for (const x of speakable(ex.say)) if (!text(ex.promptHtml).includes(normalize(x))) bad.push(`${where}: reads “${x}”, the prompt shows “${text(ex.promptHtml)}”`);
        }
        if (ex.typeKey === "place") {
          if (ex.say) placeRead++; else placeSilent++;
          if (ex.say && NEEDED.has(item.word.toLowerCase())) bad.push(`${where}: reads “${ex.say}”, which is wrong without “${item.word}”`);
        }
        if (ex.listen) { // Listen and type: the one prompt that plays Italian it doesn't show, and it must be the sentence itself
          listens++;
          if (ex.say) bad.push(`${where}: a listening exercise also has the ordinary prompt speaker`);
          if (ex.listen !== arr(item.it)[0]) bad.push(`${where}: plays “${ex.listen}”, not the item's first sentence`);
          if (text(ex.promptHtml).includes(normalize(ex.listen))) bad.push(`${where}: the sentence to type is shown`);
          if (!/data-say=/.test(ex.promptHtml) || !/data-rate="slow"/.test(ex.promptHtml)) bad.push(`${where}: a listening exercise needs its play and slow buttons`);
        }
        const a = sayAnswerOf(ex, { ok: true });
        if (ex.typeKey === "grammar") { if (a) bad.push(`${where}: a rule question's answer is read`); continue; }
        if (!speakable(a).length) { if (ex.mode !== "vintro") bad.push(`${where}: the answer panel has no speaker`); continue; }
        panels++;
        const own = dataWords(item, ex), stray = speakable(a).flatMap(words).filter(w => !own.has(w));
        if (stray.length) bad.push(`${where}: the panel reads “${stray.join(" ")}”, not in the item`);
      }
    }
    [progress.settings.fcDir, progress.settings.flipDir] = keep;
    return { n, prompts, panels, listens, placeRead, placeSilent, types: [...typesRead].sort().join(", "), bad: [...new Set(bad)] };
  });
  check(`Read aloud: of ${r.n} exercises built from every item, ${r.prompts} prompts read only the Italian they show and ${r.panels} answer panels read only the item's Italian`, !r.bad.length && r.prompts > 1000 && r.panels > 10000, r.bad.slice(0, 8).join("\n") + (r.bad.length > 8 ? `\n… ${r.bad.length} in all` : ""));
  check(`Read aloud: ${r.listens} Listen and type exercises play the item's own sentence, without showing it`, r.listens > 100, "no listening exercises were built, though the stand-in voice is Italian");
  check("Read aloud: Where does it go? and Add it read some sentences out before the answer and leave others silent", r.placeRead > 500 && r.placeSilent > 500, `${r.placeRead} read, ${r.placeSilent} silent`);
  if (process.env.VERBOSE) console.log("         prompts with a speaker: " + r.types);

  // the setting: Off · Normal · Slow
  const progressBefore = await savedProgress(page);
  await tap(page, '.tab[data-go="you"]');
  check("Read aloud: You has Off · Normal · Slow, with Normal chosen", await page.$('[data-audio="normal"][aria-pressed="true"]') && await page.$('[data-audio="off"]') && await page.$('[data-audio="slow"]') && !(await page.$("#readaloud-row .srow-hint")));
  await clearSaid(page); await tap(page, '[data-audio="slow"]');
  s1 = await said(page);
  check("Read aloud: choosing Slow reads a sample, slowly, and is kept in itapp.audio.v1", s1.length === 1 && s1.every(x => x.rate === 0.65) && (await stored(page, "itapp.audio.v1")) === "slow", JSON.stringify(s1));
  await page.reload(); await page.waitForFunction(ready);
  await page.evaluate(() => { S.refUnit = "u01"; S.refTab = "lesson"; S.screen = "reference"; render(); });
  await clearSaid(page); await page.evaluate(() => document.querySelector(".lex .lit [data-say]").click());
  check("Read aloud: Slow survives a reload and slows every speaker", (await said(page)).every(x => x.rate === 0.65) && (await said(page)).length === 1);
  await tap(page, '.tab[data-go="you"]'); await tap(page, '[data-audio="off"]');
  await page.evaluate(() => { S.refUnit = "u01"; S.refTab = "lesson"; S.screen = "reference"; render(); });
  check("Read aloud: Off hides every speaker", (await visible(page, ".say, [data-say]")) === 0 && (await page.$$("[data-say]")).length > 0 && await page.evaluate(() => document.documentElement.classList.contains("nosay")));
  await tap(page, '.tab[data-go="you"]'); await tap(page, '[data-audio="normal"]');
  check("Read aloud: Normal brings them back", (await page.evaluate(() => document.documentElement.classList.contains("nosay"))) === false);
  check("Read aloud: saved progress is untouched, and the setting is not part of it, so it never syncs", (await savedProgress(page)) === progressBefore && !(await page.evaluate(() => JSON.stringify(progress))).includes("audio"));
  check("Read aloud: no script errors", !page.errors.length, page.errors.join("\n"));
  await context.close();

  // a device whose voices include no Italian: the speakers are hidden and You says how to add one
  {
    const { page, context } = await openApp(browser, origin, { width: 390, height: 844, scheme: "dark", init: fakeSpeech([VOICES[0]]) });
    await page.evaluate(() => { S.refUnit = "u01"; S.refTab = "lesson"; S.screen = "reference"; render(); });
    check("No Italian voice: the speakers are hidden", (await visible(page, ".say, [data-say]")) === 0);
    await tap(page, '.tab[data-go="you"]');
    check("No Italian voice: You says so, and how to install one", /No Italian voice/.test(await page.$eval("#readaloud-row", e => e.textContent)));
    await layout(page, "No Italian voice: You");
    check("No Italian voice: no script errors", !page.errors.length, page.errors.join("\n"));
    await context.close();
  }
  // a browser with no speech at all (the Android WebView inside some apps): no speakers are drawn
  {
    const { page, context } = await openApp(browser, origin, { width: 390, height: 844, scheme: "light", init: fakeSpeech(null) });
    await page.evaluate(() => { S.refUnit = "u01"; S.refTab = "lesson"; S.screen = "reference"; render(); });
    const lessonSpeakers = (await page.$$(".say, [data-say]")).length;
    await page.evaluate(() => { S.refUnit = "vb"; S.screen = "reference"; render(); [...document.querySelectorAll("details.vref")].slice(0, 12).forEach(d => { d.open = true; }); });
    await settle(page);
    const verbSpeakers = (await page.$$(".say, [data-say]")).length, verbTables = (await page.$$("details.vref .conjtable")).length;
    await page.evaluate(() => startSession("unit", "fc01"));
    check("No speech: no speakers are drawn, in a lesson, the verb tables or a session", lessonSpeakers === 0 && verbTables > 0 && verbSpeakers === 0 && (await page.$$(".say, [data-say]")).length === 0);
    await page.evaluate(() => { session = null; S.screen = "you"; render(); });
    check("No speech: You says read aloud isn't available in this browser", /Not available/.test(await page.$eval("#readaloud-row", e => e.textContent)) && !(await page.$("[data-audio]")));
    check("No speech: no script errors", !page.errors.length, page.errors.join("\n"));
    await context.close();
  }
  console.log("  Read aloud checked");
}

(async () => {
  const server = await serveApp(file);
  const origin = "http://127.0.0.1:" + server.address().port;
  const browser = await chromium.launch({ headless: !HEADED });
  try {
    console.log(`Interface test for ${path.relative(process.cwd(), file) || file}${ONLY ? ` (only ${ONLY.join(", ")})` : ""}`);
    if (want("tour")) {
    const sizes = [[390, 844, "light"], [390, 844, "dark"], [360, 740, "light"], [360, 740, "dark"]];
    for (const [width, height, scheme] of sizes) {
      const { page, context } = await openApp(browser, origin, { width, height, scheme });
      const label = `${width}×${height} ${scheme}:`;
      await tour(page, label);
      check(`${label} no script errors`, !page.errors.length, page.errors.slice(0, 3).join("\n"));
      check(`${label} nothing is loaded from outside the file`, !page.outside.length, page.outside.slice(0, 3).join("\n"));
      await context.close();
      console.log(`  ${label} toured every screen`);
    }
    { // a 390 px phone with text at 120%
      const { page, context } = await openApp(browser, origin, { width: 325, height: 703, scheme: "light" });
      await tour(page, "120% text:", { zoomOnly: true });
      check("120% text: no script errors", !page.errors.length, page.errors.slice(0, 3).join("\n"));
      await context.close();
      console.log("  120% text: toured every screen");
    }

    /* Choosing a unit: any card opens in place, and Today's Continue card follows the unit practised last */
    {
      const { page, context } = await openApp(browser, origin, { width: 390, height: 844, scheme: "light" });
      const open = () => page.$$eval(".ucard [data-unit]", es => es.map(e => e.dataset.unit).join());
      const finish = () => page.evaluate(() => { for (let n = 0; S.screen === "session" && n < 300; n++) { if (!S.feedback) finishAnswer(true, "", ""); continueSession(); } return S.screen; });
      const heroChip = () => page.$eval(".hero .hero-chip", e => e.textContent);
      const grammar = await page.evaluate(() => content.units.filter(u => unitSeg(u) === "grammar").map(u => u.id));
      await tap(page, '.tab[data-go="units"]');
      check("Choosing a unit: Units opens with the current unit's card open", (await open()) === "u05");
      const mid = grammar[8], last = grammar[grammar.length - 1];
      await page.locator(`[data-upick="${mid}"]`).scrollIntoViewIfNeeded();
      const before = await page.$eval(`[data-upick="${mid}"]`, e => e.getBoundingClientRect().top);
      await tap(page, `[data-upick="${mid}"]`);
      const after = await page.$eval(".ucard", e => e.getBoundingClientRect().top);
      check("Choosing a unit: a unit below the open card opens without jumping, and the other card closes", (await open()) === mid && Math.abs(after - before) < 2, `${Math.round(before)} → ${Math.round(after)}`);
      check("Choosing a unit: the current unit's closed card still says Current unit", /^Current unit/.test(await page.$eval('[data-upick="u05"] .clamp1', e => e.textContent)));
      check("Choosing a unit: an open card that isn't the current unit leaves out “Current unit”", !/Current unit/.test(await page.$eval(".ucard", e => e.textContent)));
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      await tap(page, `[data-upick="${last}"]`);
      const clear = await page.evaluate(() => document.querySelector(".ucard").getBoundingClientRect().bottom <= document.querySelector(".tabbar").getBoundingClientRect().top);
      check("Choosing a unit: the last unit's card opens with its buttons clear of the tab bar", (await open()) === last && clear);
      await tap(page, '[data-useg="vocab"]');
      await tap(page, '.ulist [data-upick="fc01"]');
      check("Choosing a unit: a vocab pack opens the same way, with Practise and Open unit", (await open()) === "fc01" && await page.$('.ucard [data-ref="fc01"]'));
      await tap(page, '[data-useg="verbs"]');
      await tap(page, '.ulist [data-upick="vb"]');
      check("Choosing a unit: so does the Verbs unit", (await open()) === "vb" && await page.$('.ucard [data-ref="vb"]'));
      await tap(page, '[data-useg="grammar"]');
      await tap(page, '.ulist [data-upick="u02"]');
      await tap(page, '.ucard [data-ref="u02"]');
      await tap(page, '.hdr .back[data-go="units"]');
      check("Choosing a unit: after reading its lesson, back on Units the same card is open", (await screen(page)) === "units" && (await open()) === "u02");
      await tap(page, '.tab[data-go="home"]'); await tap(page, '.tab[data-go="units"]');
      check("Choosing a unit: after leaving Units, the current unit's card is open again", (await open()) === "u05");
      await tap(page, '.ulist [data-upick="u02"]');
      await tap(page, '.ucard [data-unit="u02"]');
      const saved = (await stored(page, "itapp.progress.v1")).currentUnit;
      check("Choosing a unit: Practise starts that unit and makes it the current unit, saved at once", (await screen(page)) === "session" && (await page.evaluate("session.unitId")) === "u02" && (await page.evaluate("progress.currentUnit")) === "u02" && saved === "u02", saved);
      await tap(page, '[data-go="quit"]');
      check("Choosing a unit: back on Today, the Continue card shows that unit", (await screen(page)) === "home" && (await heroChip()) === "Unit 2");
      await tap(page, '.hero[data-start="continue"]');
      check("Choosing a unit: …and Continue practises it", (await page.evaluate("session.unitId")) === "u02");
      await tap(page, '[data-go="quit"]');
      await tap(page, '.tab[data-go="units"]');
      check("Choosing a unit: on Units it is now the current unit's card that is open", (await open()) === "u02" && /^Current unit/.test(await page.$eval(".ucard .urow-t > .small", e => e.textContent)) && !(await page.$eval('[data-upick="u05"]', e => e.textContent)).includes("Current unit"));
      // going back over a finished unit keeps it on Today; Continue then moves on to the next unit with new items, as before
      await tap(page, '.ulist [data-upick="u01"]');
      await tap(page, '.ucard [data-unit="u01"]');
      check("Choosing a unit: going back over a finished unit runs to the end", (await finish()) === "summary");
      check("Choosing a unit: …and keeps that unit on Today", (await page.evaluate("progress.currentUnit")) === "u01");
      await tap(page, '[data-go="home"]');
      check("Choosing a unit: …shown on the Continue card", (await heroChip()) === "Unit 1");
      await tap(page, '.hero[data-start="continue"]'); await finish();
      check("Choosing a unit: Continue on a finished unit then moves on to the next unit with new items", (await page.evaluate("progress.currentUnit")) === "u05");
      // practising the last new items of a unit moves Today on to the next unit
      await tap(page, '[data-go="home"]');
      const left = await page.evaluate(() => { const T = Date.now(); newIds("u05").slice(1).forEach(id => { progress.items[pid(id)] = { box: 1, due: T + 864e5, lapses: 0, lastSeen: T, lastWrong: 0, seenCount: 1, lastRight: T }; }); saveProgress(); return newIds("u05").length; });
      await tap(page, '.tab[data-go="units"]');
      await tap(page, '.ucard [data-unit="u05"]');
      const next = await page.evaluate(() => { const i = content.units.findIndex(u => u.id === "u05"); return content.units.slice(i + 1).find(u => !isSideUnit(u.id) && newIds(u.id).length).id; });
      await finish();
      check("Choosing a unit: practising a unit's last new items moves Today on to the next unit", left === 1 && (await page.evaluate("progress.currentUnit")) === next, `${left} new left; current ${await page.evaluate("progress.currentUnit")}, expected ${next}`);
      check("Choosing a unit: practising a vocab pack or the Verbs leaves the Continue unit as it is", await page.evaluate(() => { const was = progress.currentUnit, out = []; for (const u of ["fc01", "vb"]) { startSession("unit", u); out.push(S.screen === "session" && progress.currentUnit === was); session = null; S.screen = "home"; render(); } return out.every(Boolean); }));
      check("Choosing a unit: no script errors", !page.errors.length, page.errors.join("\n"));
      await context.close();
      console.log("  Choosing a unit checked");
    }

    /* Appearance */
    {
      const { page, context } = await openApp(browser, origin, { width: 390, height: 844, scheme: "light" });
      const progressBefore = await savedProgress(page);
      const bg = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
      check("Appearance: Auto is the default and follows the phone", (await page.evaluate(() => document.documentElement.getAttribute("data-theme"))) === null && (await bg()) === "rgb(243, 246, 244)");
      await tap(page, '.tab[data-go="you"]');
      await tap(page, '[data-appearance="dark"]');
      check("Appearance: Dark switches to the dark colours", (await page.evaluate(() => document.documentElement.getAttribute("data-theme"))) === "dark" && (await bg()) === "rgb(14, 21, 18)" && await page.$('[data-appearance="dark"][aria-pressed="true"]'));
      check("Appearance: the choice is kept in itapp.theme.v1 on this device", (await stored(page, "itapp.theme.v1")) === "dark");
      await page.reload(); await page.waitForFunction(ready);
      check("Appearance: Dark survives a reload, with the browser bar colour to match", (await bg()) === "rgb(14, 21, 18)" && (await page.evaluate(() => [...document.querySelectorAll('meta[name="theme-color"]')].every(m => m.content === "#0E1512"))));
      await tap(page, '.tab[data-go="you"]');
      await tap(page, '[data-appearance="light"]');
      check("Appearance: Light switches back to the light colours", (await page.evaluate(() => document.documentElement.getAttribute("data-theme"))) === "light" && (await bg()) === "rgb(243, 246, 244)");
      await tap(page, '[data-appearance="auto"]');
      check("Appearance: Auto hands the choice back to the phone", (await page.evaluate(() => document.documentElement.getAttribute("data-theme"))) === null && (await stored(page, "itapp.theme.v1")) === "auto");
      check("Appearance: saved progress is untouched", (await savedProgress(page)) === progressBefore);
      check("Appearance: it is not part of progress, so it never syncs", !(await page.evaluate(() => JSON.stringify(progress))).includes("theme"));
      check("Appearance: no script errors", !page.errors.length, page.errors.join("\n"));
      await context.close();
      console.log("  Appearance checked");
    }

    /* The "Lo sapevi?" card */
    {
      const { page, context } = await openApp(browser, origin, { width: 390, height: 1000, scheme: "light" });
      const tip = () => page.evaluate(() => { const c = document.getElementById("tipcard"); return c ? { text: c.querySelector("p").textContent, hidden: c.hidden } : null; });
      const first = await tip();
      check("Lo sapevi?: the card shows on a tall screen", first && !first.hidden && first.text.length > 3, JSON.stringify(first));
      check("Lo sapevi?: the tidbit is short (140 characters at most)", first && first.text.length <= 140, first && first.text);
      await tap(page, '.tab[data-go="units"]'); await tap(page, '.tab[data-go="home"]');
      await page.evaluate(() => { render(); render(); });
      check("Lo sapevi?: the same tidbit after leaving Today and redrawing", first && (await tip()).text === first.text);
      const seen = new Set([first && first.text]);
      for (let n = 0; n < 4; n++) { await page.reload(); await page.waitForFunction(ready); const t = await tip(); if (t) seen.add(t.text); }
      check("Lo sapevi?: a new load picks a new tidbit", seen.size > 1, [...seen].join(" | "));
      await page.setViewportSize({ width: 360, height: 560 }); await settle(page);
      const small = await page.evaluate(() => { const c = document.getElementById("tipcard"), bar = document.querySelector(".tabbar"); return { hidden: !c || c.hidden, fits: !c || c.hidden || c.getBoundingClientRect().bottom <= window.innerHeight - bar.offsetHeight }; });
      check("Lo sapevi?: on a short screen the card steps aside", small.hidden, JSON.stringify(small));
      await page.setViewportSize({ width: 390, height: 1000 }); await settle(page);
      check("Lo sapevi?: it comes back when there is room again", !(await tip()).hidden);
      check("Lo sapevi?: no script errors", !page.errors.length, page.errors.join("\n"));
      await context.close();
      console.log("  Lo sapevi? checked");
    }

    /* Room above the keyboard: a Pixel 8 (412 × 915) leaves about 460 px above its keyboard, so Don't know and Check must end by then */
    {
      const KEYBOARD_TOP = 460;
      const { page, context } = await openApp(browser, origin, { width: 412, height: 915, scheme: "light" });
      await tap(page, '.hero[data-start="continue"]');
      const top = await page.evaluate(() => { const t = document.querySelector(".sbar .sbar-type"), bar = document.querySelector(".sbar"); return { text: t && t.textContent, inRow: !!t && t.getBoundingClientRect().bottom <= bar.getBoundingClientRect().bottom, type: current().ex.type }; });
      check("Keyboard room: the exercise type is shown in the top row, under the progress bar", top.inRow && top.text === top.type, JSON.stringify(top));
      const r = await page.evaluate((limit) => {
        const out = { n: 0, fit: 0, worst: [], placeholder: true };
        for (const item of Object.values(content.items)) {
          if (isFlashUnit(item.unit)) continue; // flashcards are the shortest; verb tables move box to box with Enter
          for (const box of [0, 1, 3, 5]) {
            const ex = makeExercise(item, { box, due: 0, lapses: 0, lastSeen: 0, lastWrong: 0, seenCount: 0 });
            if (!ex || ex.mode !== "typed") continue;
            session = { kind: "unit", queue: [{ ex, repeat: false }], pos: 0, done: 0, total: 1, correct: 0, answered: 0, xp: 0, promoted: 0, missed: [], missedIds: new Set(), finished: false };
            S.screen = "session"; S.feedback = null; S.retry = null; render(); window.scrollTo(0, 0);
            const inp = document.getElementById("answer"), lbl = document.querySelector("label.field > .vh");
            if (!inp || inp.placeholder !== "Your answer" || !lbl || lbl.textContent !== "Your answer") out.placeholder = false;
            const bottom = Math.max(...[...document.querySelectorAll('[data-act="giveup"], [data-act="check"]')].map(b => b.getBoundingClientRect().bottom));
            out.n++; if (bottom <= limit) out.fit++; else out.worst.push([Math.round(bottom), `${item.id} (${ex.type})`]);
          }
        }
        out.worst = out.worst.sort((a, b) => b[0] - a[0]).slice(0, 3).map(w => `${w[1]} ends at ${w[0]} px`);
        session = null; S.screen = "home"; render();
        return out;
      }, KEYBOARD_TOP);
      const pct = r.n ? 100 * r.fit / r.n : 0;
      check(`Keyboard room: Don't know and Check end within the top ${KEYBOARD_TOP} px on at least 95% of typed questions (${pct.toFixed(1)}% of ${r.n})`, r.n > 1000 && pct >= 95, r.worst.join("\n"));
      const rv = await page.evaluate((limit) => { // Verb in a sentence and Which tense fits?, typed, on every example sentence (from 9.20)
        const out = { n: 0, worst: [] };
        for (const item of content.byUnit.vb || []) {
          if (typeof verbSentences !== "function" || !verbSentences(item).length) continue;
          for (const t of VG_TENSES) { const x = content.items[vgId(item.it, t)]; if (x) progress.items[pid(x.id)] = Object.assign({}, rec(x.id), { box: 3 }); }
          for (const s of verbSentences(item)) for (const key of ["vctx", "vfit"]) {
            const ex = { item, note: "" };
            if (!(key === "vctx" ? vgCtxExercise(ex, item, s, 4) : vgFitExercise(ex, item, s, 4))) continue;
            session = { kind: "verbs", queue: [{ ex, repeat: false }], pos: 0, done: 0, total: 1, correct: 0, answered: 0, xp: 0, promoted: 0, missed: [], missedIds: new Set(), finished: false };
            S.screen = "session"; S.feedback = null; S.retry = null; render(); window.scrollTo(0, 0);
            const bottom = Math.max(...[...document.querySelectorAll('[data-act="giveup"], [data-act="check"]')].map(b => b.getBoundingClientRect().bottom));
            out.n++; if (bottom > limit) out.worst.push(`${item.id} (${ex.type}) ends at ${Math.round(bottom)} px`);
          }
        }
        session = null; S.screen = "home"; render();
        return out;
      }, KEYBOARD_TOP);
      check(`Keyboard room: Verb in a sentence and Which tense fits?, typed, keep Don't know and Check within the top ${KEYBOARD_TOP} px on every example sentence (${rv.n})`, rv.n > 100 && !rv.worst.length, rv.worst.slice(0, 5).join("\n"));
      const rm = await page.evaluate((limit) => { // What does it mean?, on every grammar-unit word (from 9.34: it comes at random, so rarely in the sample above)
        const out = { n: 0, worst: [] };
        if (typeof meanTyped !== "function") return out;
        for (const item of Object.values(content.items)) {
          if (item.type !== "vocab" || isFlashUnit(item.unit)) continue;
          const ex = meanTyped({ item, note: "" }, item);
          session = { kind: "unit", queue: [{ ex, repeat: false }], pos: 0, done: 0, total: 1, correct: 0, answered: 0, xp: 0, promoted: 0, missed: [], missedIds: new Set(), finished: false };
          S.screen = "session"; S.feedback = null; S.retry = null; render(); window.scrollTo(0, 0);
          const bottom = Math.max(...[...document.querySelectorAll('[data-act="giveup"], [data-act="check"]')].map(b => b.getBoundingClientRect().bottom));
          out.n++; if (bottom > limit) out.worst.push(`${item.id} ends at ${Math.round(bottom)} px`);
        }
        session = null; S.screen = "home"; render();
        return out;
      }, KEYBOARD_TOP);
      const rq = await page.evaluate((limit) => { // Write the question and Add it, typed (from 9.36), on every item of the two
        const out = { n: 0, worst: [] };
        for (const item of Object.values(content.items)) {
          if (item.type !== "ask" && item.type !== "place") continue;
          const ex = makeExercise(item, { box: 3, due: 0, lapses: 0, lastSeen: 0, lastWrong: 0, seenCount: 3 });
          session = { kind: "unit", queue: [{ ex, repeat: false }], pos: 0, done: 0, total: 1, correct: 0, answered: 0, xp: 0, promoted: 0, missed: [], missedIds: new Set(), finished: false };
          S.screen = "session"; S.feedback = null; S.retry = null; render(); window.scrollTo(0, 0);
          const bottom = Math.max(...[...document.querySelectorAll('[data-act="giveup"], [data-act="check"]')].map(b => b.getBoundingClientRect().bottom));
          out.n++; if (bottom > limit) out.worst.push(`${item.id} (${ex.type}) ends at ${Math.round(bottom)} px`);
        }
        session = null; S.screen = "home"; render();
        return out;
      }, KEYBOARD_TOP);
      check(`Keyboard room: Write the question and Add it keep Don't know and Check within the top ${KEYBOARD_TOP} px on every item (${rq.n})`, rq.n >= 8 && !rq.worst.length, rq.worst.slice(0, 5).join("\n"));
      if (rm.n) check(`Keyboard room: What does it mean? keeps Don't know and Check within the top ${KEYBOARD_TOP} px on every grammar-unit word (${rm.n})`, rm.n > 1000 && !rm.worst.length, rm.worst.slice(0, 5).join("\n"));
      check("Keyboard room: the answer box says \"Your answer\" inside it, and keeps it as its label", r.placeholder);
      check("Keyboard room: no script errors", !page.errors.length, page.errors.join("\n"));
      await context.close();
      console.log("  Keyboard room checked");
    }

    /* English answers: a contraction counts as the words it stands for (the vocab packs' phrases rely on it) */
    {
      const { page, context } = await openApp(browser, origin, { width: 390, height: 844, scheme: "light" });
      const pairs = [["I am tired", "I'm tired"], ["I do not know", "I don't know"], ["I cannot remember", "I can't remember"], ["it is my turn", "it's my turn"], ["I will call you back", "I'll call you back"], ["you are joking", "you're joking"]];
      const ok = await page.evaluate(ps => ps.map(([a, b]) => !!checkAnswer(a, [b], { english: true }).ok && !!checkAnswer(b, [a], { english: true }).ok), pairs);
      check("English answers: a contraction counts as the words it stands for (I'm = I am, don't = do not), both ways", ok.every(Boolean), JSON.stringify(pairs.filter((p, i) => !ok[i])));
      check("English answers: …while another word is still wrong", !(await page.evaluate(() => checkAnswer("I'm hungry", ["I'm tired"], { english: true }).ok)));
      check("English answers: no script errors", !page.errors.length, page.errors.join("\n"));
      await context.close();
      console.log("  English contractions checked");
    }

    /* What's new: once on Today after the version changes, in every copy, remembered per device and never synced */
    {
      const { page, context } = await openApp(browser, origin, { width: 360, height: 740, scheme: "dark" });
      const card = () => page.evaluate(() => { const c = document.getElementById("n-new"); return c ? { title: c.querySelector(".notice-h").textContent, text: c.querySelector("p").textContent, notices: document.querySelectorAll(".notice").length } : null; });
      const seen = () => stored(page, "itapp.seen.v1");
      const reload = async () => { await page.reload(); await page.waitForFunction(ready); };
      const v = await page.evaluate("APP_VERSION"), changes = await page.evaluate("CHANGES");
      check("What's new: a new device starts with this version seen, so Today shows no card", !(await card()) && (await seen()) === v, JSON.stringify(await seen()));
      const progressBefore = await savedProgress(page);
      await save(page, "itapp.seen.v1", "9.0-old"); await reload();
      const c = await card();
      check("What's new: after the version changes, Today shows What's new in this version with its CHANGES, as its only notice", c && c.title === `What's new in ${v}` && c.text === changes && c.notices === 1, JSON.stringify(c));
      check("What's new: the Continue card is still on Today", !!(await page.$('.hero[data-start="continue"]')));
      await layout(page, "What's new, 360×740 dark");
      await reload();
      check("What's new: it stays until it is dismissed", !!(await card()));
      await tap(page, '#n-new [data-act="newSeen"]');
      check("What's new: Got it dismisses it and remembers this version", !(await card()) && (await seen()) === v, JSON.stringify(await seen()));
      await reload();
      check("What's new: …for good, on this device", !(await card()));
      await save(page, "itapp.seen.v1", null); await reload();
      check("What's new: a device with progress from before 9.1 (no key yet) gets the card too", !!(await card()));
      check("What's new: saved progress is untouched", (await savedProgress(page)) === progressBefore);
      check("What's new: it is not part of progress, so it never syncs", await page.evaluate(() => !/9\.0-old|itapp\.seen/.test(JSON.stringify(progress)) && !Object.keys(progress).some(k => /seen/i.test(k)) && !Object.keys(progress.settings).some(k => /seen/i.test(k))));
      check("What's new: no script errors", !page.errors.length, page.errors.join("\n"));
      await context.close();
    }
    { // not installed-copy code, so the copy in claude.ai shows it too
      const { page, context } = await openApp(browser, origin, { width: 390, height: 844, scheme: "light", init: () => { window.claude = { use: async () => null }; } });
      await save(page, "itapp.seen.v1", "9.0-old");
      await page.reload(); await page.waitForFunction(ready);
      check("What's new: inside claude.ai, Today shows it too", !!(await page.$("#n-new")) && (await page.evaluate("IN_CLAUDE")));
      await layout(page, "What's new, in claude.ai at 390×844");
      check("What's new, in claude.ai: no script errors", !page.errors.length, page.errors.join("\n"));
      await context.close();
      console.log("  What's new checked");
    }

    } // the tour
    /* Read the rule and Practise this section (from 9.6) */
    if (want("readTheRule")) await readTheRule(browser, origin);

    /* The exercise types added in v8.6 */
    if (want("newTypes")) await newTypes(browser, origin);

    /* Read aloud */
    if (want("readAloud")) await readAloud(browser, origin);

    /* Reports (from 9.19) */
    if (want("reports")) await reports(browser, origin);

    /* Storage (from 9.26) */
    if (want("storage")) await storage(browser, origin);

    /* The Course review page (from 9.59) */
    if (want("courseReview")) await courseReview(browser, origin);

    /* The Verbs section's new screens (from 9.31) */
    if (want("verbsScreens")) await verbsScreens(browser, origin);

    /* The Verb map (from 9.32) */
    if (want("verbMap")) await verbMap(browser, origin);

    /* The Verbs reference's squares, sort menu and Compare (from 9.32) */
    if (want("referenceUpgrade")) await referenceUpgrade(browser, origin);

    /* The Verb sprint (from 9.32) */
    if (want("sprint")) await sprint(browser, origin);
  } catch (e) {
    results.stopped(e);
  } finally {
    await browser.close();
    server.close();
  }
  results.summary({ ofTotal: true });
})();
