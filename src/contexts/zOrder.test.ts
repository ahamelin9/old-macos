import { describe, expect, it } from 'vitest';
import { frontZ, keepUnder, Z_CEILING } from './zOrder';

describe('frontZ', () => {
  it('is one above the highest, and 2 for the first window', () => {
    expect(frontZ([])).toBe(2);
    expect(frontZ([{ zIndex: 2 }, { zIndex: 7 }, { zIndex: 4 }])).toBe(8);
  });
});

describe('keepUnder', () => {
  it('leaves the windows alone under the ceiling (the same array)', () => {
    const windows = [{ id: 1, zIndex: 5 }, { id: 2, zIndex: Z_CEILING }];
    expect(keepUnder(windows)).toBe(windows);
  });

  it('numbers them again from 2, in the same stacking order, past the ceiling', () => {
    const windows = [{ id: 1, zIndex: 40 }, { id: 2, zIndex: Z_CEILING + 1 }, { id: 3, zIndex: 3 }, { id: 4, zIndex: 600 }];
    expect(keepUnder(windows).map(w => [w.id, w.zIndex])).toEqual([[1, 3], [2, 5], [3, 2], [4, 4]]);
  });

  it('keeps a thousand trips to the front under the ceiling', () => {
    let windows = [{ id: 1, zIndex: 2 }, { id: 2, zIndex: 3 }];
    for (let i = 0; i < 1000; i++) {
      const back = windows.reduce((a, b) => (a.zIndex < b.zIndex ? a : b));
      const z = frontZ(windows);
      windows = keepUnder(windows.map(w => (w === back ? { ...w, zIndex: z } : w)));
    }
    expect(Math.max(...windows.map(w => w.zIndex))).toBeLessThanOrEqual(Z_CEILING);
  });
});
