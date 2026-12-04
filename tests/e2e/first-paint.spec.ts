// The no-flash guarantee, checked in a real browser on a synthetic page (no
// personal data, so it runs anywhere). The first requestAnimationFrame runs
// before the first paint, so whatever it sees is what the user sees first.
// This catches the CSS or script landing too late; on a page this small,
// extension storage beats the first frame anyway, so the cached-copy path
// itself is covered by src/features/themes/page.test.ts instead.

import type { Page } from '@playwright/test';
import { isSunDown, type Place } from '../../src/features/themes/sun.ts';
import { expect, openPopup, test, THEMES } from '../extension';
import { tokenColor } from '../tokens';

// the extension's storage, read from the popup
declare const chrome: {
  storage: {
    local: { get(key: string): Promise<{ sunPlace?: Place }> };
  };
};

const URL = 'https://fixture.instructure.com/first-paint';

// a browser nothing ran in yet: no stored setting, no cached copy on the page
test.use({ isolated: true });

test.beforeEach(async ({ page }) => {
  await page.route(URL, (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><title>t</title><body><p>Canvas</p></body>',
    }),
  );
  await page.addInitScript(() => {
    requestAnimationFrame(() => {
      document.documentElement.dataset.firstFrameBg = getComputedStyle(
        document.body,
      ).backgroundColor;
    });
  });
});

const firstFrameBg = (page: Page) =>
  page.locator('html[data-first-frame-bg]').getAttribute('data-first-frame-bg');

test('stays out of the way while off', async ({ page }) => {
  await page.goto(URL);
  expect(await firstFrameBg(page)).toBe('rgba(0, 0, 0, 0)');
  await expect(page.locator('html')).not.toHaveAttribute('data-cpp-theme');
});

test('follows the switch without a reload', async ({ page, setTheme }) => {
  await page.goto(URL);
  await setTheme('dark');
  await expect(page.locator('html')).toHaveAttribute('data-cpp-theme', 'dark');
  await setTheme('off');
  await expect(page.locator('html')).not.toHaveAttribute('data-cpp-theme');
});

for (const theme of THEMES) {
  test(`has ${theme}'s page color from the first frame on reload`, async ({
    page,
    setTheme,
  }) => {
    await setTheme(theme);
    await page.goto(URL);
    await expect(page.locator('html')).toHaveAttribute('data-cpp-theme', theme);

    await page.reload();
    expect(await firstFrameBg(page)).toBe(await tokenColor(page, '--cpp-bg'));
  });
}

test('follows the system when set to match it', async ({ page, setTheme }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto(URL);
  await setTheme('dark', 'system');
  await expect(page.locator('html')).toHaveAttribute('data-cpp-theme', 'dark');

  await page.reload();
  expect(await firstFrameBg(page)).toBe('rgb(21, 23, 28)');

  await page.emulateMedia({ colorScheme: 'light' });
  await expect(page.locator('html')).not.toHaveAttribute('data-cpp-theme');
});

test('is dark only while the sun is down where the background puts the device', async ({
  context,
  page,
  setTheme,
}) => {
  const popup = await openPopup(context);
  // worked out from the time zone when the background started
  const sunPlace = () =>
    popup.evaluate(
      async () => (await chrome.storage.local.get('sunPlace')).sunPlace,
    );
  await expect.poll(sunPlace).toBeTruthy();
  const place = await sunPlace();
  await popup.close();
  await setTheme('dark', 'sun');

  await page.goto(URL);

  const html = page.locator('html');
  if (place && isSunDown(new Date(), place)) {
    await expect(html).toHaveAttribute('data-cpp-theme', 'dark');
  } else {
    await expect(html).not.toHaveAttribute('data-cpp-theme');
  }
});
