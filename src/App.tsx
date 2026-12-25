import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Award,
  Clock,
  Columns2,
  Search,
  Sparkles,
  SunDim,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { AddVideoModal } from './components/AddVideoModal';
import { AffiliateGearShelf } from './components/AffiliateGearShelf';
import { BrowseGridView } from './components/BrowseGridView';
import { CampusWrappedModal } from './components/CampusWrappedModal';
import { CatalogSkeleton } from './components/CatalogSkeleton';
import { CatalogSourceModal } from './components/CatalogSourceModal';
import { CinematicSplash } from './components/CinematicSplash';
import { CollectionsView } from './components/CollectionsView';
import { CommandPaletteModal } from './components/CommandPaletteModal';
import { FloatingIslandNav } from './components/FloatingIslandNav';
import { HeroBanner } from './components/HeroBanner';
import { LivingBackground } from './components/LivingBackground';
import { MediaCard } from './components/MediaCard';
import { MediaCarousel } from './components/MediaCarousel';
import { MediaDetailModal } from './components/MediaDetailModal';
import { Navbar } from './components/Navbar';
import { ProfileGateModal } from './components/ProfileGateModal';
import { PWAInstallBanner } from './components/PWAInstallBanner';
import { PWAInstallButton } from './components/PWAInstallButton';
import { RouletteWheelModal } from './components/RouletteWheelModal';
import { SponsorShoutoutCard } from './components/SponsorShoutoutCard';
import { SplitViewModal } from './components/SplitViewModal';
import { TopTenRow } from './components/TopTenRow';
import { VibeCheckSection } from './components/VibeCheckSection';
import { VideoPlayerModal } from './components/VideoPlayerModal';
import { VoiceSearchButton } from './components/VoiceSearchButton';
import { usePWAStatus } from './hooks/usePWAStatus';
import { isSupabaseConfigured } from './lib/supabase';
import { fetchCatalog, setCatalogSourceUrl } from './services/catalogService';
import {
  deleteCloudMovie,
  fetchCloudMovies,
  fetchCloudUpvotes,
  fetchCloudUserLibrary,
  syncCloudUpvote,
  syncCloudUserLibrary,
  upsertCloudMovie,
} from './services/cloudSyncService';
import {
  addUserAddedVideo,
  createCollection,
  deleteCollection,
  deleteUserAddedVideo,
  getActiveProfileId,
  getAllMomentBookmarks,
  getCollections,
  getContinueWatching,
  getProfileUpvotedIds,
  getProfiles,
  getUpvoteCounts,
  getUserAddedVideos,
  getWatchlist,
  removeContinueWatching,
  renameCollection,
  saveCollections,
  saveProfiles,
  saveUserAddedVideos,
  saveWatchlist,
  setActiveProfileId,
  toggleMediaInCollection,
  toggleMediaUpvote,
  upsertContinueWatching,
} from './services/storageService';
import {
  applyAmbientBackdrop,
  applyVibeTheme,
  getSavedAmbientBackdrop,
  getSavedDynamicBackground,
  getSavedVibeTheme,
  saveDynamicBackground,
} from './services/themeService';
import { triggerHaptic } from './utils/haptics';
import {
  getTimeSlotInfo,
  selectTimeSlotMedia,
} from './utils/timeSlotGreeting';
import {
  AmbientBackdropId,
  ContinueWatchingEntry,
  Episode,
  MediaItem,
  NavTab,
  UserCollection,
  UserProfile,
  VibeThemeId,
} from './types/media';

interface ActivePlayback {
  item: MediaItem;
  episode?: Episode;
  initialProgressSeconds: number;
  initialSeekSeconds?: number | null;
  initialRoomCode?: string | null;
}

type HomeQuickFilter =
  | 'All'
  | 'Movies'
  | 'Series'
  | 'Playlists'
  | 'Hindi'
  | 'English';

const HOME_FILTER_PILLS: HomeQuickFilter[] = [
  'All',
  'Movies',
  'Series',
  'Playlists',
  'Hindi',
  'English',
];

