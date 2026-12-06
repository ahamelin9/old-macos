// A channel's own screen, before it starts: its banner big, zooming out of
// its tile, with Wii Menu (back to the grid) and Start, as on the console.
// React
import { useEffect, useLayoutEffect, useRef } from 'react';
// Apps
import type { ChannelApp } from './channels';
import ChannelBanner from './banners/ChannelBanner';

interface ChannelPreviewProps {
  app: ChannelApp;
  /** Where its tile is, for the zoom */
  from: DOMRect;
  onBack: () => void;
  onStart: () => void;
}

const ChannelPreview = ({ app, from, onBack, onStart }: ChannelPreviewProps) => {
  const stage = useRef<HTMLDivElement>(null);
  const start = useRef<HTMLButtonElement>(null);

  // Aim the opening zoom at the tile, before the first paint (Wii.css runs
  // it). The stage is already at the zoom's first frame, scaled about its
  // centre, so its centre comes from where it is drawn and its width from
  // its own size (offsetWidth ignores the scale).
  useLayoutEffect(() => {
    const el = stage.current;
    if (!el?.offsetWidth) return;
    const to = el.getBoundingClientRect();
    const dx = from.left + from.width / 2 - (to.left + to.width / 2);
    const dy = from.top + from.height / 2 - (to.top + to.height / 2);
    el.style.setProperty('--wii-zoom-from', `translate(${dx}px, ${dy}px) scale(${from.width / el.offsetWidth})`);
  }, [from]);

  // Start has the focus, so Return starts the channel
  useEffect(() => start.current?.focus(), []);

  return (
    <div
      className="wii-preview"
      role="dialog"
      aria-modal="true"
      aria-label={`${app.name} channel`}
      // Focusable itself, so a click on the banner keeps Escape working
      tabIndex={-1}
      onKeyDown={e => {
        if (e.key === 'Escape') onBack();
      }}
    >
      <div className="wii-preview-stage" ref={stage}>
        <ChannelBanner app={app} size="preview" lit />
      </div>
      <div className="wii-preview-buttons">
        <button type="button" className="wii-pill" onClick={onBack}>Wii Menu</button>
        <button type="button" className="wii-pill wii-pill-start" ref={start} onClick={onStart}>Start</button>
      </div>
    </div>
  );
};

export default ChannelPreview;
