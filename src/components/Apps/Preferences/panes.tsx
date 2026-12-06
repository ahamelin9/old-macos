// The Mac's panes of System Preferences, in the Mac OS X style. Each reads
// and changes the shared settings (useSettings); nothing here is saved by
// the pane itself. The choices each offers come from choices.ts, which
// every theme's Settings screen shares.
// React
import React, { useId, useRef, useState } from 'react';
// Context
import { useSettings } from '../../../contexts/useSettings';
import { WALLPAPERS, type Settings, type WallpaperId } from '../../../contexts/settings';
import { SYSTEMS, type OsId } from '../../OS/systems';
import { PICTURES } from '../../OS/pictures';
import { clockExample, optionsFor } from './choices';

interface Option<T> { value: T; label: React.ReactNode }

/** A labelled row of radio buttons, Mac OS X style: "Text size:  ( ) Small  (•) Medium …" */
function Choice<T extends string>({ label, value, options, onChange }: {
  label: string;
  value: T;
  options: Option<T>[];
  onChange: (value: T) => void;
}) {
  const id = useId();
  return (
    <div className="preferences-row" role="radiogroup" aria-labelledby={`${id}-label`}>
      <span id={`${id}-label`} className="preferences-label">{label}:</span>
      <div className="preferences-options">
        {options.map(option => (
          <label key={option.value} className="preferences-option">
            <input
              type="radio"
              className="preferences-radio"
              name={id}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
            />
            {option.label}
          </label>
        ))}
      </div>
    </div>
  );
}

/** A labelled checkbox row: "Magnification:  [x] Icons grow under the pointer" */
const Check: React.FC<{ label: string; text: string; checked: boolean; onChange: (checked: boolean) => void }> = ({
  label, text, checked, onChange
}) => (
  <div className="preferences-row">
    <span className="preferences-label">{label && `${label}:`}</span>
    <div className="preferences-options">
      <label className="preferences-option">
        <input
          type="checkbox"
          className="preferences-checkbox"
          checked={checked}
          onChange={e => onChange(e.target.checked)}
        />
        {text}
      </label>
    </div>
  </div>
);

/** A theme's own little picture (it lives with the theme: OS/pictures.ts), in the pane's frame */
const ThemePicture: React.FC<{ id: OsId }> = ({ id }) => {
  const Picture = PICTURES[id];
  return <span className="preferences-system-picture"><Picture /></span>;
};

/**
 * The OS theme: which system the whole site dresses up as. Each is a big
 * picture with its name and a line about it, as radio buttons. Switching
 * keeps every app open as it is (OS/Shell.tsx).
 */
export const ThemesPane: React.FC = () => {
  const { settings, change } = useSettings();
  const id = useId();
  return (
    <div className="preferences-pane">
      <div className="preferences-systems" role="radiogroup" aria-label="Theme">
        {SYSTEMS.map(system => (
          <label
            key={system.id}
            className={`preferences-system${settings.os === system.id ? ' preferences-system-selected' : ''}`}
          >
            <input
              type="radio"
              className="preferences-system-input"
              name={id}
              checked={settings.os === system.id}
              onChange={() => change({ os: system.id })}
            />
            <ThemePicture id={system.id} />
            <span className="preferences-system-name">
              {system.name} <span className="preferences-system-year">{system.year}</span>
            </span>
            <span className="preferences-system-blurb">{system.blurb}</span>
          </label>
        ))}
      </div>
      <p className="preferences-note">
        The whole site changes, every app with it. Your open apps stay open as they are, and your other
        settings, light or dark included, carry over.
      </p>
    </div>
  );
};

const swatchBackground = (id: WallpaperId, pictureUrl: string | null) =>
  id === 'custom' ? `url(${pictureUrl}) var(--wallpaper-custom)` : `var(--wallpaper-${id})`;

