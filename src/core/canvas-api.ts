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

/**
 * The response's JSON, or undefined when Canvas answers with an error or with
 * what isn't JSON. Throws Unreachable when there's no answer.
 */
export async function canvasAnswer<T>(
  path: string,
  request?: Request,
): Promise<T | undefined> {
  try {
    const response = await canvasFetch(path, request);
    return response.ok ? ((await response.json()) as T) : undefined;
  } catch (cause) {
    // an answer that isn't JSON; one cut off partway fails to be read instead
    if (cause instanceof SyntaxError) return undefined;
    throw new Unreachable({ cause });
  }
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
export function nextPage(
  link: string | null,
  origin = location.origin,
): string | undefined {
  const url = /<([^>]+)>;\s*rel="next"/.exec(link ?? '')?.[1];
  // only ever Canvas's own pages
  return url && new URL(url).origin === origin ? url : undefined;
}

function csrfToken(): string {
  const token = /(?:^|;\s*)_csrf_token=([^;]*)/.exec(document.cookie)?.[1];
  return token ? decodeURIComponent(token) : '';
}
