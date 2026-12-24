import { useMemo, useState } from 'react';
import { Bookmark, Search, X } from 'lucide-react';
import { ContinueWatchingEntry, MediaItem, NavTab } from '../types/media';
import { MediaCard } from './MediaCard';
import { MediaCarousel } from './MediaCarousel';

interface BrowseGridViewProps {
  mode: Exclude<NavTab, 'home'>;
  items: MediaItem[];
  watchlistIds: string[];
  continueEntries: ContinueWatchingEntry[];
  onSelect: (item: MediaItem) => void;
  onPlay: (item: MediaItem) => void;
  onToggleWatchlist: (id: string) => void;
  onRemoveContinue: (mediaId: string) => void;
  onGoHome: () => void;
}

const GENRE_FILTERS = ['All', 'Action', 'Sci-Fi', 'Drama', 'Comedy', 'Thriller'];
const LANGUAGE_FILTERS = ['All', 'Hindi', 'English'];

export function BrowseGridView({
  mode,
  items,
  watchlistIds,
  continueEntries,
  onSelect,
  onPlay,
  onToggleWatchlist,
  onRemoveContinue,
  onGoHome,
}: BrowseGridViewProps) {
  const [query, setQuery] = useState('');
  const [selectedGenre, setSelectedGenre] = useState('All');
  const [selectedLanguage, setSelectedLanguage] = useState('All');

  const continueMap = useMemo(() => {
    const map = new Map<string, ContinueWatchingEntry>();
    continueEntries.forEach((entry) => map.set(entry.mediaId, entry));
    return map;
  }, [continueEntries]);

  const continueItems = useMemo(() => {
    return continueEntries
      .map((entry) => items.find((m) => m.id === entry.mediaId))
      .filter((m): m is MediaItem => Boolean(m));
  }, [continueEntries, items]);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (mode === 'movies' && item.type !== 'movie') return false;
      if (mode === 'series' && item.type !== 'series') return false;
      if (mode === 'watchlist' && !watchlistIds.includes(item.id)) return false;

      if (selectedLanguage !== 'All') {
        const langs = item.availableLanguages || [item.language];
        if (!langs.includes(selectedLanguage)) return false;
      }

      if (selectedGenre !== 'All') {
        const genres = item.genres || [item.genre];
        if (!genres.includes(selectedGenre)) return false;
      }

      if (query.trim().length > 0) {
        const q = query.trim().toLowerCase();
        const matchesTitle = item.title.toLowerCase().includes(q);
        const matchesGenre = (item.genres || [item.genre]).some((g) =>
          g.toLowerCase().includes(q)
        );
        const matchesCast = (item.cast || []).some((c) =>
          c.toLowerCase().includes(q)
        );
        const matchesDesc = item.description.toLowerCase().includes(q);
        if (!matchesTitle && !matchesGenre && !matchesCast && !matchesDesc) {
          return false;
        }
      }

      return true;
    });
  }, [items, mode, watchlistIds, selectedLanguage, selectedGenre, query]);

  const headings: Record<Exclude<NavTab, 'home'>, { title: string; subtitle: string }> = {
    movies: {
      title: 'Movies',
      subtitle: 'Feature films, indie premieres, and curated cinema in Hindi & English',
    },
    series: {
      title: 'Web Series',
      subtitle: 'Binge-ready original campus dramas, thrillers, and episodic anthologies',
    },
    search: {
      title: 'Search & Discover',
      subtitle: 'Filter instantly by title, cast, genre, or audio language',
    },
    watchlist: {
      title: 'My List',
      subtitle: 'Your saved watchlist and active playback history',
    },
  };

  return (
    <div className="min-h-screen pt-6 md:pt-24 pb-24 animate-view-in">
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12">
        {/* Header */}
        <div className="mb-6">
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
            {headings[mode].title}
          </h1>
          <p className="text-sm sm:text-base text-[#9CA3AF] mt-1">
            {headings[mode].subtitle}
          </p>
        </div>

        {/* Continue Watching inside My List */}
        {mode === 'watchlist' && continueItems.length > 0 && (
          <div className="mb-8 -mx-5 sm:-mx-8 lg:-mx-12">
            <MediaCarousel
              title="Continue Watching"
              items={continueItems}
              watchlistIds={watchlistIds}
              onSelect={onSelect}
              onPlay={onPlay}
              onToggleWatchlist={onToggleWatchlist}
              continueEntries={continueMap}
              onRemoveContinue={onRemoveContinue}
            />
          </div>
        )}

        {/* Search & Filter Toolbar */}
        <div className="space-y-4 mb-8">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            {/* Search Box */}
            <div className="relative flex-1 max-w-xl">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#9CA3AF]" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                autoFocus={mode === 'search'}
                placeholder="Search titles, genres, or cast..."
                aria-label="Search titles, genres, or cast"
                className="w-full h-11 pl-10 pr-10 rounded-xl bg-[#141418] border border-white/10 text-sm text-white placeholder-[#9CA3AF] focus:outline-none focus:border-[#E50914] transition-colors"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 h-7 w-7 rounded-md flex items-center justify-center text-[#9CA3AF] hover:text-white cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            {/* Language Filter */}
            <div
              className="flex items-center gap-1 p-1 rounded-xl bg-[#141418] border border-white/[0.08] self-start"
              role="group"
              aria-label="Filter by language"
            >
              {LANGUAGE_FILTERS.map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setSelectedLanguage(lang)}
                  className={`min-h-[36px] px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    selectedLanguage === lang
                      ? 'bg-[#E50914] text-white shadow-[0_0_16px_rgba(229,9,20,0.3)]'
                      : 'text-[#9CA3AF] hover:text-white'
                  }`}
                >
                  {lang}
                </button>
              ))}
            </div>
          </div>

          {/* Genre Filter Row */}
          <div
            className="flex items-center gap-2 overflow-x-auto scrollbar-none pb-1"
            role="group"
            aria-label="Filter by genre"
          >
            {GENRE_FILTERS.map((genre) => (
              <button
                key={genre}
                type="button"
                onClick={() => setSelectedGenre(genre)}
                className={`min-h-[38px] px-4 py-1.5 rounded-lg text-xs sm:text-sm font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedGenre === genre
                    ? 'bg-white text-[#0A0A0C] border-white font-semibold'
                    : 'bg-[#141418] text-zinc-300 border-white/10 hover:border-white/25 hover:text-white'
                }`}
              >
                {genre}
              </button>
            ))}
          </div>
        </div>

        {/* Results Count */}
        <div className="flex items-center justify-between mb-5 text-xs text-[#9CA3AF] tabular-nums">
          <span>
            Showing {filteredItems.length}{' '}
            {filteredItems.length === 1 ? 'title' : 'titles'}
          </span>
          {(query || selectedGenre !== 'All' || selectedLanguage !== 'All') && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setSelectedGenre('All');
                setSelectedLanguage('All');
              }}
              className="text-[#E50914] hover:underline font-medium cursor-pointer"
            >
              Reset filters
            </button>
          )}
        </div>

        {/* Poster Grid or Empty State */}
        {filteredItems.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-x-4 gap-y-7">
            {filteredItems.map((item) => (
              <div key={item.id} className="[&>article]:w-full">
                <MediaCard
                  item={item}
                  isSaved={watchlistIds.includes(item.id)}
                  onSelect={onSelect}
                  onPlay={onPlay}
                  onToggleWatchlist={onToggleWatchlist}
                />
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl bg-[#141418] border border-white/[0.08] p-10 sm:p-14 text-center max-w-lg mx-auto my-8">
            <Bookmark className="h-9 w-9 text-[#9CA3AF] mx-auto mb-3" />
            <h2 className="font-display text-xl font-bold text-white mb-1.5">
              {mode === 'watchlist'
                ? 'Your list is empty'
                : 'No matching titles found'}
            </h2>
            <p className="text-sm text-[#9CA3AF] mb-5">
              {mode === 'watchlist'
                ? 'Bookmark movies or series from the catalog to build your personal watchlist.'
                : 'Try adjusting your search query, genre, or language filter.'}
            </p>
            <button
              type="button"
              onClick={onGoHome}
              className="min-h-[44px] px-5 py-2.5 rounded-lg bg-[#E50914] hover:bg-[#F41622] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              Explore Featured Titles
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
