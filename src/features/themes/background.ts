import { placeOfTimeZone } from './place';
import { sunPlace } from './storage';

/** Saves roughly where the device is, from its time zone, for pages to take
 * sunsets from. Each time the background starts, which catches a time zone
 * changed by travel soon enough for a theme. */
export async function syncSunPlace(): Promise<void> {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const place = placeOfTimeZone(zone, -new Date().getTimezoneOffset());
  const stored = await sunPlace.getValue();
  if (stored?.lat !== place.lat || stored.lon !== place.lon) {
    await sunPlace.setValue(place);
  }
}
