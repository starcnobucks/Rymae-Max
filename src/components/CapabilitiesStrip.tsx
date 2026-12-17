import { CAPABILITY_PILLARS, type DetailKey } from '../data/rymaeData';
import { ComicReveal } from './ComicReveal';

interface CapabilitiesStripProps {
  onSelectDetail: (key: DetailKey) => void;
}

const DYNAMIC_CARD_STYLES: Record<
  string,
  { container: string; badge: string; text: string }
> = {
  nexus: {
    container:
      'bg-[var(--neon-tertiary)] text-ink-black border-4 border-ink-black comic-shadow-secondary -rotate-1',
    badge: 'bg-ink-black text-[var(--neon-primary)] comic-shadow-secondary -rotate-2',
    text: 'text-ink-black',
  },
  node: {
    container:
      'bg-[var(--neon-secondary)] text-ink-black border-4 border-ink-black comic-shadow-primary rotate-1',
    badge: 'bg-ink-black text-[var(--neon-secondary)] comic-shadow-primary rotate-1',
    text: 'text-ink-black',
  },
  reform: {
    container:
      'bg-electric-violet text-comic-white border-4 border-ink-black comic-shadow-primary -rotate-1',
    badge:
      'bg-[var(--neon-primary)] text-ink-black border-2 border-ink-black comic-shadow-ink rotate-2',
    text: 'text-comic-white',
  },
  forme: {
    container:
      'bg-[var(--neon-primary)] text-ink-black border-4 border-ink-black comic-shadow-violet rotate-1',
    badge: 'bg-ink-black text-[var(--neon-tertiary)] comic-shadow-violet -rotate-1',
    text: 'text-ink-black',
  },
  frame: {
    container:
      'bg-deep-purple text-comic-white border-4 border-[var(--neon-tertiary)] comic-shadow-secondary -rotate-1',
    badge:
      'bg-[var(--neon-tertiary)] text-ink-black border-2 border-ink-black comic-shadow-ink rotate-1',
    text: 'text-comic-white',
  },
  dialogue: {
    container:
      'bg-comic-white text-ink-black border-4 border-ink-black comic-shadow-primary rotate-1',
    badge:
      'bg-electric-violet text-comic-white border-2 border-ink-black comic-shadow-primary -rotate-1',
    text: 'text-ink-black',
  },
};

export function CapabilitiesStrip({ onSelectDetail }: CapabilitiesStripProps) {
  return (
    <section className="bg-near-black-violet text-comic-white halftone-neon py-16 lg:py-24 px-4 lg:px-8 border-b-4 border-electric-violet">
      <div className="max-w-[1440px] mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center mb-12">
          <div className="lg:col-span-7">
            <span className="inline-block font-label text-label-lg uppercase bg-[var(--neon-primary)] text-ink-black px-3 py-1 border-2 border-ink-black mb-4">
              PRACTICAL BUSINESS MODERNISATION
            </span>
            <h2 className="font-display text-display-lg-mobile sm:text-display-lg uppercase text-comic-white text-balance">
              SMARTER. MORE DISTINCTIVE. READY FOR WHAT&apos;S NEXT.
            </h2>
          </div>
          <div className="lg:col-span-5 border-l-4 border-[var(--neon-primary)] pl-5">
            <p className="font-body text-body-md text-violet-tint text-pretty">
              Most businesses hire separate vendors for AI automation, kiosks, branding, packaging,
              and web development. Rymae brings all six together under one practical studio.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4 items-stretch">
          {CAPABILITY_PILLARS.map((item) => {
            const dyn = DYNAMIC_CARD_STYLES[item.key];
            return (
              <ComicReveal
                key={item.key}
                reveal="slide-ltr"
                style={{ animationDelay: `${item.delayMs}ms` }}
                className="flex"
              >
                <button
                  type="button"
                  onClick={() => onSelectDetail(item.key)}
                  className={`${dyn.container} w-full text-left p-4 transition-transform duration-150 hover:rotate-0 hover:-translate-y-1 flex flex-col justify-between gap-3 cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--neon-primary)]`}
                >
                  <span
                    className={`self-start inline-block px-2.5 py-1 font-display text-title-lg uppercase ${dyn.badge}`}
                  >
                    {item.name}
                  </span>
                  <p className={`font-body text-body-md ${dyn.text}`}>{item.summary}</p>
                </button>
              </ComicReveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
