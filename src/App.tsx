import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, WifiOff } from 'lucide-react';
import { BrowseGridView } from './components/BrowseGridView';
import { CatalogSkeleton } from './components/CatalogSkeleton';
import { CatalogSourceModal } from './components/CatalogSourceModal';
import { HeroBanner } from './components/HeroBanner';
import { MediaCarousel } from './components/MediaCarousel';
import { MediaDetailModal } from './components/MediaDetailModal';
import { Navbar } from './components/Navbar';
import { PWAInstallButton } from './components/PWAInstallButton';
import { VideoPlayerModal } from './components/VideoPlayerModal';
import { fetchCatalog, setCatalogSourceUrl } from './services/catalogService';
import {
  getContinueWatching,
  getWatchlist,
  removeContinueWatching,
  saveWatchlist,
  upsertContinueWatching,
} from './services/storageService';
import {
  ContinueWatchingEntry,
  Episode,
  MediaItem,
  NavTab,
} from './types/media';

interface ActivePlayback {
  item: MediaItem;
  episode?: Episode;
  initialProgressSeconds: number;
}

export default function App() {
  const [catalog, setCatalog] = useState<MediaItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [selectedItem, setSelectedItem] = useState<MediaItem | null>(null);
  const [playback, setPlayback] = useState<ActivePlayback | null>(null);
  const [isSourceModalOpen, setIsSourceModalOpen] = useState(false);

  const [watchlistIds, setWatchlistIds] = useState<string[]>(() => getWatchlist());
  const [continueEntries, setContinueEntries] = useState<ContinueWatchingEntry[]>(
    () => getContinueWatching()
  );

  const loadCatalogData = useCallback(async (overrideUrl?: string) => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const data = await fetchCatalog(overrideUrl);
      setCatalog(data);
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : 'Unable to load catalog.'
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    loadCatalogData();
  }, [loadCatalogData]);

  const handleSelectTab = (tab: NavTab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleWatchlist = useCallback((id: string) => {
    setWatchlistIds((prev) => {
      const next = prev.includes(id)
        ? prev.filter((item) => item !== id)
        : [id, ...prev];
      saveWatchlist(next);
      return next;
    });
  }, []);

  const continueMap = useMemo(() => {
    const map = new Map<string, ContinueWatchingEntry>();
    continueEntries.forEach((entry) => map.set(entry.mediaId, entry));
    return map;
  }, [continueEntries]);

  const handlePlay = useCallback(
    (item: MediaItem, explicitEpisode?: Episode) => {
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

      const resumeSeconds =
        existing &&
        (!episodeToPlay || existing.episodeId === episodeToPlay.id)
          ? existing.progressSeconds
          : 0;

      // Immediately ensure title enters Continue Watching on play
      const estDuration =
        episodeToPlay?.durationSeconds || item.durationSeconds || 600;
      const pct =
        resumeSeconds > 0
          ? Math.max(5, Math.round((resumeSeconds / estDuration) * 100))
          : 5;

      const updated = upsertContinueWatching({
        mediaId: item.id,
        episodeId: episodeToPlay?.id,
        episodeNumber: episodeToPlay?.episodeNumber,
        episodeTitle: episodeToPlay?.title,
        progressSeconds: resumeSeconds || Math.round(estDuration * 0.05),
        durationSeconds: estDuration,
        progressPercent: pct,
      });
      setContinueEntries(updated);

      setSelectedItem(null);
      setPlayback({
        item,
        episode: episodeToPlay,
        initialProgressSeconds: resumeSeconds,
      });
    },
    [continueMap]
  );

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
      const updated = upsertContinueWatching({
        mediaId,
        episodeId: episode?.id,
        episodeNumber: episode?.episodeNumber,
        episodeTitle: episode?.title,
        progressSeconds,
        durationSeconds,
        progressPercent,
      });
      setContinueEntries(updated);
    },
    []
  );

  const handleRemoveContinue = useCallback((mediaId: string) => {
    const updated = removeContinueWatching(mediaId);
    setContinueEntries(updated);
  }, []);

  const handleApplyCatalogSource = async (url: string | null) => {
    const data = await fetchCatalog(url || undefined);
    setCatalogSourceUrl(url);
    setCatalog(data);
  };

  // Derived collections for Home carousels
  const featuredItems = useMemo(() => {
    const flagged = catalog.filter((m) => m.featured);
    return flagged.length > 0 ? flagged : catalog.slice(0, 2);
  }, [catalog]);

  const continueWatchingItems = useMemo(() => {
    return continueEntries
      .map((entry) => catalog.find((m) => m.id === entry.mediaId))
      .filter((m): m is MediaItem => Boolean(m));
  }, [continueEntries, catalog]);

  const trendingItems = useMemo(
    () => catalog.filter((m) => m.trending),
    [catalog]
  );

  const fullMovies = useMemo(
    () => catalog.filter((m) => m.type === 'movie'),
    [catalog]
  );

  const webSeries = useMemo(
    () => catalog.filter((m) => m.type === 'series'),
    [catalog]
  );

  const classicGems = useMemo(
    () => catalog.filter((m) => m.classic),
    [catalog]
  );

  return (
    <div className="min-h-screen bg-[#0A0A0C] text-[#F9FAFB] flex flex-col">
      <Navbar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        watchlistCount={watchlistIds.length}
      />

      <main className="flex-1">
        {isLoading ? (
          <CatalogSkeleton />
        ) : loadError ? (
          <div className="min-h-[70vh] flex flex-col items-center justify-center px-6 text-center pt-16">
            <AlertCircle className="h-10 w-10 text-[#E50914] mb-3" />
            <h1 className="font-display text-2xl font-bold text-white mb-2">
              Unable to load catalog
            </h1>
            <p className="text-sm text-[#9CA3AF] max-w-md mb-6">{loadError}</p>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => loadCatalogData()}
                className="min-h-[44px] px-5 py-2.5 rounded-lg bg-[#E50914] hover:bg-[#F41622] text-white text-sm font-semibold cursor-pointer"
              >
                Retry
              </button>
              <button
                type="button"
                onClick={() => setIsSourceModalOpen(true)}
                className="min-h-[44px] px-5 py-2.5 rounded-lg bg-[#141418] border border-white/10 text-zinc-200 text-sm font-medium cursor-pointer"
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
            />

            <div className="relative z-10 -mt-4 sm:-mt-8 space-y-2">
              {continueWatchingItems.length > 0 && (
                <MediaCarousel
                  title="Continue Watching"
                  subtitle="Pick up right where you left off"
                  items={continueWatchingItems}
                  watchlistIds={watchlistIds}
                  onSelect={setSelectedItem}
                  onPlay={(item) => handlePlay(item)}
                  onToggleWatchlist={handleToggleWatchlist}
                  continueEntries={continueMap}
                  onRemoveContinue={handleRemoveContinue}
                />
              )}

              <MediaCarousel
                title="Trending Now"
                items={trendingItems}
                watchlistIds={watchlistIds}
                onSelect={setSelectedItem}
                onPlay={(item) => handlePlay(item)}
                onToggleWatchlist={handleToggleWatchlist}
              />

              <MediaCarousel
                title="Full Movies (Hindi & English)"
                items={fullMovies}
                watchlistIds={watchlistIds}
                onSelect={setSelectedItem}
                onPlay={(item) => handlePlay(item)}
                onToggleWatchlist={handleToggleWatchlist}
              />

              <MediaCarousel
                title="Popular Web Series"
                items={webSeries}
                watchlistIds={watchlistIds}
                onSelect={setSelectedItem}
                onPlay={(item) => handlePlay(item)}
                onToggleWatchlist={handleToggleWatchlist}
              />

              <MediaCarousel
                title="Classic & Public Domain Gems"
                items={classicGems}
                watchlistIds={watchlistIds}
                onSelect={setSelectedItem}
                onPlay={(item) => handlePlay(item)}
                onToggleWatchlist={handleToggleWatchlist}
              />
            </div>
          </div>
        ) : (
          <BrowseGridView
            mode={activeTab}
            items={catalog}
            watchlistIds={watchlistIds}
            continueEntries={continueEntries}
            onSelect={setSelectedItem}
            onPlay={(item) => handlePlay(item)}
            onToggleWatchlist={handleToggleWatchlist}
            onRemoveContinue={handleRemoveContinue}
            onGoHome={() => handleSelectTab('home')}
          />
        )}
      </main>

      {/* Clean Minimal Footer */}
      <footer className="border-t border-white/[0.06] bg-[#0A0A0C] pb-20 md:pb-8 pt-8">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#9CA3AF]">
          <div className="flex items-center gap-3">
            <span className="font-display font-bold text-sm text-white">
              Campus<span className="text-[#E50914]">Stream</span>
            </span>
            <span aria-hidden="true">·</span>
            <span>Curated cinema, indie series &amp; open classics</span>
          </div>

          <div className="flex flex-wrap items-center gap-5">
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
          className="fixed bottom-16 md:bottom-4 left-4 z-40 inline-flex items-center gap-2 rounded-lg bg-[#141418]/95 border border-amber-500/40 px-3.5 py-2 text-xs font-medium text-amber-300 shadow-lg backdrop-blur-md"
        >
          <WifiOff className="h-3.5 w-3.5 shrink-0" />
          <span>Offline Mode — Cached catalog active</span>
        </div>
      )}

      {/* Movie / Series Details Modal */}
      <MediaDetailModal
        item={selectedItem}
        isSaved={selectedItem ? watchlistIds.includes(selectedItem.id) : false}
        continueEntry={
          selectedItem ? continueMap.get(selectedItem.id) : undefined
        }
        onClose={() => setSelectedItem(null)}
        onPlay={handlePlay}
        onToggleWatchlist={handleToggleWatchlist}
      />

      {/* Fullscreen Video Player Modal */}
      {playback && (
        <VideoPlayerModal
          item={playback.item}
          episode={playback.episode}
          initialProgressSeconds={playback.initialProgressSeconds}
          onClose={() => setPlayback(null)}
          onSelectEpisode={(nextEp) =>
            setPlayback({
              item: playback.item,
              episode: nextEp,
              initialProgressSeconds: 0,
            })
          }
          onSaveProgress={handleSaveProgress}
        />
      )}

      {/* Modular JSON Catalog Source Modal */}
      <CatalogSourceModal
        isOpen={isSourceModalOpen}
        onClose={() => setIsSourceModalOpen(false)}
        onApplySource={handleApplyCatalogSource}
      />
    </div>
  );
}
