// What the Wii Menu shows, worked out from the app list and the open
// windows. Pure, so it is tested without a browser (channels.test.ts);
// the Wii's components draw it.
import { APPS, type AppId } from '../../Apps/apps';

/** An app, with its id typed as an AppId */
export type ChannelApp = (typeof APPS)[number];

/**
 * Apps that aren't channels: System Preferences is the round Wii button at
 * the bottom left, as the console's settings were, and a Wii has no Trash.
 * Any other app in the Dock is a channel, so a new app appears here with no
 * change (with the default banner until it has its own: banners/).
 */
const NOT_CHANNELS: readonly AppId[] = ['preferences', 'trash'];

/** A page of the grid: 4 by 3, as on the console. 2, 3 and 4 columns all fill whole rows of it. */
export const PAGE = 12;

/** The channels, in Dock order */
export const channelApps = (): ChannelApp[] => APPS.filter(app => app.inDock && !NOT_CHANNELS.includes(app.id));

/** How many empty slots fill out the last page, as the console's grey ones did */
export const emptySlots = (channels: number, page = PAGE) => (page - (channels % page)) % page;

interface WindowLike {
  id: number;
  minimized: boolean;
}

/** The windows the HOME Menu's "Wii Menu" sends away: every one showing. They stay mounted, minimized. */
export const windowsShowing = (windows: readonly WindowLike[]) => windows.filter(w => !w.minimized).map(w => w.id);
