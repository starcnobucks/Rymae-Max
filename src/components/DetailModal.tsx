import { useEffect } from 'react';
import { X } from 'lucide-react';
import type { DetailItem } from '../data/rymaeData';

interface DetailModalProps {
  item: DetailItem | null;
  onClose: () => void;
  onStartBrief: (serviceOption: string) => void;
}

export function DetailModal({ item, onClose, onStartBrief }: DetailModalProps) {
  useEffect(() => {
    if (!item) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [item, onClose]);

  if (!item) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink-black/85"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-comic-white text-ink-black border-4 border-ink-black comic-shadow-violet max-w-2xl w-full overflow-hidden">
        <header className="flex items-start justify-between gap-4 p-6 bg-[var(--neon-primary)] border-b-4 border-ink-black">
          <div>
            <span className="font-label text-label-sm uppercase bg-ink-black text-[var(--neon-primary)] px-2.5 py-0.5 inline-block mb-2">
              {item.tag}
            </span>
            <h2 id="modal-title" className="font-display text-headline-md uppercase">
              {item.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="inline-flex items-center justify-center w-10 h-10 bg-comic-white border-4 border-ink-black cursor-pointer hover:bg-[var(--neon-secondary)] transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-violet"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </header>
        <div className="p-6 flex flex-col gap-4">
          <p className="font-display text-title-lg uppercase text-electric-violet">
            {item.headline}
          </p>
          <p className="font-body text-body-md">{item.desc}</p>
          <div className="bg-near-black-violet text-[var(--neon-primary)] border-2 border-ink-black p-4 font-label text-label-sm uppercase">
            {item.extra}
          </div>
        </div>
        <footer className="flex items-center justify-end p-6 border-t-4 border-ink-black bg-comic-white">
          <button
            type="button"
            onClick={() => onStartBrief(item.serviceOption)}
            className="px-5 py-2.5 bg-electric-violet text-comic-white border-4 border-ink-black font-label text-label-lg uppercase cursor-pointer hover:bg-[var(--neon-secondary)] hover:text-ink-black transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-violet"
          >
            START A BRIEF ↗
          </button>
        </footer>
      </div>
    </div>
  );
}
