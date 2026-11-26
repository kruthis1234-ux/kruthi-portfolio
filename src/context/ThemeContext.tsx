import React, { createContext, useContext, useEffect, useState } from 'react';
import type { PortfolioTheme } from '../types/portfolio';

interface ThemeContextValue {
  theme: PortfolioTheme;
  setTheme: (theme: PortfolioTheme) => void;
  applyDefaultThemeIfUnset: (defaultTheme: PortfolioTheme) => void;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

const STORAGE_KEY = 'projectverse_theme';

function readStoredTheme(): PortfolioTheme | null {
  try {
    const val = window.localStorage.getItem(STORAGE_KEY);
    if (val === 'light' || val === 'dark' || val === 'colourful') {
      return val;
    }
  } catch {
    // Ignore storage errors
  }
  return null;
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<PortfolioTheme>(() => readStoredTheme() || 'colourful');

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('dark', 'colourful');
    if (theme === 'dark') {
      root.classList.add('dark');
    } else if (theme === 'colourful') {
      root.classList.add('colourful');
    }
  }, [theme]);

  const setTheme = (next: PortfolioTheme) => {
    setThemeState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage errors
    }
  };

  const applyDefaultThemeIfUnset = (defaultTheme: PortfolioTheme) => {
    const existing = readStoredTheme();
    if (!existing && (defaultTheme === 'light' || defaultTheme === 'dark' || defaultTheme === 'colourful')) {
      setThemeState(defaultTheme);
    }
  };

  return (
    <ThemeContext.Provider value={{ theme, setTheme, applyDefaultThemeIfUnset }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return ctx;
}
