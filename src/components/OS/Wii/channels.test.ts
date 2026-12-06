import { describe, expect, it } from 'vitest';
import { APPS } from '../../Apps/apps';
import { PAGE, channelApps, emptySlots, windowsShowing } from './channels';

describe('channelApps', () => {
  const ids = channelApps().map(a => a.id);

  it('is every app in the Dock but System Preferences and the Trash, in Dock order', () => {
    const dock = APPS.filter(a => a.inDock).map(a => a.id).filter(id => id !== 'preferences' && id !== 'trash');
    expect(ids).toEqual(dock);
  });

  it('starts with Finder and leaves out the Apple menu’s windows', () => {
    expect(ids[0]).toBe('finder');
    expect(ids).not.toContain('about');
    expect(ids).not.toContain('forcequit');
  });

  it('fits on one page of the grid today', () => {
    expect(ids.length).toBeLessThanOrEqual(PAGE);
  });
});

describe('emptySlots', () => {
  it('fills out the last page', () => {
    expect(emptySlots(10)).toBe(2);
    expect(emptySlots(1)).toBe(11);
    expect(emptySlots(13)).toBe(11);
  });

  it('adds none to a full page', () => {
    expect(emptySlots(12)).toBe(0);
    expect(emptySlots(24)).toBe(0);
  });

  it('leaves whole rows at 2, 3 and 4 columns', () => {
    for (const n of [1, 5, 10, 12, 17]) {
      const slots = n + emptySlots(n);
      for (const columns of [2, 3, 4]) expect(slots % columns).toBe(0);
    }
  });
});

describe('windowsShowing', () => {
  it('is every window that isn’t minimized', () => {
    expect(windowsShowing([{ id: 1, minimized: false }, { id: 2, minimized: true }, { id: 3, minimized: false }])).toEqual([1, 3]);
  });
});
