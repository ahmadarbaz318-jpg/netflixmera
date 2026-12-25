import { VideoType } from '../types/media';

const FALLBACK_PUBLIC_ORIGIN = 'https://netflixmera.vercel.app';

export function getShareOrigin(): string {
  if (typeof window === 'undefined') return FALLBACK_PUBLIC_ORIGIN;
  const host = window.location.hostname;
  if (host === 'localhost' || host === '127.0.0.1') {
    return FALLBACK_PUBLIC_ORIGIN;
  }
  return window.location.origin;
}

export function buildWatchDeepLink({
  mediaId,
  seconds,
  episodeId,
  roomCode,
}: {
  mediaId: string;
  seconds?: number;
  episodeId?: string;
  roomCode?: string | null;
}): string {
  const url = new URL(getShareOrigin());
  url.searchParams.set('watch', mediaId);
  if (typeof seconds === 'number' && seconds > 0) {
    url.searchParams.set('t', String(Math.floor(seconds)));
  }
  if (episodeId) {
    url.searchParams.set('ep', episodeId);
  }
  if (roomCode) {
    url.searchParams.set('room', roomCode);
  }
  return url.toString();
}

export function formatShareTimestamp(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function buildWhatsAppHref(message: string): string {
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}

export function buildMediaSharePayload({
  mediaId,
  title,
  tagline,
  seconds,
  note,
  episodeId,
}: {
  mediaId: string;
  title: string;
  tagline?: string;
  seconds?: number;
  note?: string;
  episodeId?: string;
}) {
  const url = buildWatchDeepLink({ mediaId, seconds, episodeId });
  const timePart =
    typeof seconds === 'number' && seconds > 0
      ? ` at ${formatShareTimestamp(seconds)}${note ? ` ("${note}")` : ''}`
      : '';
  const descPart = tagline ? `\n${tagline}` : '';
  const message = `Watch "${title}"${timePart} on CampusStream!${descPart}\n${url}`;
  return {
    title,
    text: `Watch "${title}"${timePart} on CampusStream!`,
    url,
    message,
    whatsappHref: buildWhatsAppHref(message),
  };
}

export function extractYouTubeId(source: string): string {
  if (!source.includes('youtu')) return source;
  return (
    source
      .split(/(?:v=|youtu\.be\/|embed\/|shorts\/)/)
      .pop()
      ?.split(/[?&]/)[0] || source
  );
}

export function extractYouTubePlaylistId(source: string): string {
  if (!source.includes('list=')) return source;
  try {
    const url = new URL(source.startsWith('http') ? source : `https://${source}`);
    return url.searchParams.get('list') || source;
  } catch {
    return source.split('list=').pop()?.split('&')[0] || source;
  }
}

export function buildYouTubeExternalUrl(
  videoType: VideoType,
  videoSource: string
): string {
  if (videoType === 'youtube-playlist') {
    return `https://www.youtube.com/playlist?list=${encodeURIComponent(
      extractYouTubePlaylistId(videoSource)
    )}`;
  }
  return `https://www.youtube.com/watch?v=${encodeURIComponent(
    extractYouTubeId(videoSource)
  )}`;
}

export async function triggerNativeShareOrCopy({
  title,
  text,
  url,
  clipboardText,
}: {
  title: string;
  text: string;
  url?: string;
  clipboardText?: string;
}): Promise<'shared' | 'copied' | 'failed'> {
  if (typeof navigator !== 'undefined' && 'share' in navigator) {
    try {
      await navigator.share({ title, text, url });
      return 'shared';
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return 'shared';
      }
      // Fall through to clipboard copy
    }
  }

  try {
    await navigator.clipboard.writeText(clipboardText || url || text);
    return 'copied';
  } catch {
    return 'failed';
  }
}
