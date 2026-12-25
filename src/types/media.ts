export type MediaType = 'movie' | 'series';
export type VideoType = 'youtube' | 'youtube-playlist' | 'mp4';

export interface Episode {
  id: string;
  episodeNumber: number;
  title: string;
  duration: string;
  durationSeconds?: number;
  skipIntro?: number;
  description: string;
  videoType: VideoType;
  videoSource: string;
}

export interface MediaItem {
  id: string;
  title: string;
  type: MediaType;
  language: string;
  availableLanguages?: string[];
  genre: string;
  genres?: string[];
  year: number;
  rating: string;
  duration: string;
  durationSeconds?: number;
  skipIntro?: number;
  posterUrl: string;
  backdropUrl: string;
  description: string;
  videoType: VideoType;
  videoSource: string;
  cast?: string[];
  director?: string;
  featured?: boolean;
  trending?: boolean;
  classic?: boolean;
  accentTone?: string;
  episodes?: Episode[];
  userAdded?: boolean;
}

export interface EpisodeProgressRecord {
  progressSeconds: number;
  durationSeconds: number;
  progressPercent: number;
  updatedAt: number;
}

export interface ContinueWatchingEntry {
  mediaId: string;
  episodeId?: string;
  episodeNumber?: number;
  episodeTitle?: string;
  progressSeconds: number;
  durationSeconds: number;
  progressPercent: number;
  updatedAt: number;
  episodeProgress?: Record<string, EpisodeProgressRecord>;
}

export type AvatarId = 'crimson' | 'cyber' | 'gold' | 'indigo' | 'emerald';

export interface UserProfile {
  id: string;
  name: string;
  avatarId: AvatarId;
  pin?: string;
}

export type VibeThemeId =
  | 'velvet-midnight'
  | 'obsidian-crimson'
  | 'cyber-aurora';

export type AmbientBackdropId = 'bokeh' | 'nebula' | 'curtain';

export interface UserCollection {
  id: string;
  name: string;
  mediaIds: string[];
  createdAt: number;
  updatedAt: number;
}

export interface MomentBookmark {
  id: string;
  profileId: string;
  mediaId: string;
  episodeId?: string;
  seconds: number;
  note: string;
  createdAt: number;
}

export interface QuickNote {
  id: string;
  profileId: string;
  mediaId: string;
  episodeId?: string;
  seconds: number;
  text: string;
  createdAt: number;
}

export type NavTab =
  | 'home'
  | 'movies'
  | 'series'
  | 'collections'
  | 'search'
  | 'watchlist';
