#!/usr/bin/env node
/*
  Progress safety test for index.html.

  Usage:  node tools/test-progress.js [path/to/index.html] [--update-ids] [--headed]

  Opens the real app in a headless browser (Playwright + Chromium) and checks
  that saved progress survives everything the app does with it:

    1. Saved progress in the browser loads intact.
    2. Progress saved under an old item id (ID_ALIASES) moves to the new id.
       2b. The Wild card unit (u17), retired in 9.59: each of its 179 ids is an
       item or has an alias; progress on them all survives the update (a moved
       question's record exactly as it was; a removed one's passed to the
       question that stays, with the higher box and its due date), with the
       daily log and the streak, and the Continue unit moves to the last
       grammar unit; and so it does when this device then syncs with one still
       on the version before, which writes the old ids, the old unit and its
       own copies back: nothing is lost on either, the two soon stop writing,
       practice on the old device still arrives, and a new device gets it all.
    3. Progress in the old v1 format still loads.
    4. Practice sessions (grammar, verbs, flashcards) update only what was
       practised, keep everything else, and the result survives a reload.
    5. The synced copy: browser and cloud progress merge without losing
       anything, the old progress/main document is merged once, and what is
       written to the cloud is in the documented format.
    6. A new device with an empty browser gets all its progress from the cloud.
    7. Every item id that has ever had progress still exists or is aliased
       (the list is tools/item-ids.txt; --update-ids adds new ids to it).
    8. Room: with a record for every item in the course, moved from the old
       storage (localStorage) as the app first opens, everything is saved in
       IndexedDB and reads back record for record, and each cloud document
       stays under 200 KB (the limit is 256 KB). From 9.26 the cloud
       documents are what sets the room (docs/storage-room.md): the test
       prints how many more records fit before the largest reaches 200 KB,
       with a note when fewer than 2,000 do, the size of the saved copy, and
       what the same progress would take in localStorage, where a device
       without IndexedDB still saves it.
       8b. A course far bigger than the old storage could hold: made-up
       records (standing in for items not written yet) take the largest cloud
       document to about 190 KB, with the app's other keys at their caps;
       everything is saved, loads back intact after a reload and reaches the
       cloud, every document under 200 KB. The time of one save with the CPU
       slowed 4× is printed (recorded, not held to a budget).
    9. Damaged records (a box out of range, numbers written as text, negatives,
       nulls, records that aren't records) are repaired or left out: in the
       browser copy, in a backup file (which says how many) and in the cloud's
       shards, whose copy is then written back repaired.
   10. Only what changed is written to the cloud: an answer, an undo, a
       setting and the current unit write only their own documents; another
       device's write is merged and answered only where this device is newer;
       a change made without being marked still reaches the cloud when the app
       is put away; a backup and a reset reach it too.
   11. Reports (from 9.19): a flag's reportedAt (an optional field, which
       older copies ignore) loads, syncs in the flag's own document, arrives
       from another device, survives a backup and a merge with an older copy
       of the flag, and reporting a flag writes that document only; the
       problems the app noticed (itapp.errors.v1, the last 20) stay out of
       progress, the cloud and backups, and leave the saved progress exactly
       as it was.
   12. The Verb sprint (from 9.32): a round played through the screen to its
       end leaves the browser copy of progress, progress in memory, the
       daily log, the streak and the cloud exactly as they were, keeping only
       its best (itapp.sprint.v1) and the forms missed (itapp.vgmiss.v1) on
       the device; and its Practise these is an ordinary session, which
       counts and syncs.

  The storage formats are written out by hand (the cloud's here, the browser
  copy's in tools/lib/browser.js, which reads the database itself), not borrowed from the app,
  so a change to either format makes this test fail until a migration is
  written and the test is updated with it. Changes nothing in index.html.
  Exits with code 1 if any check fails.
*/
"use strict";
const fs = require("fs");
const path = require("path");
const { loadPlaywright, serveApp, checks, stored, storedRows } = require("./lib/browser");

const args = process.argv.slice(2);
const UPDATE_IDS = args.includes("--update-ids");
const HEADED = args.includes("--headed");
const file = path.resolve(args.find(a => !a.startsWith("--")) || path.join(__dirname, "..", "index.html"));
const IDS_FILE = path.join(__dirname, "item-ids.txt");

const { chromium } = loadPlaywright();

/* ---------- the storage formats, as documented in CLAUDE.md ---------- */
const LS_PROGRESS = "itapp.progress.v1";
const LS_MIGRATED = "itapp.migratedV1";
const SHARDS = 16;
const REC_FIELDS = ["box", "due", "lapses", "lastSeen", "lastWrong", "seenCount", "lastRight"]; // packed in this order
function shardOf(id) { // FNV-1a, 32-bit
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) { h ^= id.charCodeAt(i); h = Math.imul(h, 16777619); }
  return "s" + String((h >>> 0) % SHARDS).padStart(2, "0");
}
const packRec = r => REC_FIELDS.map(k => r[k] || 0);
const unpackRec = a => Object.fromEntries(REC_FIELDS.map((k, i) => [k, a[i] || 0]));

/* ---------- results ---------- */
const results = checks(), { check, section } = results;
const KB = 1024, MB = 1024 * 1024, kb = n => (n / KB).toFixed(1) + " KB", mb = n => (n / MB).toFixed(2) + " MB";

/* ---------- room (section 8) ----------
   From 9.26 the browser copy is kept in IndexedDB, which the device lets grow to gigabytes, so it no longer sets the
   room. What does is the cloud copy (claude.ai only): 16 shard documents, each limited to 256 KB. CLOUD_LINE is our own
   line under that limit; docs/storage-room.md says what to do when the room under it runs short. A device with no
   IndexedDB still saves in localStorage, which holds about 5 MiB of text (LOCAL_LIMIT): section 8 prints what the same
   progress takes there, and a note once it comes within half a megabyte. */
const CLOUD_LINE = 200 * KB;
const CLOUD_TARGET = 190 * KB; // section 8b: made-up records until the largest cloud document is about this size
const LOCAL_LIMIT = 5242880;   // characters localStorage holds in Chromium (5 MiB), keys and values together
const ROOM_NOTE = 2000;        // records: when fewer than this fit under the cloud line (about two 1,000-card vocab packs), section 8 says so
const CPU_SLOWDOWN = 4;        // as tools/test-perf.js, about as fast as a mid-range phone
const canon = o => JSON.stringify(o, (k, v) => v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map(x => [x, v[x]])) : v);
const same = (a, b) => canon(a) === canon(b); // ignores the order of keys
const recEq = (a, b) => a && b && REC_FIELDS.every(k => (a[k] || 0) === (b[k] || 0));

/* ---------- a fake cloud database, shaped like window.claude.use("db") ----------
   The documents live here in Node, so they survive page reloads and can be inspected. */
function makeCloud(initial = {}) {
  const docs = new Map(Object.entries(initial).map(([k, v]) => [k, JSON.parse(JSON.stringify(v))]));
  const writes = [];
  return {
    docs, writes,
    api: {
      get: p => (docs.has(p) ? JSON.parse(JSON.stringify(docs.get(p))) : null),
      set: (p, body) => { writes.push(p); docs.set(p, JSON.parse(JSON.stringify(body))); return true; },
      del: p => { docs.delete(p); return true; },
      list: col => [...docs.entries()].filter(([k]) => k.startsWith(col + "/") && !k.slice(col.length + 1).includes("/")).map(([k, v]) => [k.slice(col.length + 1), v]),
    },
  };
}
const CLOUD_SHIM = `(() => {
  const listeners = {};
  const fire = async (col) => { for (const [cb] of listeners[col] || []) cb(await snap(col)); };
  const snap = async (col) => ({ docs: (await window.__cloudList(col)).map(([id, data]) => ({ id, data: () => data })) });
  const db = {
    doc: (p) => ({
      get: async () => { const d = await window.__cloudGet(p); return { exists: d != null, data: () => d }; },
      set: async (body) => { await window.__cloudSet(p, body); setTimeout(() => fire(p.split("/")[0]), 0); },
      delete: async () => { await window.__cloudDel(p); setTimeout(() => fire(p.split("/")[0]), 0); },
    }),
    collection: (col) => ({
      get: () => snap(col),
      onSnapshot: (cb, err) => { (listeners[col] = listeners[col] || []).push([cb, err]); setTimeout(() => fire(col), 0); return () => {}; },
    }),
  };
  window.claude = { use: async (name) => name === "db" ? db : null };
})();`;

async function newPage(browser, origin, { storage = null, cloud = null } = {}) {
  const context = await browser.newContext();
  const page = await context.newPage();
  page.on("pageerror", e => { page.__errors = (page.__errors || []).concat(String(e)); });
  if (cloud) {
    await page.exposeFunction("__cloudGet", cloud.api.get);
    await page.exposeFunction("__cloudSet", cloud.api.set);
    await page.exposeFunction("__cloudDel", cloud.api.del);
    await page.exposeFunction("__cloudList", cloud.api.list);
    await page.addInitScript(CLOUD_SHIM);
  }
  if (storage) {
    await page.goto(origin + "/blank");
    await page.evaluate(s => { localStorage.clear(); for (const [k, v] of Object.entries(s)) localStorage.setItem(k, JSON.stringify(v)); }, storage);
  }
  await page.goto(origin + "/index.html");
  await page.waitForFunction("typeof content !== 'undefined' && content && S.screen === 'home'");
  return { page, context };
}
// stored(page, key): what the storage holds under key (progress by default), read from the database itself and put
// together by the format written out by hand in tools/lib/browser.js.
const progressRows = async (page) => JSON.stringify(Object.entries(await storedRows(page) || {}).filter(([k]) => k.startsWith(LS_PROGRESS)).sort()); // the saved progress, part by part, as text
async function settleSync(page) {
  await page.waitForFunction("dbState === 'on' || dbState === 'off' || dbState === 'error'", null, { timeout: 15000 });
  await page.waitForTimeout(2500); // the app pushes changes 1.5 s after the last one
}
// How long saving one answer takes with the CPU slowed as tools/test-perf.js slows it: the median of `runs` saves of one
// changed record: saveProgress() itself (the part that holds up the screen), the slowest, how long until the storage has
// it (Store.flush()), and whether every save landed. Each is timed on its own, half a second after the last (as answers
// come seconds apart); two untimed saves come first, since the first after loading vary most.
async function timeSave(page, runs = 7) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: CPU_SLOWDOWN });
  const save = [], landed = [];
  let ok = true;
  for (let i = 0; i < runs + 2; i++) {
    await page.waitForTimeout(500);
    const t = await page.evaluate(async (i) => {
      const id = Object.keys(progress.items)[i * 97], r = progress.items[id];
      progress.items[id] = Object.assign({}, r, { lastSeen: (r.lastSeen || 0) + 1 }); markItem(id); // one record changed, as by an answer
      const t0 = performance.now(); saveProgress(); const save = performance.now() - t0;
      const ok = await Store.flush();
      return { save, landed: performance.now() - t0, ok: ok && !S.saveFailed };
    }, i);
    ok = ok && t.ok;
    if (i >= 2) { save.push(t.save); landed.push(t.landed); }
  }
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
  await cdp.detach();
  const mid = a => a.slice().sort((x, y) => x - y)[a.length >> 1];
  return { ms: mid(save), max: Math.max(...save), landed: mid(landed), ok, runs };
}
const saveTime = t => `${Math.round(t.ms)} ms (median of ${t.runs}, slowest ${Math.round(t.max)} ms), and it is in the storage ${Math.round(t.landed)} ms after the answer`;

