// Every window, in whichever frame the OS theme uses (OS/systems.ts). The
// shell (OS/Shell.tsx) draws this at the same place in the tree whatever
// the theme, so a change of theme keeps every window and its app mounted.
import { useWindows } from '../../contexts/useWindows';
import type { FrameKind } from '../OS/systems';
import { frontWindow, isHidden } from './layer';
import Window from './Window';

/**
 * Every window is drawn, minimized and hidden ones too (so their apps keep
 * their state). Stacking comes from each window's z-index, so the DOM order
 * stays put (reordering it on every click would move live content like the
 * camera). The front window is the highest one showing (layer.ts).
 */
const WindowLayer = ({ frame }: { frame: FrameKind }) => {
  const { windows, closeWindow } = useWindows();
  const front = frontWindow(windows);
  return (
    <>
      {windows.map(window => (
        <Window
          key={window.id}
          id={window.id}
          title={window.title}
          onClose={() => closeWindow(window.id)}
          position={window.position}
          size={window.size}
          zIndex={window.zIndex}
          maximized={window.maximized}
          minimized={window.minimized}
          hidden={isHidden(window, front, frame)}
          active={window === front}
          frame={frame}
        >
          {window.content}
        </Window>
      ))}
    </>
  );
};

export default WindowLayer;
