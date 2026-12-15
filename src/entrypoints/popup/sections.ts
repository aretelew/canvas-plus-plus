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
import {
  type Theme,
  themeChoice,
  themeSchedule,
} from '@/features/themes/storage';
import type { IconName } from './icons';

export type Item<T> = WxtStorageItem<T, Record<string, unknown>>;

// A switch for a feature, on while its setting is.
export type SwitchRow = { label: string; setting: Item<boolean> };

// A switch for something the browser grants, on while it's granted: switching
// it on asks the user for it, and off gives it back. The hint shows from an
// info button after its label.
export type PermissionRow = {
  label: string;
  permission: 'notifications';
  hint?: string;
};

export type Row = SwitchRow | PermissionRow;

// A section of switches, listed down the popup's side with its icon.
export type Section = { title: string; icon: IconName; rows: Row[] };

const row = (label: string, setting: Item<boolean>): SwitchRow => ({
  label,
  setting,
});

// The sections after the themes, grouped by the part of Canvas they change.
export const sections: Section[] = [
  {
    title: 'Dashboard',
    icon: 'dashboard',
    rows: [
      row('Grades on cards', cardGrades),
      row('Assignments on cards', cardAssignments),
    ],
  },
  {
    title: 'Navigation',
    icon: 'navigation',
    rows: [
      row('Courses in left sidebar', courseNav),
      row('Hide school logo', hideLogo),
      row('Tidy To Do list', tidySidebar),
      row(`Search with ${SHORTCUT}`, quickSearch),
    ],
  },
  {
    title: 'Due dates',
    icon: 'due',
    rows: [
      row('Time until due', timeUntilDue),
      {
        label: 'Due date reminders',
        permission: PERMISSION,
        // the browser can be allowed them while the system only files them
        // away, which nothing here can see
        hint: "If none appear, allow your browser's notifications in system settings.",
      },
    ],
  },
  {
    title: 'Grades',
    icon: 'grades',
    rows: [
      row('Grade breakdown', gradeBreakdown),
      row('Tidy grades table', tidyGradesTable),
      row('Highlight correct answers in quiz results', quizAnswers),
    ],
  },
  {
    title: 'Clean up',
    icon: 'cleanUp',
    rows: [
      row('Hide footer', hideFooter),
      row('Hide SensusAccess', hideSensus),
    ],
  },
];

// Each theme's name and the colors its dot shows: its page and its links, as
// features/themes/theme.css sets them (--cpp-bg, --cpp-link); keep the two in
// step.
export const themes: {
  theme: Theme;
  name: string;
  bg: string;
  accent: string;
}[] = [
  {
    theme: 'dark',
    name: 'Dark',
    bg: '#15171c',
    accent: '#8ab4ff',
  },
  {
    theme: 'oled',
    name: 'OLED',
    bg: '#000000',
    accent: '#8ab4ff',
  },
  {
    theme: 'ember',
    name: 'Ember',
    bg: '#1b1714',
    accent: '#f4a84e',
  },
  {
    theme: 'nord',
    name: 'Nord',
    bg: '#2e3440',
    accent: '#8fc7d6',
  },
  {
    theme: 'rose',
    name: 'Rosé Pine',
    bg: '#191724',
    accent: '#c4a7e7',
  },
  {
    theme: 'dracula',
    name: 'Dracula',
    bg: '#282a36',
    accent: '#ff92d0',
  },
  {
    theme: 'everforest',
    name: 'Everforest',
    bg: '#2d353b',
    accent: '#b4cd8c',
  },
  {
    theme: 'sea',
    name: 'Deep Sea',
    bg: '#0f1f24',
    accent: '#5fd0c5',
  },
  {
    theme: 'tokyo',
    name: 'Tokyo Night',
    bg: '#1a1b26',
    accent: '#7aa2f7',
  },
  {
    theme: 'oxocarbon',
    name: 'Oxocarbon',
    bg: '#161616',
    accent: '#ff7eb6',
  },
  {
    theme: 'poimandres',
    name: 'Poimandres',
    bg: '#1b1e28',
    accent: '#5de4c7',
  },
  {
    theme: 'pink',
    name: 'Olivia Pink',
    bg: '#ffe3ec',
    accent: '#b0124f',
  },
];

const rows = sections.flatMap((section) => section.rows);

// Every setting there is: a feature with no row here has nothing to set.
export const settings = [
  themeChoice,
  themeSchedule,
  ...rows.flatMap((row) => ('setting' in row ? [row.setting] : [])),
];

// The permissions switches turn on, which go back with the settings.
export const switchedPermissions = rows.flatMap((row) =>
  'permission' in row ? [row.permission] : [],
);
