import { storage } from '#imports';
import type { Place } from './sun';

const CHOICES = [
  'off',
  'system',
  'sun',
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
] as const;

// 'system' is the dark theme only while the operating system is dark, and
// 'sun' only between sunset and sunrise.
export type ThemeChoice = (typeof CHOICES)[number];

// The theme on the page; undefined while there's none.
export type Theme = Exclude<ThemeChoice, 'off' | 'system' | 'sun'>;

export const themeChoice = storage.defineItem<ThemeChoice>('sync:theme', {
  fallback: 'off',
});

// Where 'sun' takes its sunsets from, worked out from the time zone by the
// background (background.ts). Per device, like the time zone.
export const sunPlace = storage.defineItem<Place | null>('local:sunPlace', {
  fallback: null,
});

export function isThemeChoice(value?: string): value is ThemeChoice {
  return CHOICES.some((choice) => choice === value);
}

/** The theme `choice` puts on the page while the system is or isn't dark,
 * and while it is or isn't night. */
export function resolveTheme(
  choice: ThemeChoice,
  { systemDark, night }: { systemDark: boolean; night: boolean },
): Theme | undefined {
  if (choice === 'off') return undefined;
  if (choice === 'system') return systemDark ? 'dark' : undefined;
  if (choice === 'sun') return night ? 'dark' : undefined;
  return choice;
}
