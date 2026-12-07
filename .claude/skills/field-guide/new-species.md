# New Species

Part of the `field-guide` skill. The index is in `SKILL.md`.

Field Guide's third mode: species formally named in the last few years,
newest first, so a cat named this year sits near the top. Alex asked for
"recently discovered species" sorted newest first and filterable by group
(December 2026).

## Contents

1. [What it shows](#1-what-it-shows)
2. [Where the list comes from](#2-where-the-list-comes-from)
3. [Rebuilding it](#3-rebuilding-it)
4. [Checking it is right](#4-checking-it-is-right)
5. [Decisions](#5-decisions)

## 1. What it shows

- **✨ New Species**, the third mode tab ("✨ New" in a narrow window). Its
  hint reads "What has science named lately?".
- **Cards, newest first**: by year, then the species iNaturalist added last
  (see 5). Each card has the photo, the group badge, the common name (or,
  for most, which have none yet, the scientific name once, in italics) and
  **Named 2026** where the other galleries show sightings.
- **The category tabs** are the same `CATEGORY_TABS` (`categoryTabs.ts`),
  each with its **count** ("Mammals 3"). The count stays when a narrow
  window hides the label. Groups with no tab (sea stars, corals, woodlice)
  show under All only (`tab: 'other'`).
- **The search box filters by name as you type**, scientific or common, and
  the counts follow it. No Track button, no Hotspots, no suggestions.
- **A card opens the Specimen Inspector** (click, Return or Space), with a
  **Named** row and worldwide sightings. Where Else It Lives opens the
  range; Back returns to New Species on the same tab, with the inspector
  open again. Clicking the ✨ tab yourself starts fresh, on All.
- The intro says the year is when the name was published, that most were
  found a while before, and the day the list was built.

| File | Holds |
|---|---|
| `newSpecies.json` | The list: `built`, `from`, and the species newest first. Written only by the build script |
| `newSpecies.ts` | Its types, `loadNewSpecies()` (fetched once a page load, the first time the mode opens, through a `?url` import so the file is hashed and cached), `countByTab`, `matchesQuery`, `formatBuilt` |
| `newSpecies.test.ts` | Checks the file itself (ids unique, years in range, newest first, https photos, a tab each) and the helpers. A bad rebuild fails `npm test` |
| `NewSpeciesView.tsx` | The intro and the cards. The tabs and search box stay in `FieldGuide.tsx` |
| `new-species.mjs` (in this skill's folder) | The build script, `npm run new-species` |
| `.github/workflows/new-species.yml` | Runs the build monthly and commits the list (section 3) |

`know-how/new-species-check.mjs` proves it in a browser (know-how,
`feature-checks.md`).

## 2. Where the list comes from

`new-species.mjs` builds it in four steps. Each source does the part it is
good at:

1. **Wikidata, through QLever**: every species whose name (P225) has a
   publication year (the P574 qualifier) from this year back five, and an
   iNaturalist id (P3151). Names with a basionym (P566) are left out: those
   only moved an older species to a new genus. A year after this one is
   dropped (bad data), and each iNaturalist id keeps its earliest year.
2. **iNaturalist** (`/v1/taxa/{ids}`, 30 at a time): drops what it calls
   inactive, not a species, or extinct; drops a name iNaturalist files
   under a different name (the year may belong to that one); drops species
   with no photo yet. Adds the photo, its credit, the common name, the
   group and sightings.
3. **Second opinions**: **IPNI** for plants (the year a plant name was
   published, and whether it has a basionym), then **Catalogue of Life**
   (ChecklistBank), or GBIF where it has no record, for every name. A name
   is dropped when one calls it a synonym, when a plant's or fungus's
   author is in brackets (under the botanical code that means the species
   is older and was only moved), or when its year is more than a year off.
   A name too new for any of them keeps Wikidata's and iNaturalist's word.
4. **Sorted and written**: newest year first, then the highest iNaturalist
   id.

How each service behaves (limits, the QLever budget, probes): the `apis`
skill, `species-names.md`.

What the first build kept (2026-12-06): 651 species named 2021–2026 on
both Wikidata and iNaturalist; 322 had no photo yet; 25 failed a second
opinion (mostly cacti moved between genera); 277 kept, then 275 once IPNI
checked the plants (`--recheck`, below). Rebuilding prints the
same breakdown, so compare with this rather than trust these numbers.

## 3. Rebuilding it

**It rebuilds itself every month** (Alex wants no upkeep, 2026-12-06).
`.github/workflows/new-species.yml` runs on the 1st at 06:17 UTC (off the
hour: GitHub warns that schedules at busy times can be delayed or dropped,
and the top of the hour on the 1st is the busiest): it runs
`npm run new-species -- --fresh`, then `npm test`, and only if both pass
commits the list straight to `main` as github-actions[bot] ("New Species'
list was rebuilt for January 2027, with 281 species."). Cloudflare Pages
deploys that commit like any other. So **pull before working on `main`**:
there may be a commit you didn't make.

A month whose sources fail, or whose list fails its tests, ends green with
a warning and keeps the last list: nothing breaks, nobody gets an email,
and the next month tries again. The intro's "List updated" date is the
tell if it has stopped. GitHub pauses a public repo's schedules after 60
days without a commit; the job's own monthly commit (the build date always
changes) keeps it going.

To run it now: `gh workflow run new-species.yml`, then `gh run watch`.

By hand, for a change to the script:

```bash
npm run new-species
```

About four minutes: one QLever query, about 25 iNaturalist calls a second
apart, and one or two second-opinion calls per species. Then:

1. `npm test`: the file's own tests;
2. `npm run new-species -- --spot 30`: a seeded sample against the live
   sources (below);
3. `git diff --stat src/components/Apps/FieldGuide/newSpecies.json`, and
   the printed counts per tab and year: a tab that empties or a year that
   vanishes means a source changed, not that science stopped.

**QLever allows each client 600 s of query time an hour.** The script keeps
its answer for a day (`node_modules/.cache/new-species/`) so a second run
doesn't ask again; `--fresh` asks anyway. If the budget is spent the script
says so: wait an hour.

`npm run new-species -- --recheck` puts the saved list through the second
opinions again and drops what fails, without asking Wikidata. Use it after
improving a second opinion, or when QLever is out of budget: that is how
IPNI's first pass was applied (2026-12-06).

## 4. Checking it is right

`npm run new-species -- --spot 30` takes a seeded sample of the saved list,
asks iNaturalist whether each name is still current, and puts every one
through the second opinions again, printing the authorship each source
gives. "CHECK" marks one to look at.

Confirmed on 2026-12-06:

| Case | Result |
|---|---|
| A sample of 30 | 30 of 30 agree with Catalogue of Life (or have no record yet) |
| Every entry, IPNI included | 275 of 277 agree; the two that didn't are below, and were dropped |
| The tilcayo, *Leopardus tilcayo* | Named 2026, Catalogue of Life "… in Lescroart et al., 2026"; its Wikipedia summary says the study was published in September 2026 |
| *Calotriton arnoldi* | **Dropped**: Wikidata says 2023, Catalogue of Life says 2005 (Carranza & Amat). A Wikidata error the second opinion caught |
| *Eriosyce robusta* | **Dropped**: a 2024 new combination of F. Ritter's older species, (F.Ritter) P.C.Guerrero & Helmut Walter |
| Plant years | IPNI gives the year and date, e.g. *Aciphylla latipinna*, NZ J. Bot., 9 Jul 2026 |
| *Terraria haydenii* | **Dropped by IPNI**: Wikidata says 2024; it was named in 2017 (Phytotaxa) |
| *Dolichostachys elongata* | **Dropped by IPNI**: named by Benoist in 1962; IPNI lists it again in 2022, when the name was re-validated, so the script takes a name's earliest IPNI record |

Catalogue of Life gives no year for most plant names (botanical authorship
has none), which is why plants also ask IPNI.

## 5. Decisions

1. **Built ahead, not live** (Alex agreed, December 2026). Wikidata's own
   query service times out on this query, and the raw answer needs
   cleaning a browser shouldn't do on every visit.
2. **"Newly named", not "newly discovered".** What the sources record is
   the year a name was published. When a species was first seen is
   recorded nowhere reliable, and is often years earlier: the tilcayo was
   known to local people long before 2026.
3. **Five years**, as proposed and approved (ten was the other choice):
   enough to fill most tabs, recent enough to feel new.
4. **Counts on the tabs.** Some groups are thin (in the first build Birds
   had 1, Mammals 3): new birds and mammals really are rare. The count says
   so before the click, so a near-empty tab looks deliberate.
5. **Within a year, the species iNaturalist added last goes first.** The
   names carry only a year. iNaturalist's ids only grow and a new species
   is usually added within weeks of being named, so it is the best order
   on hand; sorting by sightings put well-known splits (the Thai Garden
   Lizard, 4,894 sightings) above the new cat.
6. **Only species with a photo.** About half have none yet, and a card with
   no picture tells a visitor little.
7. **Rebuilt monthly by GitHub, committed without review** (Alex,
   2026-12-06: no upkeep). The tests in `newSpecies.test.ts` are the gate:
   a list that is too short, out of order or malformed is never committed.
   `new-species-check` picks the newest mammal rather than a named species,
   so it keeps passing as the list changes.
