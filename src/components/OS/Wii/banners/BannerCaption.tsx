// The frosted label several banners wear over their artwork: the app's
// icon, its name and a line about it, readable on any picture and in
// either theme (banners.css, .wii-banner-caption).

interface BannerCaptionProps {
  icon: string;
  title: string;
  line: string;
  /** The banner's own class, to place it */
  className?: string;
}

const BannerCaption = ({ icon, title, line, className = '' }: BannerCaptionProps) => (
  <span className={`wii-banner-caption ${className}`.trim()}>
    <img className="wii-banner-caption-icon" src={icon} alt="" draggable={false} />
    <span className="wii-banner-caption-words">
      <span className="wii-banner-caption-title">{title}</span>
      <span className="wii-banner-caption-line">{line}</span>
    </span>
  </span>
);

export default BannerCaption;
