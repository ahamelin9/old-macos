// The Wii theme's own parts (OS/Shell.tsx draws them before the windows):
// the Wii Menu, which is the home screen, and, while a channel is open, the
// bar along the bottom with the HOME button and the HOME Menu it opens.
// React
import { useRef, useState } from 'react';
// Context
import { useWindows } from '../../../contexts/useWindows';
import { frontWindow } from '../../Window/layer';
// Parts
import HomeScreen from './HomeScreen';
import ChannelBar from './ChannelBar';
import HomeMenu from './HomeMenu';
// Styling
import './Wii.css';

/**
 * The home screen shows while no window does: every window minimized, or
 * none open. A channel is the front window, full screen (Window.tsx); the
 * others stay mounted, hidden. The HOME Menu belongs to the channel it was
 * opened over, so it can never reappear over another one.
 */
const WiiMenu = () => {
  const { windows } = useWindows();
  const front = frontWindow(windows);
  const [menuFor, setMenuFor] = useState<number | null>(null);
  const homeButton = useRef<HTMLButtonElement>(null);
  const menuOpen = !!front && menuFor === front.id;

  const closeMenu = (refocus: boolean) => {
    setMenuFor(null);
    if (refocus) homeButton.current?.focus();
  };

  return (
    <>
      <HomeScreen away={!!front} />
      {front && (
        <ChannelBar window={front} menuOpen={menuOpen} onHome={() => setMenuFor(front.id)} homeButton={homeButton} />
      )}
      {front && menuOpen && <HomeMenu front={front} onClose={closeMenu} />}
    </>
  );
};

export default WiiMenu;
