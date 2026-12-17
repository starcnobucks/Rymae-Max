import { useState, type KeyboardEvent } from 'react';
import {
  EXPERIMENT_CARDS,
  EXPERIMENT_FILTERS,
  type DetailKey,
  type ExperimentCategory,
} from '../data/rymaeData';
import { ComicImage } from './ComicImage';
import { ComicReveal } from './ComicReveal';

interface ExperimentsSectionProps {
  onSelectDetail: (key: DetailKey) => void;
}

const DYNAMIC_WORK_STYLES: Record<
  string,
  {
    cardClass: string;
    imgBorderClass: string;
    tagClass: string;
    ctaClass: string;
    titleClass: string;
  }
> = {
  'nexus-ops': {
    cardClass: 'bg-comic-white text-ink-black border-4 border-ink-black comic-shadow-primary',
    imgBorderClass: 'border-b-4 border-ink-black bg-near-black-violet',
    tagClass: 'bg-[var(--neon-primary)] text-ink-black border-2 border-ink-black',
    ctaClass: 'bg-ink-black text-[var(--neon-primary)] border-2 border-[var(--neon-primary)]',
    titleClass: 'text-ink-black',
  },
  'node-kiosk': {
    cardClass:
      'bg-near-black-violet text-comic-white border-4 border-[var(--neon-tertiary)] comic-shadow-secondary',
    imgBorderClass: 'border-b-4 border-[var(--neon-tertiary)] bg-deep-purple',
    tagClass: 'bg-[var(--neon-tertiary)] text-ink-black border-2 border-ink-black',
    ctaClass: 'bg-[var(--neon-primary)] text-ink-black border-2 border-ink-black',
    titleClass: 'text-[var(--neon-primary)]',
  },
  'reform-forme': {
    cardClass:
      'bg-near-black-violet text-comic-white border-4 border-[var(--neon-secondary)] comic-shadow-violet',
    imgBorderClass: 'border-b-4 border-[var(--neon-secondary)] bg-deep-purple',
    tagClass: 'bg-[var(--neon-secondary)] text-ink-black border-2 border-ink-black',
    ctaClass: 'bg-comic-white text-ink-black border-2 border-ink-black',
    titleClass: 'text-[var(--neon-tertiary)]',
  },
  'frame-dialogue': {
    cardClass:
      'bg-[var(--neon-primary)] text-ink-black border-4 border-ink-black comic-shadow-secondary',
    imgBorderClass: 'border-b-4 border-ink-black bg-near-black-violet',
    tagClass: 'bg-ink-black text-[var(--neon-primary)] border-2 border-[var(--neon-primary)]',
    ctaClass: 'bg-[var(--neon-secondary)] text-ink-black border-2 border-ink-black',
    titleClass: 'text-ink-black',
  },
};

export function ExperimentsSection({ onSelectDetail }: ExperimentsSectionProps) {
  const [activeFilter, setActiveFilter] = useState<ExperimentCategory>('all');

  const visibleCards =
    activeFilter === 'all'
      ? EXPERIMENT_CARDS
      : EXPERIMENT_CARDS.filter((card) => card.category === activeFilter);

  const handleKeyDown = (e: KeyboardEvent<HTMLElement>, key: DetailKey) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onSelectDetail(key);
    }
  };

  return (
    <section
      id="experiments"
      className="bg-deep-purple text-comic-white py-16 lg:py-24 px-4 lg:px-8 border-b-4 border-ink-black"
    >
      <div className="max-w-[1440px] mx-auto">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
          <div>
            <span className="inline-block font-label text-label-lg uppercase bg-[var(--neon-secondary)] text-ink-black px-3 py-1 border-2 border-ink-black mb-3">
              CHAPTER 03 — CONCRETE EXAMPLES
            </span>
            <h2 className="font-display text-display-lg-mobile sm:text-display-lg uppercase text-comic-white">
              MODERNISATION IN ACTION.
            </h2>
          </div>
          <p className="font-body text-body-md text-violet-tint max-w-md">
            Practical systems, kiosks, rebrands, packaging, websites, and chatbots built for real
            business workflows.
          </p>
        </div>

        <div
          className="flex flex-wrap gap-2 mb-8"
          role="tablist"
          aria-label="Case study categories"
        >
          {EXPERIMENT_FILTERS.map((filter) => {
            const isActive = activeFilter === filter.value;
            return (
              <button
                key={filter.value}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveFilter(filter.value)}
                className={`px-4 py-2 font-label text-label-sm uppercase cursor-pointer transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--neon-primary)] ${
                  isActive
                    ? 'bg-[var(--neon-primary)] text-ink-black border-2 border-ink-black'
                    : 'bg-near-black-violet text-comic-white border-2 border-electric-violet hover:border-[var(--neon-primary)]'
                }`}
              >
                {filter.label}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          {visibleCards.map((card) => {
            const dyn = DYNAMIC_WORK_STYLES[card.key];
            return (
              <ComicReveal
                key={card.key}
                reveal="slide-ltr"
                style={{ animationDelay: `${card.delayMs}ms` }}
                className={card.colSpan}
              >
                <article
                  role="button"
                  tabIndex={0}
                  onClick={() => onSelectDetail(card.key)}
                  onKeyDown={(e) => handleKeyDown(e, card.key)}
                  className={`work-card h-full overflow-hidden cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--neon-primary)] ${dyn.cardClass}`}
                >
                  <div className={`h-64 relative overflow-hidden ${dyn.imgBorderClass}`}>
                    <ComicImage
                      src={card.image}
                      alt={card.alt}
                      className="work-img w-full h-full object-cover"
                      fallbackLabel={card.tag}
                    />
                    <span
                      className={`absolute top-3 left-3 font-label text-label-sm uppercase px-2.5 py-1 ${dyn.tagClass}`}
                    >
                      {card.tag}
                    </span>
                    <span
                      className={`work-cta absolute bottom-3 right-3 font-label text-label-sm uppercase px-3 py-1.5 ${dyn.ctaClass}`}
                    >
                      {card.cta}
                    </span>
                  </div>
                  <div className="p-6 flex flex-col gap-2">
                    <h3 className={`font-display text-headline-md uppercase ${dyn.titleClass}`}>
                      {card.title}
                    </h3>
                    <p className="font-body text-body-md">{card.desc}</p>
                  </div>
                </article>
              </ComicReveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
