// The bar along the bottom of the Wii Menu: the round Wii button (System
// Preferences, as the console's settings were) on the left, the clock and
// date in the middle, and the letter button on the right, which opens a
// letter from Alex (Finder's About Me) as the console's message board did.
// Packages
import { format } from 'date-fns';
// Context
import { useWindows } from '../../../contexts/useWindows';
import { useSettings } from '../../../contexts/useSettings';
import { clockPattern } from '../../../contexts/settings';
import { findNode } from '../../Apps/Finder/finderFiles';
import { useShowDocument } from '../../Apps/Finder/useShowDocument';
// Parts
import { EnvelopeGlyph } from './glyphs';
import { useNow } from './useNow';

/** Finder's About Me, the letter the letter button opens */
const ABOUT_ME = findNode('doc-about');

const ClockBar = () => {
  const { settings } = useSettings();
  const { showApp } = useWindows();
  const showDocument = useShowDocument();
  const now = useNow();

  // The time in large figures, with AM or PM smaller beside it
  const pattern = clockPattern(settings);
  const twelveHour = pattern.endsWith(' a');
  const time = format(now, twelveHour ? pattern.slice(0, -2) : pattern);

  return (
    <div className="wii-bar">
      <span className="wii-bar-panel" aria-hidden="true" />
      <span className="wii-bar-well wii-bar-well-left" aria-hidden="true" />
      <span className="wii-bar-well wii-bar-well-right" aria-hidden="true" />
      <span className="wii-bar-cover" aria-hidden="true" />

      <button
        type="button"
        className="wii-round wii-round-left"
        onClick={() => showApp('preferences')}
        aria-label="System Preferences"
        title="System Preferences"
      >
        Wii
      </button>

      <div className="wii-clock">
        <span className="wii-clock-time">
          {time}
          {twelveHour && <span className="wii-clock-ampm">{format(now, 'a')}</span>}
        </span>
        <span className="wii-clock-date">{format(now, 'EEE M/d')}</span>
      </div>

      {ABOUT_ME?.kind === 'document' && (
        <button
          type="button"
          className="wii-round wii-round-right"
          onClick={() => showDocument(ABOUT_ME)}
          aria-label="A letter from Alex: About Me"
          title="A letter from Alex"
        >
          <EnvelopeGlyph />
        </button>
      )}
    </div>
  );
};

export default ClockBar;
