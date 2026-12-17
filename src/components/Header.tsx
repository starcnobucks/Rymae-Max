import { useEffect } from 'react';
import { Menu, X } from 'lucide-react';
import { useNeonTheme } from '../context/NeonThemeContext';
import { NeonThemeSwitcher } from './NeonThemeSwitcher';

interface HeaderProps {
  drawerOpen: boolean;
  onOpenDrawer: () => void;
  onCloseDrawer: () => void;
}

const NAV_LINKS = [
  { href: '#studio', label: 'STUDIO' },
  { href: '#disciplines', label: 'DISCIPLINES' },
  { href: '#experiments', label: 'EXPERIMENTS' },
  { href: '#contact', label: 'CONTACT' },
];

export function Header({ drawerOpen, onOpenDrawer, onCloseDrawer }: HeaderProps) {
  const { palette } = useNeonTheme();

  useEffect(() => {
    if (!drawerOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseDrawer();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [drawerOpen, onCloseDrawer]);

  return (
    <>
      <header className="sticky top-0 z-50 px-4 lg:px-8 pt-3 pb-2 pointer-events-none">
        <nav
          aria-label="Primary Navigation"
          className="pointer-events-auto max-w-[1440px] mx-auto bg-near-black-violet/95 border-2 border-electric-violet px-4 lg:px-6 py-3 flex items-center justify-between gap-8 comic-shadow-ink"
        >
          {/* LEFT: RYMAE wordmark + Abstract Illustrated R Emblem */}
          <a
            href="#hero"
            className="flex items-center gap-3 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--neon-primary)] whitespace-nowrap shrink-0"
          >
            <span className="font-display text-headline-md tracking-tight uppercase leading-none text-comic-white">
              RYMAE
            </span>
            <svg
              width="36"
              height="36"
              viewBox="0 0 44 44"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
              className="shrink-0 transition-transform duration-150 group-hover:rotate-6"
            >
              <polygon
                points="4,2 42,6 38,42 2,38"
                fill="#A500FF"
                stroke={palette.primaryHex}
                strokeWidth="2.5"
              />
              <path
                d="M13 32V11H24.5C28.5 11 31 13.4 31 17C31 19.8 29.4 21.8 26.6 22.6L32.5 32H26.2L21.2 23.4H18V32H13ZM18 19H23.6C25 19 26 18.2 26 17C26 15.8 25 15 23.6 15H18V19Z"
                fill="#FFF9F0"
              />
              <polygon
                points="35,4 37,8 41,9 37,11 38,15 35,12.5 32,15 33,11 29,9 33,8"
                fill={palette.primaryHex}
              />
            </svg>
          </a>

          {/* CENTRE: Editorial Links */}
          <ul className="hidden lg:flex items-center gap-8">
            {NAV_LINKS.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  className="font-label text-label-lg uppercase text-comic-white hover:text-[var(--neon-primary)] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--neon-primary)]"
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>

          {/* RIGHT: Bright Primary Neon CTA + Mobile Drawer Trigger */}
          <div className="flex items-center gap-3 shrink-0">
            <a
              href="#contact"
              className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 px-2.5 sm:px-5 py-2 sm:py-2.5 bg-[var(--neon-primary)] text-ink-black border-2 border-ink-black font-label text-label-sm sm:text-label-lg uppercase tracking-wider comic-shadow-violet transition-transform duration-150 hover:-translate-y-0.5 hover:rotate-1 active:translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--neon-primary)]"
            >
              <span>LET&apos;S COLLABORATE ↗</span>
            </a>
            <button
              type="button"
              onClick={onOpenDrawer}
              aria-label="Open navigation menu"
              aria-expanded={drawerOpen}
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 bg-deep-purple text-[var(--neon-primary)] border-2 border-[var(--neon-primary)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--neon-primary)]"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </nav>
      </header>

      {/* Mobile Nav Drawer */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-ink-black/80"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
          onClick={(e) => {
            if (e.target === e.currentTarget) onCloseDrawer();
          }}
        >
          <div className="h-full w-80 max-w-[90vw] bg-near-black-violet text-comic-white border-l-4 border-[var(--neon-primary)] flex flex-col">
            <div className="flex items-center justify-between p-6 border-b-4 border-[var(--neon-primary)] bg-deep-purple">
              <span className="font-display text-headline-md uppercase text-[var(--neon-primary)]">
                RYMAE NAV
              </span>
              <button
                type="button"
                onClick={onCloseDrawer}
                aria-label="Close navigation"
                className="inline-flex items-center justify-center w-10 h-10 bg-[var(--neon-primary)] text-ink-black border-2 border-ink-black cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-comic-white"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            <nav className="p-6 flex flex-col gap-4 flex-1">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={onCloseDrawer}
                  className="font-label text-label-lg uppercase bg-deep-purple border-2 border-electric-violet p-3 hover:border-[var(--neon-primary)] hover:text-[var(--neon-primary)] transition-colors"
                >
                  {link.label}
                </a>
              ))}
              <a
                href="#contact"
                onClick={onCloseDrawer}
                className="font-label text-label-lg uppercase bg-[var(--neon-primary)] text-ink-black border-2 border-ink-black p-3"
              >
                LET&apos;S COLLABORATE ↗
              </a>
              <div className="mt-auto pt-4 border-t border-electric-violet/40 flex flex-col gap-2">
                <span className="font-label text-label-sm uppercase text-violet-tint">
                  NEON PALETTE
                </span>
                <NeonThemeSwitcher variant="compact" />
              </div>
            </nav>
          </div>
        </div>
      )}
    </>
  );
}
