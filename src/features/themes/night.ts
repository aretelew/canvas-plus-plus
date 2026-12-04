import { readMirror, writeMirror } from '@/core/page-mirror';
import { sunPlace } from './storage';
import { isSunDown, nextSunChange, type Place } from './sun';

// a copy of the place in the page's localStorage ("lat,lon"), so a page that's
// dark after sunset is dark from the first paint (see page-mirror.ts)
const MIRROR_KEY = 'canvas++:sun-place';

export type Night = { isNight(): boolean; stop(): void };

/** Whether the sun is down where the device is, for the 'sun' theme choice:
 * like a media query the system doesn't have. `onChange` runs at sunset and
 * sunrise, and when the place changes it. Until the background has saved a
 * place (background.ts) it's day. */
export function watchNight(onChange: () => void): Night {
  let place = mirroredPlace();
  let night = false;
  let sunChange: ReturnType<typeof setTimeout> | undefined;
  let stopped = false;

  // Works out whether it's night now and sets a timer for the next change;
  // says whether it changed.
  const check = (): boolean => {
    clearTimeout(sunChange);
    const now = new Date();
    const was = night;
    night = place !== null && isSunDown(now, place);
    const next = place && nextSunChange(now, place);
    if (next) sunChange = setTimeout(recheck, next.getTime() - now.getTime());
    return night !== was;
  };
  const recheck = () => {
    if (check()) onChange();
  };
  // A hidden tab's timers can run late, so a tab coming back checks again.
  const onVisible = () => {
    if (!document.hidden) recheck();
  };
  const setPlace = (next: Place | null) => {
    if (stopped) return;
    place = next;
    writeMirror(
      MIRROR_KEY,
      next ? `${String(next.lat)},${String(next.lon)}` : undefined,
    );
    recheck();
  };

  check();
  document.addEventListener('visibilitychange', onVisible);
  void sunPlace.getValue().then(setPlace);
  const unwatch = sunPlace.watch(setPlace);
  return {
    isNight: () => night,
    stop() {
      stopped = true;
      clearTimeout(sunChange);
      document.removeEventListener('visibilitychange', onVisible);
      unwatch();
    },
  };
}

function mirroredPlace(): Place | null {
  const [lat, lon] = readMirror(MIRROR_KEY)?.split(',').map(Number) ?? [];
  return lat !== undefined &&
    lon !== undefined &&
    Number.isFinite(lat) &&
    Number.isFinite(lon)
    ? { lat, lon }
    : null;
}
