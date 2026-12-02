// Kasalig bAI brand assets: the "KB" mark and the wordmark.
// The mark is a vector redraw of the official logo, so it stays crisp at any size.
// tone="dark" is for dark backgrounds: the navy parts turn white, orange stays.
import './Brand.css';

const MARK_RATIO = 104 / 156; // width / height of the mark's viewBox

// Orange "B": stem, top bar and both bowls.
const B_PATH =
  'M6.5 0.5 L53 1 C76 1 90.5 16 90.5 37 C90.5 55 84 66 77 71 C93 78 103 92 103 106 ' +
  'C103 119 96 129 89 135.5 L85 132 C90 124 91.5 116 91 106 C90.5 89 81 77 69 77 ' +
  'L57 76 L56.5 69 C69 68.5 78 58 78 40 C78 20 64 8 43 8 L19.5 8.5 L19.5 50 ' +
  'L3 62 Q1 63 1 60 L1 6 Q1 0.5 6.5 0.5 Z';

// Navy "K" (arm + solid body) with the triangular counter cut out.
const K_PATH =
  'M52 34 L55 38.5 L21.5 69 L86 139.5 L87 154 L1 154 L1 78.5 Z ' +
  'M20.5 96 L20.5 148.5 L69 148.5 Z';

/**
 * @param {{ size?: number, tone?: 'light' | 'dark', className?: string, title?: string }} props
 * `size` is the mark's height in px; `title` makes it announced (omit when text sits beside it).
 */
export function LogoMark({ size = 40, tone = 'light', className = '', title }) {
  return (
    <svg
      className={`kb-mark kb-tone-${tone} ${className}`.trim()}
      viewBox="0 0 104 156"
      width={Math.round(size * MARK_RATIO)}
      height={size}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
    >
      <path className="kb-mark-b" d={B_PATH} />
      <path className="kb-mark-k" d={K_PATH} fillRule="evenodd" />
    </svg>
  );
}

/**
 * "Kasalig bAI" set in the brand colours.
 * @param {{ tone?: 'light' | 'dark', className?: string }} props
 */
export function Wordmark({ tone = 'light', className = '' }) {
  return (
    <span className={`kb-wordmark kb-tone-${tone} ${className}`.trim()}>
      Kasalig <span className="kb-wordmark-accent">bAI</span>
    </span>
  );
}
