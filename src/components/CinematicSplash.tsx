import { useEffect, useState } from 'react';

const INTRO_SEEN_KEY = 'campusstream_intro_seen_v1';

export function CinematicSplash() {
  const [visible, setVisible] = useState<boolean>(() => {
    try {
      return !sessionStorage.getItem(INTRO_SEEN_KEY);
    } catch {
      return false;
    }
  });
  const [fading, setFading] = useState(false);

  const dismiss = () => {
    try {
      sessionStorage.setItem(INTRO_SEEN_KEY, '1');
    } catch {
      // Ignore storage failures
    }
    setFading(true);
    window.setTimeout(() => setVisible(false), 320);
  };

  useEffect(() => {
    if (!visible) return;
    const timer = window.setTimeout(() => {
      dismiss();
    }, 950);
    return () => window.clearTimeout(timer);
  }, [visible]);

  if (!visible) return null;

  return (
    <div
      role="status"
      aria-label="CampusStream intro"
      onClick={dismiss}
      className={`fixed inset-0 z-[70] flex items-center justify-center bg-[#050508]/96 backdrop-blur-2xl transition-opacity duration-300 ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Center ambient aura */}
      <div
        aria-hidden="true"
        className="absolute w-96 h-96 rounded-full blur-[110px] opacity-60"
        style={{
          background:
            'radial-gradient(circle, var(--accent-glow) 0%, transparent 70%)',
        }}
      />

      <div className="relative z-10 text-center px-6 animate-splash-logo select-none">
        <div className="font-display text-3xl sm:text-5xl font-extrabold tracking-[0.14em] text-white drop-shadow-[0_0_28px_var(--accent-glow)]">
          CAMPUS<span className="text-[var(--accent-primary)]">STREAM</span>
        </div>
      </div>

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          dismiss();
        }}
        className="absolute bottom-8 right-8 px-3.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-medium text-zinc-200 transition-colors cursor-pointer"
      >
        Skip
      </button>
    </div>
  );
}
