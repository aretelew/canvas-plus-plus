import { PLACES } from './places';
import type { Place } from './sun';

/** Roughly where the device is, from its time zone alone: the place the zone
 * is named after (America/Chicago is Chicago). That's off by however far the
 * user is from it, so sunset can come half an hour or more before or after
 * the real one, which is close enough to change a theme by. A zone with no
 * place, like UTC, gets the equator at the longitude its offset from UTC
 * (minutes, east positive) gives, where the sun sets around 6pm. */
export function placeOfTimeZone(zone: string, utcOffsetMinutes: number): Place {
  const [lat, lon] = PLACES[zone] ?? [0, utcOffsetMinutes / 4];
  return { lat, lon };
}
