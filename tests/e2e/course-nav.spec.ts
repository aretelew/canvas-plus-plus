// "Courses in left sidebar" widens Canvas's global nav into a sidebar: Canvas's
// buttons stay, with the courses, groups and pages opened last listed in it. A
// course's own menu stays as it is.

import type { Page } from '@playwright/test';
import { expect, test } from '../extension';

const ORIGIN = 'https://fixture.instructure.com';
const DAY = 24 * 60 * 60 * 1000;

const button = (id: string, text: string) => `
  <li class="menu-item ic-app-header__menu-list-item">
    <a id="${id}" class="ic-app-header__menu-list-link" href="/${text}">
      <div class="menu-item-icon-container"></div>
      <div class="menu-item__text">${text}</div>
    </a>
  </li>`;

// Canvas's markup as its server sends it, and the rules the feature overrides
const canvas = (context: string, inner: string, signedIn = true) =>
  `<!doctype html><title>t</title>
  <style>
    body { margin: 0; }
    .ic-app-header { position: fixed; top: 0; left: 0; width: 54px; height: 100%; }
    body.primary-nav-expanded .ic-app-header { width: 84px; }
    .ic-Layout-wrapper { margin-left: 54px; }
    body.primary-nav-expanded .ic-Layout-wrapper { margin-left: 84px; }
  </style>
  <body class="primary-nav-expanded with-left-side ${context}">
    <header id="header" class="ic-app-header">
      <div class="ic-app-header__main-navigation">
        <ul id="menu">
          ${signedIn ? button('global_nav_profile_link', 'Account').replace('<div class="menu-item-icon-container"></div>', '<div class="menu-item-icon-container"><img alt="A Student"></div>') : ''}
          ${button('global_nav_dashboard_link', 'Dashboard')}
          ${button('global_nav_courses_link', 'Courses')}
          ${button('global_nav_groups_link', 'Groups')}
          ${button('global_nav_calendar_link', 'Calendar')}
          ${button('global_nav_help_link', 'Help')}
        </ul>
      </div>
    </header>
    <div class="ic-Layout-wrapper">
      ${inner}
    </div>
  </body>`;

const crumbs = (...names: string[]) =>
  `<nav id="breadcrumbs"><ul>${names.map((name) => `<li><span>${name}</span></li>`).join('')}</ul></nav>`;

const MENU = `
  ${crumbs('My Dashboard', 'CSDS 338', 'Modules')}
  <div id="left-side" style="display: block">
    <ul id="section-tabs">
      <li><a href="/courses/1">Home</a></li>
      <li><a href="/courses/1/modules" aria-current="page" class="active">Modules</a></li>
    </ul>
  </div>`;

const card = (id: string, code: string, name: string, original = name) => ({
  id,
  shortName: name,
  originalName: original,
  courseCode: code,
});

const CARDS = [
  card('1', 'CSDS 338', 'Intro to Operating Systems'),
  card('2', 'CSDS 373', 'Robots', 'Intro to Robotics'),
];

const work = (id: string, course: string, days: number) => ({
  course_id: course,
  plannable_id: id,
  plannable_type: 'assignment',
  plannable_date: new Date(Date.now() + days * DAY).toISOString(),
  plannable: { title: `Work ${id}` },
  html_url: `/courses/${course}/assignments/${id}`,
  submissions: { submitted: false, redo_request: false },
  planner_override: null,
});

const HISTORY = (
  [
    ['HW 4', '/courses/1/assignments/4'],
    ['Modules', '/courses/1/modules'],
    ['Plan', '/groups/7/discussion_topics/2'],
    ['Syllabus', '/courses/2/assignments/syllabus'],
    ['Slides', '/courses/2/files/5'],
  ] as const
).map(([asset_name, path]) => ({
  asset_name,
  visited_url: `${ORIGIN}${path}`,
  visited_at: '2026-01-01T12:00:00Z',
  context_name: 'A course',
}));

const serve = (p: Page, path: string, body: string) =>
  p.route(`${ORIGIN}${path}`, (route) =>
    route.fulfill({ contentType: 'text/html', body }),
  );

const nav = (p: Page) => p.locator('#header');
const courses = (p: Page) => p.locator('.cpp-nav-courses');

