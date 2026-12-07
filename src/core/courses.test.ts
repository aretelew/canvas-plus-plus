import { describe, expect, it, vi } from 'vitest';
import { canvasAnswer, Unreachable } from './canvas-api';
import { loadCourseColors, loadCourses, type Course } from './courses';

vi.mock('./canvas-api', async (original) => ({
  ...(await original<typeof import('./canvas-api')>()),
  canvasAnswer: vi.fn(),
}));

// Each loader is asked for once per page, so each test asks Canvas in turn:
// first with no answer, then with one, then not at all.
const askedFor = (start: string) =>
  vi.mocked(canvasAnswer).mock.calls.filter(([path]) => path.startsWith(start))
    .length;

describe('loadCourses', () => {
  it("asks again, rather than keeping none for the page, when Canvas can't be reached", async () => {
    const courses: Course[] = [{ id: '1', name: 'Robots' }];
    vi.mocked(canvasAnswer).mockRejectedValueOnce(new Unreachable());
    await expect(loadCourses()).rejects.toBeInstanceOf(Unreachable);

    vi.mocked(canvasAnswer).mockResolvedValueOnce(courses);
    expect(await loadCourses()).toEqual(courses);
    expect(await loadCourses()).toEqual(courses);
    expect(askedFor('/api/v1/courses')).toBe(2);
  });
});

describe('loadCourseColors', () => {
  it("asks again, rather than keeping none for the page, when Canvas can't be reached", async () => {
    vi.mocked(canvasAnswer).mockRejectedValueOnce(new Unreachable());
    await expect(loadCourseColors()).rejects.toBeInstanceOf(Unreachable);

    vi.mocked(canvasAnswer).mockResolvedValueOnce({
      custom_colors: { course_1: '#123456', user_7: '#ffffff' },
    });
    const colors = new Map([['1', '#123456']]);
    expect(await loadCourseColors()).toEqual(colors);
    expect(await loadCourseColors()).toEqual(colors);
    expect(askedFor('/api/v1/users/self/colors')).toBe(2);
  });
});
