// The grid of channels on the Wii Menu. A channel lights up (its ring
// glows, it grows a little and its banner livens up) under the mouse, under
// the keyboard's focus, and under a finger sliding across the grid on a
// phone, as the console's did under the Wii Remote's pointer.
// React
import React, { useRef, useState } from 'react';
// Apps
import type { AppId } from '../../Apps/apps';
import { channelApps, emptySlots, type ChannelApp } from './channels';
import ChannelBanner from './banners/ChannelBanner';

const CHANNELS = channelApps();
const EMPTY = emptySlots(CHANNELS.length);

/** A tiny buzz as a finger slides onto a new channel, as the Wii Remote gave one (on phones that can) */
const buzz = () => {
  try {
    navigator.vibrate?.(8);
  } catch {
    // Not allowed before the page has been touched
  }
};

interface ChannelGridProps {
  /** Apps with a window open: their tiles carry a small blue light */
  running: Set<AppId>;
  onPick: (app: ChannelApp, tile: HTMLElement) => void;
}

const ChannelGrid = ({ running, onPick }: ChannelGridProps) => {
  const [lit, setLit] = useState<AppId | null>(null);
  // The latest lit channel, so a finger's slide can tell when it reaches a new one
  const litRef = useRef<AppId | null>(null);

  const light = (id: AppId | null, byFinger = false) => {
    if (id === litRef.current) return;
    litRef.current = id;
    setLit(id);
    if (id && byFinger) buzz();
  };
  const unlight = (id: AppId) => {
    if (litRef.current === id) light(null);
  };

  // A finger on the grid lights whichever channel is under it, as it slides
  // and while the grid scrolls under it; lifting it lets go
  const touch = (e: React.TouchEvent) => {
    const finger = e.touches[0];
    if (!finger) return;
    const tile = document.elementFromPoint(finger.clientX, finger.clientY)?.closest<HTMLElement>('[data-channel]');
    light((tile?.dataset.channel as AppId | undefined) ?? null, true);
  };

  return (
    <div
      className="wii-grid-area"
      onTouchStart={touch}
      onTouchMove={touch}
      onTouchEnd={() => light(null)}
      onTouchCancel={() => light(null)}
    >
      <div className="wii-grid" role="group" aria-label="Channels">
        {CHANNELS.map(app => (
          <button
            key={app.id}
            type="button"
            data-channel={app.id}
            className={`wii-tile${lit === app.id ? ' wii-tile-lit' : ''}`}
            aria-label={`${app.name} channel${running.has(app.id) ? ', open' : ''}`}
            onClick={e => onPick(app, e.currentTarget)}
            onPointerEnter={e => { if (e.pointerType !== 'touch') light(app.id); }}
            onPointerLeave={e => { if (e.pointerType !== 'touch') unlight(app.id); }}
            onFocus={() => light(app.id)}
            onBlur={() => unlight(app.id)}
          >
            <span className="wii-tile-face">
              <ChannelBanner app={app} size="tile" lit={lit === app.id} />
            </span>
            {running.has(app.id) && <span className="wii-tile-running" aria-hidden="true" />}
          </button>
        ))}
        {Array.from({ length: EMPTY }, (_, i) => (
          <span key={`empty-${i}`} className="wii-tile wii-tile-empty" aria-hidden="true" />
        ))}
      </div>
    </div>
  );
};

export default ChannelGrid;
