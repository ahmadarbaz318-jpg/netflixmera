import { MediaItem } from '../types/media';

export type TimeSlotId = 'morning' | 'afternoon' | 'evening' | 'late-night';

export interface TimeSlotInfo {
  id: TimeSlotId;
  badge: string;
  greeting: string;
  rowTitle: string;
  subtitle: string;
  suggestDimmer: boolean;
}

export function getTimeSlotInfo(date: Date = new Date()): TimeSlotInfo {
  const hour = date.getHours();

  if (hour >= 6 && hour < 12) {
    return {
      id: 'morning',
      badge: '6 AM – 11 AM',
      greeting: 'Good Morning',
      rowTitle: 'Fresh Start Picks',
      subtitle: 'Light docs, campus stories & energizing shorts to begin the day',
      suggestDimmer: false,
    };
  }

  if (hour >= 12 && hour < 18) {
    return {
      id: 'afternoon',
      badge: '12 PM – 5 PM',
      greeting: 'Good Afternoon',
      rowTitle: 'Quick Breaks & Trending',
      subtitle: 'Comedy bursts, playlists & quick picks between lectures',
      suggestDimmer: false,
    };
  }

  if (hour >= 18 && hour < 23) {
    return {
      id: 'evening',
      badge: 'Hostel Hours · 6 PM – 10 PM',
      greeting: 'Prime Time Evening',
      rowTitle: 'Prime Time Binge',
      subtitle: 'Featured web series & full cinema picks for tonight',
      suggestDimmer: false,
    };
  }

  return {
    id: 'late-night',
    badge: 'Late Night · 11 PM – 5 AM',
    greeting: 'Late Night Dim Mode',
    rowTitle: 'Midnight Chill & Ambient',
    subtitle: 'Soothing scenic drives, lo-fi playlists & late-night cinema (player dimmer ready)',
    suggestDimmer: true,
  };
}

export function selectTimeSlotMedia(
  catalog: MediaItem[],
  slotId: TimeSlotId
): MediaItem[] {
  if (catalog.length === 0) return [];

  const matched = catalog.filter((item) => {
    const genres = [item.genre, ...(item.genres || [])];
    if (slotId === 'morning') {
      return (
        genres.includes('Documentary') ||
        genres.includes('Drama') ||
        genres.includes('Music')
      );
    }
    if (slotId === 'afternoon') {
      return (
        genres.includes('Comedy') ||
        item.trending === true ||
        item.videoType === 'youtube-playlist'
      );
    }
    if (slotId === 'evening') {
      return item.type === 'series' || item.featured === true || genres.includes('Thriller');
    }
    // late-night
    return (
      genres.includes('Documentary') ||
      genres.includes('Sci-Fi') ||
      genres.includes('Music') ||
      item.videoType === 'youtube-playlist'
    );
  });

  return (matched.length >= 4 ? matched : catalog).slice(0, 10);
}