test.beforeEach(async ({ page: p }) => {
  await p.route(`${ORIGIN}/api/v1/dashboard/dashboard_cards`, (route) =>
    route.fulfill({ json: CARDS }),
  );
  await p.route(`${ORIGIN}/api/v1/users/self/groups?**`, (route) =>
    route.fulfill({
      json: [
        {
          id: '7',
          name: 'Lab team 4',
          can_access: true,
          concluded: false,
          course_id: '1',
        },
        {
          id: '8',
          name: 'Old project',
          can_access: true,
          concluded: false,
          course_id: '99',
        },
      ],
    }),
  );
  await p.route(`${ORIGIN}/api/v1/users/self/colors`, (route) =>
    route.fulfill({ json: { custom_colors: { course_1: '#1d9e75' } } }),
  );
  await p.route(`${ORIGIN}/api/v1/planner/items?**`, (route) =>
    route.fulfill({
      json: [work('1', '1', -1), work('2', '2', 1), work('3', '2', 2)],
    }),
  );
  await p.route(`${ORIGIN}/api/v1/users/self/history`, (route) =>
    route.fulfill({ json: HISTORY }),
  );
  await serve(p, '/', canvas('context-user_1', '<main>Dashboard</main>'));
  await serve(p, '/courses/1/modules', canvas('context-course_1', MENU));
  await serve(p, '/courses/5', canvas('context-course_5', MENU));
});

test.afterEach(async ({ page: p, setCourseNav }) => {
  await setCourseNav(false);
  await p.goto('about:blank');
});

test('it lists the courses and groups in place of their buttons', async ({
  page: p,
  setCourseNav,
}) => {
  await setCourseNav(true);
  await p.goto(`${ORIGIN}/`);

  await expect(courses(p).getByRole('listitem')).toHaveText([
    /CSDS 338.*1 late/,
    /Robots.*2 due/,
  ]);
  await expect(
    courses(p).getByRole('link', { name: 'Robots' }),
  ).toHaveAttribute('href', '/courses/2');
  await expect(
    courses(p).getByRole('link', { name: 'Robots' }),
  ).toHaveAttribute('title', 'Intro to Robotics');
  await expect(
    courses(p).getByRole('link', { name: /CSDS 338/ }),
  ).toHaveAttribute('title', /· 1 late$/);
  await expect(courses(p).locator('.cpp-nav-mark').first()).toHaveCSS(
    'background-color',
    'rgb(29, 158, 117)',
  );
  await expect(p.locator('.cpp-nav-groups .cpp-nav-name')).toHaveText([
    'Lab team 4',
  ]);
  await expect(nav(p).locator('#global_nav_courses_link')).toBeHidden();
  await expect(nav(p).locator('#global_nav_groups_link')).toBeHidden();
  await expect(nav(p).locator('#global_nav_dashboard_link')).toBeVisible();
  expect((await nav(p).boundingBox())?.width).toBe(184);
  expect((await p.locator('.ic-Layout-wrapper').boundingBox())?.x).toBe(184);
});

test("the school's logo goes with the sidebar, and comes back without it", async ({
  page: p,
  setCourseNav,
}) => {
  await serve(
    p,
    '/',
    canvas('context-user_1', '<main>Dashboard</main>').replace(
      '<ul id="menu">',
      `<div class="ic-app-header__logomark-container" style="height: 85px">
        <a href="/" class="ic-app-header__logomark">School</a>
      </div>
      <ul id="menu">`,
    ),
  );
  await p.goto(`${ORIGIN}/`);
  const logo = p.locator('.ic-app-header__logomark');
  await expect(logo).toBeVisible();

  await setCourseNav(true);
  await expect(courses(p)).toBeVisible();
  await expect(logo).toBeHidden();

  await setCourseNav(false);
  await expect(logo).toBeVisible();
});

test("the courses come in the dashboard's order", async ({
  page: p,
  setCourseNav,
}) => {
  await p.route(`${ORIGIN}/api/v1/dashboard/dashboard_cards`, (route) =>
    route.fulfill({ json: CARDS.toReversed() }),
  );
  await setCourseNav(true);
  await p.goto(`${ORIGIN}/`);

  await expect(courses(p).locator('.cpp-nav-name')).toHaveText([
    'Robots',
    'CSDS 338',
  ]);
});

