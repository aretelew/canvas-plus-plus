// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeBrowser } from 'wxt/testing/fake-browser';
import { syncThemeToPage } from './page';
import { sunPlace, themeChoice, themeSchedule } from './storage';

const MIRROR_KEY = 'canvas++:theme';
const theme = () => document.documentElement.dataset.cppTheme;

// stands in for the system's dark mode, which happy-dom can't switch
const system = Object.assign(new EventTarget(), { matches: false });
const setSystemDark = (dark: boolean) => {
  system.matches = dark;
  system.dispatchEvent(new Event('change'));
};
vi.stubGlobal('matchMedia', () => system);

// Tagging elements is recolor.ts's own business, and happy-dom can't run it
// (its styles aren't iterable); these tests are about which theme is on.
vi.mock('./recolor', () => ({ startRecolor: vi.fn(), stopRecolor: vi.fn() }));

beforeEach(() => {
  fakeBrowser.reset();
  localStorage.clear();
  delete document.documentElement.dataset.cppTheme;
  system.matches = false;
});

describe('syncThemeToPage', () => {
  it('applies the cached copy before extension storage answers', async () => {
    localStorage.setItem(MIRROR_KEY, 'dark');

    const synced = syncThemeToPage();
    expect(theme()).toBe('dark');

    // the real setting is off, so it wins once it arrives
    await synced;
    expect(theme()).toBeUndefined();
    expect(localStorage.getItem(MIRROR_KEY)).toBeNull();
  });

  it.each(['oled', 'ember', 'nord'] as const)(
    'trusts a cached copy of %s',
    (choice) => {
      localStorage.setItem(MIRROR_KEY, choice);

      void syncThemeToPage();

      expect(theme()).toBe(choice);
    },
  );

  it("ignores a cached copy it doesn't know", () => {
    localStorage.setItem(MIRROR_KEY, 'sepia');

    void syncThemeToPage();

    expect(theme()).toBeUndefined();
  });

  it('applies the stored theme and caches it for the next load', async () => {
    await themeChoice.setValue('oled');

    await syncThemeToPage();

    expect(theme()).toBe('oled');
    expect(localStorage.getItem(MIRROR_KEY)).toBe('oled');
  });

  it('follows the setting live', async () => {
    await syncThemeToPage();

    await themeChoice.setValue('dark');
    await vi.waitFor(() => {
      expect(theme()).toBe('dark');
    });

    await themeChoice.setValue('oled');
    await vi.waitFor(() => {
      expect(theme()).toBe('oled');
    });

    await themeChoice.setValue('off');
    await vi.waitFor(() => {
      expect(theme()).toBeUndefined();
    });
  });
});

describe('matching the system', () => {
  it('is on only while the system is dark, and follows it live', async () => {
    await themeChoice.setValue('nord');
    await themeSchedule.setValue('system');
    await syncThemeToPage();
    expect(theme()).toBeUndefined();

    setSystemDark(true);
    expect(theme()).toBe('nord');

    setSystemDark(false);
    expect(theme()).toBeUndefined();
  });

  it('caches the setting, not the theme it gave', async () => {
    await themeChoice.setValue('nord');
    await themeSchedule.setValue('system');

    await syncThemeToPage();

    expect(localStorage.getItem(MIRROR_KEY)).toBe('nord:system');
  });

  it('checks the system as it is now on the first paint', () => {
    localStorage.setItem(MIRROR_KEY, 'nord:system');

    void syncThemeToPage();
    expect(theme()).toBeUndefined();

    system.matches = true;
    void syncThemeToPage();
    expect(theme()).toBe('nord');
  });

  it('follows a schedule changed while the page is open', async () => {
    await themeChoice.setValue('ember');
    await syncThemeToPage();
    expect(theme()).toBe('ember');

    await themeSchedule.setValue('system');
    await vi.waitFor(() => {
      expect(theme()).toBeUndefined();
    });
  });
});

describe('a choice saved before the schedule had its own setting', () => {
  it("reads 'system' as the dark theme on the system's schedule", async () => {
    await themeChoice.setValue('system');
    await syncThemeToPage();
    expect(theme()).toBeUndefined();

    setSystemDark(true);
    expect(theme()).toBe('dark');
    expect(localStorage.getItem(MIRROR_KEY)).toBe('dark:system');
  });

  it('reads an old cached copy the same way', () => {
    localStorage.setItem(MIRROR_KEY, 'system');
    system.matches = true;

    void syncThemeToPage();

    expect(theme()).toBe('dark');
  });
});

describe('sunset to sunrise', () => {
  const chicago = { lat: 41.85, lon: -87.65 };
  // Chicago's sunset on 2026-06-21 is about 8:29 PM CDT
  const beforeSunset = new Date('2026-06-21T20:20:00-05:00');
  // the page has the place once it's cached it
  const placeLoaded = () =>
    vi.waitFor(() => {
      expect(localStorage.getItem('canvas++:sun-place')).toBe('41.85,-87.65');
    });

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('is on only while the sun is down where the device is', async () => {
    vi.setSystemTime(new Date('2026-06-21T23:00:00-05:00'));
    await sunPlace.setValue(chicago);
    await themeChoice.setValue('tokyo');
    await themeSchedule.setValue('sun');

    await syncThemeToPage();
    await placeLoaded();

    expect(theme()).toBe('tokyo');
  });

  it('turns dark at sunset on a page left open', async () => {
    vi.setSystemTime(beforeSunset);
    await sunPlace.setValue(chicago);
    await themeChoice.setValue('sun');
    await syncThemeToPage();
    await placeLoaded();
    expect(theme()).toBeUndefined();

    vi.advanceTimersByTime(15 * 60_000);

    expect(theme()).toBe('dark');
  });

  it('caches the place, and darkens the first paint from it', async () => {
    vi.setSystemTime(new Date('2026-06-21T23:00:00-05:00'));
    await sunPlace.setValue(chicago);
    await themeChoice.setValue('sun');
    await syncThemeToPage();
    await placeLoaded();

    delete document.documentElement.dataset.cppTheme;
    void syncThemeToPage();

    expect(theme()).toBe('dark');
  });

  it("stops following the sun once it's no longer the choice", async () => {
    vi.setSystemTime(beforeSunset);
    await sunPlace.setValue(chicago);
    await themeChoice.setValue('sun');
    await syncThemeToPage();
    await placeLoaded();

    await themeChoice.setValue('off');
    await vi.waitFor(() => {
      expect(localStorage.getItem(MIRROR_KEY)).toBeNull();
    });
    vi.advanceTimersByTime(15 * 60_000);

    expect(theme()).toBeUndefined();
  });
});
