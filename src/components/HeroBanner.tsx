import { useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Info,
  Play,
  Plus,
  Sparkles,
} from 'lucide-react';
import { MediaItem } from '../types/media';
import { MediaImage } from './MediaImage';

interface HeroBannerProps {
  items: MediaItem[];
  watchlistIds: string[];
  onPlay: (item: MediaItem) => void;
  onSelect: (item: MediaItem) => void;
  onToggleWatchlist: (id: string) => void;
  onOpenRoulette?: () => void;
}

export function HeroBanner({
  items,
  watchlistIds,
  onPlay,
  onSelect,
  onToggleWatchlist,
  onOpenRoulette,
}: HeroBannerProps) {
  const [activeIndex, setActiveIndex] = useState(0);

  if (items.length === 0) return null;

  const safeIndex = activeIndex % items.length;
  const current = items[safeIndex];
  const isSaved = watchlistIds.includes(current.id);

  const handlePrev = () => {
    setActiveIndex((prev) => (prev - 1 + items.length) % items.length);
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev + 1) % items.length);
  };

  return (
    <section
      aria-label="Featured spotlight"
      className="relative w-full min-h-[68vh] sm:min-h-[76vh] lg:min-h-[82vh] max-h-[840px] flex items-end overflow-hidden bg-[#050508]/60"
    >
      {/* Widescreen Backdrop with Subtle Ken Burns Zoom */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="h-full w-full animate-ken-burns">
          <MediaImage
            key={current.id}
            src={current.backdropUrl}
            alt={`${current.title} widescreen backdrop`}
            title={current.title}
            className="h-full w-full object-cover object-center transition-opacity duration-300"
          />
        </div>
        {/* Multi-directional contrast scrims */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[var(--bg-base)] via-[var(--bg-base)]/55 to-black/25"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[var(--bg-base)]/95 via-[var(--bg-base)]/48 to-transparent"
        />
      </div>

      {/* Foreground Content */}
      <div className="relative z-10 w-full max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 pb-10 sm:pb-14 pt-24 sm:pt-28 flex flex-col sm:flex-row sm:items-end justify-between gap-6">
        <div className="max-w-2xl">
          {/* Unboxed Editorial Metadata Row */}
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-xs sm:text-sm font-medium text-zinc-300 mb-3 tabular-nums">
            <span className="inline-flex items-center whitespace-nowrap text-[var(--accent-primary)] font-semibold">
              {current.type === 'series' ? 'Featured Series' : 'Featured Film'}
            </span>
            <span aria-hidden="true" className="text-zinc-500">
              •
            </span>
            <span className="inline-flex items-center whitespace-nowrap">
              {current.year}
            </span>
            <span aria-hidden="true" className="text-zinc-500">
              •
            </span>
            <span className="inline-flex items-center whitespace-nowrap">
              {current.duration}
            </span>
            <span aria-hidden="true" className="text-zinc-500">
              •
            </span>
            <span className="inline-flex items-center whitespace-nowrap">
              {current.availableLanguages && current.availableLanguages.length > 1
                ? current.availableLanguages.join('/')
                : current.language}
            </span>
            <span aria-hidden="true" className="text-zinc-500">
              •
            </span>
            <span className="inline-flex items-center whitespace-nowrap text-amber-400 font-semibold">
              ★ {current.rating}
            </span>
          </div>

          {/* Display Title */}
          <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white text-balance mb-3 sm:mb-4">
            {current.title}
          </h1>

          {/* 2-line Synopsis */}
          <p className="text-sm sm:text-base text-zinc-300 leading-relaxed line-clamp-2 max-w-xl mb-6">
            {current.description}
          </p>

          {/* Action Row */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onPlay(current)}
              className="min-h-[44px] inline-flex items-center gap-2.5 px-6 py-2.5 rounded-lg bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] active:scale-[0.98] text-white font-semibold text-sm sm:text-base shadow-[0_0_26px_var(--accent-glow)] transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>Watch Now</span>
            </button>

            <button
              type="button"
              onClick={() => onToggleWatchlist(current.id)}
              className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-white/10 hover:bg-white/15 backdrop-blur-md border border-white/15 text-white font-medium text-sm sm:text-base transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              {isSaved ? (
                <>
                  <Check className="h-4 w-4 text-[var(--accent-primary)]" />
                  <span>In My List</span>
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4" />
                  <span>My List</span>
                </>
              )}
            </button>

            {onOpenRoulette && (
              <button
                type="button"
                onClick={onOpenRoulette}
                className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#141418]/85 hover:bg-[#1E1E24] backdrop-blur-md border border-[var(--accent-primary)]/45 text-white font-medium text-sm shadow-[0_0_18px_var(--accent-glow)] transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <Sparkles className="h-4 w-4 text-[var(--accent-primary)]" />
                <span>Spin &amp; Watch</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onSelect(current)}
              className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-transparent hover:bg-white/10 text-zinc-200 hover:text-white font-medium text-sm transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <Info className="h-4 w-4" />
              <span>Details</span>
            </button>
          </div>
        </div>

        {/* Slide Switcher when multiple featured titles exist */}
        {items.length > 1 && (
          <div className="flex items-center gap-2 self-start sm:self-end shrink-0">
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous featured title"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg bg-[#141418]/80 hover:bg-[#1E1E24] border border-white/10 text-zinc-200 transition-colors cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-1.5 px-2">
              {items.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  aria-label={`Show ${item.title}`}
                  onClick={() => setActiveIndex(idx)}
                  className={`h-1.5 rounded-full transition-all duration-200 cursor-pointer ${
                    idx === safeIndex
                      ? 'w-6 bg-[var(--accent-primary)]'
                      : 'w-2 bg-white/30 hover:bg-white/50'
                  }`}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Next featured title"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg bg-[#141418]/80 hover:bg-[#1E1E24] border border-white/10 text-zinc-200 transition-colors cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
