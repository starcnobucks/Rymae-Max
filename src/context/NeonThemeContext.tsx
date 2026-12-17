import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';

export type NeonThemeId = 'lime' | 'cyan' | 'pink';

export interface NeonPaletteMeta {
  id: NeonThemeId;
  label: string;
  shortLabel: string;
  primaryHex: string;
  secondaryHex: string;
  tertiaryHex: string;
  swatchBgClass: string;
}

export const NEON_THEMES: Record<NeonThemeId, NeonPaletteMeta> = {
  lime: {
    id: 'lime',
    label: 'Acid Lime',
    shortLabel: 'LIME',
    primaryHex: '#A6FF35',
    secondaryHex: '#FF388B',
    tertiaryHex: '#20DDF5',
    swatchBgClass: 'bg-acid-lime',
  },
  cyan: {
    id: 'cyan',
    label: 'Electric Cyan',
    shortLabel: 'CYAN',
    primaryHex: '#20DDF5',
    secondaryHex: '#A6FF35',
    tertiaryHex: '#FF388B',
    swatchBgClass: 'bg-electric-cyan',
  },
  pink: {
    id: 'pink',
    label: 'Neon Pink',
    shortLabel: 'PINK',
    primaryHex: '#FF388B',
    secondaryHex: '#20DDF5',
    tertiaryHex: '#A6FF35',
    swatchBgClass: 'bg-neon-pink',
  },
};

const STORAGE_KEY = 'rymae-neon-theme';

interface NeonThemeContextValue {
  theme: NeonThemeId;
  palette: NeonPaletteMeta;
  setTheme: (next: NeonThemeId) => void;
}

const NeonThemeContext = createContext<NeonThemeContextValue | null>(null);

function getInitialTheme(): NeonThemeId {
  if (typeof window === 'undefined') return 'lime';
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'lime' || saved === 'cyan' || saved === 'pink') {
      return saved;
    }
  } catch {
    // Ignore storage read errors
  }
  return 'lime';
}

export function NeonThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<NeonThemeId>(getInitialTheme);

  useEffect(() => {
    document.documentElement.setAttribute('data-neon-theme', theme);
    try {
      window.localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // Ignore storage write errors
    }
  }, [theme]);

  return (
    <NeonThemeContext.Provider
      value={{
        theme,
        palette: NEON_THEMES[theme],
        setTheme: setThemeState,
      }}
    >
      {children}
    </NeonThemeContext.Provider>
  );
}

export function useNeonTheme() {
  const ctx = useContext(NeonThemeContext);
  if (!ctx) {
    throw new Error('useNeonTheme must be used within a NeonThemeProvider');
  }
  return ctx;
}
