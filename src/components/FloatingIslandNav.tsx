import { Bookmark, Columns2, Compass, Dices, Home } from 'lucide-react';
import { NavTab } from '../types/media';
import { triggerHaptic } from '../utils/haptics';

interface FloatingIslandNavProps {
  activeTab: NavTab;
  isHidden: boolean;
  watchlistCount: number;
  onSelectTab: (tab: NavTab) => void;
  onJumpVibeCheck: () => void;
  onOpenRoulette: () => void;
  onOpenSplitView: () => void;
}

export function FloatingIslandNav({
  activeTab,
  isHidden,
  watchlistCount,
  onSelectTab,
  onJumpVibeCheck,
  onOpenRoulette,
  onOpenSplitView,
}: FloatingIslandNavProps) {
  return (
    <div
      className={`fixed bottom-3 sm:bottom-4 left-1/2 -translate-x-1/2 z-40 max-w-[calc(100vw-20px)] transition-all duration-300 ease-out ${
        isHidden
          ? 'translate-y-24 opacity-0 pointer-events-none scale-95'
          : 'translate-y-0 opacity-100 scale-100'
      }`}
    >
      <nav
        aria-label="Floating bottom navigation dock"
        className="grid grid-cols-5 items-center gap-1 px-1.5 sm:px-2 py-1.5 rounded-2xl sm:rounded-full bg-[#0B0D16]/85 backdrop-blur-2xl border border-white/15 shadow-[0_18px_48px_rgba(0,0,0,0.82)]"
      >
        <button
          type="button"
          onClick={() => {
            triggerHaptic(10);
            onSelectTab('home');
          }}
          title="Home"
          aria-label="Home"
          className={`min-h-[46px] min-w-[58px] sm:min-w-[72px] px-2 sm:px-3 py-1 rounded-xl sm:rounded-full flex flex-col items-center justify-center gap-1 transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0 ${
            activeTab === 'home'
              ? 'bg-[var(--accent-primary)] text-white shadow-[0_0_16px_var(--accent-glow)]'
              : 'text-zinc-300 hover:text-white hover:bg-white/[0.08]'
          }`}
        >
          <Home className="h-4 w-4 shrink-0" />
          <span className="text-[10px] font-medium leading-none whitespace-nowrap">
            Home
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            triggerHaptic(10);
            onJumpVibeCheck();
          }}
          title="Vibe Check"
          aria-label="Vibe Check"
          className="min-h-[46px] min-w-[58px] sm:min-w-[72px] px-2 sm:px-3 py-1 rounded-xl sm:rounded-full flex flex-col items-center justify-center gap-1 text-zinc-300 hover:text-white hover:bg-white/[0.08] transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0"
        >
          <Compass className="h-4 w-4 shrink-0 text-[var(--accent-secondary)]" />
          <span className="text-[10px] font-medium leading-none whitespace-nowrap">
            Vibe
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            triggerHaptic(10);
            onSelectTab('watchlist');
          }}
          title="My List"
          aria-label="My List"
          className={`relative min-h-[46px] min-w-[58px] sm:min-w-[72px] px-2 sm:px-3 py-1 rounded-xl sm:rounded-full flex flex-col items-center justify-center gap-1 transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0 ${
            activeTab === 'watchlist'
              ? 'bg-[var(--accent-primary)] text-white shadow-[0_0_16px_var(--accent-glow)]'
              : 'text-zinc-300 hover:text-white hover:bg-white/[0.08]'
          }`}
        >
          <div className="relative">
            <Bookmark className="h-4 w-4 shrink-0" />
            {watchlistCount > 0 && (
              <span
                className={`absolute -top-1.5 -right-2.5 min-w-[14px] h-[14px] px-1 rounded-full text-[9px] font-mono font-bold leading-none flex items-center justify-center tabular-nums ${
                  activeTab === 'watchlist'
                    ? 'bg-white text-[var(--accent-primary)]'
                    : 'bg-[var(--accent-primary)] text-white'
                }`}
              >
                {watchlistCount > 99 ? '99+' : watchlistCount}
              </span>
            )}
          </div>
          <span className="text-[10px] font-medium leading-none whitespace-nowrap">
            My List
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            triggerHaptic(12);
            onOpenSplitView();
          }}
          title="Dual Stream Split View"
          aria-label="Dual Stream Split View"
          className="min-h-[46px] min-w-[58px] sm:min-w-[72px] px-2 sm:px-3 py-1 rounded-xl sm:rounded-full flex flex-col items-center justify-center gap-1 text-zinc-300 hover:text-white hover:bg-white/[0.08] transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0"
        >
          <Columns2 className="h-4 w-4 shrink-0 text-[var(--accent-primary)]" />
          <span className="text-[10px] font-medium leading-none whitespace-nowrap">
            Split
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            triggerHaptic(15);
            onOpenRoulette();
          }}
          title="Surprise Me! Spin & Watch"
          aria-label="Spin and Surprise"
          className="min-h-[46px] min-w-[58px] sm:min-w-[72px] px-2 sm:px-3 py-1 rounded-xl sm:rounded-full flex flex-col items-center justify-center gap-1 text-zinc-200 hover:text-white hover:bg-white/[0.08] transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0"
        >
          <Dices className="h-4 w-4 shrink-0 text-[var(--accent-primary)]" />
          <span className="text-[10px] font-medium leading-none whitespace-nowrap">
            Spin
          </span>
        </button>
      </nav>
    </div>
  );
}
