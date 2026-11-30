# The Moral Courtroom

**The Anatomy of Everyday Guilt** — an interactive visual essay about crowdsourced ethics in r/AmItheAsshole.

CSE 478 · Fall 2026  
 Parth Thombre · Krutarth Thakkar · Aditya Byereddy · Parker Conley

## Run locally

No installation or build is needed to view the site. All runtime assets, including D3 and fonts, are bundled.

- Open this folder in VS Code and choose **Open with Live Server** on `index.html`.
- Or run `python3 -m http.server 8000` in this folder and visit **http://localhost:8000**.

Use a local server; opening `index.html` directly as a `file://` URL prevents browsers from loading JSON.

## Experience

The opening is now an eight-chapter, full-screen 3D journey, followed by the original D3 evidence library. The room persists as the camera flies between views and the figures move into new arrangements.

- Enter the courtroom; open one of six attributed real cases, choose a verdict, and compare it with the archive. A 3D categorical balance accompanies the reveal. Case choices and agreement counts last until reload.
- Follow the proportional crowd into verdict groups, then explicitly switch to a real extracted-age sample. Age and topic filters update the room and exact aggregate statistics together.
- Drag the room to orbit; use **Aerial view** to fly overhead. Buttons, chapter navigation, scrolling over the scene, and Left/Right arrows advance the narrative. Focus the scene and use W/S or Up/Down to move closer/farther, A/D to turn. Scroll remains native over text and at the journey's endpoints.
- Continue into the evidence library for a proportional dot plot, age distribution, topic-to-verdict Sankey, normalized bars, age × topic heatmap, vocabulary lollipop chart, score histogram, accessible tables, and CSV exports.

The 3D scene is original, lightweight WebGL with instanced geometry; D3 supplies aggregation, scales, and the supporting charts. All runtime files remain local, with no build step or runtime network dependencies. On browsers without WebGL instancing, a D3 crowd fallback retains the full chapter sequence, voting, filters and evidence links. Reduced-motion mode switches layouts immediately.

### Reference source

The complete GitHub source archive is retained separately in `references/lifeafter/`, including its original license. The user-provided copy also exists at `../lifeafter-main/`. See `references/README.md` for the source modules studied and the implementation mapping. The adapted experience is in `experience/journey.js` and `experience/journey.css`; it does not execute the reference app, load its survey data, analytics, branding, fonts, music, or models.

### Reading the 3D figures

The opening room is illustrative. The verdict and topic scenes use 400 proportional units, allocated by largest remainder; exact statistics come from aggregate counts, not rounded figure counts. The age scenes deliberately switch population: they show every fourth record from the existing seeded 1,600-record age reservoir (400 real sampled posts). Filters hide sampled figures while headline counts use all matching age aggregates. Positions along the age axis encode age; depth is nonsemantic spacing. Neither crowd is a count of jurors. Labels never imply vote margins or causal effects.

## Data and reproducibility

