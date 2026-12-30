/**
 * Generates a minimal 0.5s silent PCM WAV data URI so mobile browsers (iOS Safari
 * & Android Chrome/PWA) keep OS audio focus and lockscreen MediaSession alive
 * while YouTube IFrame fallback is playing in the background.
 */
function createSilentWavDataUri(): string {
  const sampleRate = 8000;
  const numSamples = 4000; // 0.5s
  const dataSize = numSamples * 2;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);
  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i));
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]!);
  return `data:audio/wav;base64,${btoa(binary)}`;
}

let keepAliveAudio: HTMLAudioElement | null = null;

function getKeepAliveAudio(): HTMLAudioElement | null {
  if (typeof Audio === 'undefined') return null;
  if (!keepAliveAudio) {
    keepAliveAudio = new Audio(createSilentWavDataUri());
    keepAliveAudio.loop = true;
    keepAliveAudio.volume = 0.005;
    keepAliveAudio.setAttribute('playsinline', '');
  }
  return keepAliveAudio;
}

export function syncBackgroundKeepAlive(active: boolean): void {
  const audio = getKeepAliveAudio();
  if (!audio) return;
  if (active) {
    if (audio.paused) void audio.play().catch(() => {});
  } else if (!audio.paused) {
    audio.pause();
  }
}
