import { ArrowDown, ArrowUp, GripVertical, ListMusic, Loader2, MoreHorizontal, Pencil, Play, Plus, Shuffle, Trash2, X } from 'lucide-react';
import { useCallback, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router';
import { Menu, MenuItem, MenuSeparator } from '@/components/Menu';
import { PageHeader } from '@/components/PageHeader';
import { PrefetchLink } from '@/components/PrefetchLink';
import { Artwork } from '@/components/music/Artwork';
import { detailButton } from '@/components/music/DetailHeader';
import { ExplicitBadge } from '@/components/music/ExplicitBadge';
import { albumHref, artistHref, formatDuration } from '@/components/music/links';
import { playList, shuffleList } from '@/components/music/play';
import { EmptyState } from '@/components/music/States';
import { useDragReorder } from '@/components/useDragReorder';
import type { Track } from '@/data/music/types';
import { useArtworkColor } from '@/lib/artworkColor';
import { usePageTint } from '@/lib/usePageTint';
import { PlaylistThumb } from '@/shell/PlaylistPanel';
import { usePlayer } from '@/state/player';
import { useLocalPlaylists, type LocalPlaylist } from '@/state/playlists';

function LocalPlaylistRow({
  track,
  at,
  total,
  playlistId,
  onPlayAt,
  isDragged,
  isDropTarget,
  registerRow,
  startDrag,
  style,
}: {
  track: Track;
  at: number;
  total: number;
  playlistId: string;
  onPlayAt: () => void;
  isDragged: boolean;
  isDropTarget: boolean;
  registerRow: (node: HTMLElement | null) => void;
  startDrag: (e: React.PointerEvent<HTMLElement>) => void;
  style: React.CSSProperties;
}) {
  const current = usePlayer((s) => s.nowPlaying?.videoId === track.videoId);
  const loading = usePlayer((s) => current && (s.status === 'loading' || s.status === 'buffering'));
  const playing = usePlayer((s) => current && s.status === 'playing');
  const togglePlay = usePlayer((s) => s.togglePlay);
  const { playNext, addToQueue } = usePlayer.getState();
  const removeTrack = useLocalPlaylists((s) => s.removeTrackFromPlaylist);
  const moveTrack = useLocalPlaylists((s) => s.moveTrackInPlaylist);
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const close = useCallback(() => setAnchor(null), []);

  const onPlay = () => (current ? togglePlay() : onPlayAt());

  return (
    <div
      ref={registerRow}
      style={style}
      data-current={current || undefined}
      data-dragging={isDragged || undefined}
      data-drop-target={isDropTarget || undefined}
      onDoubleClick={onPlay}
      className="group/row relative grid h-[56px] grid-cols-[24px_minmax(0,36fr)_minmax(0,25fr)_minmax(0,25fr)_90px] items-center gap-x-2 rounded-[12px] px-2 transition-colors hover:bg-tracklist-hover data-current:bg-[color-mix(in_srgb,var(--keyColor)_11%,transparent)] data-dragging:bg-thick-material data-dragging:shadow-[0_14px_34px_rgba(0,0,0,0.28),0_0_0_1px_var(--keyColor)] data-drop-target:ring-1 data-drop-target:ring-key/40 max-md:grid-cols-[24px_minmax(0,1fr)_76px]"
    >
      <button
        type="button"
        aria-label={`Drag to reorder ${track.title}`}
        title="Drag to reorder (or Alt+Up/Down)"
        onPointerDown={startDrag}
        onKeyDown={(e) => {
          if (e.altKey && e.key === 'ArrowUp' && at > 0) {
            e.preventDefault();
            moveTrack(playlistId, at, at - 1);
          } else if (e.altKey && e.key === 'ArrowDown' && at < total - 1) {
            e.preventDefault();
            moveTrack(playlistId, at, at + 1);
          }
        }}
        className="grid h-8 w-6 cursor-grab touch-none place-items-center rounded-[6px] text-tertiary opacity-55 transition-opacity group-hover/row:opacity-100 hover:bg-quinary hover:text-primary active:cursor-grabbing"
      >
        <GripVertical size={15} />
      </button>

      <div className="flex min-w-0 items-center gap-3">
        <div className="relative size-10 shrink-0">
          <Artwork src={track.thumbnail} displayWidth={40} radius="var(--radius-artwork-small)" />
          {current && (loading || playing) && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 flex items-center justify-center gap-[2px] rounded-artwork-sm bg-black/45 group-hover/row:hidden"
            >
              {loading ? (
                <Loader2 size={16} strokeWidth={2.4} className="animate-spin text-white" />
              ) : (
                <>
                  <span className="eq-bar h-3 w-[2.5px] rounded-full bg-white" />
                  <span className="eq-bar eq-bar-2 h-3.5 w-[2.5px] rounded-full bg-white" />
                  <span className="eq-bar eq-bar-3 h-2.5 w-[2.5px] rounded-full bg-white" />
                </>
              )}
            </span>
          )}
          <button
            type="button"
            onClick={onPlay}
            aria-label={playing ? `Pause ${track.title}` : `Play ${track.title}`}
            className="absolute inset-0 grid place-items-center rounded-artwork-sm bg-lockup-hover text-white opacity-0 transition-opacity group-hover/row:opacity-100 focus-visible:opacity-100"
          >
            <Play size={16} fill="currentColor" />
          </button>
        </div>
        <div className="flex min-w-0 items-center">
          <span className={`truncate type-body ${current ? 'font-medium text-key' : 'text-primary'}`}>{track.title}</span>
          {track.explicit && <ExplicitBadge />}
        </div>
      </div>

      <div className="min-w-0 truncate pe-2 type-body text-secondary max-md:hidden">
        {track.artists.map((a, i) => {
          const href = artistHref(a.id);
          return (
            <span key={`${a.name}-${i}`}>
              {i > 0 && ', '}
              {href ? (
                <PrefetchLink to={href} className="hover:underline">
                  {a.name}
                </PrefetchLink>
              ) : (
                a.name
              )}
            </span>
          );
        })}
      </div>

      <div className="min-w-0 truncate pe-2 type-body text-secondary max-md:hidden">
        {track.album &&
          (albumHref(track.album.id) ? (
            <PrefetchLink to={albumHref(track.album.id)!} className="hover:underline">
              {track.album.name}
            </PrefetchLink>
          ) : (
            track.album.name
          ))}
      </div>

      <div className="flex items-center justify-end gap-1 pe-1">
        <span className="type-callout tabular-nums text-secondary group-hover/row:hidden group-has-[[data-open]]/row:hidden">
          {formatDuration(track.durationSec)}
        </span>
        <div className="hidden items-center gap-0.5 group-hover/row:flex group-has-[[data-open]]/row:flex">
          <button
            type="button"
            aria-label={`Remove ${track.title}`}
            onClick={() => removeTrack(playlistId, at)}
            className="grid size-7 place-items-center rounded-full text-secondary hover:bg-quinary hover:text-destructive"
          >
            <X size={14} />
          </button>
          <button
            type="button"
            aria-label={`More options for ${track.title}`}
            aria-haspopup="menu"
            data-open={anchor !== null || undefined}
            onClick={(e) => setAnchor(anchor ? null : e.currentTarget)}
            className="grid size-7 place-items-center rounded-full text-key hover:bg-quinary"
          >
            <MoreHorizontal size={16} />
          </button>
        </div>
      </div>

      {anchor && (
        <Menu anchor={anchor} onClose={close} label={track.title}>
          <MenuItem onSelect={() => (close(), onPlayAt())}>Play Now</MenuItem>
          <MenuItem onSelect={() => (close(), playNext([track]))}>Play Next</MenuItem>
          <MenuItem onSelect={() => (close(), addToQueue([track]))}>Add to Queue</MenuItem>
          <MenuSeparator />
          <MenuItem icon={<ArrowUp size={14} />} disabled={at === 0} onSelect={() => (close(), moveTrack(playlistId, at, at - 1))}>
            Move Up
          </MenuItem>
          <MenuItem icon={<ArrowDown size={14} />} disabled={at === total - 1} onSelect={() => (close(), moveTrack(playlistId, at, at + 1))}>
            Move Down
          </MenuItem>
          <MenuSeparator />
          <MenuItem destructive onSelect={() => (close(), removeTrack(playlistId, at))}>
            Remove from Playlist
          </MenuItem>
        </Menu>
      )}
    </div>
  );
}

