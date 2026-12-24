import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Maximize,
  Minimize,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Episode, MediaItem } from '../types/media';

interface VideoPlayerModalProps {
  item: MediaItem;
  episode?: Episode;
  initialProgressSeconds?: number;
  onClose: () => void;
  onSelectEpisode: (episode: Episode) => void;
  onSaveProgress: (payload: {
    mediaId: string;
    episode?: Episode;
    progressSeconds: number;
    durationSeconds: number;
  }) => void;
}

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function VideoPlayerModal({
  item,
  episode,
  initialProgressSeconds = 0,
  onClose,
  onSelectEpisode,
  onSaveProgress,
}: VideoPlayerModalProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const hideControlsTimer = useRef<number | null>(null);

  const activeSource = episode ? episode.videoSource : item.videoSource;
  const activeVideoType = episode ? episode.videoType : item.videoType;
  const activeTitle = episode
    ? `${item.title} · Ep ${episode.episodeNumber}: ${episode.title}`
    : item.title;

  const nextEpisode =
    item.type === 'series' && item.episodes && episode
      ? item.episodes.find(
          (ep) => ep.episodeNumber === episode.episodeNumber + 1
        )
      : item.type === 'series' && item.episodes && !episode
        ? item.episodes[1]
        : undefined;

  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(0.9);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(
    episode?.durationSeconds || item.durationSeconds || 0
  );
  const [bufferedPercent, setBufferedPercent] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [streamError, setStreamError] = useState<string | null>(null);
  const [showNextPrompt, setShowNextPrompt] = useState(false);
  const [dismissedNextPrompt, setDismissedNextPrompt] = useState(false);

  const resetControlsTimeout = useCallback(() => {
    setShowControls(true);
    if (hideControlsTimer.current) {
      window.clearTimeout(hideControlsTimer.current);
    }
    if (isPlaying && activeVideoType === 'mp4') {
      hideControlsTimer.current = window.setTimeout(() => {
        setShowControls(false);
      }, 2800);
    }
  }, [isPlaying, activeVideoType]);

  // Reset per-episode state when source changes
  useEffect(() => {
    setStreamError(null);
    setShowNextPrompt(false);
    setDismissedNextPrompt(false);
    setCurrentTime(0);
    setIsPlaying(true);
    setShowControls(true);
  }, [activeSource, episode?.id]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !document.fullscreenElement) {
        onClose();
      } else if (e.key === ' ' && activeVideoType === 'mp4') {
        e.preventDefault();
        togglePlayPause();
      } else if (e.key === 'ArrowRight' && activeVideoType === 'mp4') {
        seekBy(10);
      } else if (e.key === 'ArrowLeft' && activeVideoType === 'mp4') {
        seekBy(-10);
      } else if (e.key.toLowerCase() === 'f') {
        toggleFullscreen();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = '';
    };
  });

  // Track YouTube watch session progress lightly so Continue Watching updates
  useEffect(() => {
    if (activeVideoType !== 'youtube') return;
    const estDuration =
      episode?.durationSeconds || item.durationSeconds || 600;
    let elapsed = Math.max(initialProgressSeconds, 30);

    onSaveProgress({
      mediaId: item.id,
      episode,
      progressSeconds: elapsed,
      durationSeconds: estDuration,
    });

    const interval = window.setInterval(() => {
      elapsed = Math.min(elapsed + 10, estDuration);
      onSaveProgress({
        mediaId: item.id,
        episode,
        progressSeconds: elapsed,
        durationSeconds: estDuration,
      });
    }, 10000);

    return () => window.clearInterval(interval);
  }, [activeVideoType, item.id, episode?.id]);

  // Listen for fullscreen changes
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const togglePlayPause = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      video.play().catch(() => {});
      setIsPlaying(true);
    } else {
      video.pause();
      setIsPlaying(false);
    }
    resetControlsTimeout();
  };

  const seekBy = (delta: number) => {
    const video = videoRef.current;
    if (!video) return;
    const target = Math.max(0, Math.min(video.duration || 0, video.currentTime + delta));
    video.currentTime = target;
    setCurrentTime(target);
    resetControlsTimeout();
  };

  const handleSeekSlider = (value: number) => {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = value;
    setCurrentTime(value);
    resetControlsTimeout();
  };

  const handleVolumeChange = (nextVol: number) => {
    const video = videoRef.current;
    setVolume(nextVol);
    setIsMuted(nextVol === 0);
    if (video) {
      video.volume = nextVol;
      video.muted = nextVol === 0;
    }
  };

  const toggleMute = () => {
    const video = videoRef.current;
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    if (video) {
      video.muted = nextMuted;
    }
  };

  const cyclePlaybackRate = () => {
    const rates = [1, 1.25, 1.5, 2];
    const nextRate = rates[(rates.indexOf(playbackRate) + 1) % rates.length];
    setPlaybackRate(nextRate);
    if (videoRef.current) {
      videoRef.current.playbackRate = nextRate;
    }
  };

  const toggleFullscreen = async () => {
    const el = containerRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) {
        await el.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore fullscreen denial
    }
  };

  const handleBack = () => {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
    onClose();
  };

  const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <div
      ref={containerRef}
      onMouseMove={resetControlsTimeout}
      onTouchStart={resetControlsTimeout}
      className="fixed inset-0 z-50 bg-black flex flex-col justify-center select-none animate-view-in"
      role="dialog"
      aria-modal="true"
      aria-label={`Now playing ${activeTitle}`}
    >
      {/* Top Bar */}
      <div
        className={`absolute top-0 left-0 right-0 z-30 flex items-center justify-between gap-4 px-4 sm:px-8 py-4 bg-gradient-to-b from-black/85 via-black/45 to-transparent transition-opacity duration-200 ${
          activeVideoType === 'youtube' || showControls
            ? 'opacity-100'
            : 'opacity-0 pointer-events-none'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={handleBack}
            className="min-h-[44px] inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white text-sm font-medium backdrop-blur-md transition-colors cursor-pointer shrink-0"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back</span>
          </button>
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-semibold text-white truncate">
              {activeTitle}
            </h2>
            <p className="text-xs text-zinc-400 truncate">
              {item.language} · {item.genre}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {nextEpisode && (
            <button
              type="button"
              onClick={() => onSelectEpisode(nextEpisode)}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white/10 hover:bg-[#E50914] text-white text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
            >
              <SkipForward className="h-4 w-4" />
              <span className="hidden sm:inline">
                Next: Ep {nextEpisode.episodeNumber}
              </span>
              <span className="sm:hidden">Next Ep</span>
            </button>
          )}

          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
          >
            {isFullscreen ? (
              <Minimize className="h-4 w-4" />
            ) : (
              <Maximize className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      {/* Video Surface */}
      {activeVideoType === 'youtube' ? (
        <div className="relative w-full h-full flex items-center justify-center bg-black pt-16 pb-4 px-0 sm:px-6">
          <div className="w-full max-w-[1440px] max-h-[84vh] aspect-video rounded-none sm:rounded-xl overflow-hidden bg-[#0A0A0C] border border-white/10">
            <iframe
              key={activeSource}
              src={`https://www.youtube.com/embed/${activeSource.includes('youtu') ? activeSource.split(/(?:v=|youtu\.be\/|embed\/)/).pop()?.split(/[?&]/)[0] || activeSource : activeSource}?autoplay=1&rel=0&modestbranding=1`}
              title={activeTitle}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              className="w-full h-full border-0"
            />
          </div>
        </div>
      ) : (
        <div className="relative w-full h-full flex items-center justify-center bg-black">
          <video
            ref={videoRef}
            key={activeSource}
            src={activeSource}
            autoPlay
            playsInline
            onClick={togglePlayPause}
            onLoadedMetadata={(e) => {
              const vid = e.currentTarget;
              if (vid.duration && Number.isFinite(vid.duration)) {
                setDuration(vid.duration);
                if (
                  initialProgressSeconds > 5 &&
                  initialProgressSeconds < vid.duration - 10
                ) {
                  vid.currentTime = initialProgressSeconds;
                  setCurrentTime(initialProgressSeconds);
                }
              }
            }}
            onTimeUpdate={(e) => {
              const vid = e.currentTarget;
              setCurrentTime(vid.currentTime);
              if (vid.buffered.length > 0 && vid.duration > 0) {
                const end = vid.buffered.end(vid.buffered.length - 1);
                setBufferedPercent((end / vid.duration) * 100);
              }
              // Trigger Next Episode prompt in final 15 seconds
              if (
                nextEpisode &&
                !dismissedNextPrompt &&
                vid.duration > 20 &&
                vid.duration - vid.currentTime <= 15
              ) {
                setShowNextPrompt(true);
              }
              // Save progress every ~3 seconds
              if (Math.floor(vid.currentTime) % 3 === 0 && vid.duration > 0) {
                onSaveProgress({
                  mediaId: item.id,
                  episode,
                  progressSeconds: vid.currentTime,
                  durationSeconds: vid.duration,
                });
              }
            }}
            onPlay={() => setIsPlaying(true)}
            onPause={() => {
              setIsPlaying(false);
              if (videoRef.current && videoRef.current.duration > 0) {
                onSaveProgress({
                  mediaId: item.id,
                  episode,
                  progressSeconds: videoRef.current.currentTime,
                  durationSeconds: videoRef.current.duration,
                });
              }
            }}
            onEnded={() => {
              setIsPlaying(false);
              setShowControls(true);
              if (nextEpisode) {
                setShowNextPrompt(true);
              }
            }}
            onError={() => {
              setStreamError(
                'Unable to stream this video URL right now. Try switching episodes or checking your connection.'
              );
            }}
            className="w-full h-full max-h-screen object-contain cursor-pointer"
          />

          {/* Stream Error Overlay */}
          {streamError && (
            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/90 p-6 text-center">
              <AlertCircle className="h-10 w-10 text-[#E50914] mb-3" />
              <p className="text-base font-medium text-white max-w-md mb-4">
                {streamError}
              </p>
              <button
                type="button"
                onClick={handleBack}
                className="px-5 py-2.5 rounded-lg bg-[#E50914] text-white text-sm font-semibold cursor-pointer"
              >
                Return to Catalog
              </button>
            </div>
          )}

          {/* Next Episode Prompt Card for Series */}
          {nextEpisode && showNextPrompt && !streamError && (
            <div className="absolute bottom-24 right-5 sm:right-8 z-30 max-w-xs w-full p-4 rounded-xl bg-[#141418]/95 backdrop-blur-md border border-white/15 shadow-2xl">
              <p className="text-xs font-medium text-[#E50914] mb-1">
                Up Next · Episode {nextEpisode.episodeNumber}
              </p>
              <h3 className="text-sm font-bold text-white truncate mb-3">
                {nextEpisode.title}
              </h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onSelectEpisode(nextEpisode)}
                  className="flex-1 min-h-[40px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[#E50914] hover:bg-[#F41622] text-white text-xs font-semibold cursor-pointer"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  <span>Play Next Episode</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowNextPrompt(false);
                    setDismissedNextPrompt(true);
                  }}
                  className="min-h-[40px] px-3 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-zinc-200 text-xs font-medium cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}

          {/* Custom HTML5 Player Controls */}
          <div
            className={`absolute bottom-0 left-0 right-0 z-20 px-4 sm:px-8 pb-5 pt-14 bg-gradient-to-t from-black/90 via-black/55 to-transparent transition-opacity duration-200 ${
              showControls ? 'opacity-100' : 'opacity-0 pointer-events-none'
            }`}
          >
            {/* Seek Bar */}
            <div className="relative flex items-center h-6 mb-2 group/seek">
              <div className="absolute left-0 right-0 h-1.5 rounded-full bg-white/20 overflow-hidden pointer-events-none">
                <div
                  className="h-full bg-white/30"
                  style={{ width: `${Math.min(100, bufferedPercent)}%` }}
                />
                <div
                  className="h-full bg-[#E50914] -mt-1.5"
                  style={{ width: `${Math.min(100, progressPercent)}%` }}
                />
              </div>
              <input
                type="range"
                min={0}
                max={duration || 100}
                step={0.5}
                value={currentTime}
                aria-label="Seek video progress"
                onChange={(e) => handleSeekSlider(Number(e.target.value))}
                className="relative w-full h-5 opacity-0 cursor-pointer z-10"
              />
            </div>

            {/* Bottom Buttons Row */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 sm:gap-3">
                <button
                  type="button"
                  onClick={togglePlayPause}
                  aria-label={isPlaying ? 'Pause' : 'Play'}
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg hover:bg-white/10 text-white cursor-pointer"
                >
                  {isPlaying ? (
                    <Pause className="h-5 w-5 fill-current" />
                  ) : (
                    <Play className="h-5 w-5 fill-current" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => seekBy(-10)}
                  aria-label="Rewind 10 seconds"
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg hover:bg-white/10 text-zinc-200 hover:text-white cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={() => seekBy(10)}
                  aria-label="Forward 10 seconds"
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg hover:bg-white/10 text-zinc-200 hover:text-white cursor-pointer"
                >
                  <RotateCw className="h-4 w-4" />
                </button>

                <div className="hidden sm:flex items-center gap-2">
                  <button
                    type="button"
                    onClick={toggleMute}
                    aria-label={isMuted ? 'Unmute' : 'Mute'}
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg hover:bg-white/10 text-zinc-200 hover:text-white cursor-pointer"
                  >
                    {isMuted || volume === 0 ? (
                      <VolumeX className="h-4 w-4" />
                    ) : (
                      <Volume2 className="h-4 w-4" />
                    )}
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={isMuted ? 0 : volume}
                    aria-label="Volume"
                    onChange={(e) => handleVolumeChange(Number(e.target.value))}
                    className="w-20 accent-[#E50914] cursor-pointer"
                  />
                </div>

                <span className="text-xs sm:text-sm font-mono text-zinc-300 tabular-nums pl-1">
                  {formatTime(currentTime)} / {formatTime(duration)}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={cyclePlaybackRate}
                  className="min-h-[40px] px-3 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-mono font-medium text-white tabular-nums cursor-pointer"
                >
                  {playbackRate}x
                </button>
                <button
                  type="button"
                  onClick={toggleFullscreen}
                  aria-label={
                    isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'
                  }
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg hover:bg-white/10 text-white cursor-pointer"
                >
                  {isFullscreen ? (
                    <Minimize className="h-4 w-4" />
                  ) : (
                    <Maximize className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
