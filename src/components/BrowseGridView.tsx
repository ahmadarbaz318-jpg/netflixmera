import { useMemo, useState } from 'react';
import { Bookmark, Search, X } from 'lucide-react';
import { ContinueWatchingEntry, MediaItem, NavTab } from '../types/media';
import { MediaCard } from './MediaCard';
import { MediaCarousel } from './MediaCarousel';
import { VoiceSearchButton } from './VoiceSearchButton';

interface BrowseGridViewProps {
  mode: Exclude<NavTab, 'home' | 'collections'>;
  items: MediaItem[];
  watchlistIds: string[];
  continueEntries: ContinueWatchingEntry[];
  upvotedIds?: string[];
  upvoteCounts?: Record<string, number>;
  onSelect: (item: MediaItem) => void;
  onPlay: (item: MediaItem) => void;
  onToggleWatchlist: (id: string) => void;
  onToggleUpvote?: (id: string) => void;
  onHoverMedia?: (item: MediaItem | null) => void;
  onRemoveContinue: (mediaId: string) => void;
  onGoHome: () => void;
}

type FormatFilter = 'All' | 'Movies' | 'Series' | 'Playlists';

const FORMAT_FILTERS: FormatFilter[] = ['All', 'Movies', 'Series', 'Playlists'];
const LANGUAGE_FILTERS = ['All', 'Hindi', 'English'];
const GENRE_FILTERS = [
  'All',
  'Action',
  'Sci-Fi',
  'Drama',
  'Comedy',
  'Thriller',
  'Documentary',
  'Music',
];

export function BrowseGridView({
  mode,
  items,
  watchlistIds,
  continueEntries,
  upvotedIds,
  upvoteCounts,
  onSelect,
  onPlay,
  onToggleWatchlist,
  onToggleUpvote,
  onHoverMedia,
  onRemoveContinue,
  onGoHome,
}: BrowseGridViewProps) {
  const [query, setQuery] = useState('');
  const [formatFilter, setFormatFilter] = useState<FormatFilter>('All');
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

      if (mode === 'search' || mode === 'watchlist') {
        if (formatFilter === 'Movies' && item.type !== 'movie') return false;
        if (
          formatFilter === 'Series' &&
          (item.type !== 'series' || item.videoType === 'youtube-playlist')
        ) {
          return false;
        }
        if (
          formatFilter === 'Playlists' &&
          item.videoType !== 'youtube-playlist'
        ) {
          return false;
        }
      }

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
  }, [
    items,
    mode,
    watchlistIds,
    formatFilter,
    selectedLanguage,
    selectedGenre,
    query,
  ]);

  const headings: Record<
    Exclude<NavTab, 'home' | 'collections'>,
    { title: string; subtitle: string }
  > = {
    movies: {
      title: 'Movies',
      subtitle:
        'Feature films, indie premieres, and curated cinema in Hindi & English',
    },
    series: {
      title: 'Web Series & Playlists',
      subtitle:
        'Binge-ready original campus dramas, thrillers, and curated series playlists',
    },
    search: {
      title: 'Search & Discover',
      subtitle:
        'Filter instantly by title, format, genre, or audio language',
    },
    watchlist: {
      title: 'My List',
      subtitle: 'Your saved watchlist and active playback history',
    },
  };

  return (
    <div className="min-h-screen pt-24 pb-28 animate-view-in">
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
              upvotedIds={upvotedIds}
              upvoteCounts={upvoteCounts}
              onSelect={onSelect}
              onPlay={onPlay}
              onToggleWatchlist={onToggleWatchlist}
              onToggleUpvote={onToggleUpvote}
              onHoverMedia={onHoverMedia}
              continueEntries={continueMap}
              onRemoveContinue={onRemoveContinue}
            />
          </div>
        )}

        {/* Search & Filter Toolbar */}
        <div className="space-y-4 mb-8">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            {/* Search Box with Voice Search */}
            <div className="relative flex-1 max-w-xl">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#9CA3AF]" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                autoFocus={mode === 'search'}
                placeholder="Search titles, genres, or cast..."
                aria-label="Search titles, genres, or cast"
                className="w-full h-11 pl-10 pr-20 rounded-xl bg-white/[0.05] backdrop-blur-xl border border-white/10 text-sm text-white placeholder-[#9CA3AF] focus:outline-none focus:border-[var(--accent-primary)] transition-colors"
              />
              <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label="Clear search"
                    className="h-7 w-7 rounded-md flex items-center justify-center text-[#9CA3AF] hover:text-white cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
                <VoiceSearchButton onTranscript={(text) => setQuery(text)} />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {/* Format Filter Pills (All, Movies, Series, Playlists) */}
              {(mode === 'search' || mode === 'watchlist') && (
                <div
                  className="flex items-center gap-1 p-1 rounded-xl bg-white/[0.05] backdrop-blur-xl border border-white/10"
                  role="group"
                  aria-label="Filter by format"
                >
                  {FORMAT_FILTERS.map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => setFormatFilter(fmt)}
                      className={`min-h-[36px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        formatFilter === fmt
                          ? 'bg-white text-[#0A0A0C]'
                          : 'text-[#9CA3AF] hover:text-white'
                      }`}
                    >
                      {fmt}
                    </button>
                  ))}
                </div>
              )}

              {/* Language Filter */}
              <div
                className="flex items-center gap-1 p-1 rounded-xl bg-white/[0.05] backdrop-blur-xl border border-white/10"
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
                        ? 'bg-[var(--accent-primary)] text-white shadow-[0_0_16px_var(--accent-glow)]'
                        : 'text-[#9CA3AF] hover:text-white'
                    }`}
                  >
                    {lang}
                  </button>
                ))}
              </div>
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
                className={`min-h-[38px] px-4 py-1.5 rounded-lg text-xs sm:text-sm font-medium border backdrop-blur-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedGenre === genre
                    ? 'bg-white text-[#0A0A0C] border-white font-semibold'
                    : 'bg-white/[0.05] text-zinc-300 border-white/10 hover:border-white/25 hover:text-white'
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
          {(query ||
            formatFilter !== 'All' ||
            selectedGenre !== 'All' ||
            selectedLanguage !== 'All') && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setFormatFilter('All');
                setSelectedGenre('All');
                setSelectedLanguage('All');
              }}
              className="text-[var(--accent-primary)] hover:underline font-medium cursor-pointer"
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
                  hasUpvoted={upvotedIds?.includes(item.id) ?? false}
                  upvoteCount={upvoteCounts?.[item.id] ?? 0}
                  onSelect={onSelect}
                  onPlay={onPlay}
                  onToggleWatchlist={onToggleWatchlist}
                  onToggleUpvote={onToggleUpvote}
                  onHoverMedia={onHoverMedia}
                />
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl bg-white/[0.04] backdrop-blur-xl border border-white/10 p-10 sm:p-14 text-center max-w-lg mx-auto my-8">
            <Bookmark className="h-9 w-9 text-[#9CA3AF] mx-auto mb-3" />
            <h2 className="font-display text-xl font-bold text-white mb-1.5">
              {mode === 'watchlist'
                ? 'Your list is empty'
                : 'No matching titles found'}
            </h2>
            <p className="text-sm text-[#9CA3AF] mb-5">
              {mode === 'watchlist'
                ? 'Bookmark movies or series from the catalog to build your personal watchlist.'
                : 'Try adjusting your search query, format, genre, or language filter.'}
            </p>
            <button
              type="button"
              onClick={onGoHome}
              className="min-h-[44px] px-5 py-2.5 rounded-lg bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              Explore Featured Titles
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
