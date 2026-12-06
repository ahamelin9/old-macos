import React, { useState, useRef, useEffect, useLayoutEffect, useMemo } from 'react';
import { useWindows, MENU_BAR_HEIGHT, OwnWindowContext, Point, Size } from '../../contexts/useWindows';
import type { FrameKind } from '../OS/systems';
import { FALLBACK_SCALE, scaleToTile } from './scale';
import './styles.css';

interface WindowProps {
  id: number;
  title: string;
  children: React.ReactNode;
  onClose?: () => void;
  position: Point;
  size: Size;
  zIndex: number;
  maximized: boolean;
  /** Hidden in the Dock, but still mounted, so the app keeps its state */
  minimized: boolean;
  /**
   * Out of sight but still mounted: minimized, or, full screen, any window
   * but the front one (layer.ts). Its app is told it is minimized.
   */
  hidden: boolean;
  /** The front window: its buttons are in colour, the others' are grey until hovered */
  active: boolean;
  /**
   * How the OS theme frames it (OS/systems.ts): a Mac window, or full
   * screen with no title bar, one app at a time
   */
  frame: FrameKind;
}

const MIN_SIZE: Size = { width: 300, height: 200 };

/** The space between the menu bar and the dock, which floats over the desktop */
const availableDesktopSize = (): Size => {
  const dockElement = document.querySelector('.dock');
  const dockHeight = dockElement ? dockElement.getBoundingClientRect().height : 0;
  // The dock floats this far above the bottom of the screen
  const dockHoverOffset = 12;
  // Keeps the window from touching the dock
  const buffer = 10;
  return {
    width: window.innerWidth,
    height: window.innerHeight - MENU_BAR_HEIGHT - dockHeight - dockHoverOffset - buffer
  };
};

interface Gesture {
  kind: 'move' | 'resize';
  pointerX: number;
  pointerY: number;
  position: Point;
  size: Size;
}

/** Where a drag or resize puts the window, with the pointer now at (x, y) */
const frameAfter = (g: Gesture, x: number, y: number): { position: Point; size: Size } => {
  const dx = x - g.pointerX;
  const dy = y - g.pointerY;
  if (g.kind === 'move') return { position: { x: g.position.x + dx, y: g.position.y + dy }, size: g.size };
  return {
    position: g.position,
    size: { width: Math.max(MIN_SIZE.width, g.size.width + dx), height: Math.max(MIN_SIZE.height, g.size.height + dy) }
  };
};

/**
 * A desktop window. Its frame lives in the window context; while a drag or
 * resize is under way the live frame is kept here and saved to the context
 * when the pointer is released, so the window keeps its place through
 * minimize, restore and maximize.
 *
 * A minimized window stays mounted, hidden (`window-minimized`: invisible,
 * inert and aria-hidden), so its app keeps its state. The Scale effect
 * shrinks it into its tile in the Dock and grows it back out: this file aims
 * it (--window-to-dock), styles.css runs it.
 *
 * Full screen (an OS theme such as the Wii) it has no title bar or resize
 * handle and fills the space the theme leaves (styles.css). Either way the
 * app sits in the same element, at the same place in the tree, so switching
 * themes keeps every app's state (OS/Shell.tsx).
 */
