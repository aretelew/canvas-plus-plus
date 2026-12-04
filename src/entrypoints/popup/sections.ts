import type { WxtStorageItem } from '#imports';
import { cardAssignments } from '@/features/assignments/storage';
import { timeUntilDue } from '@/features/due/storage';
import { hideFooter } from '@/features/footer/storage';
import {
  cardGrades,
  gradeBreakdown,
  tidyGradesTable,
} from '@/features/grades/storage';
import { hideLogo } from '@/features/logo/storage';
import { courseNav } from '@/features/nav/storage';
import { quizAnswers } from '@/features/quizzes/storage';
import { PERMISSION } from '@/features/reminders/storage';
import { SHORTCUT } from '@/features/search/shortcut';
import { quickSearch } from '@/features/search/storage';
import { hideSensus } from '@/features/sensus/storage';
import { tidySidebar } from '@/features/sidebar/storage';
import { type ThemeChoice, themeChoice } from '@/features/themes/storage';

export type Item<T> = WxtStorageItem<T, Record<string, unknown>>;

// A switch: on while the setting is `on`, and switching it off sets `off`. A
// setting with more values has a switch for each, so one turning on turns the
// others off.
export type SwitchRow<T> = {
  label: string;
  setting: Item<T>;
  on: T;
  off: T;
};

// A switch for something the browser grants, on while it's granted: switching
// it on asks the user for it, and off gives it back. The hint shows from an
// info button after its label.
export type PermissionRow = {
  label: string;
  permission: 'notifications';
  hint?: string;
};

// A section in a row opens from there, as a page of its own.
export type Row = SwitchRow<boolean | string> | PermissionRow | Section;
export type Section = { title: string; rows: Row[] };

const switchRow = (
  label: string,
  setting: Item<boolean>,
): SwitchRow<boolean> => ({ label, setting, on: true, off: false });

const themeRow = (label: string, on: ThemeChoice): SwitchRow<ThemeChoice> => ({
  label,
  setting: themeChoice,
  on,
  off: 'off',
});

// The popup's main page lists these, grouped by the part of Canvas they change;
// each opens to its switches.
export const sections: Section[] = [
  {
    title: 'Appearance',
    rows: [
      {
        title: 'Themes',
        rows: [
          {
            title: 'Dark mode',
            rows: [
              themeRow('Dark', 'dark'),
              themeRow('Dark (OLED)', 'oled'),
              themeRow('System', 'system'),
              themeRow('Sunset to sunrise', 'sun'),
            ],
          },
          themeRow('Ember', 'ember'),
          themeRow('Nord', 'nord'),
          themeRow('Rosé Pine', 'rose'),
          themeRow('Dracula', 'dracula'),
          themeRow('Everforest', 'everforest'),
          themeRow('Deep Sea', 'sea'),
          themeRow('Tokyo Night', 'tokyo'),
          themeRow('Oxocarbon', 'oxocarbon'),
          themeRow('Poimandres', 'poimandres'),
        ],
      },
    ],
  },
  {
    title: 'Dashboard',
    rows: [
      switchRow('Grades on cards', cardGrades),
      switchRow('Assignments on cards', cardAssignments),
      switchRow('Hide school logo', hideLogo),
      switchRow('Hide footer', hideFooter),
    ],
  },
  {
    title: 'Sidebars & search',
    rows: [
      switchRow('Tidy To Do list', tidySidebar),
      switchRow('Courses in left sidebar', courseNav),
      switchRow(`Search with ${SHORTCUT}`, quickSearch),
    ],
  },
  {
    title: 'Courses',
    rows: [
      switchRow('Time until due', timeUntilDue),
      {
        label: 'Due date reminders',
        permission: PERMISSION,
        // the browser can be allowed them while the system only files them
        // away, which nothing here can see
        hint: "If none appear, allow your browser's notifications in system settings.",
      },
      switchRow('Grade breakdown', gradeBreakdown),
      switchRow('Tidy grades table', tidyGradesTable),
      switchRow('Highlight correct answers in quiz results', quizAnswers),
      switchRow('Hide SensusAccess', hideSensus),
    ],
  },
];

const withOpened = (section: Section): Section[] => [
  section,
  ...section.rows.flatMap((row) => ('rows' in row ? withOpened(row) : [])),
];

// Every section, the ones that open from another section included.
export const pages = sections.flatMap(withOpened);

const rows = pages.flatMap((page) => page.rows);

// Every setting there is: a feature with no row here has nothing to set.
export const settings = [
  ...new Set(rows.flatMap((row) => ('setting' in row ? [row.setting] : []))),
];

// The permissions switches turn on, which go back with the settings.
export const switchedPermissions = rows.flatMap((row) =>
  'permission' in row ? [row.permission] : [],
);
