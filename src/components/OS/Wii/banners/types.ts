// What every channel banner is given (ChannelBanner.tsx).
import type { ChannelApp } from '../channels';

export interface BannerProps {
  app: ChannelApp;
  /**
   * 'tile' in the grid; 'preview' when the channel is opened up big, before
   * Start. Either way the banner fills its box, which is a size container
   * (banners.css), so it scales with cq units.
   */
  size: 'tile' | 'preview';
  /** Under the pointer, a finger or the keyboard's focus: play its livelier animation */
  lit: boolean;
}