const Window: React.FC<WindowProps> = ({
  id,
  title,
  children,
  onClose,
  position,
  size,
  zIndex,
  maximized,
  minimized,
  hidden,
  active,
  frame: frameKind
}) => {
  const fullscreen = frameKind === 'fullscreen';
  const windowRef = useRef<HTMLDivElement>(null);
  const gesture = useRef<Gesture | null>(null);
  const [liveFrame, setLiveFrame] = useState<{ position: Point; size: Size } | null>(null);
  const { windows, focusWindow, setWindowFrame, minimizeWindow, maximizeWindow, unmaximizeWindow } = useWindows();

  const frame = liveFrame ?? { position, size };

  const startGesture = (kind: Gesture['kind'], e: React.PointerEvent) => {
    e.preventDefault();
    gesture.current = { kind, pointerX: e.clientX, pointerY: e.clientY, position, size };
    // Captured by the title bar (or the handle), not the whole window, so a
    // double-click still lands on the title bar
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerDownDrag = (e: React.PointerEvent) => {
    if (maximized || (e.target as HTMLElement).closest('button')) return;
    startGesture('move', e);
  };

  const onPointerDownResize = (e: React.PointerEvent) => {
    if (maximized) return;
    startGesture('resize', e);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const g = gesture.current;
    if (!g) return;
    e.preventDefault();
    setLiveFrame(frameAfter(g, e.clientX, e.clientY));
  };

  // The frame to keep comes from where the pointer is let go, not from the
  // last frame drawn: the last move can arrive in the same moment as the
  // release, before React has drawn it, and a quick drag would stop short
  // (window-check caught it, 2026-12-05). A cancel has no reliable place, so
  // it keeps the last frame drawn.
  const onPointerUp = (e: React.PointerEvent) => {
    const g = gesture.current;
    if (!g) return;
    gesture.current = null;
    const moved = e.clientX !== g.pointerX || e.clientY !== g.pointerY;
    const final = e.type === 'pointercancel' ? liveFrame : liveFrame || moved ? frameAfter(g, e.clientX, e.clientY) : null;
    if (final) setWindowFrame(id, final.position, final.size);
    setLiveFrame(null);
    const captor = e.target as Element;
    if (captor.hasPointerCapture?.(e.pointerId)) captor.releasePointerCapture(e.pointerId);
  };

  // Double-clicking the title bar minimizes, as in Mac OS X (not on its buttons)
  const onTitleBarDoubleClick = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('button')) return;
    minimizeWindow(id);
  };

  const handleToggleMaximize = () => {
    if (maximized) {
      unmaximizeWindow(id);
    } else {
      maximizeWindow(id, { x: 0, y: MENU_BAR_HEIGHT }, availableDesktopSize());
    }
  };

  // A maximized window follows the browser's size (a phone turning, say),
  // including any change while it was minimized. Full screen, its frame
  // isn't used, so it is left as it was for a return to the Mac.
  useEffect(() => {
    if (!maximized || fullscreen) return;
    const fit = () => setWindowFrame(id, { x: 0, y: MENU_BAR_HEIGHT }, availableDesktopSize());
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, [maximized, fullscreen, id, setWindowFrame]);

  // Aim the Scale effect at this window's tile in the Dock. The Dock draws
  // the tile in the same render (it comes first in the desktop, so it has
  // already fitted itself to the screen). Aimed again while minimized when
  // other tiles come or go, or the screen changes, so a restore grows from
  // where the tile is now.
  const minimizedIds = windows.filter(w => w.minimized).map(w => w.id).join(' ');
  useLayoutEffect(() => {
    const el = windowRef.current;
    if (!minimized || fullscreen || !el) return;
    const aim = () => {
      const tile = document.querySelector(`.dock [data-window-ids~="${id}"] .dock-icon`)?.getBoundingClientRect();
      // The desktop sits at the top left of the screen, so the window's own
      // offsets (untouched by its transform) are screen coordinates
      const box = { left: el.offsetLeft, top: el.offsetTop, width: el.offsetWidth, height: el.offsetHeight };
      el.style.setProperty('--window-to-dock', tile ? scaleToTile(box, tile) : FALLBACK_SCALE);
    };
    aim();
    let frame = 0;
    const onResize = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(aim);
    };
    window.addEventListener('resize', onResize);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', onResize);
    };
  }, [minimized, fullscreen, id, minimizedIds]);

  // What the app can know about its window (useOwnWindow): out of sight
  // counts as minimized, so Camera and Planes stop while hidden
  const own = useMemo(() => ({ minimized: hidden }), [hidden]);

  const classes = [
    'window',
    fullscreen && 'window-fullscreen',
    maximized && !fullscreen && 'maximized',
    minimized && 'window-minimized',
    hidden && 'window-hidden',
    active && 'window-active'
  ];

  return (
    <div
      ref={windowRef}
      className={classes.filter(Boolean).join(' ')}
      data-window-id={id}
      inert={hidden}
      aria-hidden={hidden || undefined}
      role={fullscreen ? 'region' : undefined}
      aria-label={fullscreen ? title : undefined}
      style={fullscreen ? { zIndex } : {
        left: `${frame.position.x}px`,
        top: `${frame.position.y}px`,
        width: `${frame.size.width}px`,
        height: `${frame.size.height}px`,
        // A minimized one leaves its place in the stack to styles.css (above
        // the windows, under the Dock, while it shrinks), so it never counts as the front one
        zIndex: minimized ? undefined : zIndex
      }}
      // Any press inside the window brings it to the front, as on a Mac
      onPointerDownCapture={() => focusWindow(id)}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
      {/* Each part keeps its place among the children whatever the frame
          (a hole where it is left out), so the content is never remounted */}
      {!fullscreen && <div className="window-header" onPointerDown={onPointerDownDrag} onDoubleClick={onTitleBarDoubleClick}>
        {/* Aqua gems; their ×, − and + are drawn in styles.css and show while
            the pointer is over the group, as in Mac OS X */}
        <div className="window-controls">
          <button className="window-close" onClick={onClose} aria-label="Close window" />
          <button className="window-minimize" onClick={() => minimizeWindow(id)} aria-label="Minimize window" />
          <button
            className="window-maximize"
            onClick={handleToggleMaximize}
            aria-label={maximized ? 'Restore window' : 'Maximize window'}
          />
        </div>
        <div className="window-title">{title}</div>
      </div>}

      <div className="window-content">
        <OwnWindowContext.Provider value={own}>{children}</OwnWindowContext.Provider>
      </div>

      {!maximized && !fullscreen && (
        <div
          className="window-resize-handle"
          onPointerDown={onPointerDownResize}
        />
      )}
    </div>
  );
};

export default Window;
