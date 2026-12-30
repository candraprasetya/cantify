import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, Loader2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { useNavigate } from 'react-router';
import { PauseIcon, PlayIcon } from '@/components/icons/Transport';
import { SkeletonBlock } from '@/components/Skeleton';
import { browseQuery, useExplore, useHome, useYouTubeReady } from '@/data/music/queries';
import type { Category, CategoryGroup, MusicItem, Shelf } from '@/data/music/types';
import { sizedArtwork } from '@/lib/artwork';
import { usePlayer } from '@/state/player';
import { hrefFor } from './links';
import { playTrack, toTrack } from './play';
import { TrackMenu } from './TrackMenu';

function collectItems(shelves: Shelf[] | undefined, max = 24): MusicItem[] {
  if (!shelves?.length) return [];
  const seen = new Set<string>();
  const playable: MusicItem[] = [];
  const other: MusicItem[] = [];
  for (const shelf of shelves) {
    for (const item of shelf.items) {
      if (!item.id || !item.thumbnail || seen.has(item.id)) continue;
      seen.add(item.id);
      if (item.kind === 'song' || item.kind === 'video') {
        playable.push(item);
      } else {
        other.push(item);
      }
    }
  }
  return [...playable, ...other].slice(0, max);
}

function circularOffset(index: number, active: number, total: number): number {
  if (total <= 1) return 0;
  let diff = index - active;
  const half = Math.floor(total / 2);
  if (diff > half) diff -= total;
  if (diff < -half) diff += total;
  return diff;
}

function ArtworkWithShimmer({
  src,
  alt,
  size,
  className,
}: {
  src: string | null;
  alt: string;
  size: number;
  className: string;
}) {
  const [loaded, setLoaded] = useState(false);
  const url = src ? sizedArtwork(src, size) : null;
  return (
    <>
      {!loaded && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden bg-quinary after:absolute after:inset-0 after:transform-[translateX(-100%)] after:animate-shimmer after:bg-[linear-gradient(90deg,transparent_0,rgba(255,255,255,0.28)_50%,transparent_100%)] motion-reduce:after:hidden"
        />
      )}
      {url && (
        <img
          src={url}
          alt={alt}
          referrerPolicy="no-referrer"
          loading="lazy"
          decoding="async"
          draggable={false}
          onLoad={() => setLoaded(true)}
          className={`${className} transition-opacity duration-300 ${loaded ? 'opacity-100' : 'opacity-0'}`}
        />
      )}
    </>
  );
}

