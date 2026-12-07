#!/usr/bin/env node
// Builds Field Guide's New Species list: species formally named in the last
// few years, newest first, with a photo, sorted into Field Guide's tabs.
// Read new-species.md (this folder) before changing it.
//
//   npm run new-species              rebuild newSpecies.json (about 5 minutes)
//   npm run new-species -- --spot 20 spot-check 20 entries against live sources
//   npm run new-species -- --fresh   ask Wikidata again (its answer is kept a day)
//   npm run new-species -- --recheck put the saved list through the second
//                                    opinions again, dropping what fails
//                                    (no Wikidata needed)
//
// Sources, each for what it is good at:
//   Wikidata (through QLever)  which names were published in which year (P225
//                              with a P574 qualifier) and the iNaturalist id
//   iNaturalist                is it a living, current species; its photo,
//                              common name, group and sightings
//   IPNI (plants only)         the year a plant name was published, and
//                              whether it only moved an older species
//   Catalogue of Life          a second opinion on every name: still an
//   (ChecklistBank), then GBIF accepted species, and its year
//   (see `opinionsOn` below)
//   Wikidata again, then       when it was named: the paper its name cites,
//   Crossref (and IPNI)        and that paper's earliest date (an IPNI date
//                              for a plant); see `addDates` below
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../../..');
const OUT = join(ROOT, 'src/components/Apps/FieldGuide/newSpecies.json');
// QLever allows each client 600 s of query time an hour, so a rebuild reuses
// the day's answer rather than asking again
const CACHE = join(ROOT, 'node_modules/.cache/new-species/wikidata.json');
const DAY = 24 * 60 * 60 * 1000;
// A generic client name: never Alex's email (CLAUDE.md, guardrails)
const UA = 'macos-1999-field-guide/1.0 (personal site; github.com/ahamelin9/old-macos)';
const HEADERS = { 'User-Agent': UA, Accept: 'application/json' };
/** How many years back: this year and the five before it */
const YEARS_BACK = 5;
const NOW = new Date().getUTCFullYear();
const FROM = NOW - YEARS_BACK;

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const pad = n => String(n).padStart(2, '0');
/** "2026-09-17" or "2026-09" from Crossref's date-parts; null for a year alone */
const fromParts = ([year, month, day] = []) => (year && month ? `${year}-${pad(month)}${day ? `-${pad(day)}` : ''}` : null);
/** To find the earliest: a month alone counts as its last day, so a day inside it wins */
const asLatest = date => (date.length === 7 ? `${date}-32` : date);
const earliest = dates => dates.filter(Boolean).sort((a, b) => asLatest(a).localeCompare(asLatest(b)))[0] ?? null;

/** GET JSON, retrying a few times on a 429 or a 5xx with a growing wait */
const getJson = async (url, init = {}) => {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url, { ...init, headers: { ...HEADERS, ...init.headers } });
    if (res.ok) return res.json();
    if (attempt < 4 && (res.status === 429 || res.status >= 500)) {
      await sleep(2000 * (attempt + 1));
      continue;
    }
    throw new Error(`${res.status} from ${url.slice(0, 120)}: ${(await res.text()).slice(0, 200)}`);
  }
};

// ---------------------------------------------------------------------------
// 1. Wikidata: every species name with a publication year from FROM on.
// P566 (basionym) marks a name that is a new combination of an older one,
// such as a plant moved to another genus: not a new species, so left out.
// query.wikidata.org times out on this; QLever answers in a few seconds.

const QUERY = `PREFIX wd: <http://www.wikidata.org/entity/>
PREFIX wdt: <http://www.wikidata.org/prop/direct/>
PREFIX p: <http://www.wikidata.org/prop/>
PREFIX ps: <http://www.wikidata.org/prop/statement/>
PREFIX pq: <http://www.wikidata.org/prop/qualifier/>
PREFIX xsd: <http://www.w3.org/2001/XMLSchema#>
SELECT ?item ?name ?year ?inat WHERE {
  ?item p:P225 ?st . ?st ps:P225 ?name ; pq:P574 ?year .
  FILTER(?year >= "${FROM}-01-01T00:00:00Z"^^xsd:dateTime)
  ?item wdt:P105 wd:Q7432 ; wdt:P3151 ?inat .
  FILTER NOT EXISTS { ?item wdt:P566 ?basionym }
}`;

