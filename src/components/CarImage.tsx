import { useState } from 'react';
import { Car } from 'lucide-react';

interface CarImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}

export function CarImage({ src, alt, className = '', fallbackTitle }: CarImageProps) {
  const [hasError, setHasError] = useState(false);

  if (!src || hasError) {
    return (
      <div
        className={`w-full h-full bg-gradient-to-br from-zinc-100 via-zinc-50 to-zinc-200 flex flex-col items-center justify-center p-4 text-center ${className}`}
      >
        <Car className="w-10 h-10 text-zinc-400 mb-2" strokeWidth={1.5} />
        {fallbackTitle && (
          <span className="text-xs font-medium text-zinc-500 line-clamp-1">
            {fallbackTitle}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
    />
  );
}
