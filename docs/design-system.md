# Ripasso Italiano: design system and restyle brief

**For:** the Claude Code session that restyles `index.html`.
**Status:** decided by Grant, October 2026. Everything here has been reviewed on mockups; build it as written. Where this brief leaves something open, choose what fits the system and say so in your summary.

This brief turns the app from "Italian practice" (serif and blue, one long column of buttons) into **ripasso**: bright, card-based, Italian green with a red accent, in light and dark themes designed as a pair. The look changes; what the app does stays exactly the same.

Everything the brief refers to is in `docs/design/`:

| Folder | What it holds |
|---|---|
| `docs/design/mockups/` | Static mockups of each screen, light and dark (open them in a browser; they use the bundled fonts and work offline). |
| `docs/design/logo/` | The logo as SVG (icon, Android maskable icon, one-colour versions, wordmark lockups) and PNG renders in `png/`. |
| `docs/design/fonts/` | The two typefaces, already cut down to the characters Italian needs (75 KB together), with their open-font licences. |

---

## 1. Ground rules (read before anything else)

`CLAUDE.md` still governs this work in full. In particular:

1. **Restyle only.** Do not change content, exercise logic, scoring, spaced repetition or any storage format. Saved progress, both the browser copy and the synced copy, must come through untouched. `node tools/test-progress.js` must pass and `node tools/check-content.js` must report no problems.
2. **Keep every interaction hook.** The app's wiring (`wire()`) and the progress test click on the existing attributes: `data-go`, `data-start`, `data-act`, `data-opt`, `data-set`, `data-ref`, `data-reftab`, `data-lsec`, `data-unit`, `data-setunit`, `data-unflag`, `data-removepack` and the rest. Keep them on the new elements with the same values. New screens and controls get new hooks of the same kind.
3. **One self-contained file, no outside loads.** Do not link Google Fonts. Embed the fonts from `docs/design/fonts/` as base64 `@font-face` rules (section 4). Icons are inline SVG. The favicon and touch icon are data URIs.
4. **Nothing becomes unreachable.** Every screen and setting that exists today must still be reachable after the restyle; section 8 says where each one moves.
5. **British English** in all interface text, as now. Note: *practise* is the verb (a button: "Practise"), *practice* the noun (a tab or heading: "Practice").
6. **Version:** this is the biggest visible change since launch, so bump `APP_VERSION` to the next whole number (currently 7.6, so **8.0**) unless Grant says otherwise.

---

## 2. Name

- **Official name: "Ripasso Italiano".** Use it where a formal name is needed: the About row, credits, the repo README, any listing.
- **Short form, used in the app:** the wordmark is lowercase **"ripasso"** (logo only). In ordinary text and labels the name is **"Ripasso"**: the page `<title>`, `apple-mobile-web-app-title`, and any sentence that names the app.
- *Ripasso* means going back over your material (it is also a Valpolicella wine style).
- Replace "Italian practice" in the `<title>` and the old Home heading. Leave content and progress keys alone: the `itapp.*` keys keep their names.

---

## 3. Logo and icons

**The mark, "Due passi":** two slanted strokes on a rounded green tile, the first white and the second red. It reads as accent marks, or as "a second pass" over your material. No mascot.

| | Value |
|---|---|
| Tile | `#0F6B4B`, 100 × 100 with corner radius 23 |
| First stroke | `#FFFFFF`, from (31, 32) to (45, 68) |
| Second stroke | `#EF4B55`, from (55, 32) to (69, 68) |
| Strokes | 13 wide, round ends |
| One-colour version | solid ink tile with the strokes cut out |

The official Italian flag colours were tried and rejected: flag red on flag green is only 1.3:1 in brightness and the two merge for red–green colour-blind people. Do not "correct" the colours to the flag.

**Files** (all in `docs/design/logo/`):

| File | Use |
|---|---|
| `ripasso-icon.svg` | The icon. Source for the favicon and the Home header mark. |
| `ripasso-icon-maskable.svg` | Android adaptive icon: full-bleed square, mark inside the safe zone. |
| `ripasso-icon-mono-dark.svg`, `ripasso-icon-mono-white.svg` | One-colour icon for light and dark backgrounds. |
| `ripasso-wordmark-on-light.svg`, `-on-dark.svg` | Icon + "ripasso" (lettering already outlined). |
| `ripasso-italiano-lockup-on-light.svg`, `-on-dark.svg` | Icon + "ripasso" + spaced "ITALIANO": the official lockup. |
| `png/ripasso-icon-{16,32,48,192,512,1024}.png`, `png/ripasso-icon-maskable-{192,512}.png`, `png/apple-touch-icon-180.png` | Bitmap icons for anywhere SVG isn't accepted (e.g. a future offline copy's manifest). |

**In `index.html`:**
- `<link rel="icon" type="image/svg+xml" href="data:image/svg+xml,…">` built from `ripasso-icon.svg` (URL-encode it; it is under 1 KB).
- `<link rel="apple-touch-icon" href="data:image/png;base64,…">` from `png/apple-touch-icon-180.png` (2.3 KB).
- `<meta name="theme-color">` twice, with `media="(prefers-color-scheme: light)"` `#F3F6F4` and `media="(prefers-color-scheme: dark)"` `#0E1512`.
- `<title>Ripasso</title>` and `<meta name="apple-mobile-web-app-title" content="Ripasso">`.
- The Home header shows the icon (32 px) and the word "ripasso" set in live text: Bricolage Grotesque Bold 24 px, letter-spacing −0.5 px. Use inline SVG for the icon; don't embed the wordmark SVG.

---

## 4. Typography

