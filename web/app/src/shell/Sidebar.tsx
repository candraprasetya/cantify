import { ListMusic, Moon, PanelLeftClose, PanelLeftOpen, Plus, Settings, Smartphone, Sun, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { MdOutlineExtension } from 'react-icons/md';
import { PrefetchLink, PrefetchNavLink } from '@/components/PrefetchLink';
import { LogoMark } from '@/components/icons/LogoMark';
import {
  AlbumsIcon,
  AllPlaylistsIcon,
  ArtistsIcon,
  HomeIcon,
  MadeForYouIcon,
  NewIcon,
  RecentlyAddedIcon,
  SearchIcon,
  SongsIcon,
  type NavIconProps,
} from '@/components/icons/NavIcons';
import { hrefFor } from '@/components/music/links';
import { config } from '@/config';
import { LIBRARY_SECTIONS, type LibrarySection } from '@/data/music/library';
import { useLibraryPlaylists, useSignedIn } from '@/data/music/queries';
import { useSpotifyPlaylists } from '@/data/spotify/queries';
import { useExtensionUpdate } from '@/extension/useExtensionUpdate';
import { useSpotifySignedIn } from '@/extension/useSpotifyAuth';
import { useLocalPlaylists } from '@/state/playlists';
import { useUi } from '@/state/ui';
import { usePwaInstall } from '@/lib/usePwaInstall';
import { AccountButton } from './AccountButton';
import { InstallPwaModal } from './InstallPwaModal';

interface NavItem {
  to: string;
  label: string;
  Icon: (props: NavIconProps) => React.ReactNode;
}

const PRIMARY: NavItem[] = [
  { to: '/search', label: 'Search', Icon: SearchIcon },
  { to: '/home', label: 'Home', Icon: HomeIcon },
  { to: '/new', label: 'New', Icon: NewIcon },
];

const LIBRARY_ICONS: Record<Exclude<LibrarySection, 'playlists'>, NavItem['Icon']> = {
  recent: RecentlyAddedIcon,
  artists: ArtistsIcon,
  albums: AlbumsIcon,
  songs: SongsIcon,
  'made-for-you': MadeForYouIcon,
};

const LIBRARY: NavItem[] = (Object.keys(LIBRARY_ICONS) as (keyof typeof LIBRARY_ICONS)[]).map((section) => ({
  to: `/library/${section}`,
  label: LIBRARY_SECTIONS[section].title,
  Icon: LIBRARY_ICONS[section],
}));

const item =
  'group flex h-9 items-center gap-2.5 mb-0.5 px-3 py-1 rounded-pill type-body-reduced text-primary transition-colors hover:bg-quinary aria-[current=page]:bg-nav-selected aria-[current=page]:font-medium';
const icon = 'inline-grid size-5 flex-none place-items-center text-secondary transition-colors group-hover:text-primary group-aria-[current=page]:text-key';
const navLabel = 'min-w-0 truncate';
const sectionHeader = 'mt-5 px-2.5 py-1 type-callout-emphasized text-secondary';
const list = 'flex flex-col';

function NavList({ items, onNavigate }: { items: NavItem[]; onNavigate: () => void }) {
  return (
    <ul className={list}>
      {items.map(({ to, label, Icon }) => (
        <li key={to}>
          <PrefetchNavLink to={to} className={item} onClick={onNavigate}>
            <Icon size={20} className={icon} />
            <span className={navLabel}>{label}</span>
            {to === '/search' && (
              <kbd className="ml-auto rounded-[5px] border border-divider bg-quinary px-1.5 py-0.5 font-mono text-[10px] leading-none text-tertiary">
                /
              </kbd>
            )}
          </PrefetchNavLink>
        </li>
      ))}
    </ul>
  );
}

/** Local playlists stored in browser — always available without extension or login. */
function LocalPlaylistsNav({ onNavigate }: { onNavigate: () => void }) {
  const playlists = useLocalPlaylists((s) => s.playlists);
  const createPlaylist = useLocalPlaylists((s) => s.createPlaylist);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    createPlaylist(name.trim());
    setName('');
    setCreating(false);
  };

  return (
    <>
      <div className="mt-5 flex items-center justify-between px-2.5 py-1">
        <h2 className="type-callout-emphasized text-secondary">Playlists</h2>
        <button
          type="button"
          aria-label="Create playlist"
          title="New playlist"
          onClick={() => setCreating((v) => !v)}
          className="liquid-press grid size-6 place-items-center rounded-[6px] text-secondary hover:bg-quinary hover:text-primary"
        >
          <Plus size={14} strokeWidth={2.2} />
        </button>
      </div>
      {creating && (
        <form onSubmit={submit} className="mb-1.5 flex gap-1.5 px-1 animate-fade-in">
          <input
            type="text"
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Playlist name…"
            aria-label="New playlist name"
            className="min-w-0 flex-1 rounded-[8px] border border-divider bg-quinary px-2.5 py-1 text-[12px] text-primary focus:border-key"
          />
          <button
            type="submit"
            disabled={!name.trim()}
            className="rounded-[8px] bg-key-bg px-2.5 py-1 text-[11px] font-medium text-white disabled:opacity-40"
          >
            Add
          </button>
        </form>
      )}
      <ul className={list}>
        <li>
          <PrefetchNavLink to="/playlists" className={item} onClick={onNavigate}>
            <AllPlaylistsIcon size={24} className={icon} />
            <span className={navLabel}>All Playlists</span>
            {playlists.length > 0 && (
              <span className="ml-auto text-[11px] text-tertiary tabular-nums">{playlists.length}</span>
            )}
          </PrefetchNavLink>
        </li>
        {playlists.map((pl) => (
          <li key={pl.id}>
            <PrefetchNavLink to={`/playlist/local/${encodeURIComponent(pl.id)}`} className={item} onClick={onNavigate}>
              <span className={icon}>
                <ListMusic size={17} strokeWidth={1.8} />
              </span>
              <span className={navLabel}>{pl.title}</span>
              <span className="ml-auto text-[11px] text-tertiary tabular-nums">{pl.tracks.length}</span>
            </PrefetchNavLink>
          </li>
        ))}
      </ul>
    </>
  );
}

