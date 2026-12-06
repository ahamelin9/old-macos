// What System Preferences offers, for every theme's way of showing it: the
// panes, and each setting's name, its choices in the order they are
// offered, and a line about it. The Mac lays these out as Mac OS X panes
// (Preferences.tsx, panes.tsx); a theme with a Settings screen of its own
// (OS/settingsScreens.ts) draws them its own way. The values, their
// defaults and how they are saved: contexts/settings.ts.
// Packages
import { format } from 'date-fns';
// Context
import { WALLPAPERS, clockPattern, type SettingKey, type Settings } from '../../../contexts/settings';
import { SYSTEMS, systemInfo, type OsId } from '../../OS/systems';

/** The panes, in the order the Show All grid lists them, by group as in Mac OS X */
export const PANES = [
  { id: 'themes', name: 'Themes', group: 'Personal' },
  { id: 'desktop', name: 'Desktop', group: 'Personal' },
  { id: 'appearance', name: 'Appearance', group: 'Personal' },
  { id: 'dock', name: 'Dock', group: 'Personal' },
  { id: 'datetime', name: 'Date & Time', group: 'System' }
] as const;

export type Pane = (typeof PANES)[number];
export type PaneId = Pane['id'];

/** The panes that do something under a theme (the Wii has no desktop picture or Dock) */
export const panesFor = (os: OsId): Pane[] => PANES.filter(p => !systemInfo(os).hidesPanes.includes(p.id));

/** The pane with this id, if the theme shows it */
export const paneFor = (panes: readonly Pane[], id: string | null | undefined): PaneId | null =>
  panes.find(p => p.id === id)?.id ?? null;

export interface Option<T> { value: T; label: string }

export interface SettingInfo<K extends SettingKey = SettingKey> {
  key: K;
  /** The pane it sits in, so a theme that hides the pane hides it too */
  pane: PaneId;
  /** Its name in a list of settings, in Title Case */
  name: string;
  /** The choices, in the order they are offered */
  options: Option<Settings[K]>[];
  /** One line on what it does */
  about: string;
  /** What a choice looks like, beside it ("3:45 PM"). A method, so every setting fits a list of SettingInfo */
  example?(value: Settings[K], settings: Settings): string;
}

// A fixed time for the clock's examples, so they read the same all day
const EXAMPLE = new Date(2000, 0, 1, 15, 45, 30);

/** The clock as a choice would show it, at a quarter to four */
export const clockExample = (clock: Settings['clock'], clockSeconds: boolean) =>
  format(EXAMPLE, clockPattern({ clock, clockSeconds }));

const onOff: Option<boolean>[] = [{ value: true, label: 'On' }, { value: false, label: 'Off' }];

/**
 * Every setting, in the order a list shows them (pane by pane). TypeScript
 * fails the build until a setting added to CHOICES has a line here.
 */
export const SETTINGS_INFO: { [K in SettingKey]: SettingInfo<K> } = {
  os: {
    key: 'os',
    pane: 'themes',
    name: 'Theme',
    options: SYSTEMS.map(s => ({ value: s.id, label: s.name })),
    about: 'The whole site changes, every app with it. Open apps stay as they are, and your other settings carry over.'
  },
  wallpaper: {
    key: 'wallpaper',
    pane: 'desktop',
    name: 'Desktop Picture',
    options: [...WALLPAPERS.map(w => ({ value: w.id, label: w.name })), { value: 'custom', label: 'Your Picture' }],
    about: 'The picture behind the windows.'
  },
  theme: {
    key: 'theme',
    pane: 'appearance',
    name: 'Appearance',
    options: [{ value: 'system', label: 'System' }, { value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }],
    about: "System follows your computer's light or dark setting, and changes when it does."
  },
  textSize: {
    key: 'textSize',
    pane: 'appearance',
    name: 'Text Size',
    options: [
      { value: 'small', label: 'Small' },
      { value: 'medium', label: 'Medium' },
      { value: 'large', label: 'Large' },
      { value: 'larger', label: 'Larger' }
    ],
    about: 'The size of the text in every app, and all around them.'
  },
  highlight: {
    key: 'highlight',
    pane: 'appearance',
    name: 'Highlight Colour',
    options: [{ value: 'blue', label: 'Blue' }, { value: 'graphite', label: 'Graphite' }],
    about: 'Graphite turns the blue of title bars, buttons and selections grey.'
  },
  dockSize: {
    key: 'dockSize',
    pane: 'dock',
    name: 'Dock Size',
    options: [{ value: 'small', label: 'Small' }, { value: 'medium', label: 'Medium' }, { value: 'large', label: 'Large' }],
    about: 'On a phone the Dock shows five apps, and Large stays Medium so they fit.'
  },
  dockMagnify: {
    key: 'dockMagnify',
    pane: 'dock',
    name: 'Magnification',
    options: onOff,
    about: "The Dock's icons grow under the pointer."
  },
  clock: {
    key: 'clock',
    pane: 'datetime',
    name: 'Clock',
    options: [{ value: '12', label: '12-hour' }, { value: '24', label: '24-hour' }],
    about: 'How the time is shown.',
    example: (clock, settings) => clockExample(clock, settings.clockSeconds)
  },
  clockSeconds: {
    key: 'clockSeconds',
    pane: 'datetime',
    name: 'Seconds',
    options: onOff,
    about: 'Whether the clock shows the seconds too.',
    example: (clockSeconds, settings) => clockExample(settings.clock, clockSeconds)
  }
};

/** A setting's choices, typed for its value */
export const optionsFor = <K extends SettingKey>(key: K): Option<Settings[K]>[] => SETTINGS_INFO[key].options;

/** The settings a theme shows, in list order: those in the panes it keeps */
export const settingsFor = (os: OsId): SettingInfo[] => {
  const panes = panesFor(os).map(p => p.id);
  return (Object.values(SETTINGS_INFO) as SettingInfo[]).filter(s => panes.includes(s.pane));
};

/** The label of a setting's current choice */
export const chosenLabel = (info: SettingInfo, settings: Settings) =>
  info.options.find(o => o.value === settings[info.key])?.label ?? String(settings[info.key]);

/**
 * What a theme's own Settings screen gets from System Preferences: the pane
 * it is on, shared with every theme's screen so a change of theme keeps
 * the place, and a way to move it (null is the top: Show All on the Mac).
 */
export interface SettingsScreenProps {
  pane: PaneId | null;
  onPane: (pane: PaneId | null) => void;
}
