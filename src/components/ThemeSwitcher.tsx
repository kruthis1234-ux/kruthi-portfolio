import { Moon, Palette, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import type { PortfolioTheme } from '../types/portfolio';

const THEME_OPTIONS: { id: PortfolioTheme; label: string; icon: typeof Sun }[] = [
  { id: 'light', label: 'Light', icon: Sun },
  { id: 'dark', label: 'Dark', icon: Moon },
  { id: 'colourful', label: 'Colourful', icon: Palette },
];

export function ThemeSwitcher({ compact = false }: { compact?: boolean }) {
  const { theme, setTheme } = useTheme();

  return (
    <div
      role="group"
      aria-label="Theme switcher"
      className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/85 dark:bg-slate-900/85 p-1 backdrop-blur-md"
    >
      {THEME_OPTIONS.map((opt) => {
        const Icon = opt.icon;
        const active = theme === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => setTheme(opt.id)}
            aria-pressed={active}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all whitespace-nowrap shrink-0 cursor-pointer ${
              active
                ? opt.id === 'colourful'
                  ? 'bg-gradient-to-r from-emerald-600 via-violet-600 to-sky-600 text-white shadow-sm'
                  : opt.id === 'dark'
                    ? 'bg-slate-800 text-white shadow-sm'
                    : 'bg-slate-900 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            {!compact && <span>{opt.label}</span>}
            {compact && <span className="sr-only sm:not-sr-only">{opt.label}</span>}
          </button>
        );
      })}
    </div>
  );
}
