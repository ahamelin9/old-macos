// Field Guide's group tabs, shared by Search Places and New Species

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
  { id: 'all', icon: '🌍', label: 'All Species', title: 'Everything recorded here', filter: '', noun: 'species' },
  { id: 'plants', icon: '🌿', label: 'Plants', title: 'Plants', filter: 'iconic_taxa=Plantae', noun: 'plant species' },
  { id: 'fungi', icon: '🍄', label: 'Fungi', title: 'Mushrooms, lichens and other fungi', filter: 'iconic_taxa=Fungi', noun: 'species of fungi' },
  { id: 'birds', icon: '🦅', label: 'Birds', title: 'Birds', filter: 'iconic_taxa=Aves', noun: 'bird species' },
  { id: 'mammals', icon: '🦌', label: 'Mammals', title: 'Mammals', filter: 'iconic_taxa=Mammalia', noun: 'mammal species' },
  { id: 'herps', icon: '🐸', label: 'Reptiles & Amphibians', title: 'Reptiles and amphibians', filter: 'iconic_taxa=Reptilia,Amphibia', noun: 'reptile & amphibian species' },
  { id: 'insects', icon: '🦋', label: 'Insects & Spiders', title: 'Insects, plus spiders, ticks, mites and other arachnids', filter: 'iconic_taxa=Insecta,Arachnida', noun: 'insect & spider species' },
  { id: 'fish', icon: '🐟', label: 'Fish', title: 'Bony fish, sharks and rays', filter: 'taxon_id=47178,47273', noun: 'fish species' },
  { id: 'molluscs', icon: '🐚', label: 'Molluscs', title: 'Snails, slugs, clams, octopuses and squid', filter: 'iconic_taxa=Mollusca', noun: 'mollusc species' }
];
