// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  canvasAnswer,
  canvasJson,
  canvasPages,
  oncePerPage,
  orIfUnreachable,
  Unreachable,
} from './canvas-api';

// what fetch does: answer, or throw, as it does when the request is cut off
const fetchGives = (answer: Response | Error) => {
  vi.stubGlobal(
    'fetch',
    vi.fn(() =>
      answer instanceof Error
        ? Promise.reject(answer)
        : Promise.resolve(answer),
    ),
  );
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('canvasAnswer', () => {
  it("is Canvas's JSON", async () => {
    fetchGives(new Response('{"id":"1"}'));
    expect(await canvasAnswer('/api/v1/users/self')).toEqual({ id: '1' });
  });

  it('is nothing when Canvas answers with an error, or with what is not JSON', async () => {
    fetchGives(new Response('{}', { status: 500 }));
    expect(await canvasAnswer('/api/v1/users/self')).toBeUndefined();
    fetchGives(new Response('<html>'));
    expect(await canvasAnswer('/api/v1/users/self')).toBeUndefined();
  });

  it('throws when there is no answer, as when the page is left while it is asked for', async () => {
    fetchGives(new TypeError('Failed to fetch'));
    await expect(canvasAnswer('/api/v1/users/self')).rejects.toBeInstanceOf(
      Unreachable,
    );
  });

  it('throws when the answer is cut off partway through', async () => {
    const cutOff = new ReadableStream({
      start(controller) {
        controller.enqueue(new TextEncoder().encode('{"id":'));
        controller.error(new TypeError('network error'));
      },
    });
    fetchGives(new Response(cutOff));
    await expect(canvasAnswer('/api/v1/users/self')).rejects.toBeInstanceOf(
      Unreachable,
    );
  });
});

describe('canvasJson', () => {
  it('is nothing when there is no answer', async () => {
    fetchGives(new TypeError('Failed to fetch'));
    expect(await canvasJson('/api/v1/users/self')).toBeUndefined();
  });
});

describe('canvasPages', () => {
  const ORIGIN = 'https://school.test';
  const FIRST = `${ORIGIN}/api/v1/users/self/history`;
  const SECOND = `${FIRST}?page=2`;
  // the pages listed, given Canvas's answer to each by its URL
  const pagesOf = async (answers: Record<string, () => Response>) => {
    const pages: unknown[] = [];
    // no answer for any other, as when the page is left
    const get = (url: string) => {
      const answer = answers[url];
      return answer
        ? Promise.resolve(answer())
        : Promise.reject(new TypeError('Failed to fetch'));
    };
    for await (const page of canvasPages(FIRST, { get, origin: ORIGIN })) {
      pages.push(page);
    }
    return pages;
  };
  const listing = (items: string, next?: string) => () =>
    new Response(items, {
      headers: next ? { Link: `<${next}>; rel="next"` } : {},
    });

  it("gives each page, following Canvas's Link header on its own site only", async () => {
    expect(
      await pagesOf({
        [FIRST]: listing('[1]', SECOND),
        [SECOND]: listing('[2]', 'https://elsewhere.test/x'),
      }),
    ).toEqual([[1], [2]]);
  });

  it('ends at a page Canvas answers with an error', async () => {
    expect(
      await pagesOf({
        [FIRST]: listing('[1]', SECOND),
        [SECOND]: () => new Response('', { status: 500 }),
      }),
    ).toEqual([[1], undefined]);
  });

  it('throws when a page gets no answer', async () => {
    await expect(
      pagesOf({ [FIRST]: listing('[1]', SECOND) }),
    ).rejects.toBeInstanceOf(Unreachable);
  });
});

describe('orIfUnreachable', () => {
  it('gives the fallback only when Canvas can not be reached', async () => {
    expect(await orIfUnreachable(Promise.resolve(1), 0)).toBe(1);
    expect(await orIfUnreachable(Promise.reject(new Unreachable()), 0)).toBe(0);
    await expect(
      orIfUnreachable(Promise.reject(new RangeError()), 0),
    ).rejects.toBeInstanceOf(RangeError);
  });
});

describe('oncePerPage', () => {
  it('keeps what it gave, but not a failure', async () => {
    const load = vi
      .fn<() => Promise<number>>()
      .mockRejectedValueOnce(new Unreachable())
      .mockResolvedValueOnce(1);
    const once = oncePerPage(load);
    await expect(once()).rejects.toBeInstanceOf(Unreachable);
    expect(await once()).toBe(1);
    expect(await once()).toBe(1);
    expect(load).toHaveBeenCalledTimes(2);
  });
});
