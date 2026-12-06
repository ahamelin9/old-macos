// Which window is in front, and which ones show, under each kind of frame
// (OS/systems.ts). Pure, so it is tested without a browser; WindowLayer.tsx
// draws from it.
import type { FrameKind } from '../OS/systems';

interface WindowLike {
  minimized: boolean;
  zIndex: number;
}

/** The front window: the highest one that isn't minimized, or none */
export const frontWindow = <W extends WindowLike>(windows: readonly W[]): W | undefined =>
  windows.reduce<W | undefined>((top, w) => (!w.minimized && (!top || w.zIndex > top.zIndex) ? w : top), undefined);

/**
 * Whether a window is out of sight, though still mounted so its app keeps
 * its state. In a Mac window only a minimized one is; full screen shows the
 * front window alone, so every other one is hidden too.
 */
export const isHidden = (w: WindowLike, front: WindowLike | undefined, frame: FrameKind) =>
  w.minimized || (frame === 'fullscreen' && w !== front);
