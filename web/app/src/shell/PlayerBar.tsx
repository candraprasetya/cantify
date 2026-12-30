import { Loader2, SlidersHorizontal } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useKaraoke, MAX_PITCH, MIN_PITCH, pitchLabel } from '@/playback/karaoke';
import {
  BackwardIcon,
  ForwardIcon,
  LyricsActiveIcon,
  LyricsIcon,
  PauseIcon,
  PlayIcon,
  RepeatIcon,
  RepeatOneIcon,
  ShuffleIcon,
  UpNextIcon,
} from '@/components/icons/Transport';
import { usePlayer } from '@/state/player';
import { useUi } from '@/state/ui';
import { Lcd } from './Lcd';
import { fadeForVolume, VolumeControl } from './VolumeControl';

const control = 'transport-btn grid place-items-center rounded-full disabled:opacity-40';
const transport = `${control} size-7 text-primary hover:bg-quinary`;
const action = 'transport-btn grid size-7 place-items-center rounded-full text-primary aria-pressed:text-key hover:bg-quinary';
// The actions the volume level slides in over: they fade out while it's open.
const fading = `${action} ${fadeForVolume}`;

/** The floating glass player pill (report §1). */
export function PlayerBar() {
  const sidePanel = useUi((s) => s.sidePanel);
  const toggleSidePanel = useUi((s) => s.toggleSidePanel);
  const hasTrack = usePlayer((s) => s.nowPlaying !== null);
  const status = usePlayer((s) => s.status);
  const loading = status === 'loading' || status === 'buffering';
  const playing = status === 'playing';
  const hasNext = usePlayer((s) => s.index + 1 < s.queue.length || s.repeat !== 'off' || (s.autoplay && s.index >= 0));
  const shuffle = usePlayer((s) => s.shuffle);
  const repeat = usePlayer((s) => s.repeat);
  const { togglePlay, next, previous, toggleShuffle, cycleRepeat } = usePlayer.getState();
  const karaokeEnabled = useKaraoke((s) => s.enabled);
  const toggleKaraoke = useKaraoke((s) => s.toggle);
  const semitones = useKaraoke((s) => s.semitones);
  const setSemitones = useKaraoke((s) => s.setSemitones);
  const resetPitch = useKaraoke((s) => s.resetPitch);
  const [studioOpen, setStudioOpen] = useState(false);
  const [studioPos, setStudioPos] = useState<{ right: number; bottom: number } | null>(null);
  const studioBtnRef = useRef<HTMLButtonElement>(null);
  const studioPanelRef = useRef<HTMLDivElement>(null);
  const [volumeOpen, setVolumeOpen] = useState(false);

  useEffect(() => {
    if (!studioOpen) return;
    const updatePos = () => {
      const rect = studioBtnRef.current?.getBoundingClientRect();
      if (!rect) return;
      setStudioPos({
        right: Math.max(12, window.innerWidth - rect.right),
        bottom: window.innerHeight - rect.top + 12,
      });
    };
    updatePos();
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (studioPanelRef.current?.contains(target) || studioBtnRef.current?.contains(target)) return;
      setStudioOpen(false);
    };
    window.addEventListener('resize', updatePos);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      window.removeEventListener('resize', updatePos);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [studioOpen]);

  return (
    // The side panel overlays the page; the pill re-centres in what's left.
    <div
      className="pointer-events-none absolute right-0 bottom-(--player-bottom-offset) left-(--web-navigation-width) z-[calc(var(--z-web-chrome)-1)] flex justify-center px-5 transition-[padding-inline-end] duration-(--duration-panel) ease-panel data-[panel-open=true]:pe-[calc(var(--side-panel-width)+20px)] max-sm:hidden"
      data-panel-open={sidePanel !== null}
    >
      <div
        className="liquid-glass app-intro-pill player-pill-playing group/pill pointer-events-auto relative grid h-(--player-pill-height) w-[min(680px,100%)] grid-cols-[112px_minmax(240px,1fr)_auto] items-center rounded-pill px-5 transition-[transform,box-shadow,background-color] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-0.5"
        data-playing={playing || undefined}
        data-loading={loading || undefined}
        role="region"
        aria-label="Player"
      >
        <div className="flex items-center justify-start gap-1.5">
          <button className={transport} disabled={!hasTrack} aria-label="Previous" onClick={previous}>
            <BackwardIcon size={26} />
          </button>
          <button
            className={transport}
            disabled={!hasTrack}
            aria-label={loading ? 'Loading track' : playing ? 'Pause' : 'Play'}
            aria-busy={loading || undefined}
            onClick={togglePlay}
          >
            <span key={loading ? 'load' : playing ? 'pause' : 'play'} className="transport-glyph grid place-items-center">
              {loading ? (
                <Loader2 size={20} strokeWidth={2.4} className="animate-spin text-key" />
              ) : playing ? (
                <PauseIcon size={28} />
              ) : (
                <PlayIcon size={28} />
              )}
            </span>
          </button>
          <button className={transport} disabled={!hasTrack || !hasNext} aria-label="Next" onClick={next}>
            <ForwardIcon size={26} />
          </button>
        </div>

        <div className="h-full min-w-0 px-3">
          <Lcd />
        </div>

        <div
          className="group/actions relative flex items-center justify-end gap-2"
          data-volume-open={volumeOpen || undefined}
          onPointerLeave={() => setVolumeOpen(false)}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setVolumeOpen(false);
          }}
        >
          {/* Studio Audio & Playback popover (Shuffle, Repeat, Karaoke, Pitch) */}
          <button
            ref={studioBtnRef}
            className={fading}
            aria-label="Audio & Playback Controls"
            title="Audio & Playback Controls"
            aria-pressed={shuffle || repeat !== 'off' || karaokeEnabled || semitones !== 0}
            onClick={() => setStudioOpen((v) => !v)}
          >
            <SlidersHorizontal size={16} strokeWidth={1.9} />
          </button>
          {studioOpen &&
            studioPos &&
            createPortal(
              <div
                ref={studioPanelRef}
                style={{ right: studioPos.right, bottom: studioPos.bottom }}
                className="liquid-glass liquid-rise fixed z-(--z-contextual-menus) flex w-[248px] flex-col gap-3 rounded-[24px] p-4 text-left"
                role="dialog"
                aria-label="Audio and Playback controls"
              >
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    aria-pressed={shuffle}
                    onClick={toggleShuffle}
                    className={`flex flex-1 items-center justify-center gap-1.5 rounded-pill py-1.5 text-[12px] font-medium transition-colors ${
                      shuffle ? 'bg-key-bg text-white' : 'bg-quinary text-secondary hover:text-primary'
                    }`}
                  >
                    <ShuffleIcon size={18} />
                    <span>Shuffle</span>
                  </button>
                  <button
                    type="button"
                    aria-pressed={repeat !== 'off'}
                    onClick={cycleRepeat}
                    className={`flex flex-1 items-center justify-center gap-1.5 rounded-pill py-1.5 text-[12px] font-medium transition-colors ${
                      repeat !== 'off' ? 'bg-key-bg text-white' : 'bg-quinary text-secondary hover:text-primary'
                    }`}
                  >
                    {repeat === 'one' ? <RepeatOneIcon size={18} /> : <RepeatIcon size={18} />}
                    <span>{repeat === 'one' ? 'Repeat 1' : repeat === 'all' ? 'Repeat All' : 'Repeat'}</span>
                  </button>
                </div>
                <div className="flex items-center justify-between border-t border-divider pt-2.5">
                  <span className="text-[12px] font-medium text-primary">Karaoke Mode</span>
                  <button
                    type="button"
                    onClick={toggleKaraoke}
                    className={`rounded-pill px-3 py-1 text-[11px] font-medium transition-colors ${
                      karaokeEnabled ? 'bg-key-bg text-white' : 'bg-quinary text-secondary hover:text-primary'
                    }`}
                  >
                    {karaokeEnabled ? 'On' : 'Off'}
                  </button>
                </div>
                <div className="flex flex-col gap-1.5 border-t border-divider pt-2.5">
                  <span className="text-[12px] font-medium text-primary">Pitch / Transpose</span>
                  <div className="flex items-center justify-between gap-1.5">
                    <button
                      type="button"
                      disabled={semitones <= MIN_PITCH}
                      onClick={() => setSemitones(semitones - 1)}
                      aria-label="Lower pitch"
                      className="grid size-7 place-items-center rounded-pill border border-divider text-primary hover:bg-quinary disabled:opacity-35"
                    >
                      −
                    </button>
                    <button
                      type="button"
                      onClick={resetPitch}
                      className="flex-1 rounded-pill bg-quinary py-1 text-center font-mono text-[11px] text-primary tabular-nums hover:bg-quaternary"
                      title="Reset to original key"
                    >
                      {pitchLabel(semitones)}
                    </button>
                    <button
                      type="button"
                      disabled={semitones >= MAX_PITCH}
                      onClick={() => setSemitones(semitones + 1)}
                      aria-label="Raise pitch"
                      className="grid size-7 place-items-center rounded-pill border border-divider text-primary hover:bg-quinary disabled:opacity-35"
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>,
              document.body,
            )}
          {/* Always here: the panel itself says whether this track has lyrics, and from where. */}
          <button className={fading} aria-label="Lyrics" title="Lyrics" aria-pressed={sidePanel === 'lyrics'} onClick={() => toggleSidePanel('lyrics')}>
            {sidePanel === 'lyrics' ? <LyricsActiveIcon size={18} /> : <LyricsIcon size={18} />}
          </button>
          <button
            className={fading}
            aria-label="Up Next"
            title="Up Next"
            aria-pressed={sidePanel === 'up-next'}
            onClick={() => toggleSidePanel('up-next')}
          >
            <UpNextIcon size={18} />
          </button>
          <VolumeControl open={volumeOpen} onOpen={() => setVolumeOpen(true)} className={action} />
        </div>
      </div>
    </div>
  );
}
