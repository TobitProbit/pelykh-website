# pelykh-website

The site at [pelykh.co](https://pelykh.co): **The One-Surname Theatre**. Six letters with googly eyes
stand on a small stage and sing. Hold a letter and it sings; drag up for a higher note, sideways for a
different vowel. "Start the concert" has them perform *Shchedryk* (Mykola Leontovych, 1916, public domain).
Switching to Ukrainian changes their costumes to П Е Л И Х and sends K on paid leave.

## What is where

| Path | What it is |
| --- | --- |
| `index.html` | The page: markup, styles and the playbill |
| `assets/app.js` | Built script (three.js scene + voices). Generated, do not edit |
| `assets/fonts/` | Rubik Mono One and Cormorant Garamond, self-hosted |
| `src/main.js` | The stage: letters, lights, curtains, roses, tomatoes |
| `src/voice.js` | The singing (Web Audio formant synthesis) and the score |
| `src/copy.js` | Every word on the page, in English and Ukrainian |
| `src/glyphs.js` | Letter outlines, generated from the font by `src/gen-glyphs.mjs` |
| `archive/` | Earlier versions of the home page, kept for history |
| `valuation-course/` | The Young Investor's Guide: six interactive missions. Plain HTML and JS, no build step; all course text is in `app.js` |
| `french/` | **Le Salon**, the family French practice room (`/french/`). See "Le Salon" below |
| `french-course/` | Redirect to `/french/piliers/` (the pillars page moved into Le Salon) |

## Le Salon (`french/`)

| Path | What it is |
| --- | --- |
| `french/salon.js` | The core, loaded (without `defer`) in the `<head>` of every French page. Holds the **catalog** (units and lessons in learning order), progress (XP, daily goal, streak with rest days, per-lesson levels), the one spaced-repetition deck (FSRS), French audio, the optional pronunciation check, and the top bar and pager it adds to every lesson |
| `french/index.html` | The hub: today's goal and streak, the séance button, the path of units with each lesson's level, the method, settings and backup |
| `french/seance/` | Séance du jour: due cards, five lines to say aloud, then the next lesson |
| `french/revision/` | The review deck, all lessons or one (`?l=lesson-slug`) |
| `french/parler/` | Speaking studio, Mode trajet (hands-free) and Écoute (listen-only) |
| `french/lexique/` | Every word and expression, searchable, with "+ Révision" |
| `french/assets/salon.css` | Shared look for the hub, tools and kit lessons |
| `french/assets/kit.js` | The lesson kit (tabs, audio, exercise types). A kit lesson is data passed to `Kit.mount({...})` |
| `french/assets/practice.js` | Review, studio and audio-player widgets, loaded on demand |
| `french/assets/content.js` | Generated list of speaking prompts and lexicon entries. Do not edit |
| `french/echange-43-7/`, `verbes-du-travail/`, `verbes-de-cuisine/`, `expressions-fruitees/` | Self-contained lesson pages with their own engines; a short "Le Salon" block at the end of each script reports answers and exposes `window.SALON_DATA` |
| `french/echange-45/` | Unit hub (warm-up) and seven kit lessons |
| `french/echange-47/` | Unit hub (warm-up) and four kit lessons: faire faire, the past conditional, money, idioms |
| `french/echange-48/` | Unit hub (warm-up) and six kit lessons: the past conditional and si, conditions, conditional vs subjunctive (trigger finder), justice, phone and formal email, comparisons and foot idioms |
| `french/atelier/conditionnel-subjonctif/` | Ateliers: deep-dive page on the present/past conditional and the subjunctive (cheat sheet, 60-verb conjugator, timed trainer, 300+ exercises) |
| `french/piliers/` | B1 → B2 pillars (pronouns, subjunctive, si). `piliers.css` is its compiled Tailwind |

**Adding a lesson** (e.g. Échange 49): make a folder, copy a kit lesson from `echange-48/` as the template,
set `<body data-slug="…" data-lesson="echange-49-…" data-unit="e49">`, then add the unit to `UNITS` and the lesson to
`LESSONS` in `french/salon.js`. Give every exercise set an id unique across the Salon (e.g. `ff_ordre`): the 60-second records are stored per set id. Then rebuild the content index so its speaking prompts and words appear in Parler and Lexique:

```
npm i -D playwright && npx playwright install chromium
node french/tools/extract-content.mjs
```

If you change Tailwind classes in `french/piliers/index.html`, rebuild `piliers.css` with Tailwind 3 (config: the colours
and fonts at the top of that file, content: that file).

Progress is stored per browser in `localStorage` (`salon-v2`, `salon-srs`, `salon-session`). The hub's settings export and
import it as a file. Data from the first Salon (`salon-v1`, `e45-*`, `e437_review`, the cahier pages' weak-word maps) is
migrated on first visit and left in place.

## Changing things

Text changes: edit `src/copy.js`. Anything in `src/` needs a rebuild:

```
npm install
npm run build
```

Then commit `assets/app.js` along with your change. GitHub Pages serves the repository as it is;
there is no build step on the server.

## History

- `archive/2025-pelykh-was-here/` – the original page: a photograph of a carved table, in two languages.
- `archive/2026-mountain-table/` – an interactive mountain scene with a table visitors could carve.
- `archive/valuation-course-2025/` – the first edition of the valuation course (six long-read modules).

## Credits

three.js (MIT). Rubik Mono One and Cormorant Garamond (SIL Open Font License 1.1).
