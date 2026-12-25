import { useMemo, useState } from 'react';
import { Play, Sparkles, X } from 'lucide-react';
import { MediaItem } from '../types/media';
import { MediaCard } from './MediaCard';

export type VibeCheckId =
  | 'comedy-brain-off'
  | 'late-night-2am'
  | 'scenic-4k'
  | 'binge-series'
  | 'hostel-night';

interface VibeCheckOption {
  id: VibeCheckId;
  label: string;
  tagline: string;
  match: (item: MediaItem) => boolean;
}

const VIBE_OPTIONS: VibeCheckOption[] = [
  {
    id: 'comedy-brain-off',
    label: 'Dimaag band karke hasna hai',
    tagline: 'Instant laughs, sitcom energy & lighthearted comedy',
    match: (item) =>
      item.genre === 'Comedy' || Boolean(item.genres?.includes('Comedy')),
  },
  {
    id: 'late-night-2am',
    label: 'Late Night 2 AM Vibe',
    tagline: 'Atmospheric sci-fi, gripping thrillers & midnight lo-fi',
    match: (item) => {
      const genres = item.genres || [item.genre];
      return genres.some((g) =>
        ['Thriller', 'Sci-Fi', 'Music'].includes(g)
      );
    },
  },
  {
    id: 'scenic-4k',
    label: 'Full Chill & Scenic 4K',
    tagline: 'Slow drives, drone journeys & relaxing 4K escapes',
    match: (item) => {
      const genres = item.genres || [item.genre];
      return (
        genres.some((g) => ['Documentary', 'Travel'].includes(g)) ||
        item.title.toLowerCase().includes('4k') ||
        item.title.toLowerCase().includes('scenic')
      );
    },
  },
  {
    id: 'binge-series',
    label: 'Binge-Worthy Series',
    tagline: 'Multi-episode stories ready for a marathon session',
    match: (item) =>
      item.type === 'series' && item.videoType !== 'youtube-playlist',
  },
  {
    id: 'hostel-night',
    label: 'Hostel Group Night',
    tagline: 'Crowd-pleasing action, trending hits & party playlists',
    match: (item) => {
      const genres = item.genres || [item.genre];
      return (
        Boolean(item.trending) ||
        item.videoType === 'youtube-playlist' ||
        genres.includes('Action')
      );
    },
  },
];

interface VibeCheckSectionProps {
  items: MediaItem[];
  watchlistIds: string[];
  upvotedIds: string[];
  upvoteCounts: Record<string, number>;
  onSelect: (item: MediaItem) => void;
  onPlay: (item: MediaItem) => void;
  onToggleWatchlist: (id: string) => void;
  onToggleUpvote: (id: string) => void;
  onHoverMedia?: (item: MediaItem | null) => void;
}

export function VibeCheckSection({
  items,
  watchlistIds,
  upvotedIds,
  upvoteCounts,
  onSelect,
  onPlay,
  onToggleWatchlist,
  onToggleUpvote,
  onHoverMedia,
}: VibeCheckSectionProps) {
  const [activeVibeId, setActiveVibeId] = useState<VibeCheckId | null>(null);

  const activeOption = useMemo(
    () => VIBE_OPTIONS.find((v) => v.id === activeVibeId) || null,
    [activeVibeId]
  );

  const matchedItems = useMemo(() => {
    if (!activeOption) return [];
    const matched = items.filter(activeOption.match);
    return matched.length > 0 ? matched : items.slice(0, 6);
  }, [activeOption, items]);

  return (
    <section
      aria-label="Mood-to-Movie Vibe Check"
      className="relative z-10 max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 py-3 sm:py-4"
    >
      <div className="rounded-2xl bg-white/[0.04] backdrop-blur-xl border border-white/10 p-4 sm:p-5 shadow-[0_12px_40px_rgba(0,0,0,0.35)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3.5">
          <div>
            <h2 className="font-display text-base sm:text-lg font-bold text-white flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[var(--accent-primary)]" />
              <span>Vibe Check</span>
            </h2>
            <p className="text-xs text-[#9CA3AF]">
              Tap how you feel right now to filter the perfect queue
            </p>
          </div>
          {activeOption && (
            <button
              type="button"
              onClick={() => setActiveVibeId(null)}
              className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-medium text-zinc-200 transition-colors cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
              <span>Clear Vibe</span>
            </button>
          )}
        </div>

        {/* Interactive Mood Chips */}
        <div className="flex items-center gap-2 overflow-x-auto scrollbar-none pb-1">
          {VIBE_OPTIONS.map((option) => {
            const isSelected = activeVibeId === option.id;
            return (
              <button
                key={option.id}
                type="button"
                onClick={() =>
                  setActiveVibeId((prev) =>
                    prev === option.id ? null : option.id
                  )
                }
                className={`min-h-[40px] px-4 py-2 rounded-xl text-xs sm:text-sm font-medium border transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                  isSelected
                    ? 'bg-[var(--accent-primary)] text-white border-[var(--accent-primary)] shadow-[0_0_22px_var(--accent-glow)] font-semibold'
                    : 'bg-white/[0.05] hover:bg-white/[0.1] text-zinc-200 border-white/10 hover:border-white/25'
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>

        {/* Active Glowing Vibe Accent Banner + Curated Results */}
        {activeOption && (
          <div className="mt-4 pt-4 border-t border-white/10 space-y-4 animate-view-in">
            <div
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl p-3.5 sm:p-4 border border-[var(--accent-primary)]/40 backdrop-blur-xl"
              style={{
                background:
                  'linear-gradient(120deg, var(--ambient-a) 0%, rgba(255,255,255,0.04) 55%, var(--ambient-b) 100%)',
              }}
            >
              <div>
                <p className="text-sm font-bold text-white">
                  {activeOption.label}
                </p>
                <p className="text-xs text-zinc-200/90 mt-0.5 tabular-nums">
                  {activeOption.tagline} · {matchedItems.length}{' '}
                  {matchedItems.length === 1 ? 'match' : 'matches'}
                </p>
              </div>
              {matchedItems[0] && (
                <button
                  type="button"
                  onClick={() => onPlay(matchedItems[0])}
                  className="self-start sm:self-auto min-h-[38px] inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white text-xs font-semibold shadow-[0_0_18px_var(--accent-glow)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  <span>Play Top Pick</span>
                </button>
              )}
            </div>

            <div className="flex gap-3.5 sm:gap-4 overflow-x-auto scrollbar-none pb-2">
              {matchedItems.map((item) => (
                <MediaCard
                  key={item.id}
                  item={item}
                  isSaved={watchlistIds.includes(item.id)}
                  hasUpvoted={upvotedIds.includes(item.id)}
                  upvoteCount={upvoteCounts[item.id] ?? 0}
                  onSelect={onSelect}
                  onPlay={onPlay}
                  onToggleWatchlist={onToggleWatchlist}
                  onToggleUpvote={onToggleUpvote}
                  onHoverMedia={onHoverMedia}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
