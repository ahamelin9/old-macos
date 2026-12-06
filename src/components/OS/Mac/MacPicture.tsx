// The Mac's little picture in System Preferences' Themes pane: the Aqua
// wallpaper, a menu bar, a window and the Dock, drawn in CSS. It fills the
// pane's frame and looks the same whichever theme is on.
import './MacPicture.css';

const MacPicture = () => (
  <span className="os-mac-picture" aria-hidden="true">
    <span className="os-mac-picture-bar" />
    <span className="os-mac-picture-window" />
    <span className="os-mac-picture-dock" />
  </span>
);

export default MacPicture;