Source: [OsamaBsher/AITA-Reddit-Dataset](https://huggingface.co/datasets/OsamaBsher/AITA-Reddit-Dataset), `cleaned_dataset.csv` (about 680 MB), downloaded November 14, 2026. The raw dataset is linked rather than committed. The small derived dataset, including all displayed aggregate counts, is bundled in `data/aita.json`. Its metadata records the source SHA-256, exact row counts, exclusion counts, sample size, and seed.

Download the CSV from the source, then run:

```sh
python3 scripts/prepare_data.py /path/to/cleaned_dataset.csv
python3 scripts/validate_data.py
```

Python 3.6+ and the standard library are sufficient; preprocessing can take several minutes. It is not needed to run the website.

### Processing rules

- Accept only NTA, YTA, ESH, NAH. Deduplicate IDs. Exclude empty, `[removed]`, or `[deleted]` bodies.
- Extract ages 13–85 only from explicit first-person age/gender or “I am 24 years old” forms within the first 1,400 body characters. This conservative parser misses many forms and can still make mistakes. No age or gender is inferred from a username or from another dataset.
- Assign one primary topic using 11 transparent keyword dictionaries plus Other. Count distinct matches; use dictionary order to resolve ties. This is a heuristic classification and has not received manual accuracy validation.
- Store aggregate verdict counts by age, topic, and age × topic. Use seeded reservoir sampling (seed 478) for 1,600 real extracted-age dots. Jitter has no semantic meaning.
- Count a word once per post across title and body. Lowercase alphabetic words of at least four characters are eligible after a documented stopword filter. Word charts use at least 1,000 posts per word and show `(YTA + ESH) / posts containing word`. These associations are unadjusted and not causal. They are not moral-foundation scores.
- Bin nonnegative post scores into 0–9, 10–99, 100–999, 1,000–9,999, 10,000–49,999, and 50,000+. Scores measure engagement, not verdict votes.
- Retain a small, manually selected set of attributed short case excerpts for the opening interaction. Their original IDs link back to Reddit. They are examples, not a random sample.

The separate demographic dataset in the proposal is **not joined** because an unverified join would produce misleading results. The WIP report’s demo percentages and age thresholds are not treated as findings. NLP moral-foundation axes are omitted pending validation; a score histogram provides the fallback described in the final design sheet.

## The innovative view

The custom **Moral Fulcrum** places the reader’s choice beside the archived verdict using a courtroom balance metaphor. A fixed 10° tilt identifies NTA or YTA; ESH and NAH are level with a center badge. A separate rust token represents the reader’s answer. Innovation is in the case-level, reader-to-archive comparison embedded in a guided-to-exploratory narrative, rather than in claiming that the balance encodes an ethical measurement. It intentionally does not imply vote margin, engagement weight, causal effect, or an objective morality score.

## Validation

Optional development dependencies are only for browser tests:

```sh
npm ci
npm run check
npm test
```

The Playwright configuration uses installed macOS Google Chrome. On other operating systems, remove `launchOptions.executablePath` from `playwright.config.js` and run `npx playwright install chromium` once. Supply a server at port 8000 before testing.

Data checks assert conservation of records across verdicts, topics, score bins, and the age subset; validate word denominators and rates; and inspect sample and case constraints. Browser tests exercise voting/reveal/reset, narrative states, topic linking, all tabs, CSV downloads, tables, the sources dialog, JavaScript/network errors, and horizontal overflow at desktop and mobile widths. Screenshots are written to ignored `tmp/`.

## Accessibility and performance

Semantic page landmarks, skip navigation, keyboard tabs, focusable chart marks and tooltips, accessible chart descriptions, visible focus outlines, reduced-motion support, table alternatives, and CSV exports are included. SVG viewBoxes and responsive layouts support narrow screens. No analytics, accounts, backend, or third-party runtime requests are used.

## Interpretation limits

These are self-selected, one-sided accounts with recorded labels, not verified conflicts or a representative population survey. Verdicts do not contain individual vote shares. Extracted ages and rule-based topics have measurement error. Missing demographics introduce selection bias. Patterns are descriptive and do not establish causality or a universal age tipping point. Full methods are available from the site’s About & data dialog.

## Submission

The folder is a static website and can be served by GitHub Pages from the repository root. Before the course deadline (December 5, 11:59 p.m.), review the website and report, commit the intended final state, push it, and create a GitHub release tagged **v1.0-final**. No release or tag has been created automatically.

The Canvas report should be about 2–4 pages and include the title and names, introduction and dataset description, implementation, explicit innovation justification, discussion, actual team workloads, and references. Team workloads need to reflect work actually performed; they are not inferred by this repository.

## Credits

Narrative references: [The Story of Wagyu](https://y0uk1.github.io/PacificVis2025/) and [The Pudding — Life after death?](https://pudding.cool/2026/10/lifeafter/). The adapted courtroom design, WebGL renderer, procedural characters, and SVG illustration are original. The persistent-room, camera-view, nearby-inspection and story-beat architecture is inspired by Life After; see the reference notes.

D3 v7 and d3-sankey: ISC/BSD licenses included in `vendor/`. Playfair Display and DM Sans: SIL Open Font Licenses included in `assets/`. Original public post excerpts are attributed to their source; no ownership of source posts is claimed.
