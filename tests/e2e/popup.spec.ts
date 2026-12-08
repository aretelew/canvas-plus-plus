// Opening the popup shows each switch as it already is: one that's on shows
// up on, without sliding over from off while storage answers. The sections
// are listed down the side, and the one picked shows beside them, starting
// with the themes; Settings, apart at the bottom of the list, shows there the
// same way. The popup keeps one height throughout.

import { expect, openPopup, test } from '../extension';

// the extension's storage, read from the popup
declare const chrome: {
  storage: {
    sync: {
      get(keys: string[]): Promise<Record<string, unknown>>;
      set(items: Record<string, unknown>): Promise<void>;
    };
  };
};

const SECTIONS = [
  'Theme',
  'Dashboard',
  'Navigation',
  'Due dates',
  'Grades',
  'Clean up',
];

test('a switch that is on opens without sliding', async ({
  context,
  setHideFooter,
}) => {
  await setHideFooter(true);
  const popup = await openPopup(context);
  await popup.getByRole('button', { name: 'Clean up' }).click();
  const toggle = popup.getByRole('switch', { name: 'Hide footer' });
  await expect(toggle).toBeChecked();
  // the slide is a CSS transition, and running ones show up as animations
  expect(await toggle.evaluate((el) => el.getAnimations().length)).toBe(0);
  await popup.close();
  // the browser is shared with other tests
  await setHideFooter(false);
});

test('opens on the themes, the chosen one pressed with its schedule', async ({
  context,
  setTheme,
}) => {
  await setTheme('nord', 'sun');
  const popup = await openPopup(context);
  await expect(popup.getByRole('button', { name: 'Theme' })).toHaveAttribute(
    'aria-current',
    'page',
  );
  await expect(
    popup.getByRole('button', { name: 'Nord', pressed: true }),
  ).toBeVisible();
  await expect(popup.getByRole('button', { pressed: true })).toHaveCount(1);
  await expect(popup.getByRole('combobox', { name: 'Turn on' })).toHaveValue(
    'sun',
  );
  await popup.close();
  await setTheme('off');
});

test('picking a theme keeps its schedule, and off leaves nothing to schedule', async ({
  context,
}) => {
  const popup = await openPopup(context);
  const stored = () =>
    popup.evaluate(() => chrome.storage.sync.get(['theme', 'themeSchedule']));
  const schedule = popup.getByRole('combobox', { name: 'Turn on' });
  await expect(schedule).toBeDisabled();

  await popup.getByRole('button', { name: 'Ember' }).click();
  await schedule.selectOption('system');
  await popup.getByRole('button', { name: 'Dracula' }).click();
  await expect(
    popup.getByRole('button', { name: 'Ember', pressed: true }),
  ).toBeHidden();
  await expect
    .poll(stored)
    .toEqual({ theme: 'dracula', themeSchedule: 'system' });

  await popup.getByRole('button', { name: 'Off', exact: true }).click();
  await expect(schedule).toBeDisabled();
  await expect.poll(stored).toMatchObject({ theme: 'off' });
  await popup.close();
});

test('shows a choice an older version saved as the theme and schedule it meant', async ({
  context,
}) => {
  const popup = await openPopup(context);
  await popup.evaluate(() => chrome.storage.sync.set({ theme: 'system' }));
  await popup.reload();
  await expect(
    popup.getByRole('button', { name: 'Dark', exact: true, pressed: true }),
  ).toBeVisible();
  await expect(popup.getByRole('combobox', { name: 'Turn on' })).toHaveValue(
    'system',
  );

  // and saves it that way once anything changes
  await popup.getByRole('button', { name: 'Nord' }).click();
  await expect
    .poll(() =>
      popup.evaluate(() => chrome.storage.sync.get(['theme', 'themeSchedule'])),
    )
    .toEqual({ theme: 'nord', themeSchedule: 'system' });
  await popup.close();
});

