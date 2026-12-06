// System Preferences under the Wii, laid out as the console laid out its
// own settings: a list of big buttons, four to a page, each a setting with
// its current choice beside it; the arrows, a swipe or the arrow keys turn
// the page. A setting opens a page of big choices, which apply at once,
// and Back goes to the list. The list has no way home of its own: the
// channel bar's HOME button is that. The settings are the Mac's, from
// Apps/Preferences/choices.ts. How it fits: the system-map skill, themes.md.
// React
import React, { useEffect, useId, useRef, useState } from 'react';
// Context
import { useSettings } from '../../../contexts/useSettings';
import type { SettingKey, Settings } from '../../../contexts/settings';
import {
  SETTINGS_INFO, chosenLabel, settingsFor, type SettingInfo, type SettingsScreenProps
} from '../../Apps/Preferences/choices';
// The theme's parts
import { PICTURES } from '../pictures';
import type { OsId } from '../systems';
import { ArrowGlyph } from './glyphs';
// Styling
import './WiiSettings.css';

/** Buttons on a page of the list, as on the console */
const PER_PAGE = 4;

type View = { kind: 'list' } | { kind: 'setting'; key: SettingKey } | { kind: 'restore' };

/** What a button in the list stands for: a setting, or Restore Defaults at the end */
type Item = SettingInfo | 'restore';
const itemId = (item: Item) => (item === 'restore' ? 'restore' : item.key);

/** Choices side by side: up to three in a row, four as two by two */
const columnsFor = (count: number) => (count === 4 ? 2 : Math.min(count, 3));

