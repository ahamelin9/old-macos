// Terminal's channel: a dark screen with Alex's prompt and a blinking block
// cursor. Lit, it types `ls Projects`, lists what's really in Finder's
// Projects folder, and waits at a new prompt.
import type { BannerProps } from './types';
import { bannerClass } from './bannerClass';
import { useTyped } from './motion';
import { PROJECTS_FOLDER } from '../../../Apps/Finder/finderFiles';

const COMMAND = 'ls Projects';
const LISTING = PROJECTS_FOLDER.children.map(node => ({ name: node.name, folder: node.kind === 'folder' }));

const Prompt = () => (
  <span className="wii-banner-term-prompt">
    <span className="wii-banner-term-user">alex@macos-1999</span> <span className="wii-banner-term-path">~</span> %{' '}
  </span>
);

const TerminalBanner = ({ app, size, lit }: BannerProps) => {
  const typed = useTyped(COMMAND, lit, { perLetter: 120, hold: 4200, wait: 600 });
  const done = lit && typed === COMMAND.length;
  return (
    <span className={bannerClass('terminal', { size, lit })}>
      <span className="wii-banner-term-bar">
        <img className="wii-banner-term-icon" src={app.icon} alt="" draggable={false} />
        alex — zsh
      </span>
      <span className="wii-banner-term-screen">
        <span className="wii-banner-term-line wii-banner-term-muted">Last login: today on ttys001</span>
        <span className="wii-banner-term-line">
          <Prompt />
          {COMMAND.slice(0, typed)}
          {!done && <span className={`wii-banner-term-cursor${typed > 0 ? ' wii-banner-term-cursor-busy' : ''}`} />}
        </span>
        {done && (
          <>
            <span className="wii-banner-term-listing">
              {LISTING.map(({ name, folder }, i) => (
                <span key={name} className={`wii-banner-term-entry${folder ? ' wii-banner-term-folder' : ''}`} style={{ animationDelay: `${i * 45}ms` }}>
                  {name}
                </span>
              ))}
            </span>
            <span className="wii-banner-term-line">
              <Prompt />
              <span className="wii-banner-term-cursor" />
            </span>
          </>
        )}
      </span>
    </span>
  );
};

export default TerminalBanner;
