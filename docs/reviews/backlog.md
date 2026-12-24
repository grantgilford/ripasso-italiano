# Backlog: ideas and problems found while reviewing

Things a review of one unit notices but doesn't do: problems that run through the course, checks a script could make, ideas for the app. One entry per idea. Add to an entry that is here rather than writing a second one, give new ones the next number, and never reuse a number. When something is done, say in which version; when it is dropped, say why, and leave the entry, so that nobody raises it again.

S is under an hour, M a session, L more than one. The kinds are: course-wide content, check, answer checker, exercise type, interface, docs, verify.

```
### B-NN Short title (S, M or L)
- Kind: …
- Seen in: unit, date
- Problem, with item ids or examples
- Proposal, and what it must not break
- Status: open, done in 9.xx, or dropped (and why)
```

## Answers the checker could take by itself

For all of these: `checkAnswer` serves every unit, so a change there needs its accepted and refused cases in `tools/test-rules.js`, and a run of `tools/test-course.js`, which fails if a wrong option becomes right. The measurements are at 9.63.

### B-01 A greeting, a name or a title in front of a reply or a question (M)
- Kind: answer checker
- Seen in: u01, 24 December 2026 (about 30 of its 63 replies and questions refused one or another)
- Problem: *Scusa, Anna, sei libera oggi?* is refused where *Ciao Anna, sei libera oggi?* is accepted (`aq-u01-w19`). Of the 8,248 answers listed for the 992 Write the reply and Write the question items, 389 (in 113 items) only add such a word in front of another listed answer, and learners will always find one more.
- Proposal: in those two types only, when an answer is refused, take off one opening group (*ciao*, *scusa*, *scusi*, *scusate*, *senti*, *senta*, *buongiorno*, *buonasera*, *signora*, *signore*, *dottore*, the name of the person in `who` or in the cue) with its comma, and try again.
  - Must accept: *Scusa, Anna, sei libera oggi?*; *Buongiorno signora, è italiana o spagnola?* (`aq-u01-w18`); *Ciao Luca, buonanotte, a domani!* (`re-u01-w04`).
  - Must refuse: *Ciao, è italiana o spagnola?* to a lady called *Lei* (*ciao*, *scusa* and *senti* are for *tu*, *scusi* and *senta* for *Lei*: the opening has to match the answer); *Buonasera, a domani!* where the item asks for *Buonanotte*; anything in an item whose point is the greeting itself.
- Status: done in 9.64 (Grant: yes), as proposed, and wider: a greeting and a word that asks for attention can stand together with the name or title, a name may follow the *sì*, *no* or *certo* a reply opens with, and may stand at the end (*Sei libera oggi, Anna?*). A greeting that doesn't suit the person is refused with its reason. The rule is `openingsOff` in `index.html`; the cases are in `tools/test-rules.js` (3l) and the sweep in `tools/test-course.js`. The openings written into items before stay: they do no harm. What it leaves out is B-21

### B-02 *buon giorno*, *buona sera* and *buona notte* as two words (S)
- Kind: answer checker
- Seen in: u01, 24 December 2026
- Problem: dictionaries give both spellings, but only 7 of the 105 items with these words accept the two-word one: *Buona notte, a domani!* is refused in `re-u01-w04`.
- Proposal: treat the two spellings as one when comparing, on both sides, with a note that one word is usual. One place in the code; `normalize` itself is compared with an older copy in `tools/test-speedups.js`, so do it in `checkAnswer`.
  - Must accept: *Buon giorno, signora!* for *Buongiorno, signora!*
  - Must refuse: *una buona sera* for *una buona serata*; *buon giornata*.
- Status: done in 9.64 (Grant: yes), in `checkAnswer`, with the note “Usually one word: buongiorno.”

