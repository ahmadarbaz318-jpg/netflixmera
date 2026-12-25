import { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Flame,
  Play,
  Share2,
  Sparkles,
  X,
} from 'lucide-react';
import {
  buildWhatsAppHref,
  getShareOrigin,
  triggerNativeShareOrCopy,
} from '../services/shareService';
import { ContinueWatchingEntry, MediaItem, UserProfile } from '../types/media';
import { MediaImage } from './MediaImage';
import { ProfileAvatar } from './ProfileAvatar';
import { WhatsAppIcon } from './WhatsAppIcon';

interface CampusWrappedModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: UserProfile;
  catalog: MediaItem[];
  continueEntries: ContinueWatchingEntry[];
  watchlistIds: string[];
  upvotedIds: string[];
  momentsCount: number;
  onPlayTitle?: (item: MediaItem) => void;
}

const STORY_SLIDES = ['Overview', 'Top Genre', 'Most Watched', 'Persona'];

function formatWatchTime(totalSeconds: number): string {
  const mins = Math.max(1, Math.round(totalSeconds / 60));
  if (mins < 60) return `${mins} min`;
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem > 0 ? `${hrs}h ${rem}m` : `${hrs}h`;
}

function getPersona(
  topGenre: string,
  seriesCount: number,
  totalSeconds: number
): { title: string; subtitle: string; badgeNote: string } {
  if (topGenre === 'Comedy') {
    return {
      title: 'Gokuldham Regular',
      subtitle:
        'You treat stress like a commercial break and queue laughs faster than hostel Wi-Fi drops.',
      badgeNote: 'Top Comedy Streamer',
    };
  }
  if (seriesCount >= 2 || totalSeconds >= 1800) {
    return {
      title: 'Midnight Binge Architect',
      subtitle:
        'Just one more episode is your signature philosophy after 1 AM.',
      badgeNote: 'Marathon Watcher',
    };
  }
  if (topGenre === 'Thriller' || topGenre === 'Sci-Fi') {
    return {
      title: '2 AM Plot-Twist Hunter',
      subtitle:
        'Dark rooms, high-stakes mysteries, and mind-bending sci-fi fuel your late nights.',
      badgeNote: 'Genre Explorer',
    };
  }
  if (topGenre === 'Documentary' || topGenre === 'Music') {
    return {
      title: '4K Wanderlust Soul',
      subtitle:
        'Scenic mountain drives, ambient beats, and zero rush define your stream vibe.',
      badgeNote: 'Chill Curator',
    };
  }
  return {
    title: 'Campus Cinema Curator',
    subtitle:
      'Balanced taste across indie shorts, blockbusters, and hidden public-domain gems.',
    badgeNote: 'All-Round Cinephile',
  };
}

