import { useEffect, useState } from 'react';
import {
  Check,
  Flame,
  FolderPlus,
  Globe,
  Play,
  Plus,
  Share2,
  Trash2,
  X,
} from 'lucide-react';
import {
  buildMediaSharePayload,
  triggerNativeShareOrCopy,
} from '../services/shareService';
import {
  ContinueWatchingEntry,
  Episode,
  MediaItem,
  UserCollection,
} from '../types/media';
import { triggerHaptic } from '../utils/haptics';
import { MediaImage } from './MediaImage';
import { WhatsAppIcon } from './WhatsAppIcon';

interface MediaDetailModalProps {
  item: MediaItem | null;
  isSaved: boolean;
  hasUpvoted?: boolean;
  upvoteCount?: number;
  continueEntry?: ContinueWatchingEntry;
  collections?: UserCollection[];
  onToggleCollectionItem?: (collectionId: string, mediaId: string) => void;
  onCreateCollection?: (name: string, initialMediaId?: string) => void;
  onClose: () => void;
  onPlay: (item: MediaItem, episode?: Episode) => void;
  onToggleWatchlist: (id: string) => void;
  onToggleUpvote?: (id: string) => void;
  onDeleteUserItem?: (id: string) => void;
}

export function MediaDetailModal({
  item,
  isSaved,
  hasUpvoted = false,
  upvoteCount = 0,
  continueEntry,
  collections = [],
  onToggleCollectionItem,
  onCreateCollection,
  onClose,
  onPlay,
  onToggleWatchlist,
  onToggleUpvote,
  onDeleteUserItem,
}: MediaDetailModalProps) {
  const [selectedLanguage, setSelectedLanguage] = useState<string>('');
  const [popping, setPopping] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [collectionsMenuOpen, setCollectionsMenuOpen] = useState(false);
  const [newCollectionName, setNewCollectionName] = useState('');

  useEffect(() => {
    if (item) {
      setSelectedLanguage(item.language);
      setCopiedLink(false);
      setCollectionsMenuOpen(false);
      setNewCollectionName('');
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

  const typeLabel =
    item.videoType === 'youtube-playlist'
      ? 'YouTube Playlist'
      : item.type === 'series'
        ? 'Web Series'
        : 'Feature Film';

  const shortTagline =
    item.description.length > 92
      ? `${item.description.slice(0, 89).trim()}...`
      : item.description;

  const sharePayload = buildMediaSharePayload({
    mediaId: item.id,
    title: item.title,
    tagline: shortTagline,
  });

  const handleNativeShare = async () => {
    const result = await triggerNativeShareOrCopy({
      title: `${item.title} — CampusStream`,
      text: sharePayload.text,
      url: sharePayload.url,
    });
    if (result === 'copied') {
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2200);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-4 md:p-6 bg-black/75 backdrop-blur-md animate-view-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-modal-title"
      onClick={onClose}
    >
      <div
        className="relative w-full h-full sm:h-auto sm:max-h-[90vh] max-w-4xl bg-[#0D0D14]/85 backdrop-blur-2xl sm:rounded-2xl border-0 sm:border sm:border-white/15 overflow-y-auto shadow-[0_28px_80px_rgba(0,0,0,0.85)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close details"
          className="fixed sm:absolute top-4 right-4 z-20 min-h-[44px] min-w-[44px] rounded-full bg-black/70 hover:bg-black border border-white/15 text-white flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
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
              <span>{typeLabel}</span>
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
                onClick={() => {
                  triggerHaptic(15);
                  onPlay(item, primaryEpisode);
                }}
                className="min-h-[44px] inline-flex items-center gap-2.5 px-6 py-2.5 rounded-lg bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] active:scale-[0.98] text-white font-semibold text-sm shadow-[0_0_24px_var(--accent-glow)] transition-all cursor-pointer whitespace-nowrap"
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

              {onToggleCollectionItem && (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setCollectionsMenuOpen((prev) => !prev)}
                    aria-expanded={collectionsMenuOpen}
                    className={`min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border font-medium text-sm transition-colors cursor-pointer whitespace-nowrap ${
                      collections.some((c) => c.mediaIds.includes(item.id))
                        ? 'bg-[var(--accent-primary)]/20 border-[var(--accent-primary)] text-white'
                        : 'bg-white/[0.06] hover:bg-white/[0.12] border-white/10 text-white'
                    }`}
                  >
                    <FolderPlus className="h-4 w-4" />
                    <span>Collections</span>
                  </button>

                  {collectionsMenuOpen && (
                    <div className="absolute left-0 mt-2 w-72 rounded-2xl bg-[#0D0D14]/95 backdrop-blur-2xl border border-white/15 p-3 shadow-2xl z-40 space-y-2.5 animate-view-in">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-white">
                          Save to Collection
                        </span>
                        <button
                          type="button"
                          onClick={() => setCollectionsMenuOpen(false)}
                          aria-label="Close collections menu"
                          className="h-6 w-6 rounded hover:bg-white/10 text-zinc-400 hover:text-white flex items-center justify-center cursor-pointer"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      {collections.length > 0 ? (
                        <div className="max-h-44 overflow-y-auto space-y-1">
                          {collections.map((col) => {
                            const inCol = col.mediaIds.includes(item.id);
                            return (
                              <button
                                key={col.id}
                                type="button"
                                onClick={() =>
                                  onToggleCollectionItem(col.id, item.id)
                                }
                                className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                                  inCol
                                    ? 'bg-[var(--accent-primary)]/20 text-white'
                                    : 'text-zinc-200 hover:bg-white/10'
                                }`}
                              >
                                <span className="truncate">{col.name}</span>
                                <span className="flex items-center gap-1.5 shrink-0 text-[11px] text-zinc-400 tabular-nums">
                                  <span>{col.mediaIds.length}</span>
                                  {inCol && (
                                    <Check className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                                  )}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        <p className="text-[11px] text-[#9CA3AF]">
                          Create your first Hostel Night collection below.
                        </p>
                      )}

                      {onCreateCollection && (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            const trimmed = newCollectionName.trim();
                            if (!trimmed) return;
                            onCreateCollection(trimmed, item.id);
                            setNewCollectionName('');
                          }}
                          className="flex items-center gap-1.5 pt-2 border-t border-white/10"
                        >
                          <input
                            type="text"
                            value={newCollectionName}
                            onChange={(e) =>
                              setNewCollectionName(e.target.value)
                            }
                            maxLength={36}
                            placeholder="New collection..."
                            className="flex-1 h-8 px-2.5 rounded-lg bg-white/[0.06] border border-white/15 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-[var(--accent-primary)]"
                          />
                          <button
                            type="submit"
                            disabled={!newCollectionName.trim()}
                            className="h-8 px-2.5 rounded-lg bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] disabled:opacity-40 text-white text-xs font-semibold cursor-pointer shrink-0"
                          >
                            Add
                          </button>
                        </form>
                      )}
                    </div>
                  )}
                </div>
              )}

              {onToggleUpvote && (
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic(14);
                    setPopping(true);
                    onToggleUpvote(item.id);
                    window.setTimeout(() => setPopping(false), 320);
                  }}
                  className={`min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border font-medium text-sm transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                    popping ? 'animate-upvote-pop' : ''
                  } ${
                    hasUpvoted
                      ? 'bg-[var(--accent-primary)]/20 border-[var(--accent-primary)] text-white'
                      : 'bg-white/[0.06] hover:bg-white/[0.12] border-white/10 text-zinc-200'
                  }`}
                >
                  <Flame
                    className={`h-4 w-4 ${
                      hasUpvoted ? 'text-[var(--accent-primary)]' : ''
                    }`}
                  />
                  <span>{upvoteCount}</span>
                </button>
              )}

              <a
                href={sharePayload.whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#25D366] hover:bg-[#1EBE5D] active:scale-[0.98] text-[#050508] font-semibold text-sm shadow-[0_0_20px_rgba(37,211,102,0.28)] transition-all whitespace-nowrap"
              >
                <WhatsAppIcon className="h-4 w-4" />
                <span>Share on WhatsApp</span>
              </a>

              <button
                type="button"
                onClick={handleNativeShare}
                aria-label="Share or copy link"
                className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-white font-medium text-sm transition-colors cursor-pointer whitespace-nowrap"
              >
                {copiedLink ? (
                  <>
                    <Check className="h-4 w-4 text-emerald-400" />
                    <span>Link Copied</span>
                  </>
                ) : (
                  <>
                    <Share2 className="h-4 w-4" />
                    <span>Share</span>
                  </>
                )}
              </button>

              {item.userAdded && onDeleteUserItem && (
                <button
                  type="button"
                  onClick={() => {
                    onDeleteUserItem(item.id);
                    onClose();
                  }}
                  className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#E50914]/15 hover:bg-[#E50914]/25 border border-[#E50914]/35 text-[#FCA5A5] hover:text-white font-medium text-sm transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Trash2 className="h-4 w-4" />
                  <span>Delete</span>
                </button>
              )}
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
                        ? 'bg-[var(--accent-primary)] text-white'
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
                  Director / Channel
                </span>
                <p className="text-zinc-200 font-medium">{item.director}</p>
              </div>
            )}

            {item.cast && item.cast.length > 0 && (
              <div className="sm:col-span-2">
                <span className="text-xs font-medium text-[#9CA3AF] block mb-1">
                  Cast
                </span>
                <p className="text-zinc-200">{item.cast.join('  ·  ')}</p>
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
                  const epRecord = continueEntry?.episodeProgress?.[ep.id];
                  const isCurrentEpisode = continueEntry?.episodeId === ep.id;
                  const epPercent =
                    epRecord?.progressPercent ??
                    (isCurrentEpisode ? continueEntry?.progressPercent : 0);

                  return (
                    <button
                      key={ep.id}
                      type="button"
                      onClick={() => onPlay(item, ep)}
                      className="w-full text-left p-4 sm:p-5 flex items-start sm:items-center justify-between gap-4 hover:bg-white/[0.04] transition-colors cursor-pointer group"
                    >
                      <div className="flex items-start gap-4 min-w-0 flex-1">
                        <span className="font-mono text-sm font-semibold text-[#9CA3AF] group-hover:text-[var(--accent-primary)] tabular-nums pt-0.5 shrink-0">
                          {String(ep.episodeNumber).padStart(2, '0')}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2.5 flex-wrap">
                            <h4 className="text-sm sm:text-base font-semibold text-white group-hover:text-[var(--accent-primary)] transition-colors">
                              {ep.title}
                            </h4>
                            <span className="text-xs text-[#9CA3AF] tabular-nums">
                              {ep.duration}
                            </span>
                            {epPercent > 0 && (
                              <span className="text-xs font-medium text-[var(--accent-primary)] tabular-nums">
                                · {epPercent}% watched
                              </span>
                            )}
                          </div>
                          <p className="text-xs sm:text-sm text-[#9CA3AF] mt-1 line-clamp-2">
                            {ep.description}
                          </p>
                          {epPercent > 0 && (
                            <div className="mt-2 h-1 w-full max-w-xs rounded-full bg-white/10 overflow-hidden">
                              <div
                                className="h-full bg-[var(--accent-primary)]"
                                style={{ width: `${epPercent}%` }}
                              />
                            </div>
                          )}
                        </div>
                      </div>

                      <span className="h-10 w-10 rounded-full bg-white/[0.07] group-hover:bg-[var(--accent-primary)] text-white flex items-center justify-center shrink-0 transition-colors">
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
