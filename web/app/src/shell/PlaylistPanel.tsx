import {
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  GripVertical,
  ListMusic,
  MoreHorizontal,
  Pencil,
  Play,
  Plus,
  Shuffle,
  Trash2,
  X,
} from 'lucide-react';
import { useCallback, useState, type FormEvent } from 'react';
import { Menu, MenuItem, MenuSeparator } from '@/components/Menu';
import { Artwork } from '@/components/music/Artwork';
import { formatDuration } from '@/components/music/links';
import { playList, shuffleList } from '@/components/music/play';
import { useDragReorder } from '@/components/useDragReorder';
import type { Track } from '@/data/music/types';
import { usePlayer } from '@/state/player';
import { useLocalPlaylists, type LocalPlaylist } from '@/state/playlists';

/** 2×2 collage or single cover for a playlist thumbnail. */
export function PlaylistThumb({ tracks, size = 44 }: { tracks: Track[]; size?: number }) {
  const arts = [...new Set(tracks.map((t) => t.thumbnail).filter((u): u is string => !!u))].slice(0, 4);
  if (arts.length >= 4) {
    const cell = Math.floor(size / 2);
    return (
      <div
        className="grid shrink-0 grid-cols-2 grid-rows-2 overflow-hidden rounded-[7px] bg-joe"
        style={{ width: size, height: size }}
      >
        {arts.map((src, i) => (
          <img key={i} src={src} alt="" referrerPolicy="no-referrer" width={cell} height={cell} className="size-full object-cover" />
        ))}
      </div>
    );
  }
  if (arts.length >= 1) {
    const radius = size >= 120 ? '16px' : '7px';
    return (
      <div className="relative shrink-0 overflow-hidden" style={{ width: size, height: size, maxWidth: '100%', maxHeight: '100%', borderRadius: radius }}>
        <Artwork src={arts[0]!} displayWidth={size} radius={radius} />
      </div>
    );
  }
  return (
    <div
      className="grid shrink-0 place-items-center rounded-[7px] bg-quinary text-secondary"
      style={{ width: size, height: size }}
    >
      <ListMusic size={Math.round(size * 0.45)} strokeWidth={1.8} />
    </div>
  );
}

function PlaylistRow({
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
  const playing = usePlayer((s) => s.nowPlaying?.videoId === track.videoId && (s.status === 'playing' || s.status === 'buffering'));
  const { playNext, addToQueue } = usePlayer.getState();
  const removeTrack = useLocalPlaylists((s) => s.removeTrackFromPlaylist);
  const moveTrack = useLocalPlaylists((s) => s.moveTrackInPlaylist);
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const close = useCallback(() => setAnchor(null), []);

  return (
    <li
      ref={registerRow}
      style={style}
      data-dragging={isDragged || undefined}
      data-drop-target={isDropTarget || undefined}
      data-current={current || undefined}
      className="group/row relative grid h-[56px] grid-cols-[18px_40px_minmax(0,1fr)_40px] items-center gap-x-2.5 rounded-[10px] px-2 transition-colors hover:bg-quinary data-current:bg-[color-mix(in_srgb,var(--keyColor)_10%,transparent)] data-dragging:bg-thick-material data-dragging:shadow-[0_12px_32px_rgba(0,0,0,0.28),0_0_0_1px_var(--keyColor)] data-drop-target:ring-1 data-drop-target:ring-key/40"
      onDoubleClick={onPlayAt}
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
        className="grid h-8 w-[18px] cursor-grab touch-none place-items-center rounded-[5px] text-tertiary opacity-55 transition-opacity group-hover/row:opacity-100 hover:bg-quinary hover:text-primary active:cursor-grabbing"
      >
        <GripVertical size={14} />
      </button>

      <div className="relative size-10">
        <Artwork src={track.thumbnail} displayWidth={40} radius="var(--radius-artwork-small)" />
        {current && playing && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex items-center justify-center gap-[2px] rounded-artwork-sm bg-black/45 group-hover/row:hidden"
          >
            <span className="eq-bar h-3 w-[2.5px] rounded-full bg-white" />
            <span className="eq-bar eq-bar-2 h-3.5 w-[2.5px] rounded-full bg-white" />
            <span className="eq-bar eq-bar-3 h-2.5 w-[2.5px] rounded-full bg-white" />
          </span>
        )}
        <button
          type="button"
          className="absolute -top-1.5 -left-1.5 hidden size-[22px] place-items-center rounded-full bg-thick-material text-primary shadow-[0_1px_3px_#0004] [backdrop-filter:blur(10px)] group-hover/row:grid"
          aria-label={`Remove ${track.title} from playlist`}
          onClick={(e) => {
            e.stopPropagation();
            removeTrack(playlistId, at);
          }}
        >
          <X size={12} strokeWidth={3} />
        </button>
      </div>

      <button type="button" className="flex min-w-0 flex-col text-start" onClick={onPlayAt}>
        <span className={`truncate type-body ${current ? 'font-medium text-key' : 'text-primary'}`}>{track.title}</span>
        <span className="truncate type-callout text-secondary">{track.artists.map((a) => a.name).join(', ')}</span>
      </button>

      <div className="relative grid items-center justify-items-end">
        <span className="type-callout tabular-nums text-secondary group-hover/row:invisible group-has-[[data-open]]/row:invisible">
          {formatDuration(track.durationSec)}
        </span>
        <button
          type="button"
          className="absolute inset-y-0 right-0 my-auto hidden size-7 place-items-center rounded-full text-key group-hover/row:grid data-open:grid"
          aria-label={`More options for ${track.title}`}
          aria-haspopup="menu"
          data-open={anchor !== null || undefined}
          onClick={(e) => setAnchor(anchor ? null : e.currentTarget)}
        >
          <MoreHorizontal size={16} />
        </button>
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
    </li>
  );
}