test('a section picked shows its switches in the first frame it paints', async ({
  context,
}) => {
  const popup = await openPopup(context);
  await expect(popup.getByRole('button', { name: 'Theme' })).toBeVisible();
  // each one twice: picked again, a section is mounted fresh all the same
  for (const name of [...SECTIONS, ...SECTIONS].filter((s) => s !== 'Theme')) {
    // read just before the browser paints the click's first frame
    const switches = await popup.evaluate(async (name) => {
      const button = [...document.querySelectorAll('nav button')].find(
        (button) => button.textContent === name,
      );
      if (!(button instanceof HTMLElement)) throw new Error(`no ${name}`);
      button.click();
      await new Promise(requestAnimationFrame);
      return [...document.querySelectorAll('[role=switch]')].map(
        (el) => getComputedStyle(el).visibility,
      );
    }, name);
    expect(switches.length, name).toBeGreaterThan(0);
    expect(switches, name).not.toContain('hidden');
  }
  await popup.close();
});

test('each section shows its switches beside the list, marked current', async ({
  context,
}) => {
  const popup = await openPopup(context);
  const grades = popup.getByRole('button', { name: 'Grades', exact: true });
  await grades.click();
  await expect(grades).toHaveAttribute('aria-current', 'page');
  await expect(
    popup.getByRole('switch', { name: 'Grade breakdown' }),
  ).toBeVisible();
  await expect(popup.getByRole('button', { name: 'Nord' })).toBeHidden();
  await expect(
    popup.getByRole('button', { name: 'Theme' }),
  ).not.toHaveAttribute('aria-current');

  await popup.getByRole('button', { name: 'Dashboard' }).click();
  await expect(
    popup.getByRole('switch', { name: 'Grades on cards' }),
  ).toBeVisible();
  await expect(
    popup.getByRole('switch', { name: 'Grade breakdown' }),
  ).toBeHidden();
  await popup.close();
});

test('the popup keeps its height from section to section', async ({
  context,
}) => {
  const popup = await openPopup(context);
  const main = popup.locator('main');
  const height = await main.evaluate((el) => el.clientHeight);
  for (const title of SECTIONS) {
    await popup.getByRole('button', { name: title, exact: true }).click();
    expect(await main.evaluate((el) => el.clientHeight)).toBe(height);
  }
  await popup.getByRole('button', { name: 'Settings', exact: true }).click();
  expect(await main.evaluate((el) => el.clientHeight)).toBe(height);
  await popup.close();
});

test('every section fits without scrolling', async ({ context }) => {
  const popup = await openPopup(context);
  for (const title of SECTIONS) {
    await popup.getByRole('button', { name: title, exact: true }).click();
    const shown = popup.locator('.scroll-fade');
    expect(
      await shown.evaluate((el) => el.scrollHeight > el.clientHeight),
      title,
    ).toBe(false);
  }
  await popup.close();
});

test('settings show beside the list like a section, sites and all', async ({
  context,
}) => {
  const popup = await openPopup(context);
  const settings = popup.getByRole('button', {
    name: 'Settings',
    exact: true,
  });
  await settings.click();
  await expect(settings).toHaveAttribute('aria-current', 'page');
  await expect(popup.getByText('*.instructure.com')).toBeVisible();
  await expect(popup.getByText('Always on')).toBeVisible();
  await expect(popup.getByRole('button', { name: 'Nord' })).toBeHidden();

  await popup.getByRole('button', { name: 'Grades', exact: true }).click();
  await expect(settings).not.toHaveAttribute('aria-current');
  await expect(popup.getByText('*.instructure.com')).toBeHidden();
  await popup.close();
});

test('reset asks once more, then turns every feature back', async ({
  context,
  setHideFooter,
  setTheme,
}) => {
  await setHideFooter(true);
  await setTheme('dark', 'sun');
  const popup = await openPopup(context);
  const stored = () =>
    popup.evaluate(() =>
      chrome.storage.sync.get(['hideFooter', 'theme', 'themeSchedule']),
    );
  await popup.getByRole('button', { name: 'Settings', exact: true }).click();

  await popup.getByRole('button', { name: 'Reset', exact: true }).click();
  const confirm = popup.getByRole('button', { name: 'Confirm' });
  await expect(confirm).toBeVisible();
  expect(await stored()).toEqual({
    hideFooter: true,
    theme: 'dark',
    themeSchedule: 'sun',
  });

  await confirm.click();
  await expect(popup.getByRole('button', { name: 'Done' })).toBeVisible();
  expect(await stored()).toEqual({});
  await popup.close();
});

test('the settings name the version', async ({ context }) => {
  const popup = await openPopup(context);
  await popup.getByRole('button', { name: 'Settings', exact: true }).click();
  await expect(popup.getByText(/^Version \d+\.\d+\.\d+$/)).toBeVisible();
  await popup.close();
});
