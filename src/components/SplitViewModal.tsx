import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Columns2,
  Pause,
  Play,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  extractYouTubeId,
  extractYouTubePlaylistId,
} from '../services/shareService';
import { MediaItem } from '../types/media';
import { triggerHaptic } from '../utils/haptics';

interface SplitViewModalProps {
  isOpen: boolean;
  onClose: () => void;
  catalog: MediaItem[];
}

interface PaneState {
  mediaId: string;
  isMuted: boolean;
  volume: number;
  isPlaying: boolean;
}

function SplitPane({
  sideLabel,
  catalog,
  pane,
  onChangeMedia,
  onTogglePlay,
  onToggleMute,
  onChangeVolume,
}: {
  sideLabel: string;
  catalog: MediaItem[];
  pane: PaneState;
  onChangeMedia: (mediaId: string) => void;
  onTogglePlay: () => void;
  onToggleMute: () => void;
  onChangeVolume: (vol: number) => void;
}) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const item = useMemo(
    () => catalog.find((m) => m.id === pane.mediaId) || catalog[0],
    [catalog, pane.mediaId]
  );

  const isYouTube =
    item?.videoType === 'youtube' || item?.videoType === 'youtube-playlist';

  const sendYT = (func: string, args: unknown[] = []) => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    win.postMessage(JSON.stringify({ event: 'command', func, args }), '*');
  };

  useEffect(() => {
    if (!item) return;
    if (isYouTube) {
      sendYT(pane.isMuted ? 'mute' : 'unMute');
      sendYT('setVolume', [Math.round(pane.volume * 100)]);
      sendYT(pane.isPlaying ? 'playVideo' : 'pauseVideo');
    } else if (videoRef.current) {
      videoRef.current.muted = pane.isMuted;
      videoRef.current.volume = pane.volume;
      if (pane.isPlaying) {
        videoRef.current.play().catch(() => {});
      } else {
        videoRef.current.pause();
      }
    }
  }, [pane.isMuted, pane.volume, pane.isPlaying, isYouTube, item]);

  if (!item) return null;

  const embedSrc =
    item.videoType === 'youtube-playlist'
      ? `https://www.youtube.com/embed/videoseries?list=${extractYouTubePlaylistId(
          item.videoSource
        )}&autoplay=1&rel=0&modestbranding=1&enablejsapi=1${
          pane.isMuted ? '&mute=1' : ''
        }`
      : `https://www.youtube.com/embed/${extractYouTubeId(
          item.videoSource
        )}?autoplay=1&rel=0&modestbranding=1&enablejsapi=1${
          pane.isMuted ? '&mute=1' : ''
        }`;

  return (
    <section
      aria-label={`${sideLabel} stream`}
      className="flex flex-col rounded-2xl bg-[#0D0D14]/90 border border-white/10 overflow-hidden shadow-2xl"
    >
      {/* Top Pane Selector Bar */}
      <div className="flex items-center justify-between gap-2.5 px-3.5 py-2.5 bg-white/[0.04] border-b border-white/10">
        <span className="text-[11px] font-mono font-semibold text-[var(--accent-primary)] shrink-0">
          {sideLabel}
        </span>

        <select
          aria-label={`${sideLabel} video selector`}
          value={item.id}
          onChange={(e) => {
            triggerHaptic(10);
            onChangeMedia(e.target.value);
          }}
          className="flex-1 min-w-0 h-8 px-2.5 rounded-lg bg-[#07080F] border border-white/15 text-xs font-medium text-white focus:outline-none focus:border-[var(--accent-primary)] truncate"
        >
          {catalog.map((m) => (
            <option key={m.id} value={m.id}>
              {m.title} ({m.genre} · {m.language})
            </option>
          ))}
        </select>
      </div>

      {/* Responsive 16:9 Stream Stage */}
      <div className="relative aspect-video w-full bg-black">
        {isYouTube ? (
          <iframe
            ref={iframeRef}
            key={item.id}
            src={embedSrc}
            title={`${sideLabel}: ${item.title}`}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            onLoad={() => {
              sendYT('setVolume', [Math.round(pane.volume * 100)]);
              if (pane.isMuted) sendYT('mute');
            }}
            className="w-full h-full border-0"
          />
        ) : (
          <video
            ref={videoRef}
            key={item.id}
            src={item.videoSource}
            autoPlay
            playsInline
            muted={pane.isMuted}
            controls={false}
            className="w-full h-full object-contain"
          />
        )}
      </div>

      {/* Independent Audio & Playback Strip */}
      <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 bg-white/[0.03] border-t border-white/10">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => {
              triggerHaptic(10);
              onTogglePlay();
            }}
            aria-label={pane.isPlaying ? 'Pause stream' : 'Play stream'}
            className="h-8 w-8 rounded-lg bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white flex items-center justify-center shrink-0 cursor-pointer"
          >
            {pane.isPlaying ? (
              <Pause className="h-3.5 w-3.5 fill-current" />
            ) : (
              <Play className="h-3.5 w-3.5 fill-current ml-0.5" />
            )}
          </button>

          <div className="min-w-0">
            <p className="text-xs font-semibold text-white truncate">
              {item.title}
            </p>
            <p className="text-[11px] text-[#9CA3AF] truncate">
              {item.genre} · {item.language}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              triggerHaptic(8);
              onToggleMute();
            }}
            aria-label={pane.isMuted ? 'Unmute stream' : 'Mute stream'}
            className={`h-8 px-2.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              pane.isMuted
                ? 'bg-[#E50914]/20 border-[#E50914]/40 text-red-200'
                : 'bg-white/[0.06] border-white/10 text-zinc-200 hover:text-white'
            }`}
          >
            {pane.isMuted || pane.volume === 0 ? (
              <VolumeX className="h-3.5 w-3.5" />
            ) : (
              <Volume2 className="h-3.5 w-3.5" />
            )}
            <span>{pane.isMuted ? 'Muted' : 'Audio'}</span>
          </button>

          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            aria-label={`${sideLabel} volume`}
            value={pane.isMuted ? 0 : pane.volume}
            onChange={(e) => onChangeVolume(Number(e.target.value))}
            className="w-20 sm:w-24 accent-[var(--accent-primary)] cursor-pointer"
          />
        </div>
      </div>
    </section>
  );
}

