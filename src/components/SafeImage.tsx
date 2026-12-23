import { useState } from 'react';
import { BookOpen } from 'lucide-react';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export function SafeImage({ src, alt, className = '', fallbackLabel }: SafeImageProps) {
  const [hasError, setHasError] = useState(false);

  if (hasError) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#F5F7FA] via-slate-100 to-teal-50/60 p-6 text-center text-slate-500 ${className}`}
      >
        <BookOpen className="h-7 w-7 text-[#0B1F3A]/40" strokeWidth={1.5} />
        {fallbackLabel && (
          <p className="mt-2 font-display text-sm font-medium text-[#0B1F3A]/70">
            {fallbackLabel}
          </p>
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