/** One SPARQL query to QLever's Wikidata; its `results` */
const askQLever = async query => {
  const url = 'https://qlever.cs.uni-freiburg.de/api/wikidata?' + new URLSearchParams({ query });
  const res = await fetch(url, { headers: { ...HEADERS, Accept: 'application/sparql-results+json' } });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text.includes('budget')
      ? "QLever's hourly query budget is used up. Try again in an hour."
      : `QLever ${res.status}: ${text.slice(0, 300)}`);
  }
  return (await res.json()).results;
};

const askWikidata = async () => {
  if (!process.argv.includes('--fresh') && existsSync(CACHE) && Date.now() - statSync(CACHE).mtimeMs < DAY) {
    console.log('Wikidata: using the answer kept from earlier today (--fresh to ask again)');
    return JSON.parse(readFileSync(CACHE, 'utf8'));
  }
  const started = Date.now();
  const results = await askQLever(QUERY);
  console.log(`Wikidata: answered in ${((Date.now() - started) / 1000).toFixed(1)} s`);
  mkdirSync(dirname(CACHE), { recursive: true });
  writeFileSync(CACHE, JSON.stringify(results));
  return results;
};

const namedInWikidata = async () => {
  const results = await askWikidata();
  // One entry per iNaturalist id, with its earliest year (a later "year" is
  // usually a second statement for a correction or a recombination)
  const byId = new Map();
  let badYear = 0;
  for (const row of results.bindings) {
    const year = Number(row.year.value.slice(0, 4));
    if (!(year >= FROM && year <= NOW)) { badYear++; continue; }
    const id = Number(row.inat.value);
    if (!Number.isInteger(id)) continue;
    const prev = byId.get(id);
    if (!prev || year < prev.year) {
      byId.set(id, { id, name: row.name.value, year, wikidata: row.item.value.split('/').pop() });
    }
  }
  console.log(`Wikidata: ${results.bindings.length} rows, ${byId.size} species (${badYear} with a year after ${NOW} dropped)`);
  return byId;
};

// ---------------------------------------------------------------------------
// 2. iNaturalist: 30 ids a call (its limit), a second apart

const TAB_BY_ICONIC = {
  Plantae: 'plants', Fungi: 'fungi', Aves: 'birds', Mammalia: 'mammals',
  Reptilia: 'herps', Amphibia: 'herps', Insecta: 'insects', Arachnida: 'insects', Mollusca: 'molluscs'
};
/** Field Guide's tab, as its CATEGORY_TABS filters decide it; 'other' shows under All only */
const tabOf = taxon => {
  const ancestors = taxon.ancestor_ids ?? [];
  // Ray-finned fish, and sharks and rays, as the Fish tab's taxon_id filter
  if (ancestors.includes(47178) || ancestors.includes(47273)) return 'fish';
  return TAB_BY_ICONIC[taxon.iconic_taxon_name] ?? 'other';
};

const fetchTaxa = async ids => {
  const taxa = new Map();
  for (let i = 0; i < ids.length; i += 30) {
    const { results } = await getJson(`https://api.inaturalist.org/v1/taxa/${ids.slice(i, i + 30).join(',')}`);
    for (const taxon of results) taxa.set(taxon.id, taxon);
    await sleep(1100);
  }
  return taxa;
};

// ---------------------------------------------------------------------------
// 3. Second opinions. For a plant, IPNI first: the plant names index,
// which knows the year and the basionym of every new plant name. Then for
// every name Catalogue of Life (ChecklistBank's dataset 3LR, the latest
// release), or GBIF's backbone where it has no record. Any may not know a
// name published this year; then Wikidata and iNaturalist have to do.

const ipni = async name => {
  const { results = [] } = await getJson(`https://www.ipni.org/api/1/search?q=${encodeURIComponent(name)}&perPage=10`);
  // The earliest record: a name can be listed again when it is re-validated
  // (Dolichostachys elongata, 1962, again in 2022)
  const hit = results
    .filter(r => r.name === name && r.rank === 'spec.' && !r.suppressed)
    .sort((a, b) => (a.publicationYear || 9999) - (b.publicationYear || 9999))[0];
  if (!hit) return null;
  return {
    source: 'IPNI',
    authorship: hit.authors ?? '',
    recombined: !!hit.basionymStr || (hit.authors ?? '').trim().startsWith('('),
    year: hit.publicationYear || null,
    date: ipniDate(hit.reference),
    // IPNI's abbreviation, less a tail telling same-named journals apart: "Palms (1999+)"
    journal: hit.publication?.replace(/ \([^)]*\)$/, '') ?? null
  };
};

