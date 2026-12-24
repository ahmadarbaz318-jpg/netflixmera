import { useEffect, useState } from 'react';
import { Check, Globe, Play, Plus, X } from 'lucide-react';
import { ContinueWatchingEntry, Episode, MediaItem } from '../types/media';
import { MediaImage } from './MediaImage';

interface MediaDetailModalProps {
  item: MediaItem | null;
  isSaved: boolean;
  continueEntry?: ContinueWatchingEntry;
  onClose: () => void;
  onPlay: (item: MediaItem, episode?: Episode) => void;
  onToggleWatchlist: (id: string) => void;
}

export function MediaDetailModal({
  item,
  isSaved,
  continueEntry,
  onClose,
  onPlay,
  onToggleWatchlist,
}: MediaDetailModalProps) {
  const [selectedLanguage, setSelectedLanguage] = useState<string>('');

  useEffect(() => {
    if (item) {
      setSelectedLanguage(item.language);
    }
  }, [item]);

  useEffect(() => {
    if (!item) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = '';
    };
  }, [item, onClose]);

  if (!item) return null;

  const languages =
    item.availableLanguages && item.availableLanguages.length > 0
      ? item.availableLanguages
      : [item.language];

  const genres =
    item.genres && item.genres.length > 0 ? item.genres : [item.genre];

  const resumeEpisode =
    item.type === 'series' && item.episodes && continueEntry?.episodeId
      ? item.episodes.find((ep) => ep.id === continueEntry.episodeId)
      : undefined;

  const primaryEpisode =
    resumeEpisode || (item.episodes && item.episodes[0]) || undefined;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-4 md:p-6 bg-black/80 backdrop-blur-sm animate-view-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-modal-title"
      onClick={onClose}
    >
      <div
        className="relative w-full h-full sm:h-auto sm:max-h-[90vh] max-w-4xl bg-[#141418] sm:rounded-2xl border-0 sm:border sm:border-white/10 overflow-y-auto shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close details"
          className="fixed sm:absolute top-4 right-4 z-20 min-h-[44px] min-w-[44px] rounded-full bg-black/70 hover:bg-black border border-white/15 text-white flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914]"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Backdrop Header */}
        <div className="relative aspect-video sm:aspect-[16/8] w-full overflow-hidden bg-[#0A0A0C]">
          <MediaImage
            src={item.backdropUrl}
            alt={item.title}
            title={item.title}
            className="h-full w-full object-cover"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#141418] via-[#141418]/50 to-transparent"
          />

          <div className="absolute bottom-0 left-0 right-0 p-5 sm:p-8">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm font-medium text-zinc-300 mb-2 tabular-nums">
              <span className="text-amber-400 font-semibold">
                ★ {item.rating}
              </span>
              <span aria-hidden="true" className="text-zinc-500">
                ·
              </span>
              <span>{item.year}</span>
              <span aria-hidden="true" className="text-zinc-500">
                ·
              </span>
              <span>{item.duration}</span>
              <span aria-hidden="true" className="text-zinc-500">
                ·
              </span>
              <span>{item.type === 'series' ? 'Web Series' : 'Feature Film'}</span>
            </div>

            <h2
              id="detail-modal-title"
              className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-white text-balance"
            >
              {item.title}
            </h2>
          </div>
        </div>

        {/* Body Content */}
        <div className="p-5 sm:p-8 space-y-6">
          {/* Primary Actions + Language Selector */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onPlay(item, primaryEpisode)}
                className="min-h-[44px] inline-flex items-center gap-2.5 px-6 py-2.5 rounded-lg bg-[#E50914] hover:bg-[#F41622] active:scale-[0.98] text-white font-semibold text-sm shadow-[0_0_24px_rgba(229,9,20,0.35)] transition-all cursor-pointer whitespace-nowrap"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>
                  {continueEntry
                    ? item.type === 'series' && continueEntry.episodeNumber
                      ? `Resume Episode ${continueEntry.episodeNumber}`
                      : `Resume (${continueEntry.progressPercent}%)`
                    : 'Play Full Video'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => onToggleWatchlist(item.id)}
                className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-white font-medium text-sm transition-colors cursor-pointer whitespace-nowrap"
              >
                {isSaved ? (
                  <>
                    <Check className="h-4 w-4 text-[#E50914]" />
                    <span>In My List</span>
                  </>
                ) : (
                  <>
                    <Plus className="h-4 w-4" />
                    <span>My List</span>
                  </>
                )}
              </button>
            </div>

            {/* Audio / Subtitle Language Selector */}
            <div className="flex items-center gap-2">
              <Globe className="h-4 w-4 text-[#9CA3AF] shrink-0" />
              <span className="text-xs text-[#9CA3AF] shrink-0">Audio:</span>
              <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0A0A0C] border border-white/[0.08]">
                {languages.map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => setSelectedLanguage(lang)}
                    className={`px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      selectedLanguage === lang
                        ? 'bg-[#E50914] text-white'
                        : 'text-[#9CA3AF] hover:text-white'
                    }`}
                  >
                    {lang}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Synopsis */}
          <p className="text-sm sm:text-base text-zinc-200 leading-relaxed max-w-3xl">
            {item.description}
          </p>

          {/* Editorial Credits & Genres */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-white/[0.08] text-sm">
            <div>
              <span className="text-xs font-medium text-[#9CA3AF] block mb-1">
                Genres
              </span>
              <p className="text-zinc-200 font-medium">
                {genres.join('  ·  ')}
              </p>
            </div>

            {item.director && (
              <div>
                <span className="text-xs font-medium text-[#9CA3AF] block mb-1">
                  Director
                </span>
                <p className="text-zinc-200 font-medium">{item.director}</p>
              </div>
            )}

            {item.cast && item.cast.length > 0 && (
              <div className="sm:col-span-2">
                <span className="text-xs font-medium text-[#9CA3AF] block mb-1">
                  Cast
                </span>
                <p className="text-zinc-200">
                  {item.cast.join('  ·  ')}
                </p>
              </div>
            )}
          </div>

          {/* Series Episode List */}
          {item.type === 'series' && item.episodes && item.episodes.length > 0 && (
            <div className="pt-5 border-t border-white/[0.08]">
              <div className="flex items-baseline justify-between mb-4">
                <h3 className="font-display text-lg font-bold text-white">
                  Episodes
                </h3>
                <span className="text-xs text-[#9CA3AF] tabular-nums">
                  {item.episodes.length} Episodes · Season 1
                </span>
              </div>

              <div className="divide-y divide-white/[0.06] rounded-xl bg-[#0A0A0C] border border-white/[0.06] overflow-hidden">
                {item.episodes.map((ep) => {
                  const isCurrentEpisode =
                    continueEntry?.episodeId === ep.id;
                  return (
                    <button
                      key={ep.id}
                      type="button"
                      onClick={() => onPlay(item, ep)}
                      className="w-full text-left p-4 sm:p-5 flex items-start sm:items-center justify-between gap-4 hover:bg-white/[0.04] transition-colors cursor-pointer group"
                    >
                      <div className="flex items-start gap-4 min-w-0">
                        <span className="font-mono text-sm font-semibold text-[#9CA3AF] group-hover:text-[#E50914] tabular-nums pt-0.5 shrink-0">
                          {String(ep.episodeNumber).padStart(2, '0')}
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2.5 flex-wrap">
                            <h4 className="text-sm sm:text-base font-semibold text-white group-hover:text-[#E50914] transition-colors">
                              {ep.title}
                            </h4>
                            <span className="text-xs text-[#9CA3AF] tabular-nums">
                              {ep.duration}
                            </span>
                            {isCurrentEpisode && (
                              <span className="text-xs font-medium text-[#E50914] tabular-nums">
                                · {continueEntry.progressPercent}% watched
                              </span>
                            )}
                          </div>
                          <p className="text-xs sm:text-sm text-[#9CA3AF] mt-1 line-clamp-2">
                            {ep.description}
                          </p>
                        </div>
                      </div>

                      <span className="h-10 w-10 rounded-full bg-white/[0.07] group-hover:bg-[#E50914] text-white flex items-center justify-center shrink-0 transition-colors">
                        <Play className="h-4 w-4 fill-current ml-0.5" />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
