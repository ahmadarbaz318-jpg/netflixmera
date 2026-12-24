import { useState } from 'react';
import { Film } from 'lucide-react';

interface MediaImageProps {
  src: string;
  alt: string;
  title: string;
  className?: string;
}

export function MediaImage({ src, alt, title, className = '' }: MediaImageProps) {
  const [hasError, setHasError] = useState(false);

  if (!src || hasError) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#1A1A22] via-[#141418] to-[#0A0A0C] p-4 text-center ${className}`}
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
    <img
      src={src}
      alt={alt}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
    />
  );
}
