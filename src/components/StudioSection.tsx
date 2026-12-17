import { IMAGES } from '../data/rymaeData';
import { useNeonTheme } from '../context/NeonThemeContext';
import { ComicImage } from './ComicImage';
import { ComicReveal } from './ComicReveal';

export function StudioSection() {
  const { palette } = useNeonTheme();

  return (
    <section
      id="studio"
      className="relative bg-deep-purple text-comic-white manga-speed-bg py-20 lg:py-28 px-4 lg:px-8 border-b-4 border-ink-black overflow-x-clip"
    >
      <div className="max-w-[1440px] mx-auto relative z-10">
        {/* Unboxed Graphic Novel Chapter Header */}
        <div className="max-w-4xl mb-14 lg:mb-20">
          <div className="flex flex-wrap items-center gap-3 mb-4">
            <span className="font-label text-label-sm uppercase bg-[var(--neon-primary)] text-ink-black px-3 py-1 border-2 border-ink-black -rotate-1">
              CHAPTER 01 — THE PLOT TWIST
            </span>
            <span className="font-label text-label-sm uppercase text-[var(--neon-tertiary)] tracking-widest">
              // PAGE 02: BREAKING THE FRAME
            </span>
          </div>
          <h2 className="font-display text-display-lg-mobile sm:text-display-lg uppercase text-comic-white text-balance">
            EVERY BUSINESS HAS A STORY.{' '}
            <span className="text-[var(--neon-primary)] block sm:inline">
              WE HELP MODERNISE IT.
            </span>
          </h2>
        </div>

        {/* Lively Overlapping 3-Beat Manga Spread */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
          {/* BEAT 01: LEGACY NOISE */}
          <ComicReveal reveal="slash-left" className="lg:col-span-6 relative">
            <article className="relative -rotate-1 transition-transform duration-300 hover:rotate-0">
              {/* CRASH! Starburst SVG */}
              <div className="absolute -top-6 -left-3 sm:-left-6 z-30 w-24 h-24 flex items-center justify-center -rotate-12 pointer-events-none">
                <svg
                  viewBox="0 0 100 100"
                  className="w-full h-full drop-shadow-[4px_4px_0px_#090514]"
                  aria-hidden="true"
                >
                  <polygon
                    points="50,2 61,28 89,14 75,40 98,55 72,66 84,92 56,79 44,98 35,72 6,82 22,56 2,40 28,32 16,6 42,24"
                    fill={palette.secondaryHex}
                    stroke="#090514"
                    strokeWidth="4"
                  />
                </svg>
                <span className="absolute font-display text-title-lg uppercase text-ink-black bg-[var(--neon-secondary)] px-1 rotate-6">
                  CRASH!
                </span>
              </div>

              <div className="border-4 border-ink-black comic-shadow-secondary overflow-hidden bg-near-black-violet">
                <ComicImage
                  src={IMAGES.storyPanel1}
                  alt="Bewildered executive tangled in neon pink cables and retro monitors"
                  className="w-full aspect-video object-cover"
                  fallbackLabel="BEAT 01 // LEGACY NOISE"
                />
              </div>

              {/* Overlapping Comic Speech Bubble */}
              <div className="relative z-20 -mt-10 ml-4 sm:ml-8 mr-2 bg-comic-white text-ink-black border-4 border-ink-black p-5 comic-shadow-primary rotate-1">
                <span className="font-label text-label-sm uppercase text-electric-violet block mb-1">
                  BEAT 01 // LEGACY NOISE
                </span>
                <h3 className="font-display text-headline-md uppercase mb-1">
                  &quot;THE WORLD CHANGED.&quot;
                </h3>
                <p className="font-body text-body-md">
                  Manual workflows, outdated websites, generic packaging, and unanswered customer
                  messages slow down great businesses.
                </p>
              </div>
            </article>
          </ComicReveal>

          {/* BEAT 02: THE SHIFT */}
          <ComicReveal reveal="slash-right" className="lg:col-span-6 relative lg:mt-14">
            <article className="relative rotate-1 transition-transform duration-300 hover:rotate-0">
              {/* SHIFT! Starburst SVG */}
              <div className="absolute -top-6 -right-2 sm:-right-5 z-30 w-24 h-24 flex items-center justify-center rotate-12 pointer-events-none">
                <svg
                  viewBox="0 0 100 100"
                  className="w-full h-full drop-shadow-[4px_4px_0px_#090514]"
                  aria-hidden="true"
                >
                  <polygon
                    points="50,2 61,28 89,14 75,40 98,55 72,66 84,92 56,79 44,98 35,72 6,82 22,56 2,40 28,32 16,6 42,24"
                    fill={palette.tertiaryHex}
                    stroke="#090514"
                    strokeWidth="4"
                  />
                </svg>
                <span className="absolute font-display text-title-lg uppercase text-ink-black bg-[var(--neon-tertiary)] px-1 -rotate-6">
                  SHIFT!
                </span>
              </div>

              <div className="border-4 border-ink-black comic-shadow-violet overflow-hidden bg-near-black-violet">
                <ComicImage
                  src={IMAGES.storyPanel2}
                  alt="Anime creative founder leaping into a modern studio"
                  className="w-full aspect-video object-cover"
                  fallbackLabel="BEAT 02 // THE SHIFT"
                />
              </div>

              {/* Unboxed Editorial Caption with Neon Left Accent */}
              <div className="relative z-20 mt-5 border-l-4 border-[var(--neon-tertiary)] pl-5">
                <span className="font-label text-label-sm uppercase text-[var(--neon-tertiary)] block mb-1">
                  BEAT 02 // THE MODERN STANDARD
                </span>
                <h3 className="font-display text-headline-md uppercase text-comic-white mb-1">
                  &quot;CUSTOMERS EXPECT SPEED &amp; CHARACTER.&quot;
                </h3>
                <p className="font-body text-body-md text-violet-tint">
                  Sharp brand identity, sustainable packaging, fast websites, smart kiosks, and
                  helpful AI—working together seamlessly.
                </p>
              </div>
            </article>
          </ComicReveal>
        </div>

        {/* BEAT 03: ENTER RYMAE */}
        <ComicReveal
          reveal="zoom-burst"
          className="mt-16 lg:mt-24 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
        >
          <div className="lg:col-span-5 relative flex justify-center">
            <div
              className="absolute inset-4 bg-[var(--neon-primary)] -rotate-3 border-4 border-ink-black comic-shadow-secondary pointer-events-none"
              aria-hidden="true"
            />
            <div className="relative w-72 sm:w-80 aspect-square hero-slash-cut overflow-hidden border-4 border-ink-black bg-deep-purple z-10">
              <ComicImage
                src={IMAGES.storyPanel3}
                alt="RYMAE streetwear mascot pointing forward"
                className="w-full h-full object-cover object-top"
                fallbackLabel="BEAT 03 // ENTER RYMAE"
              />
            </div>
          </div>
          <div className="lg:col-span-7 flex flex-col gap-5">
            <span className="self-start font-label text-label-sm uppercase bg-[var(--neon-secondary)] text-ink-black px-3 py-1 border-2 border-ink-black">
              BEAT 03 // ENTER RYMAE
            </span>
            <h3 className="font-display text-display-lg-mobile sm:text-display-lg uppercase text-[var(--neon-primary)] leading-none">
              &quot;WE MAKE BUSINESSES SMARTER &amp; READY FOR WHAT&apos;S NEXT.&quot;
            </h3>
            <p className="font-body text-body-lg text-comic-white max-w-2xl">
              No empty buzzwords. We build practical multi-agent AI, interactive kiosks, brand
              systems, eco-packaging, websites, and chatbots that actually ship.
            </p>
            <div className="pt-1">
              <a
                href="#disciplines"
                className="inline-flex items-center gap-2 px-6 py-3.5 bg-[var(--neon-primary)] text-ink-black border-4 border-ink-black font-label text-label-lg uppercase comic-shadow-secondary transition-transform duration-150 hover:-translate-y-0.5 whitespace-nowrap"
              >
                <span>SEE ALL SIX SERVICES →</span>
              </a>
            </div>
          </div>
        </ComicReveal>
      </div>
    </section>
  );
}
