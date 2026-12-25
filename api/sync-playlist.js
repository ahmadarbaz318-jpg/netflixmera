// Vercel Serverless Function (ESM) for syncing public YouTube Playlists via RSS Atom feeds.
// Endpoint: GET /api/sync-playlist?playlistId=<ID> OR ?url=<playlist_url>

function extractPlaylistId(rawInput) {
  if (!rawInput || typeof rawInput !== 'string') return null;
  const trimmed = rawInput.trim();
  if (/^[A-Za-z0-9_-]{10,64}$/.test(trimmed)) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    const listParam = parsed.searchParams.get('list');
    if (listParam && /^[A-Za-z0-9_-]{10,64}$/.test(listParam)) {
      return listParam;
    }
  } catch {
    const match = trimmed.match(/[?&]list=([A-Za-z0-9_-]{10,64})/);
    if (match?.[1]) return match[1];
  }
  return null;
}

function decodeXmlEntities(text = '') {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'");
}

function getTagContent(block, tagName) {
  const escaped = tagName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = block.match(new RegExp(`<${escaped}[^>]*>([\\s\\S]*?)</${escaped}>`, 'i'));
  return match?.[1] ? decodeXmlEntities(match[1].trim()) : '';
}

function parseYouTubeFeedXml(xml, playlistId) {
  const feedHeader = xml.split('<entry>')[0] || '';
  const playlistTitle = getTagContent(feedHeader, 'title') || 'YouTube Playlist';
  const entryMatches = xml.match(/<entry>[\s\S]*?<\/entry>/gi) || [];

  const items = entryMatches
    .map((entry) => {
      const videoId = getTagContent(entry, 'yt:videoId');
      if (!videoId) return null;

      const title = getTagContent(entry, 'title') || `Video ${videoId}`;
      const published = getTagContent(entry, 'published');
      const authorBlock = entry.match(/<author>[\s\S]*?<\/author>/i)?.[0] || '';
      const author = getTagContent(authorBlock, 'name') || 'YouTube Creator';
      const description = getTagContent(entry, 'media:description');
      const thumbMatch = entry.match(/<media:thumbnail[^>]*url=["']([^"']+)["']/i);
      const thumbnail =
        thumbMatch?.[1] || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;

      return {
        videoId,
        title,
        author,
        published,
        description,
        thumbnail,
        watchUrl: `https://www.youtube.com/watch?v=${videoId}&list=${playlistId}`,
      };
    })
    .filter(Boolean);

  return {
    playlistId,
    playlistTitle,
    count: items.length,
    items,
  };
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed. Use GET.' });
  }

  const rawParam = req.query?.playlistId || req.query?.url || req.query?.list || '';
  const playlistId = extractPlaylistId(Array.isArray(rawParam) ? rawParam[0] : rawParam);

  if (!playlistId) {
    return res.status(400).json({
      error: 'Missing or invalid YouTube playlistId or playlist URL.',
    });
  }

  const feedUrl = `https://www.youtube.com/feeds/videos.xml?playlist_id=${encodeURIComponent(playlistId)}`;

  try {
    const response = await fetch(feedUrl, {
      headers: {
        'User-Agent': 'CampusStream-PlaylistSync/1.0',
        Accept: 'application/atom+xml, application/xml, text/xml',
      },
    });

    if (!response.ok) {
      return res.status(response.status === 404 ? 404 : 502).json({
        error: `Unable to fetch playlist feed (HTTP ${response.status}). Make sure the playlist is public or unlisted.`,
      });
    }

    const xml = await response.text();
    const parsed = parseYouTubeFeedXml(xml, playlistId);

    res.setHeader('Cache-Control', 's-maxage=180, stale-while-revalidate=300');
    return res.status(200).json(parsed);
  } catch (error) {
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to sync YouTube playlist.',
    });
  }
}
