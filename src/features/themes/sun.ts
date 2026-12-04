// Whether the sun is up, worked out on the device from a place and the time:
// the sun's height in the sky by the US Naval Observatory's low-precision
// formulas (good to about a hundredth of a degree, a few seconds of sunset).
// Nothing is asked of any server.

/** Latitude and longitude in degrees, north and east positive. */
export type Place = { lat: number; lon: number };

const RAD = Math.PI / 180;
const MINUTE = 60_000;
const DAY = 86_400_000;

// Sunrise and sunset by the usual rule: the sun's center 50' below the
// horizon, for its radius and the air bending its light.
const HORIZON = -0.833;

/** The sun's height above the horizon at `place` at `time`, in degrees. */
function sunElevation(time: Date, { lat, lon }: Place): number {
  // days since 2000-01-01 12:00 UTC
  const d = time.getTime() / DAY - 10_957.5;
  const meanAnomaly = (357.529 + 0.98560028 * d) * RAD;
  const meanLongitude = 280.459 + 0.98564736 * d;
  const longitude =
    (meanLongitude +
      1.915 * Math.sin(meanAnomaly) +
      0.02 * Math.sin(2 * meanAnomaly)) *
    RAD;
  const obliquity = (23.439 - 0.00000036 * d) * RAD;
  const rightAscension = Math.atan2(
    Math.cos(obliquity) * Math.sin(longitude),
    Math.cos(longitude),
  );
  const declination = Math.asin(Math.sin(obliquity) * Math.sin(longitude));
  // Greenwich sidereal time, in degrees
  const sidereal = (18.697374558 + 24.06570982441908 * d) * 15;
  const hourAngle = (sidereal + lon) * RAD - rightAscension;
  return (
    Math.asin(
      Math.sin(lat * RAD) * Math.sin(declination) +
        Math.cos(lat * RAD) * Math.cos(declination) * Math.cos(hourAngle),
    ) / RAD
  );
}

export function isSunDown(time: Date, place: Place): boolean {
  return sunElevation(time, place) < HORIZON;
}

/** The next sunrise or sunset after `time`, to the minute; none within two
 * days, as in a polar night or midnight sun. */
export function nextSunChange(time: Date, place: Place): Date | undefined {
  const down = isSunDown(time, place);
  // Stepping 20 minutes at a time only misses a day or night shorter than
  // that, which happens a few days a year near the polar circles.
  const step = 20 * MINUTE;
  const start = time.getTime();
  let before = start;
  for (let after = start + step; after <= start + 2 * DAY; after += step) {
    if (isSunDown(new Date(after), place) !== down) {
      while (after - before > MINUTE) {
        const middle = (before + after) / 2;
        if (isSunDown(new Date(middle), place) === down) before = middle;
        else after = middle;
      }
      return new Date(Math.ceil(after / MINUTE) * MINUTE);
    }
    before = after;
  }
  return undefined;
}
