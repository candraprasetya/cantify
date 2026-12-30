import { lazy, type ComponentType, type LazyExoticComponent } from 'react';

const RELOAD_STORAGE_KEY = 'cantify:chunk-reloaded-at';
const RELOAD_COOLDOWN_MS = 15_000;

const CHUNK_ERROR_PATTERNS = [
  'failed to fetch dynamically imported module',
  'importing a module script failed',
  'error loading dynamically imported module',
  'unable to preload css for',
];

/** Returns true when `error` looks like a stale/missing lazy-chunk fetch failure. */
export function isChunkLoadError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const message = error.message.toLowerCase();
  return CHUNK_ERROR_PATTERNS.some((pattern) => message.includes(pattern));
}

/**
 * Reloads the page to pick up a fresh `index.html` after a deployment replaces
 * hashed asset filenames. Uses a short cooldown in `sessionStorage` so a
 * genuinely unreachable chunk cannot trigger an infinite reload loop, while
 * allowing future deployments in the same long-lived tab to recover cleanly.
 */
export function reloadForStaleChunk(): boolean {
  try {
    const now = Date.now();
    const raw = sessionStorage.getItem(RELOAD_STORAGE_KEY);
    const lastReloadAt = raw ? Number(raw) : 0;
    if (Number.isFinite(lastReloadAt) && lastReloadAt > 0 && now - lastReloadAt < RELOAD_COOLDOWN_MS) {
      return false;
    }
    sessionStorage.setItem(RELOAD_STORAGE_KEY, String(now));
  } catch {
    // Private browsing or disabled storage: still attempt a single reload.
  }
  window.location.reload();
  return true;
}

/**
 * `React.lazy` wrapper that automatically reloads the app when a stale chunk
 * 404s after a new deployment, keeping the Suspense fallback visible during reload.
 */
export function lazyWithRetry<T extends ComponentType<any>>(
  load: () => Promise<{ default: T }>,
): LazyExoticComponent<T> {
  return lazy(async () => {
    try {
      return await load();
    } catch (error) {
      if (isChunkLoadError(error) && reloadForStaleChunk()) {
        return new Promise<never>(() => {});
      }
      throw error;
    }
  });
}