test("a course's own menu stays, and its row is marked", async ({
  page: p,
  setCourseNav,
}) => {
  await setCourseNav(true);
  await p.goto(`${ORIGIN}/courses/1/modules`);

  await expect(courses(p).locator('.cpp-nav-here')).toHaveText(/CSDS 338/);
  // tinted with the course's color, #1d9e75
  await expect(courses(p).locator('.cpp-nav-here')).toHaveCSS(
    'background-color',
    /^color\(srgb 0\.11\d* 0\.6\d* 0\.4\d* \/ 0\.24\)$/,
  );
  await expect(p.locator('#left-side')).toBeVisible();
});

test('a course that is not listed marks no row', async ({
  page: p,
  setCourseNav,
}) => {
  await setCourseNav(true);
  await p.goto(`${ORIGIN}/courses/5`);

  await expect(courses(p).getByRole('listitem')).toHaveCount(2);
  await expect(p.locator('.cpp-nav-here')).toHaveCount(0);
});

test('it lists the last pages, and marks the one that is open', async ({
  page: p,
  setCourseNav,
}) => {
  await setCourseNav(true);
  await p.goto(`${ORIGIN}/courses/1/modules`);

  const recent = p.locator('.cpp-nav-recent');
  await expect(recent.locator('.cpp-nav-name')).toHaveText([
    'Modules',
    'HW 4',
    'Plan',
  ]);
  await expect(recent.locator('.cpp-nav-where')).toHaveText([
    'CSDS 338',
    'CSDS 338',
    'Lab team 4',
  ]);
  await expect(recent.locator('.cpp-nav-mark').first()).toHaveCSS(
    'background-color',
    'rgb(29, 158, 117)',
  );
  await expect(recent.locator('.cpp-nav-here')).toHaveText(/Modules/);
});

test('a page opened here is listed from the next page on', async ({
  page: p,
  setCourseNav,
}) => {
  await p.route(`${ORIGIN}/api/v1/users/self/history`, (route) =>
    route.fulfill({ json: [] }),
  );
  await serve(
    p,
    '/courses/1/grades',
    canvas(
      'context-course_1',
      crumbs('My Dashboard', 'CSDS 338', 'Grades', 'A Student'),
    ),
  );
  await serve(
    p,
    '/courses/2/files',
    canvas('context-course_2', crumbs('My Dashboard', 'CSDS 373')).replace(
      '<title>t</title>',
      '<title>Files</title>',
    ),
  );
  await setCourseNav(true);
  await p.goto(`${ORIGIN}/courses/1/modules`);
  await expect(p.locator('.cpp-nav-recent .cpp-nav-name')).toHaveText([
    'Modules',
  ]);
  await p.goto(`${ORIGIN}/courses/1/grades`);
  await p.goto(`${ORIGIN}/courses/2/files`);
  await p.goto(`${ORIGIN}/`);

  const recent = p.locator('.cpp-nav-recent');
  await expect(recent.locator('.cpp-nav-name')).toHaveText([
    'Files',
    'Grades',
    'Modules',
  ]);
  await expect(recent.locator('.cpp-nav-where')).toHaveText([
    'Robots',
    'CSDS 338',
    'CSDS 338',
  ]);
  await expect(recent.locator('.cpp-nav-mark').nth(1)).toHaveCSS(
    'background-color',
    'rgb(29, 158, 117)',
  );
});

test('pages opened here are kept per user, and go when it is off', async ({
  page: p,
  setCourseNav,
}) => {
  await setCourseNav(true);
  await p.goto(`${ORIGIN}/courses/1/modules`);
  await expect(p.locator('.cpp-nav-recent')).toBeVisible();
  const saved = () =>
    p.evaluate(() => localStorage.getItem('canvas++:course-nav-visits'));
  expect(await saved()).toContain('A Student');

  await setCourseNav(false);
  await expect(p.locator('.cpp-nav')).toHaveCount(0);
  expect(await saved()).toBeNull();
});

