import { ContinueWatchingEntry } from '../types/media';

const WATCHLIST_KEY = 'campusstream_watchlist';
const CONTINUE_WATCHING_KEY = 'campusstream_continue_watching';
const INITIALIZED_KEY = 'campusstream_seeded_v1';

const INITIAL_CONTINUE_WATCHING: ContinueWatchingEntry[] = [
  {
    mediaId: 'orbital-drift',
    progressSeconds: 308,
    durationSeconds: 734,
    progressPercent: 42,
    updatedAt: Date.now() - 1000 * 60 * 45,
  },
  {
    mediaId: 'monsoon-echoes',
    episodeId: 'monsoon-ep-1',
    episodeNumber: 1,
    episodeTitle: 'Rain on Platform Four',
    progressSeconds: 577,
    durationSeconds: 888,
    progressPercent: 65,
    updatedAt: Date.now() - 1000 * 60 * 120,
  },
];

const INITIAL_WATCHLIST = ['orbital-drift', 'monsoon-echoes', 'campus-chronicles'];

export function ensureSeededStorage(): void {
  try {
    if (localStorage.getItem(INITIALIZED_KEY)) return;
    if (!localStorage.getItem(CONTINUE_WATCHING_KEY)) {
      localStorage.setItem(
        CONTINUE_WATCHING_KEY,
        JSON.stringify(INITIAL_CONTINUE_WATCHING)
      );
    }
    if (!localStorage.getItem(WATCHLIST_KEY)) {
      localStorage.setItem(WATCHLIST_KEY, JSON.stringify(INITIAL_WATCHLIST));
    }
    localStorage.setItem(INITIALIZED_KEY, '1');
  } catch {
    // Ignore storage errors in restricted environments
  }
}

export function getWatchlist(): string[] {
  ensureSeededStorage();
  try {
    const raw = localStorage.getItem(WATCHLIST_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveWatchlist(ids: string[]): void {
  try {
    localStorage.setItem(WATCHLIST_KEY, JSON.stringify(ids));
  } catch {
    // Ignore storage errors
  }
}

export function getContinueWatching(): ContinueWatchingEntry[] {
  ensureSeededStorage();
  try {
    const raw = localStorage.getItem(CONTINUE_WATCHING_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  } catch {
    return [];
  }
}

export function upsertContinueWatching(
  entry: Omit<ContinueWatchingEntry, 'updatedAt'>
): ContinueWatchingEntry[] {
  const existing = getContinueWatching().filter(
    (item) => item.mediaId !== entry.mediaId
  );

  const clampedPercent = Math.max(
    4,
    Math.min(100, Math.round(entry.progressPercent))
  );

  const next: ContinueWatchingEntry[] = [
    {
      ...entry,
      progressPercent: clampedPercent,
      updatedAt: Date.now(),
    },
    ...existing,
  ].slice(0, 16);

  try {
    localStorage.setItem(CONTINUE_WATCHING_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }

  return next;
}

export function removeContinueWatching(mediaId: string): ContinueWatchingEntry[] {
  const next = getContinueWatching().filter((item) => item.mediaId !== mediaId);
  try {
    localStorage.setItem(CONTINUE_WATCHING_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  return next;
}
