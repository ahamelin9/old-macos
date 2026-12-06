// The OS themes: the systems the whole site can dress up as, chosen in
// System Preferences' Themes pane (the `os` setting). Each one is a shell
// round the same apps and windows: its own home screen and chrome
// (OS/Shell.tsx picks it), how it frames an app, and its own token values
// (src/styles/os/<id>.css). This file holds no components, so settings.ts
// and the checks can read it. Adding a theme: the system-map skill,
// themes.md.

/**
 * How a theme frames each app's window (Window.tsx):
 *  - window: a Mac window you can drag, resize, minimize and maximize;
 *  - fullscreen: one app at a time fills the screen, the rest stay mounted,
 *    hidden, as minimized windows do.
 */
export type FrameKind = 'window' | 'fullscreen';

export interface SystemInfo {
  /** Stable: saved in the settings and put on <html> as data-os */
  id: string;
  /** Its name in the Themes pane */
  name: string;
  /** The year it came out, for the pane */
  year: string;
  /** One line for the Themes pane */
  blurb: string;
  frame: FrameKind;
  /** System Preferences panes that do nothing under this theme, so the pane leaves them out */
  hidesPanes: readonly string[];
}

/** In the Themes pane's order. The first is the default. */
export const SYSTEMS = [
  {
    id: 'mac',
    name: 'Mac OS',
    year: '1999',
    blurb: 'The menu bar, windows you can move about, and the Dock.',
    frame: 'window',
    hidesPanes: []
  },
  {
    id: 'wii',
    name: 'Wii',
    year: '2006',
    blurb: 'Every app is a channel on the Wii Menu, and opens full screen.',
    frame: 'fullscreen',
    hidesPanes: ['desktop', 'dock']
  }
] as const satisfies readonly SystemInfo[];

export type OsId = (typeof SYSTEMS)[number]['id'];

export const systemInfo = (id: OsId): SystemInfo => SYSTEMS.find(s => s.id === id)!;
