import { useEffect, useRef, useState } from 'react';
import { Check, Flame, Play, Plus, Share2, ThumbsUp, X } from 'lucide-react';
import {
  buildMediaSharePayload,
  triggerNativeShareOrCopy,
} from '../services/shareService';
import { parseEpisodeBadge } from '../services/youtubeService';
import { ContinueWatchingEntry, MediaItem } from '../types/media';
import { triggerHaptic } from '../utils/haptics';
import { MediaImage } from './MediaImage';

interface MediaCardProps {
  item: MediaItem;
  isSaved: boolean;
  hasUpvoted?: boolean;
  upvoteCount?: number;
  onSelect: (item: MediaItem) => void;
  onPlay: (item: MediaItem) => void;
  onToggleWatchlist: (id: string) => void;
  onToggleUpvote?: (id: string) => void;
  onHoverMedia?: (item: MediaItem | null) => void;
  continueEntry?: ContinueWatchingEntry;
  onRemoveContinue?: (mediaId: string) => void;
  cardWidthClass?: string;
}

interface TiltState {
  rx: number;
  ry: number;
  gx: number;
  gy: number;
  active: boolean;
}

const INITIAL_TILT: TiltState = {
  rx: 0,
  ry: 0,
  gx: 50,
  gy: 50,
  active: false,
};