test("the active button is marked like the current course, not in Canvas's white", async ({
  page: p,
  setCourseNav,
}) => {
  await setCourseNav(true);
  await p.goto(`${ORIGIN}/`);
  await expect(courses(p)).toBeVisible();
  await p.addStyleTag({
    content: `
      :root {
        --ic-brand-global-nav-menu-item__text-color: #fff;
        --ic-brand-global-nav-menu-item__text-color--active: #123;
      }
      .ic-app-header__menu-list-item.ic-app-header__menu-list-item--active
        .ic-app-header__menu-list-link { background: #fff; }
      .ic-app-header__menu-list-item--active .menu-item__text {
        color: var(--ic-brand-global-nav-menu-item__text-color--active);
      }`,
  });
  const link = nav(p).locator('#global_nav_calendar_link');
  await link.evaluate((button) => {
    button.parentElement?.classList.add(
      'ic-app-header__menu-list-item--active',
    );
  });

  await expect(link).not.toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await expect(link.locator('.menu-item__text')).toHaveCSS(
    'color',
    'rgb(255, 255, 255)',
  );
});

test('what it saved goes on the next visit if it was turned off away from Canvas', async ({
  page: p,
  setCourseNav,
}) => {
  await setCourseNav(true);
  await p.goto(`${ORIGIN}/courses/1/modules`);
  await expect(p.locator('.cpp-nav-courses')).toBeVisible();
  await p.goto('about:blank');
  await setCourseNav(false);

  await p.goto(`${ORIGIN}/`);
  await expect
    .poll(() =>
      p.evaluate(() =>
        Object.keys(localStorage).filter((key) =>
          key.startsWith('canvas++:course-nav-'),
        ),
      ),
    )
    .toEqual([]);
});

test('it looks further back when a batch of history has too few pages', async ({
  page: p,
  setCourseNav,
}) => {
  const asked: string[] = [];
  await p.route(`${ORIGIN}/api/v1/users/self/history**`, (route) => {
    const { search } = new URL(route.request().url());
    asked.push(search);
    return route.fulfill({
      json: search === '' ? HISTORY.slice(0, 1) : HISTORY.slice(1),
      headers: {
        Link: `<${ORIGIN}/api/v1/users/self/history?page=2>; rel="next"`,
      },
    });
  });
  await setCourseNav(true);
  await p.goto(`${ORIGIN}/`);

  await expect(p.locator('.cpp-nav-recent .cpp-nav-name')).toHaveCount(3);
  expect(asked).toEqual(['', '?page=2']);
});

test('it stops looking back after a few batches', async ({
  page: p,
  setCourseNav,
}) => {
  let asked = 0;
  await p.route(`${ORIGIN}/api/v1/users/self/history**`, (route) => {
    asked += 1;
    return route.fulfill({
      json: HISTORY.slice(0, 1),
      headers: {
        Link: `<${ORIGIN}/api/v1/users/self/history?page=${String(asked + 1)}>; rel="next"`,
      },
    });
  });
  await setCourseNav(true);
  await p.goto(`${ORIGIN}/`);

  await expect(p.locator('.cpp-nav-recent .cpp-nav-name')).toHaveCount(1);
  expect(asked).toBe(4);
});

test('a school without page history just has no recent pages', async ({
  page: p,
  setCourseNav,
}) => {
  await p.route(`${ORIGIN}/api/v1/users/self/history`, (route) =>
    route.fulfill({ status: 404, body: '' }),
  );
  await setCourseNav(true);
  await p.goto(`${ORIGIN}/`);

  await expect(courses(p)).toBeVisible();
  await expect(p.locator('.cpp-nav-recent')).toHaveCount(0);
});

test("Canvas's buttons stay when the courses can't be loaded", async ({
  page: p,
  setCourseNav,
}) => {
  await p.route(`${ORIGIN}/api/v1/dashboard/dashboard_cards`, (route) =>
    route.fulfill({ status: 500, body: '' }),
  );
  await setCourseNav(true);
  await p.goto(`${ORIGIN}/`);

  await expect(nav(p).locator('#global_nav_courses_link')).toBeVisible();
  await expect(courses(p)).toHaveCount(0);
});

test('the list comes from the saved copy, and another user gets their own', async ({
  page: p,
  setCourseNav,
}) => {
  await setCourseNav(true);
  await p.goto(`${ORIGIN}/`);
  await expect(courses(p).getByRole('listitem')).toHaveCount(2);

  let asked = 0;
  await p.route(`${ORIGIN}/api/v1/dashboard/dashboard_cards`, (route) => {
    asked += 1;
    return route.fulfill({ json: CARDS.slice(0, 1) });
  });
  await p.reload();
  await expect(courses(p).getByRole('listitem')).toHaveCount(2);
  expect(asked).toBe(0);

  await serve(
    p,
    '/',
    canvas('context-user_2', '<main>Dashboard</main>').replace(
      'A Student',
      'Someone Else',
    ),
  );
  await p.reload();
  await expect(courses(p).getByRole('listitem')).toHaveCount(1);
  expect(asked).toBe(1);
});

