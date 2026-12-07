// Requests to Canvas's REST API from a content script, made the way Canvas's
// own scripts make them, with the user's session.

// ids as strings (some are past what a JS number holds exactly), and
// application/json, without which Canvas puts `while(1);` in front
export const ACCEPT = 'application/json+canvas-string-ids, application/json';

interface Request {
  method?: 'GET' | 'POST' | 'PUT';
  // sent as the JSON body
  json?: unknown;
}

/** `path` is on this Canvas site (or a full URL Canvas gave, like a next page). */
export function canvasFetch(
  path: string,
  { method = 'GET', json }: Request = {},
): Promise<Response> {
  // A content script's own fetch carries the page's cookies and Origin in
  // both browsers under MV3. (Firefox's MV2-era `content.fetch` doesn't
  // exist in MV3 content scripts: calling it throws.)
  return fetch(new URL(path, location.origin), {
    method,
    headers: {
      Accept: ACCEPT,
      // Canvas checks writes made with the session cookie against this
      // cookie's value, sent back as a header
      ...(method !== 'GET' && { 'X-CSRF-Token': csrfToken() }),
      ...(json !== undefined && { 'Content-Type': 'application/json' }),
    },
    body: json === undefined ? undefined : JSON.stringify(json),
  });
}

/**
 * A request that got no answer from Canvas: the network failed, or the page
 * was left while it was under way, which cuts off what it asked for. Unlike an
 * answer with an error, it says nothing about what Canvas has.
 */
export class Unreachable extends Error {
  constructor(options?: ErrorOptions) {
    super('Canvas could not be reached', options);
    this.name = 'Unreachable';
  }
}

type Get = (url: string) => Promise<Response>;

// One answer from Canvas: its JSON, and the next page, for a list.
interface Answer<T> {
  json: T;
  next?: string;
}

// Canvas's answer to `url` on the site at `origin`, asked for with `get`:
// undefined when Canvas answers with an error or with what isn't JSON. Throws
// Unreachable when there's no answer.
async function fetchAnswer<T>(
  get: Get,
  url: string,
  origin: string,
): Promise<Answer<T> | undefined> {
  try {
    const response = await get(url);
    if (!response.ok) return undefined;
    return {
      json: (await response.json()) as T,
      next: nextPage(response.headers.get('Link'), origin),
    };
  } catch (cause) {
    // an answer that isn't JSON; one cut off partway fails to be read instead
    if (cause instanceof SyntaxError) return undefined;
    throw new Unreachable({ cause });
  }
}

/**
 * The response's JSON, or undefined when Canvas answers with an error or with
 * what isn't JSON. Throws Unreachable when there's no answer.
 */
export async function canvasAnswer<T>(
  path: string,
  request?: Request,
): Promise<T | undefined> {
  const answer = await fetchAnswer<T>(
    (url) => canvasFetch(url, request),
    path,
    location.origin,
  );
  return answer?.json;
}

/**
 * Each page of the list at `url` on the site at `origin`, asked for with
 * `get` while the loop over them goes on: Canvas says where the next is in
 * the Link header. A page Canvas answers with an error ends the list, as
 * undefined. Throws Unreachable when a page gets no answer.
 */
export async function* canvasPages<T>(
  url: string,
  {
    get = canvasFetch,
    origin = location.origin,
  }: { get?: Get; origin?: string } = {},
): AsyncGenerator<T[] | undefined> {
  let next: string | undefined = url;
  while (next) {
    const answer: Answer<T[]> | undefined = await fetchAnswer(
      get,
      next,
      origin,
    );
    yield answer?.json;
    next = answer?.next;
  }
}

/** What `loading` gives, or `fallback` when Canvas can't be reached. */
export function orIfUnreachable<T, F>(
  loading: Promise<T>,
  fallback: F,
): Promise<T | F> {
  return loading.catch((error: unknown) => {
    if (error instanceof Unreachable) return fallback;
    throw error;
  });
}

/**
 * `load`, run the first time it's called in a page, and what it gave from
 * then on. A failure, as when Canvas can't be reached, isn't kept: the next
 * call runs it again.
 */
export function oncePerPage<T>(load: () => Promise<T>): () => Promise<T> {
  let loading: Promise<T> | undefined;
  return () =>
    (loading ??= load().catch((error: unknown) => {
      loading = undefined;
      throw error;
    }));
}

/** The response's JSON, or undefined when the request fails in any way. */
export async function canvasJson<T>(
  path: string,
  request?: Request,
): Promise<T | undefined> {
  try {
    return await canvasAnswer<T>(path, request);
  } catch {
    return undefined;
  }
}

/** The next page of a list on the Canvas site at `origin`, from a Link header. */
function nextPage(link: string | null, origin: string): string | undefined {
  const url = /<([^>]+)>;\s*rel="next"/.exec(link ?? '')?.[1];
  // only ever Canvas's own pages
  return url && new URL(url).origin === origin ? url : undefined;
}

function csrfToken(): string {
  const token = /(?:^|;\s*)_csrf_token=([^;]*)/.exec(document.cookie)?.[1];
  return token ? decodeURIComponent(token) : '';
}
