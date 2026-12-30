import { useEffect, useState } from 'react';
import { useUi } from '@/state/ui';
import type { ArtworkColor } from './artworkColor';

function useIsDarkMode(): boolean {
  const theme = useUi((s) => s.theme);
  const [systemDark, setSystemDark] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(prefers-color-scheme: dark)').matches : false,
  );

  useEffect(() => {
    if (theme !== 'system') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    setSystemDark(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [theme]);

  return theme === 'dark' || (theme === 'system' && systemDark);
}

/**
 * Tints the whole scrolling page with the artwork's colour while a detail
 * page is open, as Apple's album and playlist pages do (report §3,
 * `has-theme-override`). Only active in dark mode so light mode stays clean.
 */
export function usePageTint(color: ArtworkColor | null) {
  const isDark = useIsDarkMode();

  useEffect(() => {
    const page = document.getElementById('scrollable-page');
    if (!page || !color || !isDark) return;
    page.style.setProperty('--page-tint', color.background);
    page.dataset.tint = color.dark ? 'dark' : 'light';
    return () => {
      page.style.removeProperty('--page-tint');
      delete page.dataset.tint;
    };
  }, [color, isDark]);
}
