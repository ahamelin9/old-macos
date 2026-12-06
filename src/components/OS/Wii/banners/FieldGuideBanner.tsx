// Field Guide's channel: leaves swaying in from the corners over a green
// glade, pollen drifting up, and the binoculars asking "What lives near
// you?". Lit, a breeze picks up, and a leaf or two blows across.
import { useRef, type CSSProperties } from 'react';
import type { BannerProps } from './types';
import { bannerClass } from './bannerClass';
import { useQuickened } from './motion';

/**
 * Where each leaf grows: its stem's place (x, y, in % of the banner), its
 * lean from upright (deg), its length (cqh), how long one sway takes (s),
 * and its shade (1 to 3). Clusters at the four corners, framing the middle.
 */
const LEAVES: { x: number; y: number; lean: number; size: number; sway: number; shade: 1 | 2 | 3 }[] = [
  // Bottom left, reaching up and in
  { x: 3, y: 104, lean: 18, size: 44, sway: 4.6, shade: 2 },
  { x: 12, y: 106, lean: 48, size: 36, sway: 3.8, shade: 1 },
  { x: -2, y: 92, lean: 62, size: 28, sway: 5.2, shade: 3 },
  // Bottom right
  { x: 97, y: 104, lean: -20, size: 42, sway: 4.2, shade: 1 },
  { x: 88, y: 108, lean: -52, size: 34, sway: 5, shade: 3 },
  { x: 103, y: 88, lean: -66, size: 26, sway: 3.6, shade: 2 },
  // Hanging from the top left
  { x: 6, y: -6, lean: 150, size: 34, sway: 5.6, shade: 3 },
  { x: -3, y: 8, lean: 118, size: 26, sway: 4.4, shade: 1 },
  // Hanging from the top right
  { x: 94, y: -6, lean: -148, size: 32, sway: 4.9, shade: 2 },
  { x: 103, y: 10, lean: -116, size: 24, sway: 5.4, shade: 1 }
];

const POLLEN = 7;
const FALLING = 2;
const BREEZE = ['wii-banner-leaf-sway', 'wii-banner-pollen'] as const;

const FieldGuideBanner = ({ app, size, lit }: BannerProps) => {
  const root = useRef<HTMLSpanElement>(null);
  useQuickened(root, lit ? 2.4 : 1, BREEZE);
  return (
    <span ref={root} className={bannerClass('fieldguide', { size, lit })}>
      <span className="wii-banner-glade" aria-hidden="true">
        {Array.from({ length: POLLEN }, (_, i) => (
          <span key={`p${i}`} className="wii-banner-pollen" />
        ))}
        {LEAVES.map((leaf, i) => (
          <span
            key={i}
            className={`wii-banner-leaf wii-banner-leaf-${leaf.shade}`}
            style={{
              '--leaf-x': `${leaf.x}%`,
              '--leaf-y': `${leaf.y}%`,
              '--leaf-lean': `${leaf.lean}deg`,
              '--leaf-size': `${leaf.size}cqh`,
              '--leaf-sway': `${leaf.sway}s`,
              '--leaf-delay': `${-i * 0.7}s`
            } as CSSProperties}
          />
        ))}
        {Array.from({ length: FALLING }, (_, i) => (
          <span key={`f${i}`} className="wii-banner-leaf wii-banner-leaf-1 wii-banner-leaf-falling" />
        ))}
      </span>
      <img className="wii-banner-fieldguide-icon" src={app.icon} alt="" draggable={false} />
      <span className="wii-banner-fieldguide-ask">What lives near you?</span>
    </span>
  );
};

export default FieldGuideBanner;
