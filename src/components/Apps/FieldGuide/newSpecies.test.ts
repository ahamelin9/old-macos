import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CATEGORY_TABS } from './categoryTabs';
import { countByTab, formatBuilt, matchesQuery, namedLong, namedShort, paperUrl, type NewSpecies, type NewSpeciesList } from './newSpecies';

// The real file, as new-species.mjs wrote it: a bad rebuild fails here
const list = JSON.parse(
  readFileSync(new URL('./newSpecies.json', import.meta.url), 'utf8')
) as NewSpeciesList;

const TABS = new Set<string>([...CATEGORY_TABS.map(tab => tab.id).filter(id => id !== 'all'), 'other']);

describe('newSpecies.json', () => {
  const builtYear = Number(list.built.slice(0, 4));

  it('says when it was built and which years it covers', () => {
    expect(list.built).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(list.from).toBeGreaterThanOrEqual(builtYear - 10);
    expect(list.from).toBeLessThanOrEqual(builtYear);
  });

  it('holds enough species to be worth a view, each once', () => {
    expect(list.species.length).toBeGreaterThan(100);
    expect(new Set(list.species.map(s => s.id)).size).toBe(list.species.length);
  });

  it('gives every species a year in range, a tab, a photo and a source', () => {
    for (const s of list.species) {
      expect(Number.isInteger(s.id), s.name).toBe(true);
      expect(s.name, String(s.id)).toMatch(/^[A-Z][a-z]+ [a-z][a-z-]+$/);
      expect(s.year, s.name).toBeGreaterThanOrEqual(list.from);
      expect(s.year, s.name).toBeLessThanOrEqual(builtYear);
      expect(TABS.has(s.tab), `${s.name}: ${s.tab}`).toBe(true);
      expect(s.photo, s.name).toMatch(/^https:\/\//);
      expect(s.wikidata, s.name).toMatch(/^Q\d+$/);
      expect(s.sightings, s.name).toBeGreaterThanOrEqual(0);
    }
  });

  it('dates a name only within its year, and links only real DOIs', () => {
    for (const s of list.species) {
      if (s.date !== undefined) {
        expect(s.date, s.name).toMatch(/^\d{4}-(0[1-9]|1[0-2])(-(0[1-9]|[12]\d|3[01]))?$/);
        expect(s.date.slice(0, 4), s.name).toBe(String(s.year));
      }
      if (s.doi !== undefined) expect(s.doi, s.name).toMatch(/^10\.\d{4,}\/\S+$/);
      if (s.journal !== undefined) expect(s.journal.trim(), s.name).not.toBe('');
    }
  });

  it('dates at least some of them', () => {
    // A third: the first build dated two in three. Far fewer means a source changed
    expect(list.species.filter(s => s.date).length).toBeGreaterThan(list.species.length / 3);
  });

  it('is newest first: by year, then by date where there is one', () => {
    const years = list.species.map(s => s.year);
    expect(years).toEqual([...years].sort((a, b) => b - a));
    // A species with no date sits among its year's dated ones (by the nearest
    // iNaturalist id), so only the dated ones are in strict order
    const mid = (date: string) => (date.length === 7 ? `${date}-15` : date);
    const dated = list.species.filter(s => s.date).map(s => mid(s.date!));
    for (let i = 1; i < dated.length; i++) {
      expect(dated[i] <= dated[i - 1], `${dated[i - 1]} then ${dated[i]}`).toBe(true);
    }
  });

  it('has something under All and in most tabs', () => {
    const counts = countByTab(list.species);
    expect(counts.all).toBe(list.species.length);
    const filled = CATEGORY_TABS.filter(tab => tab.id !== 'all' && counts[tab.id] > 0);
    expect(filled.length).toBeGreaterThanOrEqual(6);
  });
});

const species = (over: Partial<NewSpecies>): NewSpecies => ({
  id: 1,
  name: 'Leopardus tilcayo',
  year: 2026,
  tab: 'mammals',
  iconic: 'Mammalia',
  photo: 'https://example.org/p.jpg',
  credit: '',
  sightings: 5,
  wikidata: 'Q1',
  ...over
});

describe('countByTab', () => {
  it('counts each tab, and everything under All, "other" included', () => {
    const counts = countByTab([
      species({ id: 1 }),
      species({ id: 2, tab: 'plants' }),
      species({ id: 3, tab: 'plants' }),
      species({ id: 4, tab: 'other' })
    ]);
    expect(counts).toMatchObject({ all: 4, mammals: 1, plants: 2, birds: 0 });
    expect(Object.keys(counts)).not.toContain('other');
  });
});

describe('matchesQuery', () => {
  it('matches the scientific or common name, ignoring case and spaces around', () => {
    const cat = species({ common: 'Tilcayo' });
    expect(matchesQuery(cat, '')).toBe(true);
    expect(matchesQuery(cat, ' leopardus ')).toBe(true);
    expect(matchesQuery(cat, 'TILC')).toBe(true);
    expect(matchesQuery(cat, 'frog')).toBe(false);
    expect(matchesQuery(species({ common: undefined }), 'tilc')).toBe(true);
  });
});

describe('namedShort and namedLong', () => {
  it('give the month on a card and the day in the inspector, or the year alone', () => {
    const day = species({ date: '2026-09-17' });
    expect(namedShort(day)).toBe('Sep 2026');
    expect(namedLong(day)).toBe('17 September 2026');
    const month = species({ year: 2022, date: '2022-08' });
    expect(namedShort(month)).toBe('Aug 2022');
    expect(namedLong(month)).toBe('August 2022');
    expect(namedShort(species({}))).toBe('2026');
    expect(namedLong(species({ date: '2026-01-05' }))).toBe('5 January 2026');
  });
});

describe('paperUrl', () => {
  it('goes through doi.org, keeping the slashes and escaping the rest', () => {
    expect(paperUrl('10.1016/j.cub.2026.08.059')).toBe('https://doi.org/10.1016/j.cub.2026.08.059');
    expect(paperUrl('10.1002/(SICI)1097#x')).toBe('https://doi.org/10.1002/(SICI)1097%23x');
  });
});

describe('formatBuilt', () => {
  it('writes the day out, the same in every time zone', () => {
    expect(formatBuilt('2026-12-06')).toBe('6 Dec 2026');
    expect(formatBuilt('2027-01-01')).toBe('1 Jan 2027');
  });
});
