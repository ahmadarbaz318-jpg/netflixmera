import { Check, Play, Plus, X } from 'lucide-react';
import { ContinueWatchingEntry, MediaItem } from '../types/media';
import { MediaImage } from './MediaImage';

interface MediaCardProps {
  item: MediaItem;
  isSaved: boolean;
  onSelect: (item: MediaItem) => void;
  onPlay: (item: MediaItem) => void;
  onToggleWatchlist: (id: string) => void;
  continueEntry?: ContinueWatchingEntry;
  onRemoveContinue?: (mediaId: string) => void;
}

export function MediaCard({
  item,
  isSaved,
  onSelect,
  onPlay,
  onToggleWatchlist,
  continueEntry,
  onRemoveContinue,
}: MediaCardProps) {
  if (continueEntry) {
    return (
      <article className="group relative flex-none w-[260px] sm:w-[300px] rounded-xl bg-[#141418] border border-white/[0.07] overflow-hidden transition-transform duration-200 ease-out hover:border-white/20">
        <div
          onClick={() => onPlay(item)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onPlay(item);
            }
          }}
          className="relative aspect-video w-full overflow-hidden cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914]"
        >
          <MediaImage
            src={item.backdropUrl}
            alt={item.title}
            title={item.title}
            className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-105"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent"
          />

          {/* Center Play Affordance */}
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="h-11 w-11 rounded-full bg-[#E50914]/90 text-white flex items-center justify-center shadow-[0_0_20px_rgba(229,9,20,0.45)] transition-transform duration-200 group-hover:scale-110">
              <Play className="h-4 w-4 fill-current ml-0.5" />
            </span>
          </div>

          {/* Progress Bar */}
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/20">
            <div
              className="h-full bg-[#E50914] transition-all duration-300"
              style={{ width: `${continueEntry.progressPercent}%` }}
            />
          </div>
        </div>

        {/* Remove from Continue Watching */}
        {onRemoveContinue && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onRemoveContinue(item.id);
            }}
            aria-label={`Remove ${item.title} from Continue Watching`}
            className="absolute top-2 right-2 h-8 w-8 rounded-lg bg-black/70 hover:bg-black text-zinc-300 hover:text-white flex items-center justify-center opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        )}

        <div className="p-3.5 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onSelect(item)}
            className="text-left min-w-0 flex-1 cursor-pointer"
          >
            <h3 className="text-sm font-semibold text-white truncate hover:text-[#E50914] transition-colors">
              {item.title}
            </h3>
            <p className="text-xs text-[#9CA3AF] truncate mt-0.5 tabular-nums">
              {continueEntry.episodeNumber
                ? `Ep ${continueEntry.episodeNumber} · ${continueEntry.episodeTitle || ''}`
                : `${item.year} · ${item.language}`}{' '}
              · {continueEntry.progressPercent}% watched
            </p>
          </button>
        </div>
      </article>
    );
  }

  return (
    <article className="group relative flex-none w-[152px] sm:w-[180px] md:w-[196px] flex flex-col">
      <div className="relative aspect-[3/4] w-full rounded-xl bg-[#141418] border border-white/[0.06] overflow-hidden">
        <button
          type="button"
          onClick={() => onSelect(item)}
          className="block h-full w-full text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914]"
          aria-label={`View details for ${item.title}`}
        >
          <MediaImage
            src={item.posterUrl}
            alt={`${item.title} poster`}
            title={item.title}
            className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-105"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-60 group-hover:opacity-90 transition-opacity duration-200"
          />
        </button>

        {/* Quick Actions on Hover */}
        <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity duration-200">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onPlay(item);
            }}
            aria-label={`Play ${item.title}`}
            className="h-9 px-3 rounded-lg bg-[#E50914] hover:bg-[#F41622] text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-lg cursor-pointer"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            <span>Play</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleWatchlist(item.id);
            }}
            aria-label={
              isSaved
                ? `Remove ${item.title} from My List`
                : `Add ${item.title} to My List`
            }
            className="h-9 w-9 rounded-lg bg-black/75 hover:bg-black border border-white/15 text-white flex items-center justify-center cursor-pointer"
          >
            {isSaved ? (
              <Check className="h-4 w-4 text-[#E50914]" />
            ) : (
              <Plus className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      {/* Clean Unboxed Metadata Below Poster */}
      <button
        type="button"
        onClick={() => onSelect(item)}
        className="mt-2.5 text-left cursor-pointer focus-visible:outline-none focus-visible:underline"
      >
        <h3 className="text-sm font-semibold text-white truncate group-hover:text-[#E50914] transition-colors">
          {item.title}
        </h3>
        <div className="flex items-center gap-1.5 text-xs text-[#9CA3AF] mt-0.5 truncate tabular-nums">
          <span>{item.year}</span>
          <span aria-hidden="true">·</span>
          <span>{item.genre}</span>
          <span aria-hidden="true">·</span>
          <span className="text-amber-400">★ {item.rating}</span>
        </div>
      </button>
    </article>
  );
}
