import { useEffect, useState } from 'react';
import { Film } from 'lucide-react';

interface MediaImageProps {
  src: string;
  alt: string;
  title: string;
  className?: string;
}

const DEFAULT_POSTER_FALLBACK = '/posters/backdrop_campus.svg';

export function MediaImage({ src, alt, title, className = '' }: MediaImageProps) {
  const [activeSrc, setActiveSrc] = useState(src);
  const [fallbackStep, setFallbackStep] = useState<0 | 1 | 2 | 3>(0);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    setActiveSrc(src);
    setFallbackStep(0);
    setIsLoaded(false);
  }, [src]);

  const handleImageError = () => {
    if (fallbackStep === 0 && activeSrc.includes('maxresdefault.jpg')) {
      setFallbackStep(1);
      setActiveSrc(activeSrc.replace('maxresdefault.jpg', 'hqdefault.jpg'));
      return;
    }
    if (fallbackStep < 2 && activeSrc !== DEFAULT_POSTER_FALLBACK) {
      setFallbackStep(2);
      setActiveSrc(DEFAULT_POSTER_FALLBACK);
      return;
    }
    setFallbackStep(3);
  };

  if (!activeSrc || fallbackStep === 3) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#1A1A22] via-[#141418] to-[#050508] p-4 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <Film className="h-7 w-7 text-zinc-500 mb-2" />
        <span className="text-xs font-medium text-zinc-300 line-clamp-2">
          {title}
        </span>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full overflow-hidden">
      {!isLoaded && (
        <div
          aria-hidden="true"
          className="absolute inset-0 skeleton-shimmer"
        />
      )}
      <img
        src={activeSrc}
        alt={alt}
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onLoad={(e) => {
          if (
            e.currentTarget.naturalWidth <= 120 &&
            activeSrc.includes('maxresdefault.jpg')
          ) {
            handleImageError();
            return;
          }
          setIsLoaded(true);
        }}
        onError={handleImageError}
        className={`${className} transition-opacity duration-300 ${
          isLoaded ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </div>
  );
}
