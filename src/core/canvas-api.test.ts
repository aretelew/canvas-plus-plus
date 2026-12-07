// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { canvasAnswer, canvasJson, Unreachable } from './canvas-api';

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
