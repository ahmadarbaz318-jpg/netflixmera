export interface ParsedYouTubeInput {
  kind: 'video' | 'playlist' | 'both' | 'invalid';
  videoId?: string;
  playlistId?: string;
  canonicalUrl?: string;
}

export interface YouTubeOEmbedResult {
  title: string;
  authorName: string;
  thumbnailUrl: string;
}

export function parseYouTubeInput(rawInput: string): ParsedYouTubeInput {
  const input = rawInput.trim();
  if (!input) return { kind: 'invalid' };

  // Raw video ID (11 chars)
  if (/^[a-zA-Z0-9_-]{11}$/.test(input)) {
    return {
      kind: 'video',
      videoId: input,
      canonicalUrl: `https://www.youtube.com/watch?v=${input}`,
    };
  }

  // Raw playlist ID (usually starts with PL, RD, OL, UU, etc.)
  if (/^(PL|RD|OL|UU|FL|LL)[a-zA-Z0-9_-]{10,}$/.test(input)) {
    return {
      kind: 'playlist',
      playlistId: input,
      canonicalUrl: `https://www.youtube.com/playlist?list=${input}`,
    };
  }

  try {
    const normalized = input.startsWith('http') ? input : `https://${input}`;
    const url = new URL(normalized);
    const host = url.hostname.replace(/^www\./, '').toLowerCase();

    if (
      host !== 'youtube.com' &&
      host !== 'm.youtube.com' &&
      host !== 'youtu.be' &&
      host !== 'music.youtube.com'
    ) {
      return { kind: 'invalid' };
    }

    let videoId: string | undefined;
    const playlistId = url.searchParams.get('list') || undefined;

    if (host === 'youtu.be') {
      const seg = url.pathname.split('/').filter(Boolean)[0];
      if (seg && /^[a-zA-Z0-9_-]{11}$/.test(seg)) {
        videoId = seg;
      }
    } else if (url.pathname.startsWith('/shorts/')) {
      const seg = url.pathname.split('/')[2];
      if (seg && /^[a-zA-Z0-9_-]{11}$/.test(seg)) {
        videoId = seg;
      }
    } else if (url.pathname.startsWith('/embed/')) {
      const seg = url.pathname.split('/')[2];
      if (seg && seg !== 'videoseries' && /^[a-zA-Z0-9_-]{11}$/.test(seg)) {
        videoId = seg;
      }
    } else {
      const vParam = url.searchParams.get('v');
      if (vParam && /^[a-zA-Z0-9_-]{11}$/.test(vParam)) {
        videoId = vParam;
      }
    }

    if (videoId && playlistId) {
      return {
        kind: 'both',
        videoId,
        playlistId,
        canonicalUrl: `https://www.youtube.com/watch?v=${videoId}&list=${playlistId}`,
      };
    }

    if (playlistId) {
      return {
        kind: 'playlist',
        playlistId,
        canonicalUrl: `https://www.youtube.com/playlist?list=${playlistId}`,
      };
    }

    if (videoId) {
      return {
        kind: 'video',
        videoId,
        canonicalUrl: `https://www.youtube.com/watch?v=${videoId}`,
      };
    }

    return { kind: 'invalid' };
  } catch {
    return { kind: 'invalid' };
  }
}

export async function fetchYouTubeOEmbed(
  targetUrl: string
): Promise<YouTubeOEmbedResult | null> {
  try {
    const endpoint = `https://www.youtube.com/oembed?url=${encodeURIComponent(
      targetUrl
    )}&format=json`;
    const res = await fetch(endpoint);
    if (!res.ok) return null;
    const data = await res.json();
    return {
      title: typeof data.title === 'string' ? data.title : '',
      authorName: typeof data.author_name === 'string' ? data.author_name : '',
      thumbnailUrl:
        typeof data.thumbnail_url === 'string' ? data.thumbnail_url : '',
    };
  } catch {
    return null;
  }
}

