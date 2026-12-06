// Planes' channel: a little airliner crossing the sky with its contrails,
// clouds drifting past, and a label saying what the app shows. By day in
// light; at dusk, with its lights blinking, in dark. Lit, it flies faster.
import { useRef } from 'react';
import type { BannerProps } from './types';
import { bannerClass } from './bannerClass';
import BannerCaption from './BannerCaption';
import { useQuickened } from './motion';

const FLIGHT = ['wii-banner-planes-fly', 'wii-banner-planes-cloud'] as const;
const CLOUDS = 3;

/** An airliner seen from above, nose to the right (original art), in the plane's colour */
const Airliner = () => (
  <svg className="wii-banner-planes-airliner" viewBox="0 0 64 64" aria-hidden="true">
    <g className="wii-banner-planes-body">
      <path d="M38.5 29.6 24.6 5.5h-4.8l6.6 24.1ZM38.5 34.4 24.6 58.5h-4.8l6.6-24.1Z" />
      <path d="M15.2 29.6 8.6 19.2H5.1l3.3 10.4ZM15.2 34.4 8.6 44.8H5.1l3.3-10.4Z" />
      <path d="M9.5 29.4h37.2c6.3 0 12.2 1.1 14.8 2.6-2.6 1.5-8.5 2.6-14.8 2.6H9.5c-2.1 0-3.4-1.2-3.4-2.6s1.3-2.6 3.4-2.6Z" />
      <rect x="27.5" y="14.6" width="8.4" height="3.6" rx="1.8" />
      <rect x="27.5" y="45.8" width="8.4" height="3.6" rx="1.8" />
    </g>
    <circle className="wii-banner-planes-light wii-banner-planes-light-port" cx="21.4" cy="7" r="1.6" />
    <circle className="wii-banner-planes-light wii-banner-planes-light-starboard" cx="21.4" cy="57" r="1.6" />
    <circle className="wii-banner-planes-light wii-banner-planes-strobe" cx="6.4" cy="32" r="1.3" />
  </svg>
);

const PlanesBanner = ({ app, size, lit }: BannerProps) => {
  const root = useRef<HTMLSpanElement>(null);
  useQuickened(root, lit ? 3.2 : 1, FLIGHT);
  return (
    <span ref={root} className={bannerClass('planes', { size, lit })}>
      <span className="wii-banner-planes-sky" aria-hidden="true">
        <span className="wii-banner-planes-sun" />
        {Array.from({ length: CLOUDS }, (_, i) => (
          <span key={i} className="wii-banner-planes-cloud" />
        ))}
        <span className="wii-banner-planes-flight">
          <span className="wii-banner-planes-trail" />
          <Airliner />
        </span>
      </span>
      <BannerCaption icon={app.icon} title={app.name} line="Live aircraft overhead" className="wii-banner-planes-caption" />
    </span>
  );
};

export default PlanesBanner;
