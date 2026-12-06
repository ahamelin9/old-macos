// The Wii Menu: the grid of channels, the clock bar along the bottom, and a
// channel's own screen (its banner big, with Wii Menu and Start) once one is
// picked.
// React
import { useState } from 'react';
// Context
import { useWindows } from '../../../contexts/useWindows';
import type { ChannelApp } from './channels';
import { runningApps } from '../../Dock/dockItems';
// Parts
import ChannelGrid from './ChannelGrid';
import ChannelPreview from './ChannelPreview';
import ClockBar from './ClockBar';

interface Picked {
  app: ChannelApp;
  /** The tile it was picked from: the channel's screen zooms out of it, and Wii Menu hands it the focus back */
  tile: HTMLElement;
  from: DOMRect;
}

/** `away`: a channel is open over it, so it is hidden (and its banners stop) but keeps its state */
const HomeScreen = ({ away }: { away: boolean }) => {
  const { windows, showApp } = useWindows();
  const running = runningApps(windows);
  const [picked, setPicked] = useState<Picked | null>(null);

  const back = () => {
    const tile = picked?.tile;
    setPicked(null);
    // Once the grid is no longer inert
    requestAnimationFrame(() => tile?.focus());
  };

  const start = () => {
    if (!picked) return;
    setPicked(null);
    showApp(picked.app.id);
  };

  return (
    <div className={`wii-home${away ? ' wii-home-away' : ''}`} inert={away} aria-hidden={away || undefined}>
      <div className="wii-home-menu" inert={!!picked}>
        <ChannelGrid
          running={running}
          onPick={(app, tile) => setPicked({ app, tile, from: tile.getBoundingClientRect() })}
        />
        <ClockBar />
      </div>
      {picked && (
        <ChannelPreview app={picked.app} from={picked.from} onBack={back} onStart={start} />
      )}
    </div>
  );
};

export default HomeScreen;
