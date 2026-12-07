import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CATEGORY_TABS } from './categoryTabs';
import { countByTab, formatBuilt, matchesQuery, type NewSpecies, type NewSpeciesList } from './newSpecies';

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

  it('is newest first: by year, then the last added to iNaturalist', () => {
    const order = list.species.map(s => `${s.year}:${s.id}`);
    expect(order).toEqual([...list.species].sort((a, b) => b.year - a.year || b.id - a.id).map(s => `${s.year}:${s.id}`));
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

describe('formatBuilt', () => {
  it('writes the day out, the same in every time zone', () => {
    expect(formatBuilt('2026-12-06')).toBe('6 Dec 2026');
    expect(formatBuilt('2027-01-01')).toBe('1 Jan 2027');
  });
});
