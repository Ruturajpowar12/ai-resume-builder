import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../../context/useTheme';

function ThemeToggle({ compact = false }) {
  const { theme, toggleTheme } = useTheme();
  const nextTheme = theme === 'dark' ? 'light' : 'dark';
  const Icon = theme === 'dark' ? Sun : Moon;

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={`Switch to ${nextTheme} mode`}
      aria-pressed={theme === 'dark'}
      title={`Switch to ${nextTheme} mode`}
      className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
    >
      <Icon size={17} aria-hidden="true" />
      {!compact && <span className="hidden 2xl:inline">{theme === 'dark' ? 'Dark' : 'Light'}</span>}
    </button>
  );
}

export default ThemeToggle;
