import { useCallback, useEffect, useRef, useState } from 'react';
import { AmbientBackdropId } from '../types/media';

interface LivingBackgroundProps {
  activePosterUrl: string | null;
  fallbackPosterUrl?: string | null;
  ambientBackdrop: AmbientBackdropId;
  dynamicBgEnabled?: boolean;
}

const DEFAULT_FALLBACK_POSTER = '/posters/backdrop_campus.svg';

const NEBULA_STARS = [
  { x: 8, y: 12, r: 1.4, delay: '0s' },
  { x: 18, y: 26, r: 1.0, delay: '1.2s' },
  { x: 27, y: 9, r: 1.6, delay: '2.4s' },
  { x: 35, y: 38, r: 1.1, delay: '0.6s' },
  { x: 44, y: 18, r: 1.5, delay: '3.1s' },
  { x: 52, y: 7, r: 1.2, delay: '1.8s' },
  { x: 61, y: 29, r: 1.7, delay: '0.9s' },
  { x: 69, y: 14, r: 1.1, delay: '2.7s' },
  { x: 78, y: 41, r: 1.5, delay: '1.5s' },
  { x: 86, y: 19, r: 1.2, delay: '3.6s' },
  { x: 93, y: 33, r: 1.6, delay: '0.4s' },
  { x: 14, y: 58, r: 1.3, delay: '2.1s' },
  { x: 29, y: 71, r: 1.1, delay: '3.3s' },
  { x: 48, y: 63, r: 1.5, delay: '1.1s' },
  { x: 64, y: 78, r: 1.2, delay: '2.9s' },
  { x: 81, y: 67, r: 1.6, delay: '0.7s' },
  { x: 91, y: 84, r: 1.2, delay: '2.2s' },
];

