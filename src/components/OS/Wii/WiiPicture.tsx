// The Wii's little picture in System Preferences' Themes pane: channels in
// a 4 by 3 grid over pale lines, and the clock bar, drawn in CSS. It fills
// the pane's frame and looks the same whichever theme is on.
import './WiiPicture.css';

const WiiPicture = () => (
  <span className="wii-picture" aria-hidden="true">
    <span className="wii-picture-tiles">
      {Array.from({ length: 12 }, (_, i) => <span key={i} className="wii-picture-tile" />)}
    </span>
    <span className="wii-picture-bar" />
  </span>
);

export default WiiPicture;