/** Library and YouTube Playlists (report §1), once YouTube requests are made as the user. */
function LibraryNav({ onNavigate }: { onNavigate: () => void }) {
  const playlists = useLibraryPlaylists();
  return (
    <>
      <h2 className={sectionHeader}>Library</h2>
      <NavList items={LIBRARY} onNavigate={onNavigate} />
      {playlists.data && playlists.data.length > 0 && (
        <>
          <h2 className={sectionHeader}>YouTube Playlists</h2>
          <ul className={list}>
            <li>
              <PrefetchNavLink to="/library/playlists" className={item} onClick={onNavigate}>
                <AllPlaylistsIcon size={24} className={icon} />
                <span className={navLabel}>{LIBRARY_SECTIONS.playlists.title}</span>
              </PrefetchNavLink>
            </li>
            {playlists.data.map((playlist) => (
              <li key={playlist.id}>
                <PrefetchNavLink to={hrefFor(playlist) ?? '/library/playlists'} className={item} onClick={onNavigate}>
                  <span className={icon}>
                    <ListMusic size={17} strokeWidth={1.8} />
                  </span>
                  <span className={navLabel}>{playlist.title}</span>
                </PrefetchNavLink>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}

/** Spotify's playlists, once the extension can read them as the user (prompt §7.1). */
function SpotifyNav({ onNavigate }: { onNavigate: () => void }) {
  const playlists = useSpotifyPlaylists();
  return (
    <>
      <h2 className={sectionHeader}>Spotify</h2>
      <ul className={list}>
        <li>
          <PrefetchNavLink to="/spotify" end className={item} onClick={onNavigate}>
            <AllPlaylistsIcon size={24} className={icon} />
            <span className={navLabel}>All Spotify Playlists</span>
          </PrefetchNavLink>
        </li>
        {playlists.data?.map((playlist) => (
          <li key={playlist.id}>
            <PrefetchNavLink to={`/spotify/playlist/${encodeURIComponent(playlist.id)}`} className={item} onClick={onNavigate}>
              <span className={icon}>
                <ListMusic size={17} strokeWidth={1.8} />
              </span>
              <span className={navLabel}>{playlist.name}</span>
            </PrefetchNavLink>
          </li>
        ))}
      </ul>
    </>
  );
}

/** The left floating Liquid Glass sidebar, collapsible on desktop and a blurred drawer on mobile. */
export function Sidebar() {
  const drawerOpen = useUi((s) => s.drawerOpen);
  const setDrawerOpen = useUi((s) => s.setDrawerOpen);
  const sidebarCollapsed = useUi((s) => s.sidebarCollapsed);
  const toggleSidebar = useUi((s) => s.toggleSidebar);
  const update = useExtensionUpdate();
  const signedIn = useSignedIn();
  const spotifySignedIn = useSpotifySignedIn();
  const theme = useUi((s) => s.theme);
  const setTheme = useUi((s) => s.setTheme);
  const isDark = theme === 'dark' || (theme === 'system' && typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches);
  const pwa = usePwaInstall();
  const [installOpen, setInstallOpen] = useState(false);
  const showInstall = !pwa.isStandalone && (pwa.canPrompt || pwa.isIos || pwa.isAndroid);
  const close = () => setDrawerOpen(false);
  const onInstall = async () => {
    close();
    if (pwa.canPrompt) {
      const outcome = await pwa.promptInstall();
      if (outcome !== 'unavailable') return;
    }
    setInstallOpen(true);
  };

  return (
    <>
      {sidebarCollapsed && (
        <button
          type="button"
          onClick={toggleSidebar}
          aria-label="Show sidebar"
          title="Show sidebar"
          className="liquid-glass liquid-press fixed top-3.5 left-4 z-(--z-web-chrome) hidden h-10 items-center gap-2 rounded-pill px-3 text-primary shadow-glass transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:scale-[1.03] active:scale-[0.97] sm:inline-flex"
        >
          <PanelLeftOpen size={17} strokeWidth={1.9} className="text-key" />
          <LogoMark size={20} className="text-key" />
        </button>
      )}
      <nav
        className={`liquid-glass app-intro-sidebar fixed top-3 bottom-3 left-3 z-(--z-web-chrome) flex w-[calc(var(--web-navigation-width)-16px)] flex-col overflow-hidden rounded-[28px] shadow-glass transition-[transform,opacity] duration-[420ms] ease-[cubic-bezier(0.16,1,0.3,1)] max-sm:w-[min(304px,84vw)] max-sm:pb-[env(safe-area-inset-bottom)] ${
          sidebarCollapsed
            ? 'sm:pointer-events-none sm:-translate-x-[calc(100%+24px)] sm:opacity-0'
            : 'sm:translate-x-0 sm:opacity-100'
        } ${
          drawerOpen
            ? 'max-sm:translate-x-0 max-sm:opacity-100'
            : 'max-sm:pointer-events-none max-sm:-translate-x-[calc(100%+24px)] max-sm:opacity-0'
        }`}
        data-open={drawerOpen}
        aria-label="Main"
      >
        <div className="mt-1 flex h-14 shrink-0 items-center justify-between px-4">
          <PrefetchLink to="/home" className="inline-flex items-center gap-2.5 rounded-full py-1 pl-1 focus-visible:outline-2" aria-label="Cantify, Home" onClick={close}>
            <LogoMark size={24} className="text-key" />
            <span className="font-[Montserrat,DM_Sans,sans-serif] text-[19px] leading-[24px] font-medium tracking-[-0.02em] text-primary">Cantify</span>
          </PrefetchLink>
          <button
            type="button"
            onClick={toggleSidebar}
            aria-label="Hide sidebar"
            title="Hide sidebar"
            className="liquid-press hidden size-8 place-items-center rounded-full text-secondary transition-colors hover:bg-quinary hover:text-primary sm:grid"
          >
            <PanelLeftClose size={17} strokeWidth={1.85} />
          </button>
          <button
            type="button"
            onClick={close}
            aria-label="Close menu"
            className="liquid-press grid size-8 place-items-center rounded-full text-secondary transition-colors hover:bg-quinary hover:text-primary sm:hidden"
          >
            <X size={17} strokeWidth={1.9} />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-2.5 [scrollbar-width:none]">
          <NavList items={PRIMARY} onNavigate={close} />
          <LocalPlaylistsNav onNavigate={close} />
          {signedIn && <LibraryNav onNavigate={close} />}
          {spotifySignedIn && <SpotifyNav onNavigate={close} />}
        </div>
        <div className="flex shrink-0 flex-col gap-0.5 border-t border-divider/70 px-2.5 pt-2.5 pb-3">
          <PrefetchNavLink to="/extension" className={item} onClick={close}>
            <span className={icon}>
              <MdOutlineExtension size={18} />
            </span>
            <span className={navLabel}>Cantify Extension</span>
            {update.state === 'available' && (
              <span className="ml-auto rounded-[6px] bg-key-bg px-1.5 py-0.5 type-subhead-emphasized text-white" title={`Version ${update.latest.version} is available`}>
                Update
              </span>
            )}
          </PrefetchNavLink>
          <AccountButton />
          {showInstall && (
            <button type="button" className={item} onClick={onInstall} aria-label="Install Cantify App">
              <span className={icon}>
                <Smartphone size={17} strokeWidth={1.8} />
              </span>
              <span className={navLabel}>Install App</span>
            </button>
          )}
          <button
            type="button"
            className={item}
            onClick={() => setTheme(isDark ? 'light' : 'dark')}
            aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          >
            <span className={icon}>
              {isDark ? <Sun size={17} strokeWidth={1.8} /> : <Moon size={17} strokeWidth={1.8} />}
            </span>
            <span className={navLabel}>{isDark ? 'Light Mode' : 'Dark Mode'}</span>
          </button>
          <PrefetchNavLink to="/settings" className={item} onClick={close}>
            <span className={icon}>
              <Settings size={18} strokeWidth={1.8} />
            </span>
            <span className={navLabel}>Settings</span>
          </PrefetchNavLink>
        </div>
      </nav>
      {drawerOpen && (
        <div
          className="fixed inset-0 z-[calc(var(--z-web-chrome)-1)] hidden bg-black/25 backdrop-blur-[6px] transition-opacity duration-300 max-sm:block"
          onClick={close}
          aria-hidden="true"
        />
      )}
      <InstallPwaModal open={installOpen} onClose={() => setInstallOpen(false)} isIos={pwa.isIos} />
    </>
  );
}
