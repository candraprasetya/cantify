import { Check, ChevronLeft, ChevronRight, ListEnd, ListMusic, ListPlus, ListStart, MoreHorizontal, Plus, Star } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Menu, MenuHeader, MenuItem, MenuSeparator, type MenuPlacement } from '@/components/Menu';
import {
  useAddToPlaylist,
  useLikeStatus,
  usePlaylistOptions,
  useSetLiked,
  useSignedIn,
} from '@/data/music/queries';
import type { Track } from '@/data/music/types';
import { usePlayer } from '@/state/player';
import { useLocalPlaylists } from '@/state/playlists';
import { useUi } from '@/state/ui';

function PlaylistChoices({ track, onDone, onBack }: { track: Track; onDone: () => void; onBack: () => void }) {
  const signedIn = useSignedIn();
  const options = usePlaylistOptions(track.videoId, signedIn);
  const addRemote = useAddToPlaylist();

  const localPlaylists = useLocalPlaylists((s) => s.playlists);
  const addLocal = useLocalPlaylists((s) => s.addTracksToPlaylist);
  const createLocal = useLocalPlaylists((s) => s.createPlaylist);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    createLocal(newName.trim(), [track]);
    onDone();
  };

  return (
    <>
      <MenuItem icon={<ChevronLeft size={14} />} onSelect={onBack}>
        Back
      </MenuItem>
      <MenuSeparator />
      <MenuHeader>Add to Playlist</MenuHeader>

      {creating ? (
        <form onSubmit={handleCreate} className="px-2 py-1.5" onClick={(e) => e.stopPropagation()}>
          <input
            type="text"
            autoFocus
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => e.stopPropagation()}
            placeholder="Playlist name…"
            aria-label="New playlist name"
            className="w-full rounded-[7px] border border-divider bg-quinary px-2.5 py-1.5 text-[12px] text-primary placeholder:text-tertiary focus:border-key"
          />
          <div className="mt-1.5 flex justify-end gap-1.5">
            <button
              type="button"
              onClick={() => setCreating(false)}
              className="rounded-[6px] px-2 py-1 text-[11px] text-secondary hover:bg-quinary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!newName.trim()}
              className="rounded-[6px] bg-key-bg px-2.5 py-1 text-[11px] font-medium text-white disabled:opacity-40"
            >
              Create & Add
            </button>
          </div>
        </form>
      ) : (
        <MenuItem
          icon={<Plus size={14} className="text-key" />}
          onSelect={() => setCreating(true)}
        >
          New Playlist…
        </MenuItem>
      )}

      {localPlaylists.length > 0 && <MenuSeparator />}
      {localPlaylists.map((pl) => {
        const hasTrack = pl.tracks.some((t) => t.videoId === track.videoId);
        return (
          <MenuItem
            key={pl.id}
            icon={<ListMusic size={14} className={hasTrack ? 'text-key' : 'text-secondary'} />}
            trailing={hasTrack ? <Check size={13} className="text-key" /> : <span className="text-[11px] text-tertiary">{pl.tracks.length}</span>}
            onSelect={() => {
              addLocal(pl.id, [track]);
              onDone();
            }}
          >
            {pl.title}
          </MenuItem>
        );
      })}

      {signedIn && (
        <>
          <MenuSeparator />
          <MenuHeader>YouTube Music</MenuHeader>
          {options.isPending && (
            <MenuItem disabled onSelect={() => {}}>
              Loading…
            </MenuItem>
          )}
          {options.isError && (
            <MenuItem disabled onSelect={() => {}}>
              Couldn’t load your playlists
            </MenuItem>
          )}
          {options.data?.length === 0 && (
            <MenuItem disabled onSelect={() => {}}>
              No playlists yet
            </MenuItem>
          )}
          {options.data?.map((option) => (
            <MenuItem
              key={option.playlistId}
              onSelect={() => {
                addRemote.mutate({ playlistId: option.playlistId, videoId: track.videoId });
                onDone();
              }}
            >
              {option.title}
            </MenuItem>
          ))}
        </>
      )}

      <MenuSeparator />
      <MenuItem
        icon={<ListMusic size={14} />}
        onSelect={() => {
          onDone();
          const ui = useUi.getState();
          if (ui.sidePanel !== 'playlists') ui.toggleSidePanel('playlists');
        }}
      >
        Open Playlist Panel
      </MenuItem>
    </>
  );
}

/** Favorite: the YouTube account's action, signed in only. */
function AccountItems({ track, onClose }: { track: Track; onClose: () => void }) {
  const status = useLikeStatus(track.videoId);
  const setLiked = useSetLiked();
  const liked = status.data === 'LIKE';
  return (
    <>
      <MenuSeparator />
      <MenuItem
        icon={<Star size={15} fill={liked ? 'currentColor' : 'none'} />}
        disabled={status.isPending}
        onSelect={() => {
          setLiked.mutate({ videoId: track.videoId, liked: !liked });
          onClose();
        }}
      >
        {liked ? 'Unfavorite' : 'Favorite'}
      </MenuItem>
    </>
  );
}

function TrackMenuItems({ track, onClose }: { track: Track; onClose: () => void }) {
  const [view, setView] = useState<'main' | 'playlists'>('main');
  const signedIn = useSignedIn();
  if (view === 'playlists') {
    return <PlaylistChoices track={track} onDone={onClose} onBack={() => setView('main')} />;
  }
  const { playNext, addToQueue } = usePlayer.getState();
  return (
    <>
      <MenuItem icon={<ListStart size={15} />} onSelect={() => (onClose(), playNext([track]))}>
        Play Next
      </MenuItem>
      <MenuItem icon={<ListEnd size={15} />} onSelect={() => (onClose(), addToQueue([track]))}>
        Add to Queue
      </MenuItem>
      <MenuSeparator />
      <MenuItem icon={<ListPlus size={15} />} trailing={<ChevronRight size={14} />} onSelect={() => setView('playlists')}>
        Add to Playlist
      </MenuItem>
      {signedIn && <AccountItems track={track} onClose={onClose} />}
    </>
  );
}

/**
 * The ⋯ button at the end of a track row (report §14): Play Next, Add to
 * Queue, and Add to Playlist for everyone; Favorite when signed in.
 */
export function TrackMenu({
  track,
  className,
  placement,
  onOpenChange,
}: {
  track: Track;
  className?: string;
  /** Where the menu opens from the button; the player's sit at the bottom of the window. */
  placement?: MenuPlacement;
  /** Told when the menu opens and closes; most mounts don't need to know. */
  onOpenChange?: (open: boolean) => void;
}) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const close = useCallback(() => setAnchor(null), []);
  useEffect(() => {
    onOpenChange?.(anchor !== null);
  }, [anchor, onOpenChange]);
  return (
    <>
      <button
        className={className}
        aria-label={`More options for ${track.title}`}
        aria-haspopup="menu"
        aria-expanded={anchor !== null}
        data-open={anchor !== null || undefined}
        onClick={(event) => {
          event.stopPropagation();
          setAnchor(anchor ? null : event.currentTarget);
        }}
        onDoubleClick={(event) => event.stopPropagation()}
      >
        <MoreHorizontal size={18} strokeWidth={2} />
      </button>
      {anchor && (
        <Menu anchor={anchor} placement={placement} onClose={close} label={track.title}>
          <TrackMenuItems track={track} onClose={close} />
        </Menu>
      )}
    </>
  );
}
