import { useEffect, useRef, useState } from 'react';
import {
  Award,
  Check,
  ChevronDown,
  Cloud,
  Film,
  HardDrive,
  Layers,
  Palette,
  Plus,
  Search,
  Sparkles,
  Tv,
  Users,
  Wifi,
} from 'lucide-react';
import { AMBIENT_BACKDROPS, VIBE_THEMES } from '../services/themeService';
import {
  AmbientBackdropId,
  NavTab,
  UserProfile,
  VibeThemeId,
} from '../types/media';
import { triggerHaptic } from '../utils/haptics';
import { ProfileAvatar } from './ProfileAvatar';
import { PWAInstallButton } from './PWAInstallButton';

interface NavbarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  watchlistCount: number;
  collectionsCount: number;
  isOfflineReady: boolean;
  cloudSyncStatus?: 'cloud' | 'local' | 'syncing';
  onOpenAddVideo: () => void;
  onOpenWrapped: () => void;
  onOpenCommandPalette: () => void;
  activeProfile: UserProfile;
  onOpenProfileGate: () => void;
  vibeTheme: VibeThemeId;
  onChangeVibeTheme: (theme: VibeThemeId) => void;
  ambientBackdrop: AmbientBackdropId;
  onChangeAmbientBackdrop: (backdrop: AmbientBackdropId) => void;
  dynamicBgEnabled: boolean;
  onToggleDynamicBg: () => void;
}

