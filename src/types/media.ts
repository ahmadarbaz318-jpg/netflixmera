export type MediaType = 'movie' | 'series';
export type VideoType = 'youtube' | 'mp4';

export interface Episode {
  id: string;
  episodeNumber: number;
  title: string;
  duration: string;
  durationSeconds?: number;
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
}

export type NavTab = 'home' | 'movies' | 'series' | 'search' | 'watchlist';
