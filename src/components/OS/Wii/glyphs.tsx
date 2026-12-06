// The Wii Menu's little drawings, in the colour of their text (currentColor),
// drawn rather than typed so a phone never turns them into emoji.

/** The HOME button's house */
export const HouseGlyph = () => (
  <svg className="wii-glyph" viewBox="0 0 24 24" aria-hidden="true">
    <path fill="currentColor" d="M12 3.2 2.6 11.1a1 1 0 0 0 1.3 1.5l.9-.8v7.4c0 .9.7 1.6 1.6 1.6h3.8v-5.6h3.6v5.6h3.8c.9 0 1.6-.7 1.6-1.6v-7.4l.9.8a1 1 0 0 0 1.3-1.5Z" />
  </svg>
);

/** The letter button's envelope */
export const EnvelopeGlyph = () => (
  <svg className="wii-glyph" viewBox="0 0 24 24" aria-hidden="true">
    <rect x="3" y="5.5" width="18" height="13" rx="2" fill="none" stroke="currentColor" strokeWidth="1.8" />
    <path d="M3.8 7.2 12 13l8.2-5.8" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" />
  </svg>
);

/** A close cross */
export const CloseGlyph = () => (
  <svg className="wii-glyph" viewBox="0 0 24 24" aria-hidden="true">
    <path fill="currentColor" d="M6.3 4.9 12 10.6l5.7-5.7 1.4 1.4-5.7 5.7 5.7 5.7-1.4 1.4-5.7-5.7-5.7 5.7-1.4-1.4 5.7-5.7-5.7-5.7Z" />
  </svg>
);

/** A page for a document's channel in the HOME Menu (a window with no app) */
export const PageGlyph = () => (
  <svg className="wii-glyph" viewBox="0 0 24 24" aria-hidden="true">
    <path fill="currentColor" d="M6 2.5h8l5 5v13c0 .8-.7 1.5-1.5 1.5h-11c-.8 0-1.5-.7-1.5-1.5v-17C5 3.2 5.2 2.5 6 2.5Zm7 1.8V8.5h4.2ZM8 12v1.6h8V12Zm0 3.4V17h8v-1.6Z" />
  </svg>
);

/** A page arrow for Settings, pointing right; the left one is turned round in CSS */
export const ArrowGlyph = () => (
  <svg className="wii-glyph" viewBox="0 0 24 24" aria-hidden="true">
    <path fill="currentColor" d="M8.2 3.6c-.9-.6-2.1 0-2.1 1.1v14.6c0 1.1 1.2 1.7 2.1 1.1l10.6-7.3c.8-.5.8-1.7 0-2.2Z" />
  </svg>
);
