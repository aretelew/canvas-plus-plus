import { type ReactNode, useEffect, useId, useState } from 'react';
import { browser } from '#imports';
import { looksLikeCanvas } from '@/features/domains/detect';
import {
  customDomains,
  openCanvasSites,
  isBuiltIn,
  sitePattern,
} from '@/features/domains/domains';
import { canvasSites, visitedSites } from '@/features/domains/visited';
import { External, TriangleAlert } from './icons';

// The current tab's site: Canvas on a school's own domain, turned on or not
// yet; a page that isn't Canvas, where canvas++ does nothing (no host for a
// page without one, like a new tab); or null on Instructure's own Canvas,
// where it always runs, and in the popup opened as a page of its own.
export type Site =
  | { status: 'offer' | 'on'; host: string; pattern: string }
  | { status: 'off'; host?: string }
  | null;

// What the popup knows of the sites: the current tab's, the custom domains
// turned on, and the Canvas sites to link to from a page that isn't Canvas.
// Read together, so they never disagree in a render.
export type Sites = { site: Site; domains: string[]; visited: string[] };

// opening the popup grants access to this tab (activeTab), enough to look
async function isCanvas(tabId: number): Promise<boolean> {
  const [injection] = await browser.scripting
    .executeScript({ target: { tabId }, func: looksLikeCanvas })
    .catch(() => []);
  return injection?.result === true;
}

// The site of the tab `url` is open in, `domains` the custom ones turned on.
// `canvas` looks at the page, once at most.
async function siteOf(
  url: string | undefined,
  domains: string[],
  canvas: () => Promise<boolean>,
): Promise<Site> {
  if (!url) return { status: 'off' };
  if (isBuiltIn(url) || url.startsWith(browser.runtime.getURL('/'))) {
    return null;
  }
  const { protocol, host } = new URL(url);
  if (protocol === 'http:') return { status: 'off', host };
  if (protocol !== 'https:') return { status: 'off' };
  const pattern = sitePattern(url);
  if (domains.includes(pattern)) return { status: 'on', host, pattern };
  return (await canvas())
    ? { status: 'offer', host, pattern }
    : { status: 'off', host };
}

// The sites, undefined until they're known, and a way to enable canvas++ on
// the current tab's.
export function useSites(): [Sites | undefined, () => void] {
  const [sites, setSites] = useState<Sites>();

  // again whenever a site is enabled or removed, here, from the settings or
  // from the browser's own menu, so the popup follows without reopening
  useEffect(() => {
    const tab = browser.tabs
      .query({ active: true, currentWindow: true })
      .then(([current]) => current);
    // looked at once, the first time the tab's site isn't turned on
    let looked: Promise<boolean> | undefined;
    // a load that a later one overtook is dropped
    let latest = 0;
    const load = async () => {
      const run = ++latest;
      const [current, domains, visited] = await Promise.all([
        tab,
        customDomains(),
        visitedSites.getValue(),
      ]);
      const [site, open] = await Promise.all([
        siteOf(current?.url, domains, () => {
          const id = current?.id;
          looked ??= id === undefined ? Promise.resolve(false) : isCanvas(id);
          return looked;
        }),
        openCanvasSites(domains),
      ]);
      if (run === latest) {
        setSites({
          site,
          domains,
          visited: canvasSites(visited, open, domains),
        });
      }
    };
    const reload = () => void load();
    reload();
    browser.permissions.onAdded.addListener(reload);
    browser.permissions.onRemoved.addListener(reload);
    return () => {
      latest = Number.NaN;
      browser.permissions.onAdded.removeListener(reload);
      browser.permissions.onRemoved.removeListener(reload);
    };
  }, []);

  const enable = () => {
    if (sites?.site?.status !== 'offer') return;
    // first thing in the click: Firefox only allows it from a user action, and
    // may close the popup for its prompt. Once granted, onAdded loads the
    // sites again.
    void browser.permissions.request({ origins: [sites.site.pattern] });
  };

  return [sites, enable];
}