### B-03 Full forms where Italian usually shortens: *anche io*, *dove è*, *come è* (S)
- Kind: answer checker
- Seen in: u01, 24 December 2026
- Problem: *anche io* for *anch'io* is right, and is added by hand to each item (this review added it to 11). *Dove è il museo?* is unusual but understood, and refused.
- Proposal: accept *anche io* (and *anche lui*'s kind never shortens) for *anch'io* everywhere except where the shortening is what is asked. For *dove è*, *come è* and *cosa è*, a retry ("usually *dov'è*") rather than a right answer.
  - Must accept: *Anche io sono di Roma.*
  - Must refuse: *lo amico*, *la acqua*, *lo ho visto*, *un'amico*: articles and pronouns must shorten, so this can only be a list of these words, never a rule about apostrophes. The items on the spelling itself (`mu-u01-w15`, `sp-u01-v13`) must stay strict.
- Status: open

### B-04 A subject pronoun in front of a short phrase that has a verb: *io mi chiamo* (S)
- Kind: answer checker
- Seen in: u01, 24 December 2026
- Problem: in a sentence an added *io* is forgiven; in a word typed from memory it isn't: *io mi chiamo* is refused for *mi chiamo* (`v-u01-y-mi-chiamo`).
- Proposal: for a card that begins with a verb form or a pronoun and a verb form, use the sentences' rule.
  - Must accept: *io mi chiamo*; *io sono di* for *sono di*.
  - Must refuse: *tu mi chiamo* (the pronoun has to match the verb).
- Status: open

### B-05 Pairs of words that mean the same everywhere: *qui* and *qua*, *lì* and *là* (S)
- Kind: answer checker
- Seen in: u01, 24 December 2026
- Problem: each is added by hand, sentence by sentence.
- Proposal: a short list of exact twins, tried when an answer is refused. Not *molto* and *tanto*, nor *o* and *oppure*: they differ often enough to stay in the items.
  - Must accept: *Sono qua.* for *Sono qui.*
  - Must refuse: *di qua e di qui* for *di qua e di là*, and *qui* where the item asks for the difference between here and there.
- Status: open

### B-21 Other openings in a reply or a question (S)
- Kind: answer checker
- Seen in: while doing B-01, 24 December 2026
- Problem: B-01 takes greetings, words that ask for attention, names and titles. Still to be listed in each item: *per favore* before a question (*Per favore, c'è un bancomat qui vicino?*), *allora*, *pronto* on the phone, *piacere*, and another greeting where the `cue` asks for one (*Salve, come sta?* for *Buongiorno, come sta?*). A slip in the greeting itself (*Buongiono*) isn't forgiven, an accent left out of a name (*Papa* for *Papà*) passes with no note, and *scusate* to the staff of a shop or a hotel is refused, though it is often said, because the lesson keeps it for several people.
- Proposal: *per favore* in front or at the end wherever the `cue` is a request; the rest only if reports ask for them.
- Status: open

## Checks a script could make

### B-06 A grid's answer standing in the same row (S)
- Kind: check
- Seen in: u01, 24 December 2026 (one row of `gr-u01-w01` corrected; the same was corrected by hand in 9.38 and 9.39)
- Problem: a box whose answer is printed in a given cell of its row asks for nothing: 82 boxes in 41 of the 334 grids. In some, that the word doesn't change is the point (`gr-u01-v08`, `gr-u06-w09`: *rosa*, *blu*, *viola*).
- Proposal: list them once, decide each by hand, then a check in `tools/check-content.js` with the deliberate ones named.
- Status: open

### B-07 Typed options one letter from the right answer (S)
- Kind: check
- Seen in: corrected by hand in the units on irregular verbs (9.41) and past and future (9.42)
- Problem: where a question is chosen first and typed later, a wrong option one letter away from a right answer can be forgiven as a slip when typed.
- Proposal: `tools/test-course.js` could type every wrong option at the boxes where the item is typed, and fail if it is accepted as a slip.
- Status: open

### B-08 Screens that fit above the keyboard here and not on GitHub (S)
- Kind: check
- Seen in: units 3, 5, 6, 8 and 11 (9.40 to 9.49), each corrected after a red cross on GitHub
- Problem: letters are a little wider there, so a cue that just fits here wraps to one more line there.
- Proposal: have the keyboard checks in `tools/test-ui.js` ask for a few pixels more than they need, and print the tightest five items, so that a close one is seen here first.
- Status: open

### B-09 *too* in the English with two meanings (S)
- Kind: check
- Seen in: u01, in both rounds of new items and again on 24 December 2026 (`s-u01-w22`, `s-u01-v05`, `s-u01-z11`, `pl-u01-w05`)
- Problem: *We're from Rome too* can mean *Anche noi siamo di Roma* or *Siamo anche di Roma*. The item must accept both or say which it means.
- Proposal: list the sentences with *anche* whose English ends in *too*, has no bracket, and accepts only one place for *anche*; read them once for the whole course.
- Status: open

## Course-wide content

### B-10 Copies of a word with different meanings (M)
- Kind: course-wide content
- Seen in: u01, 7 December 2026 (68 of its words had a copy with another meaning or note)
- Problem: a word in two units is one card to the learner. In 9.63 the copies of the words changed in Unit 1 were brought into line; at 9.63, 32 of the 144 grammar words with copies still list different meanings, and 21 ask for the Italian with a different first meaning. Some are meant (*volta*: time, and time as occasion; *chi*: who, and the person who); others not (*subito*: immediately, right away; *allora*: so, then).
- Proposal: one pass over the 32, then a "worth a look" line in the content check, with the deliberate ones named.
- Status: open

### B-11 Straight quotation marks round English words (S)
- Kind: course-wide content
- Seen in: u01, 7 December 2026
- Problem: explanations, notes and prompts used 'this' as well as “this”; beside an apostrophe it reads badly ('I'm about to leave').
- Status: done in 9.63: 199 items and four units' notes, and the content check now refuses them

### B-12 "after a possessive" in `s-u19-24` (S)
- Kind: course-wide content
- Seen in: u01, 7 December 2026
- Problem: its note said that *madre* drops the article *after* a possessive.
- Status: done in 9.63

### B-13 Italian words in explanations look like the English around them (L)
- Kind: course-wide content, interface
- Seen in: u01, 24 December 2026, by the reader of the screens
- Problem: the lessons set Italian in italics; explanations and notes can't. So *No answers the question*, *is siete. americani is plural* or *To a lady you call Lei, è.* take a second reading.
- Proposal: let explanations and notes use the lessons' `*…*`, drawn in italics; then a scripted first pass that marks the words the content knows as Italian, read over unit by unit. The reports, Look up and the tests that read explanations must ignore the marks.
- Status: open, for later. Grant (24 December 2026): not yet, but a good idea to come back to. Start with a trial on one unit

### B-14 Near-repeats in Unit 1 (M)
- Kind: course-wide content
- Seen in: u01, 24 December 2026
- Problem: right as they stand, but close to another item: `g-u01-z03`, `mu-u01-w07`, `re-u01-w03`, `t-u01-z15`, `g-u01-z04`, `pl-u01-w07`, `sp-u01-z13`; and *Sono io* is what about six items test.
- Proposal: when the unit is next worked on, give these a fresh sentence or replace them. The section with the fewest items is Accents that change the meaning (19, none typed in a conversation), then Subject pronouns (25); the others have 37 to 86.
- Status: done in 9.64 (Grant: yes). The seven are gone, their progress joined to the item each repeated (`re-u01-z06`, `mu-u01-v13`, `re-u01-z11`, `sp-u01-z04`, `aq-u01-w04`, `pl-u01-w08`, `s-u01-y01`), and seven new ones are in: `re-u01-t01`, `g-u01-t01`, `g-u01-t02`, `mu-u01-t01`, `pl-u01-t01` and `sp-u01-t01` on accents (19 items before, 25 now), `t-u01-t01` on pronouns. *Sono io* is still what about five items test

## The app

### B-15 The answer panel's way to the rule, by what was asked (M)
- Kind: interface
- Seen in: u01, 24 December 2026
- Problem: a word has one lesson section, whatever the exercise asks. Miss *un'infermiera* and Read the rule opens What *essere* is used for (jobs without an article); miss *gli amici* and it opens Adjectives agree. In the same way a word's note is shown after every exercise: the plural of *amico* after its meaning.
- Proposal: for the article and plural exercises, open the section on articles or plurals in Unit 2; for the note, a mark for notes that are only about the plural.
- Status: open

### B-16 A long answer panel doesn't show that it scrolls (S)
- Kind: interface
- Seen in: u01, 24 December 2026 (12 of the 31 kinds of screen pictured)
- Problem: the panel stops at about 500 pixels and its text scrolls inside. Where the cut falls between two lines nothing shows that there is more, and Read the rule and Flag this item may be out of sight.
- Proposal: a soft edge above Continue while there is more below. Must keep the contrast rules in both themes.
- Status: open

### B-17 Agreement questions whose answer is the word in the bracket (S)
- Kind: exercise type
- Seen in: u01, 24 December 2026
- Problem: *il signore ___ (simpatico)*: a quarter of these exercises (half with an *-e* adjective) want the word exactly as printed.
- Proposal: choose a feminine or plural noun more often, but not always: that nothing changes is worth meeting too. `agreementDrill`; the course sweep covers it.
- Status: open

### B-18 A long list of "also right" answers (S)
- Kind: interface
- Seen in: u01, 24 December 2026
- Problem: after a reply or a question the panel lists every other accepted answer, up to 15 that differ by a word.
- Proposal: show the three that differ most, with "and 9 more" to open the rest.
- Status: open

### B-19 The formal *Lei* called *lui/lei* in a note (S)
- Kind: interface
- Seen in: u01, 24 December 2026
- Problem: in *Lei è pronta, signora?* the note on the wrong tile says "siete is the voi form; the subject is lui/lei (è)": the subject is *Lei*, you.
- Proposal: in `nearMisses`, name *Lei* where the item's English says you.
- Status: open

### B-20 A noun's exercise with answers of different kinds (S)
- Kind: exercise type
- Seen in: u01, 24 December 2026
- Problem: Which word means city? offered *città* with three people (`v-u01-y-citta`), so the ending and the sense give it away.
- Proposal: in `distractorsFor`, prefer nouns of the same sort. The content has no such label; a first step is to prefer words linked to the same lesson section or that are often mixed up.
- Status: open
