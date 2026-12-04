import { storage } from '#imports';
import { looksLikeCanvas } from './detect';

// how many sites are kept
const KEEP = 3;

/** The Canvas sites last opened on this device, as origins
 * (`https://canvas.case.edu`), most recent first: the popup links to them
 * from pages that aren't Canvas. */
export const visitedSites = storage.defineItem<string[]>('local:visitedSites', {
  fallback: [],
});

/** `sites` with `origin` moved to the front, `KEEP` at most. */
export function withVisit(sites: string[], origin: string): string[] {
  return [origin, ...sites.filter((site) => site !== origin)].slice(0, KEEP);
}

/** The Canvas sites to link to, `KEEP` at most: those last opened first,
 * then those open in tabs now, then the custom domains turned on, so a site
 * opened before canvas++ started noting them is there too. */
export function canvasSites(
  visited: string[],
  open: string[],
  domains: string[],
): string[] {
  const origins = [
    ...visited,
    ...open,
    ...domains.map((d) => new URL(d).origin),
  ];
  return [...new Set(origins)].slice(0, KEEP);
}

/** Notes the page's site once it has loaded, if it's a Canvas page and not a
 * frame in one. Run from the content script. */
export function noteVisit(): void {
  if (window !== window.top) return;
  const note = async () => {
    if (!looksLikeCanvas()) return;
    const sites = await visitedSites.getValue();
    // most loads are on the site last opened: nothing to write
    if (sites[0] === location.origin) return;
    await visitedSites.setValue(withVisit(sites, location.origin));
  };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => void note(), {
      once: true,
    });
  } else {
    void note();
  }
}
