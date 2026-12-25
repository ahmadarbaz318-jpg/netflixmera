import {
  ContinueWatchingEntry,
  MediaItem,
  MomentBookmark,
  QuickNote,
  UserCollection,
  UserProfile,
} from '../types/media';

const PROFILES_KEY = 'campusstream_profiles_v1';
const ACTIVE_PROFILE_KEY = 'campusstream_active_profile_v1';
const LEGACY_WATCHLIST_KEY = 'campusstream_watchlist';
const LEGACY_CONTINUE_KEY = 'campusstream_continue_watching';
const USER_VIDEOS_KEY = 'campusstream_user_videos';
const UPVOTE_COUNTS_KEY = 'campusstream_upvote_counts_v1';
const MOMENTS_KEY_PREFIX = 'campusstream_moments_';
const NOTES_KEY_PREFIX = 'campusstream_notes_v1_';
const COLLECTIONS_KEY_PREFIX = 'campusstream_collections_v1_';

const DEFAULT_PROFILES: UserProfile[] = [
  { id: 'main', name: 'Main', avatarId: 'crimson' },
  { id: 'hostel', name: 'Hostel Room', avatarId: 'cyber' },
  { id: 'guest', name: 'Guest', avatarId: 'gold' },
];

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
    episodeProgress: {
      'monsoon-ep-1': {
        progressSeconds: 577,
        durationSeconds: 888,
        progressPercent: 65,
        updatedAt: Date.now() - 1000 * 60 * 120,
      },
    },
  },
];

const INITIAL_WATCHLIST = ['orbital-drift', 'monsoon-echoes', 'campus-chronicles'];

const DEFAULT_UPVOTE_COUNTS: Record<string, number> = {
  'orbital-drift': 48,
  'monsoon-echoes': 63,
  'campus-chronicles': 39,
  'midnight-frequency': 31,
  'yt-dzx0-jdone0': 54,
  'yt-playlist-plfqmhtwnbte': 44,
};

function watchlistKey(profileId: string): string {
  return `campusstream_watchlist_${profileId}`;
}

function continueKey(profileId: string): string {
  return `campusstream_continue_${profileId}`;
}

function seededKey(profileId: string): string {
  return `campusstream_seeded_${profileId}`;
}

function userUpvotedKey(profileId: string): string {
  return `campusstream_upvoted_${profileId}`;
}