export const DesktopPane: React.FC = () => {
  const { wallpaper, change, pictureUrl, pictureSaved, setPicture, removePicture } = useSettings();
  const input = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const choose = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // Clear it, so choosing the same file again still counts as a change
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    setMessage(null);
    setMessage(await setPicture(file));
    setBusy(false);
  };

  const swatches: { id: WallpaperId; name: string }[] = [
    ...(pictureUrl ? [{ id: 'custom' as const, name: 'Your Picture' }] : []),
    ...WALLPAPERS
  ];

  return (
    <div className="preferences-pane">
      <div className="preferences-swatches" role="group" aria-label="Desktop picture">
        {swatches.map(w => (
          <button
            key={w.id}
            className={`preferences-swatch${wallpaper === w.id ? ' preferences-swatch-selected' : ''}`}
            aria-pressed={wallpaper === w.id}
            onClick={() => change({ wallpaper: w.id })}
          >
            <span className="preferences-swatch-picture" style={{ background: swatchBackground(w.id, pictureUrl) }} />
            <span className="preferences-swatch-name">{w.name}</span>
          </button>
        ))}
      </div>

      <div className="preferences-buttons">
        <button onClick={() => input.current?.click()} disabled={busy}>
          {busy ? 'Opening…' : 'Choose Picture…'}
        </button>
        {pictureUrl && <button onClick={() => { setMessage(null); removePicture(); }}>Remove Picture</button>}
        <input ref={input} className="preferences-file" type="file" accept="image/*" onChange={choose} hidden />
      </div>
      {message && <p className="preferences-note preferences-error" role="alert">{message}</p>}
      <p className="preferences-note">
        {pictureSaved
          ? 'Your picture stays in this browser. It is never uploaded.'
          : "This browser can't keep pictures (a private window?), so yours lasts only this visit. It is never uploaded."}
      </p>
    </div>
  );
};

/**
 * Light, dark or the computer's own setting, as three small pictures of a
 * window, after Mac OS X's appearance picker. Each is a radio button, so
 * the arrow keys move between them; System's picture is half of each.
 */
const ThemeChoice: React.FC<{ value: Settings['theme']; onChange: (theme: Settings['theme']) => void }> = ({ value, onChange }) => {
  const id = useId();
  return (
    <div className="preferences-row" role="radiogroup" aria-labelledby={`${id}-label`}>
      <span id={`${id}-label`} className="preferences-label">Appearance:</span>
      <div className="preferences-themes">
        {optionsFor('theme').map(option => (
          <label key={option.value} className="preferences-theme">
            <input
              type="radio"
              className="preferences-theme-input"
              name={id}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
            />
            <span className="preferences-theme-picture" aria-hidden="true">
              {option.value !== 'light' && <span className="preferences-theme-window preferences-theme-window-dark" />}
              {option.value !== 'dark' && <span className="preferences-theme-window preferences-theme-window-light" />}
            </span>
            {option.label}
          </label>
        ))}
      </div>
    </div>
  );
};

// Each highlight colour with its swatch dot beside it
const HIGHLIGHTS: Option<Settings['highlight']>[] = optionsFor('highlight').map(option => ({
  value: option.value,
  label: <><span className={`preferences-dot preferences-dot-${option.value}`} aria-hidden="true" />{option.label}</>
}));

export const AppearancePane: React.FC = () => {
  const { settings, change } = useSettings();
  return (
    <div className="preferences-pane">
      <ThemeChoice value={settings.theme} onChange={theme => change({ theme })} />
      <Choice label="Text size" value={settings.textSize} options={optionsFor('textSize')} onChange={textSize => change({ textSize })} />
      <Choice label="Highlight colour" value={settings.highlight} options={HIGHLIGHTS} onChange={highlight => change({ highlight })} />
      <p className="preferences-note">
        System follows your computer's light or dark setting, and changes when it does. Text size changes the
        menu bar, every window and the Dock. Graphite turns title bars, buttons and selections grey.
      </p>
    </div>
  );
};

export const DockPane: React.FC = () => {
  const { settings, change } = useSettings();
  return (
    <div className="preferences-pane">
      <Choice label="Icon size" value={settings.dockSize} options={optionsFor('dockSize')} onChange={dockSize => change({ dockSize })} />
      <Check
        label="Magnification"
        text="Icons grow under the pointer"
        checked={settings.dockMagnify}
        onChange={dockMagnify => change({ dockMagnify })}
      />
      <p className="preferences-note">On a phone the Dock shows five apps, and Large stays Medium so they fit.</p>
    </div>
  );
};

export const DateTimePane: React.FC = () => {
  const { settings, change } = useSettings();
  // Each clock with how it would show a quarter to four
  const clocks: Option<Settings['clock']>[] = optionsFor('clock').map(option => ({
    value: option.value,
    label: <>{option.label} <span className="preferences-example">({clockExample(option.value, settings.clockSeconds)})</span></>
  }));
  return (
    <div className="preferences-pane">
      <Choice label="Clock" value={settings.clock} options={clocks} onChange={clock => change({ clock })} />
      <Check
        label=""
        text="Show seconds"
        checked={settings.clockSeconds}
        onChange={clockSeconds => change({ clockSeconds })}
      />
    </div>
  );
};
