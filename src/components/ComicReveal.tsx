import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';

export type ComicRevealType =
  | 'slide-ltr'
  | 'slash-left'
  | 'slash-right'
  | 'zoom-burst'
  | 'drop-slam'
  | 'flip-up';

interface ComicRevealProps {
  reveal: ComicRevealType;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}

export function ComicReveal({
  reveal,
  className = '',
  style,
  children,
}: ComicRevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (
      typeof window === 'undefined' ||
      !('IntersectionObserver' in window) ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setInView(true);
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -24px 0px' },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      data-comic-reveal={reveal}
      style={style}
      className={`comic-panel-wrap ${inView ? 'is-inview' : ''} ${className}`}
    >
      {children}
    </div>
  );
}
