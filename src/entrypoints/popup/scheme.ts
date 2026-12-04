import { useState } from 'react';

// The popup's own light or dark: the system's, or one the user picked over
// it. Kept in the popup's localStorage rather than extension storage: that's
// read at once, so the popup opens in it without a flash. Per device, like the
// system's setting it stands in for.

export type Scheme = 'system' | 'light' | 'dark';

// the order the header's button steps through them
const ORDER: Scheme[] = ['system', 'light', 'dark'];

const KEY = 'canvas++:popup-scheme';

function stored(): Scheme {
  const value = localStorage.getItem(KEY);
  return value === 'light' || value === 'dark' ? value : 'system';
}

// Puts the picked one on the page, or leaves it to the system (ui.css).
export function applyScheme(scheme = stored()): void {
  if (scheme === 'system') delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = `cpp-${scheme}`;
}

/** The scheme picked, and a way to step to the next. */
export function useScheme(): [Scheme, () => void] {
  const [scheme, setScheme] = useState(stored);
  const step = () => {
    const next = ORDER[(ORDER.indexOf(scheme) + 1) % ORDER.length] ?? 'system';
    if (next === 'system') localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, next);
    applyScheme(next);
    setScheme(next);
  };
  return [scheme, step];
}
