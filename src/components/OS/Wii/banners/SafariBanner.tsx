// Safari's channel: its compass turning slowly behind a search box. Idle,
// the box waits with a blinking caret; lit, "Search the web" is typed into
// it a letter at a time, and the compass spins up.
import { useRef } from 'react';
import type { BannerProps } from './types';
import { bannerClass } from './bannerClass';
import { useQuickened, useTyped } from './motion';

const PROMPT = 'Search the web';
const SPIN = ['wii-banner-safari-spin'] as const;

/** A magnifying glass, in the colour of its text */
const Magnifier = () => (
  <svg className="wii-banner-safari-glass" viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="10" cy="10" r="6.2" fill="none" stroke="currentColor" strokeWidth="2.6" />
    <path d="m14.6 14.6 5.6 5.6" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
  </svg>
);

/** A compass rose: sixteen points, in the colour of its text */
const Rose = () => (
  <svg className="wii-banner-safari-rose" viewBox="-50 -50 100 100" aria-hidden="true">
    <circle r="47" fill="none" stroke="currentColor" strokeWidth="1.2" />
    <circle r="40" fill="none" stroke="currentColor" strokeWidth="0.6" />
    {Array.from({ length: 72 }, (_, i) => (
      <path key={i} d={`M0 -47V${i % 6 === 0 ? -41 : -44}`} stroke="currentColor" strokeWidth="0.6" transform={`rotate(${i * 5})`} />
    ))}
    <path d="M0 -38 5 -5 38 0 5 5 0 38 -5 5 -38 0 -5 -5Z" fill="currentColor" opacity="0.55" />
    <path d="M0 -26 3 -3 26 0 3 3 0 26 -3 3 -26 0 -3 -3Z" fill="currentColor" opacity="0.4" transform="rotate(45)" />
  </svg>
);

const SafariBanner = ({ app, size, lit }: BannerProps) => {
  const root = useRef<HTMLSpanElement>(null);
  const typed = useTyped(PROMPT, lit);
  useQuickened(root, lit ? 8 : 1, SPIN);
  const typing = lit && typed > 0;
  return (
    <span ref={root} className={bannerClass('safari', { size, lit })}>
      <Rose />
      <img className="wii-banner-safari-icon" src={app.icon} alt="" draggable={false} />
      <span className={`wii-banner-safari-field${typing ? ' wii-banner-safari-typing' : ''}`}>
        <Magnifier />
        <span className="wii-banner-safari-text">
          {typing ? PROMPT.slice(0, typed) : ''}
          <span className="wii-banner-safari-caret" />
          {!typing && <span className="wii-banner-safari-placeholder">{PROMPT}</span>}
        </span>
      </span>
    </span>
  );
};

export default SafariBanner;
