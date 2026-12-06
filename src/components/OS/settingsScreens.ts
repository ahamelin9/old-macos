// Each OS theme's own System Preferences screen, by id, as the system it
// dresses up as laid out its settings (the Wii's Settings, with its big
// buttons). A theme with no line here shows the Mac's: Show All and its
// panes (Apps/Preferences/Preferences.tsx). Every screen draws the same
// settings, from Apps/Preferences/choices.ts.
import type { ComponentType } from 'react';
import type { SettingsScreenProps } from '../Apps/Preferences/choices';
import type { OsId } from './systems';
import WiiSettings from './Wii/WiiSettings';

export const SETTINGS_SCREENS: Partial<Record<OsId, ComponentType<SettingsScreenProps>>> = {
  wii: WiiSettings
};
