import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Bookmark,
  Check,
  Columns2,
  Compass,
  Dices,
  Film,
  Layers,
  Palette,
  Play,
  Plus,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { AMBIENT_BACKDROPS, VIBE_THEMES } from '../services/themeService';
import {
  AmbientBackdropId,
  MediaItem,
  NavTab,
  UserCollection,
  VibeThemeId,
} from '../types/media';
import { MediaImage } from './MediaImage';

interface CommandPaletteModalProps {
  isOpen: boolean;
  onClose: () => void;
  catalog: MediaItem[];
  collections: UserCollection[];
  vibeTheme: VibeThemeId;
  ambientBackdrop: AmbientBackdropId;
  onSelectMedia: (item: MediaItem) => void;
  onPlayMedia: (item: MediaItem) => void;
  onChangeVibeTheme: (theme: VibeThemeId) => void;
  onChangeAmbientBackdrop: (backdrop: AmbientBackdropId) => void;
  onOpenRoulette: () => void;
  onOpenWrapped: () => void;
  onOpenAddVideo: () => void;
  onOpenSplitView: () => void;
  onSelectTab: (tab: NavTab) => void;
  onJumpVibeCheck: () => void;
}

interface PaletteEntry {
  id: string;
  section: string;
  label: string;
  sublabel?: string;
  media?: MediaItem;
  icon: 'play' | 'roulette' | 'wrapped' | 'vibe' | 'list' | 'collections' | 'add' | 'split' | 'palette' | 'backdrop';
  activeBadge?: boolean;
  swatch?: string;
  onExecute: () => void;
}