function AllLocalPlaylists() {
  const navigate = useNavigate();
  const playlists = useLocalPlaylists((s) => s.playlists);
  const createPlaylist = useLocalPlaylists((s) => s.createPlaylist);
  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState('');

  const handleCreate = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const pl = createPlaylist(title.trim());
    setTitle('');
    setCreating(false);
    navigate(`/playlist/local/${encodeURIComponent(pl.id)}`);
  };

  return (
    <>
      <PageHeader title="Your Playlists" />
      <div className="mx-(--body-gutter) mt-4 mb-6 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => setCreating((v) => !v)}
          className="liquid-press inline-flex h-9 items-center gap-1.5 rounded-pill bg-key-bg px-4 type-body-emphasized text-white"
        >
          <Plus size={16} />
          <span>New Playlist</span>
        </button>
      </div>

      {creating && (
        <form onSubmit={handleCreate} className="mx-(--body-gutter) mb-6 flex max-w-[460px] gap-2 rounded-[14px] border border-divider bg-quinary p-3 animate-fade-in">
          <input
            type="text"
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Playlist name…"
            aria-label="New playlist name"
            className="min-w-0 flex-1 rounded-[8px] border border-divider bg-page px-3 py-1.5 type-body text-primary focus:border-key"
          />
          <button
            type="submit"
            disabled={!title.trim()}
            className="rounded-[8px] bg-key-bg px-4 py-1.5 type-callout-emphasized text-white disabled:opacity-40"
          >
            Create
          </button>
        </form>
      )}

      {playlists.length === 0 ? (
        <EmptyState title="No local playlists yet" detail="Create one above or use Add to Playlist (⋯) on any song." />
      ) : (
        <div className="mx-(--body-gutter) grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-4">
          {playlists.map((pl) => (
            <PrefetchLink
              key={pl.id}
              to={`/playlist/local/${encodeURIComponent(pl.id)}`}
              className="group/card flex items-center gap-3.5 rounded-[14px] border border-divider bg-opaque-shelf p-3 transition-colors hover:bg-quinary"
            >
              <PlaylistThumb tracks={pl.tracks} size={56} />
              <div className="min-w-0 flex-1">
                <p className="truncate type-body-emphasized text-primary">{pl.title}</p>
                <p className="truncate type-callout text-secondary">
                  {pl.tracks.length} {pl.tracks.length === 1 ? 'song' : 'songs'}
                </p>
              </div>
            </PrefetchLink>
          ))}
        </div>
      )}
    </>
  );
}

