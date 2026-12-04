// Writes src/features/themes/places.ts: for each time zone the browser may
// report, the place the tz database names it after, to whole degrees.
//
//   npm run places
//
// The coordinates come from the tz database's zone.tab (this machine's
// /usr/share/zoneinfo). Browsers don't all report canonical names: Chrome's ICU
// still says "Asia/Calcutta" for Asia/Kolkata. Node has the same ICU, so its
// names are matched to zone.tab's by their zoneinfo files, which an alias
// shares with its zone.

import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

const ZONEINFO = '/usr/share/zoneinfo';

// "+4151-08739" (±DDMM±DDDMM) or "+415100-0873900" (±DDMMSS±DDDMMSS)
function degrees(text: string): [number, number] {
  const [, lat, lon] = /^([+-]\d+)([+-]\d+)$/.exec(text) ?? [];
  if (!lat || !lon) throw new Error(`bad coordinates: ${text}`);
  return [dms(lat, 2), dms(lon, 3)];
}

function dms(text: string, degreeDigits: number): number {
  const sign = text.startsWith('-') ? -1 : 1;
  const digits = text.slice(1);
  const d = Number(digits.slice(0, degreeDigits));
  const m = Number(digits.slice(degreeDigits, degreeDigits + 2));
  const s = Number(digits.slice(degreeDigits + 2) || 0);
  return sign * (d + m / 60 + s / 3600);
}

const fingerprint = (zone: string) =>
  createHash('sha256')
    .update(readFileSync(`${ZONEINFO}/${zone}`))
    .digest('hex');

const places = new Map<string, [number, number]>();
const byFile = new Map<string, [number, number]>();
for (const line of readFileSync(`${ZONEINFO}/zone.tab`, 'utf8').split('\n')) {
  if (!line || line.startsWith('#')) continue;
  const [, coordinates, zone] = line.split('\t');
  if (!coordinates || !zone) continue;
  const [lat, lon] = degrees(coordinates);
  const place: [number, number] = [Math.round(lat), Math.round(lon)];
  places.set(zone, place);
  byFile.set(fingerprint(zone), place);
}

const missing: string[] = [];
for (const zone of Intl.supportedValuesOf('timeZone')) {
  if (places.has(zone)) continue;
  let place;
  try {
    place = byFile.get(fingerprint(zone));
  } catch {
    // no zoneinfo file of that name
  }
  if (place) places.set(zone, place);
  else missing.push(zone);
}

const entries = [...places]
  .sort(([a], [b]) => a.localeCompare(b))
  .map(
    ([zone, [lat, lon]]) => `  '${zone}': [${String(lat)}, ${String(lon)}],`,
  );

writeFileSync(
  new URL('../src/features/themes/places.ts', import.meta.url),
  `// Written by scripts/places.ts from the tz database's zone.tab: each time
// zone and the latitude and longitude of the place it's named after, in whole
// degrees. Don't edit by hand.
export const PLACES: Record<string, [lat: number, lon: number] | undefined> = {
${entries.join('\n')}
};
`,
);
console.log(`${String(places.size)} zones; none for: ${missing.join(', ')}`);