// The whole popup under its header, in place of the sections, while canvas++
// isn't enabled on the Canvas in the current tab: none of them would change
// it until it is.
export function SiteAsk({
  host,
  onEnable,
}: {
  host: string;
  onEnable: () => void;
}) {
  return (
    <Splash label="Not on here yet" heading={host} mono>
      <button
        type="button"
        className="btn btn-primary btn-sm min-w-40 text-sm"
        aria-label={`Enable canvas++ on ${host}`}
        onClick={onEnable}
      >
        Enable canvas++
      </button>
    </Splash>
  );
}

// Across the popup under its header, over the sections, on a page that isn't
// Canvas: they still apply on Canvas, but nothing here changes. Red, so it
// isn't missed. It covers the header's line with its own.
export function NotCanvas({ host }: { host?: string }) {
  return (
    <p className="relative -mt-px flex h-9 shrink-0 items-center gap-2 border-y border-error/40 bg-error/12 px-4 text-[13px] font-semibold text-error">
      <TriangleAlert />
      {host ? (
        <>
          Doesn’t work on
          {/* a long host is cut short rather than wrapped */}
          <span className="min-w-0 truncate font-mono">{host}</span>
        </>
      ) : (
        'Doesn’t work on this page'
      )}
    </p>
  );
}

// The whole popup under its header, on a page that isn't Canvas, saying so.
// The settings are a click away, as they still apply on Canvas; `visited`,
// the user's Canvas sites, are links to go back to.
export function NotCanvasPage({
  host,
  visited,
  onSettings,
}: {
  host?: string;
  visited: string[];
  onSettings: () => void;
}) {
  return (
    <Splash
      label="Not a Canvas page"
      heading={host ?? 'This page'}
      mono={host !== undefined}
    >
      {visited.length > 0 ? (
        <>
          <p className="mb-1.5 text-xs text-base-content/70">Your Canvas</p>
          <ul className="mb-4.5 flex flex-col gap-1.5">
            {visited.map((origin) => (
              <li key={origin}>
                {/* opens in a tab, which closes the popup */}
                <a
                  href={origin}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-[13px] text-primary hover:underline"
                >
                  <span className="font-mono wrap-anywhere">
                    {new URL(origin).host}
                  </span>
                  <External className="shrink-0" />
                </a>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="mb-3 text-[13px] text-base-content/70">
          canvas++ only works on Canvas.
        </p>
      )}
      <button
        type="button"
        className="cursor-pointer rounded-field border border-base-300 bg-base-100 px-4 py-1.5 text-sm font-semibold hover:bg-base-200"
        onClick={onSettings}
      >
        Open settings
      </button>
    </Splash>
  );
}

// A screen that takes the whole popup under its header: a small `label`, the
// `heading` under it (a host in `mono`), and `children` at the bottom, over
// the name's ++, large and faint.
function Splash({
  label,
  heading,
  mono = false,
  children,
}: {
  label: string;
  heading: string;
  mono?: boolean;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <section
      aria-labelledby={id}
      className="relative flex min-h-0 flex-1 flex-col overflow-hidden px-6 pt-7 pb-6"
    >
      {/* only to look at */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 right-5.5 -translate-y-1/2 text-[150px] leading-none font-extrabold tracking-[-6px] text-primary/10 select-none"
      >
        ++
      </span>
      <p className="relative text-[13px] text-base-content/70">{label}</p>
      {/* hosts have no spaces to wrap at, and some are long */}
      <h2
        id={id}
        className={`relative mt-1.5 text-xl font-semibold wrap-anywhere ${mono ? 'font-mono' : ''}`}
      >
        {heading}
      </h2>
      <div className="relative mt-auto flex flex-col items-start">
        {children}
      </div>
    </section>
  );
}
