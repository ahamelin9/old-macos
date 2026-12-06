import { describe, expect, it } from 'vitest';
import { frontWindow, isHidden } from './layer';

const w = (id: number, zIndex: number, minimized = false) => ({ id, zIndex, minimized });

describe('frontWindow', () => {
  it('is the highest window that is showing', () => {
    const windows = [w(1, 5), w(2, 9), w(3, 7)];
    expect(frontWindow(windows)?.id).toBe(2);
  });

  it('skips minimized windows, however high', () => {
    const windows = [w(1, 5), w(2, 9, true)];
    expect(frontWindow(windows)?.id).toBe(1);
  });

  it('is none when every window is minimized, or there are none', () => {
    expect(frontWindow([w(1, 5, true)])).toBeUndefined();
    expect(frontWindow([])).toBeUndefined();
  });
});

describe('isHidden', () => {
  const windows = [w(1, 5), w(2, 9), w(3, 12, true)];
  const front = frontWindow(windows);

  it('hides only minimized windows in Mac windows', () => {
    expect(windows.map(x => isHidden(x, front, 'window'))).toEqual([false, false, true]);
  });

  it('shows the front window alone full screen', () => {
    expect(windows.map(x => isHidden(x, front, 'fullscreen'))).toEqual([true, false, true]);
  });

  it('shows nothing full screen when every window is minimized (the home screen)', () => {
    const away = windows.map(x => ({ ...x, minimized: true }));
    expect(away.map(x => isHidden(x, frontWindow(away), 'fullscreen'))).toEqual([true, true, true]);
  });
});