export function getProfiles(): UserProfile[] {
  try {
    const raw = localStorage.getItem(PROFILES_KEY);
    if (!raw) {
      localStorage.setItem(PROFILES_KEY, JSON.stringify(DEFAULT_PROFILES));
      return DEFAULT_PROFILES;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
  } catch {
    // Ignore storage errors
  }
  return DEFAULT_PROFILES;
}

export function saveProfiles(profiles: UserProfile[]): void {
  try {
    localStorage.setItem(PROFILES_KEY, JSON.stringify(profiles));
  } catch {
    // Ignore storage errors
  }
}

export function getActiveProfileId(): string {
  try {
    const stored = localStorage.getItem(ACTIVE_PROFILE_KEY);
    const profiles = getProfiles();
    if (stored && profiles.some((p) => p.id === stored)) {
      return stored;
    }
    return profiles[0]?.id || 'main';
  } catch {
    return 'main';
  }
}

export function setActiveProfileId(profileId: string): void {
  try {
    localStorage.setItem(ACTIVE_PROFILE_KEY, profileId);
  } catch {
    // Ignore storage errors
  }
}

export function ensureProfileSeeded(profileId: string): void {
  try {
    if (localStorage.getItem(seededKey(profileId))) return;

    if (profileId === 'main') {
      const legacyContinue = localStorage.getItem(LEGACY_CONTINUE_KEY);
      const legacyWatchlist = localStorage.getItem(LEGACY_WATCHLIST_KEY);

      if (!localStorage.getItem(continueKey(profileId))) {
        localStorage.setItem(
          continueKey(profileId),
          legacyContinue || JSON.stringify(INITIAL_CONTINUE_WATCHING)
        );
      }
      if (!localStorage.getItem(watchlistKey(profileId))) {
        localStorage.setItem(
          watchlistKey(profileId),
          legacyWatchlist || JSON.stringify(INITIAL_WATCHLIST)
        );
      }
    } else {
      if (!localStorage.getItem(continueKey(profileId))) {
        localStorage.setItem(continueKey(profileId), JSON.stringify([]));
      }
      if (!localStorage.getItem(watchlistKey(profileId))) {
        localStorage.setItem(watchlistKey(profileId), JSON.stringify([]));
      }
    }

    localStorage.setItem(seededKey(profileId), '1');
  } catch {
    // Ignore storage errors
  }
}

export function getWatchlist(profileId: string): string[] {
  ensureProfileSeeded(profileId);
  try {
    const raw = localStorage.getItem(watchlistKey(profileId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveWatchlist(profileId: string, ids: string[]): void {
  try {
    localStorage.setItem(watchlistKey(profileId), JSON.stringify(ids));
  } catch {
    // Ignore storage errors
  }
}

export function getContinueWatching(profileId: string): ContinueWatchingEntry[] {
  ensureProfileSeeded(profileId);
  try {
    const raw = localStorage.getItem(continueKey(profileId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  } catch {
    return [];
  }
}

export function upsertContinueWatching(
  profileId: string,
  entry: Omit<ContinueWatchingEntry, 'updatedAt' | 'episodeProgress'>
): ContinueWatchingEntry[] {
  const all = getContinueWatching(profileId);
  const prevForMedia = all.find((item) => item.mediaId === entry.mediaId);
  const existing = all.filter((item) => item.mediaId !== entry.mediaId);

  const clampedPercent = Math.max(
    4,
    Math.min(100, Math.round(entry.progressPercent))
  );

  const nextEpisodeProgress = {
    ...(prevForMedia?.episodeProgress || {}),
  };

  if (entry.episodeId) {
    nextEpisodeProgress[entry.episodeId] = {
      progressSeconds: entry.progressSeconds,
      durationSeconds: entry.durationSeconds,
      progressPercent: clampedPercent,
      updatedAt: Date.now(),
    };
  }

  const next: ContinueWatchingEntry[] = [
    {
      ...entry,
      progressPercent: clampedPercent,
      updatedAt: Date.now(),
      episodeProgress: nextEpisodeProgress,
    },
    ...existing,
  ].slice(0, 20);

  try {
    localStorage.setItem(continueKey(profileId), JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }

  return next;
}

export function removeContinueWatching(
  profileId: string,
  mediaId: string
): ContinueWatchingEntry[] {
  const next = getContinueWatching(profileId).filter(
    (item) => item.mediaId !== mediaId
  );
  try {
    localStorage.setItem(continueKey(profileId), JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  return next;
}

export function getUserAddedVideos(): MediaItem[] {
  try {
    const raw = localStorage.getItem(USER_VIDEOS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((item) => ({ ...item, userAdded: true }));
  } catch {
    return [];
  }
}

export function saveUserAddedVideos(items: MediaItem[]): void {
  try {
    localStorage.setItem(USER_VIDEOS_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage errors
  }
}

export function addUserAddedVideo(item: MediaItem): MediaItem[] {
  const existing = getUserAddedVideos().filter((v) => v.id !== item.id);
  const next = [{ ...item, userAdded: true }, ...existing];
  saveUserAddedVideos(next);
  return next;
}

export function deleteUserAddedVideo(id: string): MediaItem[] {
  const next = getUserAddedVideos().filter((v) => v.id !== id);
  saveUserAddedVideos(next);
  return next;
}

// Quick Upvotes (per-profile voted list + aggregate counts)
export function getUpvoteCounts(): Record<string, number> {
  try {
    const raw = localStorage.getItem(UPVOTE_COUNTS_KEY);
    if (!raw) {
      localStorage.setItem(
        UPVOTE_COUNTS_KEY,
        JSON.stringify(DEFAULT_UPVOTE_COUNTS)
      );
      return { ...DEFAULT_UPVOTE_COUNTS };
    }
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object'
      ? parsed
      : { ...DEFAULT_UPVOTE_COUNTS };
  } catch {
    return { ...DEFAULT_UPVOTE_COUNTS };
  }
}

export function getProfileUpvotedIds(profileId: string): string[] {
  try {
    const raw = localStorage.getItem(userUpvotedKey(profileId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function toggleMediaUpvote(
  profileId: string,
  mediaId: string
): { upvotedIds: string[]; counts: Record<string, number>; added: boolean } {
  const currentIds = getProfileUpvotedIds(profileId);
  const counts = getUpvoteCounts();
  const alreadyVoted = currentIds.includes(mediaId);

  const nextIds = alreadyVoted
    ? currentIds.filter((id) => id !== mediaId)
    : [...currentIds, mediaId];

  const baseCount = counts[mediaId] ?? 0;
  const nextCount = alreadyVoted ? Math.max(0, baseCount - 1) : baseCount + 1;
  const nextCounts = { ...counts, [mediaId]: nextCount };

  try {
    localStorage.setItem(userUpvotedKey(profileId), JSON.stringify(nextIds));
    localStorage.setItem(UPVOTE_COUNTS_KEY, JSON.stringify(nextCounts));
  } catch {
    // Ignore storage errors
  }

  return { upvotedIds: nextIds, counts: nextCounts, added: !alreadyVoted };
}

// Timestamp Moment Bookmarks (per profile + media/episode)
function momentsKey(profileId: string): string {
  return `${MOMENTS_KEY_PREFIX}${profileId}`;
}

export function getAllMomentBookmarks(profileId: string): MomentBookmark[] {
  try {
    const raw = localStorage.getItem(momentsKey(profileId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.sort((a, b) => a.seconds - b.seconds);
  } catch {
    return [];
  }
}

export function getMomentBookmarks(
  profileId: string,
  mediaId: string,
  episodeId?: string
): MomentBookmark[] {
  return getAllMomentBookmarks(profileId).filter(
    (m) =>
      m.mediaId === mediaId &&
      (episodeId ? m.episodeId === episodeId || !m.episodeId : true)
  );
}

export function addMomentBookmark(
  profileId: string,
  payload: Omit<MomentBookmark, 'id' | 'profileId' | 'createdAt'>
): MomentBookmark[] {
  const existing = getAllMomentBookmarks(profileId);
  const newMoment: MomentBookmark = {
    id: `moment_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    profileId,
    mediaId: payload.mediaId,
    episodeId: payload.episodeId,
    seconds: Math.max(0, Math.floor(payload.seconds)),
    note: payload.note.trim() || 'Saved moment',
    createdAt: Date.now(),
  };
  const next = [...existing, newMoment].sort((a, b) => a.seconds - b.seconds);
  try {
    localStorage.setItem(momentsKey(profileId), JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  return next.filter(
    (m) =>
      m.mediaId === payload.mediaId &&
      (payload.episodeId
        ? m.episodeId === payload.episodeId || !m.episodeId
        : true)
  );
}

export function deleteMomentBookmark(
  profileId: string,
  momentId: string,
  mediaId: string,
  episodeId?: string
): MomentBookmark[] {
  const next = getAllMomentBookmarks(profileId).filter(
    (m) => m.id !== momentId
  );
  try {
    localStorage.setItem(momentsKey(profileId), JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  return next.filter(
    (m) =>
      m.mediaId === mediaId &&
      (episodeId ? m.episodeId === episodeId || !m.episodeId : true)
  );
}

// Custom "Hostel Night" Playlist Collections (per active profile)
function collectionsKey(profileId: string): string {
  return `${COLLECTIONS_KEY_PREFIX}${profileId}`;
}

const DEFAULT_COLLECTIONS: UserCollection[] = [
  {
    id: 'exam-ke-baad',
    name: 'Exam Ke Baad',
    mediaIds: ['orbital-drift', 'monsoon-echoes'],
    createdAt: Date.now() - 1000 * 60 * 60 * 24,
    updatedAt: Date.now() - 1000 * 60 * 60 * 24,
  },
  {
    id: 'late-night-comedy',
    name: 'Late Night Comedy',
    mediaIds: ['yt-dzx0-jdone0', 'yt-playlist-plfqmhtwnbte'],
    createdAt: Date.now() - 1000 * 60 * 60 * 12,
    updatedAt: Date.now() - 1000 * 60 * 60 * 12,
  },
];

export function getCollections(profileId: string): UserCollection[] {
  try {
    const raw = localStorage.getItem(collectionsKey(profileId));
    if (!raw) {
      if (profileId === 'main') {
        localStorage.setItem(
          collectionsKey(profileId),
          JSON.stringify(DEFAULT_COLLECTIONS)
        );
        return DEFAULT_COLLECTIONS;
      }
      return [];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  } catch {
    return [];
  }
}

export function saveCollections(
  profileId: string,
  collections: UserCollection[]
): void {
  try {
    localStorage.setItem(collectionsKey(profileId), JSON.stringify(collections));
  } catch {
    // Ignore storage errors
  }
}

export function createCollection(
  profileId: string,
  name: string,
  initialMediaId?: string
): { collections: UserCollection[]; created: UserCollection } {
  const existing = getCollections(profileId);
  const trimmed = name.trim() || 'Hostel Playlist';
  const now = Date.now();
  const created: UserCollection = {
    id: `col_${now.toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    name: trimmed,
    mediaIds: initialMediaId ? [initialMediaId] : [],
    createdAt: now,
    updatedAt: now,
  };
  const next = [created, ...existing];
  saveCollections(profileId, next);
  return { collections: next, created };
}

export function renameCollection(
  profileId: string,
  collectionId: string,
  name: string
): UserCollection[] {
  const trimmed = name.trim();
  if (!trimmed) return getCollections(profileId);
  const next = getCollections(profileId).map((col) =>
    col.id === collectionId
      ? { ...col, name: trimmed, updatedAt: Date.now() }
      : col
  );
  saveCollections(profileId, next);
  return next;
}

export function deleteCollection(
  profileId: string,
  collectionId: string
): UserCollection[] {
  const next = getCollections(profileId).filter(
    (col) => col.id !== collectionId
  );
  saveCollections(profileId, next);
  return next;
}

export function toggleMediaInCollection(
  profileId: string,
  collectionId: string,
  mediaId: string
): UserCollection[] {
  const next = getCollections(profileId).map((col) => {
    if (col.id !== collectionId) return col;
    const exists = col.mediaIds.includes(mediaId);
    return {
      ...col,
      mediaIds: exists
        ? col.mediaIds.filter((id) => id !== mediaId)
        : [mediaId, ...col.mediaIds],
      updatedAt: Date.now(),
    };
  });
  saveCollections(profileId, next);
  return next;
}

// Floating Timestamp Quick Notes (per profile + media/episode)
function notesKey(profileId: string): string {
  return `${NOTES_KEY_PREFIX}${profileId}`;
}

export function getAllQuickNotes(profileId: string): QuickNote[] {
  try {
    const raw = localStorage.getItem(notesKey(profileId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.sort((a, b) => a.seconds - b.seconds);
  } catch {
    return [];
  }
}

export function getQuickNotes(
  profileId: string,
  mediaId: string,
  episodeId?: string
): QuickNote[] {
  return getAllQuickNotes(profileId).filter(
    (n) =>
      n.mediaId === mediaId &&
      (episodeId ? n.episodeId === episodeId || !n.episodeId : true)
  );
}

export function addQuickNote(
  profileId: string,
  payload: Omit<QuickNote, 'id' | 'profileId' | 'createdAt'>
): QuickNote[] {
  const existing = getAllQuickNotes(profileId);
  const created: QuickNote = {
    id: `note_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    profileId,
    mediaId: payload.mediaId,
    episodeId: payload.episodeId,
    seconds: Math.max(0, Math.floor(payload.seconds)),
    text: payload.text.trim(),
    createdAt: Date.now(),
  };
  const next = [...existing, created].sort((a, b) => a.seconds - b.seconds);
  try {
    localStorage.setItem(notesKey(profileId), JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  return next.filter(
    (n) =>
      n.mediaId === payload.mediaId &&
      (payload.episodeId
        ? n.episodeId === payload.episodeId || !n.episodeId
        : true)
  );
}

export function deleteQuickNote(
  profileId: string,
  noteId: string,
  mediaId: string,
  episodeId?: string
): QuickNote[] {
  const next = getAllQuickNotes(profileId).filter((n) => n.id !== noteId);
  try {
    localStorage.setItem(notesKey(profileId), JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  return next.filter(
    (n) =>
      n.mediaId === mediaId &&
      (episodeId ? n.episodeId === episodeId || !n.episodeId : true)
  );
}