/* ---------- drive a practice session through the screen, as a learner would ---------- */
async function runSession(page, start, maxSteps = 200) { // start: a Today button, or null for a session already on the screen
  if (start) await page.click(`[data-start="${start}"]`);
  let answered = 0;
  for (let step = 0; step < maxSteps; step++) {
    const st = await page.evaluate(() => {
      const q = typeof current === "function" ? current() : null, ex = q && q.ex;
      const vis = sel => { const e = document.querySelector(sel); return !!(e && e.offsetParent !== null && !e.disabled); };
      return {
        screen: S.screen, feedback: !!S.feedback, has: Object.fromEntries(["continue", "introDone", "reveal", "gotit", "giveupTable", "giveup", "check"].map(a => [a, vis(`[data-act="${a}"]`)])),
        opts: vis("[data-opt]"), input: vis("#answer"), bank: vis(".options.bank"), mode: ex && !S.feedback ? ex.mode : null,
        correct: ex ? String(ex.correct != null ? ex.correct : (Array.isArray(ex.accepted) ? ex.accepted[0] : ex.shownAnswer || "")).replace(/\u0001/g, "") : "",
      };
    });
    if (st.screen !== "session") return { answered, screen: st.screen };
    const right = answered % 3 !== 2; // two right, one wrong: both paths get exercised
    if (st.has.continue) { await page.waitForTimeout(400); await page.click('[data-act="continue"]'); } // the app ignores taps within 350 ms of answering
    else if (st.has.introDone) await page.click('[data-act="introDone"]'); // a Verbs card, read rather than answered (from 9.34)
    else if (st.has.reveal || st.has.gotit) return { answered, screen: "a self-graded card" }; // retired in 9.34: the session isn't finished
    else if (st.mode && ["spot", "sort", "match", "fields"].includes(st.mode)) { // the v8.6 exercise types, answered right or wrong through the screen
      const ex = await page.evaluate(() => { const e = current().ex; return { mode: e.mode, at: e.at, fix: e.fix, order: e.order, rows: e.mode === "sort" ? e.item.rows.map(r => e.item.groups.indexOf(r.group)) : null, n: e.item.pairs ? e.item.pairs.length : 0, blanks: e.cz ? e.cz.blanks.map(b => b[0]) : [], spotAt: S.spotAt }; });
      if (ex.mode === "spot") {
        if (ex.spotAt != null) { await page.fill("#answer", right ? [].concat(await page.evaluate(() => current().ex.accepted))[0] : "zzzz"); await page.click('[data-act="check"]'); }
        else if (!right) await page.click('[data-act="giveup"]');
        else if (ex.at < 0) await page.click('[data-act="nomistake"]');
        else { await page.click(`[data-spot="${ex.at}"]`); if (ex.fix) continue; } // the typing step comes next
      } else if (ex.mode === "sort") {
        for (const ri of ex.order) await page.click(`[data-sort="${ri}:${right ? ex.rows[ri] : (ex.rows[ri] + 1) % 2}"]`);
        await page.click('[data-act="checkSort"]');
      } else if (ex.mode === "match") {
        if (!right) await page.click(`[data-match="L0"]`), await page.click(`[data-match="R${ex.n - 1}"]`);
        for (let i = 0; i < ex.n; i++) { await page.click(`[data-match="L${i}"]`); await page.click(`[data-match="R${i}"]`); }
      } else {
        for (let i = 0; i < ex.blanks.length; i++) await page.fill(`#fld${i}`, right ? ex.blanks[i] : "zz");
        await page.click('[data-act="checkFields"]');
      }
      answered++;
    }
    else if (st.mode && ["place", "multi", "grid", "dialogue"].includes(st.mode)) { // the practice types added in 9.36, right or wrong through the screen
      const ex = await page.evaluate(() => { const e = current().ex; return { mode: e.mode, gaps: e.gaps && e.gaps.map(g => g.gap), n: e.tokens ? e.tokens.length : 0, oks: e.mode === "multi" ? e.item.options.map(o => !!o.ok) : null, boxes: e.boxes ? e.boxes.map(b => b.accepted[0]) : null, slots: e.slots || 0 }; });
      if (ex.mode === "place") { // a right gap, or the first wrong one
        const g = right ? ex.gaps[0] : [...Array(ex.n + 1).keys()].find(k => !ex.gaps.includes(k));
        await page.click(`[data-gap="${g}"]`); await page.click('[data-act="checkPlace"]');
      } else if (ex.mode === "multi") { // the right options ticked, or the wrong ones
        for (let i = 0; i < ex.oks.length; i++) if (ex.oks[i] === right) await page.click(`[data-multi="${i}"]`);
        await page.click('[data-act="checkMulti"]');
      } else if (ex.mode === "grid") {
        for (let i = 0; i < ex.boxes.length; i++) await page.fill(`#gbx${i}`, right ? ex.boxes[i] : "zz");
        await page.click('[data-act="checkGrid"]');
      } else { // the lines in order, or in reverse
        const order = [...Array(ex.slots).keys()].map(k => k + 1);
        for (const li of right ? order : order.reverse()) await page.click(`[data-dpick="${li}"]`);
        await page.click('[data-act="checkDialogue"]');
      }
      answered++;
    }
    else if (st.has.giveupTable) { // a verb table: fill it in (a failed table comes back until it is right)
      await page.evaluate(() => { const ex = current().ex; for (const p of ex.cells) { const el = document.getElementById("vt" + p); if (el) el.value = [].concat(ex.accepted[p])[0]; } });
      await page.click('[data-act="checkTable"]'); answered++;
    }
    else if (st.opts) {
      const opts = await page.$$eval("[data-opt]", es => es.map(e => e.getAttribute("data-opt")));
      const pick = right && opts.includes(st.correct) ? st.correct : opts.find(o => o !== st.correct) || opts[0];
      await page.click(`[data-opt="${pick.replace(/["\\]/g, "\\$&")}"]`); answered++;
    }
    else if (st.input) { await page.fill("#answer", right && st.correct ? st.correct : "zzzz"); await page.click('[data-act="check"]'); answered++; }
    else if (st.bank || st.has.giveup) { await page.click('[data-act="giveup"]'); answered++; }
    else throw new Error("The session reached a screen the test doesn't know how to answer: " + JSON.stringify(st));
  }
  throw new Error(`The ${start} session did not finish within ${maxSteps} steps`);
}

