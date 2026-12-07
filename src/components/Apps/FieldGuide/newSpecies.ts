// New Species: species formally named in the last few years, newest first.
// The list is built ahead of time by the field-guide skill's new-species.mjs
// (Wikidata for the year, iNaturalist for the photo, Catalogue of Life and
// IPNI to weed out old species under new names) and fetched the first time
// the view opens, so it costs the rest of the site nothing.
import listUrl from './newSpecies.json?url';
import { CATEGORY_TABS, type TabType } from './categoryTabs';

export interface NewSpecies {
  /** iNaturalist taxon id */
  id: number;
  /** Scientific name, as iNaturalist and the naming paper have it */
  name: string;
  common?: string;
  /** The year the name was formally published */
  year: number;
  /** Field Guide's tab. 'other' (crabs, corals, sea stars...) shows under All only */
  tab: Exclude<TabType, 'all'> | 'other';
  /** iNaturalist's iconic taxon, for the card's badge */
  iconic: string;
  /** iNaturalist's default photo, medium size */
  photo: string;
  credit: string;
  /** iNaturalist observations worldwide when the list was built */
  sightings: number;
  /** The Wikidata item the year came from */
  wikidata: string;
}

export interface NewSpeciesList {
  /** The day the list was built, YYYY-MM-DD */
  built: string;
  /** The first year it covers */
  from: number;
  /** Newest first */
  species: NewSpecies[];
}

let loading: Promise<NewSpeciesList> | null = null;

/** The list, fetched once a page load; a failure is tried again next time */
export const loadNewSpecies = (): Promise<NewSpeciesList> => {
  loading ??= fetch(listUrl)
    .then(res => {
      if (!res.ok) throw new Error(`New species list: ${res.status}`);
      return res.json() as Promise<NewSpeciesList>;
    })
    .catch(err => {
      loading = null;
      throw err;
    });
  return loading;
};

/** Whether the filter box lets a species through: its scientific or common name */
export const matchesQuery = (species: NewSpecies, query: string) => {
  const q = query.trim().toLowerCase();
  return !q || species.name.toLowerCase().includes(q) || !!species.common?.toLowerCase().includes(q);
};

/** How many species each tab would show; All counts everything, 'other' included */
export const countByTab = (species: NewSpecies[]): Record<TabType, number> => {
  const counts = Object.fromEntries(CATEGORY_TABS.map(tab => [tab.id, 0])) as Record<TabType, number>;
  for (const s of species) {
    counts.all++;
    if (s.tab !== 'other') counts[s.tab]++;
  }
  return counts;
};

/** "6 Dec 2026" from "2026-12-06", without the time zone moving the day */
export const formatBuilt = (built: string) => {
  const [year, month, day] = built.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC'
  });
};
