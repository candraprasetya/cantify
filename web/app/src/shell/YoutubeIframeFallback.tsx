import { Video, VideoOff, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { iframePlayer } from '@/playback/iframePlayer';
import { usePlayer } from '@/state/player';

/**
 * Controlled YouTube IFrame Player host used automatically when direct audio
 * streaming isn't available (mobile, extensionless browsers, or restricted streams).
 * Hidden visually by default (1x1 opacity-0) so the player feels like a pure
 * music player while Play/Pause, Scrubber, and Lyrics Auto-Sync stay live.
 */
const IS_IOS =
  typeof navigator !== 'undefined' &&
  (/iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));

export function YoutubeIframeFallback() {
  const nowPlaying = usePlayer((s) => s.nowPlaying);
  const playbackMode = usePlayer((s) => s.playbackMode);
  const status = usePlayer((s) => s.status);
  const [showVideo, setShowVideo] = useState(false);
  const hostRef = useRef<HTMLDivElement>(null);
  const active = playbackMode === 'iframe' && !!nowPlaying?.videoId;

  useEffect(() => {
    if (!active) {
      setShowVideo(false);
      iframePlayer.destroy();
      return;
    }
    void iframePlayer.attachHost(hostRef.current);
  }, [active]);

  // On iOS Safari/PWA, if iframe autoplay is blocked at paused, surface the
  // compact embed so the user can tap Play directly on the YouTube player.
  useEffect(() => {
    if (active && IS_IOS && status === 'paused') {
      setShowVideo(true);
    }
  }, [active, status]);

  if (!active || !nowPlaying) return null;

  return (
    <div
      className={
        showVideo
          ? 'liquid-glass liquid-rise fixed right-3 bottom-[calc(140px+env(safe-area-inset-bottom))] left-3 z-(--z-web-chrome) mx-auto max-w-[420px] overflow-hidden rounded-[20px] p-2'
          : 'fixed right-3 bottom-[calc(140px+env(safe-area-inset-bottom))] z-(--z-web-chrome)'
      }
    >
      {showVideo ? (
        <div className="mb-1.5 flex items-center justify-between gap-2 px-1.5">
          <span className="truncate text-[12px] font-medium text-primary">
            {IS_IOS && status === 'paused' ? 'Tap video to play on iOS' : nowPlaying.title}
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setShowVideo(false)}
              aria-label="Hide video"
              className="liquid-press grid size-7 place-items-center rounded-full text-secondary hover:bg-quinary hover:text-primary"
            >
              <VideoOff size={14} />
            </button>
            <button
              type="button"
              onClick={() => {
                iframePlayer.pause();
                setShowVideo(false);
              }}
              aria-label="Minimize embed player"
              className="liquid-press grid size-7 place-items-center rounded-full text-secondary hover:bg-quinary hover:text-primary"
            >
              <X size={15} />
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setShowVideo(true)}
          aria-label="Show video"
          className="liquid-glass liquid-press inline-flex h-8 items-center gap-1.5 rounded-pill px-3 text-[11px] font-medium text-secondary hover:text-primary"
        >
          <Video size={13} className="text-key" />
          <span>Video</span>
        </button>
      )}

      <div
        className={
          showVideo
            ? 'aspect-video w-full overflow-hidden rounded-[14px] bg-black'
            : 'pointer-events-none fixed bottom-0 left-0 h-[112px] w-[200px] overflow-hidden opacity-[0.001]'
        }
      >
        <div ref={hostRef} className="size-full" />
      </div>
    </div>
  );
}
