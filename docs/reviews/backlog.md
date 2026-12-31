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
- Seen in: u01, 24 December 2026, and u02, 26 December 2026 (*Dove è la stazione?*, *Come è il tempo?*)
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
- Seen in: u01, 24 December 2026, and u02, 26 December 2026 (*qua*; and *per favore*, *per piacere*, *per cortesia*, which this review added by hand to about 15 items), and u03, 27 December 2026 (*qua* in 43 answers and *questa sera* for *stasera* in 57, all added by hand)
- Problem: each is added by hand, sentence by sentence.
- Done: in the app (`TWINS`), for whole sentences: *stasera* and *questa sera* (and the morning and the night), *qui* and *qua*, *lì* and *là*, *per favore*, *per piacere* and *per cortesia*, *mi dispiace* and *mi spiace*. Not in a blank, on a word's own card or in a set phrase (*di qua*, *più in là*). About 175 questions of the course gained an answer they had refused.
- Proposal: a short list of exact twins, with *per favore, per piacere, per cortesia* and *stasera, questa sera* (but not where the item is about one of them), tried when an answer is refused. Not *molto* and *tanto*, nor *o* and *oppure*: they differ often enough to stay in the items.
  - Must accept: *Sono qua.* for *Sono qui.*
  - Must refuse: *di qua e di qui* for *di qua e di là*, and *qui* where the item asks for the difference between here and there.
- Status: done in 9.70

