import { lazy, Suspense } from 'react';
import { useUi } from '@/state/ui';
import { PlaylistPanel } from './PlaylistPanel';
import { UpNext } from './UpNext';

// am-lyrics is large; it loads the first time the panel opens (prompt §3).
const LyricsPanel = lazy(() => import('./LyricsPanel').then((m) => ({ default: m.LyricsPanel })));

/** Up Next / Lyrics / Playlists glass panel (report §7). */
export function SidePanel() {
  const panel = useUi((s) => s.sidePanel);
  // Hidden under the full-screen player, which has its own panels: one am-lyrics at a time.
  const fullScreen = useUi((s) => s.fullScreen);
  if (!panel || fullScreen) return null;

  const label = panel === 'up-next' ? 'Up Next' : panel === 'playlists' ? 'Playlists' : 'Lyrics';

  return (
    <aside
      key={panel}
      className="liquid-glass absolute inset-y-0 right-0 z-(--z-web-chrome) flex w-(--side-panel-width) animate-slide-in flex-col border-l border-divider shadow-glass max-sm:w-full"
      aria-label={label}
    >
      {panel === 'up-next' ? (
        <UpNext />
      ) : panel === 'playlists' ? (
        <PlaylistPanel />
      ) : (
        <Suspense fallback={null}>
          <LyricsPanel />
        </Suspense>
      )}
    </aside>
  );
}
