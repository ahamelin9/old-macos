// React
import React, { useEffect, useId, useRef, useState } from 'react';
// Context
import { useSettings } from '../../../contexts/useSettings';
import { SETTINGS_SCREENS } from '../../OS/settingsScreens';
// Panes
import { panesFor, paneFor, type PaneId, type SettingsScreenProps } from './choices';
import { AppearancePane, DateTimePane, DesktopPane, DockPane, ThemesPane } from './panes';
// Styling
import './Preferences.css';

/** Each pane's Mac OS X look (panes.tsx); the panes themselves are in choices.ts */
const VIEWS: Record<PaneId, React.FC> = {
  themes: ThemesPane,
  desktop: DesktopPane,
  appearance: AppearancePane,
  dock: DockPane,
  datetime: DateTimePane
};

interface PreferencesProps {
  /** Open at this pane ('dock' for the Apple menu's Dock Preferences…); Show All when missing or unknown */
  pane?: string;
  /** Changes with each request (launch.tsx), so an open window asked for the same pane again goes back to it */
  request?: number;
}

/**
 * System Preferences. It keeps which pane is open, and shows it in the
 * chosen theme's own screen (OS/settingsScreens.ts), or the Mac's. The
 * place is kept here, above the screens, so a change of theme keeps it:
 * choosing the Wii in the Themes pane lands on the Wii's Theme page.
 */
const Preferences: React.FC<PreferencesProps> = ({ pane: requestedPane, request }) => {
  const { settings } = useSettings();
  const panes = panesFor(settings.os);
  const [paneId, setPaneId] = useState<PaneId | null>(() => paneFor(panes, requestedPane));
  // A new request while open (showApp) switches to its pane, as React's docs
  // advise for state that follows a prop: during render, not in an effect
  const [seenRequest, setSeenRequest] = useState(request);
  if (request !== seenRequest) {
    setSeenRequest(request);
    if (paneFor(panes, requestedPane)) setPaneId(paneFor(panes, requestedPane));
  }
  const Screen = SETTINGS_SCREENS[settings.os] ?? MacPreferences;
  // A pane the theme leaves out shows as the top (Show All)
  return <Screen pane={paneFor(panes, paneId)} onPane={setPaneId} />;
};

/**
 * The Mac's System Preferences, in the Mac OS X style: a grid of panes with
 * icons; clicking one opens it, and Show All goes back. Every choice applies
 * at once and is saved in this browser (SettingsContext).
 */
const MacPreferences: React.FC<SettingsScreenProps> = ({ pane: paneId, onPane }) => {
  const { settings, settingsSaved } = useSettings();
  const panes = panesFor(settings.os);
  const groups = [...new Set(panes.map(p => p.group))];
  const [confirming, setConfirming] = useState(false);
  const pane = panes.find(p => p.id === paneId);
  const View = pane && VIEWS[pane.id];

  return (
    <div className="preferences-app">
      <div className="mac-toolbar preferences-toolbar">
        <button className="preferences-show-all" onClick={() => onPane(null)} disabled={!pane}>
          Show All
        </button>
        <h2 className="preferences-title">{pane ? pane.name : 'System Preferences'}</h2>
      </div>

      <div className="preferences-body">
        {View ? (
          <View />
        ) : (
          <div className="preferences-grid">
            {groups.map(group => (
              <section className="preferences-group" key={group}>
                <h3 className="preferences-group-name">{group}</h3>
                <div className="preferences-group-panes">
                  {panes.filter(p => p.group === group).map(p => (
                    <button key={p.id} className="preferences-pane-button" onClick={() => onPane(p.id)}>
                      <span className={`preferences-icon preferences-icon-${p.id}`} aria-hidden="true" />
                      <span className="preferences-pane-name">{p.name}</span>
                    </button>
                  ))}
                </div>
              </section>
            ))}
            <div className="preferences-footer">
              <button onClick={() => setConfirming(true)}>Restore Defaults…</button>
            </div>
          </div>
        )}
        {!settingsSaved && (
          <p className="preferences-note preferences-warning">
            This browser won't keep settings (a private window?), so these last only this visit.
          </p>
        )}
      </div>

      {confirming && <RestoreSheet onDone={() => setConfirming(false)} />}
    </div>
  );
};

/** The "are you sure?" sheet, dropping from the top of the window as in Mac OS X */
const RestoreSheet: React.FC<{ onDone: () => void }> = ({ onDone }) => {
  const { restoreDefaults } = useSettings();
  const cancel = useRef<HTMLButtonElement>(null);
  const id = useId();

  // Cancel is the safe choice, so it has the focus
  useEffect(() => cancel.current?.focus(), []);

  return (
    <div className="preferences-sheet-backdrop">
      <div
        className="preferences-sheet"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={`${id}-title`}
        aria-describedby={`${id}-text`}
        onKeyDown={e => { if (e.key === 'Escape') onDone(); }}
      >
        <p id={`${id}-title`} className="preferences-sheet-title">Restore every setting to its default?</p>
        <p id={`${id}-text`} className="preferences-sheet-text">
          The theme, desktop picture, text size, highlight colour, Dock and clock go back to how they
          started, and your own picture is removed from this browser.
        </p>
        <div className="preferences-sheet-buttons">
          <button ref={cancel} onClick={onDone}>Cancel</button>
          <button className="mac-button-primary" onClick={() => { restoreDefaults().finally(onDone); }}>
            Restore Defaults
          </button>
        </div>
      </div>
    </div>
  );
};

export default Preferences;