function PlaylistBody({ playlist }: { playlist: LocalPlaylist }) {
  const navigate = useNavigate();
  const nowPlaying = usePlayer((s) => s.nowPlaying);
  const currentEntry = usePlayer((s) => s.queue[s.index]?.track);
  const addTracks = useLocalPlaylists((s) => s.addTracksToPlaylist);
  const renamePlaylist = useLocalPlaylists((s) => s.renamePlaylist);
  const deletePlaylist = useLocalPlaylists((s) => s.deletePlaylist);
  const moveTrack = useLocalPlaylists((s) => s.moveTrackInPlaylist);
  const [editing, setEditing] = useState(false);
  const [draftTitle, setDraftTitle] = useState(playlist.title);

  usePageTint(useArtworkColor(playlist.tracks[0]?.thumbnail ?? null));

  const handleMove = useCallback((from: number, to: number) => moveTrack(playlist.id, from, to), [playlist.id, moveTrack]);
  const { drag, registerRow, startDrag, rowStyle } = useDragReorder({
    count: playlist.tracks.length,
    onMove: handleMove,
  });

  const context = { source: { title: playlist.title, type: 'playlist' as const, id: `local:${playlist.id}` } };
  const totalSec = playlist.tracks.reduce((acc, t) => acc + (t.durationSec ?? 0), 0);
  const mins = Math.round(totalSec / 60);
  const leadArt = playlist.tracks[0]?.thumbnail ?? null;

  const currentTrack: Track | null =
    currentEntry && currentEntry.videoId === nowPlaying?.videoId
      ? currentEntry
      : nowPlaying
        ? {
            videoId: nowPlaying.videoId,
            title: nowPlaying.title,
            artists: nowPlaying.artist ? [{ name: nowPlaying.artist, id: null }] : [],
            album: null,
            durationSec: nowPlaying.durationSec || null,
            explicit: false,
            thumbnail: nowPlaying.artworkUrl,
            index: null,
            plays: null,
          }
        : null;
  const alreadyHasCurrent = currentTrack ? playlist.tracks.some((t) => t.videoId === currentTrack.videoId) : false;

  const saveRename = (e: FormEvent) => {
    e.preventDefault();
    if (draftTitle.trim()) renamePlaylist(playlist.id, draftTitle.trim());
    setEditing(false);
  };

  return (
    <>
      <div className="mx-(--body-gutter) mb-9 grid grid-cols-[auto_minmax(0,1fr)] items-end gap-8 pt-10 max-md:grid-cols-1 max-md:justify-items-center max-md:gap-5 max-md:pt-4 max-md:text-center">
        <div className="parallax-art relative size-[230px] shrink-0 rounded-[16px] shadow-[0_14px_34px_var(--radiosityShadowColor)] max-lg:size-[200px] max-md:size-[190px]">
          {leadArt && (
            <div className="pointer-events-none absolute inset-0 -z-1 scale-90 opacity-35 blur-[24px] saturate-200" aria-hidden="true">
              <Artwork src={leadArt} displayWidth={80} radius="16px" />
            </div>
          )}
          <PlaylistThumb tracks={playlist.tracks} size={230} />
        </div>

        <div className="flex min-w-0 flex-col gap-1.5 pb-1 max-md:items-center">
          {editing ? (
            <form onSubmit={saveRename} className="flex w-full max-w-[420px] items-center gap-2">
              <input
                type="text"
                autoFocus
                value={draftTitle}
                onChange={(e) => setDraftTitle(e.target.value)}
                onBlur={saveRename}
                aria-label="Playlist title"
                className="w-full rounded-[12px] border border-key bg-quinary px-3.5 py-1.5 type-title-1-emphasized text-primary"
              />
            </form>
          ) : (
            <h1 className="type-large-title-emphasized text-primary">{playlist.title}</h1>
          )}
          <p className="type-callout-emphasized text-secondary">
            Local Playlist · {playlist.tracks.length} {playlist.tracks.length === 1 ? 'song' : 'songs'}
            {mins > 0 ? ` · ${mins} min` : ''}
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-2.5 max-md:justify-center">
            <button
              type="button"
              className="liquid-press inline-flex h-10 min-w-[128px] items-center justify-center gap-2 rounded-pill bg-key-bg px-5 type-title-3-emphasized text-white shadow-[0_6px_18px_rgba(0,113,227,0.28)] hover:brightness-105 disabled:opacity-40"
              disabled={playlist.tracks.length === 0}
              onClick={() => playList(playlist.tracks, 0, context)}
            >
              <Play size={16} fill="currentColor" />
              <span>Play</span>
            </button>
            <button
              type="button"
              className={detailButton.circle}
              aria-label="Shuffle"
              title="Shuffle"
              disabled={playlist.tracks.length === 0}
              onClick={() => shuffleList(playlist.tracks, context)}
            >
              <Shuffle size={17} strokeWidth={2.2} />
            </button>
            {currentTrack && !alreadyHasCurrent && (
              <button
                type="button"
                onClick={() => addTracks(playlist.id, [currentTrack])}
                className="liquid-press inline-flex h-9 items-center gap-1.5 rounded-pill border border-divider bg-quinary px-3.5 type-callout-emphasized text-primary hover:bg-quaternary"
              >
                <Plus size={14} className="text-key" />
                <span className="max-w-[180px] truncate">Add “{currentTrack.title}”</span>
              </button>
            )}
            <button
              type="button"
              className={detailButton.circle}
              aria-label="Rename playlist"
              title="Rename playlist"
              onClick={() => {
                setDraftTitle(playlist.title);
                setEditing(true);
              }}
            >
              <Pencil size={15} />
            </button>
            <button
              type="button"
              className={detailButton.circle}
              aria-label="Delete playlist"
              title="Delete playlist"
              onClick={() => {
                deletePlaylist(playlist.id);
                navigate('/playlists');
              }}
            >
              <Trash2 size={15} />
            </button>
          </div>
        </div>
      </div>

      {playlist.tracks.length === 0 ? (
        <EmptyState title="This playlist is empty" detail="Use ⋯ → Add to Playlist on any song to add tracks, then drag the grip icon to reorder." />
      ) : (
        <div className="mx-(--body-gutter)">
          <div className="mb-1.5 grid h-8 grid-cols-[24px_minmax(0,36fr)_minmax(0,25fr)_minmax(0,25fr)_90px] items-center gap-x-2 border-b border-divider px-2 type-callout-emphasized text-secondary max-md:hidden">
            <span />
            <span className="ps-1">Song</span>
            <span>Artist</span>
            <span>Album</span>
            <span className="pe-2 text-right">Time</span>
          </div>
          {playlist.tracks.map((track, at) => (
            <LocalPlaylistRow
              key={`${track.videoId}-${at}`}
              track={track}
              at={at}
              total={playlist.tracks.length}
              playlistId={playlist.id}
              onPlayAt={() => playList(playlist.tracks, at, context)}
              isDragged={drag?.from === at}
              isDropTarget={drag !== null && drag.from !== at && drag.to === at}
              registerRow={registerRow(at)}
              startDrag={(e) => startDrag(at, e, true)}
              style={rowStyle(at)}
            />
          ))}
        </div>
      )}
    </>
  );
}

export default function LocalPlaylistPage() {
  const rawId = useParams().id;
  const playlists = useLocalPlaylists((s) => s.playlists);
  if (!rawId) return <AllLocalPlaylists />;
  const id = decodeURIComponent(rawId);
  const playlist = playlists.find((p) => p.id === id);
  if (!playlist) {
    return (
      <div className="pt-10">
        <EmptyState title="Playlist not found" detail="It may have been deleted." />
      </div>
    );
  }
  return <PlaylistBody playlist={playlist} />;
}
