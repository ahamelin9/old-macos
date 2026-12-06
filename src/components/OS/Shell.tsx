// The screen everything sits on, for whichever OS theme is chosen
// (systems.ts, the `os` setting). The one place a theme plugs in: its own
// parts (its "chrome": the Mac's menu bar and Dock, the Wii Menu), the class
// and background of the screen, and how its windows are framed.
import type { ComponentType, CSSProperties } from 'react';
// Context
import { useSettings, type SettingsContextType } from '../../contexts/useSettings';
// The themes' parts
import Desktop from '../Desktop/Desktop';
import WiiMenu from './Wii/WiiMenu';
import WindowLayer from '../Window/WindowLayer';
import { systemInfo, type OsId } from './systems';

interface ShellParts {
  /**
   * The theme's own parts, drawn before the windows. Anything of its own
   * that must sit above them (a menu bar, the Dock, the Wii's HOME button)
   * does so by z-index.
   */
  Chrome: ComponentType;
  /** The screen's class: it is the windows' containing block */
  rootClass: string;
  /** The screen's background, if it comes from the settings */
  rootStyle?: (settings: SettingsContextType) => CSSProperties;
}

/** Each theme's parts, by id. TypeScript fails the build until a new theme in systems.ts has a line here. */
const SHELLS: Record<OsId, ShellParts> = {
  mac: {
    Chrome: Desktop,
    rootClass: 'desktop',
    // The chosen desktop picture (tokens.css, --wallpaper-*). The visitor's
    // own picture shows as plain colour until IndexedDB hands it back.
    rootStyle: ({ wallpaper, pictureUrl }) => ({
      background: wallpaper === 'custom' && pictureUrl
        ? `url(${pictureUrl}) var(--wallpaper-custom)`
        : `var(--wallpaper-${wallpaper})`
    })
  },
  wii: {
    Chrome: WiiMenu,
    rootClass: 'wii-shell'
  }
};

/**
 * The chosen theme's screen. Its chrome comes first and the windows second,
 * always at the same two places, so a change of theme swaps the chrome and
 * re-frames the windows without remounting a single app: Music keeps
 * playing, Field Guide keeps its search.
 */
const Shell = () => {
  const settings = useSettings();
  const os = settings.settings.os;
  const { Chrome, rootClass, rootStyle } = SHELLS[os];
  return (
    <div className={rootClass} style={rootStyle?.(settings)}>
      <Chrome key={os} />
      <WindowLayer frame={systemInfo(os).frame} />
    </div>
  );
};

export default Shell;
