/** Accent presets. HSL components; the values must match theme.css. */
export const ACCENTS = [
  { id: 'coral', name: 'Coral', dark: '16 100% 64%', light: '16 88% 38%' },
  {
    id: 'cobalt',
    name: 'Cobalt',
    dark: '217 100% 70%',
    light: '217 80% 42%',
  },
  {
    id: 'emerald',
    name: 'Emerald',
    dark: '152 60% 52%',
    light: '152 70% 28%',
  },
  {
    id: 'violet',
    name: 'Violet',
    dark: '262 100% 76%',
    light: '262 60% 48%',
  },
  { id: 'amber', name: 'Amber', dark: '40 95% 58%', light: '35 90% 30%' },
] as const;

export type AccentId = (typeof ACCENTS)[number]['id'];
export const DEFAULT_ACCENT: AccentId = 'coral';
export const ACCENT_KEY = 'accent';
export const THEME_KEY = 'theme';