const WiiSettings: React.FC<SettingsScreenProps> = ({ pane, onPane }) => {
  const { settings, change, restoreDefaults, settingsSaved } = useSettings();
  const shown = settingsFor(settings.os);
  const items: Item[] = [...shown, 'restore'];
  const pages = Math.ceil(items.length / PER_PAGE);
  const firstIn = (id: string | null) => shown.find(s => s.pane === id);

  const [view, setView] = useState<View>(() => {
    const first = firstIn(pane);
    return first ? { kind: 'setting', key: first.key } : { kind: 'list' };
  });
  const [page, setPage] = useState(0);
  const current = Math.min(page, pages - 1);
  // Which way the last page turn went, for the slide (0: no turn yet)
  const [direction, setDirection] = useState(0);
  // The list button to give the focus back to, coming back from its page
  const [returnTo, setReturnTo] = useState<string | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const focusFirstItem = useRef(false);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const titleId = useId();
  const groupName = useId();

  // A pane asked for from above (System Preferences opened at one) opens
  // its first setting, as React's docs advise for state that follows a
  // prop: during render. Our own moves (open, back) keep the two in step.
  const [seenPane, setSeenPane] = useState(pane);
  if (pane !== seenPane) {
    setSeenPane(pane);
    const onScreen = view.kind === 'setting' ? SETTINGS_INFO[view.key].pane : null;
    if (pane !== onScreen) {
      const first = firstIn(pane);
      setView(first ? { kind: 'setting', key: first.key } : { kind: 'list' });
    }
  }

  const open = (item: Item) => {
    if (item === 'restore') {
      setView({ kind: 'restore' });
    } else {
      setView({ kind: 'setting', key: item.key });
      onPane(item.pane);
    }
  };

  /** Back to the list, on the page of the button that was pressed, with the focus on it */
  const back = () => {
    const id = view.kind === 'setting' ? view.key : 'restore';
    const at = items.findIndex(i => itemId(i) === id);
    setPage(Math.max(0, Math.floor(at / PER_PAGE)));
    setDirection(0);
    setReturnTo(id);
    setView({ kind: 'list' });
    onPane(null);
  };

  const turn = (by: number, byKey = false) => {
    const next = current + by;
    if (next < 0 || next >= pages) return;
    // The arrow just pressed hides on the last page, so the focus moves to the list
    focusFirstItem.current = byKey || next === 0 || next === pages - 1;
    setDirection(by);
    setPage(next);
  };

  // The focus follows the page: the chosen choice, Cancel, or back on the button pressed
  const viewKey = view.kind === 'setting' ? view.key : view.kind;
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    if (viewKey === 'restore') el.querySelector<HTMLButtonElement>('.wii-settings-cancel')?.focus();
    else if (viewKey !== 'list') el.querySelector<HTMLInputElement>('.wii-settings-radio:checked')?.focus();
    else if (returnTo) el.querySelector<HTMLButtonElement>(`[data-item="${returnTo}"]`)?.focus();
  }, [viewKey, returnTo]);

  useEffect(() => {
    if (!focusFirstItem.current) return;
    focusFirstItem.current = false;
    root.current?.querySelector<HTMLButtonElement>('.wii-settings-item')?.focus();
  }, [current]);

  const onListKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); turn(1, true); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); turn(-1, true); }
  };

  // A finger swiping sideways turns the page
  const onTouchStart = (e: React.TouchEvent) => {
    touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    const from = touch.current;
    touch.current = null;
    if (!from) return;
    const dx = e.changedTouches[0].clientX - from.x, dy = e.changedTouches[0].clientY - from.y;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) turn(dx < 0 ? 1 : -1);
  };

  const info = view.kind === 'setting' ? (SETTINGS_INFO[view.key] as SettingInfo) : null;
  const title = info ? info.name : view.kind === 'restore' ? 'Restore Defaults' : 'Settings';

  return (
    <div className="wii-settings" ref={root}>
      <header className="wii-settings-head">
        <h2 className="wii-settings-title" id={titleId}>{title}</h2>
        {view.kind === 'list' && pages > 1 && (
          <span className="wii-settings-dots" aria-hidden="true">
            {Array.from({ length: pages }, (_, i) => (
              <span key={i} className={`wii-settings-dot${i === current ? ' wii-settings-dot-on' : ''}`} />
            ))}
          </span>
        )}
      </header>

      <div className="wii-settings-body">
        {view.kind === 'list' && (
          <>
            <div className="wii-settings-pager" onKeyDown={onListKey} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
              <button
                type="button"
                className="wii-settings-arrow wii-settings-arrow-left"
                aria-label="Previous page"
                disabled={current === 0}
                onClick={() => turn(-1)}
              >
                <ArrowGlyph />
              </button>
              <ul
                key={current}
                className={`wii-settings-list wii-settings-from-${direction > 0 ? 'right' : direction < 0 ? 'left' : 'none'}`}
                aria-label={`Settings, page ${current + 1} of ${pages}`}
              >
                {items.slice(current * PER_PAGE, (current + 1) * PER_PAGE).map(item => (
                  <li key={itemId(item)}>
                    <button type="button" className="wii-settings-item" data-item={itemId(item)} onClick={() => open(item)}>
                      <span className="wii-settings-item-name">{item === 'restore' ? 'Restore Defaults' : item.name}</span>
                      {item !== 'restore' && <span className="wii-settings-item-value">{chosenLabel(item, settings)}</span>}
                    </button>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                className="wii-settings-arrow"
                aria-label="Next page"
                disabled={current === pages - 1}
                onClick={() => turn(1)}
              >
                <ArrowGlyph />
              </button>
            </div>
            {!settingsSaved && (
              <p className="wii-settings-note">This browser won't keep settings (a private window?), so these last only this visit.</p>
            )}
          </>
        )}

        {info && (
          <div className="wii-settings-page" key={info.key}>
            <p className="wii-settings-about">{info.about}</p>
            <div
              className={`wii-settings-choices${info.key === 'os' ? ' wii-settings-choices-pictures' : ''}`}
              style={{ '--wii-settings-columns': columnsFor(info.options.length) } as React.CSSProperties}
              role="radiogroup"
              aria-labelledby={titleId}
            >
              {info.options.map(option => {
                const chosen = settings[info.key] === option.value;
                const Picture = info.key === 'os' ? PICTURES[option.value as OsId] : null;
                return (
                  <label key={String(option.value)} className={`wii-settings-choice${chosen ? ' wii-settings-choice-chosen' : ''}`}>
                    <input
                      type="radio"
                      className="wii-settings-radio"
                      name={groupName}
                      checked={chosen}
                      onChange={() => change({ [info.key]: option.value } as Partial<Settings>)}
                    />
                    {Picture && <span className="wii-settings-picture"><Picture /></span>}
                    <span className="wii-settings-choice-text">
                      <span className="wii-settings-lamp" aria-hidden="true" />
                      {option.label}
                      {info.example && <span className="wii-settings-example">{info.example(option.value, settings)}</span>}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>
        )}

        {view.kind === 'restore' && (
          <div className="wii-settings-page">
            <p className="wii-settings-about">
              Every setting goes back to how it started, so the site turns back into Mac OS, and your own desktop
              picture is removed from this browser.
            </p>
            <div className="wii-settings-confirm">
              <button type="button" className="wii-settings-button wii-settings-cancel" onClick={back}>Cancel</button>
              <button type="button" className="wii-settings-button" onClick={() => { void restoreDefaults(); }}>Restore</button>
            </div>
          </div>
        )}
      </div>

      {view.kind !== 'list' && (
        <footer className="wii-settings-foot">
          <button type="button" className="wii-settings-button wii-settings-back" onClick={back}>Back</button>
        </footer>
      )}
    </div>
  );
};

export default WiiSettings;