function canUseDesktopHover(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(hover: hover) and (pointer: fine)').matches &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

function formatRemainingBadge(entry: ContinueWatchingEntry): string {
  if (entry.episodeNumber) {
    return `S1 · E${entry.episodeNumber}`;
  }
  const remainingSec = Math.max(
    0,
    (entry.durationSeconds || 0) - (entry.progressSeconds || 0)
  );
  if (remainingSec > 60) {
    return `${Math.ceil(remainingSec / 60)}m left`;
  }
  return `${entry.progressPercent}%`;
}

export function MediaCard({
  item,
  isSaved,
  hasUpvoted = false,
  upvoteCount = 0,
  onSelect,
  onPlay,
  onToggleWatchlist,
  onToggleUpvote,
  onHoverMedia,
  continueEntry,
  onRemoveContinue,
  cardWidthClass,
}: MediaCardProps) {
  const [popping, setPopping] = useState(false);
  const [tilt, setTilt] = useState<TiltState>(INITIAL_TILT);
  const [isPreviewExpanded, setIsPreviewExpanded] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);
  const cardSurfaceRef = useRef<HTMLDivElement>(null);
  const hoverTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (hoverTimerRef.current !== null) {
        window.clearTimeout(hoverTimerRef.current);
      }
    };
  }, []);

  const handlePointerMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!canUseDesktopHover() || !cardSurfaceRef.current) return;
    const rect = cardSurfaceRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const rx = (0.5 - py) * 12;
    const ry = (px - 0.5) * 12;
    setTilt({
      rx: Math.max(-7, Math.min(7, rx)),
      ry: Math.max(-7, Math.min(7, ry)),
      gx: Math.round(px * 100),
      gy: Math.round(py * 100),
      active: true,
    });
  };

  const handlePointerEnter = () => {
    onHoverMedia?.(item);
    if (canUseDesktopHover() && !continueEntry) {
      if (hoverTimerRef.current !== null) {
        window.clearTimeout(hoverTimerRef.current);
      }
      hoverTimerRef.current = window.setTimeout(() => {
        setIsPreviewExpanded(true);
      }, 380);
    }
  };

  const handlePointerLeave = () => {
    if (hoverTimerRef.current !== null) {
      window.clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
    setIsPreviewExpanded(false);
    setTilt(INITIAL_TILT);
    onHoverMedia?.(null);
  };

  const handleArticleBlur = (e: React.FocusEvent<HTMLElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
      handlePointerLeave();
    }
  };

  const handleUpvoteClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!onToggleUpvote) return;
    triggerHaptic(14);
    setPopping(true);
    onToggleUpvote(item.id);
    window.setTimeout(() => setPopping(false), 320);
  };

  const handleQuickShare = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const payload = buildMediaSharePayload({
      mediaId: item.id,
      title: item.title,
      tagline: item.description.slice(0, 80),
    });
    const res = await triggerNativeShareOrCopy({
      title: `${item.title} — CampusStream`,
      text: payload.text,
      url: payload.url,
    });
    if (res === 'copied') {
      setCopiedShare(true);
      window.setTimeout(() => setCopiedShare(false), 1800);
    }
  };

  const tiltStyle: React.CSSProperties = tilt.active
    ? {
        transform: `perspective(900px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) scale3d(${
          isPreviewExpanded ? 1.05 : 1.03
        }, ${isPreviewExpanded ? 1.05 : 1.03}, 1.03)`,
        transition: 'transform 130ms ease-out',
        willChange: 'transform',
      }
    : {
        transform:
          'perspective(900px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)',
        transition: 'transform 260ms cubic-bezier(0.16, 1, 0.3, 1)',
      };

  if (continueEntry) {
    const badgeLabel = formatRemainingBadge(continueEntry);
    return (
      <article
        onMouseEnter={handlePointerEnter}
        onMouseLeave={handlePointerLeave}
        onFocus={handlePointerEnter}
        onBlur={handleArticleBlur}
        onClick={() => onHoverMedia?.(item)}
        className="group relative flex-none w-[264px] sm:w-[304px] rounded-xl bg-white/[0.04] backdrop-blur-md border border-white/10 overflow-hidden transition-all duration-200 ease-out hover:border-white/25 hover:scale-[1.02]"
      >
        <div
          ref={cardSurfaceRef}
          onMouseMove={handlePointerMove}
          onMouseLeave={() => setTilt(INITIAL_TILT)}
          style={tiltStyle}
          onClick={() => {
            onHoverMedia?.(item);
            onPlay(item);
          }}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onHoverMedia?.(item);
              onPlay(item);
            }
          }}
          className="relative aspect-video w-full overflow-hidden cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
        >
          <MediaImage
            src={item.backdropUrl}
            alt={item.title}
            title={item.title}
            className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-105"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-transparent"
          />

          {/* Glossy Glare Sheen */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 transition-opacity duration-200"
            style={{
              opacity: tilt.active ? 1 : 0,
              background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,255,255,0.2) 0%, rgba(255,255,255,0.04) 40%, transparent 68%)`,
            }}
          />

          {/* Center Play Affordance */}
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="h-11 w-11 rounded-full bg-[var(--accent-primary)] text-white flex items-center justify-center shadow-[0_0_22px_var(--accent-glow)] transition-transform duration-200 group-hover:scale-110">
              <Play className="h-4 w-4 fill-current ml-0.5" />
            </span>
          </div>

          {/* Clean Mini Episode / Remaining Time Badge */}
          <span className="absolute bottom-2.5 left-2.5 px-2 py-0.5 rounded-md bg-black/70 backdrop-blur-md border border-white/10 text-[11px] font-mono font-semibold text-white tabular-nums">
            {badgeLabel}
          </span>

          {/* Thin Glowing Gradient Progress Bar */}
          <div className="absolute bottom-0 left-0 right-0 h-1.5 bg-white/15">
            <div
              className="h-full transition-all duration-300 shadow-[0_0_12px_var(--accent-glow)]"
              style={{
                width: `${continueEntry.progressPercent}%`,
                background:
                  'linear-gradient(90deg, var(--accent-primary) 0%, var(--accent-secondary) 100%)',
              }}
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

        <div className="p-3.5 flex items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={() => {
              onHoverMedia?.(item);
              onSelect(item);
            }}
            className="text-left min-w-0 flex-1 cursor-pointer"
          >
            <h3 className="text-sm font-semibold text-white truncate hover:text-[var(--accent-primary)] transition-colors">
              {item.title}
            </h3>
            <p className="text-xs text-[#9CA3AF] truncate mt-0.5 tabular-nums">
              {continueEntry.episodeNumber
                ? `Ep ${continueEntry.episodeNumber} · ${continueEntry.episodeTitle || ''}`
                : `${item.year} · ${item.language}`}{' '}
              · {continueEntry.progressPercent}%
            </p>
          </button>

          <button
            type="button"
            onClick={() => {
              onHoverMedia?.(item);
              onPlay(item);
            }}
            className="min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white text-xs font-semibold shrink-0 transition-colors cursor-pointer"
          >
            <Play className="h-3 w-3 fill-current" />
            <span>Resume</span>
          </button>
        </div>
      </article>
    );
  }

  const detectedEpisode = parseEpisodeBadge(item.title);

  return (
    <article
      onMouseEnter={handlePointerEnter}
      onMouseLeave={handlePointerLeave}
      onFocus={handlePointerEnter}
      onBlur={handleArticleBlur}
      onClick={() => onHoverMedia?.(item)}
      className={`group relative flex-none flex flex-col transition-all duration-200 ${
        isPreviewExpanded ? 'z-30' : 'z-10'
      } ${cardWidthClass || 'w-[152px] sm:w-[180px] md:w-[196px]'}`}
    >
      <div
        ref={cardSurfaceRef}
        onMouseMove={handlePointerMove}
        onMouseLeave={() => setTilt(INITIAL_TILT)}
        style={tiltStyle}
        className={`relative aspect-[3/4] w-full rounded-xl bg-white/[0.04] border overflow-hidden shadow-[0_12px_32px_rgba(0,0,0,0.45)] transition-colors duration-200 ${
          isPreviewExpanded
            ? 'border-white/30 shadow-[0_20px_48px_rgba(0,0,0,0.85)]'
            : 'border-white/10 group-hover:border-white/25'
        }`}
      >
        <button
          type="button"
          onClick={() => {
            onHoverMedia?.(item);
            onSelect(item);
          }}
          className="block h-full w-full text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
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
            className={`absolute inset-0 transition-opacity duration-200 ${
              isPreviewExpanded
                ? 'bg-gradient-to-t from-black/95 via-black/55 to-transparent opacity-100'
                : 'bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-60 group-hover:opacity-90'
            }`}
          />
        </button>

        {/* Auto-Detected Episode Badge (S1 · E4) */}
        {detectedEpisode && (
          <span className="pointer-events-none absolute top-2.5 left-2.5 z-10 px-2 py-0.5 rounded-md bg-black/75 backdrop-blur-md border border-white/15 text-[10px] font-mono font-semibold text-white tabular-nums">
            {detectedEpisode.badge}
          </span>
        )}

        {/* Glossy 3D Parallax Glare / Sheen */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-200"
          style={{
            opacity: tilt.active ? 1 : 0,
            background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,255,255,0.24) 0%, rgba(255,255,255,0.06) 34%, transparent 66%)`,
          }}
        />

        {/* Desktop Delayed Hover Preview Popup (0.38s hover) or Immediate Action Bar */}
        <div
          className={`absolute bottom-0 left-0 right-0 z-10 p-2.5 transition-all duration-200 ${
            isPreviewExpanded
              ? 'opacity-100 translate-y-0 bg-gradient-to-t from-[#07080F]/95 via-[#07080F]/85 to-transparent pt-6'
              : 'opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 focus-within:opacity-100'
          }`}
        >
          <div className="flex items-center justify-between gap-1">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                triggerHaptic(15);
                onHoverMedia?.(item);
                onPlay(item);
              }}
              aria-label={`Play ${item.title}`}
              className="h-8 px-2.5 rounded-lg bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white text-xs font-semibold inline-flex items-center gap-1 shadow-lg cursor-pointer shrink-0"
            >
              <Play className="h-3 w-3 fill-current" />
              <span>Play</span>
            </button>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  triggerHaptic(10);
                  onToggleWatchlist(item.id);
                }}
                title={isSaved ? 'Remove from My List' : 'Add to My List'}
                aria-label={
                  isSaved
                    ? `Remove ${item.title} from My List`
                    : `Add ${item.title} to My List`
                }
                className="h-8 w-8 rounded-lg bg-black/70 hover:bg-black/90 backdrop-blur-md border border-white/15 text-white flex items-center justify-center cursor-pointer"
              >
                {isSaved ? (
                  <Check className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                ) : (
                  <Plus className="h-3.5 w-3.5" />
                )}
              </button>

              {onToggleUpvote && (
                <button
                  type="button"
                  onClick={handleUpvoteClick}
                  title={`Upvote (${upvoteCount})`}
                  aria-label={`Upvote ${item.title}`}
                  className={`h-8 px-1.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors backdrop-blur-md ${
                    popping ? 'animate-upvote-pop' : ''
                  } ${
                    hasUpvoted
                      ? 'bg-[var(--accent-primary)]/90 border-[var(--accent-primary)] text-white'
                      : 'bg-black/70 hover:bg-black/90 border-white/15 text-zinc-200'
                  }`}
                >
                  <ThumbsUp className="h-3 w-3" />
                  {upvoteCount > 0 && (
                    <span className="tabular-nums text-[11px]">
                      {upvoteCount}
                    </span>
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={handleQuickShare}
                title="Share"
                aria-label={`Share ${item.title}`}
                className="h-8 w-8 rounded-lg bg-black/70 hover:bg-black/90 backdrop-blur-md border border-white/15 text-zinc-200 hover:text-white flex items-center justify-center cursor-pointer"
              >
                {copiedShare ? (
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <Share2 className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
          </div>

          {isPreviewExpanded && (
            <p className="mt-2 text-[11px] leading-snug text-zinc-200/95 line-clamp-1 animate-view-in">
              {item.description}
            </p>
          )}
        </div>
      </div>

      {/* Clean Unboxed Metadata + Upvote Indicator Below Poster */}
      <div className="mt-2.5 flex items-start justify-between gap-2">
        <button
          type="button"
          onClick={() => {
            onHoverMedia?.(item);
            onSelect(item);
          }}
          className="text-left min-w-0 flex-1 cursor-pointer focus-visible:outline-none focus-visible:underline"
        >
          <h3 className="text-sm font-semibold text-white truncate group-hover:text-[var(--accent-primary)] transition-colors">
            {item.title}
          </h3>
          <div className="flex items-center gap-1.5 text-xs text-[#9CA3AF] mt-0.5 truncate tabular-nums">
            <span>{item.year}</span>
            <span aria-hidden="true">·</span>
            <span>
              {item.videoType === 'youtube-playlist' ? 'Playlist' : item.genre}
            </span>
            <span aria-hidden="true">·</span>
            <span className="text-amber-400">★ {item.rating}</span>
          </div>
        </button>

        {onToggleUpvote && (
          <button
            type="button"
            onClick={handleUpvoteClick}
            aria-label={`Upvote ${item.title}`}
            className={`mt-0.5 inline-flex items-center gap-1 text-xs font-medium tabular-nums shrink-0 cursor-pointer transition-colors ${
              popping ? 'animate-upvote-pop' : ''
            } ${
              hasUpvoted
                ? 'text-[var(--accent-primary)]'
                : 'text-[#9CA3AF] hover:text-white'
            }`}
          >
            <Flame className="h-3.5 w-3.5" />
            <span>{upvoteCount}</span>
          </button>
        )}
      </div>
    </article>
  );
}