export function LivingBackground({
  activePosterUrl,
  fallbackPosterUrl = null,
  ambientBackdrop,
  dynamicBgEnabled = true,
}: LivingBackgroundProps) {
  const [displayedUrl, setDisplayedUrl] = useState<string | null>(null);
  const [fallbackStep, setFallbackStep] = useState<0 | 1 | 2 | 3>(0);
  const [isVisible, setIsVisible] = useState(false);
  const spotlightRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!dynamicBgEnabled) {
      setIsVisible(false);
      setDisplayedUrl(null);
      setFallbackStep(0);
      return;
    }

    if (activePosterUrl) {
      setDisplayedUrl(activePosterUrl);
      setFallbackStep(0);
      const id = window.requestAnimationFrame(() => setIsVisible(true));
      return () => window.cancelAnimationFrame(id);
    }

    setIsVisible(false);
    const timeout = window.setTimeout(() => {
      setDisplayedUrl(null);
      setFallbackStep(0);
    }, 450);
    return () => window.clearTimeout(timeout);
  }, [activePosterUrl, dynamicBgEnabled]);

  const handlePosterError = useCallback(() => {
    if (!displayedUrl) return;
    if (fallbackStep === 0 && displayedUrl.includes('maxresdefault.jpg')) {
      setFallbackStep(1);
      setDisplayedUrl(displayedUrl.replace('maxresdefault.jpg', 'hqdefault.jpg'));
      return;
    }
    if (
      fallbackStep < 2 &&
      fallbackPosterUrl &&
      displayedUrl !== fallbackPosterUrl
    ) {
      const normalized = fallbackPosterUrl.includes('maxresdefault.jpg')
        ? fallbackPosterUrl.replace('maxresdefault.jpg', 'hqdefault.jpg')
        : fallbackPosterUrl;
      if (normalized !== displayedUrl) {
        setFallbackStep(2);
        setDisplayedUrl(normalized);
        return;
      }
    }
    if (fallbackStep < 3 && displayedUrl !== DEFAULT_FALLBACK_POSTER) {
      setFallbackStep(3);
      setDisplayedUrl(DEFAULT_FALLBACK_POSTER);
      return;
    }
    setDisplayedUrl(null);
  }, [displayedUrl, fallbackStep, fallbackPosterUrl]);

  // Interactive Spotlight Cursor Glow (Desktop pointer-fine only, 60fps via CSS vars + rAF)
  useEffect(() => {
    if (!dynamicBgEnabled || typeof window === 'undefined') return;
    const isDesktopPointer =
      window.matchMedia('(hover: hover) and (pointer: fine)').matches &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!isDesktopPointer) return;

    let rafId: number | null = null;
    let latestX = window.innerWidth * 0.5;
    let latestY = window.innerHeight * 0.35;

    const commitPosition = () => {
      rafId = null;
      const el = spotlightRef.current;
      if (!el) return;
      el.style.setProperty('--spot-x', `${latestX}px`);
      el.style.setProperty('--spot-y', `${latestY}px`);
      el.style.opacity = '1';
    };

    const onPointerMove = (e: PointerEvent) => {
      latestX = e.clientX;
      latestY = e.clientY;
      if (rafId === null) {
        rafId = window.requestAnimationFrame(commitPosition);
      }
    };

    const onPointerLeave = () => {
      if (spotlightRef.current) {
        spotlightRef.current.style.opacity = '0';
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('mouseleave', onPointerLeave);
    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('mouseleave', onPointerLeave);
    };
  }, [dynamicBgEnabled]);

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden bg-[var(--bg-base)] transition-colors duration-300"
    >
      {/* Layer 1: Themed Ambient Backdrop (disabled when Dynamic Background is OFF) */}
      {dynamicBgEnabled && ambientBackdrop === 'bokeh' && (
        <div className="absolute inset-0">
          <div
            className="absolute -top-[18%] -left-[12%] w-[58vw] h-[58vw] max-w-[780px] max-h-[780px] rounded-full blur-[130px] opacity-40 animate-aurora-1"
            style={{
              background:
                'radial-gradient(circle, var(--ambient-a) 0%, rgba(15, 23, 42, 0) 70%)',
            }}
          />
          <div
            className="absolute top-[16%] -right-[14%] w-[52vw] h-[52vw] max-w-[700px] max-h-[700px] rounded-full blur-[140px] opacity-35 animate-aurora-2"
            style={{
              background:
                'radial-gradient(circle, var(--ambient-b) 0%, rgba(15, 23, 42, 0) 72%)',
            }}
          />
          <div
            className="absolute -bottom-[20%] left-[22%] w-[46vw] h-[46vw] max-w-[620px] max-h-[620px] rounded-full blur-[130px] opacity-25 animate-aurora-3"
            style={{
              background:
                'radial-gradient(circle, var(--accent-secondary) 0%, transparent 72%)',
            }}
          />
          <div
            className="absolute top-[24%] left-[18%] h-28 w-28 rounded-full blur-2xl opacity-20 animate-aurora-2"
            style={{ backgroundColor: 'var(--accent-primary)' }}
          />
          <div
            className="absolute top-[62%] right-[22%] h-36 w-36 rounded-full blur-3xl opacity-15 animate-aurora-1"
            style={{ backgroundColor: 'var(--accent-secondary)' }}
          />
        </div>
      )}

      {dynamicBgEnabled && ambientBackdrop === 'nebula' && (
        <div className="absolute inset-0">
          <div
            className="absolute -top-[15%] right-[10%] w-[62vw] h-[62vw] max-w-[820px] max-h-[820px] rounded-full blur-[150px] opacity-35 animate-aurora-1"
            style={{
              background:
                'radial-gradient(circle, var(--ambient-a) 0%, rgba(88, 28, 135, 0.25) 45%, transparent 72%)',
            }}
          />
          <div
            className="absolute bottom-[-18%] -left-[10%] w-[56vw] h-[56vw] max-w-[760px] max-h-[760px] rounded-full blur-[145px] opacity-30 animate-aurora-2"
            style={{
              background:
                'radial-gradient(circle, var(--ambient-b) 0%, rgba(30, 64, 175, 0.22) 50%, transparent 72%)',
            }}
          />
          <svg
            className="absolute inset-0 h-full w-full opacity-75 animate-star-twinkle"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
          >
            {NEBULA_STARS.map((star, idx) => (
              <circle
                key={idx}
                cx={star.x}
                cy={star.y}
                r={star.r * 0.14}
                fill="#FFFFFF"
                opacity={idx % 3 === 0 ? 0.75 : 0.45}
              />
            ))}
          </svg>
        </div>
      )}

      {dynamicBgEnabled && ambientBackdrop === 'curtain' && (
        <div className="absolute inset-0">
          <div
            className="absolute inset-0 opacity-30"
            style={{
              backgroundImage:
                'repeating-linear-gradient(90deg, rgba(159, 18, 57, 0.14) 0px, rgba(159, 18, 57, 0.02) 48px, rgba(245, 158, 11, 0.08) 96px, transparent 144px)',
            }}
          />
          <div
            className="absolute -top-[28%] left-1/2 -translate-x-1/2 w-[78vw] max-w-[980px] h-[55vh] rounded-full blur-[140px] opacity-35 animate-aurora-1"
            style={{
              background:
                'radial-gradient(circle, rgba(245, 158, 11, 0.34) 0%, rgba(159, 18, 57, 0.28) 45%, transparent 75%)',
            }}
          />
        </div>
      )}

      {/* Layer 2: Blurred Poster Morphing Background on Card Hover/Focus/Click */}
      {dynamicBgEnabled && displayedUrl && (
        <div
          className={`absolute inset-0 transition-opacity duration-500 ease-out ${
            isVisible ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <img
            src={displayedUrl}
            alt=""
            referrerPolicy="no-referrer"
            onLoad={(e) => {
              if (
                e.currentTarget.naturalWidth <= 120 &&
                displayedUrl.includes('maxresdefault.jpg')
              ) {
                handlePosterError();
              }
            }}
            onError={handlePosterError}
            className="h-full w-full object-cover scale-115 blur-2xl saturate-150 transition-all duration-700"
          />
          {/* Balanced dark glass scrim so blurred poster shines through cleanly while keeping white text crisp */}
          <div className="absolute inset-0 bg-black/60 backdrop-blur-xl" />
          <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-black/55" />
        </div>
      )}

      {/* Layer 3: Desktop Interactive Spotlight Cursor Glow */}
      {dynamicBgEnabled && (
        <div
          ref={spotlightRef}
          className="hidden md:block absolute inset-0 opacity-0 transition-opacity duration-300"
          style={{
            background:
              'radial-gradient(360px circle at var(--spot-x, 50%) var(--spot-y, 35%), var(--accent-glow), transparent 72%)',
            opacity: 0,
            mixBlendMode: 'screen',
          }}
        />
      )}

      {/* Layer 4: Subtle CSS Film-Grain Texture Overlay */}
      {dynamicBgEnabled && (
        <div className="film-grain-overlay absolute inset-0" />
      )}
    </div>
  );
}
