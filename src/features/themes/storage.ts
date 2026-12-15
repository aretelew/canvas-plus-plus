import { storage } from '#imports';
import type { Place } from './sun';

export const THEMES = [
  'dark',
  'oled',
  'ember',
  'nord',
  'rose',
  'dracula',
  'everforest',
  'sea',
  'tokyo',
  'oxocarbon',
  'poimandres',
  'pink',
] as const;

// The theme on the page.
export type Theme = (typeof THEMES)[number];

// 'system' and 'sun' are what versions before the schedule had a setting of
// its own stored: the dark theme on that schedule. Still read, never written.
const CHOICES = ['off', ...THEMES, 'system', 'sun'] as const;
export type ThemeChoice = (typeof CHOICES)[number];

const SCHEDULES = ['always', 'system', 'sun'] as const;

// When the chosen theme is on: always, only while the operating system is
// dark, or only between sunset and sunrise.
export type Schedule = (typeof SCHEDULES)[number];

export const themeChoice = storage.defineItem<ThemeChoice>('sync:theme', {
  fallback: 'off',
});

export const themeSchedule = storage.defineItem<Schedule>(
  'sync:themeSchedule',
  { fallback: 'always' },
);

// Where 'sun' takes its sunsets from, worked out from the time zone by the
// background (background.ts). Per device, like the time zone.
export const sunPlace = storage.defineItem<Place | null>('local:sunPlace', {
  fallback: null,
});

// The two settings read together, an old stored choice turned into the theme
// and schedule it meant.
export type ThemeSetting = { theme: Theme | 'off'; schedule: Schedule };

export function themeSetting(
  choice: ThemeChoice,
  schedule: Schedule,
): ThemeSetting {
  if (choice === 'system' || choice === 'sun') {
    return { theme: 'dark', schedule: choice };
  }
  return { theme: choice, schedule };
}

/** Saves `setting`, both settings in one write: they can't be left half
 * saved, and sync storage allows few writes a minute. Both, so a choice an
 * older version saved (like 'system') is saved again as what it meant. */
export function saveThemeSetting({
  theme,
  schedule,
}: ThemeSetting): Promise<void> {
  return storage.setItems([
    { item: themeChoice, value: theme },
    { item: themeSchedule, value: schedule },
  ]);
}

export function isThemeChoice(value?: string): value is ThemeChoice {
  return CHOICES.some((choice) => choice === value);
}

export function isSchedule(value?: string): value is Schedule {
  return SCHEDULES.some((schedule) => schedule === value);
}

/** The theme `setting` puts on the page while the system is or isn't dark,
 * and while it is or isn't night. */
export function resolveTheme(
  { theme, schedule }: ThemeSetting,
  { systemDark, night }: { systemDark: boolean; night: boolean },
): Theme | undefined {
  if (theme === 'off') return undefined;
  if (schedule === 'system' && !systemDark) return undefined;
  if (schedule === 'sun' && !night) return undefined;
  return theme;
}
