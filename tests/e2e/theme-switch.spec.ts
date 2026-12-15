// Switching from one theme to another without a reload. Canvas paints links
// and muted text from its own variables, which a theme points at its tokens,
// so recolor.ts reads the theme's colors, not Canvas's. Pink's are dark, the
// kind Canvas draws, and must still follow a switch to a dark theme rather than
// be kept as colored text.

import type { Page } from '@playwright/test';
import { expect, test } from '../extension';
import { tokenColor } from '../tokens';

const URL = 'https://fixture.instructure.com/theme-switch';

const PAGE = `<!doctype html><title>t</title>
<style>
  :root {
    --ic-link-color: #0374b5;
    --ic-brand-font-color-dark-lightened-28: #6b7780;
  }
</style>
<body>
  <a id="link" href="#" style="color: var(--ic-link-color)">Syllabus</a>
  <p id="muted" style="color: var(--ic-brand-font-color-dark-lightened-28)">
    Due tomorrow
  </p>
  <p id="tagged" style="color: #2d3b45">Canvas's text grey</p>
</body>`;

const color = (page: Page, selector: string) =>
  page.locator(selector).evaluate((el) => getComputedStyle(el).color);

for (const [from, to] of [
  ['pink', 'dark'],
  ['dark', 'pink'],
] as const) {
  test(`links and muted text follow a switch from ${from} to ${to}`, async ({
    page,
    setTheme,
  }) => {
    await page.route(URL, (route) =>
      route.fulfill({ contentType: 'text/html', body: PAGE }),
    );
    await setTheme(from);
    await page.goto(URL);
    await expect(page.locator('#tagged')).toHaveAttribute('data-cpp-fg');

    await setTheme(to);
    await expect(page.locator('html')).toHaveAttribute('data-cpp-theme', to);
    await expect
      .poll(() => color(page, '#link'))
      .toBe(await tokenColor(page, '--cpp-link'));
    await expect
      .poll(() => color(page, '#muted'))
      .toBe(await tokenColor(page, '--cpp-muted'));
  });
}
