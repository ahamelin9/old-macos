// The filter: one button on the map, opening a list of the kinds of aircraft
// (shapes.ts) by name, each with its picture, how many are in view, and a
// tick while it is shown.
import React, { useEffect, useRef, useState } from 'react';
import { SHAPES, type Kind } from './shapes';

/** Smallest aircraft first, with the name each kind goes by */
const KINDS: [Kind, string][] = [
  ['light', 'Light planes'], ['helicopter', 'Helicopters'], ['prop', 'Turboprops'],
  ['jet', 'Jets'], ['heavy', 'Wide-body jets'], ['four', 'Four-engine giants'],
];

interface KindFilterProps {
  counts: Record<Kind, number>;
  hidden: ReadonlySet<Kind>;
  onToggle: (kind: Kind) => void;
}

const KindFilter: React.FC<KindFilterProps> = ({ counts, hidden, onToggle }) => {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  // A press anywhere else puts the list away
  useEffect(() => {
    if (!open) return;
    const onPress = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', onPress, true);
    return () => document.removeEventListener('pointerdown', onPress, true);
  }, [open]);

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key !== 'Escape' || !open) return;
    event.stopPropagation();
    setOpen(false);
    buttonRef.current?.focus();
  };

  return (
    <div className="planes-filter" ref={rootRef} onKeyDown={onKeyDown}>
      <button ref={buttonRef} type="button" className="planes-map-button planes-filter-button" aria-expanded={open} onClick={() => setOpen(now => !now)}>
        Filter{hidden.size > 0 && ` (${hidden.size} hidden)`}
      </button>
      {open && (
        <div className="planes-kinds" role="group" aria-label="Kinds of aircraft shown">
          {KINDS.map(([kind, name]) => (
            <button
              key={kind}
              type="button"
              className="planes-kind"
              aria-pressed={!hidden.has(kind)}
              aria-label={`${name}: ${counts[kind]} in view`}
              onClick={() => onToggle(kind)}
            >
              <span className="planes-kind-tick" aria-hidden="true">{hidden.has(kind) ? '' : '✓'}</span>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d={SHAPES[kind].path} /></svg>
              <span className="planes-kind-name">{name}</span>
              <span className="planes-kind-count">{counts[kind]}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default KindFilter;
