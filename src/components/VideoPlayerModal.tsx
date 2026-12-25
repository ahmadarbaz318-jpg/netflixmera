import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Bookmark,
  BookmarkPlus,
  Check,
  CloudRain,
  Copy,
  Disc3,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Flame,
  GripHorizontal,
  Headphones,
  Link2,
  Maximize,
  Maximize2,
  MessageCircle,
  Minimize,
  Moon,
  Pause,
  PictureInPicture2,
  Play,
  RectangleHorizontal,
  RotateCcw,
  RotateCw,
  Send,
  Share2,
  SkipForward,
  Sparkles,
  StickyNote,
  SunDim,
  Trash2,
  Users,
  Volume2,
  VolumeX,
  Wind,
  X,
} from 'lucide-react';
import {
  ambientAudio,
  AmbientMixerState,
  AmbientSoundChannel,
} from '../services/ambientAudioService';
import {
  buildMediaSharePayload,
  buildWatchDeepLink,
  buildWhatsAppHref,
  buildYouTubeExternalUrl,
  extractYouTubeId,
  extractYouTubePlaylistId,
  triggerNativeShareOrCopy,
} from '../services/shareService';
import {
  addMomentBookmark,
  addQuickNote,
  deleteMomentBookmark,
  deleteQuickNote,
  getMomentBookmarks,
  getQuickNotes,
} from '../services/storageService';
import {
  connectWatchPartyRoom,
  generateRoomCode,
  WatchPartyConnection,
  WatchPartyEvent,
} from '../services/watchPartyService';
import { Episode, MediaItem, MomentBookmark, QuickNote } from '../types/media';
import { triggerHaptic } from '../utils/haptics';
import { MediaImage } from './MediaImage';
import { WhatsAppIcon } from './WhatsAppIcon';

interface VideoPlayerModalProps {
  item: MediaItem;
  episode?: Episode;
  activeProfileId: string;
  activeProfileName?: string;
  initialProgressSeconds?: number;
  initialSeekSeconds?: number | null;
  initialRoomCode?: string | null;
  suggestDimmer?: boolean;
  recommendedItem?: MediaItem | null;
  onPlayRecommended?: (item: MediaItem) => void;
  onClose: () => void;
  onSelectEpisode: (episode: Episode) => void;
  onSaveProgress: (payload: {
    mediaId: string;
    episode?: Episode;
    progressSeconds: number;
    durationSeconds: number;
  }) => void;
  onMomentsChanged?: () => void;
}

interface FloatingEmoji {
  id: string;
  emoji: string;
  leftPercent: number;
}

interface PartyChatMessage {
  id: string;
  senderId: string;
  nickname: string;
  text: string;
  timestamp: number;
}

const SLEEP_OPTIONS = [
  { label: 'Off', minutes: 0 },
  { label: '15m', minutes: 15 },
  { label: '30m', minutes: 30 },
  { label: '45m', minutes: 45 },
  { label: '1h', minutes: 60 },
];

const PARTY_EMOJIS = ['🔥', '😂', '😱', '❤️', '👏'];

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

function parseTimestampInput(raw: string, fallbackSeconds: number): number {
  const trimmed = raw.trim();
  if (!trimmed) return fallbackSeconds;
  if (/^\d+$/.test(trimmed)) return Math.max(0, Number(trimmed));
  const parts = trimmed.split(':').map((p) => Number(p));
  if (parts.some((n) => !Number.isFinite(n) || n < 0)) return fallbackSeconds;
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return fallbackSeconds;
}

