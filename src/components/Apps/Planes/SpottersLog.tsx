// The Spotter's Log: every kind of aircraft the visitor has ticked off with
// "I saw it" (log.ts), latest first. A row opens that aircraft in Find a Plane.
import React from 'react';
import type { Sighting } from './log';
import { MILITARY, PICKS } from './picks';
import { SHAPES } from './shapes';

interface SpottersLogProps {
  log: Sighting[];
  onOpen: (sighting: Sighting) => void;
  onRemove: (sighting: Sighting) => void;
}

const day = (at: number) => new Date(at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
const count = (n: number, one: string, many: string) => `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`;

const SpottersLog: React.FC<SpottersLogProps> = ({ log, onOpen, onRemove }) => {
  const cards = PICKS.filter(pick => pick.type !== MILITARY);
  const spotted = cards.filter(pick => log.some(s => s.type === pick.type)).length;
  return (
    <div className="planes-log">
      <h2 className="planes-log-title">Spotter’s Log</h2>
      {log.length === 0 ? (
        <p className="planes-log-empty">
          Every kind of aircraft you see for yourself goes here. When one flies over, press <strong>What’s overhead?</strong> on
          the map, find it in the sky, then press <strong>I saw it</strong>.
        </p>
      ) : (
        <>
          <p className="planes-log-summary">
            {count(log.length, 'kind of aircraft', 'kinds of aircraft')}, {count(log.reduce((sum, s) => sum + s.count, 0), 'sighting', 'sightings')}.
            {' '}{spotted} of {cards.length} Spotter’s Picks.
          </p>
          <ul className="planes-log-list">
            {log.map(sighting => (
              <li key={sighting.type} className="planes-log-row">
                <button type="button" className="mac-list-row planes-log-open" onClick={() => onOpen(sighting)} title="See where others are right now">
                  <svg className="planes-log-shape" viewBox="0 0 24 24" aria-hidden="true"><path d={SHAPES[sighting.kind].path} /></svg>
                  <span className="planes-log-words">
                    <strong className="planes-log-name">{sighting.name}</strong>
                    <span className="planes-log-when">
                      Seen {sighting.count === 1 ? 'once' : `${sighting.count.toLocaleString('en-US')} times`} · {sighting.count > 1 && `first ${day(sighting.first)}, last `}{day(sighting.last)}, {sighting.lastPlane}
                    </span>
                  </span>
                </button>
                <button type="button" className="planes-info-button planes-log-remove" onClick={() => onRemove(sighting)} aria-label={`Remove ${sighting.name} from the log`} title="Remove from the log">×</button>
              </li>
            ))}
          </ul>
        </>
      )}
      <p className="planes-log-foot">Your log is kept in this browser only, so your phone and your computer each have their own.</p>
    </div>
  );
};

export default SpottersLog;
