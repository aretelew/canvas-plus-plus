// @vitest-environment happy-dom
import { browser } from '#imports';
import { describe, expect, it, vi } from 'vitest';
import { canvasAnswer, Unreachable } from '@/core/canvas-api';
import { loadWorks, type Work } from '@/core/planner';
import { loadGroups, type CanvasGroup } from '@/core/groups';
import {
  loadCourseItems,
  type CourseAssignment,
  type CourseItems,
  type CoursePost,
  type ModuleItem,
} from './course-items';
import {
  fetchEntries,
  savedEntries,
  searchEntries,
  type SearchCourse,
} from './data';

vi.mock('@/core/canvas-api', async (original) => ({
  ...(await original<typeof import('@/core/canvas-api')>()),
  canvasAnswer: vi.fn(),
}));
vi.mock('@/core/courses', () => ({
  loadCourseColors: () => Promise.resolve(new Map()),
}));
vi.mock('@/core/groups', async (original) => ({
  ...(await original<typeof import('@/core/groups')>()),
  loadGroups: vi.fn(() => Promise.resolve([])),
}));
vi.mock('@/core/planner', () => ({
  loadWorks: vi.fn(() => Promise.resolve([])),
}));
vi.mock('./course-items', () => ({ loadCourseItems: vi.fn() }));

// the fake browser has no manifest, which what's saved is kept with
vi.spyOn(browser.runtime, 'getManifest').mockReturnValue({
  manifest_version: 3,
  name: 'x',
  version: '1.0.0',
});

const NOW = new Date('2026-10-14T12:00:00Z');
const inDays = (days: number) =>
  new Date(NOW.getTime() + days * 24 * 60 * 60 * 1000);

const tab = (id: string, label: string, course = '1', hidden?: boolean) => ({
  id,
  label,
  html_url: `/courses/${course}/${id}`,
  hidden,
});

const COURSES: SearchCourse[] = [
  {
    id: '2',
    name: 'Robots',
    original_name: 'Intro to Robotics',
    course_code: 'CSDS 373',
    tabs: [tab('home', 'Home', '2'), tab('grades', 'Grades', '2')],
  },
  {
    id: '1',
    name: 'Intro to Operating Systems',
    course_code: 'CSDS 338',
    tabs: [
      tab('home', 'Home'),
      tab('modules', 'Modules'),
      tab('people', 'People', '1', true),
    ],
  },
  { id: '3', name: 'Old Course', course_code: 'OLD 100', concluded: true },
];

const COLORS = new Map([['1', '#e1185c']]);

const work = (title: string, due: Date, over: Partial<Work> = {}): Work => ({
  title,
  url: `/courses/1/assignments/${title}`,
  due,
  done: false,
  courseId: '1',
  courseName: 'Intro to Operating Systems',
  target: { plannable_type: 'assignment', plannable_id: '1' },
  ...over,
});

const group = (over: Partial<CanvasGroup>): CanvasGroup => ({
  id: '7',
  name: 'Lab team',
  can_access: true,
  concluded: false,
  ...over,
});

const assignment = (
  id: string,
  due?: Date,
  courseId = '1',
): CourseAssignment => ({
  id,
  courseId,
  name: `Assignment ${id}`,
  kind: 'assignment',
  url: `/courses/${courseId}/assignments/${id}`,
  due: due?.toISOString(),
  pending: true,
});

const moduleItem = (
  id: string,
  over: Partial<ModuleItem> = {},
): ModuleItem => ({
  courseId: '1',
  title: `Item ${id}`,
  kind: 'page',
  module: 'Week 1',
  url: `/courses/${over.courseId ?? '1'}/modules/items/${id}`,
  ...over,
});

const entries = (
  over: {
    works?: Work[];
    groups?: CanvasGroup[];
    assignments?: CourseAssignment[];
    moduleItems?: ModuleItem[];
    posts?: CoursePost[];
  } = {},
) =>
  searchEntries(
    {
      courses: COURSES,
      assignments: over.assignments ?? [],
      moduleItems: over.moduleItems ?? [],
      posts: over.posts ?? [],
      groups: over.groups ?? [],
      colors: COLORS,
      works: over.works ?? [],
    },
    NOW,
  );

