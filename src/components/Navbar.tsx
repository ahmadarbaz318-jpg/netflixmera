import { Bookmark, Film, Home, Search, Tv } from 'lucide-react';
import { NavTab } from '../types/media';
import { PWAInstallButton } from './PWAInstallButton';

interface NavbarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  watchlistCount: number;
}

const DESKTOP_LINKS: { id: NavTab; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'movies', label: 'Movies' },
  { id: 'series', label: 'Web Series' },
  { id: 'watchlist', label: 'My List' },
];

const MOBILE_TABS: { id: NavTab; label: string; icon: typeof Home }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'movies', label: 'Movies', icon: Film },
  { id: 'series', label: 'Series', icon: Tv },
  { id: 'search', label: 'Search', icon: Search },
  { id: 'watchlist', label: 'My List', icon: Bookmark },
];

export function Navbar({ activeTab, onSelectTab, watchlistCount }: NavbarProps) {
  return (
    <>
      {/* Desktop Top Bar: 3-zone contract */}
      <header className="hidden md:flex fixed top-0 left-0 right-0 z-40 h-16 items-center justify-between gap-8 px-6 lg:px-12 bg-[#0A0A0C]/80 backdrop-blur-md border-b border-white/[0.06]">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={() => onSelectTab('home')}
          className="font-display text-xl font-extrabold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914] rounded-md px-1"
        >
          Campus<span className="text-[#E50914]">Stream</span>
        </button>

        {/* Zone 2: Single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="flex items-center gap-7 text-sm font-medium"
        >
          {DESKTOP_LINKS.map((link) => {
            const isActive = activeTab === link.id;
            return (
              <button
                key={link.id}
                type="button"
                onClick={() => onSelectTab(link.id)}
                className={`relative py-2 whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914] rounded-sm ${
                  isActive
                    ? 'text-white font-semibold'
                    : 'text-[#9CA3AF] hover:text-white'
                }`}
              >
                <span>{link.label}</span>
                {link.id === 'watchlist' && watchlistCount > 0 && (
                  <span className="ml-1.5 text-xs font-mono tabular-nums text-[#9CA3AF]">
                    ({watchlistCount})
                  </span>
                )}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#E50914] rounded-full"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary search action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() => onSelectTab('search')}
            className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914] ${
              activeTab === 'search'
                ? 'bg-[#E50914] border-[#E50914] text-white shadow-[0_0_20px_rgba(229,9,20,0.35)]'
                : 'bg-[#141418] border-white/10 text-zinc-200 hover:border-white/25 hover:text-white'
            }`}
          >
            <Search className="h-4 w-4" />
            <span>Search</span>
          </button>
        </div>
      </header>

      {/* Mobile Top Brand Strip (scrolls naturally so sticky height stays <= 15%) */}
      <div className="flex md:hidden items-center justify-between px-4 h-13 bg-[#0A0A0C] border-b border-white/[0.06]">
        <button
          type="button"
          onClick={() => onSelectTab('home')}
          className="font-display text-lg font-extrabold tracking-tight text-white whitespace-nowrap shrink-0"
        >
          Campus<span className="text-[#E50914]">Stream</span>
        </button>
        <div className="flex items-center gap-1.5">
          <PWAInstallButton variant="compact" />
          <button
            type="button"
            onClick={() => onSelectTab('search')}
            aria-label="Search titles"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center text-zinc-300 hover:text-white"
          >
            <Search className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Mobile Fixed Bottom Navigation Bar (compact 56px = ~8% viewport height) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-14 bg-[#0A0A0C]/90 backdrop-blur-md border-t border-white/[0.08] grid grid-cols-5 items-center"
      >
        {MOBILE_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors duration-150 ${
                isActive ? 'text-[#E50914]' : 'text-[#9CA3AF]'
              }`}
            >
              <Icon className="h-5 w-5" strokeWidth={isActive ? 2.25 : 1.75} />
              <span className="text-[10px] font-medium tracking-tight whitespace-nowrap">
                {tab.label}
              </span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