export function VideoPlayerModal({
  item,
  episode,
  activeProfileId,
  activeProfileName = 'Campus Peer',
  initialProgressSeconds = 0,
  initialSeekSeconds = null,
  initialRoomCode = null,
  suggestDimmer = false,
  recommendedItem = null,
  onPlayRecommended,
  onClose,
  onSelectEpisode,
  onSaveProgress,
  onMomentsChanged,
}: VideoPlayerModalProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const hideControlsTimer = useRef<number | null>(null);
  const senderIdRef = useRef(`tab_${Math.random().toString(36).slice(2, 9)}`);
  const partyConnectionRef = useRef<WatchPartyConnection | null>(null);
  const partyChatEndRef = useRef<HTMLDivElement>(null);

  const activeSource = episode ? episode.videoSource : item.videoSource;
  const activeVideoType = episode ? episode.videoType : item.videoType;
  const activeSkipIntro = episode?.skipIntro ?? item.skipIntro ?? 0;
  const isYouTubeType =
    activeVideoType === 'youtube' || activeVideoType === 'youtube-playlist';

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
  const [isTheatreMode, setIsTheatreMode] = useState(false);
  const [ambientEnabled, setAmbientEnabled] = useState(true);
  const [showControls, setShowControls] = useState(true);
  const [streamError, setStreamError] = useState<string | null>(null);
  const [showNextPrompt, setShowNextPrompt] = useState(false);
  const [dismissedNextPrompt, setDismissedNextPrompt] = useState(false);
  const [countdownSeconds, setCountdownSeconds] = useState<number | null>(null);

  // Floating Mini Player state
  const [isMinimized, setIsMinimized] = useState(false);
  const [miniOffset, setMiniOffset] = useState({ x: 0, y: 0 });
  const dragStateRef = useRef<{
    dragging: boolean;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  }>({ dragging: false, startX: 0, startY: 0, originX: 0, originY: 0 });

  // Sleep Timer state
  const [sleepMenuOpen, setSleepMenuOpen] = useState(false);
  const [sleepRemainingSec, setSleepRemainingSec] = useState<number | null>(
    null
  );
  const [sleepPausedNotice, setSleepPausedNotice] = useState(false);

  // Watch Party state
  const [isPartyOpen, setIsPartyOpen] = useState(Boolean(initialRoomCode));
  const [roomCode, setRoomCode] = useState<string | null>(initialRoomCode);
  const [partyTransport, setPartyTransport] = useState<'supabase' | 'local'>(
    'local'
  );
  const [partyNickname, setPartyNickname] = useState(activeProfileName);
  const [partyChatMessages, setPartyChatMessages] = useState<
    PartyChatMessage[]
  >([]);
  const [partyChatInput, setPartyChatInput] = useState('');
  const [isChatDrawerOpen, setIsChatDrawerOpen] = useState(true);
  const [unreadChatCount, setUnreadChatCount] = useState(0);
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [floatingEmojis, setFloatingEmojis] = useState<FloatingEmoji[]>([]);
  const [partyActivityLog, setPartyActivityLog] = useState<string[]>([]);

  // Bookmark Moments & Share state
  const [moments, setMoments] = useState<MomentBookmark[]>(() =>
    getMomentBookmarks(activeProfileId, item.id, episode?.id)
  );
  const [bookmarkModalOpen, setBookmarkModalOpen] = useState(false);
  const [bookmarkTimeInput, setBookmarkTimeInput] = useState('0:00');
  const [bookmarkNoteInput, setBookmarkNoteInput] = useState('');
  const [copiedMomentId, setCopiedMomentId] = useState<string | null>(null);
  const [copiedPlayerShare, setCopiedPlayerShare] = useState(false);
  const ytSecondsRef = useRef<number>(
    Math.floor(initialSeekSeconds ?? initialProgressSeconds ?? 0)
  );

  // Super App Features: Jukebox Vinyl Mode, Ambient Mixer, Quick Notes, Clean Cinema Focus & Dimmer
  const [isJukeboxMode, setIsJukeboxMode] = useState(false);
  const [isFocusMode, setIsFocusMode] = useState(false);
  const [dimmerLevel, setDimmerLevel] = useState<number>(() =>
    suggestDimmer ? 20 : 0
  );
  const [dimmerMenuOpen, setDimmerMenuOpen] = useState(false);
  const [ambientMixerOpen, setAmbientMixerOpen] = useState(false);
  const [mixerState, setMixerState] = useState<AmbientMixerState>(() =>
    ambientAudio.getState()
  );
  const [isNotesOpen, setIsNotesOpen] = useState(false);
  const [notes, setNotes] = useState<QuickNote[]>(() =>
    getQuickNotes(activeProfileId, item.id, episode?.id)
  );
  const [noteInput, setNoteInput] = useState('');
  const [copiedNotesMd, setCopiedNotesMd] = useState(false);

  const sendYouTubeCommand = useCallback(
    (func: string, args: unknown[] = []) => {
      const win = iframeRef.current?.contentWindow;
      if (!win) return;
      win.postMessage(JSON.stringify({ event: 'command', func, args }), '*');
    },
    []
  );

  const spawnFloatingEmoji = useCallback((emoji: string) => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const leftPercent = 18 + Math.random() * 64;
    setFloatingEmojis((prev) => [...prev.slice(-14), { id, emoji, leftPercent }]);
    window.setTimeout(() => {
      setFloatingEmojis((prev) => prev.filter((item) => item.id !== id));
    }, 2300);
  }, []);

  const broadcastPartyEvent = useCallback((event: WatchPartyEvent) => {
    partyConnectionRef.current?.send(event);
  }, []);

  const resetControlsTimeout = useCallback(() => {
    setShowControls(true);
    if (hideControlsTimer.current) {
      window.clearTimeout(hideControlsTimer.current);
    }
    if (isPlaying && !isYouTubeType && !isMinimized) {
      hideControlsTimer.current = window.setTimeout(() => {
        setShowControls(false);
      }, 2800);
    }
  }, [isPlaying, isYouTubeType, isMinimized]);

  // Reset per-episode state when source changes
  useEffect(() => {
    const startSec = Math.floor(
      initialSeekSeconds ?? initialProgressSeconds ?? 0
    );
    setStreamError(null);
    setShowNextPrompt(false);
    setDismissedNextPrompt(false);
    setCountdownSeconds(null);
    setCurrentTime(startSec);
    setIsPlaying(true);
    setShowControls(true);
    setBookmarkModalOpen(false);
    setAmbientMixerOpen(false);
    setDimmerMenuOpen(false);
    setSleepMenuOpen(false);
    setCopiedPlayerShare(false);
    setMoments(getMomentBookmarks(activeProfileId, item.id, episode?.id));
    setNotes(getQuickNotes(activeProfileId, item.id, episode?.id));
    ytSecondsRef.current = startSec;
  }, [
    activeSource,
    episode?.id,
    activeProfileId,
    item.id,
    initialSeekSeconds,
    initialProgressSeconds,
  ]);

  // Clean up procedural Web Audio ambient synthesizer when player closes
  useEffect(() => {
    return () => {
      ambientAudio.stopAll();
    };
  }, []);

  // Lock body scroll only when player is in full modal mode
  useEffect(() => {
    if (isMinimized) {
      document.body.style.overflow = '';
      return;
    }
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, [isMinimized]);

  // 5-second auto-play countdown timer when an episode ends
  useEffect(() => {
    if (countdownSeconds === null || !nextEpisode) return;
    if (countdownSeconds <= 0) {
      setCountdownSeconds(null);
      onSelectEpisode(nextEpisode);
      return;
    }
    const timer = window.setTimeout(() => {
      setCountdownSeconds((prev) => (prev !== null ? prev - 1 : null));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [countdownSeconds, nextEpisode, onSelectEpisode]);

  // Sleep Timer countdown with smooth 10-second audio fade-out before pausing
  useEffect(() => {
    if (sleepRemainingSec === null) return;
    if (sleepRemainingSec <= 0) {
      setSleepRemainingSec(null);
      setSleepPausedNotice(true);
      if (isYouTubeType) {
        sendYouTubeCommand('pauseVideo');
        sendYouTubeCommand('setVolume', [Math.round(volume * 100)]);
      } else if (videoRef.current) {
        if (!videoRef.current.paused) {
          videoRef.current.pause();
        }
        videoRef.current.volume = volume;
      }
      ambientAudio.setSleepFadeFactor(1);
      setIsPlaying(false);
      return;
    }

    if (sleepRemainingSec <= 10) {
      const fadeFactor = Math.max(0.02, sleepRemainingSec / 10);
      if (isYouTubeType) {
        sendYouTubeCommand('setVolume', [
          Math.round(volume * 100 * fadeFactor),
        ]);
      } else if (videoRef.current) {
        videoRef.current.volume = Math.max(
          0,
          Math.min(1, volume * fadeFactor)
        );
      }
      ambientAudio.setSleepFadeFactor(fadeFactor);
    }

    const t = window.setTimeout(() => {
      setSleepRemainingSec((prev) => (prev !== null ? prev - 1 : null));
    }, 1000);
    return () => window.clearTimeout(t);
  }, [sleepRemainingSec, isYouTubeType, sendYouTubeCommand, volume]);

  // Cross-device Supabase Realtime + BroadcastChannel Watch Party sync
  useEffect(() => {
    if (!roomCode) {
      partyConnectionRef.current?.close();
      partyConnectionRef.current = null;
      return;
    }

    const conn = connectWatchPartyRoom(roomCode, (data) => {
      if (!data || data.senderId === senderIdRef.current) return;

      if (data.type === 'reaction') {
        spawnFloatingEmoji(data.emoji);
        setPartyActivityLog((prev) =>
          [`Peer reacted ${data.emoji}`, ...prev].slice(0, 6)
        );
      } else if (data.type === 'chat') {
        setPartyChatMessages((prev) => [
          ...prev.slice(-49),
          {
            id: data.id,
            senderId: data.senderId,
            nickname: data.nickname || 'Peer',
            text: data.text,
            timestamp: data.timestamp,
          },
        ]);
        setIsChatDrawerOpen((open) => {
          if (!open) setUnreadChatCount((c) => c + 1);
          return open;
        });
      } else if (data.type === 'sync') {
        if (data.action === 'pause') {
          if (isYouTubeType) sendYouTubeCommand('pauseVideo');
          else videoRef.current?.pause();
          setIsPlaying(false);
          setPartyActivityLog((prev) => ['Party paused', ...prev].slice(0, 6));
        } else if (data.action === 'seek') {
          if (typeof data.currentTime === 'number') {
            if (isYouTubeType) {
              ytSecondsRef.current = data.currentTime;
              sendYouTubeCommand('seekTo', [data.currentTime, true]);
              setCurrentTime(data.currentTime);
            } else if (videoRef.current) {
              videoRef.current.currentTime = data.currentTime;
              setCurrentTime(data.currentTime);
            }
            setPartyActivityLog((prev) =>
              [`Synced to ${formatTime(data.currentTime!)}`, ...prev].slice(0, 6)
            );
          }
        } else {
          if (isYouTubeType) {
            if (
              typeof data.currentTime === 'number' &&
              Math.abs(ytSecondsRef.current - data.currentTime) > 2
            ) {
              ytSecondsRef.current = data.currentTime;
              sendYouTubeCommand('seekTo', [data.currentTime, true]);
              setCurrentTime(data.currentTime);
            }
            sendYouTubeCommand('playVideo');
          } else {
            if (
              typeof data.currentTime === 'number' &&
              videoRef.current &&
              Math.abs(videoRef.current.currentTime - data.currentTime) > 2
            ) {
              videoRef.current.currentTime = data.currentTime;
              setCurrentTime(data.currentTime);
            }
            videoRef.current?.play().catch(() => {});
          }
          setIsPlaying(true);
          setPartyActivityLog((prev) => ['Party resumed', ...prev].slice(0, 6));
        }
      } else if (data.type === 'ping') {
        const who = data.nickname?.trim() || 'A friend';
        setPartyActivityLog((prev) =>
          [`${who} joined the room`, ...prev].slice(0, 6)
        );
      }
    });

    partyConnectionRef.current = conn;
    setPartyTransport(conn.transport);
    conn.send({
      type: 'ping',
      senderId: senderIdRef.current,
      nickname: partyNickname,
    });

    return () => {
      conn.close();
      partyConnectionRef.current = null;
    };
  }, [roomCode, isYouTubeType, sendYouTubeCommand, spawnFloatingEmoji]);

  useEffect(() => {
    if (isChatDrawerOpen) {
      setUnreadChatCount(0);
      partyChatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [partyChatMessages, isChatDrawerOpen]);

  const togglePlayPause = useCallback(() => {
    setSleepPausedNotice(false);
    if (isYouTubeType) {
      if (isPlaying) {
        sendYouTubeCommand('pauseVideo');
        setIsPlaying(false);
        broadcastPartyEvent({
          type: 'sync',
          action: 'pause',
          senderId: senderIdRef.current,
        });
      } else {
        sendYouTubeCommand('playVideo');
        setIsPlaying(true);
        broadcastPartyEvent({
          type: 'sync',
          action: 'play',
          senderId: senderIdRef.current,
        });
      }
      return;
    }

    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      video.play().catch(() => {});
      setIsPlaying(true);
      broadcastPartyEvent({
        type: 'sync',
        action: 'play',
        currentTime: video.currentTime,
        senderId: senderIdRef.current,
      });
    } else {
      video.pause();
      setIsPlaying(false);
      broadcastPartyEvent({
        type: 'sync',
        action: 'pause',
        currentTime: video.currentTime,
        senderId: senderIdRef.current,
      });
    }
    resetControlsTimeout();
  }, [
    isYouTubeType,
    isPlaying,
    sendYouTubeCommand,
    broadcastPartyEvent,
    resetControlsTimeout,
  ]);

  const toggleMute = useCallback(() => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    if (isYouTubeType) {
      sendYouTubeCommand(nextMuted ? 'mute' : 'unMute');
      return;
    }
    const video = videoRef.current;
    if (video) {
      video.muted = nextMuted;
    }
  }, [isMuted, isYouTubeType, sendYouTubeCommand]);

  const seekBy = useCallback(
    (delta: number) => {
      const video = videoRef.current;
      if (!video) return;
      const target = Math.max(
        0,
        Math.min(video.duration || 0, video.currentTime + delta)
      );
      video.currentTime = target;
      setCurrentTime(target);
      broadcastPartyEvent({
        type: 'sync',
        action: 'seek',
        currentTime: target,
        senderId: senderIdRef.current,
      });
      resetControlsTimeout();
    },
    [broadcastPartyEvent, resetControlsTimeout]
  );

  const handleSkipIntro = useCallback(() => {
    if (!activeSkipIntro || activeSkipIntro <= 0) return;
    triggerHaptic(18);
    if (isYouTubeType) {
      ytSecondsRef.current = activeSkipIntro;
      setCurrentTime(activeSkipIntro);
      sendYouTubeCommand('seekTo', [activeSkipIntro, true]);
      sendYouTubeCommand('playVideo');
      setIsPlaying(true);
    } else if (videoRef.current) {
      videoRef.current.currentTime = activeSkipIntro;
      setCurrentTime(activeSkipIntro);
      videoRef.current.play().catch(() => {});
      setIsPlaying(true);
    }
    broadcastPartyEvent({
      type: 'sync',
      action: 'seek',
      currentTime: activeSkipIntro,
      senderId: senderIdRef.current,
    });
  }, [activeSkipIntro, isYouTubeType, sendYouTubeCommand, broadcastPartyEvent]);

  const toggleFullscreen = useCallback(async () => {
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
  }, []);

  // Keyboard shortcuts only when expanded (full player mode)
  useEffect(() => {
    if (isMinimized) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === 'Escape' && !document.fullscreenElement) {
        if (isFocusMode) {
          setIsFocusMode(false);
        } else {
          onClose();
        }
      } else if (e.key === ' ') {
        e.preventDefault();
        togglePlayPause();
      } else if (e.key.toLowerCase() === 'f') {
        e.preventDefault();
        toggleFullscreen();
      } else if (e.key.toLowerCase() === 'm') {
        e.preventDefault();
        toggleMute();
      } else if (e.key.toLowerCase() === 'c') {
        e.preventDefault();
        setIsFocusMode((prev) => !prev);
      } else if (e.key === 'ArrowRight' && !isYouTubeType) {
        seekBy(10);
      } else if (e.key === 'ArrowLeft' && !isYouTubeType) {
        seekBy(-10);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    isMinimized,
    isFocusMode,
    onClose,
    togglePlayPause,
    toggleFullscreen,
    toggleMute,
    seekBy,
    isYouTubeType,
  ]);

  // Listen for YouTube embed state & error events
  useEffect(() => {
    if (!isYouTubeType) return;
    const onMessage = (event: MessageEvent) => {
      if (
        typeof event.data !== 'string' ||
        !event.origin.includes('youtube.com')
      ) {
        return;
      }
      try {
        const payload = JSON.parse(event.data);
        if (
          payload?.event === 'onError' ||
          typeof payload?.info?.errorCode === 'number'
        ) {
          setStreamError(
            'This YouTube video is unavailable or embedding is disabled by the uploader.'
          );
          setIsPlaying(false);
          return;
        }
        if (payload?.event === 'infoDelivery' && payload?.info) {
          if (
            payload.info.playerState === 0 &&
            nextEpisode &&
            !dismissedNextPrompt
          ) {
            setCountdownSeconds(5);
          } else if (payload.info.playerState === 1) {
            setIsPlaying(true);
          } else if (payload.info.playerState === 2) {
            setIsPlaying(false);
          }
        }
      } catch {
        // Ignore non-JSON messages
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [isYouTubeType, nextEpisode, dismissedNextPrompt]);

  // Track YouTube watch session progress into Continue Watching & live moment clock
  useEffect(() => {
    if (!isYouTubeType) return;
    const estDuration =
      episode?.durationSeconds || item.durationSeconds || 600;
    let elapsed = Math.max(
      initialSeekSeconds ?? initialProgressSeconds,
      30
    );

    onSaveProgress({
      mediaId: item.id,
      episode,
      progressSeconds: elapsed,
      durationSeconds: estDuration,
    });

    const secTicker = window.setInterval(() => {
      if (isPlaying && !streamError) {
        ytSecondsRef.current = ytSecondsRef.current + 1;
        setCurrentTime(ytSecondsRef.current);
      }
    }, 1000);

    const interval = window.setInterval(() => {
      elapsed = Math.min(Math.max(elapsed + 10, ytSecondsRef.current), estDuration);
      onSaveProgress({
        mediaId: item.id,
        episode,
        progressSeconds: elapsed,
        durationSeconds: estDuration,
      });
    }, 10000);

    return () => {
      window.clearInterval(secTicker);
      window.clearInterval(interval);
    };
  }, [isYouTubeType, item.id, episode?.id, isPlaying, streamError]);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Drag handlers for Floating Mini Player
  useEffect(() => {
    if (!isMinimized) return;
    const onPointerMove = (e: PointerEvent) => {
      if (!dragStateRef.current.dragging) return;
      const dx = e.clientX - dragStateRef.current.startX;
      const dy = e.clientY - dragStateRef.current.startY;
      setMiniOffset({
        x: Math.max(-window.innerWidth + 340, Math.min(12, dragStateRef.current.originX + dx)),
        y: Math.max(-window.innerHeight + 240, Math.min(12, dragStateRef.current.originY + dy)),
      });
    };
    const onPointerUp = () => {
      dragStateRef.current.dragging = false;
    };
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, [isMinimized]);

  const handleSeekSlider = (value: number) => {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = value;
    setCurrentTime(value);
    broadcastPartyEvent({
      type: 'sync',
      action: 'seek',
      currentTime: value,
      senderId: senderIdRef.current,
    });
    resetControlsTimeout();
  };

  const handleVolumeChange = (nextVol: number) => {
    const clamped = Math.max(0, Math.min(1, nextVol));
    setVolume(clamped);
    setIsMuted(clamped === 0);
    if (isYouTubeType) {
      sendYouTubeCommand(clamped === 0 ? 'mute' : 'unMute');
      sendYouTubeCommand('setVolume', [Math.round(clamped * 100)]);
      return;
    }
    const video = videoRef.current;
    if (video) {
      video.volume = clamped;
      video.muted = clamped === 0;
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

  const handleBack = () => {
    ambientAudio.stopAll();
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
    onClose();
  };

  const handleOpenWatchParty = () => {
    triggerHaptic(15);
    if (!roomCode) {
      const code = generateRoomCode();
      setRoomCode(code);
    }
    setIsNotesOpen(false);
    setIsPartyOpen((prev) => !prev);
  };

  const handleCopyInvite = async () => {
    if (!roomCode) return;
    triggerHaptic(12);
    const shareUrl = buildWatchDeepLink({
      mediaId: item.id,
      episodeId: episode?.id,
      roomCode,
    });
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedInvite(true);
      window.setTimeout(() => setCopiedInvite(false), 2000);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const handleSendReaction = (emoji: string) => {
    triggerHaptic(12);
    spawnFloatingEmoji(emoji);
    setPartyActivityLog((prev) => [`You reacted ${emoji}`, ...prev].slice(0, 6));
    broadcastPartyEvent({
      type: 'reaction',
      emoji,
      senderId: senderIdRef.current,
      id: Date.now().toString(),
    });
  };

  const handleSendPartyChat = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = partyChatInput.trim();
    if (!trimmed) return;
    triggerHaptic(10);
    const nickname = partyNickname.trim() || 'Campus Peer';
    const msg: PartyChatMessage = {
      id: `chat_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
      senderId: senderIdRef.current,
      nickname,
      text: trimmed,
      timestamp: Date.now(),
    };
    setPartyChatMessages((prev) => [...prev.slice(-49), msg]);
    setPartyChatInput('');
    broadcastPartyEvent({
      type: 'chat',
      ...msg,
    });
  };

  const handleOpenBookmarkPopover = () => {
    const captured = isYouTubeType
      ? ytSecondsRef.current
      : Math.floor(videoRef.current?.currentTime || currentTime || 0);
    setBookmarkTimeInput(formatTime(captured));
    setBookmarkNoteInput('');
    setBookmarkModalOpen((prev) => !prev);
  };

  const handleSaveMoment = (e: React.FormEvent) => {
    e.preventDefault();
    const fallbackSec = isYouTubeType
      ? ytSecondsRef.current
      : Math.floor(videoRef.current?.currentTime || currentTime || 0);
    const seconds = parseTimestampInput(bookmarkTimeInput, fallbackSec);
    const updated = addMomentBookmark(activeProfileId, {
      mediaId: item.id,
      episodeId: episode?.id,
      seconds,
      note: bookmarkNoteInput.trim() || 'Best scene',
    });
    setMoments(updated);
    setBookmarkModalOpen(false);
    setBookmarkNoteInput('');
    onMomentsChanged?.();
  };

  const handleJumpToMoment = (moment: MomentBookmark) => {
    if (isYouTubeType) {
      ytSecondsRef.current = moment.seconds;
      sendYouTubeCommand('seekTo', [moment.seconds, true]);
      sendYouTubeCommand('playVideo');
      setIsPlaying(true);
      return;
    }
    const video = videoRef.current;
    if (video) {
      video.currentTime = moment.seconds;
      setCurrentTime(moment.seconds);
      video.play().catch(() => {});
      setIsPlaying(true);
    }
  };

  const handleCopyMomentLink = async (moment: MomentBookmark) => {
    const deepLink = buildWatchDeepLink({
      mediaId: item.id,
      seconds: moment.seconds,
      episodeId: episode?.id,
    });
    try {
      await navigator.clipboard.writeText(deepLink);
      setCopiedMomentId(moment.id);
      window.setTimeout(() => setCopiedMomentId(null), 2200);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const handleDeleteMoment = (momentId: string) => {
    const updated = deleteMomentBookmark(
      activeProfileId,
      momentId,
      item.id,
      episode?.id
    );
    setMoments(updated);
    onMomentsChanged?.();
  };

  const liveShareSeconds = Math.floor(
    isYouTubeType ? currentTime : videoRef.current?.currentTime || currentTime
  );

  const playerSharePayload = buildMediaSharePayload({
    mediaId: item.id,
    title: activeTitle,
    tagline:
      item.description.length > 84
        ? `${item.description.slice(0, 81).trim()}...`
        : item.description,
    seconds: liveShareSeconds > 3 ? liveShareSeconds : undefined,
    episodeId: episode?.id,
  });

  const handleSharePlayer = async () => {
    const result = await triggerNativeShareOrCopy({
      title: `${activeTitle} — CampusStream`,
      text: playerSharePayload.text,
      url: playerSharePayload.url,
    });
    if (result === 'copied') {
      setCopiedPlayerShare(true);
      window.setTimeout(() => setCopiedPlayerShare(false), 2200);
    }
  };

  const closeTopPopovers = () => {
    setBookmarkModalOpen(false);
    setSleepMenuOpen(false);
    setAmbientMixerOpen(false);
    setDimmerMenuOpen(false);
  };

  const handleChannelVolumeChange = (
    channel: AmbientSoundChannel,
    percent: number
  ) => {
    ambientAudio.setChannelVolume(channel, percent / 100);
    setMixerState(ambientAudio.getState());
  };

  const handleToggleMixerMute = () => {
    triggerHaptic(10);
    ambientAudio.setMasterMute(!mixerState.masterMuted);
    setMixerState(ambientAudio.getState());
  };

  const hasActiveAmbientSound =
    !mixerState.masterMuted &&
    (mixerState.rain > 0.01 || mixerState.wind > 0.01 || mixerState.fire > 0.01);

  const handleSeekToSeconds = (targetSeconds: number) => {
    const clamped = Math.max(0, Math.floor(targetSeconds));
    if (isYouTubeType) {
      ytSecondsRef.current = clamped;
      setCurrentTime(clamped);
      sendYouTubeCommand('seekTo', [clamped, true]);
      sendYouTubeCommand('playVideo');
      setIsPlaying(true);
      return;
    }
    const video = videoRef.current;
    if (video) {
      const safeTarget =
        video.duration && Number.isFinite(video.duration)
          ? Math.min(video.duration, clamped)
          : clamped;
      video.currentTime = safeTarget;
      setCurrentTime(safeTarget);
      video.play().catch(() => {});
      setIsPlaying(true);
    }
  };

  const handleSaveQuickNote = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = noteInput.trim();
    if (!trimmed) return;
    triggerHaptic(12);
    const captured = isYouTubeType
      ? ytSecondsRef.current
      : Math.floor(videoRef.current?.currentTime || currentTime || 0);
    const updated = addQuickNote(activeProfileId, {
      mediaId: item.id,
      episodeId: episode?.id,
      seconds: captured,
      text: trimmed,
    });
    setNotes(updated);
    setNoteInput('');
  };

  const handleDeleteQuickNote = (noteId: string) => {
    const updated = deleteQuickNote(
      activeProfileId,
      noteId,
      item.id,
      episode?.id
    );
    setNotes(updated);
  };

  const buildNotesMarkdown = (): string => {
    const header = `# ${activeTitle} — Quick Notes\n\n`;
    const body = notes
      .map((n) => `- **[${formatTime(n.seconds)}]** ${n.text}`)
      .join('\n');
    return `${header}${body}\n`;
  };

  const handleExportNotesMd = () => {
    if (notes.length === 0) return;
    triggerHaptic(12);
    const md = buildNotesMarkdown();
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const slug = item.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${slug || 'campusstream'}-notes.md`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  };

  const handleCopyNotesMd = async () => {
    if (notes.length === 0) return;
    try {
      await navigator.clipboard.writeText(buildNotesMarkdown());
      setCopiedNotesMd(true);
      window.setTimeout(() => setCopiedNotesMd(false), 2000);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const externalWatchUrl = isYouTubeType
    ? buildYouTubeExternalUrl(activeVideoType, activeSource)
    : activeSource;

  const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0;

  const startParam =
    initialSeekSeconds && initialSeekSeconds > 0
      ? `&start=${Math.floor(initialSeekSeconds)}`
      : '';

  const youtubeEmbedSrc =
    activeVideoType === 'youtube-playlist'
      ? `https://www.youtube.com/embed/videoseries?list=${extractYouTubePlaylistId(
          activeSource
        )}&autoplay=1&rel=0&modestbranding=1&enablejsapi=1${startParam}`
      : `https://www.youtube.com/embed/${extractYouTubeId(
          activeSource
        )}?autoplay=1&rel=0&modestbranding=1&enablejsapi=1${startParam}`;

  return (
    <div
      ref={containerRef}
      onMouseMove={resetControlsTimeout}
      onTouchStart={resetControlsTimeout}
      style={
        isMinimized
          ? {
              transform: `translate3d(${miniOffset.x}px, ${miniOffset.y}px, 0)`,
            }
          : undefined
      }
      className={
        isMinimized
          ? 'fixed bottom-16 md:bottom-5 right-4 z-50 w-[300px] sm:w-[356px] rounded-2xl bg-[#141418] border border-white/15 shadow-[0_16px_48px_rgba(0,0,0,0.85)] overflow-hidden select-none'
          : 'fixed inset-0 z-50 bg-[#050507] flex flex-col justify-center select-none animate-view-in overflow-hidden'
      }
      role="dialog"
      aria-modal={!isMinimized}
      aria-label={`Now playing ${activeTitle}`}
    >
      {/* Mini Player Drag Header */}
      {isMinimized && (
        <div
          onPointerDown={(e) => {
            dragStateRef.current = {
              dragging: true,
              startX: e.clientX,
              startY: e.clientY,
              originX: miniOffset.x,
              originY: miniOffset.y,
            };
          }}
          className="flex items-center justify-between gap-2 px-3 py-2 bg-[#1B1B22] border-b border-white/10 cursor-grab active:cursor-grabbing touch-none"
        >
          <div className="flex items-center gap-2 min-w-0">
            <GripHorizontal className="h-3.5 w-3.5 text-zinc-400 shrink-0" />
            <span className="text-xs font-semibold text-white truncate">
              {activeTitle}
            </span>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setIsMinimized(false)}
              aria-label="Expand player"
              title="Expand"
              className="h-7 w-7 rounded-md hover:bg-white/10 text-zinc-200 hover:text-white flex items-center justify-center cursor-pointer"
            >
              <Maximize2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={handleBack}
              aria-label="Close mini player"
              title="Close"
              className="h-7 w-7 rounded-md hover:bg-white/10 text-zinc-200 hover:text-[#E50914] flex items-center justify-center cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Full Player Top Bar (fades out completely in Clean Cinema Focus Mode) */}
      {!isMinimized && (
        <div
          className={`absolute top-0 left-0 right-0 z-30 flex items-center justify-between gap-2 sm:gap-3 px-4 sm:px-8 py-4 bg-gradient-to-b from-black/90 via-black/50 to-transparent transition-opacity duration-200 ${
            isFocusMode
              ? 'opacity-0 pointer-events-none'
              : isYouTubeType || showControls || isJukeboxMode
                ? 'opacity-100'
                : 'opacity-0 pointer-events-none'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={handleBack}
              className="min-h-[40px] inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white text-sm font-medium backdrop-blur-md transition-colors cursor-pointer shrink-0"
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
                <span className="hidden xl:inline text-zinc-500 ml-3 font-mono">
                  Space Play · M Mute · C Focus · F Fullscreen
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 flex-wrap justify-end">
            {nextEpisode && (
              <button
                type="button"
                onClick={() => onSelectEpisode(nextEpisode)}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/10 hover:bg-[var(--accent-primary)] text-white text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
              >
                <SkipForward className="h-4 w-4" />
                <span className="hidden sm:inline">
                  Next Ep {nextEpisode.episodeNumber}
                </span>
              </button>
            )}

            {/* Ambient Sound Layer Mixer Popover */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  const next = !ambientMixerOpen;
                  closeTopPopovers();
                  setAmbientMixerOpen(next);
                }}
                aria-label="Ambient Sound Mixer"
                title="Ambient Sound Layer Mixer"
                className={`min-h-[40px] inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap backdrop-blur-md ${
                  ambientMixerOpen || hasActiveAmbientSound
                    ? 'bg-[var(--accent-primary)] text-white'
                    : 'bg-white/10 hover:bg-white/20 text-white'
                }`}
              >
                <Headphones className="h-4 w-4" />
                <span className="hidden xl:inline">Ambient</span>
              </button>

              {ambientMixerOpen && (
                <div className="absolute right-0 mt-2 w-72 rounded-2xl bg-[#0D0D14]/95 backdrop-blur-xl border border-white/15 p-3.5 shadow-2xl z-50 space-y-3 animate-view-in">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-white flex items-center gap-1.5">
                      <Headphones className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                      Ambient Sound Mixer
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={handleToggleMixerMute}
                        aria-label={
                          mixerState.masterMuted
                            ? 'Unmute ambient sounds'
                            : 'Mute ambient sounds'
                        }
                        className={`px-2 py-1 rounded-md text-[11px] font-medium cursor-pointer flex items-center gap-1 ${
                          mixerState.masterMuted
                            ? 'bg-[#E50914]/20 text-rose-300'
                            : 'bg-white/10 text-zinc-200 hover:bg-white/20'
                        }`}
                      >
                        {mixerState.masterMuted ? (
                          <>
                            <VolumeX className="h-3 w-3" />
                            <span>Muted</span>
                          </>
                        ) : (
                          <>
                            <Volume2 className="h-3 w-3" />
                            <span>Mute</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setAmbientMixerOpen(false)}
                        aria-label="Close ambient mixer"
                        className="h-6 w-6 rounded hover:bg-white/10 text-zinc-400 hover:text-white flex items-center justify-center cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    {(
                      [
                        {
                          key: 'rain' as AmbientSoundChannel,
                          label: 'Soft Rain',
                          icon: CloudRain,
                        },
                        {
                          key: 'wind' as AmbientSoundChannel,
                          label: 'Night Wind / Cabin',
                          icon: Wind,
                        },
                        {
                          key: 'fire' as AmbientSoundChannel,
                          label: 'Fireplace Crackle',
                          icon: Flame,
                        },
                      ] as const
                    ).map((ch) => {
                      const Icon = ch.icon;
                      const pct = Math.round(mixerState[ch.key] * 100);
                      return (
                        <div key={ch.key} className="space-y-1">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="inline-flex items-center gap-1.5 text-zinc-200 font-medium">
                              <Icon className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                              <span>{ch.label}</span>
                            </span>
                            <span className="font-mono text-[#9CA3AF] tabular-nums">
                              {pct}%
                            </span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={100}
                            step={1}
                            value={pct}
                            aria-label={`${ch.label} volume`}
                            onChange={(e) =>
                              handleChannelVolumeChange(
                                ch.key,
                                Number(e.target.value)
                              )
                            }
                            className="w-full accent-[var(--accent-primary)] cursor-pointer"
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Audio-Only Jukebox / Vinyl Mode Toggle */}
            <button
              type="button"
              onClick={() => {
                triggerHaptic(12);
                setIsJukeboxMode((prev) => !prev);
              }}
              aria-label={
                isJukeboxMode ? 'Exit Jukebox Mode' : 'Audio-Only Jukebox Mode'
              }
              title="Audio-Only Jukebox / Vinyl Mode"
              className={`min-h-[40px] inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap backdrop-blur-md ${
                isJukeboxMode
                  ? 'bg-[var(--accent-primary)] text-white'
                  : 'bg-white/10 hover:bg-white/20 text-white'
              }`}
            >
              <Disc3 className="h-4 w-4" />
              <span className="hidden xl:inline">Jukebox</span>
            </button>

            {/* Quick Notes Drawer Toggle */}
            <button
              type="button"
              onClick={() => {
                triggerHaptic(10);
                setIsPartyOpen(false);
                setIsNotesOpen((prev) => !prev);
              }}
              aria-label="Toggle Quick Notes Drawer"
              title="Floating Quick Notes"
              className={`min-h-[40px] inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap backdrop-blur-md ${
                isNotesOpen
                  ? 'bg-[var(--accent-primary)] text-white'
                  : 'bg-white/10 hover:bg-white/20 text-white'
              }`}
            >
              <StickyNote className="h-4 w-4" />
              <span className="hidden xl:inline">Notes</span>
              {notes.length > 0 && (
                <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-black/35 tabular-nums">
                  {notes.length}
                </span>
              )}
            </button>

            {/* Bookmark Moment Button & Popover */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  const willOpen = !bookmarkModalOpen;
                  closeTopPopovers();
                  if (willOpen) handleOpenBookmarkPopover();
                }}
                aria-label="Bookmark moment"
                title="Bookmark Moment"
                className={`min-h-[40px] inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap backdrop-blur-md ${
                  bookmarkModalOpen
                    ? 'bg-[var(--accent-primary)] text-white'
                    : 'bg-white/10 hover:bg-white/20 text-white'
                }`}
              >
                <BookmarkPlus className="h-4 w-4" />
                <span className="hidden 2xl:inline">Bookmark Moment</span>
              </button>

              {bookmarkModalOpen && (
                <form
                  onSubmit={handleSaveMoment}
                  className="absolute right-0 mt-2 w-72 rounded-2xl bg-[#0D0D14]/95 backdrop-blur-xl border border-white/15 p-3.5 shadow-2xl z-50 space-y-3 animate-view-in"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-white flex items-center gap-1.5">
                      <Bookmark className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                      Save Timestamp Moment
                    </span>
                    <button
                      type="button"
                      onClick={() => setBookmarkModalOpen(false)}
                      className="h-6 w-6 rounded hover:bg-white/10 text-zinc-400 hover:text-white flex items-center justify-center cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label
                        htmlFor="moment-time-input"
                        className="block text-[11px] text-[#9CA3AF] mb-1"
                      >
                        Time
                      </label>
                      <input
                        id="moment-time-input"
                        type="text"
                        value={bookmarkTimeInput}
                        onChange={(e) => setBookmarkTimeInput(e.target.value)}
                        placeholder="12:45"
                        className="w-full h-9 px-2.5 rounded-lg bg-white/[0.06] border border-white/15 text-xs font-mono text-white focus:outline-none focus:border-[var(--accent-primary)]"
                      />
                    </div>
                    <div className="col-span-2">
                      <label
                        htmlFor="moment-note-input"
                        className="block text-[11px] text-[#9CA3AF] mb-1"
                      >
                        Note
                      </label>
                      <input
                        id="moment-note-input"
                        type="text"
                        autoFocus
                        maxLength={48}
                        value={bookmarkNoteInput}
                        onChange={(e) => setBookmarkNoteInput(e.target.value)}
                        placeholder="Best scene..."
                        className="w-full h-9 px-2.5 rounded-lg bg-white/[0.06] border border-white/15 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-[var(--accent-primary)]"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full min-h-[36px] rounded-lg bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white text-xs font-semibold cursor-pointer"
                  >
                    Save Moment
                  </button>
                </form>
              )}
            </div>

            {/* Late Night Brightness Dimmer Popover */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  const next = !dimmerMenuOpen;
                  closeTopPopovers();
                  setDimmerMenuOpen(next);
                }}
                aria-label="Late Night Brightness Dimmer"
                title="Brightness Dimmer"
                className={`min-h-[40px] inline-flex items-center gap-1 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer tabular-nums backdrop-blur-md ${
                  dimmerLevel > 0 || dimmerMenuOpen
                    ? 'bg-[var(--accent-primary)] text-white'
                    : 'bg-white/10 hover:bg-white/20 text-white'
                }`}
              >
                <SunDim className="h-4 w-4" />
                {dimmerLevel > 0 && (
                  <span className="hidden sm:inline font-mono text-[11px]">
                    -{dimmerLevel}%
                  </span>
                )}
              </button>

              {dimmerMenuOpen && (
                <div className="absolute right-0 mt-2 w-64 rounded-2xl bg-[#0D0D14]/95 backdrop-blur-xl border border-white/15 p-3.5 shadow-2xl z-50 space-y-2.5 animate-view-in">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-white flex items-center gap-1.5">
                      <SunDim className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                      Late Night Dimmer
                    </span>
                    <span className="font-mono text-xs text-zinc-300 tabular-nums">
                      {dimmerLevel}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={75}
                    step={5}
                    value={dimmerLevel}
                    aria-label="Screen brightness dimmer"
                    onChange={(e) => setDimmerLevel(Number(e.target.value))}
                    className="w-full accent-[var(--accent-primary)] cursor-pointer"
                  />
                  <div className="grid grid-cols-3 gap-1.5">
                    {[0, 25, 50].map((val) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setDimmerLevel(val)}
                        className={`py-1 rounded-lg text-[11px] font-medium cursor-pointer border ${
                          dimmerLevel === val
                            ? 'bg-[var(--accent-primary)] border-transparent text-white'
                            : 'bg-white/[0.06] border-white/10 text-zinc-300 hover:text-white'
                        }`}
                      >
                        {val === 0 ? 'Bright' : `-${val}%`}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Sleep Timer Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  const next = !sleepMenuOpen;
                  closeTopPopovers();
                  setSleepMenuOpen(next);
                }}
                aria-label="Sleep timer"
                title="Sleep Timer (with 10s fade-out)"
                className={`min-h-[40px] inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer tabular-nums backdrop-blur-md ${
                  sleepRemainingSec !== null
                    ? 'bg-[var(--accent-primary)] text-white'
                    : 'bg-white/10 hover:bg-white/20 text-white'
                }`}
              >
                <Moon className="h-4 w-4" />
                {sleepRemainingSec !== null && (
                  <span>{formatTime(sleepRemainingSec)}</span>
                )}
              </button>

              {sleepMenuOpen && (
                <div className="absolute right-0 mt-2 w-40 rounded-xl bg-[#0D0D14]/95 backdrop-blur-xl border border-white/15 p-1.5 shadow-2xl z-40">
                  <p className="px-2.5 py-1 text-[11px] font-medium text-[#9CA3AF]">
                    Sleep Timer (10s Fade)
                  </p>
                  {SLEEP_OPTIONS.map((opt) => (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => {
                        setSleepPausedNotice(false);
                        setSleepRemainingSec(
                          opt.minutes > 0 ? opt.minutes * 60 : null
                        );
                        // Restore base volume when selecting/resetting timer
                        if (isYouTubeType) {
                          sendYouTubeCommand('setVolume', [
                            Math.round(volume * 100),
                          ]);
                        } else if (videoRef.current) {
                          videoRef.current.volume = volume;
                        }
                        ambientAudio.setSleepFadeFactor(1);
                        setSleepMenuOpen(false);
                      }}
                      className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium text-zinc-200 hover:bg-white/10 hover:text-white cursor-pointer"
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Share on WhatsApp & Native Share */}
            <a
              href={playerSharePayload.whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              title="Share on WhatsApp"
              aria-label="Share on WhatsApp"
              className="min-h-[40px] inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-lg bg-[#25D366] hover:bg-[#1EBE5D] text-[#050508] text-xs font-semibold transition-colors whitespace-nowrap shadow-[0_0_16px_rgba(37,211,102,0.28)]"
            >
              <WhatsAppIcon className="h-4 w-4" />
              <span className="hidden 2xl:inline">WhatsApp</span>
            </a>

            <button
              type="button"
              onClick={handleSharePlayer}
              aria-label="Share or copy deep link"
              title="Share or Copy Timestamp Link"
              className="min-h-[40px] inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-medium transition-colors cursor-pointer backdrop-blur-md"
            >
              {copiedPlayerShare ? (
                <Check className="h-4 w-4 text-emerald-400" />
              ) : (
                <Share2 className="h-4 w-4" />
              )}
            </button>

            {isYouTubeType && !streamError && (
              <button
                type="button"
                onClick={() =>
                  setStreamError(
                    'Video unavailable or embed restricted? Open it directly on YouTube or skip to the next recommendation.'
                  )
                }
                aria-label="Video playback fallback"
                title="Video unavailable? Open fallback"
                className="hidden md:inline-flex min-h-[40px] items-center gap-1.5 px-2.5 py-2 rounded-lg bg-white/10 hover:bg-amber-500/20 border border-transparent hover:border-amber-400/40 text-zinc-300 hover:text-amber-200 text-xs font-medium transition-colors cursor-pointer backdrop-blur-md"
              >
                <AlertCircle className="h-4 w-4" />
              </button>
            )}

            {/* Watch Party Toggle */}
            <button
              type="button"
              onClick={handleOpenWatchParty}
              aria-label="Watch Party"
              title="Watch Party"
              className={`min-h-[40px] inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap backdrop-blur-md ${
                isPartyOpen
                  ? 'bg-[var(--accent-primary)] text-white'
                  : 'bg-white/10 hover:bg-white/20 text-white'
              }`}
            >
              <Users className="h-4 w-4" />
              <span className="hidden lg:inline">Party</span>
            </button>

            {/* Clean Cinema / Focus Mode Toggle */}
            <button
              type="button"
              onClick={() => {
                triggerHaptic(10);
                closeTopPopovers();
                setIsFocusMode(true);
              }}
              aria-label="Clean Cinema Focus Mode (C)"
              title="Clean Cinema Focus Mode (C)"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
            >
              <EyeOff className="h-4 w-4" />
            </button>

            {/* Ambient Glow Toggle */}
            <button
              type="button"
              onClick={() => setAmbientEnabled((prev) => !prev)}
              aria-label="Toggle ambient glow"
              title={ambientEnabled ? 'Ambient Glow: On' : 'Ambient Glow: Off'}
              className={`hidden sm:flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg transition-colors cursor-pointer ${
                ambientEnabled
                  ? 'bg-white/20 text-white'
                  : 'bg-white/10 hover:bg-white/20 text-zinc-400'
              }`}
            >
              <Sparkles className="h-4 w-4" />
            </button>

            {/* Theatre Mode Toggle */}
            <button
              type="button"
              onClick={() => setIsTheatreMode((prev) => !prev)}
              aria-label={isTheatreMode ? 'Exit theatre mode' : 'Theatre mode'}
              title={isTheatreMode ? 'Exit Theatre Mode' : 'Theatre Mode'}
              className={`hidden sm:flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg transition-colors cursor-pointer ${
                isTheatreMode
                  ? 'bg-[var(--accent-primary)] text-white'
                  : 'bg-white/10 hover:bg-white/20 text-white'
              }`}
            >
              <RectangleHorizontal className="h-4 w-4" />
            </button>

            {/* Minimize to Floating Mini Player */}
            <button
              type="button"
              onClick={() => {
                if (document.fullscreenElement) {
                  document.exitFullscreen().catch(() => {});
                }
                setIsPartyOpen(false);
                setIsNotesOpen(false);
                setIsFocusMode(false);
                setIsMinimized(true);
              }}
              aria-label="Minimize to mini player"
              title="Minimize to Mini Player"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
            >
              <PictureInPicture2 className="h-4 w-4" />
            </button>

            {/* Fullscreen Toggle */}
            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
            >
              {isFullscreen ? (
                <Minimize className="h-4 w-4" />
              ) : (
                <Maximize className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>
      )}

      {/* Subtle Hover / Move-Revealed Exit Focus Mode Chip */}
      {!isMinimized && isFocusMode && (
        <button
          type="button"
          onClick={() => setIsFocusMode(false)}
          aria-label="Exit Clean Cinema Focus Mode"
          className={`fixed top-4 right-4 z-40 min-h-[38px] inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-[#0B0D16]/85 hover:bg-[var(--accent-primary)] backdrop-blur-xl border border-white/15 text-xs font-semibold text-white shadow-xl transition-opacity duration-200 cursor-pointer ${
            showControls ? 'opacity-90 hover:opacity-100' : 'opacity-0 hover:opacity-100 focus-visible:opacity-100'
          }`}
        >
          <Eye className="h-3.5 w-3.5" />
          <span>Exit Focus (C)</span>
        </button>
      )}

      {/* Main Stage + Optional Watch Party / Quick Notes Side Panel */}
      <div
        className={`relative flex-1 flex ${
          isMinimized ? 'w-full' : 'w-full h-full items-center justify-center'
        }`}
      >
        {/* Late Night Soft Brightness Dimmer Overlay */}
        {!isMinimized && dimmerLevel > 0 && (
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-[25] bg-black transition-opacity duration-300"
            style={{ opacity: dimmerLevel / 100 }}
          />
        )}

        {/* Dynamic Ambient Mode Glow Behind Player Frame */}
        {!isMinimized && ambientEnabled && !isFocusMode && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden"
          >
            <div
              className="w-[82vw] max-w-[1160px] h-[58vh] rounded-full blur-[110px] animate-ambient-glow"
              style={{
                background:
                  'radial-gradient(circle at 35% 45%, var(--ambient-a), transparent 62%), radial-gradient(circle at 70% 55%, var(--ambient-b), transparent 65%)',
              }}
            />
          </div>
        )}

        {/* Video Frame + Audio-Only Jukebox Stage */}
        <div
          className={`relative flex-1 flex items-center justify-center ${
            isMinimized
              ? 'aspect-video w-full bg-black'
              : isFocusMode
                ? 'h-full p-0'
                : isTheatreMode
                  ? 'h-full pt-14 pb-0 px-0'
                  : 'h-full pt-16 pb-4 px-0 sm:px-6'
          }`}
        >
          {/* Audio-Only Jukebox / Spinning Vinyl Display (video remains mounted & audible below) */}
          {!isMinimized && isJukeboxMode && (
            <div className="relative z-20 w-full max-w-lg mx-4 rounded-3xl bg-[#0B0D16]/85 backdrop-blur-2xl border border-white/15 p-6 sm:p-8 shadow-[0_28px_80px_rgba(0,0,0,0.85)] flex flex-col items-center text-center space-y-5 animate-view-in">
              <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-widest text-[var(--accent-primary)]">
                <Disc3 className="h-3.5 w-3.5" />
                <span>Audio-Only Jukebox Mode</span>
              </div>

              {/* Spinning Vinyl Disc with Cover Art */}
              <div className="relative h-44 w-44 sm:h-52 sm:w-52 flex items-center justify-center">
                <div
                  className="relative h-full w-full rounded-full bg-[#090A0F] border-4 border-white/10 shadow-[0_18px_45px_rgba(0,0,0,0.85)] flex items-center justify-center animate-vinyl-spin"
                  style={{
                    animationPlayState: isPlaying ? 'running' : 'paused',
                    backgroundImage:
                      'repeating-radial-gradient(circle at center, rgba(255,255,255,0.06) 0px, rgba(255,255,255,0.06) 1px, transparent 2px, transparent 7px)',
                  }}
                >
                  <div className="h-24 w-24 sm:h-28 sm:w-28 rounded-full overflow-hidden border-2 border-white/25 shadow-lg">
                    <MediaImage
                      src={item.posterUrl || item.backdropUrl}
                      alt={item.title}
                      title={item.title}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  {/* Vinyl Center Spindle */}
                  <div className="absolute h-5 w-5 rounded-full bg-[#0B0D16] border-2 border-white/30" />
                </div>
              </div>

              {/* Animated Equalizer Bars */}
              <div
                aria-hidden="true"
                className="flex items-end justify-center gap-1.5 h-6"
              >
                {[0, 120, 240, 90, 180].map((delayMs, i) => (
                  <span
                    key={i}
                    className="w-1 rounded-full bg-[var(--accent-primary)] animate-eq-bar"
                    style={{
                      height: '100%',
                      animationDelay: `${delayMs}ms`,
                      animationPlayState: isPlaying ? 'running' : 'paused',
                    }}
                  />
                ))}
              </div>

              <div className="space-y-1 max-w-full">
                <h3 className="font-display text-lg sm:text-xl font-bold text-white truncate px-2">
                  {activeTitle}
                </h3>
                <p className="text-xs text-[#9CA3AF]">
                  {item.language} · {item.genre} · Video hidden to save attention
                </p>
              </div>

              {/* Jukebox Scrubber */}
              <div className="w-full space-y-1.5">
                <input
                  type="range"
                  min={0}
                  max={duration || 600}
                  step={1}
                  value={Math.min(currentTime, duration || 600)}
                  aria-label="Seek audio position"
                  onChange={(e) => handleSeekToSeconds(Number(e.target.value))}
                  className="w-full accent-[var(--accent-primary)] cursor-pointer"
                />
                <div className="flex items-center justify-between text-[11px] font-mono text-[#9CA3AF] tabular-nums">
                  <span>{formatTime(currentTime)}</span>
                  <span>{formatTime(duration || 600)}</span>
                </div>
              </div>

              {/* Jukebox Transport Controls */}
              <div className="w-full flex items-center justify-between gap-3 pt-1">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleSeekToSeconds(currentTime - 10)}
                    aria-label="Back 10 seconds"
                    className="h-10 w-10 rounded-full bg-white/[0.07] hover:bg-white/[0.15] text-zinc-200 flex items-center justify-center cursor-pointer"
                  >
                    <RotateCcw className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={togglePlayPause}
                    aria-label={isPlaying ? 'Pause' : 'Play'}
                    className="h-12 w-12 rounded-full bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white flex items-center justify-center shadow-[0_0_24px_var(--accent-glow)] cursor-pointer"
                  >
                    {isPlaying ? (
                      <Pause className="h-5 w-5 fill-current" />
                    ) : (
                      <Play className="h-5 w-5 fill-current ml-0.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSeekToSeconds(currentTime + 10)}
                    aria-label="Forward 10 seconds"
                    className="h-10 w-10 rounded-full bg-white/[0.07] hover:bg-white/[0.15] text-zinc-200 flex items-center justify-center cursor-pointer"
                  >
                    <RotateCw className="h-4 w-4" />
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={toggleMute}
                    aria-label={isMuted ? 'Unmute' : 'Mute'}
                    className="h-9 w-9 rounded-full bg-white/[0.07] hover:bg-white/[0.15] text-zinc-200 flex items-center justify-center cursor-pointer"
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
                    aria-label="Jukebox volume"
                    onChange={(e) => handleVolumeChange(Number(e.target.value))}
                    className="w-20 sm:w-24 accent-[var(--accent-primary)] cursor-pointer"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsJukeboxMode(false)}
                className="text-xs font-medium text-[var(--accent-primary)] hover:underline cursor-pointer"
              >
                Switch back to Video View
              </button>
            </div>
          )}

          {isYouTubeType ? (
            <div
              className={
                !isMinimized && isJukeboxMode
                  ? 'absolute w-px h-px opacity-0 pointer-events-none overflow-hidden'
                  : `relative w-full aspect-video overflow-hidden bg-[#0A0A0C] transition-all duration-200 ${
                      isMinimized
                        ? 'h-full w-full'
                        : isFocusMode || isTheatreMode
                          ? 'h-full max-w-none max-h-none rounded-none border-0'
                          : 'max-w-[1220px] max-h-[82vh] rounded-none sm:rounded-xl border border-white/10 shadow-[0_24px_80px_rgba(0,0,0,0.85)]'
                    }`
              }
            >
              <iframe
                ref={iframeRef}
                key={activeSource}
                src={youtubeEmbedSrc}
                title={activeTitle}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
                onLoad={() => {
                  iframeRef.current?.contentWindow?.postMessage(
                    JSON.stringify({ event: 'listening', id: activeSource }),
                    '*'
                  );
                }}
                className="w-full h-full border-0"
              />

              {/* Smart Video Error Boundary & Broken-Link Fallback */}
              {streamError && !isMinimized && (
                <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/85 backdrop-blur-xl p-5">
                  <div className="w-full max-w-md rounded-2xl bg-[#0D0D14]/95 border border-white/15 p-6 text-center shadow-2xl space-y-4">
                    <div className="mx-auto h-12 w-12 rounded-2xl bg-[#E50914]/15 border border-[#E50914]/40 flex items-center justify-center">
                      <AlertCircle className="h-6 w-6 text-[#E50914]" />
                    </div>
                    <div className="space-y-1.5">
                      <h3 className="font-display text-lg font-bold text-white">
                        Video Playback Unavailable
                      </h3>
                      <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                        {streamError}
                      </p>
                    </div>

                    <div className="flex flex-col gap-2.5 pt-1">
                      <a
                        href={externalWatchUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 px-4 rounded-xl bg-[#FF0000] hover:bg-[#DC2626] text-white text-xs sm:text-sm font-semibold transition-colors"
                      >
                        <ExternalLink className="h-4 w-4" />
                        <span>Watch on YouTube</span>
                      </a>

                      {recommendedItem && onPlayRecommended && (
                        <button
                          type="button"
                          onClick={() => onPlayRecommended(recommendedItem)}
                          className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 px-4 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                        >
                          <SkipForward className="h-4 w-4" />
                          <span className="truncate">
                            Play Next Recommended: {recommendedItem.title}
                          </span>
                        </button>
                      )}

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setStreamError(null)}
                          className="flex-1 min-h-[38px] rounded-xl bg-white/[0.07] hover:bg-white/[0.12] border border-white/10 text-xs font-medium text-zinc-200 cursor-pointer"
                        >
                          Retry Embed
                        </button>
                        <button
                          type="button"
                          onClick={handleBack}
                          className="flex-1 min-h-[38px] rounded-xl bg-white/[0.07] hover:bg-white/[0.12] border border-white/10 text-xs font-medium text-zinc-200 cursor-pointer"
                        >
                          Return to Catalog
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div
              className={
                !isMinimized && isJukeboxMode
                  ? 'absolute w-px h-px opacity-0 pointer-events-none overflow-hidden'
                  : 'relative w-full h-full flex items-center justify-center bg-black'
              }
            >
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
                    const startTarget =
                      initialSeekSeconds && initialSeekSeconds > 0
                        ? initialSeekSeconds
                        : initialProgressSeconds;
                    if (startTarget > 0 && startTarget < vid.duration - 2) {
                      vid.currentTime = startTarget;
                      setCurrentTime(startTarget);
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
                  if (
                    nextEpisode &&
                    !dismissedNextPrompt &&
                    countdownSeconds === null &&
                    vid.duration > 20 &&
                    vid.duration - vid.currentTime <= 15
                  ) {
                    setShowNextPrompt(true);
                  }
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
                  if (nextEpisode && !dismissedNextPrompt) {
                    setShowNextPrompt(false);
                    setCountdownSeconds(5);
                  }
                }}
                onError={() => {
                  setStreamError(
                    'Unable to stream this video URL right now. Try switching episodes or checking your connection.'
                  );
                }}
                className={`w-full h-full object-contain cursor-pointer transition-all duration-200 ${
                  isMinimized
                    ? 'max-h-full'
                    : isTheatreMode
                      ? 'max-h-screen'
                      : 'max-h-[84vh] max-w-[1260px]'
                }`}
              />

              {/* Stream Error Overlay (HTML5 Fallback) */}
              {streamError && !isMinimized && (
                <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/85 backdrop-blur-xl p-5">
                  <div className="w-full max-w-md rounded-2xl bg-[#0D0D14]/95 border border-white/15 p-6 text-center shadow-2xl space-y-4">
                    <div className="mx-auto h-12 w-12 rounded-2xl bg-[#E50914]/15 border border-[#E50914]/40 flex items-center justify-center">
                      <AlertCircle className="h-6 w-6 text-[#E50914]" />
                    </div>
                    <div className="space-y-1.5">
                      <h3 className="font-display text-lg font-bold text-white">
                        Stream Unavailable
                      </h3>
                      <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                        {streamError}
                      </p>
                    </div>
                    <div className="flex flex-col gap-2.5 pt-1">
                      {recommendedItem && onPlayRecommended && (
                        <button
                          type="button"
                          onClick={() => onPlayRecommended(recommendedItem)}
                          className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 px-4 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                        >
                          <SkipForward className="h-4 w-4" />
                          <span className="truncate">
                            Play Next Recommended: {recommendedItem.title}
                          </span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={handleBack}
                        className="w-full min-h-[40px] px-5 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] border border-white/10 text-white text-xs sm:text-sm font-medium cursor-pointer"
                      >
                        Return to Catalog
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Custom HTML5 Player Controls (hidden in mini mode & Clean Cinema Focus Mode) */}
              {!isMinimized && !isFocusMode && (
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
                        className="h-full bg-[var(--accent-primary)] -mt-1.5"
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
                          onChange={(e) =>
                            handleVolumeChange(Number(e.target.value))
                          }
                          className="w-20 accent-[var(--accent-primary)] cursor-pointer"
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
              )}
            </div>
          )}

          {/* Floating Watch Party Emoji Reactions Overlay */}
          {!isMinimized && floatingEmojis.length > 0 && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-30 overflow-hidden"
            >
              {floatingEmojis.map((fe) => (
                <span
                  key={fe.id}
                  style={{ left: `${fe.leftPercent}%` }}
                  className="absolute bottom-20 text-3xl sm:text-4xl animate-float-reaction drop-shadow-lg"
                >
                  {fe.emoji}
                </span>
              ))}
            </div>
          )}

          {/* Smart Skip Intro Floating Button */}
          {!isMinimized &&
            !isFocusMode &&
            !isJukeboxMode &&
            !streamError &&
            activeSkipIntro > 0 &&
            currentTime >= 0 &&
            currentTime < activeSkipIntro && (
              <button
                type="button"
                onClick={handleSkipIntro}
                className="absolute bottom-20 sm:bottom-24 right-4 sm:right-8 z-30 min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0D0D14]/85 hover:bg-[var(--accent-primary)] backdrop-blur-xl border border-white/25 hover:border-transparent text-white text-xs sm:text-sm font-semibold shadow-[0_12px_32px_rgba(0,0,0,0.65)] transition-all duration-200 animate-view-in cursor-pointer"
              >
                <SkipForward className="h-4 w-4" />
                <span>Skip Intro</span>
                <span className="font-mono text-[11px] opacity-80 tabular-nums">
                  ({formatTime(activeSkipIntro)})
                </span>
              </button>
            )}
        </div>

        {/* Watch Party Side Panel (Realtime + Local Fallback + Live Mini-Chat) */}
        {!isMinimized && !isFocusMode && isPartyOpen && roomCode && (
          <aside
            aria-label="Watch Party panel"
            className="fixed sm:relative bottom-0 left-0 right-0 sm:inset-auto z-40 sm:w-84 sm:h-full max-h-[60vh] sm:max-h-none bg-[#0D0D14]/95 backdrop-blur-2xl border-t sm:border-t-0 sm:border-l border-white/10 p-4 sm:p-5 pt-5 sm:pt-20 flex flex-col justify-between gap-3.5 overflow-y-auto"
          >
            <div className="space-y-3.5">
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-display text-base font-bold text-white">
                      Watch Party
                    </h3>
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-semibold ${
                        partyTransport === 'supabase'
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                          : 'bg-white/10 text-zinc-300 border border-white/10'
                      }`}
                    >
                      {partyTransport === 'supabase'
                        ? 'Live Cloud Sync'
                        : 'Tab Sync'}
                    </span>
                  </div>
                  <p className="text-xs text-[#9CA3AF] mt-0.5">
                    Room <span className="font-mono text-white">{roomCode}</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsPartyOpen(false)}
                  aria-label="Close Watch Party panel"
                  className="h-8 w-8 rounded-lg hover:bg-white/10 text-zinc-400 hover:text-white flex items-center justify-center cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Copy Room URL + 1-Tap WhatsApp Invite */}
              <div className="grid grid-cols-1 gap-2">
                <button
                  type="button"
                  onClick={handleCopyInvite}
                  className="w-full min-h-[38px] inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white text-xs font-semibold cursor-pointer"
                >
                  {copiedInvite ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      <span>Invite Link Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copy Shareable Room URL</span>
                    </>
                  )}
                </button>

                <a
                  href={buildWhatsAppHref(
                    `Join my CampusStream Watch Party for "${activeTitle}"!\nRoom: ${roomCode}\n${buildWatchDeepLink(
                      {
                        mediaId: item.id,
                        episodeId: episode?.id,
                        roomCode,
                      }
                    )}`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => triggerHaptic(12)}
                  className="w-full min-h-[38px] inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl bg-[#25D366] hover:bg-[#1EBE5D] text-[#050508] text-xs font-semibold shadow-[0_0_16px_rgba(37,211,102,0.22)] transition-colors"
                >
                  <WhatsAppIcon className="h-3.5 w-3.5" />
                  <span>Invite via WhatsApp</span>
                </a>
              </div>

              {/* Emoji Reaction Bar */}
              <div>
                <span className="block text-xs font-medium text-zinc-300 mb-1.5">
                  Live Reactions
                </span>
                <div className="grid grid-cols-5 gap-1.5">
                  {PARTY_EMOJIS.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => handleSendReaction(emoji)}
                      className="h-10 rounded-xl bg-[#0A0A0C] hover:bg-white/10 border border-white/10 text-lg flex items-center justify-center transition-transform active:scale-125 cursor-pointer"
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              </div>

              {/* Collapsible Live Mini-Chat Drawer */}
              <div className="rounded-xl bg-[#0A0A0C] border border-white/10 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setIsChatDrawerOpen((prev) => !prev)}
                  className="w-full flex items-center justify-between px-3 py-2 text-xs font-semibold text-white hover:bg-white/[0.04] cursor-pointer"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <MessageCircle className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                    <span>Live Room Chat</span>
                    {unreadChatCount > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full bg-[var(--accent-primary)] text-[10px] tabular-nums">
                        {unreadChatCount}
                      </span>
                    )}
                  </span>
                  <span className="text-[11px] text-[#9CA3AF]">
                    {isChatDrawerOpen ? 'Hide' : 'Open'}
                  </span>
                </button>

                {isChatDrawerOpen && (
                  <div className="border-t border-white/[0.08] p-2.5 space-y-2">
                    <div className="flex items-center gap-1.5">
                      <label
                        htmlFor="party-nickname-input"
                        className="text-[10px] text-[#9CA3AF] shrink-0"
                      >
                        Name:
                      </label>
                      <input
                        id="party-nickname-input"
                        type="text"
                        maxLength={20}
                        value={partyNickname}
                        onChange={(e) => setPartyNickname(e.target.value)}
                        placeholder="Your nickname"
                        className="flex-1 h-7 px-2 rounded-md bg-white/[0.05] border border-white/10 text-[11px] text-white focus:outline-none focus:border-[var(--accent-primary)]"
                      />
                    </div>

                    <div className="h-36 overflow-y-auto space-y-1.5 pr-1">
                      {partyChatMessages.length === 0 ? (
                        <p className="text-[11px] text-[#9CA3AF] text-center py-6">
                          Say hi to friends in room {roomCode}...
                        </p>
                      ) : (
                        partyChatMessages.map((msg) => {
                          const isMine = msg.senderId === senderIdRef.current;
                          return (
                            <div
                              key={msg.id}
                              className={`rounded-lg px-2.5 py-1.5 text-xs ${
                                isMine
                                  ? 'bg-[var(--accent-primary)]/20 border border-[var(--accent-primary)]/30 ml-4'
                                  : 'bg-white/[0.05] border border-white/[0.06] mr-4'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2 text-[10px] text-[#9CA3AF] mb-0.5">
                                <span className="font-semibold text-zinc-200 truncate">
                                  {msg.nickname}
                                </span>
                                <span className="tabular-nums shrink-0">
                                  {new Date(msg.timestamp).toLocaleTimeString(
                                    [],
                                    { hour: '2-digit', minute: '2-digit' }
                                  )}
                                </span>
                              </div>
                              <p className="text-zinc-100 break-words leading-snug">
                                {msg.text}
                              </p>
                            </div>
                          );
                        })
                      )}
                      <div ref={partyChatEndRef} />
                    </div>

                    <form
                      onSubmit={handleSendPartyChat}
                      className="flex items-center gap-1.5"
                    >
                      <input
                        type="text"
                        maxLength={180}
                        value={partyChatInput}
                        onChange={(e) => setPartyChatInput(e.target.value)}
                        placeholder="Send a message..."
                        aria-label="Watch Party chat message"
                        className="flex-1 h-8 px-2.5 rounded-lg bg-white/[0.05] border border-white/10 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-[var(--accent-primary)]"
                      />
                      <button
                        type="submit"
                        disabled={!partyChatInput.trim()}
                        aria-label="Send message"
                        className="h-8 w-8 rounded-lg bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] disabled:opacity-40 text-white flex items-center justify-center shrink-0 cursor-pointer"
                      >
                        <Send className="h-3.5 w-3.5" />
                      </button>
                    </form>
                  </div>
                )}
              </div>

              {/* Activity Feed */}
              {partyActivityLog.length > 0 && (
                <div className="space-y-1 pt-2 border-t border-white/[0.08]">
                  <span className="block text-[11px] font-medium text-[#9CA3AF]">
                    Room Activity
                  </span>
                  {partyActivityLog.map((msg, idx) => (
                    <p key={idx} className="text-[11px] text-zinc-300">
                      {msg}
                    </p>
                  ))}
                </div>
              )}
            </div>
          </aside>
        )}
        {/* Floating "Quick Notes" Timestamp Drawer (Exportable to Markdown & WhatsApp) */}
        {!isMinimized && !isFocusMode && isNotesOpen && (
          <aside
            aria-label="Quick Notes drawer"
            className="fixed sm:relative bottom-0 left-0 right-0 sm:inset-auto z-40 sm:w-88 sm:h-full max-h-[62vh] sm:max-h-none bg-[#0D0D14]/95 backdrop-blur-2xl border-t sm:border-t-0 sm:border-l border-white/10 p-4 sm:p-5 pt-5 sm:pt-20 flex flex-col justify-between gap-3.5 overflow-y-auto"
          >
            <div className="space-y-3.5 flex-1 flex flex-col min-h-0">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-display text-base font-bold text-white flex items-center gap-2">
                    <StickyNote className="h-4 w-4 text-[var(--accent-primary)]" />
                    <span>Quick Notes</span>
                  </h3>
                  <p className="text-[11px] text-[#9CA3AF] mt-0.5">
                    Timestamped study &amp; cinema notes for {activeProfileName}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsNotesOpen(false)}
                  aria-label="Close Quick Notes drawer"
                  className="h-8 w-8 rounded-lg hover:bg-white/10 text-zinc-400 hover:text-white flex items-center justify-center cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleSaveQuickNote} className="space-y-2">
                <textarea
                  rows={2}
                  maxLength={240}
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="Jot down a quote, concept, or timestamp note..."
                  aria-label="Quick note text"
                  className="w-full p-2.5 rounded-xl bg-white/[0.05] border border-white/10 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-[var(--accent-primary)] resize-none"
                />
                <button
                  type="submit"
                  disabled={!noteInput.trim()}
                  className="w-full min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] disabled:opacity-40 text-white text-xs font-semibold cursor-pointer"
                >
                  <StickyNote className="h-3.5 w-3.5" />
                  <span>Save @ {formatTime(liveShareSeconds)}</span>
                </button>
              </form>

              <div className="flex-1 overflow-y-auto space-y-2 pr-1 min-h-[120px]">
                {notes.length === 0 ? (
                  <div className="rounded-xl bg-white/[0.03] border border-white/[0.07] p-5 text-center text-xs text-[#9CA3AF]">
                    No notes yet. Save a note to capture the current timestamp and jump back anytime.
                  </div>
                ) : (
                  notes.map((n) => (
                    <div
                      key={n.id}
                      className="rounded-xl bg-white/[0.04] hover:bg-white/[0.07] border border-white/10 p-2.5 flex items-start justify-between gap-2 transition-colors"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <button
                          type="button"
                          onClick={() => handleSeekToSeconds(n.seconds)}
                          title="Jump to timestamp"
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[var(--accent-primary)]/20 border border-[var(--accent-primary)]/35 text-[var(--accent-primary)] font-mono text-[11px] font-semibold tabular-nums hover:bg-[var(--accent-primary)] hover:text-white transition-colors cursor-pointer"
                        >
                          {formatTime(n.seconds)}
                        </button>
                        <p className="text-xs text-zinc-100 leading-relaxed break-words">
                          {n.text}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteQuickNote(n.id)}
                        aria-label="Delete note"
                        className="h-7 w-7 rounded-md hover:bg-white/10 text-zinc-400 hover:text-[#E50914] flex items-center justify-center shrink-0 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Export Row (.md download, Copy, Share to WhatsApp) */}
            {notes.length > 0 && (
              <div className="pt-3 border-t border-white/10 grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={handleExportNotesMd}
                  className="min-h-[38px] inline-flex items-center justify-center gap-1.5 px-2.5 rounded-xl bg-white/[0.08] hover:bg-white/[0.15] border border-white/10 text-xs font-medium text-white cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                  <span>.md</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopyNotesMd}
                  className="min-h-[38px] inline-flex items-center justify-center gap-1.5 px-2.5 rounded-xl bg-white/[0.08] hover:bg-white/[0.15] border border-white/10 text-xs font-medium text-white cursor-pointer"
                >
                  {copiedNotesMd ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
                <a
                  href={buildWhatsAppHref(buildNotesMarkdown())}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[38px] inline-flex items-center justify-center gap-1.5 px-2.5 rounded-xl bg-[#25D366] hover:bg-[#1EBE5D] text-[#050508] text-xs font-semibold"
                >
                  <WhatsAppIcon className="h-3.5 w-3.5" />
                  <span>Send</span>
                </a>
              </div>
            )}
          </aside>
        )}
      </div>

      {/* Sleep Timer Paused Notice */}
      {!isMinimized && sleepPausedNotice && (
        <div className="absolute top-20 left-1/2 -translate-x-1/2 z-40 flex items-center gap-3 px-4 py-2.5 rounded-xl bg-[#141418]/95 border border-white/15 shadow-2xl">
          <Moon className="h-4 w-4 text-[var(--accent-primary)]" />
          <span className="text-xs font-medium text-white">
            Sleep timer paused playback
          </span>
          <button
            type="button"
            onClick={togglePlayPause}
            className="px-2.5 py-1 rounded-md bg-[var(--accent-primary)] text-white text-xs font-semibold cursor-pointer"
          >
            Resume
          </button>
        </div>
      )}

      {/* Saved Moment Bookmarks Tray inside Player */}
      {!isMinimized && !isFocusMode && moments.length > 0 && (
        <div className="relative z-30 border-t border-white/10 bg-[#08080E]/85 backdrop-blur-xl px-4 sm:px-8 py-2.5">
          <div className="max-w-[1260px] mx-auto flex items-center gap-2 overflow-x-auto scrollbar-none">
            <span className="text-[11px] font-medium text-[#9CA3AF] shrink-0 flex items-center gap-1.5 mr-1">
              <Bookmark className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
              <span>Moments</span>
            </span>

            {moments.map((moment) => {
              const momentShare = buildMediaSharePayload({
                mediaId: item.id,
                title: activeTitle,
                seconds: moment.seconds,
                note: moment.note,
                episodeId: episode?.id,
              });
              return (
                <div
                  key={moment.id}
                  className="inline-flex items-center rounded-lg bg-white/[0.06] hover:bg-white/[0.11] border border-white/10 text-xs text-white shrink-0 overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => handleJumpToMoment(moment)}
                    className="px-2.5 py-1.5 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <span className="font-mono text-[var(--accent-primary)] font-semibold tabular-nums">
                      {formatTime(moment.seconds)}
                    </span>
                    <span className="max-w-[140px] truncate">{moment.note}</span>
                  </button>
                  <a
                    href={momentShare.whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Share moment on WhatsApp"
                    aria-label={`Share moment at ${formatTime(moment.seconds)} on WhatsApp`}
                    className="px-2 py-1.5 border-l border-white/10 text-[#25D366] hover:bg-[#25D366]/15 inline-flex items-center"
                  >
                    <WhatsAppIcon className="h-3.5 w-3.5" />
                  </a>
                  <button
                    type="button"
                    onClick={() => handleCopyMomentLink(moment)}
                    title="Copy Scene Link"
                    aria-label={`Copy scene link at ${formatTime(moment.seconds)}`}
                    className="px-2 py-1.5 border-l border-white/10 text-zinc-300 hover:text-white cursor-pointer inline-flex items-center gap-1"
                  >
                    {copiedMomentId === moment.id ? (
                      <Check className="h-3 w-3 text-emerald-400" />
                    ) : (
                      <Link2 className="h-3 w-3" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteMoment(moment.id)}
                    aria-label="Delete moment"
                    className="px-1.5 py-1.5 border-l border-white/10 text-zinc-400 hover:text-[#E50914] cursor-pointer"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 5-Second Auto-Play Next Episode Countdown Overlay */}
      {!isMinimized &&
        nextEpisode &&
        !streamError &&
        (countdownSeconds !== null || showNextPrompt) && (
          <div className="absolute bottom-24 right-5 sm:right-8 z-40 max-w-xs w-full p-4 rounded-xl bg-[#0D0D14]/90 backdrop-blur-xl border border-white/15 shadow-2xl animate-view-in">
            <p className="text-xs font-semibold text-[var(--accent-primary)] mb-1 tabular-nums">
              {countdownSeconds !== null
                ? `Next Episode in ${countdownSeconds}s`
                : `Up Next · Episode ${nextEpisode.episodeNumber}`}
            </p>
            <h3 className="text-sm font-bold text-white truncate mb-3">
              Ep {nextEpisode.episodeNumber}: {nextEpisode.title}
            </h3>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setCountdownSeconds(null);
                  setShowNextPrompt(false);
                  onSelectEpisode(nextEpisode);
                }}
                className="flex-1 min-h-[40px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white text-xs font-semibold cursor-pointer"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>Play Now</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setCountdownSeconds(null);
                  setShowNextPrompt(false);
                  setDismissedNextPrompt(true);
                }}
                className="min-h-[40px] px-3 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-zinc-200 text-xs font-medium cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
    </div>
  );
}
