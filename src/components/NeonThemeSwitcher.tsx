import { NEON_THEMES, useNeonTheme, type NeonThemeId } from '../context/NeonThemeContext';

const THEME_ORDER: NeonThemeId[] = ['lime', 'cyan', 'pink'];

interface NeonThemeSwitcherProps {
  variant?: 'bar' | 'compact';
}

export function NeonThemeSwitcher({ variant = 'bar' }: NeonThemeSwitcherProps) {
  const { theme, setTheme } = useNeonTheme();

  return (
    <div
      role="group"
      aria-label="Neon palette switcher"
      className={`inline-flex items-center gap-1.5 bg-deep-purple border-2 border-ink-black p-1 comic-shadow-ink ${
        variant === 'compact' ? '' : 'flex-wrap'
      }`}
    >
      {variant === 'bar' && (
        <span className="font-label text-label-sm uppercase text-violet-tint px-2 whitespace-nowrap shrink-0">
          PALETTE:
        </span>
      )}
      {THEME_ORDER.map((id) => {
        const meta = NEON_THEMES[id];
        const isActive = theme === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => setTheme(id)}
            aria-pressed={isActive}
            aria-label={`Switch to ${meta.label} palette`}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 font-label text-label-sm uppercase whitespace-nowrap shrink-0 border-2 transition-transform duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-comic-white ${
              isActive
                ? `${meta.swatchBgClass} text-ink-black border-ink-black -translate-y-0.5`
                : 'bg-near-black-violet text-comic-white border-electric-violet/60 hover:border-comic-white'
            }`}
          >
            <span
              className={`w-2.5 h-2.5 border border-ink-black inline-block shrink-0 ${meta.swatchBgClass}`}
              aria-hidden="true"
            />
            <span>{variant === 'compact' ? meta.shortLabel : meta.label}</span>
          </button>
        );
      })}
    </div>
  );
}
