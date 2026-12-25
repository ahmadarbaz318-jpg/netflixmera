import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  ContinueWatchingEntry,
  MediaItem,
  MomentBookmark,
  UserCollection,
} from '../types/media';

export interface CloudUserLibraryPayload {
  profileId: string;
  watchlist: string[];
  continueWatching: ContinueWatchingEntry[];
  collections: UserCollection[];
  moments: MomentBookmark[];
}

export async function fetchCloudMovies(): Promise<MediaItem[] | null> {
  if (!isSupabaseConfigured || !supabase) return null;
  try {
    const { data, error } = await supabase
      .from('movies')
      .select('id, data')
      .order('created_at', { ascending: false })
      .limit(100);

    if (error || !Array.isArray(data)) return null;
    return data
      .map((row) => row.data as MediaItem)
      .filter((item) => item && typeof item.id === 'string')
      .map((item) => ({ ...item, userAdded: true }));
  } catch {
    return null;
  }
}

export async function upsertCloudMovie(item: MediaItem): Promise<boolean> {
  if (!isSupabaseConfigured || !supabase) return false;
  try {
    const { error } = await supabase.from('movies').upsert(
      {
        id: item.id,
        title: item.title,
        data: { ...item, userAdded: true },
      },
      { onConflict: 'id' }
    );
    return !error;
  } catch {
    return false;
  }
}

export async function deleteCloudMovie(id: string): Promise<boolean> {
  if (!isSupabaseConfigured || !supabase) return false;
  try {
    const { error } = await supabase.from('movies').delete().eq('id', id);
    return !error;
  } catch {
    return false;
  }
}

export async function fetchCloudUserLibrary(
  profileId: string
): Promise<CloudUserLibraryPayload | null> {
  if (!isSupabaseConfigured || !supabase) return null;
  try {
    const { data, error } = await supabase
      .from('user_library')
      .select('profile_id, watchlist, continue_watching, collections, moments')
      .eq('profile_id', profileId)
      .maybeSingle();

    if (error || !data) return null;
    return {
      profileId: data.profile_id,
      watchlist: Array.isArray(data.watchlist) ? data.watchlist : [],
      continueWatching: Array.isArray(data.continue_watching)
        ? data.continue_watching
        : [],
      collections: Array.isArray(data.collections) ? data.collections : [],
      moments: Array.isArray(data.moments) ? data.moments : [],
    };
  } catch {
    return null;
  }
}

export async function syncCloudUserLibrary(
  payload: CloudUserLibraryPayload
): Promise<boolean> {
  if (!isSupabaseConfigured || !supabase) return false;
  try {
    const { error } = await supabase.from('user_library').upsert(
      {
        profile_id: payload.profileId,
        watchlist: payload.watchlist,
        continue_watching: payload.continueWatching,
        collections: payload.collections,
        moments: payload.moments,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'profile_id' }
    );
    return !error;
  } catch {
    return false;
  }
}

export async function fetchCloudUpvotes(): Promise<Record<string, number> | null> {
  if (!isSupabaseConfigured || !supabase) return null;
  try {
    const { data, error } = await supabase
      .from('upvotes')
      .select('media_id, count');
    if (error || !Array.isArray(data)) return null;
    const map: Record<string, number> = {};
    data.forEach((row) => {
      if (typeof row.media_id === 'string' && typeof row.count === 'number') {
        map[row.media_id] = row.count;
      }
    });
    return map;
  } catch {
    return null;
  }
}

export async function syncCloudUpvote(
  mediaId: string,
  count: number
): Promise<boolean> {
  if (!isSupabaseConfigured || !supabase) return false;
  try {
    const { error } = await supabase.from('upvotes').upsert(
      {
        media_id: mediaId,
        count: Math.max(0, Math.floor(count)),
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'media_id' }
    );
    return !error;
  } catch {
    return false;
  }
}
