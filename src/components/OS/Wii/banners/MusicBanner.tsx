// Music's channel: an equalizer dancing along the bottom, with Music's icon
// and "Alex's playlists". Lit, the bars jump higher and faster and notes
// float up.
import { useRef, type CSSProperties } from 'react';
import type { BannerProps } from './types';
import { bannerClass } from './bannerClass';
import { useQuickened } from './motion';

/** Each bar's lowest and highest (a share of the equalizer's height) and how long one beat takes (s) */
const BARS: [low: number, high: number, beat: number][] = [
  [0.18, 0.55, 0.9], [0.3, 0.8, 0.72], [0.22, 0.95, 1.1], [0.4, 0.7, 0.64],
  [0.25, 1, 0.86], [0.15, 0.6, 0.78], [0.35, 0.9, 1.02], [0.28, 0.75, 0.68],
  [0.2, 0.98, 0.94], [0.4, 0.66, 0.6], [0.18, 0.85, 0.82], [0.3, 0.58, 1.06],
  [0.22, 0.78, 0.74], [0.12, 0.5, 0.9]
];
const NOTES = 3;
const BEAT = ['wii-banner-eq'] as const;

/** An eighth note, in the colour of its text */
const Note = () => (
  <svg className="wii-banner-music-note" viewBox="0 0 24 24" aria-hidden="true">
    <path fill="currentColor" d="M9 3.5 19.5 1v13.6a3.6 3.6 0 1 1-2-3.2V5.5L11 7.1v10.4a3.6 3.6 0 1 1-2-3.2Z" />
  </svg>
);

const MusicBanner = ({ app, size, lit }: BannerProps) => {
  const root = useRef<HTMLSpanElement>(null);
  useQuickened(root, lit ? 1.7 : 1, BEAT);
  return (
    <span ref={root} className={bannerClass('music', { size, lit })}>
      <span className="wii-banner-music-glow" aria-hidden="true" />
      <span className="wii-banner-music-head">
        <img className="wii-banner-music-icon" src={app.icon} alt="" draggable={false} />
        <span className="wii-banner-music-words">
          <span className="wii-banner-music-title">{app.name}</span>
          <span className="wii-banner-music-line">Alex’s playlists</span>
        </span>
      </span>
      <span className="wii-banner-music-notes" aria-hidden="true">
        {Array.from({ length: NOTES }, (_, i) => (
          <Note key={i} />
        ))}
      </span>
      <span className="wii-banner-music-eq" aria-hidden="true">
        {BARS.map(([low, high, beat], i) => (
          <span
            key={i}
            className="wii-banner-music-bar"
            style={{ '--bar-low': low, '--bar-high': high, '--bar-beat': `${beat}s`, '--bar-delay': `${-i * 0.37}s` } as CSSProperties}
          />
        ))}
      </span>
    </span>
  );
};

export default MusicBanner;
