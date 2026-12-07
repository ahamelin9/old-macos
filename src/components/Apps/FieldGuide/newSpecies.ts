// New Species: species formally named in the last few years, newest first.
// The list is built ahead of time by the field-guide skill's new-species.mjs
// (Wikidata for the year, iNaturalist for the photo, Catalogue of Life and
// IPNI to weed out old species under new names, Crossref and IPNI for the
// day) and fetched the first time the view opens, so it costs the rest of
// the site nothing.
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
  /**
   * The day (YYYY-MM-DD), or for a few only the month (YYYY-MM), the name
   * was published, where known: the naming paper's earliest date (online
   * before print), or IPNI's for a plant. Always in `year`.
   */
  date?: string;
  /** The journal that published it (IPNI abbreviates a plant's) */
  journal?: string;
  /** The naming paper's DOI, where Wikidata cites one */
  doi?: string;
}

/** What the Specimen Inspector shows about a name's publication */
export type Naming = Pick<NewSpecies, 'year' | 'date' | 'journal' | 'doi'>;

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

// Fixed English names, not toLocaleDateString: some browsers say "Sept"
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
  'August', 'September', 'October', 'November', 'December'];

/** A card's "Sep 2026", or "2026" when only the year is known */
export const namedShort = ({ year, date }: Naming) =>
  date ? `${MONTHS[Number(date.slice(5, 7)) - 1].slice(0, 3)} ${year}` : String(year);

/** The inspector's "17 September 2026", "September 2026", or "2026" */
export const namedLong = ({ year, date }: Naming) => {
  if (!date) return String(year);
  const month = `${MONTHS[Number(date.slice(5, 7)) - 1]} ${year}`;
  return date.length === 10 ? `${Number(date.slice(8))} ${month}` : month;
};

/** The paper behind a DOI, through doi.org, each part of the DOI escaped */
export const paperUrl = (doi: string) => `https://doi.org/${doi.split('/').map(encodeURIComponent).join('/')}`;
