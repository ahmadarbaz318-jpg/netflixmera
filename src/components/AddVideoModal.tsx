import { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Link2,
  ListVideo,
  Loader2,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import {
  fetchYouTubeOEmbed,
  parseYouTubeInput,
  SyncedPlaylistResponse,
  syncLiveYouTubePlaylist,
} from '../services/youtubeService';
import { Episode, MediaItem, MediaType, VideoType } from '../types/media';
import { triggerHaptic } from '../utils/haptics';

interface AddVideoModalProps {
  isOpen: boolean;
  onClose: () => void;
  allCatalog: MediaItem[];
  userAddedItems: MediaItem[];
  onAddVideo: (item: MediaItem) => void;
  onAddVideos?: (items: MediaItem[]) => void;
  onDeleteVideo: (id: string) => void;
}

type ModalTab = 'single' | 'playlist';

const GENRE_OPTIONS = [
  'Action',
  'Sci-Fi',
  'Drama',
  'Comedy',
  'Thriller',
  'Documentary',
  'Music',
];

const LANGUAGE_OPTIONS = ['Hindi', 'English'];

export function AddVideoModal({
  isOpen,
  onClose,
  allCatalog,
  userAddedItems,
  onAddVideo,
  onAddVideos,
  onDeleteVideo,
}: AddVideoModalProps) {
  const [activeTab, setActiveTab] = useState<ModalTab>('single');

  // Single Video / URL state
  const [urlInput, setUrlInput] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [director, setDirector] = useState('');
  const [genre, setGenre] = useState('Drama');
  const [language, setLanguage] = useState('Hindi');
  const [mediaType, setMediaType] = useState<MediaType>('movie');
  const [skipIntroInput, setSkipIntroInput] = useState('');
  const [preferPlaylist, setPreferPlaylist] = useState(false);

  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [backdropUrl, setBackdropUrl] = useState('');
  const [isFetchingMeta, setIsFetchingMeta] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [copiedJson, setCopiedJson] = useState(false);

  // Sync Live Playlist state
  const [playlistUrlInput, setPlaylistUrlInput] = useState('');
  const [playlistGenre, setPlaylistGenre] = useState('Comedy');
  const [playlistLanguage, setPlaylistLanguage] = useState('Hindi');
  const [playlistSkipIntro, setPlaylistSkipIntro] = useState('');
  const [importMode, setImportMode] = useState<'series' | 'individual'>('series');
  const [isSyncingPlaylist, setIsSyncingPlaylist] = useState(false);
  const [playlistError, setPlaylistError] = useState<string | null>(null);
  const [syncedPlaylist, setSyncedPlaylist] =
    useState<SyncedPlaylistResponse | null>(null);
  const [playlistSuccessMsg, setPlaylistSuccessMsg] = useState<string | null>(
    null
  );

  const parsed = parseYouTubeInput(urlInput);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (parsed.kind === 'playlist') {
      setPreferPlaylist(true);
      setMediaType('series');
    } else if (parsed.kind === 'video') {
      setPreferPlaylist(false);
    }
  }, [parsed.kind]);

  useEffect(() => {
    let active = true;
    if (!urlInput.trim() || parsed.kind === 'invalid' || !parsed.canonicalUrl) {
      setThumbnailUrl('');
      setBackdropUrl('');
      return;
    }

    const fallbackThumb = parsed.videoId
      ? `https://img.youtube.com/vi/${parsed.videoId}/hqdefault.jpg`
      : '/posters/backdrop_campus.svg';
    const fallbackBackdrop = parsed.videoId
      ? `https://img.youtube.com/vi/${parsed.videoId}/maxresdefault.jpg`
      : '/posters/backdrop_campus.svg';

    setThumbnailUrl(fallbackThumb);
    setBackdropUrl(fallbackBackdrop);
    setParseError(null);
    setIsFetchingMeta(true);

    fetchYouTubeOEmbed(parsed.canonicalUrl)
      .then((meta) => {
        if (!active) return;
        if (meta) {
          if (meta.title) setTitle(meta.title);
          if (meta.authorName) setDirector(meta.authorName);
          if (meta.thumbnailUrl) {
            setThumbnailUrl(meta.thumbnailUrl);
            if (!parsed.videoId) {
              setBackdropUrl(meta.thumbnailUrl);
            }
          }
        }
      })
      .finally(() => {
        if (active) setIsFetchingMeta(false);
      });

    return () => {
      active = false;
    };
  }, [urlInput, parsed.kind, parsed.canonicalUrl, parsed.videoId]);

  if (!isOpen) return null;

  const resolvedVideoType: VideoType =
    parsed.kind === 'playlist' || (parsed.kind === 'both' && preferPlaylist)
      ? 'youtube-playlist'
      : 'youtube';

  const resolvedSource =
    resolvedVideoType === 'youtube-playlist'
      ? parsed.playlistId || ''
      : parsed.videoId || '';

  const parseSkipSeconds = (raw: string): number | undefined => {
    const val = Number(raw.trim());
    return Number.isFinite(val) && val > 0 ? Math.floor(val) : undefined;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (parsed.kind === 'invalid' || !resolvedSource) {
      setParseError(
        'Please paste a valid YouTube video URL, playlist URL, or ID.'
      );
      return;
    }

    triggerHaptic(15);

    const cleanTitle =
      title.trim() ||
      (resolvedVideoType === 'youtube-playlist'
        ? 'YouTube Playlist'
        : 'YouTube Video');

    const slug = cleanTitle
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 32);

    const skipIntroSec = parseSkipSeconds(skipIntroInput);

    const newItem: MediaItem = {
      id: `user-${slug || 'yt'}-${Date.now().toString(36)}`,
      title: cleanTitle,
      type: resolvedVideoType === 'youtube-playlist' ? 'series' : mediaType,
      language,
      availableLanguages: [language],
      genre,
      genres: [genre],
      year: new Date().getFullYear(),
      rating: '8.5',
      duration:
        resolvedVideoType === 'youtube-playlist' ? 'Playlist' : 'Full',
      durationSeconds: 3600,
      ...(skipIntroSec ? { skipIntro: skipIntroSec } : {}),
      posterUrl: thumbnailUrl || '/posters/backdrop_campus.svg',
      backdropUrl: backdropUrl || thumbnailUrl || '/posters/backdrop_campus.svg',
      description:
        description.trim() ||
        (director
          ? `Added from YouTube (${director}) to your CampusStream library.`
          : 'Added directly on CampusStream.'),
      videoType: resolvedVideoType,
      videoSource: resolvedSource,
      cast: [],
      director,
      featured: false,
      trending: true,
      classic: false,
      userAdded: true,
    };

    onAddVideo(newItem);
    setUrlInput('');
    setTitle('');
    setDescription('');
    setDirector('');
    setSkipIntroInput('');
    setThumbnailUrl('');
    setBackdropUrl('');
    setParseError(null);
  };

  const handleFetchPlaylist = async (e: React.FormEvent) => {
    e.preventDefault();
    setPlaylistError(null);
    setPlaylistSuccessMsg(null);
    setSyncedPlaylist(null);
    setIsSyncingPlaylist(true);
    triggerHaptic(12);

    try {
      const result = await syncLiveYouTubePlaylist(playlistUrlInput);
      if (result.items.length === 0) {
        setPlaylistError(
          'No videos found in this playlist. Make sure it is public or unlisted.'
        );
      } else {
        setSyncedPlaylist(result);
      }
    } catch (err) {
      setPlaylistError(
        err instanceof Error ? err.message : 'Unable to sync playlist.'
      );
    } finally {
      setIsSyncingPlaylist(false);
    }
  };

  const handleImportSyncedPlaylist = () => {
    if (!syncedPlaylist || syncedPlaylist.items.length === 0) return;
    triggerHaptic(18);
    const skipIntroSec = parseSkipSeconds(playlistSkipIntro);
    const nowSlug = Date.now().toString(36);

    if (importMode === 'series') {
      const sortedVideos = [...syncedPlaylist.items].sort((a, b) => {
        if (a.detectedEpisode && b.detectedEpisode) {
          return a.detectedEpisode.episode - b.detectedEpisode.episode;
        }
        return 0;
      });

      const episodes: Episode[] = sortedVideos.map((vid, idx) => ({
        id: `yt-ep-${vid.videoId}-${idx + 1}`,
        episodeNumber: vid.detectedEpisode?.episode || idx + 1,
        title: vid.detectedEpisode?.cleanTitle || vid.title,
        duration: 'YouTube',
        durationSeconds: 900,
        ...(skipIntroSec ? { skipIntro: skipIntroSec } : {}),
        description:
          vid.description?.slice(0, 180) ||
          `Synced from ${syncedPlaylist.playlistTitle} (${vid.author}).`,
        videoType: 'youtube',
        videoSource: vid.videoId,
      }));

      const firstVid = sortedVideos[0];
      const seriesSlug = syncedPlaylist.playlistTitle
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 32);

      const seriesItem: MediaItem = {
        id: `user-pl-${seriesSlug || 'series'}-${nowSlug}`,
        title: syncedPlaylist.playlistTitle,
        type: 'series',
        language: playlistLanguage,
        availableLanguages: [playlistLanguage],
        genre: playlistGenre,
        genres: [playlistGenre],
        year: new Date().getFullYear(),
        rating: '8.8',
        duration: `${episodes.length} Episodes`,
        durationSeconds: 900,
        ...(skipIntroSec ? { skipIntro: skipIntroSec } : {}),
        posterUrl: firstVid.thumbnail,
        backdropUrl: `https://i.ytimg.com/vi/${firstVid.videoId}/maxresdefault.jpg`,
        description: `Live-synced YouTube series (${episodes.length} episodes) by ${firstVid.author}.`,
        videoType: 'youtube',
        videoSource: firstVid.videoId,
        cast: [],
        director: firstVid.author,
        featured: false,
        trending: true,
        classic: false,
        episodes,
        userAdded: true,
      };

      onAddVideo(seriesItem);
      setPlaylistSuccessMsg(
        `Imported "${seriesItem.title}" with ${episodes.length} playable episodes!`
      );
    } else {
      const itemsToAdd: MediaItem[] = syncedPlaylist.items.map((vid, idx) => {
        const slug = vid.title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '')
          .slice(0, 28);
        return {
          id: `user-${slug || 'yt'}-${nowSlug}-${idx}`,
          title: vid.title,
          type: 'movie',
          language: playlistLanguage,
          availableLanguages: [playlistLanguage],
          genre: playlistGenre,
          genres: [playlistGenre],
          year: new Date().getFullYear(),
          rating: '8.6',
          duration: vid.detectedEpisode?.badge || 'Full',
          durationSeconds: 900,
          ...(skipIntroSec ? { skipIntro: skipIntroSec } : {}),
          posterUrl: vid.thumbnail,
          backdropUrl: `https://i.ytimg.com/vi/${vid.videoId}/maxresdefault.jpg`,
          description:
            vid.description?.slice(0, 180) ||
            `Synced from playlist "${syncedPlaylist.playlistTitle}" (${vid.author}).`,
          videoType: 'youtube',
          videoSource: vid.videoId,
          cast: [],
          director: vid.author,
          featured: false,
          trending: true,
          classic: false,
          userAdded: true,
        };
      });

      if (onAddVideos) {
        onAddVideos(itemsToAdd);
      } else {
        itemsToAdd.forEach((item) => onAddVideo(item));
      }
      setPlaylistSuccessMsg(
        `Imported ${itemsToAdd.length} videos from "${syncedPlaylist.playlistTitle}"!`
      );
    }

    setSyncedPlaylist(null);
    setPlaylistUrlInput('');
  };

  const buildExportJson = () => {
    const cleaned = allCatalog.map(({ userAdded: _u, ...rest }) => rest);
    return JSON.stringify(cleaned, null, 2);
  };

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(buildExportJson());
      setCopiedJson(true);
      window.setTimeout(() => setCopiedJson(false), 2200);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const handleDownloadJson = () => {
    const blob = new Blob([buildExportJson()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'movies.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-4 bg-black/75 backdrop-blur-xl animate-view-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-video-title"
      onClick={onClose}
    >
      <div
        className="w-full h-full sm:h-auto sm:max-h-[90vh] max-w-2xl bg-[#0D0D14]/90 backdrop-blur-2xl sm:rounded-2xl border-0 sm:border sm:border-white/15 overflow-y-auto shadow-2xl p-5 sm:p-7 space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="add-video-title"
              className="font-display text-xl sm:text-2xl font-extrabold text-white"
            >
              Add YouTube Video or Playlist
            </h2>
            <p className="text-xs sm:text-sm text-[#9CA3AF] mt-0.5">
              Add a single video or sync an entire live YouTube playlist into
              CampusStream.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="min-h-[40px] min-w-[40px] rounded-lg hover:bg-white/10 text-zinc-400 hover:text-white flex items-center justify-center cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Mode Tabs: Single Video / URL vs Sync Live Playlist */}
        <div
          role="tablist"
          aria-label="Import mode"
          className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#0A0A0C] border border-white/10"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'single'}
            onClick={() => setActiveTab('single')}
            className={`min-h-[38px] inline-flex items-center justify-center gap-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
              activeTab === 'single'
                ? 'bg-[var(--accent-primary)] text-white shadow-[0_0_14px_var(--accent-glow)]'
                : 'text-[#9CA3AF] hover:text-white'
            }`}
          >
            <Link2 className="h-4 w-4" />
            <span>Single Video / URL</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'playlist'}
            onClick={() => setActiveTab('playlist')}
            className={`min-h-[38px] inline-flex items-center justify-center gap-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
              activeTab === 'playlist'
                ? 'bg-[var(--accent-primary)] text-white shadow-[0_0_14px_var(--accent-glow)]'
                : 'text-[#9CA3AF] hover:text-white'
            }`}
          >
            <ListVideo className="h-4 w-4" />
            <span>Sync Live Playlist</span>
          </button>
        </div>

        {activeTab === 'single' ? (
          /* Single Video / URL Form */
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="yt-url-input"
                className="block text-xs font-medium text-zinc-300 mb-1.5"
              >
                YouTube Video or Playlist URL
              </label>
              <div className="relative">
                <Link2 className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#9CA3AF]" />
                <input
                  id="yt-url-input"
                  type="text"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=... or playlist?list=..."
                  className="w-full h-11 pl-10 pr-10 rounded-xl bg-[#0A0A0C] border border-white/10 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-[var(--accent-primary)]"
                />
                {isFetchingMeta && (
                  <Loader2 className="absolute right-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--accent-primary)] animate-spin" />
                )}
              </div>
              {parseError && (
                <p className="text-xs text-[#E50914] mt-1.5">{parseError}</p>
              )}
            </div>

            {/* Live Thumbnail & ID Preview */}
            {parsed.kind !== 'invalid' && (
              <div className="flex flex-col sm:flex-row gap-4 p-3.5 rounded-xl bg-[#0A0A0C] border border-white/[0.08]">
                <div className="relative w-full sm:w-44 aspect-video rounded-lg overflow-hidden bg-[#141418] shrink-0">
                  {thumbnailUrl && (
                    <img
                      src={thumbnailUrl}
                      alt="YouTube thumbnail preview"
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setThumbnailUrl('/posters/backdrop_campus.svg')
                      }
                      className="h-full w-full object-cover"
                    />
                  )}
                </div>
                <div className="flex-1 min-w-0 space-y-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-zinc-400">
                    <span className="text-[var(--accent-primary)] font-semibold">
                      {resolvedVideoType === 'youtube-playlist'
                        ? 'Playlist'
                        : 'Video'}
                    </span>
                    <span>·</span>
                    <span className="truncate">{resolvedSource}</span>
                  </div>

                  {parsed.kind === 'both' && (
                    <div className="flex items-center gap-1 p-1 rounded-lg bg-[#141418] border border-white/[0.08] w-fit">
                      <button
                        type="button"
                        onClick={() => setPreferPlaylist(false)}
                        className={`px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer ${
                          !preferPlaylist
                            ? 'bg-[var(--accent-primary)] text-white'
                            : 'text-[#9CA3AF] hover:text-white'
                        }`}
                      >
                        Single Video
                      </button>
                      <button
                        type="button"
                        onClick={() => setPreferPlaylist(true)}
                        className={`px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer ${
                          preferPlaylist
                            ? 'bg-[var(--accent-primary)] text-white'
                            : 'text-[#9CA3AF] hover:text-white'
                        }`}
                      >
                        Full Playlist
                      </button>
                    </div>
                  )}

                  {director && (
                    <p className="text-xs text-[#9CA3AF] truncate">
                      Channel: {director}
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Title, Genre, Skip Intro, Description */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="sm:col-span-2">
                <label
                  htmlFor="yt-title-input"
                  className="block text-xs font-medium text-zinc-300 mb-1.5"
                >
                  Title
                </label>
                <input
                  id="yt-title-input"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Auto-filled from YouTube oEmbed"
                  className="w-full h-10 px-3.5 rounded-xl bg-[#0A0A0C] border border-white/10 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-[var(--accent-primary)]"
                />
              </div>

              <div>
                <label
                  htmlFor="yt-genre-select"
                  className="block text-xs font-medium text-zinc-300 mb-1.5"
                >
                  Genre
                </label>
                <select
                  id="yt-genre-select"
                  value={genre}
                  onChange={(e) => setGenre(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-[#0A0A0C] border border-white/10 text-sm text-white focus:outline-none focus:border-[var(--accent-primary)]"
                >
                  {GENRE_OPTIONS.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label
                    htmlFor="yt-lang-select"
                    className="block text-xs font-medium text-zinc-300 mb-1.5"
                  >
                    Language
                  </label>
                  <select
                    id="yt-lang-select"
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-[#0A0A0C] border border-white/10 text-sm text-white focus:outline-none focus:border-[var(--accent-primary)]"
                  >
                    {LANGUAGE_OPTIONS.map((lang) => (
                      <option key={lang} value={lang}>
                        {lang}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="yt-type-select"
                    className="block text-xs font-medium text-zinc-300 mb-1.5"
                  >
                    Type
                  </label>
                  <select
                    id="yt-type-select"
                    value={
                      resolvedVideoType === 'youtube-playlist'
                        ? 'series'
                        : mediaType
                    }
                    disabled={resolvedVideoType === 'youtube-playlist'}
                    onChange={(e) => setMediaType(e.target.value as MediaType)}
                    className="w-full h-10 px-3 rounded-xl bg-[#0A0A0C] border border-white/10 text-sm text-white focus:outline-none focus:border-[var(--accent-primary)] disabled:opacity-60"
                  >
                    <option value="movie">Movie</option>
                    <option value="series">Series</option>
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="yt-skip-intro-input"
                  className="block text-xs font-medium text-zinc-300 mb-1.5"
                >
                  Skip Intro (sec, optional)
                </label>
                <input
                  id="yt-skip-intro-input"
                  type="number"
                  min={0}
                  max={600}
                  value={skipIntroInput}
                  onChange={(e) => setSkipIntroInput(e.target.value)}
                  placeholder="e.g. 45"
                  className="w-full h-10 px-3.5 rounded-xl bg-[#0A0A0C] border border-white/10 text-sm font-mono text-white placeholder-zinc-600 focus:outline-none focus:border-[var(--accent-primary)]"
                />
              </div>

              <div>
                <label
                  htmlFor="yt-desc-input"
                  className="block text-xs font-medium text-zinc-300 mb-1.5"
                >
                  Synopsis (optional)
                </label>
                <input
                  id="yt-desc-input"
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Short description..."
                  className="w-full h-10 px-3.5 rounded-xl bg-[#0A0A0C] border border-white/10 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-[var(--accent-primary)]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={parsed.kind === 'invalid'}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] disabled:opacity-45 text-white text-sm font-semibold shadow-[0_0_20px_var(--accent-glow)] transition-all cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Save to CampusStream</span>
            </button>
          </form>
        ) : (
          /* Sync Live YouTube Playlist Tab */
          <div className="space-y-4">
            <form onSubmit={handleFetchPlaylist} className="space-y-3">
              <div>
                <label
                  htmlFor="yt-playlist-sync-input"
                  className="block text-xs font-medium text-zinc-300 mb-1.5"
                >
                  YouTube Playlist URL or ID
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <div className="relative flex-1">
                    <ListVideo className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#9CA3AF]" />
                    <input
                      id="yt-playlist-sync-input"
                      type="text"
                      value={playlistUrlInput}
                      onChange={(e) => setPlaylistUrlInput(e.target.value)}
                      placeholder="https://www.youtube.com/playlist?list=PL..."
                      className="w-full h-11 pl-10 pr-3.5 rounded-xl bg-[#0A0A0C] border border-white/10 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-[var(--accent-primary)]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={!playlistUrlInput.trim() || isSyncingPlaylist}
                    className="min-h-[44px] px-4 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] disabled:opacity-45 text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer"
                  >
                    {isSyncingPlaylist ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <RefreshCw className="h-4 w-4" />
                    )}
                    <span>Fetch Playlist</span>
                  </button>
                </div>
              </div>

              {playlistError && (
                <p className="text-xs text-amber-300 bg-amber-500/10 border border-amber-500/25 rounded-xl px-3.5 py-2.5">
                  {playlistError}
                </p>
              )}

              {playlistSuccessMsg && (
                <p className="text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/25 rounded-xl px-3.5 py-2.5 flex items-center gap-2">
                  <Check className="h-4 w-4 shrink-0" />
                  <span>{playlistSuccessMsg}</span>
                </p>
              )}
            </form>

            {syncedPlaylist && (
              <div className="space-y-4 rounded-xl bg-[#0A0A0C] border border-white/10 p-4 animate-view-in">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-white">
                      {syncedPlaylist.playlistTitle}
                    </h3>
                    <p className="text-xs text-[#9CA3AF] tabular-nums">
                      {syncedPlaylist.count} videos synced · Auto-episode badges
                      detected
                    </p>
                  </div>
                  <div className="flex items-center gap-1 p-1 rounded-lg bg-[#141418] border border-white/10">
                    <button
                      type="button"
                      onClick={() => setImportMode('series')}
                      className={`px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer ${
                        importMode === 'series'
                          ? 'bg-[var(--accent-primary)] text-white'
                          : 'text-[#9CA3AF] hover:text-white'
                      }`}
                    >
                      As Series
                    </button>
                    <button
                      type="button"
                      onClick={() => setImportMode('individual')}
                      className={`px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer ${
                        importMode === 'individual'
                          ? 'bg-[var(--accent-primary)] text-white'
                          : 'text-[#9CA3AF] hover:text-white'
                      }`}
                    >
                      Individual Items
                    </button>
                  </div>
                </div>

                <div className="max-h-52 overflow-y-auto divide-y divide-white/[0.06] rounded-lg border border-white/[0.06]">
                  {syncedPlaylist.items.map((vid, idx) => (
                    <div
                      key={vid.videoId}
                      className="flex items-center gap-3 p-2.5 bg-white/[0.02]"
                    >
                      <span className="text-[11px] font-mono text-[#9CA3AF] w-5 text-right tabular-nums shrink-0">
                        {idx + 1}
                      </span>
                      <img
                        src={vid.thumbnail}
                        alt={vid.title}
                        referrerPolicy="no-referrer"
                        className="w-16 aspect-video rounded object-cover bg-[#141418] shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-white truncate">
                          {vid.title}
                        </p>
                        <div className="flex items-center gap-2 mt-0.5 text-[11px] text-[#9CA3AF]">
                          <span className="truncate">{vid.author}</span>
                          {vid.detectedEpisode && (
                            <span className="px-1.5 py-0.5 rounded bg-[var(--accent-primary)]/20 text-[var(--accent-primary)] font-mono text-[10px] font-semibold shrink-0">
                              {vid.detectedEpisode.badge}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label
                      htmlFor="pl-genre-select"
                      className="block text-[11px] text-[#9CA3AF] mb-1"
                    >
                      Genre
                    </label>
                    <select
                      id="pl-genre-select"
                      value={playlistGenre}
                      onChange={(e) => setPlaylistGenre(e.target.value)}
                      className="w-full h-9 px-2.5 rounded-lg bg-[#141418] border border-white/10 text-xs text-white focus:outline-none focus:border-[var(--accent-primary)]"
                    >
                      {GENRE_OPTIONS.map((g) => (
                        <option key={g} value={g}>
                          {g}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="pl-lang-select"
                      className="block text-[11px] text-[#9CA3AF] mb-1"
                    >
                      Language
                    </label>
                    <select
                      id="pl-lang-select"
                      value={playlistLanguage}
                      onChange={(e) => setPlaylistLanguage(e.target.value)}
                      className="w-full h-9 px-2.5 rounded-lg bg-[#141418] border border-white/10 text-xs text-white focus:outline-none focus:border-[var(--accent-primary)]"
                    >
                      {LANGUAGE_OPTIONS.map((lang) => (
                        <option key={lang} value={lang}>
                          {lang}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="pl-skip-input"
                      className="block text-[11px] text-[#9CA3AF] mb-1"
                    >
                      Skip Intro (s)
                    </label>
                    <input
                      id="pl-skip-input"
                      type="number"
                      min={0}
                      max={600}
                      value={playlistSkipIntro}
                      onChange={(e) => setPlaylistSkipIntro(e.target.value)}
                      placeholder="45"
                      className="w-full h-9 px-2.5 rounded-lg bg-[#141418] border border-white/10 text-xs font-mono text-white placeholder-zinc-600 focus:outline-none focus:border-[var(--accent-primary)]"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleImportSyncedPlaylist}
                  className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white text-sm font-semibold shadow-[0_0_20px_var(--accent-glow)] cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  <span>
                    {importMode === 'series'
                      ? `Import Series (${syncedPlaylist.count} Episodes)`
                      : `Import ${syncedPlaylist.count} Videos`}
                  </span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* User Added Items List */}
        {userAddedItems.length > 0 && (
          <div className="pt-4 border-t border-white/[0.08] space-y-3">
            <h3 className="text-sm font-semibold text-white">
              Your Added Videos ({userAddedItems.length})
            </h3>
            <div className="max-h-44 overflow-y-auto divide-y divide-white/[0.06] rounded-xl bg-[#0A0A0C] border border-white/[0.06]">
              {userAddedItems.map((entry) => (
                <div
                  key={entry.id}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-white truncate">
                      {entry.title}
                    </p>
                    <p className="text-xs text-[#9CA3AF] truncate">
                      {entry.genre} · {entry.language} ·{' '}
                      {entry.videoType === 'youtube-playlist'
                        ? 'Playlist'
                        : entry.episodes?.length
                          ? `${entry.episodes.length} Episodes`
                          : entry.type}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteVideo(entry.id)}
                    aria-label={`Delete ${entry.title}`}
                    className="h-8 w-8 rounded-lg hover:bg-[#E50914]/15 text-zinc-400 hover:text-[#E50914] flex items-center justify-center shrink-0 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Export movies.json */}
        <div className="pt-4 border-t border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs text-[#9CA3AF]">
            Sync custom additions back to your GitHub{' '}
            <code className="font-mono text-zinc-300">movies.json</code>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopyJson}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-xs font-medium text-white cursor-pointer"
            >
              {copiedJson ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  <span>Copied JSON</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy movies.json</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleDownloadJson}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-xs font-medium text-white cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export movies.json</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
