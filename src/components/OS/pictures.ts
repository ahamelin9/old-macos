// Each OS theme's little picture, for System Preferences' Themes pane. Each
// lives with its theme (OS/<Name>/<Name>Picture.tsx); TypeScript fails the
// build until a new theme in systems.ts has one here.
import type { ComponentType } from 'react';
import type { OsId } from './systems';
import MacPicture from './Mac/MacPicture';
import WiiPicture from './Wii/WiiPicture';

export const PICTURES: Record<OsId, ComponentType> = {
  mac: MacPicture,
  wii: WiiPicture
};
