// Camera's channel: a lens drawn in CSS, its iris nearly shut and gently
// breathing; lit, the blades swing open on colourful bokeh and the focus
// ring turns. Only a drawing: it never touches the real camera.
import type { CSSProperties } from 'react';
import type { BannerProps } from './types';
import { bannerClass } from './bannerClass';

const BLADES = 6;
const BOKEH = 5;

const CameraBanner = ({ app, size, lit }: BannerProps) => (
  <span className={bannerClass('camera', { size, lit })}>
    <span className="wii-banner-camera-lens" aria-hidden="true">
      <span className="wii-banner-camera-focus" />
      <span className="wii-banner-camera-barrel">
        <span className="wii-banner-camera-glass">
          {Array.from({ length: BOKEH }, (_, i) => (
            <span key={i} className="wii-banner-camera-bokeh" />
          ))}
        </span>
        <span className="wii-banner-camera-iris">
          {Array.from({ length: BLADES }, (_, i) => (
            <span key={i} className="wii-banner-camera-blade" style={{ '--blade-turn': `${i * 60}deg` } as CSSProperties} />
          ))}
        </span>
        <span className="wii-banner-camera-glint" />
      </span>
    </span>
    <span className="wii-banner-camera-side">
      <img className="wii-banner-camera-icon" src={app.icon} alt="" draggable={false} />
      <span className="wii-banner-camera-title">{app.name}</span>
      <span className="wii-banner-camera-line">Strike a pose</span>
    </span>
  </span>
);

export default CameraBanner;