describe('searchEntries', () => {
  it('lists the current courses by the names the sidebar gives them, to start with', () => {
    const courses = entries().filter(({ href }) =>
      /^\/courses\/\d$/.test(href),
    );
    expect(courses).toEqual([
      {
        title: 'CSDS 338',
        href: '/courses/1',
        kind: 'course',
        also: ['Intro to Operating Systems', 'CSDS 338'],
        color: '#e1185c',
        start: true,
      },
      {
        title: 'Robots',
        href: '/courses/2',
        kind: 'course',
        also: ['Intro to Robotics', 'CSDS 373'],
        start: true,
      },
      {
        title: 'OLD 100',
        href: '/courses/3',
        kind: 'course',
        also: ['Old Course', 'OLD 100'],
      },
    ]);
  });

  it("lists each current course's pages but its home page and hidden ones", () => {
    const pages = entries().filter(({ href }) =>
      /^\/courses\/\d\/\w+$/.test(href),
    );
    expect(pages.map(({ title, where }) => `${title}, ${where ?? ''}`)).toEqual(
      ['Modules, CSDS 338', 'Grades, Robots'],
    );
    expect(entries().find(({ title }) => title === 'Grades')).toMatchObject({
      href: '/courses/2/grades',
      also: ['Intro to Robotics', 'CSDS 373'],
    });
  });

  it('lists work left to do, soonest first, starting with what is due this week', () => {
    const todo = entries({
      works: [
        work('Later', inDays(10)),
        work('Done', inDays(1), { done: true }),
        work('Note', inDays(1), { url: undefined }),
        work('Soon', inDays(2)),
        work('Late', inDays(-1)),
      ],
    }).filter(({ due }) => due);
    expect(todo.map(({ title, start }) => [title, start])).toEqual([
      ['Late', true],
      ['Soon', true],
      ['Later', false],
    ]);
    expect(todo[0]).toMatchObject({
      where: 'CSDS 338',
      color: '#e1185c',
      due: inDays(-1).toISOString(),
      pending: true,
    });
  });

  it("names work by Canvas's name for a course that isn't listed", () => {
    const [found] = entries({
      works: [work('Quiz', inDays(1), { courseId: '9', courseName: 'Other' })],
    }).filter(({ due }) => due);
    expect(found?.where).toBe('Other');
  });

  it('lists the groups of current courses and of none', () => {
    const groups = entries({
      groups: [
        group({ course_id: '1' }),
        group({ id: '8', name: 'Club' }),
        group({ id: '9', name: 'Old team', course_id: '3' }),
      ],
    }).filter(({ href }) => href.startsWith('/groups/'));
    expect(groups).toEqual([
      {
        title: 'Lab team',
        href: '/groups/7',
        kind: 'group',
        where: 'CSDS 338',
        color: '#e1185c',
      },
      { title: 'Club', href: '/groups/8', kind: 'group' },
    ]);
  });

  it("lists the current courses' assignments after their pages, coming up first, then past, then undated", () => {
    const found = entries({
      assignments: [
        assignment('1'),
        assignment('2', inDays(-10)),
        assignment('3', inDays(5), '2'),
        assignment('4', inDays(-1)),
        assignment('5', inDays(1)),
      ],
    });
    const listed = found.filter(({ title }) => title.startsWith('Assignment'));
    expect(listed.map(({ title }) => title)).toEqual([
      'Assignment 5',
      'Assignment 3',
      'Assignment 4',
      'Assignment 2',
      'Assignment 1',
    ]);
    expect(listed[1]).toEqual({
      title: 'Assignment 3',
      href: '/courses/2/assignments/3',
      kind: 'assignment',
      where: 'Robots',
      due: inDays(5).toISOString(),
      pending: true,
    });
    const at = (title: string) => found.findIndex((e) => e.title === title);
    expect(at('Assignment 5')).toBeGreaterThan(at('Grades'));
  });

  it("finds work by what its assignment's description says, and a module page by its own text", () => {
    const found = entries({
      works: [
        work('Essay', inDays(1), {
          target: { plannable_type: 'assignment', plannable_id: '1' },
        }),
      ],
      assignments: [
        { ...assignment('1'), text: 'Write about a poem' },
        { ...assignment('2'), text: 'Solve the set' },
      ],
      moduleItems: [
        moduleItem('5', { title: 'Syllabus', text: 'Office hours' }),
      ],
    });
    const textOf = (title: string) =>
      found.find((entry) => entry.title === title)?.text;
    expect(textOf('Essay')).toBe('Write about a poem');
    expect(textOf('Assignment 2')).toBe('Solve the set');
    expect(textOf('Syllabus')).toBe('Office hours');
  });

  it('leaves out assignments the To Do lists, but not finished ones', () => {
    const target = (id: string) => ({
      plannable_type: 'assignment',
      plannable_id: id,
    });
    const titles = entries({
      works: [
        work('Quiz 1', inDays(1), { target: target('1') }),
        work('Essay', inDays(1), { target: target('2'), done: true }),
      ],
      assignments: [assignment('1'), assignment('2')],
    }).map(({ title }) => title);
    expect(titles).toContain('Quiz 1');
    expect(titles).not.toContain('Assignment 1');
    expect(titles).toContain('Assignment 2');
  });

  it('lists the module items after the dated assignments, found by their module too', () => {
    const found = entries({
      assignments: [assignment('1', inDays(-1))],
      moduleItems: [
        moduleItem('5', { title: 'Lecture 5', module: 'Week 3' }),
        moduleItem('6', { courseId: '2' }),
      ],
    });
    const items = found.filter(({ href }) => href.includes('/modules/items/'));
    expect(items).toEqual([
      {
        title: 'Item 6',
        href: '/courses/2/modules/items/6',
        kind: 'page',
        also: ['Week 1'],
        where: 'Robots',
      },
      {
        title: 'Lecture 5',
        href: '/courses/1/modules/items/5',
        kind: 'page',
        also: ['Week 3'],
        where: 'CSDS 338',
        color: '#e1185c',
      },
    ]);
    const at = (title: string) => found.findIndex((e) => e.title === title);
    expect(at('Item 6')).toBeGreaterThan(at('Assignment 1'));
    expect(at('Lecture 5')).toBeLessThan(at('OLD 100'));
  });

  it('lists the undated assignments and module items together, newest first, and what comes later first when they tie', () => {
    const available = (days: number) => inDays(days).toISOString();
    const titles = entries({
      assignments: [
        { ...assignment('1'), available: available(-30) },
        { ...assignment('2'), available: available(-2) },
        assignment('3', inDays(-60)),
      ],
      moduleItems: [
        moduleItem('5', { title: 'Week 1 quiz', available: available(-40) }),
        moduleItem('6', { title: 'Week 4 quiz', available: available(-10) }),
        moduleItem('7', { title: 'Week 5 quiz', available: available(-10) }),
        moduleItem('8', { title: 'Undated' }),
      ],
    })
      .map(({ title }) => title)
      .filter((title) => /Assignment|quiz|Undated/.test(title));
    expect(titles).toEqual([
      'Assignment 3',
      'Assignment 2',
      'Week 5 quiz',
      'Week 4 quiz',
      'Assignment 1',
      'Week 1 quiz',
      'Undated',
    ]);
  });

  it('lists the posts after the module items, labeled, dated and found by what they say', () => {
    const found = entries({
      moduleItems: [moduleItem('5')],
      posts: [
        {
          id: '20',
          courseId: '1',
          kind: 'announcement',
          title: 'Room change',
          url: '/courses/1/discussion_topics/20',
          posted: '2026-10-23T15:00:00Z',
          text: 'The midterm is in Room 12',
        },
      ],
    });
    const at = (title: string) => found.findIndex((e) => e.title === title);
    expect(found[at('Room change')]).toEqual({
      title: 'Room change',
      href: '/courses/1/discussion_topics/20',
      kind: 'announcement',
      also: ['announcements'],
      posted: '2026-10-23T15:00:00Z',
      text: 'The midterm is in Room 12',
      where: 'CSDS 338',
      color: '#e1185c',
    });
    expect(at('Room change')).toBeGreaterThan(at('Item 5'));
    expect(at('Room change')).toBeLessThan(at('OLD 100'));
  });

  it("ends with Canvas's own pages", () => {
    expect(entries().at(-1)).toEqual({
      title: 'Notifications',
      href: '/profile/communication',
      kind: 'section',
    });
  });

  it("marks the To Do's work as what it is: its assignment's kind, else the planner's", () => {
    const kindOf = (title: string) =>
      found.find((entry) => entry.title === title)?.kind;
    const found = entries({
      works: [
        work('Graded quiz', inDays(1), {
          target: { plannable_type: 'assignment', plannable_id: '1' },
        }),
        work('Practice quiz', inDays(1), {
          target: { plannable_type: 'quiz', plannable_id: '2' },
        }),
        work('Reading', inDays(1), {
          target: { plannable_type: 'wiki_page', plannable_id: '3' },
        }),
        work('Chat', inDays(1), {
          target: { plannable_type: 'discussion_topic', plannable_id: '4' },
        }),
        work('Review', inDays(1), {
          target: { plannable_type: 'assessment_request', plannable_id: '5' },
        }),
      ],
      assignments: [{ ...assignment('1'), kind: 'quiz' }],
    });
    expect(
      ['Graded quiz', 'Practice quiz', 'Reading', 'Chat', 'Review'].map(kindOf),
    ).toEqual(['quiz', 'quiz', 'page', 'discussion', 'assignment']);
    expect(kindOf('Grades')).toBe('section');
  });

  it('links only to this site', () => {
    const outside = entries({
      works: [
        work('Elsewhere', inDays(1), { url: 'https://example.com/a' }),
        work('Protocol', inDays(1), { url: '//example.com/a' }),
        work('Script', inDays(1), { url: 'javascript:alert(1)' }),
      ],
      moduleItems: [moduleItem('1', { url: '//example.com/a' })],
    });
    expect(outside.filter(({ due }) => due)).toEqual([]);
    expect(outside.map(({ title }) => title)).not.toContain('Item 1');
  });
});