export function CommandPaletteModal({
  isOpen,
  onClose,
  catalog,
  collections,
  vibeTheme,
  ambientBackdrop,
  onSelectMedia,
  onPlayMedia,
  onChangeVibeTheme,
  onChangeAmbientBackdrop,
  onOpenRoulette,
  onOpenWrapped,
  onOpenAddVideo,
  onOpenSplitView,
  onSelectTab,
  onJumpVibeCheck,
}: CommandPaletteModalProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) {
      setQuery('');
      setActiveIndex(0);
      return;
    }
    const t = window.setTimeout(() => inputRef.current?.focus(), 20);
    return () => window.clearTimeout(t);
  }, [isOpen]);

  const entries = useMemo<PaletteEntry[]>(() => {
    const q = query.trim().toLowerCase();
    const list: PaletteEntry[] = [];

    // 1. Catalog Matches
    const matchingMedia = catalog
      .filter((item) => {
        if (!q) return Boolean(item.featured || item.trending);
        return (
          item.title.toLowerCase().includes(q) ||
          item.genre.toLowerCase().includes(q) ||
          item.language.toLowerCase().includes(q) ||
          (item.cast || []).some((c) => c.toLowerCase().includes(q))
        );
      })
      .slice(0, q ? 8 : 5);

    for (const item of matchingMedia) {
      list.push({
        id: `media_${item.id}`,
        section: q ? 'Titles' : 'Spotlight Titles',
        label: item.title,
        sublabel: `${item.year} · ${item.genre} · ${item.language} · ★ ${item.rating}`,
        media: item,
        icon: 'play',
        onExecute: () => {
          onClose();
          onSelectMedia(item);
        },
      });
    }

    // 2. Quick Actions
    const quickActions: PaletteEntry[] = [
      {
        id: 'act_splitview',
        section: 'Actions',
        label: 'Open Dual Stream Split View',
        sublabel: 'Watch 2 videos side-by-side with independent volume & swap',
        icon: 'split',
        onExecute: () => {
          onClose();
          onOpenSplitView();
        },
      },
      {
        id: 'act_roulette',
        section: 'Actions',
        label: 'Spin & Watch Roulette',
        sublabel: 'Let the wheel pick tonight’s movie',
        icon: 'roulette',
        onExecute: () => {
          onClose();
          onOpenRoulette();
        },
      },
      {
        id: 'act_wrapped',
        section: 'Actions',
        label: 'Open My Campus Wrapped',
        sublabel: 'View watch time, top genre & streaming persona',
        icon: 'wrapped',
        onExecute: () => {
          onClose();
          onOpenWrapped();
        },
      },
      {
        id: 'act_vibecheck',
        section: 'Actions',
        label: 'Jump to Vibe Check Mood Finder',
        sublabel: 'Pick movies by mood (Chill, Laughs, Thrill, Focus)',
        icon: 'vibe',
        onExecute: () => {
          onClose();
          onJumpVibeCheck();
        },
      },
      {
        id: 'act_collections',
        section: 'Actions',
        label: 'Open Hostel Night Collections',
        sublabel: `${collections.length} custom ${collections.length === 1 ? 'playlist' : 'playlists'}`,
        icon: 'collections',
        onExecute: () => {
          onClose();
          onSelectTab('collections');
        },
      },
      {
        id: 'act_watchlist',
        section: 'Actions',
        label: 'Go to My List',
        sublabel: 'Saved watchlist & Continue Watching',
        icon: 'list',
        onExecute: () => {
          onClose();
          onSelectTab('watchlist');
        },
      },
      {
        id: 'act_addvideo',
        section: 'Actions',
        label: 'Add YouTube Video or Playlist',
        sublabel: 'Paste any YouTube URL with instant metadata',
        icon: 'add',
        onExecute: () => {
          onClose();
          onOpenAddVideo();
        },
      },
    ];

    for (const act of quickActions) {
      if (
        !q ||
        act.label.toLowerCase().includes(q) ||
        (act.sublabel || '').toLowerCase().includes(q)
      ) {
        list.push(act);
      }
    }

    // 3. Themes
    for (const theme of VIBE_THEMES) {
      if (
        !q ||
        theme.label.toLowerCase().includes(q) ||
        theme.subtitle.toLowerCase().includes(q) ||
        'theme palette'.includes(q)
      ) {
        list.push({
          id: `theme_${theme.id}`,
          section: 'Color Palettes',
          label: `${theme.label} — ${theme.subtitle}`,
          sublabel: theme.description,
          icon: 'palette',
          swatch: theme.swatch,
          activeBadge: vibeTheme === theme.id,
          onExecute: () => {
            onChangeVibeTheme(theme.id);
            onClose();
          },
        });
      }
    }

    // 4. Ambient Backdrops
    for (const bg of AMBIENT_BACKDROPS) {
      if (
        !q ||
        bg.label.toLowerCase().includes(q) ||
        bg.description.toLowerCase().includes(q) ||
        'background ambient backdrop'.includes(q)
      ) {
        list.push({
          id: `bg_${bg.id}`,
          section: 'Ambient Backdrops',
          label: bg.label,
          sublabel: bg.description,
          icon: 'backdrop',
          activeBadge: ambientBackdrop === bg.id,
          onExecute: () => {
            onChangeAmbientBackdrop(bg.id);
            onClose();
          },
        });
      }
    }

    return list;
  }, [
    query,
    catalog,
    collections.length,
    vibeTheme,
    ambientBackdrop,
    onClose,
    onSelectMedia,
    onOpenRoulette,
    onOpenWrapped,
    onJumpVibeCheck,
    onSelectTab,
    onOpenAddVideo,
    onOpenSplitView,
    onChangeVibeTheme,
    onChangeAmbientBackdrop,
  ]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) =>
          entries.length > 0 ? (prev + 1) % entries.length : 0
        );
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) =>
          entries.length > 0 ? (prev - 1 + entries.length) % entries.length : 0
        );
      } else if (e.key === 'Enter' && entries[activeIndex]) {
        e.preventDefault();
        entries[activeIndex].onExecute();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, entries, activeIndex, onClose]);

  useEffect(() => {
    const activeEl = listRef.current?.querySelector(
      `[data-palette-index="${activeIndex}"]`
    ) as HTMLElement | null;
    activeEl?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[10vh] sm:pt-[14vh] px-4 bg-black/75 backdrop-blur-md animate-view-in"
      role="dialog"
      aria-modal="true"
      aria-label="Spotlight Command Palette"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl rounded-2xl bg-[#0B0D16]/95 backdrop-blur-2xl border border-white/15 shadow-[0_32px_90px_rgba(0,0,0,0.9)] overflow-hidden"
      >
        {/* Search Header */}
        <div className="flex items-center gap-3 px-4 sm:px-5 h-14 border-b border-white/10">
          <Search className="h-4 w-4 text-[var(--accent-primary)] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search movies, themes, Spin & Watch, My Wrapped, or actions..."
            className="flex-1 bg-transparent text-sm sm:text-base text-white placeholder-[#9CA3AF] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear command query"
              className="h-7 w-7 rounded-lg hover:bg-white/10 text-zinc-400 hover:text-white flex items-center justify-center cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
          <kbd className="hidden sm:inline-block px-2 py-1 rounded-md bg-white/[0.06] border border-white/10 text-[11px] font-mono text-zinc-400">
            ESC
          </kbd>
        </div>

        {/* Results List */}
        <div
          ref={listRef}
          className="max-h-[58vh] overflow-y-auto p-2 sm:p-2.5 space-y-1"
        >
          {entries.length === 0 ? (
            <div className="py-12 text-center text-sm text-[#9CA3AF]">
              No matching titles, themes, or commands found.
            </div>
          ) : (
            entries.map((entry, idx) => {
              const isSelected = idx === activeIndex;
              const prevSection = idx > 0 ? entries[idx - 1].section : null;
              const showHeader = entry.section !== prevSection;

              return (
                <div key={entry.id}>
                  {showHeader && (
                    <div className="px-3 pt-2.5 pb-1 text-[11px] font-semibold text-[#9CA3AF]">
                      {entry.section}
                    </div>
                  )}

                  <div
                    data-palette-index={idx}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={entry.onExecute}
                    role="button"
                    tabIndex={-1}
                    className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-[var(--accent-primary)]/20 border border-[var(--accent-primary)]/45 text-white'
                        : 'border border-transparent text-zinc-200 hover:bg-white/[0.06]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      {entry.media ? (
                        <div className="h-11 w-8 rounded-md overflow-hidden bg-white/5 shrink-0 border border-white/10">
                          <MediaImage
                            src={entry.media.posterUrl}
                            alt={entry.media.title}
                            title={entry.media.title}
                            className="h-full w-full object-cover"
                          />
                        </div>
                      ) : (
                        <div className="h-9 w-9 rounded-lg bg-white/[0.06] border border-white/10 flex items-center justify-center shrink-0">
                          {entry.icon === 'roulette' && (
                            <Dices className="h-4 w-4 text-[var(--accent-primary)]" />
                          )}
                          {entry.icon === 'wrapped' && (
                            <Award className="h-4 w-4 text-[var(--accent-primary)]" />
                          )}
                          {entry.icon === 'vibe' && (
                            <Compass className="h-4 w-4 text-[var(--accent-secondary)]" />
                          )}
                          {entry.icon === 'collections' && (
                            <Layers className="h-4 w-4 text-[var(--accent-primary)]" />
                          )}
                          {entry.icon === 'list' && (
                            <Bookmark className="h-4 w-4 text-[var(--accent-primary)]" />
                          )}
                          {entry.icon === 'add' && (
                            <Plus className="h-4 w-4 text-[var(--accent-primary)]" />
                          )}
                          {entry.icon === 'split' && (
                            <Columns2 className="h-4 w-4 text-[var(--accent-primary)]" />
                          )}
                          {entry.icon === 'palette' && (
                            <span
                              className="h-4 w-4 rounded-full ring-1 ring-white/25"
                              style={{ backgroundColor: entry.swatch }}
                            />
                          )}
                          {entry.icon === 'backdrop' && (
                            <Sparkles className="h-4 w-4 text-[var(--accent-secondary)]" />
                          )}
                          {entry.icon === 'play' && (
                            <Film className="h-4 w-4 text-zinc-300" />
                          )}
                        </div>
                      )}

                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-semibold text-white truncate">
                          {entry.label}
                        </div>
                        {entry.sublabel && (
                          <div className="text-xs text-[#9CA3AF] truncate">
                            {entry.sublabel}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {entry.activeBadge && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-primary)]">
                          <Check className="h-3.5 w-3.5" />
                          <span>Active</span>
                        </span>
                      )}
                      {entry.media && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onClose();
                            onPlayMedia(entry.media!);
                          }}
                          className="h-8 px-2.5 rounded-lg bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Play className="h-3 w-3 fill-current" />
                          <span>Watch</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Keyboard Navigation Footer */}
        <div className="px-4 sm:px-5 py-2.5 border-t border-white/10 bg-black/30 flex items-center justify-between text-[11px] text-[#9CA3AF]">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <Palette className="h-3 w-3 text-[var(--accent-primary)]" />
              <span>Spotlight Search</span>
            </span>
          </div>
          <div className="hidden sm:flex items-center gap-3 font-mono">
            <span>↑↓ Navigate</span>
            <span>↵ Select</span>
            <span>Esc Close</span>
          </div>
        </div>
      </div>
    </div>
  );
}
