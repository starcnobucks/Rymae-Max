import { useEffect, useRef } from 'react';
import { IMAGES } from '../data/rymaeData';
import { useNeonTheme } from '../context/NeonThemeContext';
import { ComicImage } from './ComicImage';
import { NeonThemeSwitcher } from './NeonThemeSwitcher';

export function HeroSection() {
  const { palette } = useNeonTheme();
  const headlineColRef = useRef<HTMLDivElement>(null);
  const charColRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    let ticking = false;
    const handleScroll = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        const y = Math.min(window.scrollY, 500);
        if (headlineColRef.current) {
          headlineColRef.current.style.transform = `translateY(${y * -0.08}px)`;
        }
        if (charColRef.current) {
          charColRef.current.style.transform = `translateY(${y * 0.06}px)`;
        }
        ticking = false;
      });
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <>
      <section
        id="hero"
        className="relative min-h-screen bg-near-black-violet overflow-x-clip pt-6 pb-16 lg:pb-24 px-4 lg:px-8 flex flex-col justify-between"
      >
        {/* Subtle Cyber Grid + Halftone + Ambient Glow */}
        <div className="absolute inset-0 cyber-grid pointer-events-none" aria-hidden="true" />
        <div className="absolute inset-0 halftone-neon pointer-events-none" aria-hidden="true" />
        <div
          className="hero-ambient absolute -top-24 -left-24 w-[480px] h-[480px] rounded-full bg-electric-violet/25 blur-3xl pointer-events-none"
          aria-hidden="true"
        />
        <div
          className="hero-ambient absolute bottom-0 right-0 w-[520px] h-[520px] rounded-full bg-[var(--neon-secondary)]/15 blur-3xl pointer-events-none"
          aria-hidden="true"
        />

        {/* Art-Directed Floating Graphic Symbols */}
        <svg
          className="hidden lg:block absolute top-24 left-[46%] w-12 h-12 pointer-events-none animate-star-pulse"
          viewBox="0 0 48 48"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M24 2L28.5 19.5L46 24L28.5 28.5L24 46L19.5 28.5L2 24L19.5 19.5L24 2Z"
            fill={palette.primaryHex}
            stroke="#090514"
            strokeWidth="2"
          />
        </svg>
        <svg
          className="hidden lg:block absolute bottom-28 left-[42%] w-16 h-16 pointer-events-none animate-star-pulse"
          style={{ animationDelay: '1.4s' }}
          viewBox="0 0 64 64"
          fill="none"
          aria-hidden="true"
        >
          <polygon
            points="32,4 39,22 58,18 44,32 58,46 39,42 32,60 25,42 6,46 20,32 6,18 25,22"
            fill={palette.secondaryHex}
            stroke="#090514"
            strokeWidth="2.5"
          />
        </svg>

        <div className="max-w-[1440px] mx-auto w-full relative z-10 flex-1 flex flex-col justify-center">
          {/* Top Technical Metadata Strip + Neon Theme Switcher */}
          <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
            <div className="inline-flex items-center gap-2.5">
              <span className="w-2.5 h-2.5 bg-[var(--neon-primary)] inline-block rotate-45" />
              <span className="font-label text-label-sm uppercase text-[var(--neon-primary)] tracking-widest">
                RYMAE® — THE ARTERIAL CREATIVE SYSTEM.
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <NeonThemeSwitcher variant="bar" />
              <div className="inline-flex items-center gap-2">
                <span className="font-label text-label-sm uppercase text-comic-white/80">
                  RYMAE UNIVERSE — ISSUE 001.
                </span>
                <span className="font-label text-label-sm text-[var(--neon-secondary)]">
                  電脳創造
                </span>
              </div>
            </div>
          </div>

          {/* Hero Main Composition */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-6 items-center">
            {/* LEFT: Editorial Headline + Copy + Comic Buttons */}
            <div
              ref={headlineColRef}
              className="lg:col-span-6 xl:col-span-7 flex flex-col gap-7 relative z-20 transition-transform duration-150"
            >
              <div className="inline-flex items-center gap-2 self-start">
                <span className="font-label text-label-sm uppercase text-[var(--neon-tertiary)] tracking-widest">
                  // NOT ANOTHER AGENCY. A DIFFERENT PERSPECTIVE.
                </span>
              </div>

              <h1 className="font-display text-hero-xl-mobile sm:text-hero-xl uppercase tracking-tight text-comic-white text-balance">
                WE MAKE{' '}
                <span className="text-[var(--neon-primary)] block sm:inline">BUSINESS</span>{' '}
                <span className="inline-block bg-electric-violet text-comic-white px-3 py-1 border-4 border-ink-black comic-shadow-primary -rotate-1 mt-1">
                  UNBORING.
                </span>
              </h1>

              <div className="border-l-4 border-[var(--neon-primary)] pl-5 max-w-xl">
                <p className="font-body text-body-lg text-comic-white text-pretty">
                  We make businesses smarter, more distinctive and ready for what&apos;s next.
                  <br className="hidden sm:inline" />
                  <span className="text-violet-tint">
                    Practical AI systems, kiosks, websites, chatbots, brand reinvention &amp;
                    sustainable packaging.
                  </span>
                </p>
              </div>

              {/* Interactive Hero Buttons */}
              <div className="flex flex-wrap items-center gap-5 pt-2">
                <a
                  href="#disciplines"
                  className="inline-flex items-center justify-center gap-2 px-7 py-4 bg-[var(--neon-primary)] text-ink-black border-4 border-ink-black font-label text-label-lg uppercase tracking-wider comic-shadow-violet transition-transform duration-150 hover:-translate-x-1 hover:-translate-y-1 hover:rotate-1 hover:ring-2 hover:ring-[var(--neon-primary)] active:translate-x-1 active:translate-y-1 whitespace-nowrap"
                >
                  <span>EXPLORE OUR 6 SERVICES ↗</span>
                </a>
                <a
                  href="#studio"
                  className="inline-flex items-center justify-center gap-2 px-7 py-4 bg-deep-purple text-comic-white border-4 border-electric-violet font-label text-label-lg uppercase tracking-wider comic-shadow-secondary transition-transform duration-150 hover:-translate-x-1 hover:-translate-y-1 hover:-rotate-1 hover:border-[var(--neon-primary)] active:translate-x-1 active:translate-y-1 whitespace-nowrap"
                >
                  <span>SEE THE STORY ↓</span>
                </a>
              </div>
            </div>

            {/* RIGHT: Character Cutout + Shining Specs */}
            <div
              ref={charColRef}
              className="lg:col-span-6 xl:col-span-5 relative flex flex-col items-center lg:items-end z-30 lg:-mb-20 transition-transform duration-150"
            >
              {/* Speech Bubble Annotation */}
              <div className="relative z-40 self-start lg:self-start lg:ml-4 -mb-4 bg-[var(--neon-secondary)] text-ink-black border-4 border-ink-black px-5 py-3 comic-shadow-primary bubble-tail-pink max-w-xs animate-bubble-bob">
                <p className="font-display text-headline-md uppercase leading-tight">
                  &quot;READY TO REWRITE THE RULES?&quot;
                </p>
              </div>

              {/* Character Art Cutout */}
              <div className="relative w-full max-w-[430px] lg:max-w-[500px] animate-hero-float">
                <div className="relative w-full aspect-[3/4]">
                  <ComicImage
                    src={IMAGES.heroMascot}
                    alt="RYMAE original hero character — anime woman with wavy silver-lavender hair, round pink-and-lime tinted glasses, and techwear jacket over a magenta turtleneck"
                    className="relative w-full h-full object-contain object-bottom"
                    style={{
                      filter: `drop-shadow(10px 10px 0px ${palette.primaryHex}) drop-shadow(0px 22px 32px rgba(9, 5, 20, 0.9))`,
                    }}
                    fallbackLabel="RYMAE HERO"
                  />
                  {/* Left & Right Specular Glint Over Her Round Glasses */}
                  <div
                    className="specs-lens-glint absolute rounded-full overflow-hidden pointer-events-none mix-blend-screen"
                    style={{ top: '39%', left: '22.5%', width: '17.5%', height: '13.5%' }}
                    aria-hidden="true"
                  />
                  <div
                    className="specs-lens-glint absolute rounded-full overflow-hidden pointer-events-none mix-blend-screen"
                    style={{
                      top: '35.5%',
                      left: '45.5%',
                      width: '19%',
                      height: '14.5%',
                      animationDelay: '0.14s',
                    }}
                    aria-hidden="true"
                  />
                  {/* Tiny 4-Point Comic Sparkle on Right Lens Rim */}
                  <svg
                    className="specs-sparkle absolute pointer-events-none w-7 h-7"
                    style={{ top: '33.5%', left: '60%' }}
                    viewBox="0 0 32 32"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M16 1L18.8 13.2L31 16L18.8 18.8L16 31L13.2 18.8L1 16L13.2 13.2L16 1Z"
                      fill="#FFF9F0"
                    />
                  </svg>
                </div>

                {/* Floating Sticker Annotation */}
                <div className="mt-4 lg:mt-0 lg:absolute lg:bottom-6 lg:-left-8 bg-comic-white text-ink-black border-4 border-ink-black px-4 py-2 comic-shadow-secondary rotate-2 inline-block">
                  <span className="font-label text-label-sm uppercase tracking-wider">
                    PRACTICAL AI. BRANDS. PACKAGING. WEB.
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom-Left Scroll Indicator */}
        <div className="max-w-[1440px] mx-auto w-full relative z-20 pt-10 lg:pt-6 flex items-center justify-between">
          <a
            href="#studio"
            className="inline-flex items-center gap-3 font-label text-label-sm uppercase text-[var(--neon-primary)] hover:text-comic-white transition-colors"
          >
            <span className="border-b-2 border-[var(--neon-primary)] pb-0.5">
              SCROLL TO EXPLORE ↓
            </span>
            <span className="hidden sm:inline text-violet-tint">// CHAPTER 01 NEXT</span>
          </a>
        </div>
      </section>

      {/* KINETIC MARQUEE TICKER TAPE */}
      <div className="relative z-30 -my-3 bg-[var(--neon-primary)] text-ink-black border-y-4 border-ink-black py-3 overflow-hidden -rotate-1">
        <div className="animate-ticker flex items-center gap-8 whitespace-nowrap font-display text-headline-md uppercase tracking-wider">
          <span>RYMAE® BUSINESS MODERNISATION</span>
          <span className="text-electric-violet">★</span>
          <span>NEXUS × NODE × RE:FORM × FORME × FRAME × DIALOGUE</span>
          <span className="text-ink-black">⚡</span>
          <span>SMARTER, MORE DISTINCTIVE &amp; READY FOR WHAT&apos;S NEXT</span>
          <span className="text-electric-violet">★</span>
          <span>PRACTICAL AI &amp; CREATIVE TECHNOLOGY</span>
          <span className="text-ink-black">⚡</span>
          <span>RYMAE® BUSINESS MODERNISATION</span>
          <span className="text-electric-violet">★</span>
          <span>NEXUS × NODE × RE:FORM × FORME × FRAME × DIALOGUE</span>
          <span className="text-ink-black">⚡</span>
          <span>SMARTER, MORE DISTINCTIVE &amp; READY FOR WHAT&apos;S NEXT</span>
          <span className="text-electric-violet">★</span>
          <span>PRACTICAL AI &amp; CREATIVE TECHNOLOGY</span>
        </div>
      </div>
    </>
  );
}