function PlaylistDetailView({ playlist, onBack }: { playlist: LocalPlaylist; onBack: () => void }) {
  const nowPlaying = usePlayer((s) => s.nowPlaying);
  const currentEntry = usePlayer((s) => s.queue[s.index]?.track);
  const addTracks = useLocalPlaylists((s) => s.addTracksToPlaylist);
  const renamePlaylist = useLocalPlaylists((s) => s.renamePlaylist);
  const deletePlaylist = useLocalPlaylists((s) => s.deletePlaylist);
  const moveTrack = useLocalPlaylists((s) => s.moveTrackInPlaylist);

  const [editing, setEditing] = useState(false);
  const [draftTitle, setDraftTitle] = useState(playlist.title);
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);
  const closeMenu = useCallback(() => setMenuAnchor(null), []);

  const handleMove = useCallback(
    (from: number, to: number) => moveTrack(playlist.id, from, to),
    [playlist.id, moveTrack],
  );
  const { drag, registerRow, startDrag, rowStyle } = useDragReorder({
    count: playlist.tracks.length,
    onMove: handleMove,
  });

  const context = { source: { title: playlist.title, type: 'playlist' as const, id: `local:${playlist.id}` } };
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

  const commitRename = (e: FormEvent) => {
    e.preventDefault();
    if (draftTitle.trim()) renamePlaylist(playlist.id, draftTitle.trim());
    setEditing(false);
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col animate-fade-in">
      <div className="flex items-center gap-1.5 px-4 pt-5 pb-2">
        <button
          type="button"
          onClick={onBack}
          aria-label="All playlists"
          className="liquid-press grid size-7 place-items-center rounded-[7px] text-secondary hover:bg-quinary hover:text-primary"
        >
          <ChevronLeft size={17} />
        </button>

        {editing ? (
          <form onSubmit={commitRename} className="flex min-w-0 flex-1 items-center gap-1">
            <input
              type="text"
              autoFocus
              value={draftTitle}
              onChange={(e) => setDraftTitle(e.target.value)}
              onBlur={commitRename}
              aria-label="Playlist title"
              className="min-w-0 flex-1 rounded-[7px] border border-key bg-quinary px-2 py-1 type-title-3-emphasized text-primary"
            />
          </form>
        ) : (
          <h3 className="min-w-0 flex-1 truncate type-title-3-emphasized text-primary">{playlist.title}</h3>
        )}

        <button
          type="button"
          aria-label="Playlist options"
          aria-haspopup="menu"
          onClick={(e) => setMenuAnchor(e.currentTarget)}
          className="liquid-press grid size-7 place-items-center rounded-[7px] text-secondary hover:bg-quinary hover:text-primary"
        >
          <MoreHorizontal size={16} />
        </button>
        {menuAnchor && (
          <Menu anchor={menuAnchor} onClose={closeMenu} label="Playlist options">
            <MenuItem
              icon={<Pencil size={14} />}
              onSelect={() => {
                closeMenu();
                setDraftTitle(playlist.title);
                setEditing(true);
              }}
            >
              Rename
            </MenuItem>
            <MenuSeparator />
            <MenuItem
              destructive
              icon={<Trash2 size={14} />}
              onSelect={() => {
                closeMenu();
                deletePlaylist(playlist.id);
                onBack();
              }}
            >
              Delete Playlist
            </MenuItem>
          </Menu>
        )}
      </div>

      <div className="flex items-center gap-2 px-5 pb-3">
        <button
          type="button"
          disabled={playlist.tracks.length === 0}
          onClick={() => playList(playlist.tracks, 0, context)}
          className="liquid-press inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-pill bg-key-bg px-3 type-callout-emphasized text-white disabled:opacity-40"
        >
          <Play size={14} fill="currentColor" />
          <span>Play</span>
        </button>
        <button
          type="button"
          disabled={playlist.tracks.length === 0}
          onClick={() => shuffleList(playlist.tracks, context)}
          className="liquid-press inline-flex h-8 items-center justify-center gap-1.5 rounded-pill border border-divider bg-quinary px-3 type-callout-emphasized text-primary hover:bg-quaternary disabled:opacity-40"
        >
          <Shuffle size={14} />
          <span>Shuffle</span>
        </button>
      </div>

      {currentTrack && (
        <div className="px-4 pb-2.5">
          <button
            type="button"
            disabled={alreadyHasCurrent}
            onClick={() => addTracks(playlist.id, [currentTrack])}
            className="liquid-press flex w-full items-center gap-2 rounded-[10px] border border-dashed border-vibrant-divider px-3 py-2 text-left type-callout text-secondary transition-colors hover:border-key hover:bg-quinary hover:text-primary disabled:opacity-55"
          >
            <Plus size={14} className="shrink-0 text-key" />
            <span className="min-w-0 flex-1 truncate">
              {alreadyHasCurrent ? `“${currentTrack.title}” is in this playlist` : `Add “${currentTrack.title}”`}
            </span>
          </button>
        </div>
      )}

      {playlist.tracks.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 px-6 pb-20 text-center type-callout text-secondary">
          <p className="type-callout-emphasized text-primary">Playlist is empty</p>
          <p>Use the ⋯ menu on any song to add tracks here, then drag to reorder.</p>
        </div>
      ) : (
        <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-[120px] [scrollbar-width:thin]">
          <p className="px-3 pb-1.5 type-caption-2 uppercase tracking-wider text-tertiary">
            {playlist.tracks.length} {playlist.tracks.length === 1 ? 'song' : 'songs'} · Drag grip to reorder
          </p>
          <ol className="flex flex-col">
            {playlist.tracks.map((track, at) => (
              <PlaylistRow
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
          </ol>
        </div>
      )}
    </div>
  );
}

/** Intuitive Playlists glass side panel: browse, create, add songs, and drag-reorder tracks. */
export function PlaylistPanel() {
  const playlists = useLocalPlaylists((s) => s.playlists);
  const activeId = useLocalPlaylists((s) => s.activePlaylistId);
  const setActiveId = useLocalPlaylists((s) => s.setActivePlaylistId);
  const createPlaylist = useLocalPlaylists((s) => s.createPlaylist);
  const queue = usePlayer((s) => s.queue);

  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState('');

  const active = playlists.find((p) => p.id === activeId) ?? null;

  if (active) {
    return <PlaylistDetailView playlist={active} onBack={() => setActiveId(null)} />;
  }

  const handleCreate = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    createPlaylist(title.trim());
    setTitle('');
    setCreating(false);
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center gap-2 px-5 pt-[23px] pb-3">
        <h3 className="flex-1 type-title-2-emphasized">Playlists</h3>
        <button
          type="button"
          onClick={() => setCreating((v) => !v)}
          className="liquid-press inline-flex h-7 items-center gap-1 rounded-pill bg-key-bg px-2.5 type-callout-emphasized text-white"
        >
          <Plus size={14} strokeWidth={2.5} />
          <span>New</span>
        </button>
      </div>

      {creating && (
        <form onSubmit={handleCreate} className="mx-4 mb-3 rounded-[12px] border border-divider bg-quinary p-2.5 animate-fade-in">
          <input
            type="text"
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Name your playlist…"
            aria-label="Playlist name"
            className="w-full rounded-[8px] border border-divider bg-page px-2.5 py-1.5 type-body text-primary placeholder:text-tertiary focus:border-key"
          />
          <div className="mt-2 flex justify-end gap-1.5">
            <button
              type="button"
              onClick={() => setCreating(false)}
              className="rounded-[7px] px-2.5 py-1 type-callout text-secondary hover:bg-quaternary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!title.trim()}
              className="rounded-[7px] bg-key-bg px-3 py-1 type-callout-emphasized text-white disabled:opacity-40"
            >
              Create
            </button>
          </div>
        </form>
      )}

      {playlists.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 pb-20 text-center type-callout text-secondary">
          <div className="grid size-12 place-items-center rounded-[14px] bg-quinary text-key">
            <ListMusic size={22} />
          </div>
          <p className="type-callout-emphasized text-primary">No playlists yet</p>
          <p>Create playlists right here — works offline and without any browser extension.</p>
          <div className="mt-1 flex flex-col gap-2">
            <button
              type="button"
              onClick={() => setCreating(true)}
              className="liquid-press inline-flex h-8 items-center justify-center gap-1.5 rounded-pill bg-key-bg px-4 type-callout-emphasized text-white"
            >
              <Plus size={14} />
              <span>Create Playlist</span>
            </button>
            {queue.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  createPlaylist(
                    queue[0]?.source?.title ? `${queue[0].source.title} Mix` : 'Saved Queue',
                    queue.map((e) => e.track),
                  )
                }
                className="liquid-press inline-flex h-8 items-center justify-center rounded-pill border border-divider bg-quinary px-4 type-callout-emphasized text-primary hover:bg-quaternary"
              >
                Save Current Queue ({queue.length})
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-[120px] [scrollbar-width:thin]">
          <ul className="flex flex-col gap-1">
            {playlists.map((pl) => {
              const totalSec = pl.tracks.reduce((acc, t) => acc + (t.durationSec ?? 0), 0);
              const mins = Math.round(totalSec / 60);
              return (
                <li
                  key={pl.id}
                  className="group/pl flex items-center gap-3 rounded-[10px] p-2 transition-colors hover:bg-quinary"
                >
                  <button
                    type="button"
                    onClick={() => setActiveId(pl.id)}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                  >
                    <PlaylistThumb tracks={pl.tracks} size={46} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate type-body-emphasized text-primary">{pl.title}</p>
                      <p className="truncate type-callout text-secondary">
                        {pl.tracks.length} {pl.tracks.length === 1 ? 'song' : 'songs'}
                        {mins > 0 ? ` · ${mins} min` : ''}
                      </p>
                    </div>
                  </button>
                  {pl.tracks.length > 0 && (
                    <button
                      type="button"
                      aria-label={`Play ${pl.title}`}
                      onClick={() =>
                        playList(pl.tracks, 0, {
                          source: { title: pl.title, type: 'playlist', id: `local:${pl.id}` },
                        })
                      }
                      className="liquid-press grid size-8 shrink-0 place-items-center rounded-full bg-key-bg text-white opacity-0 transition-opacity group-hover/pl:opacity-100 focus-visible:opacity-100"
                    >
                      <Play size={14} fill="currentColor" className="translate-x-[1px]" />
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
