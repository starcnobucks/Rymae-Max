import { useState, type CSSProperties } from 'react';
import { Sparkles } from 'lucide-react';

interface ComicImageProps {
  src: string;
  alt: string;
  className?: string;
  style?: CSSProperties;
  fallbackLabel?: string;
}

export function ComicImage({
  src,
  alt,
  className = '',
  style,
  fallbackLabel,
}: ComicImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-deep-purple via-near-black-violet to-electric-violet/40 text-comic-white p-4 text-center ${className}`}
        style={style}
      >
        <Sparkles className="w-7 h-7 text-acid-lime" aria-hidden="true" />
        <span className="font-label text-label-sm uppercase tracking-wider text-acid-lime">
          {fallbackLabel || 'RYMAE ARTWORK'}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
      style={style}
    />
  );
}
