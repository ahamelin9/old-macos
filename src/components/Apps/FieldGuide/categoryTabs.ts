// Field Guide's group tabs, shared by Search Places and Search Species' two
// galleries (📅 Newly Named and 🎲 Random)

export type TabType =
  | 'all'
  | 'plants'
  | 'fungi'
  | 'birds'
  | 'mammals'
  | 'herps'
  | 'insects'
  | 'fish'
  | 'molluscs';

export interface CategoryTab {
  id: TabType;
  icon: string;
  label: string;
  /** Tooltip: what the tab really holds, where the label has to be short */
  title: string;
  /** species_counts params for this group; empty means no filter at all */
  filter: string;
  /**
   * The taxa the 🎲 random draw takes this group from. `/v1/taxa` ignores
   * `iconic_taxa` (it returns the same page whatever you pass), but
   * `taxon_id` keeps to descendants. All draws from every group's.
   */
  drawFrom: number[];
  /** "Of 312 bird species within 25 km" -- also names the group when the tabs are icons only */
  noun: string;
}

/**
 * The category tabs. "All" sends no group filter: iNaturalist's iconic taxon
 * "Animalia" means "other animals" (slugs, crabs, worms...), so the old
 * Plantae,Animalia,Fungi list left out every bird, mammal, insect and fish --
 * about half of what lives in Tokyo. Fish goes by taxon id because sharks and
 * rays have no iconic taxon of their own (they fall under "Animalia").
 */
export const CATEGORY_TABS: CategoryTab[] = [
  { id: 'all', icon: '🌍', label: 'All Species', title: 'Everything recorded here', filter: '', drawFrom: [], noun: 'species' },
  { id: 'plants', icon: '🌿', label: 'Plants', title: 'Plants', filter: 'iconic_taxa=Plantae', drawFrom: [47126], noun: 'plant species' },
  { id: 'fungi', icon: '🍄', label: 'Fungi', title: 'Mushrooms, lichens and other fungi', filter: 'iconic_taxa=Fungi', drawFrom: [47170], noun: 'species of fungi' },
  { id: 'birds', icon: '🦅', label: 'Birds', title: 'Birds', filter: 'iconic_taxa=Aves', drawFrom: [3], noun: 'bird species' },
  { id: 'mammals', icon: '🦌', label: 'Mammals', title: 'Mammals', filter: 'iconic_taxa=Mammalia', drawFrom: [40151], noun: 'mammal species' },
  { id: 'herps', icon: '🐸', label: 'Reptiles & Amphibians', title: 'Reptiles and amphibians', filter: 'iconic_taxa=Reptilia,Amphibia', drawFrom: [26036, 20978], noun: 'reptile & amphibian species' },
  { id: 'insects', icon: '🦋', label: 'Insects & Spiders', title: 'Insects, plus spiders, ticks, mites and other arachnids', filter: 'iconic_taxa=Insecta,Arachnida', drawFrom: [47158, 47119], noun: 'insect & spider species' },
  { id: 'fish', icon: '🐟', label: 'Fish', title: 'Bony fish, sharks and rays', filter: 'taxon_id=47178,47273', drawFrom: [47178, 47273], noun: 'fish species' },
  { id: 'molluscs', icon: '🐚', label: 'Molluscs', title: 'Snails, slugs, clams, octopuses and squid', filter: 'iconic_taxa=Mollusca', drawFrom: [47115], noun: 'mollusc species' }
];

/** The taxa a tab's random draw takes from: All takes every group's */
export const drawFromFor = (tab: TabType): number[] =>
  tab === 'all'
    ? CATEGORY_TABS.flatMap(t => t.drawFrom)
    : CATEGORY_TABS.find(t => t.id === tab)!.drawFrom;
