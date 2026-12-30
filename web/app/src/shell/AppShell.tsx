import { CheckCircle2 } from 'lucide-react';
import { Suspense, useEffect, useRef } from 'react';
import { resumeSession } from '@/party/listenTogether';
import { startPartySync } from '@/party/partySync';
import { useDiscordPresence } from '@/playback/discordPresence';
import { startHistoryReporting } from '@/playback/historyReporting';
import { startLivePresence } from '@/playback/livePresence';
import { Outlet, useLocation } from 'react-router';
import { useLocalPlaylists } from '@/state/playlists';
import { useUi } from '@/state/ui';
import { lazyWithRetry } from '@/lib/chunkRecovery';
import { useKeyboardShortcuts } from './useKeyboardShortcuts';
import { Banner, bannerButtonClass } from './Banner';
import { MobileDock } from './MobileDock';
import { MobileTopBar } from './MobileTopBar';
import { PlayerBar } from './PlayerBar';
import { SidePanel } from './SidePanel';
import { Sidebar } from './Sidebar';
import { YoutubeIframeFallback } from './YoutubeIframeFallback';

const FullScreenPlayer = lazyWithRetry(() => import('./FullScreenPlayer').then((m) => ({ default: m.FullScreenPlayer })));

function PlaylistToast() {
  const toast = useLocalPlaylists((s) => s.toast);
  const dismiss = useLocalPlaylists((s) => s.dismissToast);
  const toggleSidePanel = useUi((s) => s.toggleSidePanel);
  const sidePanel = useUi((s) => s.sidePanel);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(dismiss, 2600);
    return () => clearTimeout(timer);
  }, [toast, dismiss]);

  if (!toast) return null;
  return (
    <div
      key={toast.id}
      role="status"
      aria-live="polite"
      className="liquid-glass toast-pop fixed right-5 bottom-[calc(var(--player-pill-height)+var(--player-bottom-offset)+14px)] z-(--z-contextual-menus) flex max-w-[320px] items-center gap-2.5 rounded-pill px-3.5 py-2 shadow-glass max-sm:right-3 max-sm:bottom-[calc(140px+env(safe-area-inset-bottom))]"
    >
      <CheckCircle2 size={16} className="shrink-0 text-key" />
      <span className="truncate type-callout-medium text-primary">{toast.message}</span>
      {sidePanel !== 'playlists' && (
        <button
          type="button"
          onClick={() => {
            dismiss();
            toggleSidePanel('playlists');
          }}
          className="shrink-0 rounded-pill px-2 py-0.5 type-callout-emphasized text-key hover:bg-quinary"
        >
          View
        </button>
      )}
    </div>
  );
}

/**
 * The app frame (report §1): glass sidebar, the scrolling page, the floating
 * player pill, and the side panel. Works standalone without requiring a browser extension.
 */
export function AppShell() {
  useKeyboardShortcuts();
  useDiscordPresence();
  // Listen Together: pick a party back up after a reload, and keep the player in step with it.
  useEffect(() => {
    resumeSession();
    return startPartySync();
  }, []);
  // Plays into the account's YouTube Music history (Settings › Share Listening Activity).
  useEffect(() => startHistoryReporting(), []);
  // Counts this tab in the "listening now" figure beside the phone and PC apps.
  useEffect(() => startLivePresence(), []);
  const fullScreen = useUi((s) => s.fullScreen);
  const sidebarCollapsed = useUi((s) => s.sidebarCollapsed);
  const scrollRef = useRef<HTMLElement>(null);
  const { pathname } = useLocation();

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.style.setProperty('--scroll-y', '0');
    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        el.style.setProperty('--scroll-y', String(el.scrollTop));
      });
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      el.removeEventListener('scroll', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [pathname]);

  return (
    <div className="grid h-full grid-rows-[minmax(0,1fr)]">
      {/* The side panel slides in from beyond the right edge; never let it scroll the page. */}
      <div className="relative min-h-0 overflow-hidden">
        <Sidebar />
        <MobileTopBar />
        {/* The page scrolls under the fixed sidebar and the floating player. */}
        <main
          ref={scrollRef}
          id="scrollable-page"
          className={`absolute inset-0 overflow-x-hidden overflow-y-auto [scrollbar-gutter:stable] transition-[padding] duration-[420ms] ease-[cubic-bezier(0.16,1,0.3,1)] data-tint:bg-(--page-tint) data-tint:transition-[background-color,padding] data-tint:duration-300 data-tint:ease-in max-sm:pt-[calc(var(--mobile-top-bar-height)+16px+env(safe-area-inset-top))] max-sm:pl-0 ${
            sidebarCollapsed ? 'pl-0' : 'pl-(--web-navigation-width)'
          }`}
        >
          {/* Clears the floating pill on desktop, and the Liquid Glass mini-player + tab bar on mobile. */}
          <div className="app-intro-stage min-h-full pb-[calc(var(--player-pill-height)+var(--player-bottom-offset)+40px)] max-sm:pb-[calc(148px+env(safe-area-inset-bottom))]">
            <Outlet />
          </div>
        </main>
        <PlayerBar />
        <MobileDock />
        <YoutubeIframeFallback />
        <SidePanel />
        <PlaylistToast />
      </div>
      {fullScreen && (
        <Suspense fallback={null}>
          <FullScreenPlayer />
        </Suspense>
      )}
    </div>
  );
}