describe('fetchEntries', () => {
  const WHO = 'A Student';
  const ITEMS: CourseItems = {
    assignments: [assignment('9')],
    moduleItems: [],
    posts: [],
  };

  // Canvas's courses and who the user is; the items come from `items`
  const canvasGives = (items: () => Promise<CourseItems>) => {
    vi.mocked(canvasAnswer).mockImplementation((path) =>
      Promise.resolve(
        path.startsWith('/api/v1/courses') ? COURSES : { id: '7' },
      ),
    );
    vi.mocked(loadCourseItems).mockImplementation(items);
  };

  it("saves what it lists, and keeps what's saved when Canvas can't be reached partway, as when the page is left", async () => {
    localStorage.clear();
    canvasGives(() => Promise.resolve(ITEMS));
    const listed = await fetchEntries(WHO);
    expect(listed?.map(({ title }) => title)).toContain('Assignment 9');

    const cutOff = [
      () => {
        canvasGives(() => Promise.reject(new Unreachable()));
      },
      () => vi.mocked(loadGroups).mockRejectedValueOnce(new Unreachable()),
      () => vi.mocked(loadWorks).mockRejectedValueOnce(new Unreachable()),
    ];
    for (const cut of cutOff) {
      cut();
      expect(await fetchEntries(WHO)).toBeUndefined();
      expect(savedEntries.read(WHO, Date.now())?.value).toEqual(listed);
    }
  });
});
