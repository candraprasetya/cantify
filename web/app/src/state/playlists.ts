import { create } from 'zustand';
import type { Track } from '@/data/music/types';

export interface LocalPlaylist {
  id: string;
  title: string;
  description: string;
  tracks: Track[];
  createdAt: number;
  updatedAt: number;
}

const STORAGE_KEY = 'cantify:playlists';

function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `pl_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `pl_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function readPlaylists(): LocalPlaylist[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is LocalPlaylist =>
        !!item &&
        typeof item === 'object' &&
        typeof (item as LocalPlaylist).id === 'string' &&
        typeof (item as LocalPlaylist).title === 'string' &&
        Array.isArray((item as LocalPlaylist).tracks),
    );
  } catch {
    return [];
  }
}

function writePlaylists(playlists: LocalPlaylist[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(playlists));
  } catch {
    // Ignore quota errors in restricted environments.
  }
}

export function reorderList<T>(items: readonly T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= items.length || to >= items.length) {
    return [...items];
  }
  const next = [...items];
  const [moved] = next.splice(from, 1);
  if (moved !== undefined) next.splice(to, 0, moved);
  return next;
}

interface PlaylistsState {
  playlists: LocalPlaylist[];
  activePlaylistId: string | null;
  toast: { id: number; message: string } | null;

  setActivePlaylistId: (id: string | null) => void;
  createPlaylist: (title: string, initialTracks?: Track[], description?: string) => LocalPlaylist;
  renamePlaylist: (id: string, title: string) => void;
  deletePlaylist: (id: string) => void;
  addTracksToPlaylist: (id: string, tracks: Track[]) => number;
  removeTrackFromPlaylist: (id: string, index: number) => void;
  moveTrackInPlaylist: (id: string, from: number, to: number) => void;
  dismissToast: () => void;
}

let toastSeq = 0;

export const useLocalPlaylists = create<PlaylistsState>()((set, get) => ({
  playlists: readPlaylists(),
  activePlaylistId: null,
  toast: null,

  setActivePlaylistId(id) {
    set({ activePlaylistId: id });
  },

  createPlaylist(title, initialTracks = [], description = '') {
    const clean = title.trim() || 'Untitled Playlist';
    const now = Date.now();
    const seen = new Set<string>();
    const tracks = initialTracks.filter((t) => !seen.has(t.videoId) && seen.add(t.videoId));
    const created: LocalPlaylist = {
      id: generateId(),
      title: clean,
      description: description.trim(),
      tracks,
      createdAt: now,
      updatedAt: now,
    };
    const playlists = [created, ...get().playlists];
    writePlaylists(playlists);
    set({
      playlists,
      activePlaylistId: created.id,
      toast: {
        id: ++toastSeq,
        message: tracks.length ? `Added to “${created.title}”` : `Created “${created.title}”`,
      },
    });
    return created;
  },

  renamePlaylist(id, title) {
    const clean = title.trim();
    if (!clean) return;
    const playlists = get().playlists.map((p) => (p.id === id ? { ...p, title: clean, updatedAt: Date.now() } : p));
    writePlaylists(playlists);
    set({ playlists });
  },

  deletePlaylist(id) {
    const playlists = get().playlists.filter((p) => p.id !== id);
    writePlaylists(playlists);
    set((s) => ({
      playlists,
      activePlaylistId: s.activePlaylistId === id ? (playlists[0]?.id ?? null) : s.activePlaylistId,
    }));
  },

  addTracksToPlaylist(id, tracks) {
    if (!tracks.length) return 0;
    let added = 0;
    let targetTitle = '';
    const playlists = get().playlists.map((p) => {
      if (p.id !== id) return p;
      targetTitle = p.title;
      const existing = new Set(p.tracks.map((t) => t.videoId));
      const fresh = tracks.filter((t) => !existing.has(t.videoId) && existing.add(t.videoId));
      added = fresh.length;
      if (!added) return p;
      return { ...p, tracks: [...p.tracks, ...fresh], updatedAt: Date.now() };
    });
    if (!targetTitle) return 0;
    if (added > 0) writePlaylists(playlists);
    set({
      playlists,
      toast: {
        id: ++toastSeq,
        message:
          added > 0
            ? `Added ${added === 1 ? 'song' : `${added} songs`} to “${targetTitle}”`
            : `Already in “${targetTitle}”`,
      },
    });
    return added;
  },

  removeTrackFromPlaylist(id, index) {
    const playlists = get().playlists.map((p) => {
      if (p.id !== id || index < 0 || index >= p.tracks.length) return p;
      return { ...p, tracks: p.tracks.filter((_, i) => i !== index), updatedAt: Date.now() };
    });
    writePlaylists(playlists);
    set({ playlists });
  },

  moveTrackInPlaylist(id, from, to) {
    if (from === to) return;
    const playlists = get().playlists.map((p) => {
      if (p.id !== id) return p;
      return { ...p, tracks: reorderList(p.tracks, from, to), updatedAt: Date.now() };
    });
    writePlaylists(playlists);
    set({ playlists });
  },

  dismissToast() {
    set({ toast: null });
  },
}));