test('turning it off puts the nav back, without a reload', async ({
  page: p,
  setCourseNav,
}) => {
  await setCourseNav(true);
  await p.goto(`${ORIGIN}/courses/1/modules`);
  await expect(courses(p)).toBeVisible();

  await setCourseNav(false);
  await expect(p.locator('.cpp-nav')).toHaveCount(0);
  await expect(p.locator('#left-side')).toBeVisible();
  await expect(nav(p).locator('#global_nav_courses_link')).toBeVisible();
  expect((await nav(p).boundingBox())?.width).toBe(84);
});

test('its edge drags to a width that stays, and a double-click resets it', async ({
  page: p,
  setCourseNav,
}) => {
  await setCourseNav(true);
  await p.goto(`${ORIGIN}/`);
  await expect(courses(p)).toBeVisible();
  const edge = p.getByRole('separator', { name: 'Resize sidebar' });
  const width = async () => (await nav(p).boundingBox())?.width;

  const box = await edge.boundingBox();
  if (!box) throw new Error('no edge');
  await p.mouse.move(box.x + box.width / 2, 300);
  await p.mouse.down();
  await p.mouse.move(260, 300, { steps: 4 });
  await p.mouse.up();
  expect(await width()).toBe(260);
  expect((await p.locator('.ic-Layout-wrapper').boundingBox())?.x).toBe(260);

  // no narrower than its bottom bar, and kept on the next page
  await edge.focus();
  await p.keyboard.press('ArrowLeft');
  expect(await width()).toBe(244);
  await p.reload();
  await expect(courses(p)).toBeVisible();
  expect(await width()).toBe(244);
  await p.mouse.move(244, 300);
  await p.mouse.down();
  await p.mouse.move(100, 300, { steps: 4 });
  await p.mouse.up();
  expect(await width()).toBe(184);

  await edge.focus();
  await p.keyboard.press('ArrowRight');
  expect(await width()).toBe(200);
  await edge.dblclick();
  expect(await width()).toBe(184);
  await p.reload();
  await expect(courses(p)).toBeVisible();
  expect(await width()).toBe(184);
});

// a theme's recolor pass clears the custom properties in <html>'s inline style
test('the width it was dragged to stays with a theme on', async ({
  page: p,
  setCourseNav,
  setTheme,
}) => {
  await setCourseNav(true);
  await setTheme('sea');
  await p.goto(`${ORIGIN}/`);
  await expect(courses(p)).toBeVisible();
  const edge = p.getByRole('separator', { name: 'Resize sidebar' });

  await edge.focus();
  await p.keyboard.press('ArrowRight');
  await p.reload();
  await expect(courses(p)).toBeVisible();
  // Canvas changes <html>'s classes as it loads, which has it recolored again;
  // the probe is recolored in the same pass
  await p.evaluate(() => {
    document.documentElement.classList.add('touched');
    const probe = document.createElement('p');
    probe.id = 'probe';
    probe.style.color = '#2d3b45';
    probe.textContent = 'probe';
    document.body.append(probe);
  });
  await expect(p.locator('#probe')).toHaveAttribute('data-cpp-fg');
  expect((await nav(p).boundingBox())?.width).toBe(200);

  await edge.dblclick();
  await setTheme('off');
});

test('collapsed, it keeps a bar and number for each course', async ({
  page: p,
  setCourseNav,
}) => {
  await setCourseNav(true);
  await p.goto(`${ORIGIN}/courses/1/modules`);
  await expect(courses(p)).toBeVisible();
  await p.evaluate(() => {
    document.body.classList.remove('primary-nav-expanded');
  });

  await expect(courses(p).locator('.cpp-nav-short').first()).toHaveText('338');
  await expect(courses(p).locator('.cpp-nav-name').first()).toBeHidden();
  await expect(p.locator('.cpp-nav-groups')).toBeHidden();
  await expect(p.locator('.cpp-nav-recent')).toBeHidden();
  expect((await nav(p).boundingBox())?.width).toBe(54);
});

