import { MediaItem } from '../types/media';

const CUSTOM_CATALOG_KEY = 'campusstream_custom_catalog_url';

export const DEFAULT_CATALOG_URL =
  import.meta.env.VITE_CATALOG_URL || '/data/movies.json';

export function getCatalogSourceUrl(): string {
  try {
    const custom = localStorage.getItem(CUSTOM_CATALOG_KEY);
    if (custom && custom.trim().length > 0) {
      return custom.trim();
    }
  } catch {
    // Ignore storage read issues
  }
  return DEFAULT_CATALOG_URL;
}

export function setCatalogSourceUrl(url: string | null): void {
  try {
    if (!url || url.trim() === '' || url.trim() === DEFAULT_CATALOG_URL) {
      localStorage.removeItem(CUSTOM_CATALOG_KEY);
    } else {
      localStorage.setItem(CUSTOM_CATALOG_KEY, url.trim());
    }
  } catch {
    // Ignore storage write issues
  }
}

function normalizeMediaItem(raw: MediaItem): MediaItem {
  const genres =
    Array.isArray(raw.genres) && raw.genres.length > 0
      ? raw.genres
      : raw.genre
        ? [raw.genre]
        : ['Drama'];

  const availableLanguages =
    Array.isArray(raw.availableLanguages) && raw.availableLanguages.length > 0
      ? raw.availableLanguages
      : raw.language
        ? [raw.language]
        : ['English'];

  return {
    ...raw,
    genre: raw.genre || genres[0],
    genres,
    language: raw.language || availableLanguages[0],
    availableLanguages,
    cast: Array.isArray(raw.cast) ? raw.cast : [],
    episodes: Array.isArray(raw.episodes) ? raw.episodes : undefined,
  };
}

export async function fetchCatalog(overrideUrl?: string): Promise<MediaItem[]> {
  const targetUrl = overrideUrl?.trim() || getCatalogSourceUrl();
  const response = await fetch(targetUrl, {
    headers: { Accept: 'application/json' },
  });

  if (!response.ok) {
    throw new Error(`Failed to load catalog (${response.status})`);
  }

  const payload = await response.json();
  const list: MediaItem[] = Array.isArray(payload)
    ? payload
    : Array.isArray(payload?.items)
      ? payload.items
      : [];

  if (list.length === 0) {
    throw new Error('Catalog JSON returned no titles.');
  }

  return list.map(normalizeMediaItem);
}
