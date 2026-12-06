// The bar along the bottom of the screen while a channel is open: the
// channel's name on the left and the HOME button on the right, a round
// house as on the Wii Remote, which opens the HOME Menu. It sits under the app, never over it (the app's frame stops
// at --os-frame-bottom), so it covers none of an app's own controls.
import type { RefObject } from 'react';
import type { DesktopWindow } from '../../../contexts/useWindows';
import { appInfo } from '../../Apps/apps';
import { HouseGlyph, PageGlyph } from './glyphs';

interface ChannelBarProps {
  window: DesktopWindow;
  menuOpen: boolean;
  onHome: () => void;
  homeButton: RefObject<HTMLButtonElement | null>;
}

const ChannelBar = ({ window, menuOpen, onHome, homeButton }: ChannelBarProps) => (
  <div className="wii-channel-bar">
    <span className="wii-channel-bar-name">
      {window.appId
        ? <img className="wii-channel-bar-icon" src={appInfo(window.appId).icon} alt="" />
        : <PageGlyph />}
      <span className="wii-channel-bar-title">{window.title}</span>
    </span>
    <button
      ref={homeButton}
      type="button"
      className="wii-home-button"
      onClick={onHome}
      aria-label="HOME Menu"
      title="HOME Menu"
      aria-haspopup="dialog"
      aria-expanded={menuOpen}
    >
      <span className="wii-home-button-face"><HouseGlyph /></span>
    </button>
  </div>
);

export default ChannelBar;
