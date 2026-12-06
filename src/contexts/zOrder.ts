// The order windows stack in. Each one brought to the front gets a z-index
// above all the others; once that passes Z_CEILING they are numbered again
// from 2, in the same order, so a window can never climb over the chrome:
// the Mac's menu bar and Dock (1000), the Wii's channel bar and HOME Menu.

/** The highest z-index a window keeps before the windows are numbered again */
export const Z_CEILING = 900;

interface Stacked { zIndex: number }

/** The z-index that puts a window in front of all the others */
export const frontZ = (windows: readonly Stacked[]) => Math.max(1, ...windows.map(w => w.zIndex)) + 1;

/** The same windows, numbered again from 2 in the same order once one passes the ceiling */
export const keepUnder = <W extends Stacked>(windows: W[]): W[] => {
  if (!windows.some(w => w.zIndex > Z_CEILING)) return windows;
  const order = [...windows].sort((a, b) => a.zIndex - b.zIndex);
  return windows.map(w => ({ ...w, zIndex: order.indexOf(w) + 2 }));
};
