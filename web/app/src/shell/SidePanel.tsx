import { Suspense, useEffect } from 'react';
import { lazyWithRetry } from '@/lib/chunkRecovery';
import { useUi } from '@/state/ui';
import { PlaylistPanel } from './PlaylistPanel';
import { UpNext } from './UpNext';

// am-lyrics is large; it loads the first time the panel opens (prompt §3).
const LyricsPanel = lazyWithRetry(() => import('./LyricsPanel').then((m) => ({ default: m.LyricsPanel })));

/** Up Next / Lyrics / Playlists floating Liquid Glass panel. */
export function SidePanel() {
  const panel = useUi((s) => s.sidePanel);
  const closeSidePanel = useUi((s) => s.closeSidePanel);
  // Hidden under the full-screen player, which has its own panels: one am-lyrics at a time.
  const fullScreen = useUi((s) => s.fullScreen);

  useEffect(() => {
    if (!panel || fullScreen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeSidePanel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [panel, fullScreen, closeSidePanel]);

  if (!panel || fullScreen) return null;

  const label = panel === 'up-next' ? 'Up Next' : panel === 'playlists' ? 'Playlists' : 'Lyrics';

  return (
    <>
      <div
        aria-hidden="true"
        onClick={closeSidePanel}
        className="fixed inset-0 z-[calc(var(--z-web-chrome)-1)] bg-black/20 backdrop-blur-[4px] transition-opacity duration-300 sm:hidden"
      />
      <aside
        key={panel}
        className="liquid-glass cinetic-panel-in fixed top-3 right-3 bottom-[calc(var(--player-pill-height)+var(--player-bottom-offset)+14px)] z-(--z-web-chrome) flex w-[320px] flex-col overflow-hidden rounded-[28px] shadow-glass max-sm:inset-x-2.5 max-sm:top-[calc(var(--mobile-top-bar-height)+12px+env(safe-area-inset-top))] max-sm:bottom-[calc(140px+env(safe-area-inset-bottom))] max-sm:w-auto"
        aria-label={label}
      >
        <div className="flex shrink-0 justify-center pt-2 pb-0.5 sm:hidden" aria-hidden="true">
          <span className="h-1 w-9 rounded-full bg-tertiary/35" />
        </div>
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
    </>
  );
}
