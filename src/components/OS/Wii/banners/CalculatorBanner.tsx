// Calculator's channel: a little LCD counting up from 1999, each digit
// rolling in as it changes, beside the icon and a row of keys. Lit, it
// counts in a blur and the keys tap along.
import { useRef } from 'react';
import type { BannerProps } from './types';
import { bannerClass } from './bannerClass';
import { useCounter } from './motion';

const KEYS = ['+', '−', '×', '='];

const CalculatorBanner = ({ app, size, lit }: BannerProps) => {
  const root = useRef<HTMLSpanElement>(null);
  const n = useCounter(root, 1999, lit);
  const shown = n.toLocaleString('en-US');
  return (
    <span ref={root} className={bannerClass('calculator', { size, lit })}>
      <img className="wii-banner-calc-icon" src={app.icon} alt="" draggable={false} />
      <span className="wii-banner-calc-body">
        <span className="wii-banner-calc-lcd">
          <span className="wii-banner-calc-ghost" aria-hidden="true">8,888,888</span>
          <span className="wii-banner-calc-digits">
            {[...shown].map((ch, i) => (
              // Each place keyed from the right, and its digit by value, so only a digit that changed rolls in
              <span key={shown.length - i} className="wii-banner-calc-place">
                <span key={ch} className={ch === ',' ? undefined : 'wii-banner-calc-digit'}>
                  {ch}
                </span>
              </span>
            ))}
          </span>
        </span>
        <span className="wii-banner-calc-keys" aria-hidden="true">
          {KEYS.map(key => (
            <span key={key} className="wii-banner-calc-key">{key}</span>
          ))}
        </span>
      </span>
    </span>
  );
};

export default CalculatorBanner;