export function SplitViewModal({
  isOpen,
  onClose,
  catalog,
}: SplitViewModalProps) {
  const defaultLeftId = useMemo(() => {
    const scenic = catalog.find(
      (m) => m.genre === 'Documentary' || m.genres?.includes('Documentary')
    );
    return scenic?.id || catalog[0]?.id || '';
  }, [catalog]);

  const defaultRightId = useMemo(() => {
    const musicOrComedy = catalog.find(
      (m) =>
        m.id !== defaultLeftId &&
        (m.videoType === 'youtube-playlist' ||
          m.genre === 'Music' ||
          m.genre === 'Comedy')
    );
    return (
      musicOrComedy?.id ||
      catalog.find((m) => m.id !== defaultLeftId)?.id ||
      defaultLeftId
    );
  }, [catalog, defaultLeftId]);

  const [leftPane, setLeftPane] = useState<PaneState>({
    mediaId: defaultLeftId,
    isMuted: false,
    volume: 0.7,
    isPlaying: true,
  });

  const [rightPane, setRightPane] = useState<PaneState>({
    mediaId: defaultRightId,
    isMuted: true,
    volume: 0.5,
    isPlaying: true,
  });

  useEffect(() => {
    if (!leftPane.mediaId && defaultLeftId) {
      setLeftPane((p) => ({ ...p, mediaId: defaultLeftId }));
    }
    if (!rightPane.mediaId && defaultRightId) {
      setRightPane((p) => ({ ...p, mediaId: defaultRightId }));
    }
  }, [defaultLeftId, defaultRightId, leftPane.mediaId, rightPane.mediaId]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [isOpen, onClose]);

  if (!isOpen || catalog.length === 0) return null;

  const handleSwapSides = () => {
    triggerHaptic(15);
    setLeftPane(rightPane);
    setRightPane(leftPane);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#050508]/95 backdrop-blur-2xl flex flex-col overflow-y-auto animate-view-in"
      role="dialog"
      aria-modal="true"
      aria-label="Dual Stream Split View"
    >
      {/* Top Split View Bar */}
      <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 px-4 sm:px-8 py-3.5 bg-[#07080F]/90 backdrop-blur-xl border-b border-white/10">
        <div className="flex items-center gap-3 min-w-0">
          <div className="h-9 w-9 rounded-xl bg-[var(--accent-primary)]/20 border border-[var(--accent-primary)]/40 text-[var(--accent-primary)] flex items-center justify-center shrink-0">
            <Columns2 className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-base sm:text-lg font-bold text-white truncate">
              Dual Stream Split View
            </h2>
            <p className="text-xs text-[#9CA3AF] truncate">
              Watch two streams side-by-side with independent audio control
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleSwapSides}
            className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-xs font-semibold text-white cursor-pointer"
          >
            <ArrowLeftRight className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
            <span>Swap Sides</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Split View"
            className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white text-xs font-semibold cursor-pointer"
          >
            <X className="h-4 w-4" />
            <span>Exit Split</span>
          </button>
        </div>
      </header>

      {/* Dual Video Grid (Stacks cleanly vertically on mobile, side-by-side on desktop) */}
      <div className="flex-1 w-full max-w-[1600px] mx-auto px-4 sm:px-8 py-5 sm:py-8 flex items-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
          <SplitPane
            sideLabel="Left Screen"
            catalog={catalog}
            pane={leftPane}
            onChangeMedia={(mediaId) =>
              setLeftPane((p) => ({ ...p, mediaId, isPlaying: true }))
            }
            onTogglePlay={() =>
              setLeftPane((p) => ({ ...p, isPlaying: !p.isPlaying }))
            }
            onToggleMute={() =>
              setLeftPane((p) => ({ ...p, isMuted: !p.isMuted }))
            }
            onChangeVolume={(vol) =>
              setLeftPane((p) => ({
                ...p,
                volume: vol,
                isMuted: vol === 0,
              }))
            }
          />

          <SplitPane
            sideLabel="Right Screen"
            catalog={catalog}
            pane={rightPane}
            onChangeMedia={(mediaId) =>
              setRightPane((p) => ({ ...p, mediaId, isPlaying: true }))
            }
            onTogglePlay={() =>
              setRightPane((p) => ({ ...p, isPlaying: !p.isPlaying }))
            }
            onToggleMute={() =>
              setRightPane((p) => ({ ...p, isMuted: !p.isMuted }))
            }
            onChangeVolume={(vol) =>
              setRightPane((p) => ({
                ...p,
                volume: vol,
                isMuted: vol === 0,
              }))
            }
          />
        </div>
      </div>
    </div>
  );
}