test('a tray starts in place, without sliding', async ({
  page: p,
  setCourseNav,
}) => {
  await serve(
    p,
    '/',
    canvas(
      'context-user_1',
      `<style>
        .transition--slide-left-exited {
          opacity: 0.01 !important;
          transform: translateX(-100%) !important;
          transition: transform 0.3s !important;
        }
      </style>
      <div id="nav-tray-portal">
        <span data-cid="Tray">
          <span class="transition--slide-left-exited" style="display: block">
            Tray
          </span>
        </span>
      </div>`,
    ),
  );
  await setCourseNav(true);
  await p.goto(`${ORIGIN}/`);

  const tray = p.locator('.transition--slide-left-exited');
  await expect(tray).toHaveCSS('transform', 'none');
  await expect(tray).toHaveCSS('opacity', '1');
  await expect(tray).toHaveCSS('transition-duration', '0s');
});

test('a signed-out page and a narrow window are left alone', async ({
  page: p,
  setCourseNav,
}) => {
  await serve(p, '/', canvas('context-user_1', '', false));
  await setCourseNav(true);
  await p.goto(`${ORIGIN}/`);
  await expect(p.locator('html')).toHaveAttribute('data-cpp-course-nav', '');
  await expect(p.locator('.cpp-nav')).toHaveCount(0);
  expect((await nav(p).boundingBox())?.width).toBe(84);

  await serve(p, '/', canvas('context-user_1', ''));
  await p.setViewportSize({ width: 700, height: 800 });
  await p.goto(`${ORIGIN}/`);
  await expect(courses(p)).toHaveCount(1);
  expect((await nav(p).boundingBox())?.width).toBe(84);
  await p.setViewportSize({ width: 1280, height: 800 });
});

// Canvas's grades page: its table won't shrink past its dates and buttons,
// and its column won't push the grade sidebar aside.
const GUTTER = 48;
const GRADES = `
  <style>
    #not_right_side { display: flex; margin-left: 192px; }
    #content-wrapper { flex: 1 1 0%; min-width: 1px; }
    #content { padding: 0 ${String(GUTTER)}px; }
    #right-side-wrapper { width: 288px; }
    #grades_summary { width: 100%; }
    #grades_summary :is(th, td) { padding: 14px; }
    #grades_summary td.due { white-space: nowrap; }
    #grades_summary td.details { white-space: nowrap; }
  </style>
  <div id="not_right_side">
    <div id="content-wrapper">
      <div id="content">
        <table id="grades_summary">
          <tr>
            <th style="min-width: 150px">Homework 2</th>
            <td class="due">Sep 21 by 11:59pm</td>
            <td>Sep 21 at 10:55pm</td>
            <td>late</td>
            <td>20 / 20</td>
            <td class="details"><span style="display: inline-block; width: 162px"></span></td>
          </tr>
        </table>
      </div>
    </div>
    <div id="right-side-wrapper">Total: 70%</div>
  </div>`;

test('the grades table fits beside the grade sidebar, or the sidebar goes under it', async ({
  page: p,
  setCourseNav,
}) => {
  await serve(p, '/courses/1/grades', canvas('context-course_1', GRADES));
  await setCourseNav(true);
  const box = async (selector: string) => {
    const found = await p.locator(selector).boundingBox();
    if (!found) throw new Error(`no ${selector}`);
    return found;
  };
  const measure = () =>
    Promise.all([
      box('#content'),
      box('#grades_summary'),
      box('#right-side-wrapper'),
    ]);

  await p.setViewportSize({ width: 1440, height: 800 });
  await p.goto(`${ORIGIN}/courses/1/grades`);
  await expect(courses(p)).toBeVisible();
  const [column, table, sidebar] = await measure();
  // within the column's padding, which keeps it off the sidebar's text
  expect(table.x + table.width).toBeLessThanOrEqual(
    column.x + column.width - GUTTER,
  );
  expect(sidebar.x).toBeGreaterThanOrEqual(column.x + column.width);
  expect(sidebar.y).toBeLessThan(table.y + table.height);

  await p.setViewportSize({ width: 1200, height: 800 });
  const [, narrowTable, narrowSidebar] = await measure();
  expect(narrowSidebar.y).toBeGreaterThanOrEqual(
    narrowTable.y + narrowTable.height,
  );
  expect(await p.evaluate(() => document.documentElement.scrollWidth)).toBe(
    1200,
  );
});