### B-21 Other openings in a reply or a question (S)
- Kind: answer checker
- Seen in: while doing B-01, 24 December 2026, and u03, 27 December 2026 (*E tu dove lavori?*, *E Lei che cosa studia?*: *E* and the pronoun in front of a question; both are taken from 9.70, and so is the pronoun after *sì*, *no* or *perché* in a reply), and u04, 28 December 2026 (*per favore* at the other end of four requests), and u05, 28 December 2026 (`aq-u05-w27` and every other request)
- Problem: B-01 takes greetings, words that ask for attention, names and titles. Still to be listed in each item: *per favore* before a question (*Per favore, c'è un bancomat qui vicino?*), *allora*, *pronto* on the phone, *piacere*, and another greeting where the `cue` asks for one (*Salve, come sta?* for *Buongiorno, come sta?*). A slip in the greeting itself (*Buongiono*) isn't forgiven, an accent left out of a name (*Papa* for *Papà*) passes with no note, and *scusate* to the staff of a shop or a hotel is refused, though it is often said, because the lesson keeps it for several people.
- Proposal: *per favore* in front or at the end wherever the `cue` is a request; the rest only if reports ask for them.
- Status: open

### B-22 A slip that is the very spelling the unit teaches (M)
- Kind: answer checker
- Seen in: u02, 26 December 2026
- Problem: in a translation or a reply, one letter out is forgiven (“Check the spelling”). In a unit on spelling that forgives the mistake being practised: *I medichi sono bravi* for *medici*, *I lagi* for *laghi*, *Le faccie* for *facce* are all marked right, though the same words are refused in the blank.
- Proposal: when the one letter that differs is the *h* or *i* after *c* or *g* near the end of a word (*-chi/-ci*, *-ghi/-gi*, *-cie/-ce*, *-gie/-ge*), don't forgive it, in every unit: it is always a rule of the language, hardly ever a slip of the finger. Say why with the plural's rule.
  - Must refuse: *I medichi sono bravi.*; *I lagi sono grandi.*; *Le faccie sono rosse.*; *Sono stanci.*
  - Must go on accepting as a slip: *I medicci sono bravi.*; *I lahgi*; *chisa* for *chiesa*; and as right the second spellings dictionaries give: *valige*, *ciliege*.
- Status: done in 9.66, in every unit and anywhere in the word (*ciesa*, *mangierò*, *buongorno* too), with the reason in the answer panel (`softHard`); *valige*, *ciliege*, *grige* and *provincie* are right everywhere, with a note (`SPELT_TOO`). Other slips are forgiven as before

### B-29 *stare* + gerund for English “-ing” about now (M)
- Kind: answer checker
- Seen in: u03, 27 December 2026
- Problem: *Sto aspettando Marco* is right for “I'm waiting for Marco”, and refused wherever the item lists only *Aspetto Marco*. This review added 96 such answers by hand. In the rest of the course about 180 sentences, rewrites and questions have an English with am, is or are + “-ing”, no word for the future, and no form with *stare*.
- Proposal: in a sentence, a reply or a question, when an answer is refused and has *stare* + a gerund, put the plain present in its place (the verb tables have it, `progressiveForms` and `gerundOf` give the way back) and try again, with the note “right: stare + gerund stresses right now”. Only where the item's English has be + “-ing” and no time word for a plan, and never for the verbs in `STARE_SKIP`.
  - Must accept: *Sto aspettando Marco.*; *Lo sto aspettando.* and *Sto aspettandolo.* for *Lo aspetto.*; *Che cosa stai dicendo?* for *Cosa dici?*
  - Must refuse: *Sto partendo domani.* and *Stiamo cucinando stasera* (a plan); *Sto studiando italiano da tre mesi* only if the item is about the present with *da* (it is right, so better accepted with a note); *Sto restando in un albergo*, *Sto abitando qui*, *Sto avendo* (states); any item that asks for the plain present by name; *Sono aspettando.*
- Status: done in 9.68 (Grant: yes), the other way round: `inProgress` builds the *stare* + gerund forms of the accepted answers and compares, so the pronouns' two places and the *congiuntivo* (*È strano che Paolo non stia rispondendo*) come with it. With *da* it is right. A reason for each refusal; rewrites and blanks still want the plain present. 96 questions took it that had none, 94 more take more ways of saying it. Not covered: *stavo* + gerund for “was -ing” (B-33)

### B-32 A verb's ending that a slip forgives (S)
- Kind: answer checker
- Seen in: u03, 28 December 2026, by the reader of 9.68 (`re-u03-t01`, `s-u03-t01`)
- Problem: *Abitono a Bologna* for *Abitano*, and *Ordinono*, *Mangiono*, are forgiven as a slip (“Check the spelling”), though *-ano* or *-ono* is what the unit teaches. *Parlono* itself was refused already, by luck and with no reason: `t-u03-z18` shows it as a mistake to correct, so the app took it for a word it knows.
- Proposal: as `gerundEnd` does for *-ando* and *-endo*: when the one letter that differs is the vowel before the last syllable of a *loro* form (*-ano*, *-ono*), or more widely in any ending of a verb, it is a mistake, with its reason.
  - Must refuse: *Abitono qui*; *Prendano il treno* for *Prendono* (a real form already, so refused today).
  - Must go on accepting: a slip in the stem (*Abtano*).
- Status: done in 9.69 (Grant: yes), as the wider of the two: any ending that belongs to another group of verbs is a mistake, with its reason (`verbEnd` in `index.html`): *abitono*, *parlete*, *parlevo*, *parlarò*, *parlessi*. A form that is a real word (*Prendano* for *Prendono*), refused before too, now has its reason. What it leaves is B-34.

### B-33 *stavo* + gerund for “was -ing” (S)
- Kind: answer checker
- Seen in: u03, 28 December 2026, and u05, 28 December 2026
- Problem: *Stavo dormendo* is as right as *Dormivo* for “I was sleeping”, and is taken only where an item lists it (the units on the past do so in places).
- Proposal: `inProgress` for the *imperfetto*, where the English has was or were + “-ing”; not with a length of time (*Ho dormito per due ore*).
- Measured in u05: only 24 questions of the course have “was” or “were” + “-ing” in their English, and 13 of them lacked *stavo* + gerund; the seven where it is right now list it, so a rule would gain little.
- Status: open

### B-34 The endings a slip still forgives in a verb (S)
- Kind: answer checker
- Seen in: u03, 28 December 2026, while doing B-32, and u05, 28 December 2026
- Problem: `verbEnd` knows the endings that say who and when. Three others with the same idea behind them are still forgiven as a slip: a participle's (*Ho mangiuto*, *Ho vendito* for *venduto*), an infinitive's (*Voglio mangiere*, and on a card *vendire* for *vendere*), and an ending with a letter missing rather than changed (*Parlamo* for *Parliamo*, *Parlerano* for *Parleranno*).
- Proposal: the participle after a form of *avere* or *essere*, as `verbEnd` does; the infinitive only where the item isn't a flashcard, or ask Grant; *-amo* for *-iamo* as a mistake, and a single *n* or *m* in the future and the condizionale to be decided.
  - Must go on accepting: a slip in a noun or an adjective that looks like a participle (*il vestato* for *il vestito*).
- From u05: a future or condizionale built on the whole infinitive is forgiven too, where a sentence is translated: *saperò* (*saprò*), *poterò*, *vederemo*, *averai*, *caderai*, *andaremo*, *venranno*. It is the very mistake the lesson on irregular future stems is about. Must be refused, with the reason (“the future stem of sapere is sapr-”); must go on accepting a slip elsewhere in the word (*sparò* aside, which is another word) and the regular futures (*troverò*, *metterò*). `VERB_GYM` has every verb's right forms, so the wrong ones can be built. Asked of Grant as question 1 of the review of Unit 5.
- Status: open

### B-36 The pronoun on either side of a modal (M)
- Kind: answer checker
- Seen in: u04, 28 December 2026 (26 answers of this kind added by hand, in a dozen items)
- Problem: *Mi può dare una mano?* and *Può darmi una mano?* are the same question, and so are *Non la posso aprire* and *Non posso aprirla*, but an item takes the second only if someone listed it.
- Proposal: in a whole sentence, when an answer is refused, move one unstressed pronoun between its two places round a form of *potere*, *volere*, *dovere*, *sapere* or *cominciare a*, *riuscire a*, and compare again, as `oneTwin` does for *stasera*.
  - Must accept: *Può darmi una mano?* for *Mi può dare una mano?*; *Devo farlo oggi* for *Lo devo fare oggi*; *Ci possiamo sedere?* for *Possiamo sederci?*
  - Must refuse: *Mi può darmi una mano?* (both places); *Posso lo aprire*; the other place in a rewrite or a word to place whose task is the place of the pronoun (u13), and in a blank; *mi piace* and the reflexives after *fare*, *lasciare*, *vedere*, where the two places mean different things.
- Status: done in 9.71 (Grant: yes), for a translation, a reply, a question and Word order, and with *continuare a*, *andare a*, *venire a*, *tornare a*, *finire di* and *stare per* too (`pronounPlaces` in `index.html`). *riuscire a* and *provare a* are left out: the Accademia della Crusca calls the pronoun in front of them uncertain or plainly unacceptable. Both places at once and the pronoun between the verbs are refused with the reason. The cases are in `tools/test-rules.js` (3u). What it leaves out is B-41.

### B-37 *A me piace* for *Mi piace*, and what is liked first (S)
- Kind: answer checker
- Seen in: u04, 28 December 2026 (18 items took one order or one pronoun and refused the other)
- Problem: *Mi piace la pizza*, *A me piace la pizza* and *La pizza mi piace* all say I like pizza, and which of them an item took was chance.
- Proposal: for a sentence whose verb is a form of *piacere*, *sembrare*, *parere*, *dispiacere*, *servire*, *mancare* or *interessare* with an unstressed pronoun, take *a me*, *a te*… for the pronoun, and the subject in front of the pronoun.
  - Must accept: *A me piacciono i gatti*, *I gatti mi piacciono* for *Mi piacciono i gatti*; *A noi non piace il freddo* for *Non ci piace il freddo*.
  - Must refuse: *A me mi piace* (common in speech, counted as a mistake at school); *Me piace*; *Io piace la pizza*; a changed verb (*A me piace i gatti*).
- Status: done in 9.71 (Grant: yes), in the same exercises as B-36 (`likingWays`; the cases are in `tools/test-rules.js`, 3v). *sembrare*, *parere* and *bastare* take *a me* but not the subject in front; *dispiacere* takes neither, since *Mi dispiace* is a set phrase. One way only: an item that lists just *A me piace la pizza* wants the stress. With B-36, 240 more right answers in 112 items.

### B-41 The two places of a pronoun: what 9.71 leaves out (M)
- Kind: answer checker
- Seen in: the work on B-36, 28 December 2026
- Problem: two cases still have to be listed. In a compound tense the auxiliary can change with the place (*Ho dovuto alzarmi* and *Mi sono dovuto alzare*) and the participle agrees with a pronoun in front (*Non ho potuto aprirla*, *Non l'ho potuta aprire*). And *si* is only moved off the infinitive by hand: *Vuole sedersi?* and *Si vuole sedere?* are the same question to someone called *Lei*, but *Si può entrare?* is “can one”, and has no other place.
- Proposal: for the first, build the other form from the verb's `aux` and `pp` in `VERB_GYM`; for the second, move *si* only where the item's English says *you*, *he* or *she* and the infinitive is of a verb the course has as reflexive. Look at the pronouns and compound tenses units (u13, u20) first: most of their items list both already.
- Status: open

### B-44 A subject pronoun in the middle of a sentence (S)
- Kind: answer checker
- Seen in: u05, 28 December 2026 (points 1.18, 2.26, 3.34, 7.45 and 8.41 of its review)
- Problem: *Io ho mangiato una pizza ieri* is taken, *Ieri io ho mangiato una pizza* isn't, nor *Mentre io leggevo…*, *Quando io avevo dieci anni…*, *A che ora parte Lei domani?* A unit on the past is full of sentences that open with a time word or have two halves.
- Proposal: in a translation, a reply and a question, a pronoun just before a verb that already shows the same person can be left out of the comparison, wherever it stands, and just after the verb in a question.
  - Must accept: *Ieri io ho mangiato una pizza*; *Mentre io cucinavo, lui leggeva*; *A che ora parte Lei domani?*
  - Must refuse: a pronoun of another person (*Ieri lui ho mangiato*); *lei* or *lui* where the listed answer leaves it out and the English says the other (*Mentre lei leggeva* for “while he was reading”); a pronoun in a blank or a rewrite, which ask for exactly what they name; an object (*Ho visto lui*).
- Status: open. Asked of Grant as part of question 2 of the review of Unit 5

### B-45 Figures for hours, ages and prices (M)
- Kind: answer checker
- Seen in: u05, 28 December 2026 (seven sentences), and u07 when it was bulked
- Problem: *Finisco alle 6*, *La cena è costata 100 euro*, *Il nonno è morto 2 anni fa* are how such things are usually written, and are refused where the item has the word.
- Proposal: outside the numbers and time units, read a number in figures as its word before comparing, with a note (“In words: sei”).
  - Must accept: *alle 6* for *alle sei*; *100 euro*; *trent'anni* as *30 anni*.
  - Must refuse: figures in the numbers unit (u07), the time unit (u15) and any item that asks for a number in words; *1* for *un* or *una* (*Ho 1 gatto*).
- Also seen in u07, 31 December 2026. From 9.76 the refusal gives its reason in every unit (“Write the number in words here: 6 is sei”), so the learner no longer wonders; whether to take the figure is asked of Grant in that review's log (question 1).
- Status: open

### B-46 *da bambino*, *da piccolo*, *quando ero bambino* (S)
- Kind: answer checker
- Seen in: u05, 28 December 2026 (about ten items; also `s-u10-x11`, `s-u20-15` and `s-u22-06`)
- Problem: the four phrases (with *quando ero piccolo*) say the same, agree with the same person and can open or close a sentence, so one sentence has sixteen right versions, and each item lists a different part of them.
- Proposal: as `TWINS`, one phrase for another of the same gender and number in a whole sentence; and the phrase, or another time phrase the English has at the edge of the sentence (*ieri*, *domani*, *ogni estate*), taken at either end.
  - Must accept: *Andavo al mare tutte le estati da piccola* for *Da piccolo andavo al mare tutte le estati*, where the English is “I”.
  - Must refuse: the phrase in another number (*da bambini* for “as a child, I”); *quando ero giovane*, which is later in life; a time phrase moved into the other half of a sentence with two verbs.
- Status: open. Asked of Grant as part of question 2 of the review of Unit 5

## Checks a script could make

### B-06 A grid's answer standing in the same row (S)
- Kind: check
- Seen in: u01, 24 December 2026 (one row of `gr-u01-w01` corrected; the same was corrected by hand in 9.38 and 9.39), and u06, 30 December 2026 (`gr-u06-w09`, one row corrected)
- Problem: a box whose answer is printed in a given cell of its row asks for nothing: 82 boxes in 41 of the 334 grids. In some, that the word doesn't change is the point (`gr-u01-v08`, `gr-u06-w09`: *rosa*, *blu*, *viola*).
- Proposal: list them once, decide each by hand, then a check in `tools/check-content.js` with the deliberate ones named.
- Status: open

### B-07 Typed options one letter from the right answer (S)
- Kind: check
- Seen in: corrected by hand in the units on irregular verbs (9.41), past and future (9.42) and nouns (9.65: *Quattro arancie* in `re-u02-z07`, *due albergi* in `re-u02-w09`) and regular -are verbs (9.67: two of the three wrong options of `re-u03-08`)
- Problem: where a question is chosen first and typed later, a wrong option one letter away from a right answer can be forgiven as a slip when typed.
- Proposal: `tools/test-course.js` could type every wrong option at the boxes where the item is typed, and fail if it is accepted as a slip. The other way round needs a look too: an accepted answer one letter from a wrong option is the one the panel shows for it, and may contradict the note (*Giochi al calcio?* beside *Giochi il calcio?* in `aq-u03-w22`, taken back in 9.67). At 9.69 nine replies take one of their own wrong options when it is typed: `re-u04-03` (*veno*), `re-u04-w08` (*Stano*), `re-u05-05` (*Anderò*), `re-u07-01` (*ventiotto*), `re-u08-04` (*lentomente*), `re-u08-07` (*pocchi*), `re-u09-w04` (*Depende*), `re-u10-11` (*Dall'aeroporto*, from the airport, for *All'aeroporto*) and `re-u21-03` (*un pò*). The simplest cure is in the app: an answer that is one of the item's wrong options is never a slip, and shows that option's note.
- Done: that cure, with the option's note after a typed answer too, and a check in `tools/test-rules.js` (3t) that types every wrong option of every reply and question. The other way round is still for the eye: an accepted answer one letter from a wrong option may contradict its note.
- Status: done in 9.70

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

### B-25 Spot the mistake where a word is missing (S)
- Kind: exercise type
- Seen in: u02, 26 December 2026 (`sp-u02-w16` *Cani sono fedeli*, `sp-u02-w18` *Caffè italiano è buono*), and u19, 30 December 2026 (`sp-u19-08` *Loro madre è inglese*, `sp-u19-15`, `sp-u19-21`, `sp-u19-w07`, `sp-u19-w13`, `sp-u19-w14`, `sp-u19-w15`, `sp-u19-w20`: the learner taps *Loro*, types the missing *La*, and is refused)
- Problem: the exercise asks which word is wrong; here none is, an article is missing, and the learner has to guess that the noun stands for the gap. The panel then says “it should be I cani”.
- Proposal: a line of its own for these (“A word is missing: tap the word it goes before”), when the fix ends in the wrong word itself; the tapping stays as it is. First count them in the course: `fix` = something + `wrong`.
- Also (u19): a line of its own would give the answer away, so the hint could be one for every Spot the mistake: “tap the wrong word, or the one with a word missing before it”. And typing only the missing word could be taken, or get a note of its own.
  - Must accept, after *Loro* is tapped: *La loro* and, with the note “La is the missing word: La loro”, *La*.
  - Must refuse: *Il*, *Loro*, and *La* where the fix is another word altogether.
- Status: open

### B-35 A fault whose text has gone is noticed too late (S)
- Kind: check
- Seen in: 28 December 2026: 9.69 rewrote the line that the fault `medichi-forgiven` changes, and only the hour-long run on GitHub noticed, after the merge
- Problem: `tools/test-the-tests.js` replaces exact text in `index.html`. When that text changes, the fault tests nothing until it is written again.
- Proposal: a check in the quick tests (`npm run test:quick`) that the text of every fault is in its file exactly once. It takes under a second, as it runs no suite.
- Status: done in 9.73: `node tools/test-the-tests.js --texts`, which the content check runs. It found one at once, whose text the review of Unit 6 had just changed

### B-48 English named in a note without quotation marks (M)
- Kind: check, course-wide content
- Seen in: u05, 28 December 2026 (143 notes in 83 items, put right by hand in 9.72); the same was done by hand in u01 to u04
- Problem: *sapevo means I knew* and *would like is the condizionale* read as broken English. B-11 stopped straight quotation marks; nothing notices when there are none. A rough search (a note with “means”, “is” or “would be” followed by *I, you, he, she, we* or *they* and a word, outside quotation marks and brackets) finds about 330 items: most in u20 (67), u18 (36), u13 (31), u14 (28), u01 (27), u12 (23) and u03 (20).
- Proposal: put each unit's right in its own review, with the search as a “worth a look” of the content check; once a unit is clean, make it a problem there. Each has to be read: a script alone broke several sentences in u04.
- Also seen in u06, 30 December 2026: about 90 notes and explanations put right. The content check now holds a stricter search (`unquoted`: also after “for”, “not”, “say” and an equals sign, and single words after “means”): a problem in the units named in `QUOTED_UNITS`, so far u06, and only counted elsewhere, 995 notes at 9.73. By that search u01 to u05 aren't clean either (about 65, 5, 35, 25 and 18 with “means” alone).
- Also seen in u19, 30 December 2026: put right in 163 items there and 31 places of its lesson, and `u19` added to `QUOTED_UNITS`. A script put the marks in and every sentence was read again.
- Also seen in u07, 31 December 2026: put right in 87 items and the unit's notes, and `u07` added to `QUOTED_UNITS`.
- Status: open: when a unit is reviewed, put its notes right and add it to `QUOTED_UNITS`

## Course-wide content

### B-23 Near-repeats in Unit 2 (M)
- Kind: course-wide content
- Seen in: u02, 26 December 2026
- Problem: right as they stand, but close to another item: `en-u02-z07`, `en-u02-z09`, `en-u02-z11`, `sp-u02-z04`, `sp-u02-z07`, `t-u02-z02`, `t-u02-z17`, `g-u02-z09`, `g-u02-z12`, `g-u02-z14`, `s-u02-z09`, `gr-u02-w35`.
- Proposal: as for Unit 1 (B-14): new sentences in their place, their progress joined to the item each repeats, spent on the unit's thinnest sections: Every noun has a gender (11 items), Same word, different meaning (20), When Italian uses the article (23), The article follows the next word (24); the others have 26 to 95.
- Status: done in 9.66: the twelve gone, their progress joined to the item each repeats, and twelve new questions on the four sections named

### B-28 Near-repeats in Unit 3 (M)
- Kind: course-wide content
- Seen in: u03, 27 December 2026
- Problem: right as they stand, but close to another item. 26 to replace: `t-u03-z01`, `t-u03-z23`, `sp-u03-22`, `t-u03-z04`, `sp-u03-04`, `t-u03-z20`, `t-u03-z03`, `t-u03-z06`, `g-u03-x02`, `g-u03-z18`, `sp-u03-w12`, `mu-u03-w14`, `en-u03-w07`, `t-u03-z13`, `t-u03-z24`, `sp-u03-23`, `t-u03-z10`, `s-u03-z12`, `g-u03-z12`, `t-u03-z16`, `s-u03-z55`, `sp-u03-24`, `t-u03-w24`, `sp-u03-11`, `en-u03-09`, `t-u03-z21`; the review's log has a suggestion for most. Four more can stay (`s-u03-z37`, `pl-u03-w13` and `pl-u03-w15`, `so-u03-06`, `v-pane`).
- Proposal: as for Units 1 and 2 (B-14, B-23): new questions in their place, their progress joined to the item each repeats, spent on the unit's thinnest sections: Verbs, infinitives and the three families (4 items), Everyday -are verbs by theme (11), The infinitive on its own (16), Where the stress falls (19); the others have 26 to 87.
- Status: done in 9.68 (Grant: yes): the 26 gone, their progress joined to the item each repeats, and 26 new questions (`…-u03-t01` to `-t04`) on the four sections named, now 10, 26, 23 and 17 items. Grant also said yes to doing this without asking: from now on a review replaces its own near-repeats, up to about 25 a unit, and tells Grant

### B-27 The other gender where the English doesn't say (M)
- Kind: course-wide content, check
- Seen in: u02, 26 December 2026 (about 20 items: *La poetessa è famosa*, *Le cuoche sono brave*, *la psicologa*), and u06, 30 December 2026 (about 60 answers added by hand: *Siamo stanche*, *qualche amica*, *Chi è la studentessa migliore?*)
- Problem: *The poet is famous* can be a woman. Where an item lists the man only, a right answer is refused. Done item by item in Unit 2; the other units have the same sentences.
- Proposal: a script that lists the sentences, replies and questions with a noun that has a form for a woman (from the glossary: *-tore/-trice*, *-essa*, *-o/-a*, one-form nouns) or an adjective about *I*, *you* or *they*, whose English names no sex, and whose accepted answers hold one gender only; then a reading by hand, since a bracket or a name often settles it.
- Status: open

### B-10 Copies of a word with different meanings (M)
- Kind: course-wide content
- Seen in: u01, 7 December 2026 (68 of its words had a copy with another meaning or note)
- Problem: a word in two units is one card to the learner. In 9.63 the copies of the words changed in Unit 1 were brought into line; at 9.63, 32 of the 144 grammar words with copies still list different meanings, and 21 ask for the Italian with a different first meaning. Some are meant (*volta*: time, and time as occasion; *chi*: who, and the person who); others not (*subito*: immediately, right away; *allora*: so, then).
- Proposal: one pass over the 32, then a "worth a look" line in the content check, with the deliberate ones named.
- Also seen in u02, 26 December 2026: a unit's word and its flashcard in a pack with different meanings (*la lezione*: class; *la strada*: way; *il tema*: topic): right in one place and refused in the other. The words of Unit 2 were brought into line in 9.65. The same check can compare each unit word with its pack card; what matters is a first meaning of one that the other refuses.
- Also seen in u03, 27 December 2026: *bene*, *adesso*, *spesso*, *tornare* and *giocare* brought into line in 9.67. `VERB_GYM` still has narrower meanings than the unit's cards for *ricordare*, *chiamare*, *preparare*, *prenotare*, *attaccare* and *portare*: add it to the comparison.
- Also seen in u06, 30 December 2026: about 45 of its words refused a meaning their flashcard takes (*carino*: pretty, cute; *largo*: broad); brought into line in 9.73, both ways where a word had it wrong.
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
- Seen in: u01, 24 December 2026, and u02, 26 December 2026, both by the reader of the screens (*il fine = the aim*; *an -a noun*), and u03, 27 December 2026 (*A town takes a, a country in*; *A sport takes a after giocare*: the preposition *a* reads as the English one), and u04, 28 December 2026, by the reader of the screens (*So is right*, *non riesco a is trying and failing*), and u06, 30 December 2026 (*joined by e*, `t-u06-t02`; *molto is*)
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
- Seen in: u01, 24 December 2026, and u02, 26 December 2026 (`v-u02-x-dialogo`: a note about the plural after a question on the article), and u05, 28 December 2026 (a verb asked in the present shows “Participle letto”, or “takes essere”, from its note), and u06, 30 December 2026 (`v-u06-ragazza`, `v-u06-libro`, `v-u06-professore` open “Agreement: the basic rule” after an article or a plural)
- Problem: a word has one lesson section, whatever the exercise asks. Miss *un'infermiera* and Read the rule opens What *essere* is used for (jobs without an article); miss *gli amici* and it opens Adjectives agree. In the same way a word's note is shown after every exercise: the plural of *amico* after its meaning.
- Proposal: for the article and plural exercises, open the section on articles or plurals in Unit 2; for the note, a mark for notes that are only about the plural.
- Status: open. In 9.65 a wrong article is explained by its own rule on the panel (“You chose lo: …”), which was the worst of it; the section and the note are still the word's, whatever was asked

### B-16 A long answer panel doesn't show that it scrolls (S)
- Kind: interface
- Seen in: u01, 24 December 2026 (12 of the 31 kinds of screen pictured), and u04, 28 December 2026 (`dl-u04-w05`: the last line of the conversation and all the reasons are below the edge, with no sign of it), and u05, 28 December 2026 (10 of 45 pictures: a verb's table seems to end at *noi*, a note stops in the middle of a sentence), and u06, 30 December 2026 (`dl-u06-w04`, `gr-u06-w18`, `aq-u06-t01`), and u19, 30 December 2026 (`dl-u19-w03`, `dl-u19-t01`: the five lines end exactly at the edge, and the reasons are all below it; its reader suggests putting the reasons above the conversation)
- Problem: the panel stops at about 500 pixels and its text scrolls inside. Where the cut falls between two lines nothing shows that there is more, and Read the rule and Flag this item may be out of sight.
- Proposal: a soft edge above Continue while there is more below. Must keep the contrast rules in both themes.
- Status: open

### B-17 Agreement questions whose answer is the word in the bracket (S)
- Kind: exercise type
- Seen in: u01, 24 December 2026, and u06, 30 December 2026 (`v-u06-y-giallo`; *stesso* and *certo*)
- Problem: *il signore ___ (simpatico)*: a quarter of these exercises (half with an *-e* adjective) want the word exactly as printed.
- Proposal: choose a feminine or plural noun more often, but not always: that nothing changes is worth meeting too. `agreementDrill`; the course sweep covers it.
- Status: open

### B-18 A long list of "also right" answers (S)
- Kind: interface
- Seen in: u01, 24 December 2026, and u02, 26 December 2026 (16 lines in `re-u02-w12` and `aq-u02-w11`, also when the answer was chosen, not typed)
- Problem: after a reply or a question the panel lists every other accepted answer, up to 15 that differ by a word.
- Proposal: show the three that differ most, with "and 9 more" to open the rest.
- Status: done in 9.66 (`otherAnswers`), also for a rewrite, a clock time, an added word and a translation

### B-19 The formal *Lei* called *lui/lei* in a note (S)
- Kind: interface
- Seen in: u01, 24 December 2026
- Problem: in *Lei è pronta, signora?* the note on the wrong tile says "siete is the voi form; the subject is lui/lei (è)": the subject is *Lei*, you.
- Proposal: in `nearMisses`, name *Lei* where the item's English says you.
- Status: open

### B-20 A noun's exercise with answers of different kinds (S)
- Kind: exercise type
- Seen in: u01, 24 December 2026, and u03, 27 December 2026 (`v-pane`, *bread*, offered beside *well*)
- Problem: Which word means city? offered *città* with three people (`v-u01-y-citta`), so the ending and the sense give it away.
- Proposal: in `distractorsFor`, prefer nouns of the same sort. The content has no such label; a first step is to prefer words linked to the same lesson section or that are often mixed up.
- Status: open

### B-24 “Which of these say…” with its English in quotation marks (S)
- Kind: course-wide content
- Seen in: u02, 26 December 2026
- Problem: *Which of these say: She's Italian too, like him?* runs the question into the sentence, so a statement seems to be asking something. 167 of the course's 168 questions of this kind are worded so; the other has quotation marks (*Which of these say “Speak up!”?*).
- Proposal: a scripted edit of the 167 prompts: *Which of these say “She's Italian too, like him”?*, keeping a question mark that belongs to the sentence, and the content check to refuse the colon from then on. `tools/test-ui.js` measures the longest.
- Status: done in 9.66, together with the English and the lines of speech named in other prompts, tasks and cues (371 questions in all); the content check refuses the colon

### B-30 The answer panel says the same thing twice (S)
- Kind: interface
- Seen in: u03, 27 December 2026, by the reader of the screens, and u05, 28 December 2026 (`pl-u05-w09`, `mu-u05-w23`: a note and the explanation in nearly the same words), and u06, 30 December 2026 (`sp-u06-25`: “No mistake:” twice; `aq-u06-t01`), and u07, 31 December 2026 (`sp-u07-21`: “No mistake” three times over; `v-u07-numero`: the plural given three times)
- Problem: after a sentence with no mistake, the answer line says “No mistake: … is right as it stands.” and the explanation opens with the same words (149 items begin “No mistake:”, 26 “Right as it stands:”). After Make it plural, “la musica → le musiche” repeats the answer above it, while the hard part, the *h*, is explained only when the slip was about the *h*. In Spot the mistake a second right answer is a fragment (“Also right: Il nuoto”) under a whole sentence.
- Proposal: leave out a leading “No mistake:” or “Right as it stands:” where the panel is drawn; for a noun in *-ca* or *-ga* say why the *h* is there in place of the arrow line; build each other fix into its sentence, as the answer line does.
- To take up with it (u06): after Fill the grid the panel draws the whole table again under the corrected one, which pushes the reasons out of sight (`gr-u06-w18`).
- Status: open

### B-31 Match the pairs: the two columns drift apart (S)
- Kind: interface
- Seen in: u03, 27 December 2026 (`ma-u03-w03`), and u06, 30 December 2026 (`ma-u06-w02`)
- Problem: when a tile on the right wraps to two lines (*Anna a cucinare*), only the right column grows, so the rows of the two columns no longer line up.
- Proposal: lay the two columns out as one grid, so that both tiles of a row have one height.
- Status: open

### B-26 One style for the lines round an exercise (S)
- Kind: interface
- Seen in: u02, 26 December 2026, and u03, 27 December 2026, by the readers of the screens, and u04, 28 December 2026 (*Finalmente … a capire!: riuscire* after a sort, and *These work: … / · …* with a stray dot where a line begins), and u06, 30 December 2026 (`mu-u06-w30`, `re-u06-w10`: notes that begin without a capital)
- Problem: small lines differ from one kind of exercise to another: some begin with a capital and some don't, some end in a full stop, and the other right answers are led in by “Also right:”, “also right:” or nothing.
- Proposal: list every such line in `index.html`, choose one style (a capital, no full stop on a label), and change them together. The tests that read the lines have to follow.
- To take up with it (u03): “Tick every one that works” and “These work:” under a question such as *Which of these are infinitives?*, where “Tick every right one” would fit every prompt; and *(formal)* inside the quotation marks of what someone says (55 replies): “Good evening, what would you like?” (formal), moved where the line is drawn, not in the data, which the checker reads.
- Status: open; from 9.66 the other right answers are always led in by “Also right:”, and from 9.67 the other meanings of a word too

### B-38 The speaker beside a sentence with a word missing (S)
- Kind: interface
- Seen in: u04, 28 December 2026, by the reader of the screens (`pl-u04-w03`, `pl-u04-w06`)
- Problem: in Where does it go? and Add it, the speaker on the question reads the sentence without its word. Where the word is an adverb that is good Italian; where it isn't (*Non riesco trovare il telefono*, *La lezione sta finire*), the learner hears a mistake read out in a good voice.
- Proposal: leave that speaker out where the sentence is wrong without the word (a flag on the item, or by the word: *a*, *di*, *per*, *che*, *non*), and keep the panel's, which reads the whole sentence. The interface test counts the speakers.
- Status: done in 9.71 (Grant: yes), by the word: the words a sentence can do without are listed in `SPARE_WORD` in `index.html`, and only 161 of the 385 questions keep their speaker. A new word that isn't in the list has none, which is the safe way round.

### B-39 “Complete the endings” where the whole verb is missing (S)
- Kind: interface
- Seen in: u04, 28 December 2026, by the reader of the screens (`en-u04-11`; about 26 of the unit's 34)
- Problem: the exercise is called Complete the endings, but in many items a box wants a whole word (*Oggi {fa} freddo*), and only the empty box says so.
- Proposal: call it Complete the sentence where every box is a whole word (a space or an apostrophe before the brace). The name is also in the guide, in Stats and in the tests.
- Status: done in 9.71 (Grant: yes), wherever at least one box wants a whole word (353 of 591 items), since “endings” is wrong for that box. Stats counts both together, as “Complete the endings or the sentence”.

### B-40 The panel of an irregular verb (M)
- Kind: interface
- Seen in: u04, 28 December 2026, by the reader of the screens (`vb-scegliere`, `vb-andare`, `s-u04-z61`)
- Problem: after a conjugation the six forms are listed in a sentence (“scegliere is irregular in the presente, so its forms are memorised: …”) and again in the table under it. And after *Mi dispiace* the table gives *dispiaccio, dispiaci…*, from which a beginner may conclude that “I'm sorry” is *io dispiaccio*.
- Proposal: leave the list out of the sentence where the table follows, in plainer words (“scegliere is irregular in the present: learn its forms by heart”); and for the verbs used mostly in the third person (*dispiacere*, *convenire*, *parere*, *bastare*…) show *mi dispiace, ti dispiace, le dispiace…* instead of the table.
- Status: the second half done in 9.71 (Grant: yes), for *piacere*, *dispiacere*, *mancare*, *parere*, *sembrare* and *mi va* in a sentence with the pronoun (`toWhomHtml`; 17 sentences). The first half is B-42.

### B-42 The forms given twice after a conjugation (S)
- Kind: interface
- Seen in: u04, 28 December 2026 (the first half of B-40)
- Problem: “scegliere is irregular in the presente, so its forms are memorised: scelgo, scegli…” stands above a table with the same six forms.
- Proposal: a shorter sentence where the table follows (“scegliere is irregular in the present: learn its forms by heart”). The same sentence (`verbWhy`) is used by the Verb sprint and after a fill-in-the-blank, and the sprint shows no table, so there the list has to stay. `tools/test-rules.js` holds its words.
- Status: open

### B-47 The panel after a conjugation, and a table without a name (S)
- Kind: interface
- Seen in: u05, 28 December 2026, by the reader of the screens (`vb-u05-x-rispondere`, `s-u05-z64`)
- Problem: after a wrong form the answer underlines *lui/lei* as well as the verb, as if the learner had left the pronoun out. The heading *rispondere · lui/lei · futuro* breaks after a dot, and says *futuro* where the panel says *futuro semplice*. And after a sentence with *era uscita* the table *ero, eri, era…* stands with no name, under a sentence about *uscire*.
- Proposal: compare only the verb form; keep each dot with the word after it; one name for the tense; and a heading on the table (*essere · imperfetto*). The Verbs test and `tools/test-rules.js` read some of these lines.
- Status: open

### B-49 Sort the words doesn't say what to do (S)
- Kind: interface
- Seen in: u05, 28 December 2026, by the reader of the screens (`so-u05-06`, `so-u05-w09`), and u06, 30 December 2026 (`so-u06-t01`)
- Problem: the other tapping exercises have a line that says what to do; Sort has only its question (“Which past?”), and its choices, grey on grey, look switched off.
- Proposal: a hint (“tap the right one for each”), and the unanswered choices drawn as buttons.
- To take up with it: after Match the pairs is finished, nothing shows which pair was missed; and a grammar question's panel has no loudspeaker for an Italian answer, as every other kind has.
- Status: open

### B-50 “X agrees with…” after a wrong choice (S)
- Kind: course-wide content
- Seen in: u06, 30 December 2026, by the reader of the screens (`sp-u06-15`, `mu-u06-w30`, put right there)
- Problem: “You chose mio: mio agrees with la borsa” reads as if *mio* were right. The rule meant is “has to agree with”. 28 notes in other units have it.
- Proposal: name the noun and the form instead, as Unit 6 does now: “la borsa is feminine: mia”. Find them with a search for a note that opens with the wrong word itself and “agrees”; then a line in `SETTLED`.
- Status: open

### B-51 Where does it go?: the last bar stands after the full stop (S)
- Kind: interface
- Seen in: u06, 30 December 2026, by the reader of the screens (`pl-u06-w19`, `pl-u06-t01`), and u19, 30 December 2026 (`pl-u19-w06`, `pl-u19-t01`, `pl-u19-w07`, `pl-u19-w03`: alone on a line in all four)
- Problem: the last place to tap stands after the full stop, and when the sentence fills the line it drops to a line of its own, where it looks like a stray mark.
- Proposal: keep it on one line with the last word, before the full stop. `tools/test-ui.js` reads these bars.
- Status: done in 9.76: the last place stands on one line with the last word, before the full stop (`.plend`); `tools/test-ui.js` checks it for every such question of the course

### B-52 What does it mean? where the English is the Italian word (S)
- Kind: exercise type
- Seen in: u06, 30 December 2026, by the reader of the screens (`v-u06-x-beige`)
- Problem: “beige: type its meaning in English” holds its own answer. 69 words have a first meaning spelt like the Italian (*film*, *bar*, *hotel*, *radio*).
- Proposal: leave the two meaning exercises out for these words and give them the article, the plural or a sentence. Must leave each word at least one exercise at every box; the course sweep covers it.
- Status: open

### B-53 *lo zaino*: rucksack or backpack (S)
- Kind: course-wide content
- Seen in: u06, 30 December 2026
- Problem: the English of the questions says rucksack in most units and backpack in u02 (nearly always), `s-u19-16`, `re-u19-01` and `re-u18-w18`. Both are right and both are taken as answers for the word, but a learner meets two.
- Proposal: rucksack everywhere, the more British of the two; backpack still accepted.
- Status: done in 9.74 (Grant: rucksack): 16 questions, two lessons and the card of Unit 2; backpack stays accepted, and the content check reports a new one

### B-54 Sort the words with four groups is cramped (S)
- Kind: interface
- Seen in: u19, 30 December 2026, by the reader of the screens (`so-u19-09`, on a screen 390 wide)
- Problem: once marked, “✓ nostro”, “✕ nostra”, “✓ nostre” reach the right edge of their buttons, with about 4 pixels to spare. On a narrower phone or with larger text they may touch it; `tools/test-ui.js` checks that no word breaks in two, not the room round it.
- Proposal: with four groups, less space at the sides of a button, or the tick above the word. Take it up with B-49.
- Status: open

### B-55 Build the rewrite: offer the word that has to change (M)
- Kind: exercise type
- Seen in: u07, 31 December 2026, by the reader of the screens (`t-u07-t03`: *Il biglietto costa sessanta euro*, ten euros more)
- Problem: the spare tiles are words from other sentences, so in a rewrite that swaps one word (*sessanta* for *settanta*) the new word is the only one that could fit, and the question answers itself.
- Proposal: make one of the spare tiles the word of the original sentence that the answer no longer has. It must never build an accepted answer, nor a right one that isn't listed (a rewrite to *noi* whose original is right as well); `tools/test-course.js` checks the first.
- Status: open

### B-56 Put it in order: the speaker falls onto a line of its own (S)
- Kind: interface
- Seen in: u07, 31 December 2026, by the reader of the screens (`dl-u07-w02`)
- Problem: when a line of the conversation just fills the width, the speaker after it drops alone onto the next line, where it seems to belong to the line below.
- Proposal: keep the speaker on one line with the last word, as the last place of Where does it go? is from 9.76 (B-51).
- Status: open

### B-57 Answers that are taken but never shown as the model (M)
- Kind: answer checker
- Seen in: u07, 31 December 2026, by the reader of the changes
- Problem: after a wrong answer the panel shows the listed answer nearest to what was typed. So an answer that is right but not today's form (*il due di giugno*, *il primo di maggio*, *È un quarto alle quattro*) can't be listed: it is shown as the model to someone who typed *il secondo giugno*.
- Proposal: a list on the item (`rare`) whose answers are taken, with a note (“Today usually il due giugno”), but never shown after a mistake, nor used for tiles or Listen and type.
  - Must accept: *Il mio compleanno è il due di giugno.* Must show *il due giugno* after *il secondo giugno*, and after *il secondo di giugno*.
- Status: open; Grant is asked first whether to take *il due di giugno* at all (the review's log, question 2)
