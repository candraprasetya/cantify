import { trackLog } from './trackLog';

export type IframePlayerStatus = 'loading' | 'playing' | 'paused' | 'buffering' | 'ended' | 'error';

interface YTPlayerInstance {
  playVideo: () => void;
  pauseVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  setVolume: (volume: number) => void;
  mute: () => void;
  unMute: () => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  getPlayerState: () => number;
  loadVideoById: (options: { videoId: string; startSeconds?: number }) => void;
  cueVideoById: (options: { videoId: string; startSeconds?: number }) => void;
  destroy: () => void;
}

interface YTGlobal {
  Player: new (
    element: HTMLElement | string,
    options: {
      videoId?: string;
      width?: string | number;
      height?: string | number;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: (event: { target: YTPlayerInstance }) => void;
        onStateChange?: (event: { data: number; target: YTPlayerInstance }) => void;
        onError?: (event: { data: number }) => void;
      };
    },
  ) => YTPlayerInstance;
  PlayerState: {
    UNSTARTED: -1;
    ENDED: 0;
    PLAYING: 1;
    PAUSED: 2;
    BUFFERING: 3;
    CUED: 5;
  };
}

declare global {
  interface Window {
    YT?: YTGlobal;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let apiPromise: Promise<YTGlobal> | null = null;

function loadIframeApi(): Promise<YTGlobal> {
  if (typeof window === 'undefined') return Promise.reject(new Error('No window'));
  if (window.YT?.Player) return Promise.resolve(window.YT);
  apiPromise ??= new Promise<YTGlobal>((resolve, reject) => {
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      prev?.();
      if (window.YT?.Player) resolve(window.YT);
      else reject(new Error('YouTube IFrame API did not initialize'));
    };
    const existing = document.querySelector<HTMLScriptElement>('script[src*="youtube.com/iframe_api"]');
    if (!existing) {
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      script.onerror = () => {
        apiPromise = null;
        reject(new Error('Could not load YouTube player script'));
      };
      document.head.appendChild(script);
    }
  });
  return apiPromise;
}

export interface IframeCallbacks {
  onStatus: (status: IframePlayerStatus) => void;
  onDuration: (durationSec: number) => void;
  onSeeked: () => void;
}

/**
 * Controlled YouTube IFrame Player API wrapper so extensionless playback
 * supports Play/Pause, Seek, Volume, Auto-advance, Scrubber, and Lyrics Auto-Sync.
 */
class IframePlayerController {
  private player: YTPlayerInstance | null = null;
  private host: HTMLElement | null = null;
  private callbacks: IframeCallbacks | null = null;
  private pending: { videoId: string; startSec: number; autoplay: boolean; volume: number; muted: boolean } | null = null;
  private currentVideoId: string | null = null;
  private ready = false;
  private pausedState = true;
  private userPaused = true;
  private bgResumeAttempts = 0;
  /** High-resolution clock interpolation between YT API samples (~100-250ms). */
  private sampledSec = 0;
  private sampledAtMs = 0;
  private durationSec = 0;
  private pollTimer: ReturnType<typeof setInterval> | null = null;

  setCallbacks(callbacks: IframeCallbacks | null): void {
    this.callbacks = callbacks;
  }

  async attachHost(host: HTMLElement | null): Promise<void> {
    if (!host) {
      this.destroy();
      return;
    }
    if (this.host === host && this.player) return;
    // Tear down any previous player instance without clearing `this.pending`.
    this.teardownPlayer();
    this.host = host;

    const target = this.pending;
    if (!target) return;
    await this.createPlayer(host, target);
  }

  async load(videoId: string, options: { startSec?: number; autoplay?: boolean; volume: number; muted: boolean }): Promise<void> {
    const startSec = Math.max(0, options.startSec ?? 0);
    const autoplay = options.autoplay ?? true;
    this.pending = { videoId, startSec, autoplay, volume: options.volume, muted: options.muted };
    this.sampledSec = startSec;
    this.sampledAtMs = performance.now();
    this.pausedState = !autoplay;
    this.userPaused = !autoplay;
    this.bgResumeAttempts = 0;
    this.durationSec = 0;

    if (this.player && this.ready) {
      this.currentVideoId = videoId;
      this.applyVolume(options.volume, options.muted);
      if (autoplay) this.player.loadVideoById({ videoId, startSeconds: startSec });
      else this.player.cueVideoById({ videoId, startSeconds: startSec });
      this.callbacks?.onStatus(autoplay ? 'loading' : 'paused');
      return;
    }

    if (this.host) {
      await this.createPlayer(this.host, this.pending);
    }
  }

  private async createPlayer(
    host: HTMLElement,
    initial: { videoId: string; startSec: number; autoplay: boolean; volume: number; muted: boolean },
  ): Promise<void> {
    try {
      const YT = await loadIframeApi();
      if (this.host !== host) return;
      host.innerHTML = '';
      const slot = document.createElement('div');
      slot.style.width = '100%';
      slot.style.height = '100%';
      host.appendChild(slot);

      this.currentVideoId = initial.videoId;
      this.ready = false;

      this.player = new YT.Player(slot, {
        videoId: initial.videoId,
        width: '100%',
        height: '100%',
        playerVars: {
          autoplay: initial.autoplay ? 1 : 0,
          controls: 1,
          enablejsapi: 1,
          playsinline: 1,
          rel: 0,
          start: Math.floor(initial.startSec),
          origin: window.location.origin,
        },
        events: {
          onReady: (event) => {
            this.ready = true;
            const latest = this.pending;
            if (latest && latest.videoId !== initial.videoId) {
              this.currentVideoId = latest.videoId;
              this.applyVolume(latest.volume, latest.muted);
              if (latest.autoplay) event.target.loadVideoById({ videoId: latest.videoId, startSeconds: latest.startSec });
              else event.target.cueVideoById({ videoId: latest.videoId, startSeconds: latest.startSec });
            } else {
              this.applyVolume(initial.volume, initial.muted);
              if (initial.autoplay) {
                event.target.playVideo();
                // On iOS Safari / PWA, YouTube IFrame autoplay may be blocked silently
                // at UNSTARTED (-1) or CUED (5); surface 'paused' instead of spinning forever.
                setTimeout(() => {
                  const st = this.player?.getPlayerState();
                  if (!this.userPaused && (st === -1 || st === 5)) {
                    this.pausedState = true;
                    this.callbacks?.onStatus('paused');
                  }
                }, 1200);
              }
            }
            this.startPolling();
          },
          onStateChange: (event) => {
            const state = event.data;
            this.sampleFromPlayer();
            if (state === YT.PlayerState.PLAYING) {
              this.pausedState = false;
              this.bgResumeAttempts = 0;
              const d = this.player?.getDuration() ?? 0;
              if (Number.isFinite(d) && d > 0) {
                this.durationSec = d;
                this.callbacks?.onDuration(d);
              }
              this.callbacks?.onStatus('playing');
            } else if (state === YT.PlayerState.PAUSED) {
              if (!this.userPaused && typeof document !== 'undefined' && document.visibilityState === 'hidden' && this.bgResumeAttempts < 2) {
                this.bgResumeAttempts += 1;
                setTimeout(() => {
                  if (!this.userPaused && this.player && this.ready) this.player.playVideo();
                }, 150);
                return;
              }
              this.pausedState = true;
              this.callbacks?.onStatus('paused');
            } else if (state === YT.PlayerState.BUFFERING) {
              this.pausedState = false;
              this.callbacks?.onStatus('buffering');
            } else if (state === YT.PlayerState.ENDED) {
              this.pausedState = true;
              this.callbacks?.onStatus('ended');
            } else if (state === YT.PlayerState.CUED) {
              this.pausedState = true;
              this.callbacks?.onStatus('paused');
            }
          },
          onError: (event) => {
            trackLog.w(`IFrame fallback error code ${event.data}`, this.currentVideoId);
            this.pausedState = true;
            this.callbacks?.onStatus('error');
          },
        },
      });
    } catch (error) {
      trackLog.w(`Could not initialize IFrame fallback: ${String(error)}`, initial.videoId);
      this.callbacks?.onStatus('error');
    }
  }

  private startPolling() {
    if (this.pollTimer) clearInterval(this.pollTimer);
    this.pollTimer = setInterval(() => {
      this.sampleFromPlayer();
    }, 100);
  }

  private sampleFromPlayer() {
    if (!this.player || !this.ready) return;
    try {
      const t = this.player.getCurrentTime();
      if (Number.isFinite(t) && t >= 0) {
        this.sampledSec = t;
        this.sampledAtMs = performance.now();
      }
      const d = this.player.getDuration();
      if (Number.isFinite(d) && d > 0 && d !== this.durationSec) {
        this.durationSec = d;
        this.callbacks?.onDuration(d);
      }
    } catch {
      // Player may be mid-transition.
    }
  }

  play(): void {
    this.userPaused = false;
    this.bgResumeAttempts = 0;
    if (this.pending) this.pending.autoplay = true;
    if (!this.player || !this.ready) return;
    this.pausedState = false;
    this.sampledAtMs = performance.now();
    this.player.playVideo();
    this.callbacks?.onStatus('playing');
  }

  pause(): void {
    this.userPaused = true;
    if (!this.player || !this.ready) return;
    this.sampleFromPlayer();
    this.pausedState = true;
    this.player.pauseVideo();
    this.callbacks?.onStatus('paused');
  }

  seekTo(seconds: number): void {
    const clamped = Math.max(0, this.durationSec > 0 ? Math.min(seconds, this.durationSec) : seconds);
    this.sampledSec = clamped;
    this.sampledAtMs = performance.now();
    if (this.player && this.ready) {
      this.player.seekTo(clamped, true);
    }
    this.callbacks?.onSeeked();
  }

  applyVolume(volume: number, muted: boolean): void {
    if (!this.player || !this.ready) return;
    try {
      if (muted) {
        this.player.mute();
      } else {
        this.player.unMute();
        this.player.setVolume(Math.round(Math.min(1, Math.max(0, volume)) * 100));
      }
    } catch {
      // Ignore if player isn't ready yet.
    }
  }

  getPlayhead(): { sec: number; paused: boolean; duration: number } {
    if (this.pausedState) {
      return { sec: this.sampledSec, paused: true, duration: this.durationSec };
    }
    const elapsed = Math.max(0, (performance.now() - this.sampledAtMs) / 1000);
    // Bound extrapolation to avoid drifting far ahead during buffering.
    const estimated = this.sampledSec + Math.min(elapsed, 1.5);
    const sec = this.durationSec > 0 ? Math.min(estimated, this.durationSec) : estimated;
    return { sec, paused: false, duration: this.durationSec };
  }

  private teardownPlayer(): void {
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
    if (this.player) {
      try {
        this.player.destroy();
      } catch {
        // Ignore teardown failures.
      }
      this.player = null;
    }
    this.ready = false;
  }

  stop(): void {
    this.pending = null;
    this.currentVideoId = null;
    this.pausedState = true;
    this.sampledSec = 0;
    this.durationSec = 0;
    this.teardownPlayer();
  }

  destroy(): void {
    this.stop();
    this.host = null;
  }
}

export const iframePlayer = new IframePlayerController();
