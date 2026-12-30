// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest';
import type { Track } from '@/data/music/types';
import { reorderList, useLocalPlaylists } from './playlists';

function makeTrack(id: string, title = `Track ${id}`): Track {
  return {
    videoId: id,
    title,
    artists: [{ name: 'Artist', id: null }],
    album: null,
    durationSec: 180,
    explicit: false,
    thumbnail: null,
    index: null,
    plays: null,
  };
}

describe('local playlists store', () => {
  beforeEach(() => {
    localStorage.clear();
    useLocalPlaylists.setState({ playlists: [], activePlaylistId: null, toast: null });
  });

  it('creates a playlist, adds tracks without duplicates, and persists to localStorage', () => {
    const t1 = makeTrack('v1', 'One');
    const t2 = makeTrack('v2', 'Two');

    const created = useLocalPlaylists.getState().createPlaylist('Late Night', [t1]);
    expect(created.title).toBe('Late Night');
    expect(created.tracks).toEqual([t1]);

    const addedFirst = useLocalPlaylists.getState().addTracksToPlaylist(created.id, [t1, t2]);
    expect(addedFirst).toBe(1);

    const addedDup = useLocalPlaylists.getState().addTracksToPlaylist(created.id, [t2]);
    expect(addedDup).toBe(0);

    const stored = JSON.parse(localStorage.getItem('cantify:playlists') ?? '[]');
    expect(stored).toHaveLength(1);
    expect(stored[0].tracks.map((t: Track) => t.videoId)).toEqual(['v1', 'v2']);
  });

  it('reorders and removes tracks accurately', () => {
    const tracks = [makeTrack('a'), makeTrack('b'), makeTrack('c'), makeTrack('d')];
    const pl = useLocalPlaylists.getState().createPlaylist('Mix', tracks);

    useLocalPlaylists.getState().moveTrackInPlaylist(pl.id, 0, 2);
    expect(useLocalPlaylists.getState().playlists[0]?.tracks.map((t) => t.videoId)).toEqual(['b', 'c', 'a', 'd']);

    useLocalPlaylists.getState().moveTrackInPlaylist(pl.id, 3, 1);
    expect(useLocalPlaylists.getState().playlists[0]?.tracks.map((t) => t.videoId)).toEqual(['b', 'd', 'c', 'a']);

    useLocalPlaylists.getState().removeTrackFromPlaylist(pl.id, 1);
    expect(useLocalPlaylists.getState().playlists[0]?.tracks.map((t) => t.videoId)).toEqual(['b', 'c', 'a']);
  });

  it('renames and deletes playlists', () => {
    const pl = useLocalPlaylists.getState().createPlaylist('Old Name');
    useLocalPlaylists.getState().renamePlaylist(pl.id, 'Studio Mix');
    expect(useLocalPlaylists.getState().playlists[0]?.title).toBe('Studio Mix');

    useLocalPlaylists.getState().deletePlaylist(pl.id);
    expect(useLocalPlaylists.getState().playlists).toHaveLength(0);
    expect(useLocalPlaylists.getState().activePlaylistId).toBeNull();
  });

  it('reorderList handles out-of-bounds and no-op moves safely', () => {
    expect(reorderList(['a', 'b', 'c'], 1, 1)).toEqual(['a', 'b', 'c']);
    expect(reorderList(['a', 'b', 'c'], -1, 2)).toEqual(['a', 'b', 'c']);
    expect(reorderList(['a', 'b', 'c'], 2, 0)).toEqual(['c', 'a', 'b']);
  });
});
