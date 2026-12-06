// Finder's channel: "About Alex", a friendly card with Finder's face, the
// name and what's inside (About me, Projects), floating over soft bubbles.
// Lit, the card lifts, the face waves and the tags pop in turn.
import type { BannerProps } from './types';
import { bannerClass } from './bannerClass';

const BUBBLES = 6;

const FinderBanner = ({ app, size, lit }: BannerProps) => (
  <span className={bannerClass('finder', { size, lit })}>
    <span className="wii-banner-finder-bubbles" aria-hidden="true">
      {Array.from({ length: BUBBLES }, (_, i) => (
        <span key={i} className="wii-banner-finder-bubble" />
      ))}
    </span>
    <span className="wii-banner-finder-float">
      <span className="wii-banner-finder-card">
        <img className="wii-banner-finder-icon" src={app.icon} alt="" draggable={false} />
        <span className="wii-banner-finder-words">
          <span className="wii-banner-finder-hello">About</span>
          <span className="wii-banner-finder-name">Alex Hamelin</span>
          <span className="wii-banner-finder-tags">
            <span className="wii-banner-finder-tag">About me</span>
            <span className="wii-banner-finder-tag">Projects</span>
          </span>
        </span>
      </span>
    </span>
  </span>
);

export default FinderBanner;
