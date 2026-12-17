import { IMAGES } from '../data/rymaeData';
import { ComicImage } from './ComicImage';
import { NeonThemeSwitcher } from './NeonThemeSwitcher';

interface FooterProps {
  onOpenPrivacy: () => void;
  onOpenAdmin: () => void;
}

export function Footer({ onOpenPrivacy, onOpenAdmin }: FooterProps) {
  return (
    <footer className="bg-ink-black text-comic-white py-12 px-4 lg:px-8">
      <div className="max-w-[1440px] mx-auto flex flex-col gap-8">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 border-b border-electric-violet/40 pb-8">
          <div>
            <span className="font-display text-display-lg-mobile sm:text-display-lg uppercase tracking-tight text-[var(--neon-primary)] block">
              RYMAE
            </span>
            <p className="font-label text-label-lg uppercase text-[var(--neon-tertiary)] mt-1">
              REINVENTING BUSINESS FOR WHAT&apos;S NEXT.
            </p>
          </div>
          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap items-center gap-6 font-label text-label-sm uppercase"
          >
            <a href="#studio" className="hover:text-[var(--neon-primary)] transition-colors">
              Studio
            </a>
            <a href="#disciplines" className="hover:text-[var(--neon-primary)] transition-colors">
              Disciplines
            </a>
            <a href="#experiments" className="hover:text-[var(--neon-primary)] transition-colors">
              Experiments
            </a>
            <a href="#contact" className="hover:text-[var(--neon-primary)] transition-colors">
              Contact
            </a>
            <button
              type="button"
              onClick={onOpenPrivacy}
              className="uppercase hover:text-[var(--neon-primary)] transition-colors cursor-pointer"
            >
              Privacy
            </button>
            <button
              type="button"
              onClick={onOpenAdmin}
              className="uppercase hover:text-[var(--neon-primary)] transition-colors cursor-pointer"
            >
              Admin
            </button>
          </nav>
          <div className="flex flex-wrap items-center gap-3">
            <NeonThemeSwitcher variant="compact" />
            <div className="flex items-center gap-3 bg-deep-purple border-2 border-[var(--neon-primary)] px-3 py-2">
              <ComicImage
                src={IMAGES.footerSticker}
                alt="RYMAE Mascot Sticker"
                className="w-10 h-10 object-cover object-top border border-[var(--neon-primary)]"
                fallbackLabel="RYMAE"
              />
              <span className="font-label text-label-sm uppercase text-[var(--neon-primary)]">
                ISSUE 001 // LIVE
              </span>
            </div>
          </div>
        </div>
        <p className="font-label text-label-sm uppercase text-violet-tint">
          © RYMAE. ALL RIGHTS RESERVED.
        </p>
      </div>
    </footer>
  );
}