export interface ParsedEpisodeInfo {
  season: number;
  episode: number;
  badge: string;
  cleanTitle: string;
}

/**
 * Smart episode detector: extracts patterns like "S1 E4", "S02E05", "Episode 12",
 * "Ep. 4", "Ep 12", or "#12" from YouTube video titles.
 */
export function parseEpisodeBadge(rawTitle: string): ParsedEpisodeInfo | null {
  const title = (rawTitle || '').trim();
  if (!title) return null;

  // Match S1 E4 / S01E04 / S1-E4
  const seasonEpMatch = title.match(/\bS(\d{1,2})\s*[-_.]?\s*E(?:p(?:isode)?)?\.?\s*(\d{1,3})\b/i);
  if (seasonEpMatch) {
    const season = Math.max(1, Number(seasonEpMatch[1]));
    const episode = Math.max(1, Number(seasonEpMatch[2]));
    const cleanTitle = title
      .replace(seasonEpMatch[0], '')
      .replace(/^[\s\-–:|]+|[\s\-–:|]+$/g, '')
      .trim();
    return {
      season,
      episode,
      badge: `S${season} · E${episode}`,
      cleanTitle: cleanTitle || title,
    };
  }

  // Match Episode 12 / Ep. 12 / Ep 4 / Part 3
  const epOnlyMatch = title.match(/\b(?:Episode|Ep\.?|Part)\s*#?(\d{1,3})\b/i);
  if (epOnlyMatch) {
    const episode = Math.max(1, Number(epOnlyMatch[1]));
    const cleanTitle = title
      .replace(epOnlyMatch[0], '')
      .replace(/^[\s\-–:|]+|[\s\-–:|]+$/g, '')
      .trim();
    return {
      season: 1,
      episode,
      badge: `S1 · E${episode}`,
      cleanTitle: cleanTitle || title,
    };
  }

  // Match leading or bracketed "#12"
  const hashMatch = title.match(/(?:^|\s|\()#(\d{1,3})(?:\b|\))/);
  if (hashMatch) {
    const episode = Math.max(1, Number(hashMatch[1]));
    return {
      season: 1,
      episode,
      badge: `S1 · E${episode}`,
      cleanTitle: title,
    };
  }

  return null;
}

export interface SyncedPlaylistVideo {
  videoId: string;
  title: string;
  author: string;
  published: string;
  description: string;
  thumbnail: string;
  watchUrl: string;
  detectedEpisode: ParsedEpisodeInfo | null;
}

export interface SyncedPlaylistResponse {
  playlistId: string;
  playlistTitle: string;
  count: number;
  items: SyncedPlaylistVideo[];
}

export async function syncLiveYouTubePlaylist(
  playlistInput: string
): Promise<SyncedPlaylistResponse> {
  const parsed = parseYouTubeInput(playlistInput);
  const playlistId = parsed.playlistId || playlistInput.trim();
  if (!playlistId) {
    throw new Error('Please paste a valid YouTube playlist URL or playlist ID.');
  }

  const endpoint = `/api/sync-playlist?playlistId=${encodeURIComponent(playlistId)}`;
  const res = await fetch(endpoint);

  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error(
      'Playlist sync endpoint requires Vercel Serverless Functions (or `/api/sync-playlist` deployed). You can still import the playlist directly on the Single Video tab.'
    );
  }

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || `Playlist sync failed (${res.status}).`);
  }

  const rawItems: Array<Omit<SyncedPlaylistVideo, 'detectedEpisode'>> =
    Array.isArray(data.items) ? data.items : [];

  return {
    playlistId: data.playlistId || playlistId,
    playlistTitle: data.playlistTitle || 'YouTube Playlist',
    count: rawItems.length,
    items: rawItems.map((item) => ({
      ...item,
      detectedEpisode: parseEpisodeBadge(item.title),
    })),
  };
}

