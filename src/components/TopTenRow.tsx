import { useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { MediaItem } from '../types/media';
import { MediaCard } from './MediaCard';

interface TopTenRowProps {
  items: MediaItem[];
  watchlistIds: string[];
  upvotedIds?: string[];
  upvoteCounts?: Record<string, number>;
  onSelect: (item: MediaItem) => void;
  onPlay: (item: MediaItem) => void;
  onToggleWatchlist: (id: string) => void;
  onToggleUpvote?: (id: string) => void;
  onHoverMedia?: (item: MediaItem | null) => void;
}

export function TopTenRow({
  items,
  watchlistIds,
  upvotedIds,
  upvoteCounts,
  onSelect,
  onPlay,
  onToggleWatchlist,
  onToggleUpvote,
  onHoverMedia,
}: TopTenRowProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const topItems = items.slice(0, 10);

  if (topItems.length === 0) return null;

  const scrollByAmount = (direction: 'left' | 'right') => {
    const el = scrollRef.current;
    if (!el) return;
    const distance = Math.max(el.clientWidth * 0.75, 320);
    el.scrollBy({
      left: direction === 'left' ? -distance : distance,
      behavior: 'smooth',
    });
  };

  return (
    <section className="relative py-4 sm:py-6">
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 flex items-baseline justify-between gap-4 mb-3">
        <div>
          <h2 className="font-display text-lg sm:text-xl lg:text-2xl font-bold tracking-tight text-white">
            Campus Top 10
          </h2>
          <p className="text-xs sm:text-sm text-[#9CA3AF] mt-0.5">
            Most replayed and upvoted across hostels this week
          </p>
        </div>

        <div className="hidden md:flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => scrollByAmount('left')}
            aria-label="Scroll Campus Top 10 left"
            className="h-9 w-9 rounded-lg bg-white/[0.05] hover:bg-white/[0.12] backdrop-blur-md border border-white/10 text-zinc-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollByAmount('right')}
            aria-label="Scroll Campus Top 10 right"
            className="h-9 w-9 rounded-lg bg-white/[0.05] hover:bg-white/[0.12] backdrop-blur-md border border-white/10 text-zinc-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div
        ref={scrollRef}
        className="flex gap-5 sm:gap-7 overflow-x-auto scrollbar-none scroll-smooth px-5 sm:px-8 lg:px-12 max-w-[1440px] mx-auto py-3"
      >
        {topItems.map((item, idx) => {
          const rank = idx + 1;
          const isTwoDigits = rank >= 10;
          const gradId = `top10-grad-${rank}`;

          return (
            <div
              key={item.id}
              className="group/top relative flex-none flex items-end pl-2"
            >
              {/* Giant Hollow/Outlined Gradient Number Behind Left Poster Edge */}
              <div
                aria-hidden="true"
                className={`relative z-0 flex-none select-none pointer-events-none pb-8 ${
                  isTwoDigits
                    ? 'w-[74px] sm:w-[94px] -mr-5 sm:-mr-6'
                    : 'w-[54px] sm:w-[70px] -mr-4 sm:-mr-5'
                }`}
              >
                <svg
                  viewBox={isTwoDigits ? '0 0 150 140' : '0 0 96 140'}
                  className="w-full h-[126px] sm:h-[154px] overflow-visible drop-shadow-[0_12px_28px_rgba(0,0,0,0.85)] transition-transform duration-300 group-hover/top:-translate-x-1"
                >
                  <defs>
                    <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="rgba(255,255,255,0.65)" />
                      <stop offset="55%" stopColor="var(--accent-primary)" />
                      <stop offset="100%" stopColor="var(--accent-secondary)" />
                    </linearGradient>
                  </defs>
                  <text
                    x={isTwoDigits ? '72' : '48'}
                    y="122"
                    textAnchor="middle"
                    fontFamily="Outfit, system-ui, sans-serif"
                    fontWeight="900"
                    fontSize={isTwoDigits ? '122' : '136'}
                    letterSpacing={isTwoDigits ? '-8' : '-4'}
                    fill="rgba(7, 8, 15, 0.55)"
                    stroke={`url(#${gradId})`}
                    strokeWidth="4"
                  >
                    {rank}
                  </text>
                </svg>
              </div>

              <div className="relative z-10">
                <MediaCard
                  item={item}
                  isSaved={watchlistIds.includes(item.id)}
                  hasUpvoted={upvotedIds?.includes(item.id) ?? false}
                  upvoteCount={upvoteCounts?.[item.id] ?? 0}
                  onSelect={onSelect}
                  onPlay={onPlay}
                  onToggleWatchlist={onToggleWatchlist}
                  onToggleUpvote={onToggleUpvote}
                  onHoverMedia={onHoverMedia}
                  cardWidthClass="w-[144px] sm:w-[168px] md:w-[182px]"
                />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
