# Species names: QLever (Wikidata), Catalogue of Life, GBIF, IPNI, Crossref

Part of the `apis` skill. **The site never calls these.** Only the build
script for Field Guide's New Species list does
(`.claude/skills/field-guide/new-species.mjs`, `npm run new-species`), run
once a month by GitHub Actions (`.github/workflows/new-species.yml`). What
the list is and why it is built this way: the `field-guide` skill,
`new-species.md`.

Every request sends `macos-1999-field-guide/1.0 (personal site;
github.com/ahamelin9/old-macos)` as its User-Agent, never Alex's email.

## What the build uses

| Service | Call | For |
|---|---|---|
| **QLever** (University of Freiburg's copy of Wikidata) | `https://qlever.cs.uni-freiburg.de/api/wikidata?query=…`, `Accept: application/sparql-results+json` | Every species name (P225) with a publication year (the P574 qualifier) and an iNaturalist id (P3151); then a second, small query for the paper each kept name cites (the statement's reference P248) and its DOI (P356) |
| **Catalogue of Life**, through ChecklistBank | `https://api.checklistbank.org/dataset/3LR/nameusage/search?q={name}&limit=5` | Is the name accepted or a synonym; its authorship, year (`combinationAuthorship.year`) and whether it has a basionym (`basionymAuthorship`) |
| **GBIF** backbone | `https://api.gbif.org/v1/species/match?name={name}&rank=SPECIES` | The same, where Catalogue of Life has no record. `authorship` is a string; a bracket at its start marks a basionym |
| **IPNI** (Kew's plant names index) | `https://www.ipni.org/api/1/search?q={name}&perPage=10` | Plants only: `publicationYear`, `basionymStr` (a new combination), `publication` (the journal, abbreviated), `reference` (often the day, in brackets: `[9 Jul 2026]`, or `[2022 publ. 26 Nov 2021]` when the issue is dated later than it came out) |
| **Crossref** | `https://api.crossref.org/works/{doi}` | The naming paper's dates (`published-online`, `published-print`, `issued`, `created`, each `date-parts`) and journal (`container-title`, with `&amp;` left encoded) |

`3LR` is ChecklistBank's alias for the latest Catalogue of Life release.
Match a result on `usage.name.scientificName` exactly: a search for a
species also returns its genus and its subspecies.

## Setup and limits

- No keys.
- **QLever gives each client 600 s of query time an hour** and then answers
  429: "The query was rejected because the queries from auto-… have used up
  their budget". Several runs in an hour (or one slow one) spend it. The
  script keeps the answer a day in `node_modules/.cache/new-species/` and
  says plainly when the budget is spent: wait an hour. The monthly job runs
  on a GitHub runner, a client of its own, so local runs don't spend its
  budget.
- **Why QLever and not query.wikidata.org:** Wikidata's own service timed
  out on this query (it filters a qualifier across every taxon name), or
  took 93 s. QLever answers in seconds.
- Catalogue of Life, GBIF and IPNI have no published limit. The script
  waits 300 ms between calls, about two calls per species.
- Crossref asks for a User-Agent naming the client (the "polite pool"); the
  script's is enough without an email. One call per cited paper, about 120
  a build, 300 ms apart. A DOI Crossref doesn't hold (one DataCite
  registers, or a typo on Wikidata) answers 404, and the species simply
  gets no date from it.

## Known issues

- **Wikidata's years are sometimes wrong.** *Calotriton arnoldi* carries
  2023; it was named in 2005. That's why every name gets a second opinion.
- **Catalogue of Life gives no year for most plant names**: botanical
  authorship has none ("H.T.Binh & T.S.Hoang"). IPNI does.
- **A name published this year** is often in none of the second opinions
  yet; the script then keeps Wikidata's and iNaturalist's word.
- **A paper has several dates.** Crossref's `published-print` and `issued`
  are often the issue's month (the tilcayo's: October 2026), weeks after it
  came out online (17 September). Wikidata's own date for the paper (P577)
  is often the issue's too. The script takes the earliest.
- **About half of Wikidata's names cite no paper**, so about a third of the
  list has no date. IPNI fills in most plants.

## Probe

```bash
UA='macos-1999-api-check/1.0'
curl -s -A "$UA" 'https://api.checklistbank.org/dataset/3LR/nameusage/search?q=Leopardus%20tilcayo&limit=1' | python3 -c "import json,sys;u=json.load(sys.stdin)['result'][0]['usage'];print(u['status'], u['name']['combinationAuthorship']['year'])"
curl -s -A "$UA" 'https://www.ipni.org/api/1/search?q=Aciphylla%20latipinna' | python3 -c "import json,sys;r=json.load(sys.stdin)['results'][0];print(r['name'], r['publicationYear'])"
```

Should print `accepted 2026`, then `Aciphylla latipinna 2026`. Crossref:

```bash
curl -s -A "$UA" 'https://api.crossref.org/works/10.1016/j.cub.2026.08.059' | python3 -c "import json,sys;m=json.load(sys.stdin)['message'];print(m['container-title'][0], m['published-online']['date-parts'][0])"
```

Should print `Current Biology [2026, 9, 17]`.
`npm run probe -- species-names` checks the same. QLever is left out of
the probe, to keep its hourly budget for the build.
