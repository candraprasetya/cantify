import markSvg from '@/assets/logo-mark.svg?raw';

// Cantify's Laptop-C + 26.6° Play Prism mark, recoloured to currentColor so it adapts to light and dark surfaces.
const markup = markSvg.replace(/width="\d+" height="\d+"/, 'width="100%" height="100%"');

export function LogoMark({ size = 22, className }: { size?: number; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={className}
      style={{ display: 'inline-flex', width: size, height: size }}
      dangerouslySetInnerHTML={{ __html: markup }}
    />
  );
}