/**
 * The day a plant name came out, from IPNI's reference: "Phytotaxa 516(3):
 * 284. 2021 [26 Aug 2021]", or "Taxon 71(1): 141. 2022 [2022 publ. 26 Nov
 * 2021]" when the issue's year isn't the day it came out
 */
const ipniDate = reference => {
  const m = (reference ?? '').match(/\[(?:\d{4} publ\. )?(?:(\d{1,2}) )?(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.? (\d{4})\]/);
  return m ? `${m[3]}-${pad(MONTHS.indexOf(m[2]) + 1)}${m[1] ? `-${pad(m[1])}` : ''}` : null;
};

const catalogueOfLife = async name => {
  const col = await getJson(
    `https://api.checklistbank.org/dataset/3LR/nameusage/search?q=${encodeURIComponent(name)}&limit=5`
  );
  const hit = (col.result ?? []).map(r => r.usage).find(u => u?.name?.scientificName === name);
  if (hit) {
    const n = hit.name;
    return {
      source: 'Catalogue of Life',
      status: hit.status,
      authorship: n.authorship ?? '',
      recombined: !!n.basionymAuthorship,
      year: Number(n.combinationAuthorship?.year) || null
    };
  }
  const gbif = await getJson(`https://api.gbif.org/v1/species/match?name=${encodeURIComponent(name)}&rank=SPECIES`);
  if (gbif.matchType === 'EXACT' && gbif.canonicalName === name) {
    const authorship = gbif.authorship ?? '';
    return {
      source: 'GBIF',
      status: gbif.status?.toLowerCase(),
      authorship,
      recombined: authorship.trim().startsWith('('),
      year: Number((authorship.match(/\b(1[789]|20)\d\d\b/g) ?? []).at(-1)) || null
    };
  }
  return null;
};

/** Every second opinion there is on a name, a little apart */
const opinionsOn = async (name, tab) => {
  const found = [];
  if (tab === 'plants') {
    found.push(await ipni(name));
    await sleep(300);
  }
  found.push(await catalogueOfLife(name));
  await sleep(300);
  return found.filter(Boolean);
};

/** Why a name fails a second opinion, or null if it passes them all (or there are none) */
const doubt = (entry, tab, opinions) => {
  for (const opinion of opinions) {
    if (['synonym', 'ambiguous synonym', 'misapplied'].includes(opinion.status)) {
      return `${opinion.source} calls it a ${opinion.status}`;
    }
    // Under the botanical code a bracketed author is the basionym's: the
    // species is older and was only moved. (Under the zoological code the
    // bracket means the species was named in another genus, in the year
    // given, so it stays.)
    if ((tab === 'plants' || tab === 'fungi') && opinion.recombined) {
      return `${opinion.source}: a new combination, ${opinion.authorship}`;
    }
    if (opinion.year && Math.abs(opinion.year - entry.year) > 1) {
      return `${opinion.source} says ${opinion.year}`;
    }
  }
  return null;
};

// ---------------------------------------------------------------------------
// 4. When each was named. Wikidata's name statements cite the paper that
// named the species (P248, "stated in"), with its DOI (P356); Crossref
// dates the DOI. A journal gives a paper two dates, online first and then the
// printed issue weeks later: the earliest counts, as under the naming codes
// (the tilcayo came out on 17 Sep 2026, in Current Biology's October issue).
// For a plant, IPNI's date wins: it is the one the botanical code goes by.
// A date is kept only in the year the list gives; about 40% have none.

const papersFor = async qids => {
  const results = await askQLever(`PREFIX wd: <http://www.wikidata.org/entity/>
PREFIX wdt: <http://www.wikidata.org/prop/direct/>
PREFIX p: <http://www.wikidata.org/prop/>
PREFIX pr: <http://www.wikidata.org/prop/reference/>
PREFIX prov: <http://www.w3.org/ns/prov#>
SELECT ?item ?doi WHERE {
  VALUES ?item { ${qids.map(q => `wd:${q}`).join(' ')} }
  ?item p:P225/prov:wasDerivedFrom/pr:P248 ?article .
  ?article wdt:P356 ?doi .
}`);
  const papers = new Map();
  for (const row of results.bindings) {
    const q = row.item.value.split('/').pop();
    papers.set(q, [...new Set([...(papers.get(q) ?? []), row.doi.value.toLowerCase()])]);
  }
  return papers;
};

/** A paper's earliest date, journal and DOI from Crossref; null if Crossref doesn't hold the DOI */
const crossref = async doi => {
  try {
    const { message: m } = await getJson(`https://api.crossref.org/works/${encodeURIComponent(doi)}`);
    const dates = ['published-online', 'published-print', 'published', 'issued', 'created'].map(k => fromParts(m[k]?.['date-parts']?.[0]));
    const journal = m['container-title']?.[0]?.replace(/&amp;/g, '&') ?? null;
    return { date: earliest(dates), journal, doi: m.DOI ?? doi };
  } catch {
    return null;   // a 404: a DOI Crossref doesn't register (DataCite), or a typo on Wikidata
  }
};

const addDates = async (species, ipniFound) => {
  const papers = await papersFor(species.map(s => s.wikidata));
  const tally = { ipni: 0, crossref: 0, paperOnly: 0, none: 0 };
  for (const s of species) {
    let paper = null;
    for (const doi of papers.get(s.wikidata) ?? []) {
      const found = await crossref(doi);
      await sleep(300);
      const year = Number(found?.date?.slice(0, 4));
      // A paper from another year is another paper (a later revision)
      if (!found || Math.abs(year - s.year) > 1) continue;
      if (!paper || (year === s.year && asLatest(found.date) < asLatest(paper.date ?? '9999'))) {
        paper = { ...found, date: year === s.year ? found.date : null };
      }
    }
    const plant = ipniFound.get(s.id);
    const date = plant?.date?.startsWith(String(s.year)) ? plant.date : paper?.date ?? null;
    if (date) s.date = date;
    const journal = paper?.journal ?? plant?.journal;
    if (journal) s.journal = journal;
    if (paper) s.doi = paper.doi;
    tally[plant?.date && date === plant.date ? 'ipni' : date ? 'crossref' : paper ? 'paperOnly' : 'none']++;
  }
  console.log(`Dates: ${tally.ipni} from IPNI, ${tally.crossref} from Crossref, ${tally.paperOnly} with a paper but no date that year, ${tally.none} with neither`);
};

/**
 * Newest first: by year, then by date. A species with no date takes the date
 * of the dated one iNaturalist added nearest to it (its ids only grow, and a
 * species is usually added within weeks of being named), so it sits about
 * where it belongs rather than at the end of its year.
 */
const sortNewestFirst = species => {
  const mid = date => (date.length === 7 ? `${date}-15` : date);
  const key = new Map(species.filter(s => s.date).map(s => [s.id, mid(s.date)]));
  for (const s of species.filter(s => !s.date)) {
    const nearest = species
      .filter(o => o.date && o.year === s.year)
      .sort((a, b) => Math.abs(a.id - s.id) - Math.abs(b.id - s.id))[0];
    if (nearest) key.set(s.id, key.get(nearest.id));
  }
  species.sort((a, b) => b.year - a.year || (key.get(b.id) ?? '').localeCompare(key.get(a.id) ?? '') || b.id - a.id);
};

// ---------------------------------------------------------------------------

const build = async () => {
  const named = await namedInWikidata();
  const taxa = await fetchTaxa([...named.keys()]);

  const dropped = { notOnINat: 0, inactive: 0, notSpecies: 0, extinct: 0, otherName: 0, noPhoto: 0, doubted: 0 };
  const candidates = [];
  for (const entry of named.values()) {
    const taxon = taxa.get(entry.id);
    if (!taxon) dropped.notOnINat++;
    else if (!taxon.is_active) dropped.inactive++;
    else if (taxon.rank !== 'species') dropped.notSpecies++;
    else if (taxon.extinct) dropped.extinct++;
    // iNaturalist files it under another name: the year may belong to that
    // other name, so it can't be trusted
    else if (taxon.name !== entry.name) dropped.otherName++;
    else if (!taxon.default_photo?.medium_url?.startsWith('https://')) dropped.noPhoto++;
    else candidates.push({ entry, taxon });
  }

  const species = [];
  const doubts = [];
  const ipniFound = new Map();
  for (const { entry, taxon } of candidates) {
    const tab = tabOf(taxon);
    const opinions = await opinionsOn(entry.name, tab);
    const why = doubt(entry, tab, opinions);
    if (why) {
      dropped.doubted++;
      doubts.push(`  ${entry.name} (${entry.year}, ${tab}): ${why}`);
      continue;
    }
    species.push({
      id: taxon.id,
      name: taxon.name,
      ...(taxon.preferred_common_name && { common: taxon.preferred_common_name }),
      year: entry.year,
      tab,
      iconic: taxon.iconic_taxon_name ?? '',
      photo: taxon.default_photo.medium_url,
      credit: taxon.default_photo.attribution ?? '',
      sightings: taxon.observations_count ?? 0,
      wikidata: entry.wikidata
    });
    const plant = opinions.find(o => o.source === 'IPNI');
    if (plant) ipniFound.set(taxon.id, plant);
  }

  await addDates(species, ipniFound);
  sortNewestFirst(species);

  const built = new Date().toISOString().slice(0, 10);
  writeFileSync(OUT, JSON.stringify({ built, from: FROM, species }, null, 1) + '\n');

  console.log('Dropped:', dropped);
  if (doubts.length) console.log(`Doubted by the second opinion:\n${doubts.join('\n')}`);
  const count = key => Object.entries(Object.groupBy(species, s => s[key])).map(([k, v]) => `${k} ${v.length}`).join(', ');
  console.log(`Kept ${species.length}: ${count('tab')}`);
  console.log(`By year: ${count('year')}`);
  console.log(`Wrote ${OUT.slice(ROOT.length + 1)}`);
};

// ---------------------------------------------------------------------------
// --spot N: a seeded sample of the saved list against the live sources. A
// wrong year, a name iNaturalist no longer uses, or a second opinion that
// disagrees is printed; anything else is "ok".

const spot = async (size, { drop = false } = {}) => {
  const saved = JSON.parse(readFileSync(OUT, 'utf8'));
  const { species } = saved;
  let seed = 20261206;
  const random = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  const pool = [...species];
  const sample = Array.from({ length: Math.min(size, pool.length) }, () => pool.splice(Math.floor(random() * pool.length), 1)[0]);
  const taxa = await fetchTaxa(sample.map(s => s.id));
  let problems = 0;
  const failed = new Set();
  for (const s of sample) {
    const taxon = taxa.get(s.id);
    const opinions = await opinionsOn(s.name, s.tab);
    const issues = [];
    if (!taxon?.is_active || taxon.name !== s.name) issues.push(`iNaturalist now: ${taxon?.name ?? 'missing'}`);
    const why = doubt(s, s.tab, opinions);
    if (why) issues.push(why);
    if (issues.length) {
      problems++;
      failed.add(s.id);
    }
    const said = opinions.length
      ? opinions.map(o => `${o.source}: ${o.authorship || '(no authorship)'}${o.year && !o.authorship.includes(o.year) ? `, ${o.year}` : ''}`).join('; ')
      : 'no second opinion';
    // The date, against its source again: printed, never a reason to drop
    const plantDate = opinions.find(o => o.source === 'IPNI')?.date;
    const paperDate = s.doi ? (await crossref(s.doi))?.date : null;
    const dateNow = plantDate?.startsWith(String(s.year)) ? plantDate : paperDate?.startsWith(String(s.year)) ? paperDate : null;
    const dateNote = s.date || dateNow ? (dateNow === (s.date ?? null) ? ` [${s.date}]` : ` [DATE: saved ${s.date ?? 'none'}, source now ${dateNow ?? 'none'}]`) : '';
    console.log(`${issues.length ? 'CHECK' : 'ok   '} ${String(s.year)} ${s.tab.padEnd(8)} ${s.name.padEnd(34)} ${issues.join('; ') || said}${dateNote}`);
  }
  console.log(`${sample.length - problems} of ${sample.length} agree`);
  if (drop && failed.size) {
    // The list keeps its build date: only its sources' answers were rebuilt
    writeFileSync(OUT, JSON.stringify({ ...saved, species: species.filter(s => !failed.has(s.id)) }, null, 1) + '\n');
    console.log(`Dropped ${failed.size}; wrote ${OUT.slice(ROOT.length + 1)}`);
  }
};

const spotAt = process.argv.indexOf('--spot');
await (process.argv.includes('--recheck')
  ? spot(Infinity, { drop: true })
  : spotAt > -1 ? spot(Number(process.argv[spotAt + 1]) || 20) : build());
