import { describe, expect, it, vi } from 'vitest';
import { canvasAnswer, Unreachable } from './canvas-api';
import { currentGroups, loadGroups, type CanvasGroup } from './groups';

vi.mock('./canvas-api', async (original) => ({
  ...(await original<typeof import('./canvas-api')>()),
  canvasAnswer: vi.fn(),
}));

describe('currentGroups', () => {
  const group = (id: string, over: Partial<CanvasGroup>): CanvasGroup => ({
    id,
    name: `Group ${id}`,
    can_access: true,
    concluded: false,
    ...over,
  });

  it("keeps the listed courses' groups and those of no course", () => {
    const groups = [
      group('1', { course_id: '1' }),
      group('2', { course_id: '99' }),
      group('3', {}),
      group('4', { course_id: '1', concluded: true }),
      group('5', { course_id: '1', can_access: false }),
    ];
    expect(currentGroups(groups, [{ id: '1' }]).map(({ id }) => id)).toEqual([
      '1',
      '3',
    ]);
  });
});

describe('loadGroups', () => {
  it("asks again, rather than keeping none for the page, when Canvas can't be reached", async () => {
    const groups: CanvasGroup[] = [{ id: '1', name: 'Group 1' }];
    vi.mocked(canvasAnswer).mockRejectedValueOnce(new Unreachable());
    await expect(loadGroups()).rejects.toBeInstanceOf(Unreachable);

    vi.mocked(canvasAnswer).mockResolvedValueOnce(groups);
    expect(await loadGroups()).toEqual(groups);
    // kept for the page from then on
    expect(await loadGroups()).toEqual(groups);
    expect(canvasAnswer).toHaveBeenCalledTimes(2);
  });
});