export function CampusWrappedModal({
  isOpen,
  onClose,
  profile,
  catalog,
  continueEntries,
  watchlistIds,
  upvotedIds,
  momentsCount,
  onPlayTitle,
}: CampusWrappedModalProps) {
  const [slideIndex, setSlideIndex] = useState(0);
  const [copiedSummary, setCopiedSummary] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setSlideIndex(0);
      setCopiedSummary(false);
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight') {
        setSlideIndex((prev) => Math.min(STORY_SLIDES.length - 1, prev + 1));
      } else if (e.key === 'ArrowLeft') {
        setSlideIndex((prev) => Math.max(0, prev - 1));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const stats = useMemo(() => {
    let totalSeconds = 0;
    const genreScores = new Map<string, number>();
    let topEntry: ContinueWatchingEntry | null = null;
    let topEntrySeconds = -1;
    let seriesCount = 0;

    for (const entry of continueEntries) {
      const epProgressValues = entry.episodeProgress
        ? Object.values(entry.episodeProgress)
        : [];
      const entrySeconds =
        epProgressValues.length > 0
          ? epProgressValues.reduce((acc, ep) => acc + (ep.progressSeconds || 0), 0)
          : entry.progressSeconds || 0;

      totalSeconds += entrySeconds;

      if (entrySeconds > topEntrySeconds) {
        topEntrySeconds = entrySeconds;
        topEntry = entry;
      }

      const media = catalog.find((m) => m.id === entry.mediaId);
      if (media) {
        if (media.type === 'series') seriesCount += 1;
        const genres = media.genres?.length ? media.genres : [media.genre];
        genres.forEach((g) => {
          genreScores.set(g, (genreScores.get(g) || 0) + 3);
        });
      }
    }

    for (const id of watchlistIds) {
      const media = catalog.find((m) => m.id === id);
      if (media) {
        const genres = media.genres?.length ? media.genres : [media.genre];
        genres.forEach((g) => {
          genreScores.set(g, (genreScores.get(g) || 0) + 1.5);
        });
      }
    }

    for (const id of upvotedIds) {
      const media = catalog.find((m) => m.id === id);
      if (media) {
        const genres = media.genres?.length ? media.genres : [media.genre];
        genres.forEach((g) => {
          genreScores.set(g, (genreScores.get(g) || 0) + 2);
        });
      }
    }

    let topGenre = 'Sci-Fi';
    let topGenreScore = -1;
    genreScores.forEach((score, g) => {
      if (score > topGenreScore) {
        topGenreScore = score;
        topGenre = g;
      }
    });

    const mostWatchedItem =
      (topEntry && catalog.find((m) => m.id === topEntry.mediaId)) ||
      catalog.find((m) => watchlistIds.includes(m.id)) ||
      catalog[0] ||
      null;

    const favoritesCount = new Set([...watchlistIds, ...upvotedIds]).size;
    const streakDays = Math.max(
      1,
      continueEntries.length + Math.min(4, upvotedIds.length)
    );
    const persona = getPersona(topGenre, seriesCount, totalSeconds);

    return {
      totalSeconds,
      watchTimeLabel: totalSeconds > 0 ? formatWatchTime(totalSeconds) : '0 min',
      titlesWatched: continueEntries.length,
      topGenre,
      mostWatchedItem,
      favoritesCount,
      streakDays,
      persona,
    };
  }, [catalog, continueEntries, watchlistIds, upvotedIds]);

  if (!isOpen) return null;

  const shareOrigin = getShareOrigin();
  const summaryText = [
    `CampusStream Wrapped — ${profile.name}`,
    `Persona: ${stats.persona.title}`,
    `Total Watch Time: ${stats.watchTimeLabel} (${stats.titlesWatched} titles)`,
    `Top Genre: ${stats.topGenre}`,
    stats.mostWatchedItem
      ? `Most Watched: ${stats.mostWatchedItem.title}`
      : '',
    `Streak: ${stats.streakDays} sessions · Saved & Upvoted: ${stats.favoritesCount}`,
    `Stream yours at ${shareOrigin}`,
  ]
    .filter(Boolean)
    .join('\n');

  const whatsappWrappedHref = buildWhatsAppHref(summaryText);

  const handleCopySummary = async () => {
    const result = await triggerNativeShareOrCopy({
      title: `${profile.name}'s CampusStream Wrapped`,
      text: summaryText,
      url: shareOrigin,
      clipboardText: summaryText,
    });
    if (result === 'copied') {
      setCopiedSummary(true);
      window.setTimeout(() => setCopiedSummary(false), 2400);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-xl animate-view-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="wrapped-modal-title"
      onClick={onClose}
    >
      {/* Vertical Story Card Shell */}
      <div
        className="relative w-full max-w-[420px] min-h-[580px] max-h-[90vh] rounded-3xl overflow-hidden border border-white/15 bg-[#090910]/90 backdrop-blur-2xl shadow-[0_28px_90px_rgba(0,0,0,0.9)] flex flex-col justify-between p-5 sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Dynamic Story Glow Backdrop */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          <div
            className="absolute -top-24 -left-16 w-72 h-72 rounded-full blur-[95px] opacity-60 animate-aurora-1"
            style={{ backgroundColor: 'var(--ambient-a)' }}
          />
          <div
            className="absolute -bottom-24 -right-16 w-72 h-72 rounded-full blur-[95px] opacity-55 animate-aurora-2"
            style={{ backgroundColor: 'var(--ambient-b)' }}
          />
          <div className="film-grain-overlay absolute inset-0" />
        </div>

        {/* Top Story Progress Bars & Header */}
        <div className="relative z-10 space-y-4">
          <div className="grid grid-cols-4 gap-1.5">
            {STORY_SLIDES.map((label, idx) => (
              <button
                key={label}
                type="button"
                aria-label={`Jump to ${label}`}
                onClick={() => setSlideIndex(idx)}
                className="h-1.5 rounded-full overflow-hidden bg-white/15 cursor-pointer"
              >
                <div
                  className={`h-full transition-all duration-300 ${
                    idx <= slideIndex
                      ? 'w-full bg-[var(--accent-primary)]'
                      : 'w-0 bg-transparent'
                  }`}
                />
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <ProfileAvatar
                avatarId={profile.avatarId}
                name={profile.name}
                size="sm"
              />
              <div className="min-w-0">
                <p
                  id="wrapped-modal-title"
                  className="font-display text-sm font-bold text-white truncate"
                >
                  {profile.name}&apos;s Campus Wrapped
                </p>
                <p className="text-[11px] text-zinc-300/80">
                  {STORY_SLIDES[slideIndex]} · Story {slideIndex + 1}/4
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Campus Wrapped"
              className="h-9 w-9 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer shrink-0"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Story Slide Body */}
        <div className="relative z-10 flex-1 flex flex-col justify-center py-6">
          {slideIndex === 0 && (
            <div key="slide-0" className="space-y-6 animate-view-in">
              <div>
                <p className="text-xs font-medium text-[var(--accent-primary)] mb-1">
                  Total Screen Time
                </p>
                <div className="font-display text-5xl sm:text-6xl font-extrabold text-white tracking-tight tabular-nums">
                  {stats.watchTimeLabel}
                </div>
                <p className="text-sm text-zinc-300 mt-2">
                  Logged across{' '}
                  <span className="font-semibold text-white tabular-nums">
                    {stats.titlesWatched}
                  </span>{' '}
                  {stats.titlesWatched === 1 ? 'title' : 'titles'} in your local
                  watch history.
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div className="rounded-2xl bg-white/[0.06] backdrop-blur-md border border-white/10 p-3.5">
                  <Clock className="h-4 w-4 text-[var(--accent-primary)] mb-2" />
                  <div className="font-display text-xl font-bold text-white tabular-nums">
                    {stats.streakDays}
                  </div>
                  <div className="text-[11px] text-zinc-300">Streak</div>
                </div>
                <div className="rounded-2xl bg-white/[0.06] backdrop-blur-md border border-white/10 p-3.5">
                  <Bookmark className="h-4 w-4 text-[var(--accent-primary)] mb-2" />
                  <div className="font-display text-xl font-bold text-white tabular-nums">
                    {watchlistIds.length}
                  </div>
                  <div className="text-[11px] text-zinc-300">In My List</div>
                </div>
                <div className="rounded-2xl bg-white/[0.06] backdrop-blur-md border border-white/10 p-3.5">
                  <Flame className="h-4 w-4 text-[var(--accent-primary)] mb-2" />
                  <div className="font-display text-xl font-bold text-white tabular-nums">
                    {upvotedIds.length + momentsCount}
                  </div>
                  <div className="text-[11px] text-zinc-300">Reactions</div>
                </div>
              </div>
            </div>
          )}

          {slideIndex === 1 && (
            <div key="slide-1" className="space-y-5 animate-view-in">
              <p className="text-xs font-medium text-[var(--accent-primary)]">
                Your Signature Sound &amp; Genre
              </p>
              <div className="font-display text-4xl sm:text-5xl font-extrabold text-white tracking-tight">
                {stats.topGenre}
              </div>
              <p className="text-sm text-zinc-200 leading-relaxed">
                Weighted across your playback sessions, saved My List titles,
                and 🔥 upvotes — {stats.topGenre} leads your personal CampusStream
                rotation.
              </p>
              <div className="rounded-2xl bg-white/[0.06] border border-white/10 p-4 flex items-center justify-between text-xs text-zinc-200 tabular-nums">
                <span>Saved + Upvoted Favorites</span>
                <span className="font-mono font-bold text-white text-sm">
                  {stats.favoritesCount} titles
                </span>
              </div>
            </div>
          )}

          {slideIndex === 2 && (
            <div key="slide-2" className="space-y-4 animate-view-in">
              <p className="text-xs font-medium text-[var(--accent-primary)]">
                Most Watched Title
              </p>
              {stats.mostWatchedItem ? (
                <div className="rounded-2xl bg-white/[0.06] backdrop-blur-md border border-white/15 overflow-hidden">
                  <div className="relative aspect-video w-full">
                    <MediaImage
                      src={stats.mostWatchedItem.backdropUrl}
                      alt={stats.mostWatchedItem.title}
                      title={stats.mostWatchedItem.title}
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
                  </div>
                  <div className="p-4 space-y-2">
                    <h3 className="font-display text-xl font-bold text-white">
                      {stats.mostWatchedItem.title}
                    </h3>
                    <p className="text-xs text-zinc-300 tabular-nums">
                      {stats.mostWatchedItem.year} ·{' '}
                      {stats.mostWatchedItem.genre} · ★{' '}
                      {stats.mostWatchedItem.rating}
                    </p>
                    {onPlayTitle && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onPlayTitle(stats.mostWatchedItem!);
                        }}
                        className="mt-2 w-full min-h-[40px] inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white text-xs font-semibold cursor-pointer"
                      >
                        <Play className="h-3.5 w-3.5 fill-current" />
                        <span>Rewatch Now</span>
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <p className="text-sm text-zinc-300">
                  Start watching a movie or series to unlock your top title!
                </p>
              )}
            </div>
          )}

          {slideIndex === 3 && (
            <div key="slide-3" className="space-y-5 text-center animate-view-in">
              <div className="mx-auto h-16 w-16 rounded-2xl bg-[var(--accent-primary)]/20 border border-[var(--accent-primary)]/50 flex items-center justify-center shadow-[0_0_32px_var(--accent-glow)]">
                <Award className="h-8 w-8 text-[var(--accent-primary)]" />
              </div>
              <div>
                <p className="text-xs font-medium text-zinc-300 mb-1">
                  {stats.persona.badgeNote}
                </p>
                <h3 className="font-display text-3xl font-extrabold text-white tracking-tight text-balance">
                  {stats.persona.title}
                </h3>
                <p className="text-sm text-zinc-200 leading-relaxed mt-3">
                  {stats.persona.subtitle}
                </p>
              </div>
              <div className="rounded-xl bg-white/[0.06] border border-white/10 p-3 text-xs text-zinc-300 flex items-center justify-center gap-2 tabular-nums">
                <Sparkles className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                <span>
                  {stats.watchTimeLabel} · {stats.topGenre} · {momentsCount}{' '}
                  scene bookmarks
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Controls: Story Navigation & Share */}
        <div className="relative z-10 space-y-2.5 pt-3 border-t border-white/10">
          <a
            href={whatsappWrappedHref}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full min-h-[42px] px-4 rounded-xl bg-[#25D366] hover:bg-[#1EBE5D] text-[#050508] text-xs font-bold inline-flex items-center justify-center gap-2 shadow-[0_0_24px_rgba(37,211,102,0.3)] transition-colors"
          >
            <WhatsAppIcon className="h-4 w-4" />
            <span>Share on WhatsApp</span>
          </a>

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              disabled={slideIndex === 0}
              onClick={() => setSlideIndex((prev) => Math.max(0, prev - 1))}
              className="min-h-[40px] px-3.5 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] disabled:opacity-35 text-xs font-medium text-white inline-flex items-center gap-1 cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>Prev</span>
            </button>

            <button
              type="button"
              onClick={handleCopySummary}
              className="flex-1 min-h-[40px] px-4 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 shadow-[0_0_20px_var(--accent-glow)] cursor-pointer"
            >
              {copiedSummary ? (
                <>
                  <Check className="h-4 w-4" />
                  <span>Summary Copied!</span>
                </>
              ) : (
                <>
                  {typeof navigator !== 'undefined' && 'share' in navigator ? (
                    <Share2 className="h-3.5 w-3.5" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  <span>Share / Copy Summary</span>
                </>
              )}
            </button>

            <button
              type="button"
              disabled={slideIndex === STORY_SLIDES.length - 1}
              onClick={() =>
                setSlideIndex((prev) =>
                  Math.min(STORY_SLIDES.length - 1, prev + 1)
                )
              }
              className="min-h-[40px] px-3.5 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] disabled:opacity-35 text-xs font-medium text-white inline-flex items-center gap-1 cursor-pointer"
            >
              <span>Next</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
