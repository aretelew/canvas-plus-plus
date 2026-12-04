import { readMirror, writeMirror } from '@/core/page-mirror';
import { type Night, watchNight } from './night';
import { startRecolor, stopRecolor } from './recolor';
import {
  isSchedule,
  isThemeChoice,
  resolveTheme,
  type Schedule,
  type Theme,
  type ThemeChoice,
  themeChoice,
  themeSchedule,
  themeSetting,
  type ThemeSetting,
} from './storage';

// a copy of the theme chosen in the page's localStorage, so it's dark from the
// first paint (see page-mirror.ts): the theme, then its schedule after a colon
// unless it's 'always' ("nord", "nord:sun")
const MIRROR_KEY = 'canvas++:theme';

// A same-origin frame with no URL of its own was written by Canvas's scripts,
// like the Rich Content Editor's (TinyMCE): its body is the user's content,
// saved as it's shown, so tags would end up in their posts. It gets the static
// page colors only.
const writtenByScript = window.frameElement?.hasAttribute('src') === false;

export async function syncThemeToPage(): Promise<void> {
  const systemDark = window.matchMedia('(prefers-color-scheme: dark)');
  let setting: ThemeSetting = { theme: 'off', schedule: 'always' };
  // watched only while the theme follows the sun
  let night: Night | undefined;
  const apply = () => {
    applyTheme(
      resolveTheme(setting, {
        systemDark: systemDark.matches,
        night: night?.isNight() ?? false,
      }),
    );
  };
  const choose = (next: ThemeSetting) => {
    setting = next;
    if (next.theme !== 'off' && next.schedule === 'sun') {
      night ??= watchNight(apply);
    } else {
      night?.stop();
      night = undefined;
    }
    apply();
  };
  // what's stored, as the page last heard it
  let choice: ThemeChoice = 'off';
  let schedule: Schedule = 'always';
  const update = () => {
    const next = themeSetting(choice, schedule);
    choose(next);
    writeMirror(MIRROR_KEY, mirrorOf(next));
  };

  systemDark.addEventListener('change', apply);
  // document.open() (how TinyMCE writes its frame) replaces <html>, theme
  // attribute and all
  new MutationObserver(apply).observe(document, { childList: true });
  choose(mirroredSetting());
  [choice, schedule] = await Promise.all([
    themeChoice.getValue(),
    themeSchedule.getValue(),
  ]);
  update();
  themeChoice.watch((next) => {
    choice = next;
    update();
  });
  themeSchedule.watch((next) => {
    schedule = next;
    update();
  });
}

function applyTheme(theme: Theme | undefined): void {
  const root = document.documentElement;
  if (theme) {
    root.dataset.cppTheme = theme;
    if (!writtenByScript) startRecolor();
  } else {
    delete root.dataset.cppTheme;
    stopRecolor();
  }
}

function mirrorOf({ theme, schedule }: ThemeSetting): string | undefined {
  if (theme === 'off') return undefined;
  return schedule === 'always' ? theme : `${theme}:${schedule}`;
}

// The copy is the setting, not the theme it gave, so the first paint checks the
// system as it is now. A copy from before the schedule had a setting of its
// own is an old choice alone, like "system".
function mirroredSetting(): ThemeSetting {
  const [choice, schedule = 'always'] =
    readMirror(MIRROR_KEY)?.split(':') ?? [];
  return isThemeChoice(choice) && isSchedule(schedule)
    ? themeSetting(choice, schedule)
    : { theme: 'off', schedule: 'always' };
}