Two typefaces, both under the SIL Open Font Licence (licences are in `docs/design/fonts/`; mention them in the About screen's credits):

| Role | Face | File (embed as base64 woff2) |
|---|---|---|
| Display: screen titles, unit names, exercise prompts, big numbers, the wordmark | **Bricolage Grotesque**, weights 500–700 | `bricolage-grotesque-500-700.woff2` (33 KB) |
| Everything else | **DM Sans**, weights 400–700 | `dm-sans-400-700.woff2` (22 KB) |
| Italian words inside running text | **DM Sans Italic**, 400–500 | `dm-sans-italic-400-500.woff2` (21 KB) |

The files are variable fonts already cut to Latin plus Latin-1, curly quotes, dashes, arrows, € and the non-breaking hyphen the app uses for endings like ‑iamo. One `@font-face` per file:

```css
@font-face { font-family: "Bricolage Grotesque"; src: url(data:font/woff2;base64,…) format("woff2"); font-weight: 500 700; font-style: normal; font-display: swap; }
@font-face { font-family: "DM Sans"; src: url(data:font/woff2;base64,…) format("woff2"); font-weight: 400 700; font-style: normal; font-display: swap; }
@font-face { font-family: "DM Sans"; src: url(data:font/woff2;base64,…) format("woff2"); font-weight: 400 500; font-style: italic; font-display: swap; }
```

`base64 -w0 docs/design/fonts/<file>` produces the data. Fallback stacks: `--display: "Bricolage Grotesque", system-ui, sans-serif;` and `--sans: "DM Sans", system-ui, -apple-system, "Segoe UI", sans-serif;`.

**The serif goes.** Today Italian text is set in a serif (`var(--serif)`). In the new system:
- Exercise prompts (`.prompt`) use Bricolage Grotesque 500, 30 px, line-height 1.25.
- Italian words in lists and tables (`.it`, `.lit`, `.conjtable`, the word bank; `.flipback`, the flip card's back, until 9.34) use DM Sans 500, so they still stand apart from the English beside them.
- Italian words in running lesson text (`.itw`) use DM Sans italic.

| Style | Font | Size / line-height | Used for |
|---|---|---|---|
| Title | Bricolage 700 | 28 / 1.15 | Screen titles (Units, You) |
| Title S | Bricolage 700 | 24 / 1.15 | Unit screen title, lesson section headings |
| Hero | Bricolage 700 | 26 / 1.1 | Unit name on the Continue card |
| Prompt | Bricolage 500 | 30 / 1.25 | Exercise prompt |
| Big number | Bricolage 700 | 24 / 1.1 | Stats figures |
| Body | DM Sans 400 | 16 / 1.6 | Lesson text, explanations |
| Label | DM Sans 600 | 16 / 1.3 | Card and row titles |
| Small | DM Sans 400 | 13–14 / 1.4 | Secondary lines, values |
| Eyebrow | DM Sans 600 | 13 / 1.3 | Section labels, chips |
| Tab label | DM Sans 400 (600 when active) | 12 | Tab bar |

Input fields stay at 16 px or larger (iPhones zoom in below that). The typed-answer field is 22 px.

---

## 5. Colour

All colours are CSS custom properties on `:root`, redefined for dark. Keep the existing switching mechanism, and add the setting described in 8.8:

```css
:root { /* light */ }
@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) { /* dark */ } }
:root[data-theme="dark"] { /* dark */ }
```

Keeping the old token names where they still fit saves churn; new tokens are marked *new*.

| Token | Light | Dark | Use |
|---|---|---|---|
| `--bg` | `#F3F6F4` | `#0E1512` | Page background |
| `--card` *new* | `#FFFFFF` | `#17211D` | Cards, rows, tiles, inputs |
| `--field` | `#FFFFFF` | `#17211D` | Inputs (same as card) |
| `--fg` | `#10201A` | `#E9F0EC` | Text |
| `--muted` | `#55655D` | `#9DB0A7` | Secondary text, inactive tabs |
| `--line` | `#E1E8E4` | `#2A3A33` | Dividers inside cards, table rules |
| `--track` *new* | `#D9E3DE` | `#24302B` | Empty part of progress bars and rings |
| `--tint` *new* | `#E1EFE8` | `#22312B` | Unit badges, chips, secondary buttons, icon wells |
| `--seg` *new* | `#E4EBE7` | `#17211D` (on bg) / `#0E1512` (inside a card) | Segmented-control track |
| `--seg-on` *new* | `#FFFFFF` | `#2A3A33` | Selected segment (green text on it in light, `--fg` in dark) |
| `--accent` | `#0F6B4B` | `#5FD3A2` | Brand green: icons, active tab, links, rings, selected chip |
| `--accent-fg` | `#FFFFFF` | `#0E1512` | Text on `--accent` |
| `--hero` *new* | `#0F6B4B` | `#127A55` | Continue card and primary buttons (white text on both) |
| `--hero-btn-fg` *new* | `#0F6B4B` | `#0E5A40` | Text on the white "Continue" pill inside the hero card |
| `--hero-chip` *9.27* | `rgba(255, 255, 255, .16)` | `rgba(255, 255, 255, .08)` | The unit chip on the hero card: fainter in dark, where the hero is lighter, so its white 13 px text keeps 4.5:1 |
| `--nav-bg` *new* | `#FFFFFF` | `#131C18` | Tab bar (top border `--line` in light, `#24302B` in dark) |
| `--bad` | `#C62B36` | `#F0616B` | Red accent: streak flame, Mistakes icon, wrong-answer border, wrong button |
| `--bad-fg` *new* | `#FFFFFF` | `#1F0B0D` | Text on a `--bad` button |
| `--bad-bg` | `#FDECEE` | `#2E1418` | Wrong-answer panel |
| `--bad-title` *new* | `#9E1F2A` | `#FF9AA2` | "Not quite" heading |
| `--ok` | `#0F6B4B` | `#5FD3A2` | Right-answer icon and border |
| `--ok-bg` | `#E3F1EA` | `#12291F` | Right-answer panel |
| `--ok-title` *new* | `#0A5A3E` | `#7FE0B4` | "Correct" heading |
| `--panel-text` *new* | `#3B4A43` | `#C9D6CF` (on ok) / `#D9C9CB` (on bad) | Explanation text inside feedback panels |
| `--note-bg` | `#E1EFE8` | `#183229` | Lesson tip boxes (`.ltip`), notes |
| `--note-title` *new* | `#0A4F37` | `#5FD3A2` | Tip-box heading |
| `--placeholder` *new* | `#46816A` | `#52987B` | "Your answer" inside the empty answer box (a faded green; from 8.3) |
| `--vm1` … `--vm5` *9.32* | `#E2EDE9` `#BCD6CD` `#8CB8A9` `#277A5D` `#0F6B4B` | `#233D32` `#2B5342` `#346852` `#4BA17D` `#5FD3A2` | The Verb map's cells, box 1 to box 5 and up: the accent mixed into the card at rising strength (light 12, 28, 48, 90, 100%; dark 16, 28, 40, 72, 100%) |
| `--vm-lo`, `--vm-hi` *9.32* | `#10201A`, `#FFFFFF` | `#E9F0EC`, `#0E1512` | The box number on cells 1–3 (`--vm-lo`) and the number or ✓ on 4–5 (`--vm-hi`): each at least 5.2:1 on its fill |

Every text pairing above was checked: all are at least 4.5:1, most well over 6:1. Keep it that way for anything you add.

**Red is for mistakes and the streak only.** Don't use it for decoration or to mean "important". Tips and notes are green.

---

## 6. Shape, space and motion

- **Radii:** hero card 22 px, cards and tiles 18 px, list-row cards 18 px, inputs 14 px, buttons 14–16 px, inner cells and badges 12 px, chips and pills fully round (999 px). The feedback panel's top corners are 26 px.
- **Spacing:** screen side padding 20 px; 16 px between blocks on a screen, 12 px between tiles, 10 px between list cards, 14–16 px padding inside cards.
- **Width:** content column `max-width: 560px`, centred, as now; the tab bar spans the window, with its items centred within the same 560 px.
- **No shadows and no gradients.** Cards sit on the background by colour alone. Borders only on inputs, the open unit card on Units (2 px `--accent`) and answer states.
- **Tap targets:** at least 44 × 44 px everywhere, including the accent keys, chips and the Quit button.
- **Motion:** only purposeful and small: the feedback panel slides up (about 180 ms), pressed buttons dim slightly. Wrap all of it in `@media (prefers-reduced-motion: no-preference)`. No mascots, confetti, sound effects or decorative animation (the spec's "no decoration" principle still holds). Italian read aloud (7, Speakers) is content, not decoration: it plays only when a speaker is tapped.
- **Icons:** inline stroke SVG, 24-unit viewBox, stroke 1.8, round caps and joins, `currentColor`. Copy the exact paths from the mockups (Today, Units, Rules, Look up, You, Review, Verbs, Flashcards, Mistakes, the flame, settings rows). No emoji. Icon-only buttons get an `aria-label`. From 9.32, `grid` (nine small rounded squares) marks the Verb map and `timer` the Verb sprint.

---

## 7. Components

Each one appears in the mockups; match them.

**Tab bar.** Fixed to the bottom, five items: **Today · Units · Rules · Look up · You**, each an icon (22 px) over a 12 px label. The active item is `--accent` and semibold, with `aria-current="page"`; the others are `--muted`. Padding respects `env(safe-area-inset-bottom)`. Give the page enough bottom padding that nothing hides behind it. Hidden during a practice session and on the session summary.

**Screen header.** Title (Title style) on the left. Sub-screens get a back arrow (44 × 44, `aria-label="Back to …"`) before the title, plus a small eyebrow line above it where the mockups show one ("Unit 5").

**Cards.** `--card` background, 18 px radius, no border. A tappable card is a real `<button>` or `<a>`, with `all: unset`-style resets in CSS and a visible `:focus-visible` outline (2 px `--accent`).

**Continue (hero) card.** `--hero` background, white text, 22 px radius, 22 px padding. From top to bottom:
- a chip ("Unit 5", white at 16% opacity) with "64% learned" on the right;
- the unit name (Hero style);
- a 6 px progress bar, white on white at 22%;
- "5 new · 7 to review" on the left, a white pill button "Continue" on the right (`--hero-btn-fg` text).

**Tiles.** A 2 × 2 grid. Each tile has an icon (22 px, `--accent`; Mistakes uses `--bad`), a label and a muted count line. A tile with nothing to do is shown at 55% opacity and is `disabled`, as now.

**List-row card** (Units). A 42 px badge (12 px radius) holding the unit number, then the title, a muted one-line description and a 4 px progress bar, with the percentage or status on the right. Badge states:
- learned: `--accent` fill, white number (dark theme: `--accent` fill, `--bg` number), with a ✓ "Learned" label;
- in progress: `--tint` fill, `--accent` number;
- not started: `--seg` fill, `--muted` number, with "Not started".

The open unit card (the current unit's, or the one just tapped) has a 2 px `--accent` border and two buttons: **Practise** (`--hero`) and **Read lesson** (`--tint` with `--accent` text, book icon).

**Segmented control.** A `--seg` track with 4 px padding and 14 px radius; segments 44 px tall with 11 px radius. The selected segment is `--seg-on` with `--accent` text in light and `--fg` in dark. Where it switches views, use `role="tablist"` and `aria-selected`, as the existing Lesson/Glossary tabs do; for filters, `aria-pressed`.

**Chips.** Pills 40–44 px tall, 14 px horizontal padding. Unselected: `--card` with `--fg` text. Selected: `--accent` fill with `--accent-fg` text.

**Progress.** Bars are 4 px (lists), 6 px (cards, overall) or 10 px (session), with a `--track` background, `--accent` fill and round ends. The daily-goal ring is 52 px with a 5 px stroke and the value inside ("18/30").

**Buttons.**
- **Primary:** `--hero` fill, white text, 700 weight, 46–52 px tall, 14–16 px radius.
- **Secondary:** `--tint` fill, `--accent` text.
- **Quiet:** transparent, `--muted` text (Flag this item, Cancel).
- **Danger:** Reset all progress. Quiet style with `--bad` text, and keep the existing confirmation.

**Inputs.** `--field` background, 2 px border in `--line`, 14 px radius, 14–16 px padding. The border turns `--accent` on focus, `--bad` for a wrong answer and `--ok` for a right one. Selects get the same treatment.

**Accent keys** (à è é ì ò ù). A row of six equal tiles, 44 px tall, `--card`, 12 px radius, 18 px text.

**Answer options.** Full-width cards, 52 px or taller. Picked: 2 px `--accent` border. After checking, the right option gets `--ok` border and `--ok-bg` fill with a ✓; a wrong pick gets `--bad` border and `--bad-bg` fill with a ✕. Don't rely on colour alone (see 10).

**Feedback panel.** A sheet attached to the bottom of the session screen (26 px top radius, 22 px padding) that slides up after Check:
- *Wrong:* `--bad-bg` background, a 32 px `--bad` circle with a white ✕, the heading "Not quite" in Bricolage 700 22 px `--bad-title`, then the answer line ("Answer: **parliamo**"), the explanation (`--panel-text`), any table and facts, the actions (Accept my answer, Flag this item), and a full-width **Continue** button (`--bad` fill, `--bad-fg` text).
- *Right:* the same layout in `--ok-bg`, with a `--ok` circle and ✓, the heading "Correct" in `--ok-title`, and a Continue button in `--hero`.
- Keep the current wording (the head text comes from `renderSession`). Split it into heading plus answer line where the code allows: "Not quite. Answer: X" becomes heading "Not quite" with "Answer: X" beneath.
- Long explanations make the panel scroll, never the page behind it.
- **Read the rule** (from 9.6): after a wrong answer, and on a new item's first exercise, when the item is linked to a lesson section, a full-width row above the actions: a `--card` fill on the panel, 14 px radius, 44 px or taller, the `book` icon and "Read the rule: **N · heading**" in `--accent` (`.fb-rule`, `data-act="rule"`). It opens the rule sheet below.
- **Wrong options that teach** (from 9.7), as explanation lines (`.why`, `--panel-text`, the words that matter in `--fg` bold): after a word order exercise with a near-miss among its extra words, "**You chose sei:** sei is the tu form; the subject is io (sono)" when it was used, "**Near miss:** …" when it wasn't (shown with the other explanations); and, from the second time two words are mixed up, a line straight after "You typed" (or the answer line), "You've mixed up **casa** and **cosa** 2 times" (`.why.mixed`).
- **The meaning** (from 9.16): after every answer, right or wrong, where the exercise showed Italian without its English, one line straight after the answer line and "You typed" (on a right answer with no answer line, straight under the heading) in the explanation style (`.mean`, `--panel-text` 15 px), the Italian in `--fg` bold before a colon: "**sognare:** to dream", "**stanco:** tired · **scuola:** school", "**In English:** I'm buying it.", "**Luca:** “Hi! What's your name?”". It is shown whatever the explanations setting, and never in the prompt.
- **Reports** (from 9.19), in the actions row: after Save flag, "Flagged." in `--panel-text` and a **Report it** button (`data-act="reportFlag"`, the panel's `--card` button, 44 px), which becomes "Flagged and reported." once sent; after Accept my answer, **Suggest it for everyone** (`data-act="suggest"`, the same style) before Flag this item. Each opens the report sheet below over the session, which stays exactly as it was.
- **A verb's sentence** (from 9.20): after every Verbs exercise, right or wrong, when the tense has an example sentence, the same full-width card as a flashcard's sentence (below), in the same place: the sentence with the verb form in bold, its English in `--muted`, and the round speaker. After Verb in a sentence and Which tense fits? it is the completed sentence, and the panel's own speaker reads it too. The sentence is chosen once per exercise shown (the exercise's person where there is one), so redraws keep it.
- **A flashcard's sentence** (from 9.7): after every card answered, right or wrong, when a grammar unit has a sentence with the card's word, a full-width card above Read the rule and the actions (`.fb-ctx`): `--card` fill, 14 px radius, the Italian sentence in the Italian face (DM Sans 500, 16 px, `--fg`) with the card's word in bold, its English beneath in `--muted` 14.5 px, and a round 44 px speaker (`.say.solo`, `--tint`) at the right that reads the sentence. The sentence is chosen once per card shown, so redraws keep it.

**Rule sheet** (from 9.6, `.rulesheet` in `#ruleBg`). The lesson section an item is linked to, over the practice session, which stays exactly as it was underneath. It uses the leave-session sheet's frame (a `--card` sheet at the bottom of a dimmed screen, at most 480 px wide) with no padding of its own and three parts: a head (the unit's eyebrow and title, "Unit 5 · Verb tenses…", then the section number in `--muted` and its heading in Title S), the section's blocks drawn by the lesson's own renderer in the Body style, scrolling inside the sheet (never the page, never sideways), and a foot with a full-width primary **Close**, the head and foot set off by `--line` rules; at most 88% of the screen's height. The focus moves into it and the session behind can't be reached (`inert`) until it closes: Close, a tap beside it, Escape and the back button each close it and put the focus back on Read the rule. A link to another section opens that section in the same sheet; a link to a whole unit is plain text there, as following it would leave the session. Speakers work as in the lesson.

**Report sheet** (from 9.19, `.reportsheet` in `#reportBg`). How a report leaves the app, over whatever screen is open (a session, Your data), in the leave-session sheet's frame (a `--card` sheet at the bottom of a dimmed screen, at most 480 px wide, at most 88% of the screen's height, scrolling inside). Top to bottom: the heading (Label style: "Report this item", "Report 3 items", "Suggest this answer", "Report an app problem"); one paragraph in Small `--fg` saying that Open GitHub makes it a public page anyone can read and needs a GitHub account (without one, use Copy), what the report holds, and that it holds nothing about the person or their progress (with no repository in `REPORT_TO`, what Email or Copy does instead); when the report is too long for a link, a muted line saying it will be copied first, to paste in; **See the report** (a `details` whose 44 px summary is in `--accent` 600), opening the report itself in a `--note-bg` box in the monospace face at 13 px, scrolling within 38% of the screen's height; after a tap, a status line (Small, 500) saying what happened ("GitHub has opened with the report filled in…", "Copied…", "This view can't open links, so the report has been copied…"); where copying isn't allowed, the report in a read-only box, selected and focused, to copy by hand; then a row of buttons, **Open GitHub** primary ("Copy and open GitHub" when too long), **Email** where `REPORT_TO` has an address, and **Copy** secondary (primary when it is the only one), and a quiet **Close** under them. The focus moves into it and the screen behind can't be reached (`inert`) until it closes: Close, a tap beside it, Escape and the back button each close it and put the focus back on the button that opened it. A link never opens without a tap, and nothing is sent automatically.

**Settings rows** (You screen). These sit in a card with dividers. Each row: a 36 px `--tint` icon well with a 20 px `--accent` icon, the label (16 px 500), the value (`--muted`, right-aligned), then a chevron. 56 px minimum height.

**Speakers (read aloud, from 8.2).** A speaker icon (the `speaker` icon: a speaker and two sound waves, drawn in the icon style above) beside Italian text reads it in the device's own Italian voice (the browser's speech synthesis) when tapped; nothing plays by itself and nothing is downloaded. While it reads, the icon becomes a small stop square, and a second tap stops it; moving to another screen or the next exercise stops it too.
- *Inline* (`.say`): in lessons, the glossary, Look up, verb tables, the summary and the tip card. A 44 × 44 px button with a 20 px `--accent` icon, sitting after the text, with negative margins so it takes no more room than a word. The icon is a CSS mask rather than inline SVG, so the Verbs section's thousands of tables stay light.
- *Round* (`.say.solo`): a 44 px `--tint` circle with a 22 px icon, at the top right of the prompt card (and, until 9.34, of a flip card's back), and at the right of the answer panel's heading (on `--card` there).
- *Where:* every lesson example, each dialogue line (plus **Listen to the dialogue**, which reads the lines in turn and shows **Stop** meanwhile), the right half of each "wrong → right" pair (never the wrong one), every glossary and Look up entry with Italian, every conjugation table (read one person at a time, *io parlo*, *tu parli*…; commands bare), the session summary's missed items and the "Lo sapevi?" card.
- *In a practice session* a prompt gets a speaker only when it already shows Italian, and the speaker reads only that, so it never gives the answer away (from 9.71 Where does it go? and Add it have one only where the sentence is good Italian without its word, so that no mistake is read out in a good voice; the one exception is **Listen and type**, from 8.6, whose whole prompt is the sound: a 64 px round Play speaker and a **Slow** pill that plays it at the slow rate, never shown with the Italian, never built when there is no Italian voice or Read aloud is Off, and with a quiet **Can't listen now** under Check); the answer panel's speaker reads the Italian answer (the whole sentence for a fill-in-the-blank, the whole table for a verb table). Rule questions get none, as their answers are often English. Tapping a speaker never moves the focus, so the keyboard stays up and Enter still checks.
- *Setting:* You › Settings › **Read aloud: Off · Normal · Slow** (8.8). Where the browser can't speak (the Android WebView inside some apps) no speakers are drawn; where the device has no Italian voice they are hidden, and the You row says why.

**Lesson tip box** (`.ltip`). `--note-bg` background, 14 px radius, an info icon, the heading in `--note-title` and the text in `--fg`. No left-border stripe.

**Tables** (lessons, glossary, conjugations). No outer border; 1 px `--line` rules between rows; header row in `--muted` 13 px 600 (or `--accent` for column heads naming a verb, as in the lesson mockup); 8 px cell padding. Wide tables keep their `overflow-x: auto` wrapper.

**Verb map cells** (from 9.32, `.vc`, one `span` each, no SVG). A 24 × 24 px square, 6 px radius, one per tense of the ladder, in its order, side by side with 2 px gaps; a cell is never tapped on its own (the row it is in is). Five states, each told by shape and words as well as colour:
- *locked* (and a tense *held back* by Settings' cap): a 1 px dashed `--muted` outline, empty;
- *new*, able to open: a 1.5 px `--accent` outline with a 6 px `--accent` dot in the middle;
- *box 1–4*: fills of rising strength (`--vm1` … `--vm4`) with the box number (12 px, 700, tabular), boxes 1–3 with a 1.5 px `--accent` edge so the lightest still shows on the card;
- *learned* (box 5 and up): solid `--vm5` with a ✓;
- *due now*, on any started cell: a 7 px dot on its top right corner, `--fg`, ringed 2 px in the card colour so it shows on every fill;
- a tense the verb doesn't have: an empty square with nothing in it.

Where they stand for a verb (a Verb map row, a closed row of the Verbs reference), the cells are `aria-hidden` and the row says the same in words for a screen reader. A key above the Verb map's grid shows each state beside its name.

**Irregular forms** (from 9.31), in every Verbs section table (the New verb and New tense card, the answer panel, the Verbs reference and Look up): each form the regular pattern doesn't give has a dotted 2 px underline in `--accent`, 3 px below the text (`u.irr`), and a visually hidden "(irregular)" for a screen reader, which the table's speaker never reads; in the *passato prossimo* only the participle is underlined, never the auxiliary. Under the first table with marks (in the reference, the first in each opened row) a one-line legend in Small `--muted` (`.vkey`, 13 px): "Underlined: breaks the pattern.", the word "Underlined" itself underlined as the key. A verb irregular throughout (essere, avere, the verbs with built-in pronouns, and any verb nine of whose forms in ten would be underlined: fare, rifare, bere) has no underlining; the same line says "essere is irregular throughout, so its forms aren't underlined one by one." The colour is never the only signal: the underline is a shape, and the legend names it.

---

## 8. Screens

The current screens are `S.screen` values drawn by the `render*` functions. Here is where each one goes.

### 8.1 Navigation model

| Tab | Screens | Notes |
|---|---|---|
| **Today** | `home` | |
| **Units** | `units`, `reference` (a unit's Lesson / Glossary), `vmap` (the Verb map, 9.32), `sprint` (the Verb sprint, 9.32) | The unit screen, the Verb map and the sprint's first screen show Units as the active tab; a sprint under way, and its end, show no tab bar. |
| **Rules** | `rules`, and the Course review page (`reference` with `S.refUnit = "review"`, 9.59) | The Course review page, and a lesson opened from it, show Rules as the active tab. |
| **Look up** | `lookup` | |
| **You** | **new** `you`, then `stats`, `settings`, `data` as sub-screens with a back arrow to You | Replaces the old Stats / Settings / Data buttons on Home. |

`session` and `summary` show no tab bar. Back buttons that today say "Home" become a back arrow to the screen's parent (Units for a unit screen, You for Stats, Settings and Data, Rules for the Course review page). A lesson opened by a link from the Course review page goes back to the page ("Back to Course review"), at the place the link was tapped. Keep the existing scroll-position memory in `render()`; where the phone's back button is handled the browser's own is switched off (`history.scrollRestoration`, from 9.59), so going back by it returns to the place left too. In a session the phone's back button first closes the rule sheet if it is open (from 9.6), then asks before leaving.

### 8.2 Today (`renderHome`), see `mockups/home-*.html`

- **Header row:** logo icon (32 px) and "ripasso" on the left. On the right, the streak pill (`--card`, flame icon in `--bad`, `streak()`) and the daily-goal ring (`today().xp` of `progress.settings.goal`).
  - No "Ciao" greeting and no "Today" title: Grant chose to leave them off.
  - The moon button is gone; the theme setting lives in You (8.8).
  - The current "Streak · Today · New today · New cards" line is dropped from Home. Those figures belong to Stats.
- **Sync:** the sync label moves to You › Your data. Keep a small notice line under the header only when sync is in error ("Sync error, saved locally"), so a problem is never silent.
- **Flash message** (`S.flash`): shown as a card just below the header.
- **Notice card** (`noticeHtml()`): at most one, under the header, the most urgent first: saved progress couldn't be opened (from 9.26, with **Try again**); progress couldn't be saved; the storage's other notices (from 9.26, all with the `info` icon and the id `n-store`: **Saved progress wasn't found**, with **Open Your data**; **Progress saved by an older version**, with a primary **Merge it in** and **Later**; **Saving the older way**, where the device's database isn't available, with **Got it**, which puts it away for the visit); a new version is ready (installed copy); the first-run welcome and the backup reminder (installed copy only); then **What's new** (from v9.1, in every copy): after the version changes, "What's new in 9.1" with a sparkle icon (`sparkle`, in the same stroke style as the others), the version's `CHANGES` and a **Got it** button (`data-act="newSeen"`). Got it is remembered per device in `itapp.seen.v1`, never in `progress`; a device with no progress yet starts with the current version seen, so a first visit gets no card.
- **Continue card:**
  - It shows the current unit: the grammar unit practised last. Practise on any grammar unit (from Units, the unit screen or Rules) makes that unit the current one, so Today follows whatever Grant is working on. Vocab packs and the Verbs don't change it (from v8.4).
  - When a session uses up the current unit's last new items, the card moves on to the next unit with new items, as it always has. Continue on a unit with no new items left does the same at the end of the session. Choosing to practise a finished unit from Units keeps it on Today until then.
  - The chip shows the unit's number. Grammar units are numbered by their position among the grammar units, the same numbers the new Units screen shows on its badges.
  - Then the title, `unitStats().pct` learned, new and due counts for the unit, and the **Continue** pill (`data-start="continue"`).
  - When the unit is finished, keep today's wording: "nothing due, extra practice".
- **Tiles, 2 × 2:**
  - **Review:** `data-start="review"`, count = due.
  - **Verbs:** `data-start="verbs"`, "N due · N new".
  - **Flashcards:** `data-start="flashcards"`, "N due · N new".
  - **Mistakes:** `data-start="mistakes"`, "N to fix", red icon.
  - Keep each tile's current disabled conditions. The longer explanatory lines move to Stats or simply go; the tile shows the short count.
- **Wild card:** a full-width card, `data-start="wild"`, subtitle "A mix from the units you've begun" (from 9.59, when the session it starts changed: see The Wild card in the content guide). Right chevron.
- **"Lo sapevi?" tip card:** see section 9.

### 8.3 Units (`renderUnits`), see `mockups/units-*.html`

- **Header:** "Units" with "N% of the course learned" and a 6 px overall bar (learned ÷ total over all built-in items).
- **Segmented filter: Grammar · Vocab · Verbs**, with counts.
  - Grammar is every unit that isn't flashcards or verbs mode; Vocab is `mode === "flashcards"`; Verbs is `mode === "verbs"`.
  - Remember the choice for the visit. The default is the segment holding the current unit.
- **One list-row card per unit:**
  - **Showing:** the badge number, title, a one-line description (clamp to one line; the full text is on the unit screen) and the progress bar.
  - **Imported packs:** keep a small "pack …" note.
  - **One card is open at a time** (from v8.4). It has the accent border, "N new · N to review" (for the Verbs, new and due as on Today's Verbs tile), **Practise** (`data-unit`) and **Read lesson** (`data-ref`; "Open unit" where a unit has no lesson). The current unit's card is open when Units opens.
  - **Tapping a closed card** (`data-upick`) opens it in place and closes the other, for any unit: grammar, vocab pack or Verbs. The tapped card stays where it was under the finger, and its buttons are scrolled clear of the tab bar. The choice lasts while Grant stays in Units and its unit screens (so it is still open after Read lesson and back), and goes back to the current unit once he leaves for another tab or a session.
  - **The current unit** says "Current unit" at the start of its muted line, open or closed, so it is easy to find while another card is open.
  - **"Make this my Continue unit"** (`data-setunit`) moves to the unit screen.
  - **The Verbs card** (from 9.32), when open, also has **Verb map** (`data-go="vmap"`, `grid` icon) and **Sprint** (`data-go="sprint"`, `timer` icon), secondary buttons in the same two-column grid under Practise and Open unit. The card stays open while Grant is in the Verb map or the sprint, so it is still open when he comes back.

### 8.4 Unit screen (`renderReference`, `renderVerbReference`), see `mockups/lesson-*.html`

- **Header:**
  - a back arrow to Units, the eyebrow "Unit N" and the unit title;
  - a "64% learned" chip on the right;
  - under it, "Make this my Continue unit" as a quiet button, or "This is your Continue unit" as muted text.
- **Lesson · Glossary:**
  - keep the existing tabs (`data-reftab`, `role="tablist"`) restyled as the segmented control;
  - keep them sticky at the top while scrolling, as now.
- **Section chips:**
  - a horizontally scrolling row of chips, one per lesson section, jumping with the existing `data-lsec`;
  - the chip for the section in view is selected (an IntersectionObserver is fine; no storage);
  - this row replaces the "Contents ↑" jump; keep the contents list at the top of the lesson.
- **Lesson body:**
  - one reading card in Body style;
  - section headings in Title S with the section number in `--muted`;
  - `.lead` slightly larger;
  - tables per section 7;
  - `.ltip` as the green tip box;
  - `.lex` and `.dlg` entries with the Italian in DM Sans 500 and the English muted;
  - `.lfix` "wrong → right" pairs must carry a ✕ and ✓ (or "Not:" and "Say:" labels) as well as red and green;
  - `.xref` links in `--accent`.
- **Glossary tab:** the filter field as an input (section 7), then the existing groups (Verbs, Nouns, …) each in a card. The box tags (`box 3`, `box 5 ✓`) become small `--tint` pills. Typing in the filter redraws only the groups under it, once typing pauses (from 9.3), so the field keeps its cursor and the keyboard stays up. From 9.54 the rows of the card lists (`.gitem`: verbs, patterns, practice sets, grammar points) are laid out only when they come near the screen (`content-visibility: auto`, as the Verbs reference's), each holding about its height until then (`rowHeights`, by kind of item: measure a new kind's and add it). A row's contents are cut off at its edges, so it reaches the card's edges and draws the rule above it as a background, 16 px in. The place in the glossary is kept by the row at the top of the screen (`rowInView`, `backToRow`), not by the scroll position, and from 9.59 a lesson's by its section (`.lsec`), since "Continue reading" above it comes and goes.
- **Practise this unit:** a primary button at the end of both tabs (`data-unit`). After it a lesson has "Next lesson"; from 9.59 the last unit's has **Course review** in its place, the same full-width secondary button.
- **Practise this section (N items)** (from 9.6): a full-width secondary button at the end of each lesson section with items linked to it (`.secgo`, `data-practise="u05#6"`, the unit and the section's index from 0), starting a session of those items. When they are all new and today's new items are used up it is disabled, with a muted line under it saying so.
- **Verbs reference:** the same frame. Each verb is a row (`details.vref`) that opens to its tables; the tables are drawn when the row is opened (from 9.3), and a filter opens, and draws, the rows it leaves. From 9.20 each tense's example sentence sits under its table as a verb sentence card (section 7) on the page colour (`.fb-ctx.vs-in`, `--bg` inside the row's `--card`).
- **The Verbs reference's tools** (from 9.32): under Practise verbs, two secondary buttons side by side (`.vtools`, a grid that keeps both on one row at 360 px): **Verb map** and **Sprint**.
- **Closed rows** (from 9.32): under the verb and its meanings, the Verb map's eight cells (`.vref-c`) in place of the line "presente box 3 · passato prossimo locked · …", which stays as text for a screen reader only (`.vh`), with ", due" after a tense that is due. Rows out of sight are laid out only when they come near (`content-visibility: auto`), so the 4,000 cells cost nothing until then.
- **Sort** (from 9.32): a select under the filter field, labelled "Sort" (Eyebrow), with **By family** (the grouping as before, the default), **Course order**, **A–Z** and **Weakest first** (the lowest average box among the tenses started; none started last). The last three show one list, headed "Verbs, A–Z" and so on, without the family headings and their buttons. Kept for the visit; changing it redraws only the results.
- **Compare** (from 9.32): in an opened row, straight after Practise this verb, a closed `details` "Compare with another verb" (`.vcmp`, its summary 44 px, `--accent` 600). Opened (drawn then): "Often mixed up with *verb*, or sharing a meaning:" and up to six filter chips (`.fchip`, `aria-pressed`): the fixed pairs (sapere / conoscere, uscire / partire, portare / prendere, vedere / guardare, sentire / ascoltare, restare / rimanere, cominciare / iniziare) first, then verbs with an English meaning in common; then "Or find another verb:" and a field (name, meaning or form), its matches as chips beneath. A chip shows the comparison under them: a line "*a* and *b*, tense by tense. **Bold**: where the two differ (an ending, the stem or the auxiliary)." then, per tense, a Label heading and both tables, each headed by its verb in `--accent` 13 px 600, one under the other below 480 px and side by side from 480 px. Bold marks a form the two verbs build differently: another auxiliary or pronoun, another ending after each verb's own stem (*rest-o*, *riman-go*), or a form that leaves its stem (*esco* from *uscire*); two verbs of one pattern show none. Each bold form has a visually hidden "(differs)", which the table's speaker never reads.
- **Takes** (from 9.33): for a verb with prepositions, the first thing in an opened row, under its name (`.vtakes`): an Eyebrow "Takes", then a line per example (`.vtk`, 14 px): the preposition as "a +", "di +" or "nothing:" in `--accent` 600 in a column of its own, the example in the Italian face with the preposition in bold and its English in `--muted` after it, and a speaker at the end.
- **Gerund and participle** (from 9.33): the line after Takes (the first line of an opened row where there are none), above Practise this verb: "gerundio: *parlando* · participio: *parlato*" in Small `--muted`, each form in the Italian face, 600, `--fg` (`.vger`).
- **Passato remoto, for reading** (from 9.33): for the verbs it is shown for, a ninth table after the eight, as they are drawn (its label "passato remoto · for reading" in Small `--muted`), with a `.vprnote` line under it (styled as the legend, `.vkey`) saying what it is for and the pattern its forms follow (the 1-3-3 pattern, two forms for regular *-ere* verbs, or regular).
- **Compound tenses** (from 9.33): in an opened row, under the eight tables and before the verb's note, a closed `details` "Compound tenses" (`.vcg`, a `--line` rule above it, its summary 44 px, `--accent` 600, as Compare's). Opened (drawn then): a Small muted line ("Five more tenses, each the auxiliary (essere for andare) in a simple tense + the participle andato.", with the note for a verb that takes either), then per tense a section (`.vcg-t`, a `--line` rule between them): a Label heading with the tense, a Small muted line with what it says in English and the auxiliary's tense ("had (done): the imperfetto of essere + the participle"), its table (`vgTableHtml`, the subjunctives labelled *che io*…, the participle underlined where the *passato prossimo*'s is, the legend once), and its example sentences as verb sentence cards (`.fb-ctx.vs-in`).
- **Focus sessions on the Verbs reference** (from 9.31), each starting a Verbs session aimed at one thing (`data-vfocus="kind:key"`):
  - **Practise a tense:** a group (Eyebrow heading "Practise a tense") under Practise verbs, before Rules: eight tense chips in a two-column grid (`.tchips`, 8 px gaps), one per tense of the ladder in order. Each chip (`.tchip`) is a `--card` button with a 14 px radius, at least 52 px tall, the tense in Label weight at 15 px and "N started" (the verbs with that tense started) in Small `--muted` beneath; a long name wraps to two lines rather than being cut. Not pills: two lines and a grid keep all eight in view at 360 px, where a scrolling row would hide most of them. A tense with nothing started and nothing able to open is disabled (55%), with one muted line under the grid saying why.
  - **Practise this family:** under each family's heading and description, before its card of verbs, a full-width secondary button (`.secgo.vgo`).
  - **Practise this verb:** the first thing in an opened row, above the presente table: the same full-width secondary button.
  - A focus that has nothing to practise is disabled, with a muted line under it saying why (`aria-describedby`), as Practise this section is.

### 8.5 Practice session (`renderSession`), see `mockups/exercise-wrong-*.html`

- **Top row:** a Quit button (✕ icon, 44 px, `aria-label="Quit"`, `data-go="quit"`), the 10 px progress bar with the exercise type beneath it ("Fill in the blank", Eyebrow style in `--accent`; a long one wraps rather than being cut short), then "7/12" (add "· repeat" when repeating).
- **Prompt:**
  - the prompt in a card (Prompt style), with the blank as a 3 px underline;
  - hints muted beneath.
- **Answer area:** the typed field, with "Your answer" as faded green placeholder text inside it (`--placeholder`, and a visually hidden label of the same words), the accent keys, the options, the word bank and the verb tables. All the existing modes keep their markup hooks and simply take the new styles.
- **Room above the keyboard** (from 8.3): keep the session compact, 16 px under the top row and 12 px between blocks, so that on a Pixel 8 (412 × 915) Don't know and Check stay above the phone's keyboard, which leaves about 460 px. `tools/test-ui.js` checks this on every typed question; anything added above the answer box has to keep it passing. The mockups predate this and still show the type as a chip above the card.
  - *Word bank:* chips as answer tiles.
  - *Verb tables:* each row is a person label and an input, coloured per the answer states.
  - *The exercise types added in 8.6* (`docs/exercise-types.md`), each with Don't know (`data-act="giveup"`) and the 44 px rule, and never colour alone:
    - *Spot the mistake:* the English is the prompt; the Italian sentence is a row of word chips (`.spotline .wchip`, `data-spot`), and a full-width **No mistake** option (`.opt`, `data-act="nomistake"`) under it. The tapped wrong word gets a 2 px `--accent` border while the learner types the fix in the usual field, labelled "Replace *word* with:". After answering, the mistake is struck through in `--bad` with a ✕ and followed by the fix as a `--ok` chip with a ✓; a right word tapped by mistake gets a dashed `--bad` border and a ✕. No mistake stays on screen only when it was the answer or the choice.
    - *Sort the words:* one card per word (`.sortrow`), the word on the left and a segmented control of the groups (`.sortseg`, `data-sort="row:group"`) on the right, wrapping under the word when the labels are long, or when the word is a whole sentence (from 9.70), so that no word is broken in two. Check (`data-act="checkSort"`) stays disabled until every row has a group. After answering, each row's right group has an `--ok` border and ✓, a wrong pick a `--bad` border and ✕; the reasons are in the answer panel.
    - *Match the pairs:* two equal columns of chips (`.matchgrid .mchip`, 52 px, `data-match="L0"`/`"R3"`). The first tap gives a 2 px `--accent` border on `--tint`; a wrong pair flashes `--bad` with a ✕ until the next tap; a matched pair turns `--ok-bg` with a number badge (22 px `--ok` circle) shared by both halves.
    - *Reply:* the prompt card shows the speaker's name (DM Sans 600 14 px, `--muted`) above their line (26 px, the Prompt face), then the English cue as a hint; the replies are ordinary answer options, or the typed field.
    - *Complete the endings* (*Complete the sentence* where a box wants a whole word, from 9.71): the sentence is set at 26 px with an input in each blank (`input.fld`, 44 px tall, as wide as its answer, `data-fld`), never broken from the rest of its word; Enter moves to the next box and checks after the last (`data-act="checkFields"`). A wrong box turns `--bad` with the right ending beside it in `--ok-title` with a ✓; from 9.76 a long one (a whole word such as *millecinquecento*) may drop to the next line, so that the sentence never runs off its card.
  - *The exercise types added in 9.36* (`docs/exercise-types.md`), with the same rules as those of 8.6: Don't know beside Check, 44 px targets, a ✓ or ✕ beside every colour, and Check above a Pixel 8's keyboard on every typed one. Their CSS is in one block, after the 8.6 types'.
    - *Ask the question:* drawn as Reply, the other way round: the prompt card shows "Luca answers" (DM Sans 600 14 px, `--muted`) above the reply (26 px, the Prompt face, with its speaker), then the English cue as a hint (two lines at most beside the speaker, about 70 characters, so Write the question keeps Check above a Pixel 8's keyboard); Choose the question gives ordinary answer options, Write the question the typed field with "write the question in Italian" as a last hint. The answer panel gives the exchange in full: "You: *your question*", then "Luca: *Sono di Bologna.* “I'm from Bologna.”".
    - *Where does it go?:* the prompt card (`.prompt.placep`, 24 px) starts with the word to add as a pill (`.plword`: 21 px Bricolage 600, `--accent` on `--tint`, 40 px tall) and "tap where it goes"; then the sentence (`.plsent`) with a gap button (`.plgap`, `data-gap`, at least 44 × 44 px) before each word and one at the end (from 9.76 kept on one line with the last word, before the full stop: `.plend`), each drawn as a faint 3 px caret (`--muted` at 55%, `--accent` on hover and focus) and named for a screen reader ("più before fuma"); the English beneath as a hint. The tapped gap shows the word in `--accent` on `--tint` with a 2 px `--accent` border, and Check (`data-act="checkPlace"`) stays disabled until a gap is tapped. After answering, the finished sentence with the word in an `--ok-bg` chip and a ✓; after a wrong tap, the sentence as tapped beneath it in `--muted` with the word in a `--bad-bg` chip and a ✕. **Add it**, the typed exercise, is the prompt card at the same 24 px (the sentence, the English, "Add: *any more* · type the whole sentence"; at 30 px the sentence wrapped and pushed Check under a Pixel 8's keyboard) and the typed field.
    - *Which ones work?:* the sentence with its gap as the 3 px underline (`.msent`, 26 px), or a whole-sentence prompt, then the English and "Tick every one that works." as hints, never how many. The options are toggles (`.opt.mopt`, `data-multi`, `aria-pressed`), each with a 26 px square box on the left (`.mbox`: a 2 px `--muted` border, filled `--accent` with a white ✓ when ticked) and a 2 px `--accent` border while ticked. Check (`data-act="checkMulti"`) is disabled until one is ticked. After answering, every option is marked: a right one ticked green with ✓; a right one missed green with a dashed border, ✓ and "missed"; a wrong one ticked red with ✕ and "ticked"; a wrong one left alone plain, with a `--muted` ✕. The answer panel lists them again with their notes.
    - *Fill the grid:* the table in its own card (`.gridcard`, 10 px 12 px padding) under the prompt card, at 16 px (from 9.63, 15 px on a phone up to 430 px wide and 14 px under 375): the column heads at 13 px, the row labels a size smaller than the cells in `--muted`, the given cells plain, and each box an input of the endings kind (`input.fld`, `data-gbx`, 44 px tall, as wide as the longest answer of its column needs, letter by letter (`chWidth`, `gridWidths`; from 9.72, so that the width doesn't give the answer away; beside other words only as far as the column's widest cell leaves room, and as wide as its own answer where it is joined to a word), never broken from the word it joins), labelled for a screen reader by row and column ("lo zaino, plural"). The accent keys sit above it; Enter moves to the next box and checks after the last (`data-act="checkGrid"`). After answering, each box turns `--ok-bg` with a ✓ or `--bad-bg` with a ✕ on its top right corner, so that marking never makes the table wider, and under a cell with a wrong box the cell as it should be follows on its own line in `--ok-title` with a ✓ and the boxes' forms in bold. The panel shows the finished table, each row with its speaker. A grid too wide for the narrowest phones scrolls inside its card, never the page; `tools/test-ui.js` checks every grid of the course at 390 and 360 px and at 120% text.
    - *Put it in order:* a numbered list (`.dslots`): the first line given, in a card with its number in a 26 px `--tint` circle; each place after it, while empty, a dashed `--line` outline with "tap a line below" in `--muted`; under the list the lines still to place as full-width cards (`.dcard`, 52 px, `data-dpick`), in an order that is never the right one. Tapping a card puts it in the first empty place; tapping a placed card (`data-dunpick`) takes it back. No speaker is named until the answer. Check (`data-act="checkDialogue"`) is disabled until every place is filled. After answering, each place turns `--ok-bg` with a ✓ or `--bad-bg` with a ✕, and the answer panel gives the whole exchange (`.xchg`): each speaker in 12 px capitals in `--muted`, the line at 16.5 px with its speaker, its English in `--muted`.
  - *Accent keys* at 120% text (325 px): the gap narrows to 4 px so the six keys stay 44 px wide.
  - *Verbs section* (from 9.20): the **New verb / New tense** card (`.card.vintro`) shows, under the table and before the explanation, the tense's example sentence as a verb sentence card on the page colour (`.fb-ctx.vs-in`: `--bg` inside the `--card`, 14 px radius, the form in bold, the English in `--muted`, the round 44 px speaker). **Verb in a sentence** and **Which tense fits?** set the sentence in the prompt card at 20 px (`.prompt .vsl`, Bricolage 500, line-height 1.25, smaller than the 30 px prompt), with the blank as the 3 px underline, the card's top and bottom padding 18 px rather than 26, and its hint lines at 14 px, so a whole sentence, its hints and the answer box keep Check above a Pixel 8's keyboard with a line to spare (the worst sentence ends about 30 px above it); under it the hint in the muted hint style (*andare · loro · passato prossimo*, then the English, for Verb in a sentence; *andare · noi* and what to do, with no English and no tense, for Which tense fits?). No speaker on the prompt; options or the typed field as usual.
- **Buttons:** Check (primary) and Don't know (secondary), side by side at the bottom of the content.
- **Feedback:** the bottom panel (section 7). Its Continue button carries `data-act="continue"`.

### 8.6 Session summary (`renderSummary`)

- A title, "Session complete"; after a focus session (from 9.31), an Eyebrow line above it naming the focus (`.sumfocus`): "Focus: imperfetto", "Focus: andare", "Focus: -ire with -isc-".
- A card with three big numbers: accuracy, XP earned, items promoted. Below them, today's XP against the goal as a bar.
- The missed items as a card list (Italian in DM Sans 500, English muted).
- After a session with verb tenses in it (from 9.31), before the buttons: a group **Verbs** (Eyebrow heading) with a card of rows (`.vnews`, 15 px, 12 × 16 px padding, `--line` between them): "New tense open: **andare · imperfetto**" for each tense that opened during the session, and "Every tense learned: **andare**" for each verb that has now learned all its tenses; then a group **Verbs you missed**, a card with a row per verb missed (`.vmiss`): the infinitive in the Italian face and its first gloss in Small `--muted`, with a secondary **Practise this verb** button at the right (wrapping under it when there's no room), which starts that verb's focus session. Only here, once the session is over: never in the answer panel, where it would end the session.
- A primary "Back to Today" button (`data-go="home"`), and beside it, as wide, a secondary **Another round** (`data-act="again"`, from 9.5) that starts another session of the same kind and unit. When nothing is left to practise it is disabled, with a muted line under the row saying so.

### 8.7 Rules (`renderRules`) and Look up (`renderLookup`)

The same content, in the new frame:
- **Rules:** each unit's rule sheet in a card with a Title S heading. Above the introduction and the list of units (from 9.59), the **Course review** card (`#rulesreview`), a full-width row card like the Wild card: Label "Course review", Small muted "The whole course on one page, by the choices you make as you build a sentence", right chevron.
- **The Course review page** (from 9.59, `renderReference` with `S.refUnit = "review"`): a lesson's frame without a unit's parts. The header is a back arrow to Rules and the title, with no eyebrow, no "% learned" and no Continue button; the sticky bar (`.refbar.rv`) has the section chips without Lesson and Glossary, and from 9.61 a **Contents** button (`.iconbtn`, the `list` icon, 44 px, `data-lsec="toc"`) at their left, which stays put as the chips scroll and jumps back to the contents list; then the reading card as in a unit's lesson (the lead, "Continue reading" once it has been read, the contents list, the sections with their tables, bullets, ✕ and ✓ rows and speakers). From 9.61 the contents list is in named groups (`.tocpart`, Small, muted, semibold), and each name stands again above the heading of its first section (`.lpart`), which has the rule above it in the heading's place. A two-column table whose first column has a heading gives that column 49%, so the examples keep half the width. Each section ends with **In full:** and its links (`.xref`), from 9.61 at line height 2 and never broken across two lines, so each is easy to tap. No Practise this section, no Practise this unit, no "The unit in brief" and no Next lesson.
- **Look up:** a large search field at the top (sticky), with each hit as a card row (Italian, English, unit name muted). "In the lessons" lists the first 8 sections of the units' lessons that hold the text, then (from 9.59) the first 4 of the Course review page's, headed "Course review" where the others have their unit, with one muted line saying how many there are when some are left out. The results (`#lookupResults`, a `.results` wrapper laid out with `display: contents`) are redrawn on their own once typing pauses (150 ms, from 9.3), so the field keeps its cursor and the keyboard stays up.

### 8.8 You (**new screen**), see `mockups/you-*.html`

A new `S.screen = "you"` with its own render function and a `data-go="you"` tab. Top to bottom:

1. **Title "You".**
2. **Stats card** (button → `stats`): "Stats" with "See all ›", then three big numbers: day streak (`streak()`), items learned (box 5 or higher, as Stats counts them), and accuracy over the last 30 days.
3. **Settings** (section label, then a card of rows):
   - **Appearance:** an inline segmented control, **Light · Dark · Auto**.
     - This is the only new setting. Store it per device under its own key, `itapp.theme.v1`, holding `"light"`, `"dark"` or `"auto"`, defaulting to Auto (from 9.26 through `Store`, like everything saved, which also keeps a note of it for the first paint).
     - Read it at start-up before the first paint; wrap every read and write in `try/catch`.
     - It sets or removes `data-theme` on `<html>`. Auto removes the attribute, so the phone's setting applies.
     - It is deliberately not part of `progress`, so it neither syncs nor touches the progress formats, and different devices can have different themes.
   - **Read aloud** (from 8.2): an inline segmented control, **Off · Normal · Slow**, like Appearance and stored the same way: per device in `itapp.audio.v1` (`"off"`, `"normal"` or `"slow"`, default Normal), never in `progress`, since each phone has its own voices. Normal reads a little below the voice's natural pace, Slow well below it; choosing either reads a sample (*Ciao! Come stai?*). Without speech in the browser the row says "Not available" and suggests Chrome or the installed app; without an Italian voice it says how to install one.
   - **Lesson length:** current value, e.g. "12 exercises".
   - **New items per day:** current value, e.g. "No limit".
   - **Vocab direction:** current value, e.g. "Italian → English".
   - **More settings:** opens the full `settings` screen.
   - *Each row opens* the full Settings screen, which keeps every existing option, restyled as grouped rows with their hints beneath. From 9.31 its Verbs group ends with **Open new tenses up to** (All, then the tenses from the *congiuntivo presente* back to the *passato prossimo*), a select like the others; a tense after it shows as "held back" in the Verbs reference. From 9.32 it is followed by **Verb sprint length** (60, 90 or 120 seconds), the same choice as on the sprint's screen, kept per device in `itapp.sprint.v1` (never in `progress`).
4. **Your data** (card of rows):
   - **Sync:** a status dot plus words; the dot is never the only signal. It opens `data`.
   - **Flagged items:** the count; opens `data`, scrolled to that section.
   - **Report a problem** (from 9.19, the `send` icon: a paper plane, in the icon style): "N noticed" when the app has kept errors; opens `data` at Report a problem.
   - **Learning summary** (from 9.19, the `doc` icon: a page with two lines): opens `data` at Your learning summary.
   - **Back up progress:** opens `data`, at the backup section.
   - **Content packs:** "Advanced"; opens `data`, with the packs section open.
   - *The Data screen* keeps its current contents and order, restyled. "Reset all progress" stays at the bottom, in danger style. From 9.19, each section a card (`.dsec`), in this order: Sync; **Storage** (from 9.26, `#sec-storage`): a muted line saying where this device keeps what is saved ("Saved in this device's database (IndexedDB)."; or the browser's older storage, and why; or that it isn't saving), in the installed copy whether the phone has agreed to keep it, then how much is saved and the room left ("1.2 MB saved, with room for about 9.6 GB more.", filled in when the device answers); a Small muted line saying when the data was moved from the older storage and how many records and days were checked; and, while the copy from before the move is still on the device, a Small muted line about it and a secondary button, **Merge in the copy from before the move** (`data-act="mergeOld"`), which merges it as a backup file is merged and reports under Sync; **Flagged items**, each flag a row (`.frow.stack`) with its prompt, a muted line (unit, expected, given), its note, "✓ Reported on 27 Oct 2026" in `--accent` 600 once reported, and under them, right-aligned, **Report** (secondary, `data-reportflag`) beside **Remove** (quiet, `data-unflag`), then a primary **Report all N not yet reported** (`data-act="reportFlags"`) when two or more aren't; **Accepted answers**, each a row with the card's Italian → the answer and a muted line (unit, its answers), with **Suggest** (secondary, `data-suggest`), then a primary **Suggest all N** when there are two or more, or a muted line saying how answers get here; **Report a problem**: "Problems the app noticed (N)" (a Label-style `h3`), the last five errors (the message in the monospace face at 13 px, a muted line with the time, version and screen), **Report** (secondary) beside **Clear** (quiet), then "Report an app problem" (`h3`), a muted label, a text box (`textarea.plain`, its text kept when the screen is drawn again) and **Report an app problem** (secondary); **Your learning summary**: a muted line saying what it holds and that Ripasso never sends it, a primary **Copy my learning summary** beside **Save as a text file** (where files can be saved, as for backups), and, where copying isn't allowed, the summary in a read-only box, selected; then App (installed copy), Progress backup, Advanced: content packs, and Reset. A status line under a section's buttons (`.dnote`, Small, `--fg`) says what happened.
5. **About** (card): the logo, **"Ripasso Italiano"**, and "Version {APP_VERSION} · About and credits". Expanding it (a `details` element is fine) shows a line on the app and the font credits (Bricolage Grotesque and DM Sans, SIL Open Font Licence).

The Stats screen keeps all its current tables and the "Practise the most-missed items" button, restyled into cards with big numbers at the top. From 9.5 it also has:

- **Due in the next 7 days**, after the figures: one card with a column per day, tomorrow first, as tall as the number of items falling due that day (grammar, cards and verbs together), the number on top in `--fg`, columns at most 24 px wide in `--accent` with 4 px rounded tops on a hairline `--line` baseline, and the weekday and date beneath in Small; one series, so no legend. Under it, a table of the same days by kind (Grammar, Cards, Verbs), numbers right-aligned in tabular figures, which also gives screen readers the figures (the chart itself is one `role="img"` with a spoken summary).
- **Tricky items**, between Most missed and the button: up to 15 items with 4 or more lapses at box 3 or below, as a table like Most missed, with a muted line saying they start again with their introduction.
- **Verbs: weak spots** (from 9.31), after Practise the most-missed items: a group with that Eyebrow heading and one card (`.weak`). In it, under small `--muted` 600 headings (13 px), **By person** (io … loro) and **By tense** (the eight, in ladder order): one row per label in a three-column grid, the label (14 px), a 6 px bar (`--track`, `--accent` fill, scaled to the largest in its group) and the number (14 px 600, tabular figures, right-aligned), so the bar is never the only signal; then **Missed most**, a numbered list of up to 8 cells, most first: "**voi · andare · futuro:** andrete, missed 4 times" (the person as the tables label it, *che voi*, *Lei*). Under the card, a full-width secondary **Practise my weak spots** (`button.wide`, `data-start="vweak"`) with a small line saying what it does. With nothing missed yet, the card says so in one muted line and the button is disabled, with a muted line under it saying why.

### 8.9 Verb map (`renderVerbMap`, from 9.32)

Every verb's progress on one screen (`S.screen = "vmap"`), from the Verbs reference's tools and the Verbs card on Units; the header's back arrow returns to whichever opened it (`S.vmapFrom`), and the tab bar shows Units. Top to bottom:

```
 ←  Verbs                                     (eyebrow, back arrow)
    Verb map                                  (Title S)
 500 verbs · 96 started · 128 of 3,954 verb tenses learned   (Small, muted)
 TENSES                                       (Eyebrow)
 ┌───────────────────────────────────────────┐
 │ pres  presente                          ✓ │  ← a row per tense, a button; the chosen one tinted, with a tick
 │       learned 41 of 500 · started 96 ▬▬▬──│     the code (11 px, muted), the name (15 px 600), the counts (13 px muted),
 ├───────────────────────────────────────────┤     a 4 px bar beside them: started in --vm3, learned in --accent
 │ pp    passato prossimo …                  │
 └───────────────────────────────────────────┘
 Tap a tense to filter the verbs below by it; tap it again for every tense.
 FIND A VERB
 (All 500) (Due 12) (Learning 43) (Learned 34) (Not started 404)   ← filter chips with counts, wrapping
 Family [All families ▾]   Sort [Course order ▾]                    ← side by side where both fit, else stacked
 [ Verb, meaning or form…                      ]
 41 of 500 verbs with the imperfetto learned · matching “and”       ← the summary (Small, muted, role=status)
 [⬚] Locked  [·] New  [2] Box 1–4  [✓] Learned  [3•] Due now        ← the key, with the cells themselves
      pres pp impf fut cond imp c.pr c.imp    ← column heads (11 px 600, muted), sticky at the top as the grid scrolls
 ┌───────────────────────────────────────────┐
 │ andare        [✓][✓•][·][⬚][⬚][⬚][⬚][⬚]   │  ← a row per verb: the whole row one button, at least 48 px high
 │ to go                                     │     infinitive 15 px 600, first meaning 13 px muted, both cut with …
 └───────────────────────────────────────────┘
```

- **Tense rows**: "imperfetto · learned 41 of 437 · started 96" in a card of rows, from `counts().verbs.byTense`. A tap picks that tense for the status filter (its row `aria-pressed`, `--tint` with a tick; its column head underlined in `--accent`); a second tap goes back to any tense.
- **Status chips** (`.fchip`, 44 px, `aria-pressed`, selected in `--accent` with `--accent-fg`): with no tense chosen, *Due* means a tense due, *Learning* a tense in boxes 1–4, *Learned* a tense at box 5 or above, *Not started* nothing started; with a tense chosen, that tense. Each chip counts the verbs it would leave.
- **The grid**: the cells (section 7, Verb map cells) in a card with `--line` rules between rows. Each row's `aria-label` sums it up: "andare: presente learned; passato prossimo box 3, due; imperfetto new; five locked". Rows are drawn 40 at a time as the grid scrolls near its end (an IntersectionObserver on a marker after the last row), and rows out of sight are laid out only when they come near (`content-visibility: auto`), so opening the map draws only the first ones. At 349 px and below (about 120% text on a phone) the cells go under the name.
- **The sheet** a row opens: the rule sheet's frame (section 7) with the family as its eyebrow, the infinitive in Title S and its meanings in Small `--muted`; then Practise this verb, and for each tense a Label heading with its status in `--muted` ("imperfetto · box 3, due"), its table (irregular forms underlined, the key under the first), its example sentences and a secondary **Practise this tense** (the tense across all Grant's verbs, said so in its accessible name); a primary Close at the foot. The focus moves into it and the map behind is `inert`; Close, a tap beside it, Escape and the back button close it and put the focus back on the row.
- Typing in the field redraws only the summary, the chips' counts and the grid, once typing pauses; the filters last for the visit.

### 8.10 Verb sprint (`renderSprint`, from 9.32)

A timed round of single typed forms (`S.screen = "sprint"`), from the Sprint buttons; side practice that never touches progress (`docs/exercise-types.md`, The Verb sprint). Three states:

```
 First screen (tab bar shown)      Under way (no tab bar)                 Wrong (clock stopped)
 ←  Verbs                          ✕  55  seconds left       3 right     ✕  55  Clock stopped       3 right
    Verb sprint                    ┌──────────────────────────────┐      ┌──────────────────────────────┐
 Type as many verb forms…          │ andare · noi · futuro        │      │ andare · noi · futuro        │
 LENGTH                            │ to go                        │      └──────────────────────────────┘
 [ 60 s | 90 s | 120 s ]           └──────────────────────────────┘      [ andaremo                  ] (--bad)
 ┌──────────────────────────┐      ✓ andavamo                            ┌ ✕ Not quite ─────────────────┐
 │ Best for 60 seconds: 23  │      [ Your answer               ]         │ Answer: noi andremo          │
 │ From the 214 verb tenses │      [à][è][é][ì][ò][ù]                    │ You typed: andaremo          │
 └──────────────────────────┘      [ Don't know ][   Check   ]          │ futuro semplice: andare has… │
 [          Start          ]                                            └──────────────────────────────┘
 A sprint is side practice…                                             [            Next            ]
```

- **First screen**: the header (back arrow to where it was opened), a short description, **Length** as a segmented control (`data-splen`, `aria-pressed`), a card with the best for that length and where the forms come from, a primary **Start** (disabled, saying why, when no verb tense is started), and a Small muted line that a sprint never changes progress, the daily goal or the streak. After a round left early, a flash card says nothing from it was kept.
- **Under way**: the session's top row with the close button (`data-act="spQuit"`), the seconds left as a plain number (Bricolage 700 28 px, tabular figures, `role="timer"`) with "seconds left" beside it, and "N right" at the right; the prompt card in the Prompt style (*andare* then · noi · futuro in the hint style, the meaning beneath); the form just answered right in `--ok-title` with a ✓; the answer field ("Your answer", 22 px), the accent keys and Don't know beside a primary Check. A right answer changes the prompt, score and line in place and empties the field, so the keyboard stays up; Check and Don't know end within the top 460 px at Pixel 8 size.
- **Wrong** (or Don't know): the field shows what was typed, disabled, with a `--bad` border; under it a card in the wrong panel's colours (`--bad-bg`; the ✕ circle and "Not quite" heading of section 7's feedback panel), "Answer: **noi andremo**", "You typed: …" and the first sentence of the form's explanation in `--panel-text`; then a full-width primary **Next**, which has the focus, so Enter moves on. The clock reads "Clock stopped" and doesn't move. Nothing slides or animates.
- **The end** (no tab bar): an Eyebrow "Verb sprint · 60 seconds" and the title "Time's up"; the summary card's three big numbers: right, accuracy (right / answered), best for that length; "✓ A new best for 60 seconds." in `--accent` 600 when beaten; **Missed**, a card list of each miss (verb · person · tense in Small muted, the right form in the Italian face with its speaker, "You typed …"); then **Practise these** (primary) beside **Another sprint**, a Small line saying Practise these is an ordinary Verbs session that counts, and a quiet **Back to Verbs** (or Units).
- Leaving mid-round, by the close button, the back button or putting the app away, ends the round and keeps nothing.

---

## 9. "Lo sapevi?" tip card (new, on Today)

A small card at the bottom of Today showing one short Italian tidbit, picked from content already in the app. It's Grant's idea: a bit of passive learning every time the app opens.

**Look:** a `--card` card with a lightbulb icon and **"Lo sapevi?"** in `--accent` 13 px 600, followed by "Did you know?" in `--muted`. Then one tidbit, 15 px, line-height 1.45, with the Italian word or phrase in bold. Not tappable.

**What it shows:**
- One random entry from the built-in content, any unit and any level.
- Good sources are vocab items (`type: "vocab"`: Italian, English meanings, and the `note` when it's short), sentences (`type: "sentence"`) and the idioms and expressions in the vocab packs (`pos` `expr`/idiom).
- Format examples:
  - **anello** means *ring*.
  - **Uffa!** is what you say when you're fed up or impatient.
  - **d'altronde** means *on the other hand*, *besides*.
  - **Ho fame.** I'm hungry.
- Use the item's own wording only; never invent facts.
- Skip anything that wouldn't fit in three lines at 390 px wide (roughly 140 characters in all).
- Skip notes that talk about the app rather than Italian (for example ones mentioning typing, "Accept my answer" or "card").
- Escape everything with `esc()`.

**Behaviour:**
- Pick once per app load and keep the pick in memory, so re-renders and returning to Today don't change it. A fresh pick comes on the next open.
- Nothing is stored and progress is untouched.
- Show the card only if it fits: after rendering Today, if the page would scroll because of the card (the content is taller than the viewport above the tab bar), hide it. Check again on resize. On small phones it simply doesn't appear, and it never pushes the tiles off the screen.

---

## 10. Accessibility rules

- **Never colour alone.** Right and wrong always pair the colour with an icon (✓ or ✕) and words ("Correct", "Not quite"), plus a clear difference in brightness. The same goes for the learned/not started badges, the sync dot and lesson "wrong → right" pairs.
- **Contrast:** text at least 4.5:1 against what it sits on. All tokens in section 5 pass; recheck anything new.
- **Real elements:** `<button>` and `<a>` for anything tappable, a `<label>` for every input, `aria-label` on icon-only buttons, and `aria-current` on the active tab.
- **Keyboard:** everything reachable and visible on focus (a 2 px `--accent` outline). Keep the existing Enter-to-check behaviour.
- **Text size:** respect the browser's text-size settings (no fixed heights on text containers); test at 120% zoom.
- **Reduced motion:** honour `prefers-reduced-motion`.

---

## 11. Suggested order of work

1. Tokens, fonts, icons, `<head>` changes (title, favicon, theme-color) and the theme setting.
2. The tab bar, the navigation model and the new You screen. Point the old Home buttons' destinations here.
3. Today: header, Continue card, tiles, Wild card, tip card.
4. Units and the unit screen (lessons and glossary).
5. Session and feedback panel, then the summary.
6. Rules, Look up, Stats, Settings, Data.
7. A full pass in both themes at 390 × 844 and 360 × 740, compared side by side with the mockups. Then run `node tools/check-content.js` and `node tools/test-progress.js`.

---

## 12. Out of scope

- Any change to content, scoring, scheduling, sync, backup formats or storage keys, apart from the one new device-only key `itapp.theme.v1`.
- New features beyond the You screen, the theme setting and the tip card. (Read aloud followed in version 8.2: see Speakers in section 7.)
- Publishing or deploying (Grant republishes from a chat, as always).
- A manifest or service worker. (Added afterwards, in version 8.1: see `CLAUDE.md`. The installed copy uses the PNG icons via `icons/`.)

---

## 13. Done when

- [ ] Every screen matches its mockup in light and dark, at 390 px and 360 px wide, with nothing hidden behind the tab bar.
- [ ] Every existing feature and setting is still reachable (8.1 to 8.8).
- [ ] Appearance Light / Dark / Auto works, survives a reload, and doesn't touch progress.
- [ ] The tip card changes between app opens, never between renders, and hides when there's no room.
- [ ] No outside loads: the fonts, favicon and touch icon are embedded.
- [ ] `node tools/check-content.js` reports no problems and `node tools/test-progress.js` passes in full.
- [ ] `APP_VERSION` is bumped (8.0 suggested).
- [ ] The final summary for Grant, in plain language, says what changed, the new version, and what to check on his phone (theme switch, tab bar, You screen, a wrong answer's panel).
