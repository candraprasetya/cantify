import { useCallback, useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let deferredPrompt: BeforeInstallPromptEvent | null = null;
const listeners = new Set<() => void>();

function notify() {
  for (const fn of listeners) fn();
}

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e as BeforeInstallPromptEvent;
    notify();
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    notify();
  });
}

function detectIos(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent;
  if (/iphone|ipad|ipod/i.test(ua)) return true;
  // iPadOS 13+ reports Macintosh in UA with touch points.
  return navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
}

function detectAndroid(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /android/i.test(navigator.userAgent);
}

function detectStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as { standalone?: boolean }).standalone === true
  );
}

export function usePwaInstall() {
  const [, setTick] = useState(0);
  const [isStandalone, setIsStandalone] = useState(detectStandalone);

  useEffect(() => {
    const update = () => {
      setIsStandalone(detectStandalone());
      setTick((n) => n + 1);
    };
    listeners.add(update);
    const mq = window.matchMedia('(display-mode: standalone)');
    mq.addEventListener('change', update);
    return () => {
      listeners.delete(update);
      mq.removeEventListener('change', update);
    };
  }, []);

  const promptInstall = useCallback(async (): Promise<'accepted' | 'dismissed' | 'unavailable'> => {
    if (!deferredPrompt) return 'unavailable';
    const ev = deferredPrompt;
    deferredPrompt = null;
    notify();
    await ev.prompt();
    const { outcome } = await ev.userChoice;
    return outcome;
  }, []);

  return {
    isStandalone,
    isIos: detectIos(),
    isAndroid: detectAndroid(),
    canPrompt: deferredPrompt !== null,
    promptInstall,
  };
}