function CoverflowHero({ items }: { items: MusicItem[] }) {
  const navigate = useNavigate();
  const [active, setActive] = useState(0);
  const [entered, setEntered] = useState(false);
  const [swipeStartX, setSwipeStartX] = useState<number | null>(null);
  const nowId = usePlayer((s) => s.nowPlaying?.videoId);
  const status = usePlayer((s) => s.status);
  const togglePlay = usePlayer((s) => s.togglePlay);

  useEffect(() => {
    const id = requestAnimationFrame(() => setEntered(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const visible = useMemo(() => items.slice(0, 9), [items]);
  const safeActive = visible.length ? active % visible.length : 0;

  if (!visible.length) return null;

  const step = (delta: number) => {
    setActive((prev) => (prev + delta + visible.length) % visible.length);
  };

  const centerItem = visible[safeActive];
  const centerThumb = centerItem?.thumbnail ? sizedArtwork(centerItem.thumbnail, 300) : null;

  return (
    <section
      aria-label="Featured Discovery"
      onPointerDown={(e) => setSwipeStartX(e.clientX)}
      onPointerUp={(e) => {
        if (swipeStartX === null) return;
        const dx = e.clientX - swipeStartX;
        setSwipeStartX(null);
        if (Math.abs(dx) > 42) step(dx < 0 ? 1 : -1);
      }}
      onPointerCancel={() => setSwipeStartX(null)}
      className="relative mx-auto mt-2 mb-4 h-[396px] w-full max-w-[1140px] touch-pan-y select-none overflow-x-clip px-16 pt-4 pb-14 max-sm:h-[304px] max-sm:px-11 max-sm:pt-2 max-sm:pb-10"
    >
      {/* Subtle ambient glow behind the active cover */}
      {centerThumb && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 -z-1 size-[260px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-cover bg-center opacity-25 blur-[56px] saturate-150 transition-all duration-700 max-sm:size-[180px]"
          style={{ backgroundImage: `url(${centerThumb})` }}
        />
      )}

      <div className="parallax-art relative flex h-full w-full items-center justify-center">
        {visible.map((item, idx) => {
          const offset = circularOffset(idx, safeActive, visible.length);
          const abs = Math.abs(offset);
          if (abs > 2 && visible.length > 5) return null;

          const playable = item.kind === 'song' || item.kind === 'video';
          const isCurrent = playable && nowId === item.id;
          const isLoading = isCurrent && (status === 'loading' || status === 'buffering');
          const isPlaying = isCurrent && status === 'playing';
          const isCenter = offset === 0;

          const scale = !entered ? (isCenter ? 0.94 : 0.76) : isCenter ? 1 : abs === 1 ? 0.84 : 0.68;
          const translateX = !entered ? offset * 18 : offset * 52;
          const zIndex = 30 - abs * 10;
          const brightness = isCenter ? 1 : abs === 1 ? 0.8 : 0.6;
          const opacity = !entered ? 0 : abs > 2 ? 0 : isCenter ? 1 : abs === 1 ? 0.94 : 0.74;

          const style: CSSProperties = {
            transform: `translateX(${translateX}%) scale(${scale})`,
            zIndex,
            opacity,
            filter: `brightness(${brightness})`,
            transitionDelay: !entered ? `${abs * 45}ms` : '0ms',
            transition:
              'transform 560ms cubic-bezier(0.16, 1, 0.3, 1), opacity 460ms ease-out, filter 400ms ease, box-shadow 400ms ease',
          };

          const artistText = item.artists.map((a) => a.name).join(', ') || item.subtitle;

          const handleCardClick = () => {
            if (!isCenter) {
              setActive(idx);
              return;
            }
            if (playable) {
              if (isCurrent) togglePlay();
              else playTrack(item);
              return;
            }
            const href = hrefFor(item);
            if (href) navigate(href);
          };

          return (
            <div
              key={item.id}
              style={style}
              onClick={handleCardClick}
              role="button"
              tabIndex={isCenter ? 0 : -1}
              aria-label={isCenter ? `${item.title} — ${artistText}` : `Focus ${item.title}`}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleCardClick();
                } else if (e.key === 'ArrowRight') {
                  e.preventDefault();
                  step(1);
                } else if (e.key === 'ArrowLeft') {
                  e.preventDefault();
                  step(-1);
                }
              }}
              className={`group/hero absolute aspect-square w-[308px] cursor-pointer overflow-hidden rounded-[28px] border border-white/15 bg-quinary max-sm:w-[216px] max-sm:rounded-[22px] ${
                abs === 2 ? 'max-sm:pointer-events-none max-sm:opacity-0!' : ''
              } ${
                isCenter
                  ? 'shadow-[0_24px_52px_rgba(0,0,0,0.24)] ring-1 ring-white/25'
                  : 'shadow-[0_14px_32px_rgba(0,0,0,0.16)]'
              }`}
            >
              <ArtworkWithShimmer
                src={item.thumbnail}
                alt={item.title}
                size={640}
                className="size-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/hero:scale-[1.04]"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent"
              />
              {isCenter && (
                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-5 max-sm:p-3.5">
                  <div className="min-w-0 flex-1 text-left">
                    <p className="truncate font-display text-[20px] leading-tight font-medium tracking-[-0.015em] text-white max-sm:text-[15px]">
                      {item.title}
                    </p>
                    {artistText && (
                      <p className="mt-0.5 truncate text-[13px] text-white/80 max-sm:text-[12px]">{artistText}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    aria-label={isPlaying ? `Pause ${item.title}` : `Play ${item.title}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleCardClick();
                    }}
                    className="grid size-12 shrink-0 place-items-center rounded-full border border-white/35 bg-white/20 text-white backdrop-blur-md transition-all duration-200 hover:scale-105 hover:border-key-bg hover:bg-key-bg active:scale-95 max-sm:size-10"
                  >
                    {isLoading ? (
                      <Loader2 size={20} strokeWidth={2.4} className="animate-spin" />
                    ) : isPlaying ? (
                      <PauseIcon size={20} />
                    ) : (
                      <PlayIcon size={20} className="translate-x-[1px]" />
                    )}
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {visible.length > 1 && (
        <>
          <button
            type="button"
            aria-label="Previous featured item"
            onClick={() => step(-1)}
            className="absolute top-[calc(50%-18px)] left-3 z-40 grid size-10 -translate-y-1/2 place-items-center rounded-full border border-quaternary bg-header-material text-primary shadow-[0_4px_14px_rgba(0,0,0,0.1)] backdrop-blur-md transition-transform hover:scale-105 active:scale-95 max-sm:top-[calc(50%-12px)] max-sm:left-2 max-sm:size-9"
          >
            <ChevronLeft size={18} />
          </button>
          <button
            type="button"
            aria-label="Next featured item"
            onClick={() => step(1)}
            className="absolute top-[calc(50%-18px)] right-3 z-40 grid size-10 -translate-y-1/2 place-items-center rounded-full border border-quaternary bg-header-material text-primary shadow-[0_4px_14px_rgba(0,0,0,0.1)] backdrop-blur-md transition-transform hover:scale-105 active:scale-95 max-sm:top-[calc(50%-12px)] max-sm:right-2 max-sm:size-9"
          >
            <ChevronRight size={18} />
          </button>
        </>
      )}
    </section>
  );
}

function SongCard({ item, index }: { item: MusicItem; index: number }) {
  const navigate = useNavigate();
  const playable = item.kind === 'song' || item.kind === 'video';
  const current = usePlayer((s) => playable && s.nowPlaying?.videoId === item.id);
  const loading = usePlayer((s) => current && (s.status === 'loading' || s.status === 'buffering'));
  const playing = usePlayer((s) => current && s.status === 'playing');
  const togglePlay = usePlayer((s) => s.togglePlay);
  const artistText = item.artists.map((a) => a.name).join(', ') || item.subtitle;

  const onAction = () => {
    if (playable) {
      if (current) togglePlay();
      else playTrack(item);
      return;
    }
    const href = hrefFor(item);
    if (href) navigate(href);
  };

  const thumbUrl = item.thumbnail ? sizedArtwork(item.thumbnail, 360) : null;

  return (
    <div
      style={{ animationDelay: `${Math.min(index * 45, 360)}ms` }}
      className="group/card relative w-[188px] shrink-0 animate-[hero-rise_0.5s_cubic-bezier(0.16,1,0.3,1)_both] max-sm:w-[156px]"
    >
      {thumbUrl && (
        <img
          src={thumbUrl}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          decoding="async"
          draggable={false}
          className="pointer-events-none absolute inset-x-2 -bottom-2 -z-1 h-[82%] w-[calc(100%-16px)] rounded-[24px] object-cover opacity-45 blur-xl saturate-150 transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/card:translate-y-1.5 group-hover/card:scale-105 group-hover/card:opacity-75"
        />
      )}
      <button
        type="button"
        onClick={onAction}
        aria-label={playing ? `Pause ${item.title}` : `Play ${item.title}`}
        className={`relative block aspect-[4/4.5] w-full overflow-hidden rounded-[24px] border bg-quinary text-left shadow-[0_10px_26px_rgba(0,0,0,0.14)] transition-[transform,box-shadow,border-color] duration-400 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/card:-translate-y-1.5 group-hover/card:shadow-[0_18px_38px_rgba(0,0,0,0.22)] active:scale-[0.97] max-sm:rounded-[20px] ${
          current ? 'border-key/70 ring-2 ring-key/35' : 'border-white/20'
        }`}
      >
        <ArtworkWithShimmer
          src={item.thumbnail}
          alt={item.title}
          size={360}
          className="size-full object-cover transition-transform duration-600 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/card:scale-[1.07]"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/28 to-transparent"
        />
        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-3.5 max-sm:p-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-[14px] leading-tight font-medium text-white max-sm:text-[13px]">{item.title}</p>
            {artistText && <p className="mt-0.5 truncate text-[12px] text-white/75 max-sm:text-[11px]">{artistText}</p>}
          </div>
          {playable && (
            <span
              aria-hidden="true"
              className={`grid size-9 shrink-0 place-items-center rounded-full border backdrop-blur-md transition-all duration-250 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                current
                  ? 'scale-100 border-key-bg bg-key-bg text-white opacity-100 shadow-md'
                  : 'scale-90 border-white/30 bg-white/20 text-white opacity-0 group-hover/card:scale-100 group-hover/card:border-key-bg group-hover/card:bg-key-bg group-hover/card:opacity-100 max-sm:scale-100 max-sm:opacity-100'
              }`}
            >
              {loading ? (
                <Loader2 size={16} strokeWidth={2.4} className="animate-spin" />
              ) : playing ? (
                <PauseIcon size={16} />
              ) : (
                <PlayIcon size={16} className="translate-x-[1px]" />
              )}
            </span>
          )}
        </div>
      </button>
      {playable && (
        <TrackMenu
          track={toTrack(item)}
          className="absolute top-2.5 right-2.5 z-3 grid size-7 place-items-center rounded-full bg-black/45 text-white opacity-0 backdrop-blur-md transition-opacity duration-150 group-hover/card:opacity-100 focus-visible:opacity-100 data-open:opacity-100 max-sm:opacity-85"
        />
      )}
    </div>
  );
}

function ScrollArrows({
  onPrev,
  onNext,
  label,
}: {
  onPrev: () => void;
  onNext: () => void;
  label: string;
}) {
  return (
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        aria-label={`Scroll ${label} left`}
        onClick={onPrev}
        className="grid size-7 place-items-center rounded-full border border-quaternary bg-quinary/80 text-secondary transition-colors hover:bg-quaternary hover:text-primary"
      >
        <ChevronLeft size={16} />
      </button>
      <button
        type="button"
        aria-label={`Scroll ${label} right`}
        onClick={onNext}
        className="grid size-7 place-items-center rounded-full border border-quaternary bg-quinary/80 text-secondary transition-colors hover:bg-quaternary hover:text-primary"
      >
        <ChevronRight size={16} />
      </button>
    </div>
  );
}

export function DiscoverSkeleton() {
  return (
    <div className="pb-10" aria-busy="true">
      <div className="mx-auto mt-3 mb-7 flex h-[332px] max-w-[980px] items-center justify-center gap-4 overflow-hidden px-(--body-gutter) max-sm:h-[264px]">
        <SkeletonBlock width={210} height={210} radius="24px" className="hidden opacity-60 md:block" />
        <SkeletonBlock width={312} height={312} radius="28px" className="max-sm:h-[238px] max-sm:w-[238px]" />
        <SkeletonBlock width={210} height={210} radius="24px" className="hidden opacity-60 md:block" />
      </div>
      <div className="mx-(--body-gutter) mb-6 flex gap-2.5 overflow-hidden">
        {Array.from({ length: 8 }, (_, i) => (
          <SkeletonBlock key={i} width={92} height={36} radius="999px" />
        ))}
      </div>
      <div className="mx-(--body-gutter) flex gap-4 overflow-hidden">
        {Array.from({ length: 6 }, (_, i) => (
          <SkeletonBlock key={i} width={184} height={238} radius="24px" />
        ))}
      </div>
    </div>
  );
}

export function DiscoverBrowse({ groups }: { groups: CategoryGroup[] }) {
  const { ready } = useYouTubeReady();
  const home = useHome();
  const explore = useExplore();
  const [selectedTitle, setSelectedTitle] = useState<string>('All');
  const pillRailRef = useRef<HTMLDivElement | null>(null);
  const songsRailRef = useRef<HTMLDivElement | null>(null);

  const allCategories = useMemo(() => {
    const seen = new Set<string>();
    const list: Category[] = [];
    for (const group of groups) {
      for (const cat of group.categories) {
        if (!seen.has(cat.title)) {
          seen.add(cat.title);
          list.push(cat);
        }
      }
    }
    return list;
  }, [groups]);

  const activeCategory = useMemo(
    () => (selectedTitle === 'All' ? null : (allCategories.find((c) => c.title === selectedTitle) ?? null)),
    [allCategories, selectedTitle],
  );

  const categoryBrowse = useQuery({
    ...browseQuery(activeCategory?.link ?? { browseId: '', params: null }),
    enabled: ready && !!activeCategory,
  });

  const baseShelves = useMemo(() => {
    const homeShelves = home.data?.pages.flatMap((p) => p.data) ?? [];
    const exploreShelves = explore.data ?? [];
    return [...exploreShelves, ...homeShelves];
  }, [explore.data, home.data]);

  const activeItems = useMemo(() => {
    if (activeCategory) {
      return collectItems(categoryBrowse.data?.shelves, 24);
    }
    return collectItems(baseShelves, 24);
  }, [activeCategory, baseShelves, categoryBrowse.data?.shelves]);

  const heroItems = useMemo(() => activeItems.slice(0, 9), [activeItems]);
  const isFeedLoading = activeCategory ? categoryBrowse.isPending : !activeItems.length && (home.isPending || explore.isPending);

  const scrollRail = (ref: React.RefObject<HTMLDivElement | null>, delta: number) => {
    ref.current?.scrollBy({ left: delta, behavior: 'smooth' });
  };

  return (
    <div className="pb-12">
      {isFeedLoading ? <DiscoverSkeleton /> : <CoverflowHero items={heroItems} />}

      {/* Select Categories Pill Strip */}
      <section aria-label="Select Categories" className="mb-7">
        <div className="mb-2 flex items-center justify-between gap-4 px-(--body-gutter)">
          <h2 className="type-title-2-emphasized text-primary">Select Categories</h2>
          <ScrollArrows
            label="categories"
            onPrev={() => scrollRail(pillRailRef, -320)}
            onNext={() => scrollRail(pillRailRef, 320)}
          />
        </div>
        <div
          ref={pillRailRef}
          className="no-scrollbar flex items-center gap-2 overflow-x-auto px-(--body-gutter) py-3 scroll-px-(--body-gutter) [mask-image:linear-gradient(to_right,transparent,black_16px,black_calc(100%-16px),transparent)]"
        >
          <button
            type="button"
            onClick={() => setSelectedTitle('All')}
            className={`inline-flex h-9 shrink-0 items-center rounded-pill border px-4 text-[13px] font-medium whitespace-nowrap transition-all duration-200 active:scale-95 ${
              selectedTitle === 'All'
                ? 'border-transparent bg-key-bg text-white shadow-[0_4px_12px_rgba(0,113,227,0.26)]'
                : 'border-quaternary bg-quinary/75 text-primary hover:border-tertiary/40 hover:bg-quaternary'
            }`}
          >
            All
          </button>
          {allCategories.map((cat) => {
            const active = selectedTitle === cat.title;
            return (
              <button
                key={cat.title}
                type="button"
                onClick={() => setSelectedTitle(cat.title)}
                className={`inline-flex h-9 shrink-0 items-center rounded-pill border px-4 text-[13px] font-medium whitespace-nowrap transition-all duration-200 active:scale-95 ${
                  active
                    ? 'border-transparent bg-key-bg text-white shadow-[0_4px_12px_rgba(0,113,227,0.26)]'
                    : 'border-quaternary bg-quinary/75 text-primary hover:border-tertiary/40 hover:bg-quaternary'
                }`}
              >
                {cat.title}
              </button>
            );
          })}
        </div>
      </section>

      {/* Popular Songs / Category Shelf */}
      <section aria-label={activeCategory ? activeCategory.title : 'Popular songs'}>
        <div className="mb-2 flex items-center justify-between gap-4 px-(--body-gutter)">
          <h2 className="type-title-2-emphasized text-primary">{activeCategory ? activeCategory.title : 'Popular songs'}</h2>
          <ScrollArrows
            label="songs"
            onPrev={() => scrollRail(songsRailRef, -420)}
            onNext={() => scrollRail(songsRailRef, 420)}
          />
        </div>
        {isFeedLoading ? (
          <div className="flex gap-4 overflow-hidden px-(--body-gutter) py-2">
            {Array.from({ length: 6 }, (_, i) => (
              <SkeletonBlock key={i} width={184} height={238} radius="24px" />
            ))}
          </div>
        ) : (
          <div
            ref={songsRailRef}
            className="no-scrollbar -mb-5 flex gap-4 overflow-x-auto px-(--body-gutter) pt-4 pb-12 scroll-px-(--body-gutter) [mask-image:linear-gradient(to_right,transparent,black_16px,black_calc(100%-16px),transparent)]"
          >
            {activeItems.map((item, i) => (
              <SongCard key={item.id} item={item} index={i} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