/* ---------- main ---------- */
(async () => {
  const server = await serveApp(file); // the app, plus a blank page on the same origin for seeding storage
  const origin = "http://127.0.0.1:" + server.address().port;
  const browser = await chromium.launch({ headless: !HEADED });
  const T = Date.now(), DAY = 864e5;
  try {
    console.log(`Progress test for ${path.relative(process.cwd(), file) || file}`);

    // What the app contains: item ids, which ones share a record, the aliases.
    const { page: probe, context: probeCtx } = await newPage(browser, origin);
    const info = await probe.evaluate(() => ({
      version: APP_VERSION, aliases: ID_ALIASES, canon: content.canon, lessonUnits: typeof LESSONS === "object" ? Object.keys(LESSONS) : [], settings: defaultProgress().settings,
      items: Object.values(content.items).map(i => [i.id, i.unit, (content.unitById[i.unit] || {}).mode || "grammar", i.type]),
    }));
    await probeCtx.close();
    console.log(`App version ${info.version}: ${info.items.length} items, ${Object.keys(info.aliases).length} aliases`);
    const itemIds = new Set(info.items.map(i => i[0]));
    const canonicalOf = id => info.canon[id] || id;

    // A realistic saved progress: records across every kind of unit, a month of daily
    // log, flags, accepted synonyms and settings that differ from the defaults.
    const pickN = (filter, n) => { const list = info.items.filter(filter).filter(i => canonicalOf(i[0]) === i[0]); const step = Math.max(1, Math.floor(list.length / n)); return list.filter((_, k) => k % step === 0).slice(0, n).map(i => i[0]); };
    const seedIds = [
      ...pickN(i => i[2] === "grammar", 60), ...pickN(i => i[2] === "verbs", 15), ...pickN(i => i[2] === "flashcards", 25),
    ];
    const mkRec = (k) => ({ box: 1 + (k % 7), due: T + ((k % 5) - 2) * DAY, lapses: k % 3, lastSeen: T - (k % 20 + 1) * DAY, lastWrong: k % 4 ? T - (k % 30 + 2) * DAY : 0, seenCount: 3 + k, lastRight: T - (k % 20 + 1) * DAY });
    const seedItems = Object.fromEntries(seedIds.map((id, k) => [id, mkRec(k)]));
    const days = {};
    for (let d = 1; d <= 30; d++) { const t = new Date(T - d * DAY); days[t.getFullYear() + "-" + String(t.getMonth() + 1).padStart(2, "0") + "-" + String(t.getDate()).padStart(2, "0")] = { xp: 20 + d, new: d % 10, t: { cloze: [d, T - d * DAY] } }; }
    const seed = {
      v: 2, items: seedItems, days,
      flags: { [seedIds[0]]: { id: seedIds[0], note: "test flag", updatedAt: T - DAY } },
      synonyms: { [seedIds[70]]: ["a learner's own answer"] },
      currentUnit: "u05", updatedAt: T - DAY, settingsUpdatedAt: T - 2 * DAY,
      settings: { accents: "strict", typos: false, goal: 50, newPerDay: 15, flipDir: "both", explain: "always", cardsPerSession: 15, newCardsPerSession: 5 },
    };

    /* 1. Saved progress loads intact */
    section("1. Saved progress in the browser loads intact");
    {
      const { page, context } = await newPage(browser, origin, { storage: { [LS_PROGRESS]: seed } });
      const p = await stored(page);
      check("the progress key is unchanged and still holds format v2", p && p.v === 2);
      const inUse = await page.evaluate(ids => ids.filter(id => !progress.items[id]), seedIds);
      check("the app is using the saved progress (not starting afresh)", !inUse.length && (await page.evaluate("progress.currentUnit")) === seed.currentUnit, inUse.length + " records missing from the app's memory");
      const lost = seedIds.filter(id => !recEq(p.items[id], seedItems[id]));
      check(`all ${seedIds.length} item records are unchanged`, !lost.length, lost.slice(0, 5).map(id => `${id}: ${JSON.stringify(seedItems[id])} → ${JSON.stringify(p.items[id])}`).join("\n"));
      check("the daily log is unchanged", same(p.days, seed.days));
      check("flags are unchanged", same(p.flags, seed.flags));
      check("accepted answers (synonyms) are unchanged", same(p.synonyms, seed.synonyms));
      check("settings are unchanged", Object.entries(seed.settings).every(([k, v]) => p.settings[k] === v), JSON.stringify(p.settings));
      check("the current unit is unchanged", p.currentUnit === seed.currentUnit);
      check("no script errors", !page.__errors, page.__errors);
      await context.close();
    }

    /* 2. Aliases */
    section("2. Progress under an old item id moves to the new one");
    {
      const old = Object.keys(info.aliases);
      const items = Object.fromEntries(old.map((id, k) => [id, mkRec(k + 3)]));
      const { page, context } = await newPage(browser, origin, { storage: { [LS_PROGRESS]: { v: 2, items, days: {} } } });
      const p = await stored(page);
      check("no record is left under an old id", old.every(id => !p.items[id]), old.filter(id => p.items[id]).join(", "));
      const bad = old.filter(id => {
        const target = canonicalOf(info.aliases[id]), r = p.items[target], s = items[id];
        return !r || r.box < s.box || r.seenCount < s.seenCount || r.lapses < s.lapses;
      });
      check(`all ${old.length} old records reached their new item with box, count and lapses kept`, !bad.length, bad.map(id => `${id} → ${info.aliases[id]}: ${JSON.stringify(p.items[canonicalOf(info.aliases[id])])}`).join("\n"));
      await context.close();
    }

    /* 2b. The Wild card unit, retired in 9.59 */
    section("2b. Progress on the old Wild card unit's questions survives the update, and a sync with a device on the version before");
    {
      const LAST = "u18", known = fs.readFileSync(IDS_FILE, "utf8").split("\n").map(x => x.trim()).filter(id => id.includes("-u17-")); // its 178 questions, and one it had removed before; 100 lived on in other units until 9.73, when two near-repeats in Unit 6 were replaced (their progress goes to the question each repeated)
      const unitOf = Object.fromEntries(info.items.map(i => [i[0], i[1]])), stays = known.filter(id => itemIds.has(id)), went = known.filter(id => !itemIds.has(id));
      check(`all ${known.length} ids of the old Wild card unit are items of another unit (${stays.length}) or have an alias (${went.length})`, known.length === 179 && stays.length === 98
        && stays.every(id => unitOf[id] && unitOf[id] !== "u17") && went.every(id => itemIds.has(info.aliases[id])), went.filter(id => !itemIds.has(info.aliases[id])).join(", "));
      // As the version before left it: a record for each of them; for two in three of the questions that took a removed one's place, one of their own too, practised before it, after it or at the same moment
      const heir = id => canonicalOf(info.aliases[id]), mine = {}, at = k => T - (k % 20 + 1) * DAY;
      known.forEach((id, k) => { mine[canonicalOf(id)] = mkRec(k); });
      went.forEach((id, k) => { if (k % 3 && !mine[heir(id)]) mine[heir(id)] = Object.assign(mkRec(2 * k + 1), { lastSeen: k % 3 === 1 ? mine[id].lastSeen : at(k * 7) }); });
      seedIds.forEach((id, k) => { if (!mine[id]) mine[id] = mkRec(k); });
      const log = {}; for (let d = 0; d < 9; d++) { const t = new Date(T - d * DAY); log[t.getFullYear() + "-" + String(t.getMonth() + 1).padStart(2, "0") + "-" + String(t.getDate()).padStart(2, "0")] = { xp: d < 6 ? 40 : 10, new: 3, t: { all: [9, 12], cloze: [9, 12] } }; }
      const before = { v: 2, items: mine, days: log, flags: {}, currentUnit: "u17", updatedAt: T - 60e3, settingsUpdatedAt: T - DAY, settings: { goal: 30, newPerDay: 10 }, synonyms: { "v-u17-y-zaino": ["satchel"] } };
      // What each record must be: exactly as it was, or, where a removed question's joins it, the higher box with its due date, and the higher of each count
      const joined = {}; went.forEach(id => (joined[heir(id)] = joined[heir(id)] || []).push(mine[id]));
      const top = (rs, f) => Math.max(...rs.map(r => r[f] || 0));
      const right = (id, r) => {
        const from = (joined[id] || []).concat(mine[id] ? [mine[id]] : []);
        if (!joined[id]) return recEq(r, mine[id]);
        return !!r && r.box === top(from, "box") && from.some(x => x.box === r.box && x.due === r.due) && ["lapses", "seenCount", "lastRight", "lastWrong"].every(f => r[f] === top(from, f)) && r.lastSeen >= top(from, "lastSeen") && r.lastSeen <= top(from, "lastSeen") + from.length;
      };
      const ids = [...new Set(Object.keys(mine).filter(id => !went.includes(id)).concat(Object.keys(joined)))];
      const holds = (p) => { const bad = ids.filter(id => !right(id, p.items[id])); return Object.keys(p.items).length === ids.length && !bad.length ? "" : `${Object.keys(p.items).length} records for ${ids.length}\n` + bad.slice(0, 5).map(id => `${id}: ${JSON.stringify(p.items[id])} from ${JSON.stringify((joined[id] || []).concat(mine[id] || []))}`).join("\n"); };

      // The device still on the version before, and the cloud as it left it. It knows nothing of the aliases: it takes a record of the cloud's when it
      // was practised later than its own, and the current unit when it is newer, joins the accepted answers, and writes back each document that differs from what it holds.
      const cloud = makeCloud(), old = { items: JSON.parse(JSON.stringify(mine)), meta: { v: 2, settings: Object.assign({}, info.settings, before.settings), settingsUpdatedAt: before.settingsUpdatedAt, currentUnit: "u17", updatedAt: before.updatedAt, resetAt: 0, synonyms: before.synonyms } };
      const docsOf = () => { const d = { "progress2/meta": old.meta }; for (const [id, r] of Object.entries(old.items)) { const s = "progress2/" + shardOf(id); (d[s] = d[s] || { items: {} }).items[id] = packRec(r); } return JSON.parse(JSON.stringify(d)); };
      for (const [k, v] of Object.entries(docsOf())) cloud.docs.set(k, v);
      cloud.docs.set("progress2/days_" + Object.keys(log)[0].slice(0, 4), { days: JSON.parse(JSON.stringify(log)) });
      const oldReacts = () => { // what it writes when the cloud changes
        for (const [k, d] of cloud.docs) if (/^progress2\/s\d\d$/.test(k)) for (const [id, a] of Object.entries(d.items)) { const r = unpackRec(a); if (!old.items[id] || r.lastSeen > (old.items[id].lastSeen || 0)) old.items[id] = r; }
        const m = cloud.docs.get("progress2/meta"), later = m.updatedAt > old.meta.updatedAt ? m : old.meta;
        old.meta = Object.assign({}, old.meta, { currentUnit: later.currentUnit, updatedAt: later.updatedAt, synonyms: Object.assign({}, m.synonyms, old.meta.synonyms) });
        return Object.entries(docsOf()).filter(([k, d]) => !same(d, cloud.docs.get(k)));
      };
      const { page, context } = await newPage(browser, origin, { storage: { [LS_PROGRESS]: before }, cloud });
      await settleSync(page);
      let p = await stored(page), wrong = holds(p);
      check(`after the update every record is as it was, and ${went.length} removed questions' records are with the questions that stay (${ids.length} records)`, !wrong, wrong);
      check("…the daily log and the streak (6 days) too", Object.keys(log).every(d => same(p.days[d], log[d])) && (await page.evaluate(() => streak())) === 6, `streak ${await page.evaluate(() => streak())}`);
      check("…Continue moves from the Wild card unit to the last grammar unit", p.currentUnit === LAST && (await page.evaluate(() => content.units.filter(u => !isSideUnit(u.id)).pop().id)) === LAST, p.currentUnit);
      check("…and an answer accepted for a removed word counts for the word that stays", same(p.synonyms["v-zaino"], ["satchel"]), JSON.stringify(p.synonyms));
      const settled = JSON.stringify(p.items), rounds = [];
      for (let k = 0; k < 5; k++) { // the two devices, both open, answer each other's writes until neither has anything to say
        const w = oldReacts(); if (!w.length) break;
        const n = cloud.writes.length;
        await page.evaluate(async list => { for (const [name, body] of list) await db.doc(name).set(body); }, w);
        await settleSync(page);
        rounds.push(cloud.writes.length - n - w.length); // this device's answers to them
      }
      check(`a device on the version before writes its own copies back, and this one leaves them at that (its answers, round by round: ${rounds.join(", ")})`, rounds.length >= 1 && rounds.length <= 2 && rounds[rounds.length - 1] === 0, "the two go on writing at each other");
      p = await stored(page);
      check("…and holds every record as before", JSON.stringify(p.items) === settled && p.currentUnit === LAST, p.currentUnit);
      const behind = Object.keys(p.items).filter(id => !recEq(old.items[id], p.items[id]));
      check("…which the old one has taken too, beside its own old ids", !behind.length && went.every(id => !mine[id] || recEq(old.items[id], mine[id])), behind.slice(0, 5).map(id => `${id}: ${JSON.stringify(old.items[id])}, here ${JSON.stringify(p.items[id])}`).join("\n"));
      // practice on the old device, still at the old unit: one moved question, one removed
      const kept = stays.find(id => canonicalOf(id) === id), gone = went.find(id => mine[id] && mine[id].box < 6), later = { box: 7, due: T + 30 * DAY, lapses: 9, lastSeen: T + 5000, lastWrong: T - DAY, seenCount: 200, lastRight: T + 5000 };
      old.items[kept] = later; old.items[gone] = later; old.meta = Object.assign({}, old.meta, { currentUnit: "u17", updatedAt: T + 3600e3 });
      let n = cloud.writes.length; const w = oldReacts();
      await page.evaluate(async list => { for (const [name, body] of list) await db.doc(name).set(body); }, w); await settleSync(page);
      p = await stored(page);
      check("practice on the old device arrives, a moved question's as it is and a removed one's with the question that stays", recEq(p.items[kept], later) && p.items[heir(gone)].box === 7 && p.items[heir(gone)].due === later.due && p.items[heir(gone)].seenCount === 200, JSON.stringify([p.items[kept], p.items[heir(gone)]]));
      check("…Continue stays at the last grammar unit, without writing that back", p.currentUnit === LAST && !cloud.writes.slice(n + w.length).includes("progress2/meta"), cloud.writes.slice(n + w.length).join(", "));
      check("no script errors", !page.__errors, page.__errors);
      await context.close();
      const { page: fresh, context: ctx2 } = await newPage(browser, origin, { storage: {}, cloud }); // a new device, with the cloud as the old one left it
      await settleSync(fresh);
      const p2 = await stored(fresh), differ = Object.keys(p.items).filter(id => { const a = p.items[id], b = p2.items[id]; return !b || ["box", "due", "lapses", "seenCount", "lastRight", "lastWrong"].some(f => (a[f] || 0) !== (b[f] || 0)); });
      check("a new device gets the same from the cloud", !differ.length && Object.keys(p2.items).length === Object.keys(p.items).length && p2.currentUnit === LAST && Object.keys(log).every(d => same(p2.days[d], p.days[d])), differ.slice(0, 5).map(id => `${id}: ${JSON.stringify(p.items[id])}, new device ${JSON.stringify(p2.items[id])}`).join("\n"));
      await ctx2.close();
    }

    /* 3. Format v1 */
    section("3. Progress in the old v1 format still loads");
    {
      const v1 = Object.assign({}, seed, { v: 1 });
      const { page, context } = await newPage(browser, origin, { storage: { [LS_PROGRESS]: v1 } });
      const p = await stored(page);
      check("it is read and saved again as v2", p && p.v === 2);
      check("all item records are kept", seedIds.every(id => recEq(p.items[id], seedItems[id])));
      check("the daily log and settings are kept", same(p.days, seed.days) && p.settings.goal === seed.settings.goal);
      await context.close();
    }

    /* 3b. A backup from 9.33, before self-graded exercises were retired (9.34) */
    section("3b. A backup from 9.33, with flip cards and New-item cards in its history, still loads");
    {
      const { page, context } = await newPage(browser, origin);
      const errors = []; page.on("pageerror", e => errors.push(String(e)));
      const ids = seedIds.slice(0, 5), day = await page.evaluate(() => dayKey(now() - 864e5));
      const old = { v: 2, items: Object.fromEntries(ids.map(id => [id, seedItems[id]])), flags: {}, settingsUpdatedAt: T, updatedAt: T,
        days: { [day]: { xp: 24, new: 3, t: { all: [14, 17], flip: [5, 6], intro: [3, 3], recall: [6, 8] } } },
        settings: Object.assign({}, seed.settings, { flipDir: "EN→IT" }) }; // as 9.33 wrote it: flipDir set the flip card's side
      const report = await page.evaluate(b => { S.screen = "data"; render(); document.getElementById("progressText").value = JSON.stringify(b); action("importProgress"); return S.report; }, old);
      await page.evaluate(() => Store.flush());
      const p = await stored(page);
      check("it loads, with its records", !!p && ids.every(id => recEq(p.items[id], seedItems[id])), String(report));
      check("…the day's answers in the retired kinds kept as they were", !!p && same(p.days[day], old.days[day]), JSON.stringify(p && p.days[day]));
      check("…and its flipDir, which from 9.34 sets the direction of a new word's Meaning", !!p && p.settings.flipDir === "EN→IT" && await page.evaluate(() => {
        const item = Object.values(content.items).find(i => i.type === "vocab" && !isFlashUnit(i.unit) && i.unit === "u01"), ex = makeExercise(item, { box: 0, due: 0, lapses: 0, lastSeen: 0, lastWrong: 0, seenCount: 0 });
        return ex.typeKey === "meaning" && ex.options.includes(arr(item.it)[0]); // English shown, the Italian chosen
      }), JSON.stringify(p && p.settings.flipDir));
      const stats = await page.evaluate(() => { S.screen = "stats"; render(); return document.getElementById("app").textContent; });
      check("Stats lists them as Flip cards and New-item cards (until 9.33), with no script errors", /Flip cards \(until 9\.33\)/.test(stats) && /New-item cards \(until 9\.33\)/.test(stats) && !errors.length, errors.join("\n") || stats.slice(0, 300));
      await context.close();
    }

    /* 4. Practice sessions */
    section("4. Practice sessions change only what was practised");
    {
      const { page, context } = await newPage(browser, origin, { storage: { [LS_PROGRESS]: seed } });
      const before = await stored(page);
      const runs = [];
      for (const kind of ["continue", "verbs", "flashcards"]) {
        const has = await page.$(`[data-start="${kind}"]:not([disabled])`);
        if (!has) { check(`the ${kind} session can start`, false, "button missing or disabled"); continue; }
        const r = await runSession(page, kind);
        runs.push(`${kind}: ${r.answered} answers`);
        check(`a ${kind} session runs to the end (${r.answered} answers)`, r.answered > 0 && r.screen === "summary", JSON.stringify(r));
        await page.evaluate(() => { S.screen = "home"; render(); });
      }
      // a session of the practice types added in 9.36 (their items, as a grammar session plans them), through the screen
      const types936 = await page.evaluate(() => { const T = ["ask", "place", "multi", "grid", "dialogue"]; // four of each, as many as 9.36 had, whatever the units hold now
        const ids = T.flatMap(t => Object.values(content.items).filter(i => i.type === t).slice(0, 4).map(i => i.id));
        if (!ids.length) return 0;
        session = buildQueue("unit", "u09", ids); S.screen = "session"; S.feedback = null; S.picked = null; S.bankPicked = []; resetExState(); render();
        return session.queue.map(q => q.ex.typeKey).filter((k, i, a) => a.indexOf(k) === i).length; });
      if (types936) {
        const r = await runSession(page, null);
        runs.push(`the 9.36 types: ${r.answered} answers`);
        check(`a session of the practice types added in 9.36 (${types936} kinds) runs to the end through the screen (${r.answered} answers)`, types936 === 5 && r.answered >= 20 && r.screen === "summary", JSON.stringify(r));
        await page.evaluate(() => { S.screen = "home"; render(); });
      }
      const after = await stored(page);
      const touched = Object.keys(after.items).filter(id => !recEq(after.items[id], before.items[id]));
      const lostIds = Object.keys(before.items).filter(id => !after.items[id]);
      check("no record disappeared", !lostIds.length, lostIds.join(", "));
      check(`some records were updated (${touched.length})`, touched.length > 0);
      const wrongTouch = touched.filter(id => !(after.items[id].lastSeen >= T - 60e3));
      check("every changed record was practised in this run", !wrongTouch.length, wrongTouch.slice(0, 5).map(id => `${id}: ${JSON.stringify(before.items[id])} → ${JSON.stringify(after.items[id])}`).join("\n"));
      const badRec = touched.filter(id => { const r = after.items[id]; return !(r.box >= 0 && r.box <= 7 && r.seenCount >= ((before.items[id] || {}).seenCount || 0)); });
      check("changed records are well formed (box 0–7, count never goes down)", !badRec.length, badRec.slice(0, 5).map(id => id + ": " + JSON.stringify(after.items[id])).join("\n"));
      check("earlier days in the log are unchanged", Object.keys(seed.days).every(d => same(after.days[d], seed.days[d])));
      const todayKey = await page.evaluate(() => dayKey(Date.now()));
      check("today's practice is logged", after.days[todayKey] && after.days[todayKey].xp > 0, JSON.stringify(after.days[todayKey]));
      check("settings, flags and synonyms are unchanged", same(after.settings, before.settings) && same(after.flags, before.flags) && same(after.synonyms, before.synonyms));
      check("no script errors", !page.__errors, page.__errors);
      await page.reload();
      await page.waitForFunction("typeof content !== 'undefined' && content && S.screen === 'home'");
      const reloaded = await stored(page);
      check("everything is still there after a reload", same(reloaded.items, after.items) && same(reloaded.days, after.days));
      await context.close();
    }

    /* 5. The synced copy */
    section("5. The synced copy merges with the browser copy");
    {
      // Browser: the seed. Cloud: an older copy of one record, a newer copy of another,
      // a record only the cloud has, a newer day total, newer settings, a flag, and the
      // old single progress/main document with a record of its own.
      const [a, b, c] = seedIds, onlyCloud = pickN(i => i[2] === "grammar" && !seedItems[i[0]], 1)[0], onlyOld = pickN(i => i[2] === "grammar" && !seedItems[i[0]] && i[0] !== onlyCloud, 2)[1];
      const older = Object.assign({}, seedItems[a], { box: 7, lastSeen: seedItems[a].lastSeen - DAY });
      const newer = Object.assign({}, seedItems[b], { box: 2, lastSeen: T - 3600e3, seenCount: seedItems[b].seenCount + 5 });
      const fresh = mkRec(42);
      const day0 = Object.keys(seed.days)[0];
      const cloudSettings = Object.assign({}, seed.settings, { goal: 80 });
      const initial = {
        "progress2/meta": { v: 2, settings: cloudSettings, settingsUpdatedAt: T - 3600e3, currentUnit: "u07", updatedAt: T - 3 * DAY, resetAt: 0, synonyms: {} },
        ["progress2/days_" + day0.slice(0, 4)]: { days: { [day0]: { xp: 999, new: 1 } } },
        "flags/cloud-flag": { id: c, note: "flagged on the phone", updatedAt: T - 3600e3 },
        "progress/main": { v: 1, items: { [onlyOld]: mkRec(7) }, days: {} },
      };
      for (const [id, r] of [[a, older], [b, newer], [onlyCloud, fresh]]) {
        const s = "progress2/" + shardOf(id);
        initial[s] = initial[s] || { items: {} };
        initial[s].items[id] = packRec(r);
      }
      const cloud = makeCloud(initial);
      const { page, context } = await newPage(browser, origin, { storage: { [LS_PROGRESS]: seed }, cloud });
      await settleSync(page);
      check("cloud sync switched on", (await page.evaluate("dbState")) === "on");
      const p = await stored(page);
      check("a record only in the browser is kept", recEq(p.items[c], seedItems[c]));
      check("a record only in the cloud is added", recEq(p.items[onlyCloud], fresh));
      check("where both have a record, the more recently practised one wins (browser newer)", recEq(p.items[a], seedItems[a]), JSON.stringify(p.items[a]));
      check("where both have a record, the more recently practised one wins (cloud newer)", recEq(p.items[b], newer), JSON.stringify(p.items[b]));
      check("the old progress/main document is merged in", recEq(p.items[onlyOld], mkRec(7)));
      check("…and only once: the device remembers it", (await stored(page, LS_MIGRATED)) === true);
      check("all other browser records are kept", seedIds.filter(id => id !== b).every(id => recEq(p.items[id], seedItems[id])));
      check("day totals keep the higher figure", p.days[day0].xp === 999);
      check("the newer settings win", p.settings.goal === 80);
      check("flags from both copies are kept", p.flags[seedIds[0]] && p.flags["cloud-flag"]);

      // What the app wrote back, read in the documented format.
      check("progress/main is never written", !cloud.writes.includes("progress/main"));
      const shardDocs = [...cloud.docs.keys()].filter(k => /^progress2\/s\d\d$/.test(k));
      const strayDocs = [...cloud.docs.keys()].filter(k => k.startsWith("progress2/") && !/^progress2\/(meta|days_\d{4}|s\d\d)$/.test(k));
      check("the cloud holds only meta, days_YYYY and s00–s15 documents", !strayDocs.length && shardDocs.every(k => Number(k.slice(-2)) < SHARDS), strayDocs.join(", "));
      const misplaced = [];
      const cloudItems = {};
      for (const k of shardDocs) for (const [id, packed] of Object.entries(cloud.docs.get(k).items || {})) {
        if ("progress2/" + shardOf(id) !== k) misplaced.push(`${id} in ${k}`);
        if (!Array.isArray(packed) || packed.length !== REC_FIELDS.length) misplaced.push(`${id}: not a ${REC_FIELDS.length}-number array`);
        cloudItems[id] = unpackRec(packed);
      }
      check("every record sits in the shard its id hashes to, packed as [box, due, lapses, lastSeen, lastWrong, seenCount, lastRight]", !misplaced.length, misplaced.slice(0, 5).join("\n"));
      const missing = Object.keys(p.items).filter(id => !recEq(cloudItems[id], p.items[id]));
      check(`the cloud copy matches the browser copy (${Object.keys(p.items).length} records)`, !missing.length, missing.slice(0, 5).map(id => `${id}: browser ${JSON.stringify(p.items[id])}, cloud ${JSON.stringify(cloudItems[id])}`).join("\n"));
      const meta = cloud.docs.get("progress2/meta") || {};
      check("meta holds the settings and current unit", meta.settings && meta.settings.goal === p.settings.goal && meta.currentUnit === p.currentUnit, JSON.stringify(meta).slice(0, 200));
      const cloudDays = Object.assign({}, ...[...cloud.docs.keys()].filter(k => /^progress2\/days_/.test(k)).map(k => cloud.docs.get(k).days));
      check("the daily log is in the cloud, filed by year", Object.keys(p.days).every(d => same(cloudDays[d], p.days[d]) && cloud.docs.has("progress2/days_" + d.slice(0, 4))));

      // Practise, then make sure the cloud is brought up to date.
      await runSession(page, "continue");
      await page.evaluate(() => { S.screen = "home"; render(); });
      await settleSync(page);
      const p2 = await stored(page);
      const cloudItems2 = {};
      for (const k of [...cloud.docs.keys()].filter(k => /^progress2\/s\d\d$/.test(k))) for (const [id, packed] of Object.entries(cloud.docs.get(k).items || {})) cloudItems2[id] = unpackRec(packed);
      const stale = Object.keys(p2.items).filter(id => !recEq(cloudItems2[id], p2.items[id]));
      check("after practice, the cloud copy is brought up to date", !stale.length, stale.slice(0, 5).join(", "));
      check("no script errors", !page.__errors, page.__errors);
      await context.close();

      /* 6. A new device */
      section("6. A new device gets everything from the cloud");
      const { page: fresh2, context: ctx2 } = await newPage(browser, origin, { storage: {}, cloud });
      await settleSync(fresh2);
      const p3 = await stored(fresh2);
      const notRestored = Object.keys(p2.items).filter(id => !recEq(p3.items[id], p2.items[id]));
      check(`all ${Object.keys(p2.items).length} records arrive on the new device`, !notRestored.length, notRestored.slice(0, 5).join(", "));
      check("the daily log arrives too", same(p3.days, p2.days), "days that differ: " + [...new Set([...Object.keys(p2.days), ...Object.keys(p3.days)])].filter(d => !same(p2.days[d], p3.days[d])).map(d => `${d}: had ${JSON.stringify(p2.days[d])}, new device ${JSON.stringify(p3.days[d])}`).join("; "));
      check("the settings arrive too", same(p3.settings, p2.settings), `had ${JSON.stringify(p2.settings)}\nnew device ${JSON.stringify(p3.settings)}`);
      check("the current unit arrives too", p3.currentUnit === p2.currentUnit, `had ${p2.currentUnit}, new device ${p3.currentUnit}`);
      await ctx2.close();
    }

    /* 7. Item ids */
    section("7. Every item that may hold progress still exists");
    {
      const known = fs.existsSync(IDS_FILE) ? fs.readFileSync(IDS_FILE, "utf8").split("\n").map(s => s.trim()).filter(Boolean) : [];
      if (!known.length && !UPDATE_IDS) check("the id list tools/item-ids.txt exists (create it with --update-ids)", false);
      const gone = known.filter(id => !itemIds.has(id) && !(info.aliases[id] && itemIds.has(info.aliases[id])));
      check(`all ${known.length} known ids are still items or are mapped in ID_ALIASES`, !gone.length, gone.length + " missing: " + gone.slice(0, 20).join(", ") + "\nMap each one in ID_ALIASES to the item that should keep its progress.");
      const added = [...itemIds, ...Object.keys(info.aliases)].filter(id => !known.includes(id)); // old aliased ids too, so dropping an alias is caught
      if (UPDATE_IDS && added.length) {
        fs.writeFileSync(IDS_FILE, known.concat(added.sort()).join("\n") + "\n");
        console.log(`         added ${added.length} new ids to tools/item-ids.txt`);
      } else if (added.length) console.log(`  note ${added.length} new items are not in tools/item-ids.txt yet; run with --update-ids to add them`);
    }

    /* 8. Room */
    section("8. Room: a record for every item in the course is saved, reads back and fits the cloud");
    let worst = null; // section 8's worst case, which 8b builds on
    {
      // Every record the course can hold (an alias's old id and a shared exercise's copies hold none of their own), each
      // with figures as long as they get, two years of daily log using 15 kinds of exercise a day, and the seed's flags.
      // It starts in localStorage, as a device updating from before 9.26 has it, so opening the app moves it.
      const ids = [...new Set(info.items.map(i => canonicalOf(i[0])))];
      const worstRec = { box: 7, due: T + 60 * DAY, lapses: 12, lastSeen: T - 1, lastWrong: T - DAY, seenCount: 123, lastRight: T - 1 };
      const items = Object.fromEntries(ids.map(id => [id, Object.assign({}, worstRec)]));
      const kinds = ["all", "recall", "cloze", "flip", "translate", "meaning", "flashcard", "conjugation", "grammar", "transform", "spot", "reply", "sort", "match", "listen"], days = {};
      for (let d = 0; d < 730; d++) { const t = new Date(T - d * DAY); days[t.getFullYear() + "-" + String(t.getMonth() + 1).padStart(2, "0") + "-" + String(t.getDate()).padStart(2, "0")] = { xp: 650, new: 15, cards: 40, t: Object.fromEntries(kinds.map(k => [k, [45, 52]])) }; }
      const big = Object.assign({}, seed, { items, days });
      const cloud = makeCloud();
      const { page, context } = await newPage(browser, origin, { storage: { [LS_PROGRESS]: big }, cloud });
      await settleSync(page);
      const st = await page.evaluate(() => Store.status());
      check(`the app keeps it in IndexedDB, moved from the old storage with all ${ids.length} records checked`, st.backend === "idb" && !!st.moved && st.moved.records === ids.length && st.moved.days === 730, JSON.stringify(st));
      const saved = await page.evaluate(async () => { saveProgress(); return (await Store.flush()) && !S.saveFailed; }); // saved once more, as after an answer
      const use = await page.evaluate(() => Store.usage()), asText = await page.evaluate(() => JSON.stringify(progress).length + "itapp.progress.v1".length);
      const inStore = await stored(page), rows = await storedRows(page);
      const lost = ids.filter(id => !recEq(inStore.items[id], worstRec));
      const sizes = [...cloud.docs.entries()].filter(([k]) => k.startsWith("progress2/")).map(([k, v]) => [k.slice(10), Buffer.byteLength(JSON.stringify(v))]).sort((a, b) => b[1] - a[1]);
      const shards = sizes.filter(([k]) => /^s\d\d$/.test(k)), others = sizes.filter(([k]) => !/^s\d\d$/.test(k));
      const inCloud = shards.reduce((n, [k]) => n + Object.keys(cloud.docs.get("progress2/" + k).items).length, 0);
      const perRec = shards[0][1] / Object.keys(cloud.docs.get("progress2/" + shards[0][0]).items).length; // what one more record adds to its shard
      const room = Math.max(0, Math.floor((CLOUD_LINE - shards[0][1]) / perRec) * 16); // the shards fill evenly: when the largest has room for n more, the course has room for about 16 n
      const partRows = Object.keys(rows).filter(k => k.startsWith(LS_PROGRESS + "/")), biggest = Math.max(...partRows.map(k => rows[k].length));
      console.log(`         ${ids.length} records: the saved copy is ${mb(use.saved)} in ${partRows.length} rows (the largest ${kb(biggest)}), and the device allows about ${use.room == null ? "?" : (use.room / 1073741824).toFixed(1) + " GB"} more`);
      console.log(`         in the cloud: largest shard ${shards[0][0]} ${kb(shards[0][1])}, smallest ${kb(shards[shards.length - 1][1])}; largest other document ${others[0][0]} ${kb(others[0][1])}; room under the ${CLOUD_LINE / KB} KB line for about ${room} more records`);
      console.log(`         in localStorage, where a device without IndexedDB saves it, the same progress is ${mb(asText)} of about ${(LOCAL_LIMIT / MB).toFixed(0)} MB`);
      if (room < ROOM_NOTE) console.log(`  note fewer than ${ROOM_NOTE.toLocaleString("en-GB")} more records (about two 1,000-card vocab packs) fit under the ${CLOUD_LINE / KB} KB line of a cloud document: see docs/storage-room.md (more shards, which needs a migration)`);
      if (asText > LOCAL_LIMIT - 0.5 * MB) console.log(`  note a full course no longer fits localStorage with half a megabyte to spare: a device without IndexedDB would be refused its saves near the end of the course (Today says so, and offers a backup)`);
      check(`all ${ids.length} records are in the storage, each as it was`, Object.keys(inStore.items).length === ids.length && !lost.length, `${Object.keys(inStore.items).length} stored; ${lost.length} changed or missing: ${lost.slice(0, 5).join(", ")}`);
      check("…with the daily log, flags and settings", same(inStore.days, big.days) && same(inStore.flags, big.flags) && same(inStore.settings, await page.evaluate("progress.settings")));
      check("…and the storage agreed to every save", saved);
      check(`all ${ids.length} records reach the cloud`, inCloud === ids.length, `${inCloud} in the cloud`);
      check(`the largest shard document stays under ${CLOUD_LINE / KB} KB (${kb(shards[0][1])}, ${shards[0][0]}; the limit is 256 KB)`, shards[0][1] < CLOUD_LINE);
      check(`every other cloud document stays under ${CLOUD_LINE / KB} KB too (largest ${others[0][0]}, ${kb(others[0][1])})`, others[0][1] < CLOUD_LINE);
      const t = await timeSave(page);
      console.log(`         saving one answer in this copy takes ${saveTime(t)}, with the CPU slowed ${CPU_SLOWDOWN}×`);
      check("…and every timed save landed", t.ok);
      check("no script errors", !page.__errors, page.__errors);
      await context.close();
      worst = { big, worstRec, records: ids.length, largest: shards[0][1] };
    }

    /* 8b. Far more than the old storage could hold */
    section("8b. Room: a course far bigger than the old storage could hold, with every other key full, still saves, reloads and syncs");
    {
      // The app's other keys at their caps, each as long as it gets: the last kind of exercise for 4,000 items (from 9.31
      // verb tenses share it: 2,000 grammar items and 2,000 verb tenses) and 500 mix-ups between words, under the longest ids; 20 problems the app noticed, each at the length the app cuts it to;
      // and the per-device settings as a learner who has read every lesson would have them. No imported packs.
      const longest = (mode, n) => [...new Set(info.items.filter(i => i[2] === mode).map(i => canonicalOf(i[0])))].sort((a, b) => b.length - a.length || a.localeCompare(b)).slice(0, n);
      const typeKeys = ["conjugation", "preparticle", "translate", "transform", "cloze", "recall", "spot", "reply"];
      const words = longest("flashcards", 1000);
      const longestVerbs = [...new Set(info.items.filter(i => i[2] === "verbs").map(i => i[0].replace(/^vg-|-(presente|passato_prossimo|imperfetto|futuro|condizionale|imperativo|congiuntivo_presente|congiuntivo_imperfetto)$/g, "")))].sort((a, b) => b.length - a.length).slice(0, 250);
      const errMsg = "TypeError: Cannot read properties of undefined (reading 'length') ".repeat(5).slice(0, 300);
      const errAt = "at buildSession (index.html:18512:31) ".repeat(4).slice(0, 120);
      const otherKeys = {
        "itapp.theme.v1": "dark",
        "itapp.audio.v1": "slow",
        "itapp.seen.v1": info.version,
        "itapp.backup.v1": { at: T - 3 * DAY, snooze: T + 4 * DAY, welcomed: true },
        "itapp.reading.v1": Object.fromEntries(info.lessonUnits.concat("review").map((u, k) => [u, 3 + (k % 5)])), // from 9.59 the Course review page too
        "itapp.migratedV1": true,
        "itapp.lasttype.v1": longest("grammar", 2000).map((id, k) => [id, typeKeys[k % typeKeys.length]]).concat(longest("verbs", 2000).map((id, k) => [id, ["vtenseid", "vmeaning", "vswitch", "vperson"][k % 4]])),
        "itapp.confusions.v1": Array.from({ length: Math.floor(words.length / 2) }, (_, k) => [words[2 * k], words[2 * k + 1]].sort().concat(9999)),
        "itapp.errors.v1": Array.from({ length: 20 }, (_, k) => ({ m: errMsg, at: errAt, screen: "session", v: info.version, t: T - (20 - k) * 3600e3, n: 999 })),
        // from 9.31, the Verbs section's weak spots: 1,500 cells under the longest verbs
        "itapp.vgmiss.v1": Array.from({ length: 1500 }, (_, k) => [longestVerbs[k % longestVerbs.length], k % 8, k % 6, 99, T - k * 60e3]),
        "itapp.wild.v1": Array.from({ length: 32 }, (_, k) => info.lessonUnits[k % info.lessonUnits.length]), // from 9.59, the units of the last Wild card session
      };
      const caps = `${otherKeys["itapp.lasttype.v1"].length} last kinds, ${otherKeys["itapp.confusions.v1"].length} mix-ups, ${otherKeys["itapp.errors.v1"].length} problems, ${otherKeys["itapp.vgmiss.v1"].length} verb weak spots`;
      // Section 8's worst case, plus worst-case records under made-up ids (standing in for items not written yet), as many
      // as take the largest cloud document from its size in section 8 to about CLOUD_TARGET.
      const extraIds = Array.from({ length: Math.floor(worst.records * (CLOUD_TARGET / worst.largest - 1)) }, (_, k) => "zz-future-" + String(k).padStart(5, "0"));
      const extra = Object.fromEntries(extraIds.map(id => [id, Object.assign({}, worst.worstRec)])), total = worst.records + extraIds.length;
      const full = Object.assign({}, worst.big, { items: Object.assign({}, worst.big.items, extra) });
      const asText = JSON.stringify(full).length;
      const cloud = makeCloud();
      const { page, context } = await newPage(browser, origin, { cloud }); // a new device; then everything is saved as the app saves it, and the app opened again
      await page.evaluate(async ([p, keys, k]) => { Store.set(k, p); for (const [key, v] of Object.entries(keys)) Store.set(key, v); await Store.flush(); }, [full, otherKeys, LS_PROGRESS]);
      await page.reload();
      await page.waitForFunction("typeof content !== 'undefined' && content && S.screen === 'home'");
      await settleSync(page);
      check("cloud sync switched on", (await page.evaluate("dbState")) === "on");
      const kept = await page.evaluate(ids => ({ n: Object.keys(progress.items).length, missing: ids.filter(id => !progress.items[id]) }), extraIds);
      check(`loading keeps all ${total} records, the ${extraIds.length} under made-up ids among them`, kept.n === total && !kept.missing.length, `${kept.n} records loaded; missing ${kept.missing.slice(0, 5).join(", ")}`);
      const saved = await page.evaluate(async () => { saveProgress(); return (await Store.flush()) && !S.saveFailed; });
      check("the storage agrees to save it (saveProgress() leaves no S.saveFailed)", saved);
      const t = await timeSave(page);
      check("…and to every save while one is timed", t.ok);
      await settleSync(page);

      // the cloud's copy
      const sizes = [...cloud.docs.entries()].map(([k, v]) => [k, Buffer.byteLength(JSON.stringify(v))]).sort((a, b) => b[1] - a[1]);
      const shardDocs = sizes.filter(([k]) => /^progress2\/s\d\d$/.test(k));
      const inCloud = shardDocs.reduce((n, [k]) => n + Object.keys(cloud.docs.get(k).items).length, 0);
      const cloudMissing = extraIds.filter(id => !(cloud.docs.get("progress2/" + shardOf(id)) || { items: {} }).items[id]);
      check(`all ${total} records reach the cloud, the made-up ones in the shards their ids hash to`, inCloud === total && !cloudMissing.length, `${inCloud} in the cloud; missing ${cloudMissing.slice(0, 5).join(", ")}`);
      check(`every cloud document stays under ${CLOUD_LINE / KB} KB (largest ${sizes[0][0]}, ${kb(sizes[0][1])}; the limit is 256 KB)`, sizes[0][1] < CLOUD_LINE);

      // the saved copy
      const use = await page.evaluate(() => Store.usage()), rows = await storedRows(page);
      const partRows = Object.keys(rows).filter(k => k.startsWith(LS_PROGRESS + "/")), biggest = Math.max(...partRows.map(k => rows[k].length));
      console.log(`         ${total} records (${worst.records} items and ${extraIds.length} made up), ${caps}: the saved copy is ${mb(use.saved)} in ${Object.keys(rows).length} rows (the largest ${kb(biggest)}); as one text in localStorage it would be ${mb(asText)}, ${asText > LOCAL_LIMIT ? "more than" : "of"} the ${(LOCAL_LIMIT / MB).toFixed(0)} MB it holds`);
      console.log(`         largest cloud document ${sizes[0][0]} ${kb(sizes[0][1])}; saving one answer takes ${saveTime(t)}, with the CPU slowed ${CPU_SLOWDOWN}×`);

      // after a reload: the same progress, and the other keys as they were
      const before = await stored(page);
      await page.reload();
      await page.waitForFunction("typeof content !== 'undefined' && content && S.screen === 'home'");
      await settleSync(page);
      const after = await stored(page);
      const lost = Object.keys(before.items).filter(id => !recEq(after.items[id], before.items[id]));
      check(`after a reload, all ${total} records load back intact`, after && Object.keys(after.items).length === total && !lost.length && (await page.evaluate("Object.keys(progress.items).length")) === total, `${lost.length} changed or missing: ${lost.slice(0, 5).join(", ")}`);
      check("…and so do the daily log, flags and settings", same(after.days, before.days) && same(after.flags, before.flags) && same(after.settings, before.settings));
      const changedKeys = [];
      for (const [k, v] of Object.entries(otherKeys)) if (!same(await stored(page, k), v)) changedKeys.push(k);
      check("…and the other keys are just as they were", !changedKeys.length, changedKeys.join(", "));
      check("…and the storage still agrees to save", await page.evaluate(async () => { saveProgress(); return (await Store.flush()) && !S.saveFailed; }));
      check("no script errors", !page.__errors, page.__errors);
      await context.close();
    }

    /* 9. Damaged records */
    section("9. Damaged records are repaired or left out");
    {
      // Ids the seed doesn't hold, each given a damaged record: what the guard should make of it (null: left out).
      const spare = pickN(i => i[2] === "grammar" && !seedItems[i[0]], 400).slice(200, 212);
      const ok = { due: T + DAY, lapses: 1, lastSeen: T - DAY, lastWrong: T - 2 * DAY, seenCount: 4, lastRight: T - DAY };
      const cases = [
        ["a box above 7", Object.assign({}, ok, { box: 9 }), Object.assign({}, ok, { box: 7 })],
        ["numbers written as text", Object.assign({}, ok, { box: "3", due: String(T), seenCount: "6" }), Object.assign({}, ok, { box: 3, due: T, seenCount: 6 })],
        ["fractions where whole numbers belong, and a negative count", Object.assign({}, ok, { box: 2.6, seenCount: 3.7, lapses: -1 }), Object.assign({}, ok, { box: 3, seenCount: 4, lapses: 0 })],
        ["a negative time, a NaN saved as null, text and infinity", Object.assign({}, ok, { box: 4, due: -5, lastWrong: null, lastRight: "soon", lastSeen: "Infinity" }), Object.assign({}, ok, { box: 4, due: 0, lastWrong: 0, lastRight: 0, lastSeen: 0 })],
        ["a negative box", Object.assign({}, ok, { box: -2 }), Object.assign({}, ok, { box: 0 })],
        ["null instead of a record", null, null],
        ["text instead of a record", "box 3", null],
        ["a record with no box", Object.assign({}, ok), null],
        ["a box saved as null (NaN)", Object.assign({}, ok, { box: null }), null],
        ["a packed array in the browser copy", [3, T, 0, T - DAY, 0, 2, 0], null],
      ];
      const damaged = Object.fromEntries(cases.map((c, k) => [spare[k], c[1]]));
      const nRepaired = cases.filter(c => c[2]).length, nSkipped = cases.length - nRepaired;
      const verdict = (p) => cases.map((c, k) => [c[0], spare[k], c[2], p.items[spare[k]]]).filter(([, , want, got]) => want ? !(got && REC_FIELDS.every(f => got[f] === want[f])) : got !== undefined)
        .map(([label, id, want, got]) => `${label} (${id}): expected ${JSON.stringify(want)}, got ${JSON.stringify(got)}`);

      // the browser copy
      {
        const { page, context } = await newPage(browser, origin, { storage: { [LS_PROGRESS]: Object.assign({}, seed, { items: Object.assign({}, seedItems, damaged) }) } });
        const p = await stored(page);
        const wrong = verdict(p);
        check(`in the browser copy, ${nRepaired} damaged records are repaired and ${nSkipped} left out, and the repaired copy is saved`, !wrong.length, wrong.join("\n"));
        check("…and the sound records are unchanged", seedIds.every(id => recEq(p.items[id], seedItems[id])));
        check("…and the app opens on Today with no script errors", (await page.evaluate("S.screen")) === "home" && !page.__errors, page.__errors);
        await context.close();
      }
      // a backup file
      {
        const { page, context } = await newPage(browser, origin, { storage: { [LS_PROGRESS]: seed } });
        const report = await page.evaluate(b => { S.screen = "data"; render(); document.getElementById("progressText").value = JSON.stringify(b); action("importProgress"); return S.report; }, { v: 2, items: damaged, days: {} });
        const p = await stored(page);
        const wrong = verdict(p);
        check(`loading a backup repairs ${nRepaired} damaged records and leaves out ${nSkipped}`, !wrong.length, wrong.join("\n"));
        check("…and says so", report.includes(`${nRepaired} damaged records in it were repaired`) && report.includes(`${nSkipped} records in it couldn't be read and were skipped`), report);
        check("…and keeps every record that was there", seedIds.every(id => recEq(p.items[id], seedItems[id])));
        const clean = await page.evaluate(b => { S.screen = "data"; render(); document.getElementById("progressText").value = JSON.stringify(b); action("importProgress"); return S.report; }, { v: 2, items: { [spare[0]]: Object.assign({}, ok, { box: 2 }) }, days: {} });
        check("a sound backup says nothing about damage", !/damaged|skipped/.test(clean), clean);
        check("no script errors", !page.__errors, page.__errors);
        await context.close();
      }
      // the cloud's shards: a new device, and a device whose record is older than the cloud's damaged one
      {
        const packedCases = [
          ["a box of 9", [9, T, 0, T - DAY, 0, 3, 0], { box: 7, due: T, lapses: 0, lastSeen: T - DAY, lastWrong: 0, seenCount: 3, lastRight: 0 }],
          ["a negative due time and a fractional lapse count", [2, -1, 1.4, T - DAY, 0, 3, T - DAY], { box: 2, due: 0, lapses: 1, lastSeen: T - DAY, lastWrong: 0, seenCount: 3, lastRight: T - DAY }],
          ["a short array (the missing figures count as 0)", [3, T], { box: 3, due: T, lapses: 0, lastSeen: 0, lastWrong: 0, seenCount: 0, lastRight: 0 }],
          ["a box saved as null (NaN)", [null, T, 0, T - DAY, 0, 3, 0], null],
          ["text instead of a record", "garbage", null],
          ["null instead of a record", null, null],
        ];
        const initial = {};
        const put = (id, packed) => { const s = "progress2/" + shardOf(id); (initial[s] = initial[s] || { items: {} }).items[id] = packed; };
        packedCases.forEach((c, k) => put(spare[k], c[1]));
        const a = seedIds[3]; put(a, [12, T + DAY, 0, T - 60e3, 0, seedItems[a].seenCount + 1, T - 60e3]); // newer than this device's record, and damaged
        const cloud = makeCloud(initial);
        const { page, context } = await newPage(browser, origin, { storage: {}, cloud });
        await settleSync(page);
        const p = await stored(page);
        const wrong = packedCases.map((c, k) => [c[0], spare[k], c[2], p.items[spare[k]]]).filter(([, , want, got]) => want ? !recEq(got, want) : got !== undefined).map(([label, id, want, got]) => `${label} (${id}): expected ${JSON.stringify(want)}, got ${JSON.stringify(got)}`);
        check(`a new device repairs the cloud's damaged records (${packedCases.filter(c => c[2]).length}) and leaves out the unreadable (${packedCases.filter(c => !c[2]).length})`, !wrong.length, wrong.join("\n"));
        const bad = [];
        for (const k of [...cloud.docs.keys()].filter(k => /^progress2\/s\d\d$/.test(k))) for (const [id, x] of Object.entries(cloud.docs.get(k).items || {})) {
          if (!(Array.isArray(x) && x.length === 7 && x.every(n => typeof n === "number" && n >= 0) && Number.isInteger(x[0]) && x[0] <= 7)) bad.push(`${id}: ${JSON.stringify(x)}`);
        }
        check("…and writes the cloud's copy back repaired: no damaged record is left in it", !bad.length, bad.join("\n"));
        await context.close();
        const { page: page2, context: ctx2 } = await newPage(browser, origin, { storage: { [LS_PROGRESS]: seed }, cloud: makeCloud(initial) });
        await settleSync(page2);
        const p2 = await stored(page2);
        check("merging, a newer damaged record from the cloud wins, repaired (box 12 becomes 7)", p2.items[a] && p2.items[a].box === 7 && p2.items[a].lastSeen === T - 60e3, JSON.stringify(p2.items[a]));
        check("no script errors", !page.__errors && !page2.__errors, [page.__errors, page2.__errors]);
        await ctx2.close();
      }
    }

    /* 10. Only what changed is written */
    section("10. Only what changed is written to the cloud");
    {
      const cloud = makeCloud();
      const { page, context } = await newPage(browser, origin, { storage: { [LS_PROGRESS]: seed }, cloud });
      page.on("dialog", d => d.accept());
      await settleSync(page);
      const year = String(new Date().getFullYear());
      const since = async (fn) => { const n = cloud.writes.length; await fn(); await settleSync(page); return cloud.writes.slice(n); };
      const only = (w, names) => w.every(x => names.includes(x.replace(/^progress2\//, "")));
      const cloudRec = id => { const d = cloud.docs.get("progress2/" + shardOf(id)); return d && d.items[id] ? unpackRec(d.items[id]) : null; };

      let w = await since(() => page.waitForTimeout(1000));
      check("once the two copies are in step, nothing more is written (the echo of its own writes isn't written back)", !w.length, w.join(", "));
      const id = seedIds[5];
      w = await since(() => page.evaluate(i => { window.__res = applyResult(i, true, "production", false, "recall"); }, id));
      const p = await stored(page);
      check(`an answer writes only its record's shard, this year's daily log and meta (${w.join(", ")})`, w.includes("progress2/" + shardOf(id)) && only(w, [shardOf(id), "days_" + year, "meta"]));
      check("…and the cloud holds the new record and today's log", recEq(cloudRec(id), p.items[id]) && same((cloud.docs.get("progress2/days_" + year) || { days: {} }).days, Object.fromEntries(Object.entries(p.days).filter(([d]) => d.startsWith(year)))));
      w = await since(() => page.evaluate(i => undoResult(i, window.__res), id));
      check(`an undo writes only the same documents (${w.join(", ")})`, only(w, [shardOf(id), "days_" + year, "meta"]) && recEq(cloudRec(id), seedItems[id]), JSON.stringify(cloudRec(id)));
      w = await since(() => page.evaluate(() => { S.screen = "settings"; render(); const sel = document.querySelector('[data-set="goal"]'); sel.value = sel.options[sel.options.length - 1].value; sel.dispatchEvent(new Event("change")); }));
      const goal = (await stored(page)).settings.goal;
      check(`a setting writes only meta (${w.join(", ")})`, w.length && only(w, ["meta"]) && cloud.docs.get("progress2/meta").settings.goal === goal);
      w = await since(() => page.evaluate(() => { progress.currentUnit = "u03"; saveProgress(); S.screen = "home"; render(); }));
      check(`a new current unit writes only meta (${w.join(", ")})`, w.length && only(w, ["meta"]) && cloud.docs.get("progress2/meta").currentUnit === "u03");

      // Another device writes a shard: one record newer than this device's, one older.
      const byShard = {}; seedIds.forEach(i => (byShard[shardOf(i)] = byShard[shardOf(i)] || []).push(i));
      const [s, [newerId, olderId]] = Object.entries(byShard).find(([, list]) => list.length >= 2);
      const theirs = JSON.parse(JSON.stringify(cloud.docs.get("progress2/" + s)));
      const newerRec = Object.assign({}, seedItems[newerId], { box: 6, lastSeen: T + 1000, seenCount: seedItems[newerId].seenCount + 2 });
      theirs.items[newerId] = packRec(newerRec);
      theirs.items[olderId] = packRec(Object.assign({}, seedItems[olderId], { box: 1, lastSeen: seedItems[olderId].lastSeen - DAY }));
      w = await since(() => page.evaluate(([name, body]) => db.doc(name).set(body), ["progress2/" + s, theirs]));
      const p2 = await stored(page);
      check("another device's newer record arrives", recEq(p2.items[newerId], newerRec), JSON.stringify(p2.items[newerId]));
      check("where this device's record is newer, it is kept and written back to that shard", recEq(p2.items[olderId], seedItems[olderId]) && recEq(cloudRec(olderId), seedItems[olderId]), JSON.stringify(cloudRec(olderId)));
      check(`…writing only that shard (${w.join(", ")})`, only(w, [s]));

      // A change that nothing marked still reaches the cloud when the app is put away.
      const unmarked = pickN(i => i[2] === "grammar" && !seedItems[i[0]], 30)[25];
      const unmarkedRec = { box: 3, due: T + DAY, lapses: 0, lastSeen: T, lastWrong: 0, seenCount: 2, lastRight: T };
      await page.evaluate(([i, r]) => { progress.items[i] = r; Object.defineProperty(document, "hidden", { configurable: true, get: () => true }); document.dispatchEvent(new Event("visibilitychange")); delete document.hidden; }, [unmarked, unmarkedRec]);
      await settleSync(page);
      check("a change made without being marked reaches the cloud when the app is put away (every document compared then)", recEq(cloudRec(unmarked), unmarkedRec), JSON.stringify(cloudRec(unmarked)));

      // A backup and a reset compare every document.
      const fromBackup = pickN(i => i[2] === "grammar" && !seedItems[i[0]], 30)[27], backupRec = { box: 5, due: T + DAY, lapses: 0, lastSeen: T, lastWrong: 0, seenCount: 9, lastRight: T };
      await page.evaluate(b => { S.screen = "data"; render(); document.getElementById("progressText").value = JSON.stringify(b); action("importProgress"); }, { v: 2, items: { [fromBackup]: backupRec }, days: {} });
      await settleSync(page);
      check("a backup's records reach the cloud", recEq(cloudRec(fromBackup), backupRec), JSON.stringify(cloudRec(fromBackup)));
      await page.evaluate(() => { S.screen = "data"; render(); action("reset"); });
      await settleSync(page);
      const left = [...cloud.docs.keys()].filter(k => /^progress2\/s\d\d$/.test(k)).reduce((n, k) => n + Object.keys(cloud.docs.get(k).items || {}).length, 0);
      check("a reset empties the cloud's shards", left === 0 && cloud.docs.get("progress2/meta").resetAt > 0, `${left} records left`);
      check("no script errors", !page.__errors, page.__errors);
      await context.close();
    }

    /* 11. Reports (from 9.19): a flag's reportedAt and the problems the app noticed */
    section("11. Reports leave progress and sync as they were");
    {
      // A flag reported on another device: reportedAt is an optional field on the flag, synced in its flags/<id> document as it is.
      const reported = { id: seedIds[1], unit: "u05", exercise: "Translate", prompt: "a prompt", expected: "an answer", given: "a guess", note: "a note", createdAt: T - 3 * DAY, updatedAt: T - 2 * DAY, version: "9.19", reportedAt: T - 2 * DAY };
      const seed11 = Object.assign({}, seed, { flags: Object.assign({}, seed.flags, { "rep-flag": reported }) });
      const cloud = makeCloud();
      const { page, context } = await newPage(browser, origin, { storage: { [LS_PROGRESS]: seed11 }, cloud });
      await settleSync(page);
      const since = async (fn) => { const n = cloud.writes.length; await fn(); await settleSync(page); return cloud.writes.slice(n); };
      const noEmpty = (days) => Object.fromEntries(Object.entries(days || {}).filter(([, d]) => canon(d) !== canon({ xp: 0, new: 0 }))); // drawing Today starts today's empty entry
      const learning = (p) => canon({ items: p.items, days: noEmpty(p.days), settings: p.settings, synonyms: p.synonyms, currentUnit: p.currentUnit });
      const changed = (p) => { const was = JSON.parse(base), now = JSON.parse(learning(p)); return Object.keys(now).filter(k => canon(now[k]) !== canon(was[k])).join(", "); };
      let p = await stored(page);
      check("a reported flag loads with its reportedAt, as saved", same(p.flags["rep-flag"], reported), JSON.stringify(p.flags["rep-flag"]));
      check("…and reaches the cloud in its flags/ document as it is", same(cloud.docs.get("flags/rep-flag"), reported));
      const base = learning(p);
      // another device reports a flag: its newer copy arrives with reportedAt, and nothing else changes
      const theirs = Object.assign({}, seed.flags[seedIds[0]], { reportedAt: T, updatedAt: T });
      let w = await since(() => page.evaluate(([k, f]) => db.doc("flags/" + k).set(f), [seedIds[0], theirs]));
      p = await stored(page);
      check("another device's report of a flag arrives with its reportedAt", same(p.flags[seedIds[0]], theirs), JSON.stringify(p.flags[seedIds[0]]));
      check(`…changing nothing else and writing nothing back (${w.join(", ") || "nothing"})`, learning(p) === base && w.length === 1 && w[0] === "flags/" + seedIds[0], changed(p));
      // reporting a flag on this device writes that flag's document and nothing else
      await page.evaluate(() => { progress.flags["new-flag"] = { id: "v-fiore", unit: "u02", exercise: "Typed recall", prompt: "flower", expected: "il fiore", given: "la fiore", note: "", createdAt: Date.now(), updatedAt: Date.now(), version: APP_VERSION }; saveProgress(); });
      await settleSync(page);
      const updatedAt = (await stored(page)).updatedAt;
      w = await since(() => page.evaluate(() => markReported(["new-flag"])));
      p = await stored(page);
      check(`reporting a flag writes only that flag's document (${w.join(", ")})`, w.length === 1 && w[0] === "flags/new-flag", w.join(", "));
      check("…which then holds reportedAt, as the browser copy does", cloud.docs.get("flags/new-flag").reportedAt > 0 && cloud.docs.get("flags/new-flag").reportedAt === p.flags["new-flag"].reportedAt);
      check("…and the records, days, settings, accepted answers, current unit and updatedAt are unchanged", learning(p) === base && p.updatedAt === updatedAt, changed(p) + ` updatedAt ${p.updatedAt} was ${updatedAt}`);
      // a backup carries reportedAt, and loading one keeps the newer copy of a flag
      const backup = await page.evaluate(() => JSON.parse(backupText()));
      check("a backup holds a flag's reportedAt", backup.flags["rep-flag"].reportedAt === reported.reportedAt && backup.flags["new-flag"].reportedAt === p.flags["new-flag"].reportedAt);
      const merged = await page.evaluate(([f]) => mergeProgress(progress, { v: 2, items: {}, days: {}, flags: { "rep-flag": Object.assign({}, f, { updatedAt: f.updatedAt - 1, reportedAt: undefined }) } }).flags["rep-flag"], [reported]);
      check("merging an older copy of a flag, without reportedAt (as an older version wrote it), keeps the reported one", same(merged, reported), JSON.stringify(merged));
      // the problems the app noticed: kept on the device in itapp.errors.v1, apart from progress
      const textBefore = await progressRows(page);
      w = await since(() => page.evaluate(() => { for (let n = 0; n < 25; n++) setTimeout(() => { throw new Error("progress test error " + n); }); Promise.reject(new Error("progress test rejection")); }));
      const errs = await stored(page, "itapp.errors.v1");
      check("errors are kept in itapp.errors.v1, the last 20", Array.isArray(errs) && errs.length === 20 && errs.every(e => typeof e.m === "string" && e.t > 0), JSON.stringify(errs).slice(0, 200));
      check("…leaving the browser copy of progress exactly as it was", (await progressRows(page)) === textBefore);
      check(`…writing nothing to the cloud (${w.join(", ") || "nothing"})`, !w.length);
      check("…and appearing neither in progress nor in a backup", await page.evaluate(() => !/progress test (error|rejection)/.test(JSON.stringify(progress) + backupText()) && !("errors" in progress)));
      await page.evaluate(() => { S.screen = "data"; render(); action("clearErrors"); });
      check("clearing them removes only itapp.errors.v1", (await stored(page, "itapp.errors.v1")) === null && (await progressRows(page)) === textBefore);
      await context.close();
    }

    /* 12. The Verb sprint (from 9.32): side practice, which never touches progress */
    section("12. A Verb sprint leaves progress, the daily log, the streak and sync as they were");
    {
      const cloud = makeCloud();
      const { page, context } = await newPage(browser, origin, { storage: { [LS_PROGRESS]: seed }, cloud });
      await settleSync(page);
      const since = async (fn) => { const n = cloud.writes.length; await fn(); await settleSync(page); return cloud.writes.slice(n); };
      const mem = () => page.evaluate(() => JSON.stringify(progress));
      const rowsBefore = await progressRows(page), memBefore = await mem(), docsBefore = canon([...cloud.docs.entries()].sort());
      const look = () => page.evaluate(() => ({ streak: streak(), days: JSON.stringify(progress.days), today: dayKey(Date.now()) in progress.days }));
      const before = await look();
      const w = await since(async () => {
        await page.evaluate(() => { window.__t = 0; sprintClock.now = () => window.__t; S.screen = "sprint"; render(); });
        await page.click('[data-act="spStart"]');
        for (const how of ["right", "wrong", "right", "right", "wrong"]) { // through the screen, by typing, as a learner would
          const form = await page.evaluate(() => vgAcc(SP.cur.i, SP.cur.p)[0]); // an accepted answer, as a learner types it (sono stato for the table's sono stato/a)
          await page.fill("#spAnswer", how === "right" ? form : "zzz"); await page.press("#spAnswer", "Enter");
          if (how === "wrong") await page.click('[data-act="spNext"]');
        }
        await page.evaluate(() => { window.__t = 61000; spTick(); });
      });
      const sp = await page.evaluate(() => ({ phase: SP && SP.phase, right: SP && SP.right, answered: SP && SP.answered }));
      check("a sprint is played through the screen to its end (3 right of 5)", sp.phase === "done" && sp.right === 3 && sp.answered === 5, JSON.stringify(sp));
      check("…leaving the browser copy of progress exactly as it was", (await progressRows(page)) === rowsBefore);
      check("…and progress in memory too: no record, no setting, no day of the log changed", (await mem()) === memBefore);
      const after = await look();
      check("…the same streak, and the daily log exactly as it was (today's entry as drawing Today left it, with no XP)", after.streak === before.streak && after.days === before.days, JSON.stringify({ before, after }).slice(0, 400));
      check(`…writing nothing to the cloud (${w.join(", ") || "nothing"})`, !w.length && canon([...cloud.docs.entries()].sort()) === docsBefore);
      const kept = { best: await stored(page, "itapp.sprint.v1"), miss: await stored(page, "itapp.vgmiss.v1") };
      check("…keeping only its best (itapp.sprint.v1) and the forms missed (itapp.vgmiss.v1), on this device", kept.best && kept.best[60] === 3 && Array.isArray(kept.miss) && kept.miss.length === 2, JSON.stringify(kept));
      check("…neither of which is in progress, a backup or the cloud", await page.evaluate(() => !/sprint|vgmiss/.test(JSON.stringify(progress) + backupText())) && ![...cloud.docs.keys()].some(k => /sprint|vgmiss/.test(k)) && !/zzz/.test(JSON.stringify([...cloud.docs.values()])));
      // Practise these: an ordinary Verbs session, which counts
      const missed = await page.evaluate(() => uniqueByPid(SP.misses.map(m => m.c.i.id)));
      const w2 = await since(async () => {
        await page.click('[data-act="spPractise"]');
        await page.evaluate(() => { for (let n = 0; S.screen === "session" && n < 50; n++) { if (!S.feedback) finishAnswer(true, "", ""); continueSession(); } });
      });
      const counted = await page.evaluate((ids) => ({ seen: ids.every(id => rec(id).lastSeen > Date.now() - 60000), today: (progress.days[dayKey(Date.now())] || {}).xp || 0 }), missed);
      check("Practise these starts an ordinary Verbs session of the verb tenses missed, which counts: their records and today's XP change", counted.seen && counted.today > 0, JSON.stringify(counted));
      check(`…and reaches the cloud as any session does (${w2.length} documents written)`, w2.some(k => /^progress2\/s\d\d$/.test(k)) && w2.includes("progress2/meta"), w2.join(", "));
      check("no script errors", !page.__errors, page.__errors);
      await context.close();
    }
  } catch (e) {
    results.stopped(e);
  } finally {
    await browser.close();
    server.close();
  }
  results.summary();
})();
