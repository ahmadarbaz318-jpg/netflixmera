import { useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { ContinueWatchingEntry, MediaItem } from '../types/media';
import { MediaCard } from './MediaCard';

interface MediaCarouselProps {
  title: string;
  subtitle?: string;
  items: MediaItem[];
  watchlistIds: string[];
  onSelect: (item: MediaItem) => void;
  onPlay: (item: MediaItem) => void;
  onToggleWatchlist: (id: string) => void;
  continueEntries?: Map<string, ContinueWatchingEntry>;
  onRemoveContinue?: (mediaId: string) => void;
  upvotedIds?: string[];
  upvoteCounts?: Record<string, number>;
  onToggleUpvote?: (id: string) => void;
  onHoverMedia?: (item: MediaItem | null) => void;
}

export function MediaCarousel({
  title,
  subtitle,
  items,
  watchlistIds,
  onSelect,
  onPlay,
  onToggleWatchlist,
  continueEntries,
  onRemoveContinue,
  upvotedIds,
  upvoteCounts,
  onToggleUpvote,
  onHoverMedia,
}: MediaCarouselProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  if (items.length === 0) return null;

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
    <section className="relative group/row py-4 sm:py-5">
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 flex items-baseline justify-between gap-4 mb-3.5">
        <div>
          <h2 className="font-display text-lg sm:text-xl lg:text-2xl font-bold tracking-tight text-white">
            {title}
          </h2>
          {subtitle && (
            <p className="text-xs sm:text-sm text-[#9CA3AF] mt-0.5">{subtitle}</p>
          )}
        </div>

        <div className="hidden md:flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => scrollByAmount('left')}
            aria-label={`Scroll ${title} left`}
            className="h-9 w-9 rounded-lg bg-white/[0.05] hover:bg-white/[0.12] backdrop-blur-md border border-white/10 text-zinc-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollByAmount('right')}
            aria-label={`Scroll ${title} right`}
            className="h-9 w-9 rounded-lg bg-white/[0.05] hover:bg-white/[0.12] backdrop-blur-md border border-white/10 text-zinc-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div
        ref={scrollRef}
        className="flex gap-3.5 sm:gap-4 overflow-x-auto scrollbar-none scroll-smooth px-5 sm:px-8 lg:px-12 max-w-[1440px] mx-auto py-4"
      >
        {items.map((item) => (
          <MediaCard
            key={item.id}
            item={item}
            isSaved={watchlistIds.includes(item.id)}
            hasUpvoted={upvotedIds?.includes(item.id) ?? false}
            upvoteCount={upvoteCounts?.[item.id] ?? 0}
            onSelect={onSelect}
            onPlay={onPlay}
            onToggleWatchlist={onToggleWatchlist}
            onToggleUpvote={onToggleUpvote}
            onHoverMedia={onHoverMedia}
            continueEntry={continueEntries?.get(item.id)}
            onRemoveContinue={onRemoveContinue}
          />
        ))}
      </div>
    </section>
  );
}
