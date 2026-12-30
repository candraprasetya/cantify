/**
 * Cantify's Laptop-C + 26.6° Play Prism mark with subtle prism motion.
 * Recoloured to currentColor so it adapts to light and dark surfaces.
 */
export function LogoMark({
  size = 22,
  className = '',
  animated = true,
}: {
  size?: number;
  className?: string;
  animated?: boolean;
}) {
  return (
    <span
      aria-hidden="true"
      className={`logo-mark inline-flex shrink-0 items-center justify-center ${animated ? 'logo-mark-animated' : ''} ${className}`}
      style={{ width: size, height: size }}
    >
      <svg width="100%" height="100%" viewBox="5 -31 168 168" fill="none" xmlns="http://www.w3.org/2000/svg" className="overflow-visible">
        <path
          className="logo-frame"
          d="M 114 16 H 42 A 18 18 0 0 0 24 34 V 67 A 4 4 0 0 0 28 71 H 32 A 4 4 0 0 0 36 67 V 34 A 6 6 0 0 1 42 28 H 108 Z M 84 76 H 14 A 4 4 0 0 0 10 80 A 10 10 0 0 0 20 90 H 77 Z"
          fill="currentColor"
        />
        <path
          className="logo-prism"
          d="M 92 86 L 122 26 Q 126 18 134 23 L 166 46 Q 172 51 165 56 L 101 89 Q 90 93 92 86 Z"
          fill="currentColor"
        />
      </svg>
    </span>
  );
}
