import { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { triggerHaptic } from '../utils/haptics';

interface PWAInstallBannerProps {
  isHidden?: boolean;
}

const DISMISS_KEY = 'campusstream_install_banner_dismissed_v1';

export function PWAInstallBanner({ isHidden = false }: PWAInstallBannerProps) {
  const { isInstallable, isInstalled, install } = usePWAInstall();
  const [dismissed, setDismissed] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(DISMISS_KEY) === '1';
    } catch {
      return false;
    }
  });

  if (isHidden || !isInstallable || isInstalled || dismissed) {
    return null;
  }

  const handleDismiss = () => {
    triggerHaptic(8);
    setDismissed(true);
    try {
      sessionStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // Ignore storage errors
    }
  };

  const handleInstall = async () => {
    triggerHaptic(18);
    await install();
  };

  return (
    <aside
      aria-label="Install CampusStream App"
      className="fixed bottom-16 md:bottom-20 left-3 right-3 md:left-auto md:right-6 md:w-[360px] z-40 rounded-2xl bg-[#0D0D14]/90 backdrop-blur-2xl border border-white/15 px-3.5 py-2.5 shadow-[0_16px_44px_rgba(0,0,0,0.75)] flex items-center justify-between gap-3 animate-view-in"
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <span className="h-9 w-9 rounded-xl bg-[var(--accent-primary)]/20 border border-[var(--accent-primary)]/40 text-[var(--accent-primary)] flex items-center justify-center shrink-0">
          <Smartphone className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <p className="text-xs font-semibold text-white truncate">
            Install CampusStream App
          </p>
          <p className="text-[11px] text-[#9CA3AF] truncate">
            Full-screen offline playback on mobile
          </p>
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={handleInstall}
          className="min-h-[34px] inline-flex items-center gap-1.5 px-3 rounded-lg bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white text-xs font-semibold cursor-pointer shadow-[0_0_16px_var(--accent-glow)]"
        >
          <Download className="h-3.5 w-3.5" />
          <span>Install</span>
        </button>
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Dismiss install banner"
          className="h-8 w-8 rounded-lg hover:bg-white/10 text-zinc-400 hover:text-white flex items-center justify-center cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </aside>
  );
}
