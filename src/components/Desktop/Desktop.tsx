// React
import { useState, useEffect } from 'react';
// Packages
import { format } from 'date-fns';
// Components
import { useSpotify } from '../../contexts/useSpotify';
import { useSettings } from '../../contexts/useSettings';
import { clockPattern } from '../../contexts/settings';
import Dock from '../Dock/Dock';
import AppleMenu from './AppleMenu';
import RestartAlert from './RestartAlert';
import SleepScreen from './SleepScreen';
// Styling
import './styles.css';

/**
 * The Mac OS theme's own parts (OS/Shell.tsx): the menu bar with the Apple
 * menu and the clock, the Dock, and the Apple menu's Restart alert and
 * Sleep. The desktop itself (its picture) and the windows are drawn by the
 * shell, round and after these, so they stay put when the theme changes.
 */
const Desktop = () => {
  const { accessToken, logout } = useSpotify();
  const { settings } = useSettings();
  const [currentTime, setCurrentTime] = useState(new Date());
  // The Apple menu's Sleep and Restart…
  const [asleep, setAsleep] = useState(false);
  const [askingRestart, setAskingRestart] = useState(false);
  const [restarting, setRestarting] = useState(false);

  // Update time every second
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <>
      <div className="mac-menu-bar">
        <div className="apple-menu">
          <AppleMenu onSleep={() => setAsleep(true)} onRestart={() => setAskingRestart(true)} />
          <span className="menu-item">Finder</span>
          <span className="menu-item">File</span>
          <span className="menu-item">Edit</span>
          <span className="menu-item">View</span>
          <span className="menu-item">Go</span>
          <span className="menu-item">Window</span>
          <span className="menu-item">Help</span>
          {accessToken && (
            <span className="menu-item menu-item-spotify" onClick={logout}>
              Disconnect Spotify
            </span>
          )}
        </div>
        <div className="menu-status">
          <span className="status-item">{format(currentTime, 'EEE')}</span>
          <span className="status-item">{format(currentTime, clockPattern(settings))}</span>
        </div>
      </div>
      
      {/* The Dock comes before the windows (the shell draws them after this),
          so it has fitted itself to the screen before a window aims its
          Scale effect at a tile in it (Window.tsx) */}
      <Dock />

      {/* The alert and Sleep sit above every window by z-index (styles.css) */}
      {askingRestart && (
        <RestartAlert
          onCancel={() => setAskingRestart(false)}
          onRestart={() => {
            setAskingRestart(false);
            setRestarting(true);
          }}
        />
      )}
      {asleep && <SleepScreen onWake={() => setAsleep(false)} />}
      {/* A restart is the screen going dark, then the page loading again */}
      {restarting && <SleepScreen onDark={() => window.location.reload()} />}
    </>
  );
};

export default Desktop;