export default function App() {
  const [remoteCatalog, setRemoteCatalog] = useState<MediaItem[]>([]);
  const [userAddedVideos, setUserAddedVideos] = useState<MediaItem[]>(() =>
    getUserAddedVideos()
  );
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [homeFilter, setHomeFilter] = useState<HomeQuickFilter>('All');
  const [homeQuery, setHomeQuery] = useState('');

  const [hoveredMedia, setHoveredMedia] = useState<MediaItem | null>(null);
  const [selectedItem, setSelectedItem] = useState<MediaItem | null>(null);
  const [playback, setPlayback] = useState<ActivePlayback | null>(null);
  const [isSourceModalOpen, setIsSourceModalOpen] = useState(false);
  const [isAddVideoOpen, setIsAddVideoOpen] = useState(false);
  const [isProfileGateOpen, setIsProfileGateOpen] = useState(false);
  const [isRouletteOpen, setIsRouletteOpen] = useState(false);
  const [isWrappedOpen, setIsWrappedOpen] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isSplitViewOpen, setIsSplitViewOpen] = useState(false);
  const [momentsVersion, setMomentsVersion] = useState(0);

  // Luxury Cinema Palette, Ambient Backdrop & Dynamic Background Toggle
  const [vibeTheme, setVibeTheme] = useState<VibeThemeId>(() =>
    getSavedVibeTheme()
  );
  const [ambientBackdrop, setAmbientBackdrop] = useState<AmbientBackdropId>(
    () => getSavedAmbientBackdrop()
  );
  const [dynamicBgEnabled, setDynamicBgEnabled] = useState<boolean>(() =>
    getSavedDynamicBackground()
  );

  useEffect(() => {
    applyVibeTheme(vibeTheme);
  }, [vibeTheme]);

  useEffect(() => {
    applyAmbientBackdrop(ambientBackdrop);
  }, [ambientBackdrop]);

  useEffect(() => {
    saveDynamicBackground(dynamicBgEnabled);
    if (!dynamicBgEnabled) {
      setHoveredMedia(null);
    }
  }, [dynamicBgEnabled]);

  const handleHoverMedia = useCallback(
    (item: MediaItem | null) => {
      if (!dynamicBgEnabled) {
        setHoveredMedia(null);
        return;
      }
      setHoveredMedia(item);
    },
    [dynamicBgEnabled]
  );

  // Global Ctrl+K / Cmd+K Spotlight Command Palette Shortcut
  useEffect(() => {
    const onGlobalKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onGlobalKeyDown);
    return () => window.removeEventListener('keydown', onGlobalKeyDown);
  }, []);

  // Multi-Profile state
  const [profiles, setProfiles] = useState<UserProfile[]>(() => getProfiles());
  const [activeProfileId, setActiveProfileIdState] = useState<string>(() =>
    getActiveProfileId()
  );

  const activeProfile = useMemo(
    () => profiles.find((p) => p.id === activeProfileId) || profiles[0],
    [profiles, activeProfileId]
  );

  // Profile-scoped Watchlist, Continue Watching, Upvotes, and Custom Collections
  const [watchlistIds, setWatchlistIds] = useState<string[]>(() =>
    getWatchlist(getActiveProfileId())
  );
  const [continueEntries, setContinueEntries] = useState<
    ContinueWatchingEntry[]
  >(() => getContinueWatching(getActiveProfileId()));
  const [upvotedIds, setUpvotedIds] = useState<string[]>(() =>
    getProfileUpvotedIds(getActiveProfileId())
  );
  const [upvoteCounts, setUpvoteCounts] = useState<Record<string, number>>(() =>
    getUpvoteCounts()
  );
  const [collections, setCollections] = useState<UserCollection[]>(() =>
    getCollections(getActiveProfileId())
  );

  const { isOfflineReady, isOnline } = usePWAStatus();
  const [cloudSyncStatus, setCloudSyncStatus] = useState<
    'cloud' | 'local' | 'syncing'
  >(() => (isSupabaseConfigured ? 'syncing' : 'local'));

  const deepLinkHandledRef = useRef(false);
  const vibeCheckRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setWatchlistIds(getWatchlist(activeProfileId));
    setContinueEntries(getContinueWatching(activeProfileId));
    setUpvotedIds(getProfileUpvotedIds(activeProfileId));
    setCollections(getCollections(activeProfileId));
    setMomentsVersion((v) => v + 1);
  }, [activeProfileId]);

  const momentsCount = useMemo(
    () => getAllMomentBookmarks(activeProfileId).length,
    [activeProfileId, momentsVersion]
  );

  // Non-blocking Supabase Cloud Sync hydration on mount / profile switch
  useEffect(() => {
    if (!isSupabaseConfigured) {
      setCloudSyncStatus('local');
      return;
    }

    let cancelled = false;
    setCloudSyncStatus('syncing');

    Promise.all([
      fetchCloudMovies(),
      fetchCloudUpvotes(),
      fetchCloudUserLibrary(activeProfileId),
    ])
      .then(([cloudMovies, cloudUpvotes, cloudLib]) => {
        if (cancelled) return;

        if (cloudMovies && cloudMovies.length > 0) {
          setUserAddedVideos((prev) => {
            const seen = new Set(cloudMovies.map((m) => m.id));
            const merged = [
              ...cloudMovies,
              ...prev.filter((m) => !seen.has(m.id)),
            ];
            saveUserAddedVideos(merged);
            return merged;
          });
        }

        if (cloudUpvotes && Object.keys(cloudUpvotes).length > 0) {
          setUpvoteCounts((prev) => ({ ...prev, ...cloudUpvotes }));
        }

        if (cloudLib) {
          if (cloudLib.watchlist.length > 0) {
            saveWatchlist(activeProfileId, cloudLib.watchlist);
            setWatchlistIds(cloudLib.watchlist);
          }
          if (cloudLib.collections.length > 0) {
            saveCollections(activeProfileId, cloudLib.collections);
            setCollections(cloudLib.collections);
          }
          if (cloudLib.continueWatching.length > 0) {
            setContinueEntries((prev) => {
              const seen = new Set(cloudLib.continueWatching.map((c) => c.mediaId));
              return [
                ...cloudLib.continueWatching,
                ...prev.filter((c) => !seen.has(c.mediaId)),
              ].slice(0, 20);
            });
          }
        }

        setCloudSyncStatus('cloud');
      })
      .catch(() => {
        if (!cancelled) setCloudSyncStatus('local');
      });

    return () => {
      cancelled = true;
    };
  }, [activeProfileId]);

  const pushLibraryToCloud = useCallback(
    (overrides?: {
      watchlist?: string[];
      continueWatching?: ContinueWatchingEntry[];
      collections?: UserCollection[];
    }) => {
      if (!isSupabaseConfigured) return;
      void syncCloudUserLibrary({
        profileId: activeProfileId,
        watchlist: overrides?.watchlist ?? getWatchlist(activeProfileId),
        continueWatching:
          overrides?.continueWatching ?? getContinueWatching(activeProfileId),
        collections: overrides?.collections ?? getCollections(activeProfileId),
        moments: getAllMomentBookmarks(activeProfileId),
      });
    },
    [activeProfileId]
  );

  const loadCatalogData = useCallback(async (overrideUrl?: string) => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const data = await fetchCatalog(overrideUrl);
      setRemoteCatalog(data);
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : 'Unable to load catalog.'
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCatalogData();
  }, [loadCatalogData]);

  // Merge local user-added items with remote movies.json seamlessly
  const catalog = useMemo(() => {
    const seen = new Set<string>();
    const merged: MediaItem[] = [];
    for (const item of userAddedVideos) {
      if (!seen.has(item.id)) {
        seen.add(item.id);
        merged.push(item);
      }
    }
    for (const item of remoteCatalog) {
      if (!seen.has(item.id)) {
        seen.add(item.id);
        merged.push(item);
      }
    }
    return merged;
  }, [userAddedVideos, remoteCatalog]);

  const handleSelectTab = (tab: NavTab) => {
    setActiveTab(tab);
    setHoveredMedia(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectProfile = useCallback((profileId: string) => {
    setActiveProfileId(profileId);
    setActiveProfileIdState(profileId);
  }, []);

  const handleSaveProfiles = useCallback((next: UserProfile[]) => {
    saveProfiles(next);
    setProfiles(next);
  }, []);

  const handleToggleWatchlist = useCallback(
    (id: string) => {
      triggerHaptic(10);
      setWatchlistIds((prev) => {
        const next = prev.includes(id)
          ? prev.filter((item) => item !== id)
          : [id, ...prev];
        saveWatchlist(activeProfileId, next);
        pushLibraryToCloud({ watchlist: next });
        return next;
      });
    },
    [activeProfileId, pushLibraryToCloud]
  );

  const handleToggleUpvote = useCallback(
    (id: string) => {
      triggerHaptic(14);
      const result = toggleMediaUpvote(activeProfileId, id);
      setUpvotedIds(result.upvotedIds);
      setUpvoteCounts(result.counts);
      if (isSupabaseConfigured) {
        void syncCloudUpvote(id, result.counts[id] ?? 0);
      }
    },
    [activeProfileId]
  );

  const handleCreateCollection = useCallback(
    (name: string, initialMediaId?: string) => {
      const res = createCollection(activeProfileId, name, initialMediaId);
      setCollections(res.collections);
      pushLibraryToCloud({ collections: res.collections });
    },
    [activeProfileId, pushLibraryToCloud]
  );

  const handleRenameCollection = useCallback(
    (collectionId: string, name: string) => {
      const next = renameCollection(activeProfileId, collectionId, name);
      setCollections(next);
      pushLibraryToCloud({ collections: next });
    },
    [activeProfileId, pushLibraryToCloud]
  );

  const handleDeleteCollection = useCallback(
    (collectionId: string) => {
      const next = deleteCollection(activeProfileId, collectionId);
      setCollections(next);
      pushLibraryToCloud({ collections: next });
    },
    [activeProfileId, pushLibraryToCloud]
  );

  const handleToggleMediaInCollection = useCallback(
    (collectionId: string, mediaId: string) => {
      const next = toggleMediaInCollection(activeProfileId, collectionId, mediaId);
      setCollections(next);
      pushLibraryToCloud({ collections: next });
    },
    [activeProfileId, pushLibraryToCloud]
  );

  const handleJumpVibeCheck = useCallback(() => {
    setActiveTab('home');
    setHomeFilter('All');
    setHomeQuery('');
    window.setTimeout(() => {
      vibeCheckRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }, 60);
  }, []);

  const continueMap = useMemo(() => {
    const map = new Map<string, ContinueWatchingEntry>();
    continueEntries.forEach((entry) => map.set(entry.mediaId, entry));
    return map;
  }, [continueEntries]);

  const handlePlay = useCallback(
    (
      item: MediaItem,
      explicitEpisode?: Episode,
      initialRoomCode?: string | null,
      initialSeekSeconds?: number | null
    ) => {
      const existing = continueMap.get(item.id);
      let episodeToPlay = explicitEpisode;

      if (!episodeToPlay && item.type === 'series' && item.episodes?.length) {
        if (existing?.episodeId) {
          episodeToPlay = item.episodes.find(
            (ep) => ep.id === existing.episodeId
          );
        }
        if (!episodeToPlay) {
          episodeToPlay = item.episodes[0];
        }
      }

      const episodeRecord =
        episodeToPlay && existing?.episodeProgress?.[episodeToPlay.id];

      const resumeSeconds = episodeRecord
        ? episodeRecord.progressSeconds
        : existing &&
            (!episodeToPlay || existing.episodeId === episodeToPlay.id)
          ? existing.progressSeconds
          : 0;

      const estDuration =
        episodeToPlay?.durationSeconds || item.durationSeconds || 600;
      const effectiveSeconds =
        initialSeekSeconds && initialSeekSeconds > 0
          ? initialSeekSeconds
          : resumeSeconds;
      const pct =
        effectiveSeconds > 0
          ? Math.max(5, Math.round((effectiveSeconds / estDuration) * 100))
          : 5;

      const updated = upsertContinueWatching(activeProfileId, {
        mediaId: item.id,
        episodeId: episodeToPlay?.id,
        episodeNumber: episodeToPlay?.episodeNumber,
        episodeTitle: episodeToPlay?.title,
        progressSeconds: effectiveSeconds || Math.round(estDuration * 0.05),
        durationSeconds: estDuration,
        progressPercent: pct,
      });
      setContinueEntries(updated);

      setSelectedItem(null);
      setPlayback({
        item,
        episode: episodeToPlay,
        initialProgressSeconds: resumeSeconds,
        initialSeekSeconds: initialSeekSeconds ?? null,
        initialRoomCode: initialRoomCode || null,
      });
    },
    [activeProfileId, continueMap]
  );

  // Support deep-linking into Watch Party (?watch=<id>&room=<CODE>) or Scene Bookmark (?watch=<id>&t=<seconds>&ep=<epId>)
  useEffect(() => {
    if (deepLinkHandledRef.current || isLoading || catalog.length === 0) {
      return;
    }
    const params = new URLSearchParams(window.location.search);
    const watchId = params.get('watch');
    const roomCode = params.get('room');
    const timeParam = params.get('t');
    const epId = params.get('ep');

    if (watchId) {
      const normalizedWatch = watchId.trim().toLowerCase();
      const target =
        catalog.find((item) => item.id === watchId.trim()) ||
        catalog.find((item) => item.id.toLowerCase() === normalizedWatch);
      if (target) {
        deepLinkHandledRef.current = true;
        const explicitEp =
          epId && target.episodes
            ? target.episodes.find((ep) => ep.id === epId)
            : undefined;
        const parsedSec = timeParam ? Number(timeParam) : NaN;
        const seekSec =
          Number.isFinite(parsedSec) && parsedSec > 0 ? parsedSec : null;
        handlePlay(target, explicitEp, roomCode, seekSec);
      }
    } else {
      deepLinkHandledRef.current = true;
    }
  }, [catalog, isLoading, handlePlay]);

  const handleSaveProgress = useCallback(
    ({
      mediaId,
      episode,
      progressSeconds,
      durationSeconds,
    }: {
      mediaId: string;
      episode?: Episode;
      progressSeconds: number;
      durationSeconds: number;
    }) => {
      const progressPercent =
        durationSeconds > 0 ? (progressSeconds / durationSeconds) * 100 : 5;
      const updated = upsertContinueWatching(activeProfileId, {
        mediaId,
        episodeId: episode?.id,
        episodeNumber: episode?.episodeNumber,
        episodeTitle: episode?.title,
        progressSeconds,
        durationSeconds,
        progressPercent,
      });
      setContinueEntries(updated);
      pushLibraryToCloud({ continueWatching: updated });
    },
    [activeProfileId, pushLibraryToCloud]
  );

  const handleRemoveContinue = useCallback(
    (mediaId: string) => {
      const updated = removeContinueWatching(activeProfileId, mediaId);
      setContinueEntries(updated);
      pushLibraryToCloud({ continueWatching: updated });
    },
    [activeProfileId, pushLibraryToCloud]
  );

  const handleAddVideo = useCallback((item: MediaItem) => {
    const next = addUserAddedVideo(item);
    setUserAddedVideos(next);
    if (isSupabaseConfigured) {
      void upsertCloudMovie(item);
    }
  }, []);

  const handleAddVideos = useCallback((items: MediaItem[]) => {
    let latest = getUserAddedVideos();
    for (const item of items) {
      latest = addUserAddedVideo(item);
      if (isSupabaseConfigured) {
        void upsertCloudMovie(item);
      }
    }
    setUserAddedVideos(latest);
  }, []);

  const handleDeleteUserVideo = useCallback(
    (id: string) => {
      const next = deleteUserAddedVideo(id);
      setUserAddedVideos(next);
      setContinueEntries((prev) => {
        if (!prev.some((e) => e.mediaId === id)) return prev;
        const updated = removeContinueWatching(activeProfileId, id);
        pushLibraryToCloud({ continueWatching: updated });
        return updated;
      });
      if (isSupabaseConfigured) {
        void deleteCloudMovie(id);
      }
    },
    [activeProfileId, pushLibraryToCloud]
  );

  const handleApplyCatalogSource = async (url: string | null) => {
    const data = await fetchCatalog(url || undefined);
    setCatalogSourceUrl(url);
    setRemoteCatalog(data);
  };

  // Derived Smart Collections for Home
  const featuredItems = useMemo(() => {
    const flagged = catalog.filter((m) => m.featured);
    return flagged.length > 0 ? flagged : catalog.slice(0, 2);
  }, [catalog]);

  const continueWatchingItems = useMemo(() => {
    return continueEntries
      .map((entry) => catalog.find((m) => m.id === entry.mediaId))
      .filter((m): m is MediaItem => Boolean(m));
  }, [continueEntries, catalog]);

  const topCampusPicks = useMemo(() => {
    return [...catalog]
      .filter((item) => (upvoteCounts[item.id] ?? 0) > 0)
      .sort((a, b) => (upvoteCounts[b.id] ?? 0) - (upvoteCounts[a.id] ?? 0))
      .slice(0, 10);
  }, [catalog, upvoteCounts]);

  const campusTopTen = useMemo(() => {
    return [...catalog]
      .sort((a, b) => {
        const scoreA =
          (upvoteCounts[a.id] ?? 0) + (a.trending ? 12 : 0) + (a.featured ? 6 : 0);
        const scoreB =
          (upvoteCounts[b.id] ?? 0) + (b.trending ? 12 : 0) + (b.featured ? 6 : 0);
        return scoreB - scoreA;
      })
      .slice(0, 10);
  }, [catalog, upvoteCounts]);

  const trendingItems = useMemo(
    () => catalog.filter((m) => m.trending),
    [catalog]
  );

  const comedyOverdoseItems = useMemo(
    () =>
      catalog.filter(
        (m) => m.genre === 'Comedy' || m.genres?.includes('Comedy')
      ),
    [catalog]
  );

  const scenicChillItems = useMemo(
    () =>
      catalog.filter(
        (m) => m.genre === 'Documentary' || m.genres?.includes('Documentary')
      ),
    [catalog]
  );

  const musicPlaylistItems = useMemo(
    () =>
      catalog.filter(
        (m) =>
          m.videoType === 'youtube-playlist' ||
          m.genre === 'Music' ||
          m.genres?.includes('Music')
      ),
    [catalog]
  );

  const classicCinemaItems = useMemo(
    () => catalog.filter((m) => m.classic === true),
    [catalog]
  );

  const webSeriesItems = useMemo(
    () =>
      catalog.filter(
        (m) => m.type === 'series' && m.videoType !== 'youtube-playlist'
      ),
    [catalog]
  );

  const fullMovieItems = useMemo(
    () => catalog.filter((m) => m.type === 'movie'),
    [catalog]
  );

  const timeSlot = useMemo(() => getTimeSlotInfo(), []);
  const timeSlotItems = useMemo(
    () => selectTimeSlotMedia(catalog, timeSlot.id),
    [catalog, timeSlot.id]
  );

  const recommendedPlaybackItem = useMemo(() => {
    if (!playback?.item) return null;
    const currentId = playback.item.id;
    const currentGenre = playback.item.genre;
    return (
      catalog.find(
        (m) =>
          m.id !== currentId &&
          (m.genre === currentGenre || m.genres?.includes(currentGenre))
      ) ||
      catalog.find((m) => m.id !== currentId && m.trending) ||
      catalog.find((m) => m.id !== currentId) ||
      null
    );
  }, [catalog, playback?.item]);

  const isHomeFiltering = homeFilter !== 'All' || homeQuery.trim().length > 0;

  const homeFilteredItems = useMemo(() => {
    if (!isHomeFiltering) return [];
    const q = homeQuery.trim().toLowerCase();
    return catalog.filter((item) => {
      if (homeFilter === 'Movies' && item.type !== 'movie') return false;
      if (
        homeFilter === 'Series' &&
        (item.type !== 'series' || item.videoType === 'youtube-playlist')
      ) {
        return false;
      }
      if (
        homeFilter === 'Playlists' &&
        item.videoType !== 'youtube-playlist'
      ) {
        return false;
      }
      if (homeFilter === 'Hindi' || homeFilter === 'English') {
        const langs = item.availableLanguages || [item.language];
        if (!langs.includes(homeFilter)) return false;
      }
      if (q) {
        const matchTitle = item.title.toLowerCase().includes(q);
        const matchGenre = (item.genres || [item.genre]).some((g) =>
          g.toLowerCase().includes(q)
        );
        const matchCast = (item.cast || []).some((c) =>
          c.toLowerCase().includes(q)
        );
        const matchDesc = item.description.toLowerCase().includes(q);
        if (!matchTitle && !matchGenre && !matchCast && !matchDesc) {
          return false;
        }
      }
      return true;
    });
  }, [catalog, homeFilter, homeQuery, isHomeFiltering]);

  return (
    <div className="relative min-h-screen bg-transparent text-[#F9FAFB] flex flex-col pb-24 transition-colors duration-300">
      {/* 1s Cinematic Intro Splash (once per session, skippable) */}
      <CinematicSplash />

      {/* Living Obsidian Mesh + Themed Ambient Backdrops + Desktop Spotlight Cursor + Poster Morphing */}
      <LivingBackground
        activePosterUrl={
          dynamicBgEnabled
            ? hoveredMedia?.backdropUrl || hoveredMedia?.posterUrl || null
            : null
        }
        fallbackPosterUrl={
          dynamicBgEnabled
            ? hoveredMedia?.posterUrl || '/posters/backdrop_campus.svg'
            : null
        }
        ambientBackdrop={ambientBackdrop}
        dynamicBgEnabled={dynamicBgEnabled}
      />

      <Navbar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        watchlistCount={watchlistIds.length}
        collectionsCount={collections.length}
        isOfflineReady={isOfflineReady}
        cloudSyncStatus={cloudSyncStatus}
        onOpenAddVideo={() => setIsAddVideoOpen(true)}
        onOpenWrapped={() => setIsWrappedOpen(true)}
        onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
        activeProfile={activeProfile}
        onOpenProfileGate={() => setIsProfileGateOpen(true)}
        vibeTheme={vibeTheme}
        onChangeVibeTheme={(theme) => {
          triggerHaptic(10);
          setVibeTheme(theme);
        }}
        ambientBackdrop={ambientBackdrop}
        onChangeAmbientBackdrop={setAmbientBackdrop}
        dynamicBgEnabled={dynamicBgEnabled}
        onToggleDynamicBg={() => setDynamicBgEnabled((prev) => !prev)}
      />

      <main className="relative z-10 flex-1 pb-24">
        {isLoading ? (
          <CatalogSkeleton />
        ) : loadError ? (
          <div className="min-h-[70vh] flex flex-col items-center justify-center px-6 text-center pt-16">
            <AlertCircle className="h-10 w-10 text-[var(--accent-primary)] mb-3" />
            <h1 className="font-display text-2xl font-bold text-white mb-2">
              Unable to load catalog
            </h1>
            <p className="text-sm text-[#9CA3AF] max-w-md mb-6">{loadError}</p>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => loadCatalogData()}
                className="min-h-[44px] px-5 py-2.5 rounded-lg bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white text-sm font-semibold cursor-pointer"
              >
                Retry
              </button>
              <button
                type="button"
                onClick={() => setIsSourceModalOpen(true)}
                className="min-h-[44px] px-5 py-2.5 rounded-lg bg-white/[0.06] backdrop-blur-xl border border-white/15 text-zinc-200 text-sm font-medium cursor-pointer"
              >
                Change Catalog URL
              </button>
            </div>
          </div>
        ) : activeTab === 'home' ? (
          <div className="pb-20 animate-view-in">
            <HeroBanner
              items={featuredItems}
              watchlistIds={watchlistIds}
              onPlay={(item) => handlePlay(item)}
              onSelect={setSelectedItem}
              onToggleWatchlist={handleToggleWatchlist}
              onOpenRoulette={() => setIsRouletteOpen(true)}
            />

            {/* Instant Search (with Voice Search) + Frosted Glass Filter Pills */}
            <section
              aria-label="Quick search and filter"
              className="relative z-10 max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 -mt-3 sm:-mt-6 mb-2"
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 p-3 sm:p-4 rounded-2xl bg-white/[0.05] backdrop-blur-xl border border-white/10 shadow-[0_12px_36px_rgba(0,0,0,0.35)]">
                <div
                  className="flex items-center gap-1.5 overflow-x-auto scrollbar-none"
                  role="group"
                  aria-label="Quick category filter"
                >
                  {HOME_FILTER_PILLS.map((pill) => (
                    <button
                      key={pill}
                      type="button"
                      onClick={() => setHomeFilter(pill)}
                      className={`min-h-[36px] px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        homeFilter === pill
                          ? 'bg-[var(--accent-primary)] text-white font-semibold shadow-[0_0_16px_var(--accent-glow)]'
                          : 'bg-white/[0.05] text-[#9CA3AF] hover:text-white border border-white/10'
                      }`}
                    >
                      {pill}
                    </button>
                  ))}
                </div>

                <div className="relative w-full md:w-80 shrink-0">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#9CA3AF]" />
                  <input
                    type="search"
                    value={homeQuery}
                    onChange={(e) => setHomeQuery(e.target.value)}
                    placeholder="Quick search or speak..."
                    aria-label="Quick search titles"
                    className="w-full h-9 pl-9 pr-16 rounded-lg bg-[#050508]/60 border border-white/10 text-sm text-white placeholder-[#9CA3AF] focus:outline-none focus:border-[var(--accent-primary)]"
                  />
                  <div className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center gap-0.5">
                    {homeQuery && (
                      <button
                        type="button"
                        onClick={() => setHomeQuery('')}
                        aria-label="Clear quick search"
                        className="h-6 w-6 rounded flex items-center justify-center text-[#9CA3AF] hover:text-white cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                    <VoiceSearchButton
                      onTranscript={(text) => setHomeQuery(text)}
                    />
                  </div>
                </div>
              </div>
            </section>

            {/* Smart Time-Slot Welcome Strip */}
            {!isHomeFiltering && (
              <section
                aria-label="Time-slot welcome"
                className="relative z-10 max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 mt-4 mb-2"
              >
                <div className="rounded-2xl bg-white/[0.04] backdrop-blur-xl border border-white/10 px-4 sm:px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#9CA3AF]">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--accent-primary)]">
                        <Clock className="h-3.5 w-3.5" />
                        <span>{timeSlot.badge}</span>
                      </span>
                      {timeSlot.suggestDimmer && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 text-amber-300 font-medium">
                            <SunDim className="h-3.5 w-3.5" />
                            <span>Late Night Dimmer Active in Player</span>
                          </span>
                        </>
                      )}
                    </div>
                    <h2 className="font-display text-base sm:text-lg font-bold text-white truncate">
                      {timeSlot.greeting}, {activeProfile.name}
                    </h2>
                    <p className="text-xs text-[#9CA3AF] truncate">
                      {timeSlot.subtitle}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic(12);
                      setIsSplitViewOpen(true);
                    }}
                    className="min-h-[40px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-white/[0.07] hover:bg-[var(--accent-primary)] border border-white/10 hover:border-transparent text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Columns2 className="h-3.5 w-3.5" />
                    <span>Launch Split View (2x)</span>
                  </button>
                </div>
              </section>
            )}

            {/* Mood-to-Movie Vibe Check Finder */}
            {!isHomeFiltering && (
              <div ref={vibeCheckRef}>
                <VibeCheckSection
                  items={catalog}
                  watchlistIds={watchlistIds}
                  upvotedIds={upvotedIds}
                  upvoteCounts={upvoteCounts}
                  onSelect={setSelectedItem}
                  onPlay={(item) => handlePlay(item)}
                  onToggleWatchlist={handleToggleWatchlist}
                  onToggleUpvote={handleToggleUpvote}
                  onHoverMedia={handleHoverMedia}
                />
              </div>
            )}

            {isHomeFiltering ? (
              <section className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 py-4 animate-view-in">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-display text-lg sm:text-xl font-bold text-white tabular-nums">
                    {homeFilteredItems.length}{' '}
                    {homeFilteredItems.length === 1 ? 'Result' : 'Results'}
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      setHomeFilter('All');
                      setHomeQuery('');
                    }}
                    className="text-xs font-medium text-[var(--accent-primary)] hover:underline cursor-pointer"
                  >
                    Clear filters
                  </button>
                </div>

                {homeFilteredItems.length > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-x-4 gap-y-7">
                    {homeFilteredItems.map((item) => (
                      <div key={item.id} className="[&>article]:w-full">
                        <MediaCard
                          item={item}
                          isSaved={watchlistIds.includes(item.id)}
                          hasUpvoted={upvotedIds.includes(item.id)}
                          upvoteCount={upvoteCounts[item.id] ?? 0}
                          onSelect={setSelectedItem}
                          onPlay={(m) => handlePlay(m)}
                          onToggleWatchlist={handleToggleWatchlist}
                          onToggleUpvote={handleToggleUpvote}
                          onHoverMedia={handleHoverMedia}
                        />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-2xl bg-white/[0.04] backdrop-blur-xl border border-white/10 p-10 text-center">
                    <p className="text-sm text-[#9CA3AF]">
                      No titles match this filter. Try another category or clear
                      your search.
                    </p>
                  </div>
                )}
              </section>
            ) : (
              <div className="relative z-10 space-y-2">
                {continueWatchingItems.length > 0 && (
                  <MediaCarousel
                    title="Continue Watching"
                    subtitle="Pick up right where you left off"
                    items={continueWatchingItems}
                    watchlistIds={watchlistIds}
                    upvotedIds={upvotedIds}
                    upvoteCounts={upvoteCounts}
                    onSelect={setSelectedItem}
                    onPlay={(item) => handlePlay(item)}
                    onToggleWatchlist={handleToggleWatchlist}
                    onToggleUpvote={handleToggleUpvote}
                    onHoverMedia={handleHoverMedia}
                    continueEntries={continueMap}
                    onRemoveContinue={handleRemoveContinue}
                  />
                )}

                <TopTenRow
                  items={campusTopTen}
                  watchlistIds={watchlistIds}
                  upvotedIds={upvotedIds}
                  upvoteCounts={upvoteCounts}
                  onSelect={setSelectedItem}
                  onPlay={(item) => handlePlay(item)}
                  onToggleWatchlist={handleToggleWatchlist}
                  onToggleUpvote={handleToggleUpvote}
                  onHoverMedia={handleHoverMedia}
                />

                {timeSlotItems.length > 0 && (
                  <MediaCarousel
                    title={timeSlot.rowTitle}
                    subtitle={timeSlot.subtitle}
                    items={timeSlotItems}
                    watchlistIds={watchlistIds}
                    upvotedIds={upvotedIds}
                    upvoteCounts={upvoteCounts}
                    onSelect={setSelectedItem}
                    onPlay={(item) => handlePlay(item)}
                    onToggleWatchlist={handleToggleWatchlist}
                    onToggleUpvote={handleToggleUpvote}
                    onHoverMedia={handleHoverMedia}
                  />
                )}

                {topCampusPicks.length > 0 && (
                  <MediaCarousel
                    title="Top Campus Picks"
                    subtitle="Ranked live by 🔥 reactions"
                    items={topCampusPicks}
                    watchlistIds={watchlistIds}
                    upvotedIds={upvotedIds}
                    upvoteCounts={upvoteCounts}
                    onSelect={setSelectedItem}
                    onPlay={(item) => handlePlay(item)}
                    onToggleWatchlist={handleToggleWatchlist}
                    onToggleUpvote={handleToggleUpvote}
                    onHoverMedia={handleHoverMedia}
                  />
                )}

                <MediaCarousel
                  title="Trending Now"
                  items={trendingItems}
                  watchlistIds={watchlistIds}
                  upvotedIds={upvotedIds}
                  upvoteCounts={upvoteCounts}
                  onSelect={setSelectedItem}
                  onPlay={(item) => handlePlay(item)}
                  onToggleWatchlist={handleToggleWatchlist}
                  onToggleUpvote={handleToggleUpvote}
                  onHoverMedia={handleHoverMedia}
                />

                <SponsorShoutoutCard />

                <MediaCarousel
                  title="Comedy Overdose"
                  items={comedyOverdoseItems}
                  watchlistIds={watchlistIds}
                  upvotedIds={upvotedIds}
                  upvoteCounts={upvoteCounts}
                  onSelect={setSelectedItem}
                  onPlay={(item) => handlePlay(item)}
                  onToggleWatchlist={handleToggleWatchlist}
                  onToggleUpvote={handleToggleUpvote}
                  onHoverMedia={handleHoverMedia}
                />

                <MediaCarousel
                  title="4K Scenic & Chill"
                  items={scenicChillItems}
                  watchlistIds={watchlistIds}
                  upvotedIds={upvotedIds}
                  upvoteCounts={upvoteCounts}
                  onSelect={setSelectedItem}
                  onPlay={(item) => handlePlay(item)}
                  onToggleWatchlist={handleToggleWatchlist}
                  onToggleUpvote={handleToggleUpvote}
                  onHoverMedia={handleHoverMedia}
                />

                <MediaCarousel
                  title="Music & Playlists"
                  items={musicPlaylistItems}
                  watchlistIds={watchlistIds}
                  upvotedIds={upvotedIds}
                  upvoteCounts={upvoteCounts}
                  onSelect={setSelectedItem}
                  onPlay={(item) => handlePlay(item)}
                  onToggleWatchlist={handleToggleWatchlist}
                  onToggleUpvote={handleToggleUpvote}
                  onHoverMedia={handleHoverMedia}
                />

                <MediaCarousel
                  title="Popular Web Series"
                  items={webSeriesItems}
                  watchlistIds={watchlistIds}
                  upvotedIds={upvotedIds}
                  upvoteCounts={upvoteCounts}
                  onSelect={setSelectedItem}
                  onPlay={(item) => handlePlay(item)}
                  onToggleWatchlist={handleToggleWatchlist}
                  onToggleUpvote={handleToggleUpvote}
                  onHoverMedia={handleHoverMedia}
                />

                <MediaCarousel
                  title="Full Movies (Hindi & English)"
                  items={fullMovieItems}
                  watchlistIds={watchlistIds}
                  upvotedIds={upvotedIds}
                  upvoteCounts={upvoteCounts}
                  onSelect={setSelectedItem}
                  onPlay={(item) => handlePlay(item)}
                  onToggleWatchlist={handleToggleWatchlist}
                  onToggleUpvote={handleToggleUpvote}
                  onHoverMedia={handleHoverMedia}
                />

                <MediaCarousel
                  title="Classic Cinema"
                  items={classicCinemaItems}
                  watchlistIds={watchlistIds}
                  upvotedIds={upvotedIds}
                  upvoteCounts={upvoteCounts}
                  onSelect={setSelectedItem}
                  onPlay={(item) => handlePlay(item)}
                  onToggleWatchlist={handleToggleWatchlist}
                  onToggleUpvote={handleToggleUpvote}
                  onHoverMedia={handleHoverMedia}
                />

                <AffiliateGearShelf />
              </div>
            )}
          </div>
        ) : activeTab === 'collections' ? (
          <CollectionsView
            collections={collections}
            catalog={catalog}
            watchlistIds={watchlistIds}
            upvotedIds={upvotedIds}
            upvoteCounts={upvoteCounts}
            onCreateCollection={(name) => handleCreateCollection(name)}
            onRenameCollection={handleRenameCollection}
            onDeleteCollection={handleDeleteCollection}
            onToggleMediaInCollection={handleToggleMediaInCollection}
            onSelect={setSelectedItem}
            onPlay={(item) => handlePlay(item)}
            onToggleWatchlist={handleToggleWatchlist}
            onToggleUpvote={handleToggleUpvote}
            onHoverMedia={handleHoverMedia}
            onGoHome={() => handleSelectTab('home')}
          />
        ) : (
          <BrowseGridView
            mode={activeTab}
            items={catalog}
            watchlistIds={watchlistIds}
            continueEntries={continueEntries}
            upvotedIds={upvotedIds}
            upvoteCounts={upvoteCounts}
            onSelect={setSelectedItem}
            onPlay={(item) => handlePlay(item)}
            onToggleWatchlist={handleToggleWatchlist}
            onToggleUpvote={handleToggleUpvote}
            onHoverMedia={handleHoverMedia}
            onRemoveContinue={handleRemoveContinue}
            onGoHome={() => handleSelectTab('home')}
          />
        )}
      </main>

      {/* Clean Minimal Glass Footer */}
      <footer className="relative z-10 border-t border-white/10 bg-black/60 backdrop-blur-xl pb-8 pt-8">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#9CA3AF]">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-display font-bold text-sm text-white">
              Campus<span className="text-[var(--accent-primary)]">Stream</span>
            </span>
            <span aria-hidden="true">·</span>
            <span>Curated cinema, indie series &amp; open classics</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1.5 text-zinc-300 tabular-nums">
              <Wifi
                className={`h-3.5 w-3.5 ${
                  isOfflineReady ? 'text-emerald-400' : 'text-zinc-400'
                }`}
              />
              <span>
                {isOfflineReady ? 'Offline Ready' : 'PWA Cache'} ·{' '}
                {watchlistIds.length} in My List
              </span>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => setIsWrappedOpen(true)}
              className="inline-flex items-center gap-1 hover:text-white transition-colors cursor-pointer"
            >
              <Award className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
              <span>My Wrapped</span>
            </button>
            <button
              type="button"
              onClick={() => setIsRouletteOpen(true)}
              className="inline-flex items-center gap-1 hover:text-white transition-colors cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
              <span>Spin &amp; Watch</span>
            </button>
            <button
              type="button"
              onClick={() => handleSelectTab('movies')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Movies
            </button>
            <button
              type="button"
              onClick={() => handleSelectTab('series')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Web Series
            </button>
            <button
              type="button"
              onClick={() => handleSelectTab('watchlist')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              My List
            </button>
            <button
              type="button"
              onClick={() => setIsAddVideoOpen(true)}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Add Video
            </button>
            <button
              type="button"
              onClick={() => setIsSourceModalOpen(true)}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Catalog Source
            </button>
            <PWAInstallButton variant="footer" />
          </div>
        </div>
      </footer>

      {!isOnline && (
        <div
          role="status"
          className="fixed bottom-16 md:bottom-4 left-4 z-40 inline-flex items-center gap-2 rounded-lg bg-[#0D0D14]/90 border border-amber-500/40 px-3.5 py-2 text-xs font-medium text-amber-300 shadow-lg backdrop-blur-xl"
        >
          <WifiOff className="h-3.5 w-3.5 shrink-0" />
          <span>Offline Mode — Cached catalog active</span>
        </div>
      )}

      {/* Floating Mobile Install Banner (when install prompt available) */}
      <PWAInstallBanner isHidden={Boolean(playback)} />

      {/* Floating Bottom Navigation Dock */}
      <FloatingIslandNav
        activeTab={activeTab}
        isHidden={Boolean(playback) || isSplitViewOpen}
        watchlistCount={watchlistIds.length}
        onSelectTab={handleSelectTab}
        onJumpVibeCheck={handleJumpVibeCheck}
        onOpenRoulette={() => setIsRouletteOpen(true)}
        onOpenSplitView={() => setIsSplitViewOpen(true)}
      />

      {/* Ctrl+K / Cmd+K Spotlight Command Palette */}
      <CommandPaletteModal
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
        catalog={catalog}
        collections={collections}
        vibeTheme={vibeTheme}
        ambientBackdrop={ambientBackdrop}
        onSelectMedia={setSelectedItem}
        onPlayMedia={(item) => handlePlay(item)}
        onChangeVibeTheme={setVibeTheme}
        onChangeAmbientBackdrop={setAmbientBackdrop}
        onOpenRoulette={() => setIsRouletteOpen(true)}
        onOpenWrapped={() => setIsWrappedOpen(true)}
        onOpenAddVideo={() => setIsAddVideoOpen(true)}
        onOpenSplitView={() => setIsSplitViewOpen(true)}
        onSelectTab={handleSelectTab}
        onJumpVibeCheck={handleJumpVibeCheck}
      />

      {/* Dual Stream Split View Modal */}
      <SplitViewModal
        isOpen={isSplitViewOpen}
        onClose={() => setIsSplitViewOpen(false)}
        catalog={catalog}
      />

      {/* Movie / Series Details Modal */}
      <MediaDetailModal
        item={selectedItem}
        isSaved={selectedItem ? watchlistIds.includes(selectedItem.id) : false}
        hasUpvoted={selectedItem ? upvotedIds.includes(selectedItem.id) : false}
        upvoteCount={selectedItem ? upvoteCounts[selectedItem.id] ?? 0 : 0}
        continueEntry={
          selectedItem ? continueMap.get(selectedItem.id) : undefined
        }
        collections={collections}
        onToggleCollectionItem={handleToggleMediaInCollection}
        onCreateCollection={handleCreateCollection}
        onClose={() => setSelectedItem(null)}
        onPlay={handlePlay}
        onToggleWatchlist={handleToggleWatchlist}
        onToggleUpvote={handleToggleUpvote}
        onDeleteUserItem={handleDeleteUserVideo}
      />

      {/* Persistent Fullscreen / Floating Mini Video Player */}
      {playback && (
        <VideoPlayerModal
          item={playback.item}
          episode={playback.episode}
          activeProfileId={activeProfileId}
          activeProfileName={activeProfile.name}
          initialProgressSeconds={playback.initialProgressSeconds}
          initialSeekSeconds={playback.initialSeekSeconds}
          initialRoomCode={playback.initialRoomCode}
          suggestDimmer={timeSlot.suggestDimmer}
          recommendedItem={recommendedPlaybackItem}
          onPlayRecommended={(nextItem) => handlePlay(nextItem)}
          onClose={() => setPlayback(null)}
          onSelectEpisode={(nextEp) =>
            setPlayback((prev) =>
              prev
                ? {
                    item: prev.item,
                    episode: nextEp,
                    initialProgressSeconds:
                      continueMap.get(prev.item.id)?.episodeProgress?.[nextEp.id]
                        ?.progressSeconds || 0,
                    initialSeekSeconds: null,
                    initialRoomCode: prev.initialRoomCode,
                  }
                : null
            )
          }
          onSaveProgress={handleSaveProgress}
          onMomentsChanged={() => {
            setMomentsVersion((v) => v + 1);
            pushLibraryToCloud();
          }}
        />
      )}

      {/* Campus Wrapped Vertical Story Stats Modal */}
      <CampusWrappedModal
        isOpen={isWrappedOpen}
        onClose={() => setIsWrappedOpen(false)}
        profile={activeProfile}
        catalog={catalog}
        continueEntries={continueEntries}
        watchlistIds={watchlistIds}
        upvotedIds={upvotedIds}
        momentsCount={momentsCount}
        onPlayTitle={(item) => handlePlay(item)}
      />

      {/* Who's Watching Profile Selector Modal */}
      <ProfileGateModal
        isOpen={isProfileGateOpen}
        onClose={() => setIsProfileGateOpen(false)}
        profiles={profiles}
        activeProfileId={activeProfileId}
        onSelectProfile={handleSelectProfile}
        onSaveProfiles={handleSaveProfiles}
      />

      {/* Surprise Me Cinematic Roulette Modal */}
      <RouletteWheelModal
        isOpen={isRouletteOpen}
        onClose={() => setIsRouletteOpen(false)}
        items={catalog}
        onPlay={(item) => handlePlay(item)}
        onSelectDetails={setSelectedItem}
      />

      {/* In-App Add YouTube Video Modal */}
      <AddVideoModal
        isOpen={isAddVideoOpen}
        onClose={() => setIsAddVideoOpen(false)}
        allCatalog={catalog}
        userAddedItems={userAddedVideos}
        onAddVideo={handleAddVideo}
        onAddVideos={handleAddVideos}
        onDeleteVideo={handleDeleteUserVideo}
      />

      {/* Modular JSON Catalog Source Modal */}
      <CatalogSourceModal
        isOpen={isSourceModalOpen}
        onClose={() => setIsSourceModalOpen(false)}
        onApplySource={handleApplyCatalogSource}
      />
    </div>
  );
}