export function Navbar({
  activeTab,
  onSelectTab,
  watchlistCount,
  collectionsCount,
  isOfflineReady,
  cloudSyncStatus = 'local',
  onOpenAddVideo,
  onOpenWrapped,
  onOpenCommandPalette,
  activeProfile,
  onOpenProfileGate,
  vibeTheme,
  onChangeVibeTheme,
  ambientBackdrop,
  onChangeAmbientBackdrop,
  dynamicBgEnabled,
  onToggleDynamicBg,
}: NavbarProps) {
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileContainerRef = useRef<HTMLDivElement>(null);

  const currentVibe =
    VIBE_THEMES.find((t) => t.id === vibeTheme) || VIBE_THEMES[0];

  useEffect(() => {
    if (!profileMenuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (
        profileContainerRef.current &&
        !profileContainerRef.current.contains(e.target as Node)
      ) {
        setProfileMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [profileMenuOpen]);

  return (
    <header className="fixed top-0 left-0 right-0 z-40 h-16 flex items-center justify-between gap-3 px-4 sm:px-6 lg:px-12 bg-[var(--bg-base)]/75 backdrop-blur-xl border-b border-white/10 transition-colors duration-300">
      {/* Left: Brand Wordmark only */}
      <button
        type="button"
        onClick={() => onSelectTab('home')}
        className="font-display text-lg sm:text-xl font-extrabold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] rounded-md px-1"
      >
        Campus<span className="text-[var(--accent-primary)]">Stream</span>
      </button>

      {/* Right: Search + Compact + Add + Profile Avatar Dropdown */}
      <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
        {/* Search Icon / Compact Search Trigger */}
        <button
          type="button"
          onClick={() => {
            triggerHaptic(10);
            onOpenCommandPalette();
          }}
          aria-label="Search titles and commands (Ctrl+K)"
          title="Search (Ctrl+K)"
          className="h-10 min-w-[40px] inline-flex items-center justify-center gap-2 px-2.5 sm:px-3.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] backdrop-blur-xl border border-white/10 text-xs sm:text-sm font-medium text-zinc-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Search className="h-4 w-4 text-[var(--accent-primary)] shrink-0" />
          <span className="hidden sm:inline text-zinc-300">Search</span>
          <kbd className="hidden lg:inline-block px-1.5 py-0.5 rounded bg-white/10 text-[10px] font-mono text-zinc-400">
            Ctrl+K
          </kbd>
        </button>

        {/* Compact + Add Button */}
        <button
          type="button"
          onClick={() => {
            triggerHaptic(12);
            onOpenAddVideo();
          }}
          aria-label="Add YouTube video or playlist"
          className="h-10 inline-flex items-center gap-1.5 px-3 sm:px-4 rounded-lg bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white text-xs sm:text-sm font-semibold shadow-[0_0_20px_var(--accent-glow)] transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          <Plus className="h-4 w-4 shrink-0" />
          <span>Add</span>
        </button>

        {/* Profile Avatar & Clean Hub Dropdown */}
        <div className="relative shrink-0" ref={profileContainerRef}>
          <button
            type="button"
            onClick={() => {
              triggerHaptic(10);
              setProfileMenuOpen((prev) => !prev);
            }}
            aria-expanded={profileMenuOpen}
            aria-label={`Active profile ${activeProfile.name}. Open account and settings menu`}
            className="h-10 inline-flex items-center gap-1.5 pl-1 pr-1.5 sm:pr-2.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] backdrop-blur-xl border border-white/10 text-xs font-medium text-zinc-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ProfileAvatar
              avatarId={activeProfile.avatarId}
              name={activeProfile.name}
              size="sm"
            />
            <ChevronDown className="hidden sm:block h-3.5 w-3.5 text-[#9CA3AF] shrink-0" />
          </button>

          {profileMenuOpen && (
            <div
              role="menu"
              aria-label="Profile, themes, and status menu"
              className="absolute right-0 mt-2 w-72 sm:w-80 max-h-[80vh] overflow-y-auto rounded-2xl bg-[#0B0D16]/95 backdrop-blur-2xl border border-white/15 p-2.5 shadow-[0_24px_60px_rgba(0,0,0,0.85)] z-50 space-y-2.5 animate-view-in"
            >
              {/* Active Profile Summary */}
              <div className="flex items-center justify-between gap-2.5 px-2 py-1.5 border-b border-white/10 pb-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <ProfileAvatar
                    avatarId={activeProfile.avatarId}
                    name={activeProfile.name}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-white truncate">
                      {activeProfile.name}
                    </p>
                    <p className="text-[11px] text-[#9CA3AF] tabular-nums">
                      My List: {watchlistCount} · Collections: {collectionsCount}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setProfileMenuOpen(false);
                    onOpenProfileGate();
                  }}
                  className="px-2.5 py-1 rounded-lg bg-white/[0.08] hover:bg-white/[0.15] text-[11px] font-medium text-white shrink-0 cursor-pointer inline-flex items-center gap-1"
                >
                  <Users className="h-3 w-3" />
                  <span>Switch</span>
                </button>
              </div>

              {/* Status Pills: Cloud Sync + Offline Ready */}
              <div className="grid grid-cols-2 gap-1.5">
                <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/[0.04] border border-white/[0.06] text-[11px] text-zinc-200">
                  {cloudSyncStatus === 'local' ? (
                    <HardDrive className="h-3.5 w-3.5 text-zinc-400 shrink-0" />
                  ) : (
                    <Cloud
                      className={`h-3.5 w-3.5 shrink-0 ${
                        cloudSyncStatus === 'syncing'
                          ? 'text-amber-400 animate-pulse'
                          : 'text-emerald-400'
                      }`}
                    />
                  )}
                  <span className="truncate">
                    {cloudSyncStatus === 'syncing'
                      ? 'Syncing...'
                      : cloudSyncStatus === 'cloud'
                        ? 'Cloud Synced'
                        : 'Local Sync'}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/[0.04] border border-white/[0.06] text-[11px] text-zinc-200">
                  <Wifi
                    className={`h-3.5 w-3.5 shrink-0 ${
                      isOfflineReady ? 'text-emerald-400' : 'text-zinc-400'
                    }`}
                  />
                  <span className="truncate">
                    {isOfflineReady ? 'Offline Ready' : 'PWA Active'}
                  </span>
                </div>
              </div>

              {/* My Wrapped & Library Views */}
              <div className="space-y-0.5 pt-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setProfileMenuOpen(false);
                    onOpenWrapped();
                  }}
                  className="w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-xl text-xs font-medium text-zinc-100 hover:bg-white/10 cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Award className="h-4 w-4 text-[var(--accent-primary)]" />
                    <span>My Wrapped</span>
                  </span>
                  <span className="text-[10px] text-[#9CA3AF]">Stats</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setProfileMenuOpen(false);
                    onSelectTab('movies');
                  }}
                  className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-medium cursor-pointer ${
                    activeTab === 'movies'
                      ? 'bg-white/10 text-white'
                      : 'text-zinc-200 hover:bg-white/10'
                  }`}
                >
                  <Film className="h-4 w-4 text-[var(--accent-primary)]" />
                  <span>Movies</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setProfileMenuOpen(false);
                    onSelectTab('series');
                  }}
                  className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-medium cursor-pointer ${
                    activeTab === 'series'
                      ? 'bg-white/10 text-white'
                      : 'text-zinc-200 hover:bg-white/10'
                  }`}
                >
                  <Tv className="h-4 w-4 text-[var(--accent-primary)]" />
                  <span>Web Series</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setProfileMenuOpen(false);
                    onSelectTab('collections');
                  }}
                  className={`w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-xl text-xs font-medium cursor-pointer ${
                    activeTab === 'collections'
                      ? 'bg-white/10 text-white'
                      : 'text-zinc-200 hover:bg-white/10'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Layers className="h-4 w-4 text-[var(--accent-primary)]" />
                    <span>Hostel Collections</span>
                  </span>
                  {collectionsCount > 0 && (
                    <span className="text-[11px] font-mono text-[#9CA3AF] tabular-nums">
                      {collectionsCount}
                    </span>
                  )}
                </button>
              </div>

              {/* Theme / Vibe Switcher */}
              <div className="pt-2 border-t border-white/10 space-y-1">
                <div className="px-2 py-0.5 text-[11px] font-semibold text-[#9CA3AF] flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5">
                    <Palette className="h-3 w-3 text-[var(--accent-primary)]" />
                    <span>Theme / Vibe</span>
                  </span>
                  <span className="text-[10px] font-normal text-zinc-400">
                    {currentVibe.label}
                  </span>
                </div>

                {VIBE_THEMES.map((theme) => {
                  const selected = theme.id === vibeTheme;
                  return (
                    <button
                      key={theme.id}
                      type="button"
                      role="menuitemradio"
                      aria-checked={selected}
                      onClick={() => {
                        triggerHaptic(12);
                        onChangeVibeTheme(theme.id);
                      }}
                      className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl text-left transition-colors cursor-pointer ${
                        selected
                          ? 'bg-white/10 text-white'
                          : 'text-zinc-300 hover:bg-white/[0.06] hover:text-white'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="h-3.5 w-3.5 rounded-full shrink-0 ring-1 ring-white/25"
                          style={{
                            background: `linear-gradient(135deg, ${theme.swatch}, ${theme.secondarySwatch})`,
                          }}
                        />
                        <span className="text-xs font-medium truncate">
                          {theme.label}
                        </span>
                      </div>
                      {selected && (
                        <Check className="h-3.5 w-3.5 text-[var(--accent-primary)] shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Dynamic Background Toggle + Ambient Backdrop */}
              <div className="pt-2 border-t border-white/10 space-y-2">
                <div className="flex items-center justify-between gap-2 px-2 py-1 rounded-xl bg-white/[0.03] border border-white/[0.06]">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-xs font-medium text-white">
                      <Sparkles className="h-3.5 w-3.5 text-[var(--accent-secondary)] shrink-0" />
                      <span>Dynamic Background</span>
                    </div>
                    <p className="text-[10px] text-[#9CA3AF] truncate pl-5">
                      {dynamicBgEnabled
                        ? 'Poster glow & ambient orbs ON'
                        : 'Solid dark theme active'}
                    </p>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={dynamicBgEnabled}
                    aria-label="Toggle Dynamic Background"
                    onClick={() => {
                      triggerHaptic(12);
                      onToggleDynamicBg();
                    }}
                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                      dynamicBgEnabled
                        ? 'bg-[var(--accent-primary)] border-[var(--accent-primary)] shadow-[0_0_12px_var(--accent-glow)]'
                        : 'bg-white/10 border-white/15'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform duration-200 ${
                        dynamicBgEnabled ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                {dynamicBgEnabled && (
                  <div className="space-y-1">
                    <div className="px-2 py-0.5 text-[11px] font-semibold text-[#9CA3AF]">
                      Ambient Backdrop
                    </div>
                    <div className="grid grid-cols-2 gap-1">
                      {AMBIENT_BACKDROPS.map((bg) => {
                        const selected = bg.id === ambientBackdrop;
                        return (
                          <button
                            key={bg.id}
                            type="button"
                            role="menuitemradio"
                            aria-checked={selected}
                            onClick={() => onChangeAmbientBackdrop(bg.id)}
                            className={`px-2 py-1.5 rounded-lg text-[11px] font-medium truncate text-left transition-colors cursor-pointer border ${
                              selected
                                ? 'bg-[var(--accent-primary)]/20 border-[var(--accent-primary)]/45 text-white'
                                : 'bg-white/[0.03] border-white/[0.06] text-zinc-300 hover:text-white'
                            }`}
                          >
                            {bg.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* PWA Install Trigger if supported */}
              <div className="pt-1 flex justify-end">
                <PWAInstallButton variant="compact" />
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
