import React from 'react';
import { formatBuilt, namedShort, type NewSpecies, type NewSpeciesList } from './newSpecies';

interface Props {
  /** null while the list loads */
  list: NewSpeciesList | null;
  failed: boolean;
  onRetry: () => void;
  /** The species the tab and the filter box let through, newest first */
  shown: NewSpecies[];
  /** "mammal species", for the empty message */
  noun: string;
  query: string;
  onInspect: (species: NewSpecies) => void;
  getTaxonIcon: (iconicName: string) => React.ReactNode;
}

/**
 * The New Species gallery: an intro, then a card for each species, newest
 * first, each with the month its name was published (the year, where that
 * is all that's known). A card opens the
 * Specimen Inspector. The tabs and filter box above belong to FieldGuide.
 */
const NewSpeciesView: React.FC<Props> = ({ list, failed, onRetry, shown, noun, query, onInspect, getTaxonIcon }) => (
  <div className="new-species-view">
    <div className="featured-intro">
      <h3>✨ Newly named</h3>
      <p>
        Species scientists have formally named{list ? ` since ${list.from}` : ''}, newest first. The
        date on each card is when its name was published; most were found a while before that.
        {/* The space stays outside: inside the no-wrap span it would glue "that." to it */}
        {list && <> <span className="new-species-built">List updated {formatBuilt(list.built)}.</span></>}
      </p>
    </div>

    {failed ? (
      <div className="fieldguide-empty-box">
        <div className="empty-icon">⚠️</div>
        <h3>Couldn&rsquo;t open the list of new species</h3>
        <p>
          <button type="button" className="retro-button" onClick={onRetry}>Try Again</button>
        </p>
      </div>
    ) : !list ? (
      <div className="fieldguide-loading-box">
        <div className="retro-progress-container">
          <div className="retro-progress-bar-animated" />
        </div>
        <p className="loading-caption">Opening the latest descriptions...</p>
      </div>
    ) : shown.length === 0 ? (
      <div className="fieldguide-empty-box">
        <div className="empty-icon">🔎</div>
        <h3>{query ? `No new ${noun} match "${query.trim()}"` : `No ${noun} named since ${list.from} yet`}</h3>
        <p>{query ? 'Try another name, or clear the filter.' : 'Try another tab.'}</p>
      </div>
    ) : (
      <div className="species-grid">
        {shown.map(species => (
          <div
            key={species.id}
            className="species-card"
            role="button"
            tabIndex={0}
            aria-label={`${species.common || species.name}, named ${namedShort(species)}`}
            onClick={() => onInspect(species)}
            onKeyDown={e => {
              if (e.key !== 'Enter' && e.key !== ' ') return;
              e.preventDefault();
              onInspect(species);
            }}
          >
            <div className="species-photo-container">
              <img src={species.photo} alt="" className="species-photo" loading="lazy" />
              <span className="species-badge">
                {getTaxonIcon(species.iconic)} {species.iconic || 'Specimen'}
              </span>
            </div>
            <div className="species-info">
              {/* Most have no common name yet: then the scientific name, once */}
              {species.common ? (
                <>
                  <h4 className="species-common-name">{species.common}</h4>
                  <p className="species-scientific-name">{species.name}</p>
                </>
              ) : (
                <h4 className="species-common-name new-species-sci-title">{species.name}</h4>
              )}
              <div className="species-footer">
                <span className="new-species-year">Named {namedShort(species)}</span>
                <span className="inspect-link">Details ▶︎</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    )}
  </div>
);

export default NewSpeciesView;
