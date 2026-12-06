// The HOME Menu, over the open channel, as on the console: a band along the
// top (its name and Close), Wii Menu and Reset in the middle, and a band
// along the bottom listing every open channel to jump to.
// React
import React, { useEffect, useId, useRef } from 'react';
// Context
import { useWindows, type DesktopWindow } from '../../../contexts/useWindows';
import { appInfo } from '../../Apps/apps';
import { windowsShowing } from './channels';
import { CloseGlyph, PageGlyph } from './glyphs';

interface HomeMenuProps {
  /** The channel it was opened over */
  front: DesktopWindow;
  /** Close it; `refocus` hands the focus back to the HOME button (not when a channel changes) */
  onClose: (refocus: boolean) => void;
}

const FOCUSABLE = 'button:not(:disabled)';

const HomeMenu = ({ front, onClose }: HomeMenuProps) => {
  const { windows, minimizeWindow, closeWindow, openApp, restoreWindow, focusWindow } = useWindows();
  const first = useRef<HTMLButtonElement>(null);
  const id = useId();

  useEffect(() => first.current?.focus(), []);

  /** Back to the Wii Menu. Every channel stays open, minimized, so it comes back as it was */
  const wiiMenu = () => {
    onClose(false);
    for (const windowId of windowsShowing(windows)) minimizeWindow(windowId);
  };

  /** Start the channel again from the beginning; a document (no app) just closes */
  const reset = () => {
    onClose(false);
    closeWindow(front.id);
    if (front.appId) openApp(front.appId);
  };

  const switchTo = (w: DesktopWindow) => {
    onClose(w.id === front.id);
    if (w.minimized) restoreWindow(w.id);
    else focusWindow(w.id);
  };

  // Escape closes it; Tab goes round its own buttons, as it is modal
  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      onClose(true);
      return;
    }
    if (e.key !== 'Tab') return;
    const buttons = [...e.currentTarget.querySelectorAll<HTMLElement>(FOCUSABLE)];
    if (!buttons.length) return;
    const at = buttons.indexOf(document.activeElement as HTMLElement);
    const next = e.shiftKey ? (at <= 0 ? buttons.length - 1 : at - 1) : (at === buttons.length - 1 ? 0 : at + 1);
    e.preventDefault();
    buttons[next].focus();
  };

  // A click on the dimmed channel itself, outside the bands and buttons,
  // closes it. On click, not on pointerdown: a menu gone at pointerdown
  // would let the rest of the press land on the app behind (a tap's click
  // on a phone, a mousedown taking the focus off HOME).
  const clickOutside = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) onClose(true);
  };

  return (
    <div
      className="wii-homemenu"
      role="dialog"
      aria-modal="true"
      aria-labelledby={`${id}-title`}
      // Focusable itself, so a click on its title or bands keeps the focus
      // inside, where Escape and Tab still work
      tabIndex={-1}
      onKeyDown={onKeyDown}
      onClick={clickOutside}
    >
      <div className="wii-homemenu-top">
        <span id={`${id}-title`} className="wii-homemenu-title">HOME Menu</span>
        <button type="button" className="wii-homemenu-close" onClick={() => onClose(true)}>
          <CloseGlyph />
          Close
        </button>
      </div>

      <div className="wii-homemenu-middle" onClick={clickOutside}>
        <button ref={first} type="button" className="wii-homemenu-big" onClick={wiiMenu}>Wii Menu</button>
        <button type="button" className="wii-homemenu-big" onClick={reset}>{front.appId ? 'Reset' : 'Close Page'}</button>
      </div>

      <div className="wii-homemenu-bottom">
        <span className="wii-homemenu-label">Open channels</span>
        <div className="wii-homemenu-channels">
          {windows.map(w => (
            <button
              key={w.id}
              type="button"
              className={`wii-homemenu-channel${w.id === front.id ? ' wii-homemenu-channel-current' : ''}`}
              aria-current={w.id === front.id || undefined}
              onClick={() => switchTo(w)}
            >
              {w.appId ? <img className="wii-homemenu-channel-icon" src={appInfo(w.appId).icon} alt="" /> : <PageGlyph />}
              <span className="wii-homemenu-channel-name">{w.title}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default HomeMenu;
