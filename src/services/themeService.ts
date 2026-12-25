import { AmbientBackdropId, VibeThemeId } from '../types/media';

const VIBE_STORAGE_KEY = 'campusstream_vibe_theme';
const BACKDROP_STORAGE_KEY = 'campusstream_ambient_backdrop';
const DYNAMIC_BG_STORAGE_KEY = 'campusstream_dynamic_bg_enabled';

export interface VibeThemeOption {
  id: VibeThemeId;
  label: string;
  subtitle: string;
  baseColor: string;
  swatch: string;
  secondarySwatch: string;
  description: string;
}

export interface AmbientBackdropOption {
  id: AmbientBackdropId;
  label: string;
  description: string;
}

export const VIBE_THEMES: VibeThemeOption[] = [
  {
    id: 'velvet-midnight',
    label: 'Velvet Midnight',
    subtitle: 'Apple TV+ Style',
    baseColor: '#07080F',
    swatch: '#6366F1',
    secondarySwatch: '#F59E0B',
    description: 'Indigo accent & warm cinema gold',
  },
  {
    id: 'obsidian-crimson',
    label: 'Obsidian Crimson',
    subtitle: 'Netflix Pro',
    baseColor: '#09090B',
    swatch: '#9F1239',
    secondarySwatch: '#FB7185',
    description: 'Deep wine & soft rose glow',
  },
  {
    id: 'cyber-aurora',
    label: 'Cyber Aurora',
    subtitle: 'Hostel Night',
    baseColor: '#05070A',
    swatch: '#14B8A6',
    secondarySwatch: '#A855F7',
    description: 'Neon teal & electric violet',
  },
];

export const AMBIENT_BACKDROPS: AmbientBackdropOption[] = [
  {
    id: 'bokeh',
    label: 'Rainy Night City Bokeh',
    description: 'Soft blurred neon light orbs',
  },
  {
    id: 'nebula',
    label: 'Starry Cosmic Nebula',
    description: 'Deep space twinkling starfield',
  },
  {
    id: 'curtain',
    label: 'Warm Cinema Curtain',
    description: 'Minimalist theatre amber-red glow',
  },
];

function migrateLegacyTheme(saved: string | null): VibeThemeId | null {
  if (!saved) return null;
  if (
    saved === 'velvet-midnight' ||
    saved === 'obsidian-crimson' ||
    saved === 'cyber-aurora'
  ) {
    return saved;
  }
  if (saved === 'midnight-red') return 'obsidian-crimson';
  if (saved === 'cyberpunk-neon') return 'cyber-aurora';
  if (saved === 'cinema-gold' || saved === 'rainy-lofi') return 'velvet-midnight';
  return null;
}

export function getSavedVibeTheme(): VibeThemeId {
  try {
    const raw = localStorage.getItem(VIBE_STORAGE_KEY);
    const migrated = migrateLegacyTheme(raw);
    if (migrated) return migrated;
  } catch {
    // Ignore storage read errors
  }
  return 'velvet-midnight';
}

export function applyVibeTheme(themeId: VibeThemeId): void {
  document.documentElement.setAttribute('data-vibe', themeId);
  try {
    localStorage.setItem(VIBE_STORAGE_KEY, themeId);
  } catch {
    // Ignore storage write errors
  }
}

export function getSavedAmbientBackdrop(): AmbientBackdropId {
  try {
    const saved = localStorage.getItem(
      BACKDROP_STORAGE_KEY
    ) as AmbientBackdropId | null;
    if (saved && AMBIENT_BACKDROPS.some((b) => b.id === saved)) {
      return saved;
    }
  } catch {
    // Ignore storage read errors
  }
  return 'bokeh';
}

export function applyAmbientBackdrop(backdropId: AmbientBackdropId): void {
  document.documentElement.setAttribute('data-backdrop', backdropId);
  try {
    localStorage.setItem(BACKDROP_STORAGE_KEY, backdropId);
  } catch {
    // Ignore storage write errors
  }
}

export function getSavedDynamicBackground(): boolean {
  try {
    const saved = localStorage.getItem(DYNAMIC_BG_STORAGE_KEY);
    if (saved === 'false') return false;
  } catch {
    // Ignore storage read errors
  }
  return true;
}

export function saveDynamicBackground(enabled: boolean): void {
  try {
    localStorage.setItem(DYNAMIC_BG_STORAGE_KEY, enabled ? 'true' : 'false');
  } catch {
    // Ignore storage write errors
  }
}

