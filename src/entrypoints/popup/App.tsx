import { useEffect, useId, useState } from 'react';
import { browser } from '#imports';
import {
  saveThemeSetting,
  type Schedule,
  themeChoice,
  themeSchedule,
  themeSetting,
  type ThemeSetting,
} from '@/features/themes/storage';
import {
  ChevronDown,
  type IconName,
  Info,
  Monitor,
  Moon,
  SectionIcon,
  Sun,
} from './icons';
import {
  type Item,
  type PermissionRow,
  type Section,
  sections,
  type SwitchRow,
  themes,
} from './sections';
import { Pane } from './Pane';
import { useScheme } from './scheme';
import { Settings } from './Settings';
import { NotCanvas, NotCanvasPage, SiteAsk, useSites } from './SiteAccess';

// What the popup shows beside its list of sections: the themes, a section of
// switches, or the settings.
type Shown = 'theme' | Section | 'settings';

function App() {
  const [shown, setShown] = useState<Shown>('theme');
  const [sites, enable] = useSites();
  const site = sites?.site;
  // on a page that isn't Canvas, the settings asked for past its screen
  const [browsing, setBrowsing] = useState(false);

  return (
    // a fixed height, so it doesn't jump from section to section; the longest
    // shown still fits well inside the 600px browsers allow a popup
    <main className="flex h-[380px] w-[450px] flex-col">
      <header className="flex h-10 shrink-0 items-center justify-between border-b border-base-300 pl-4">
        <h1 className="text-sm font-semibold">canvas++</h1>
        <SchemeToggle />
      </header>
      {/* the settings would change nothing on a Canvas canvas++ isn't
          enabled on, so the ask stands in for them all */}
      {sites === undefined ? (
        // a moment, rather than the sections flashing up before the ask
        <div className="flex-1" />
      ) : site?.status === 'offer' ? (
        <SiteAsk host={site.host} onEnable={enable} />
      ) : site?.status === 'off' && !browsing ? (
        <NotCanvasPage
          host={site.host}
          visited={sites.visited}
          onSettings={() => {
            setBrowsing(true);
          }}
        />
      ) : (
        <>
          {site?.status === 'off' && <NotCanvas host={site.host} />}
          <Sections shown={shown} onShow={setShown} domains={sites.domains} />
        </>
      )}
    </main>
  );
}

// The sections down the side and the one `shown` beside them. `domains`, the
// custom ones turned on, are for the settings.
function Sections({
  shown,
  onShow,
  domains,
}: {
  shown: Shown;
  onShow: (shown: Shown) => void;
  domains: string[];
}) {
  return (
    <div className="flex min-h-0 flex-1">
      <nav
        aria-label="Sections"
        // a heavier line than between rows, so the current section's tint
        // and the content's don't run together
        className="flex w-36 shrink-0 flex-col border-r-2 border-base-content/20"
      >
        <NavItem
          title="Theme"
          icon="theme"
          current={shown === 'theme'}
          onOpen={() => {
            onShow('theme');
          }}
        />
        {sections.map((section) => (
          <NavItem
            key={section.title}
            title={section.title}
            icon={section.icon}
            current={shown === section}
            onOpen={() => {
              onShow(section);
            }}
          />
        ))}
        {/* set once rather than flipped often, so apart at the bottom */}
        <div className="mt-auto flex flex-col border-t border-base-300">
          <NavItem
            title="Settings"
            icon="settings"
            current={shown === 'settings'}
            onOpen={() => {
              onShow('settings');
            }}
          />
        </div>
      </nav>
      {/* a fresh one per section, so each opens scrolled to its top */}
      <div
        key={typeof shown === 'string' ? shown : shown.title}
        className="scroll-fade min-w-0 flex-1 overflow-y-auto"
      >
        {shown === 'theme' ? (
          <Themes />
        ) : shown === 'settings' ? (
          <Settings domains={domains} />
        ) : (
          <Pane title={shown.title}>
            {shown.rows.map((row) =>
              'permission' in row ? (
                <PermissionSwitch key={row.label} {...row} />
              ) : (
                <Switch key={row.label} {...row} />
              ),
            )}
          </Pane>
        )}
      </div>
    </div>
  );
}

const SCHEMES = {
  system: { name: 'System', icon: <Monitor /> },
  light: { name: 'Light', icon: <Sun /> },
  dark: { name: 'Dark', icon: <Moon /> },
};

// Steps the popup through the system's look, light and dark, showing the one
// it's on.
function SchemeToggle() {
  const [scheme, step] = useScheme();
  const { name, icon } = SCHEMES[scheme];
  return (
    <button
      type="button"
      className="flex h-full w-10 cursor-pointer items-center justify-center text-base-content/50 hover:bg-base-200 hover:text-base-content focus-visible:-outline-offset-2"
      aria-label={`Appearance: ${name}`}
      title={`Appearance: ${name}`}
      onClick={step}
    >
      {icon}
    </button>
  );
}

// A section in the list down the side; the one shown is marked current.
function NavItem({
  title,
  icon,
  current,
  onOpen,
}: {
  title: string;
  icon: IconName;
  current: boolean;
  onOpen: () => void;
}) {
  return (
    <button
      type="button"
      aria-current={current ? 'page' : undefined}
      className={`flex cursor-pointer items-center gap-2.5 px-4 py-2.5 text-left text-sm focus-visible:-outline-offset-2 ${current ? 'bg-primary/10 font-semibold text-primary' : 'text-base-content/80 hover:bg-base-200 hover:text-base-content'}`}
      onClick={onOpen}
    >
      <SectionIcon name={icon} />
      {title}
    </button>
  );
}

// A setting's value, kept current; undefined until storage answers.
function useSetting<T>(setting: Item<T>): T | undefined {
  const [value, setValue] = useState<T>();
  useEffect(() => {
    // a read answered after a change was heard, or after this effect was
    // cleaned up (StrictMode runs it twice), would put the old value back
    let stale = false;
    void setting.getValue().then((value) => {
      if (!stale) setValue(value);
    });
    const unwatch = setting.watch((value) => {
      stale = true;
      setValue(value);
    });
    return () => {
      stale = true;
      unwatch();
    };
  }, [setting]);
  return value;
}

const SCHEDULES: { schedule: Schedule; label: string }[] = [
  { schedule: 'always', label: 'Always' },
  { schedule: 'system', label: 'When the system is dark' },
  { schedule: 'sun', label: 'Sunset to sunrise' },
];

// The themes as swatches, one pressed, and when the chosen one is on.
function Themes() {
  const choice = useSetting(themeChoice);
  const schedule = useSetting(themeSchedule);
  const setting =
    choice === undefined || schedule === undefined
      ? undefined
      : themeSetting(choice, schedule);
  const save = (next: ThemeSetting) => void saveThemeSetting(next);

  return (
    <Pane title="Theme">
      {/* lines between the themes like those between rows, the last row's
          left to the line under the grid */}
      <div className="grid grid-cols-2 *:border-base-300 [&>:not(:nth-last-child(-n+2))]:border-b *:odd:border-r">
        <Swatch
          name="Off"
          // Canvas's own page and link colors
          bg="#ffffff"
          accent="#0374b5"
          pressed={setting?.theme === 'off'}
          disabled={!setting}
          onPick={() => {
            if (setting) save({ ...setting, theme: 'off' });
          }}
        />
        {themes.map(({ theme, name, bg, accent }) => (
          <Swatch
            key={theme}
            name={name}
            bg={bg}
            accent={accent}
            pressed={setting?.theme === theme}
            disabled={!setting}
            onPick={() => {
              if (setting) save({ ...setting, theme });
            }}
          />
        ))}
      </div>
      {/* as tall as a section down the side, its line included (see Toggle) */}
      <label className="flex min-h-10 items-center justify-between gap-4 px-4 py-1 text-sm">
        Turn on
        {/* the browser's own arrow sits hard against the edge, so it's drawn
            here instead, padded like the text */}
        <span className="relative flex items-center has-disabled:opacity-50">
          <select
            className="cursor-pointer appearance-none rounded-field border border-base-300 bg-base-100 py-1 pr-7 pl-2 text-sm disabled:cursor-default"
            value={setting?.schedule ?? 'always'}
            // nothing to turn on while the themes are off
            disabled={!setting || setting.theme === 'off'}
            onChange={(e) => {
              const next = SCHEDULES.find(
                ({ schedule }) => schedule === e.currentTarget.value,
              );
              if (setting && next)
                save({ ...setting, schedule: next.schedule });
            }}
          >
            {SCHEDULES.map(({ schedule, label }) => (
              <option key={schedule} value={schedule}>
                {label}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-2 text-base-content/60" />
        </span>
      </label>
    </Pane>
  );
}

// A theme's button: a dot split between its page color and its link color,
// then its name. As tall as the sections down the side (40px), its line
// included, so the two line up.
function Swatch({
  name,
  bg,
  accent,
  pressed,
  disabled,
  onPick,
}: {
  name: string;
  bg: string;
  accent: string;
  pressed: boolean;
  disabled: boolean;
  onPick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      disabled={disabled}
      className={`flex h-10 cursor-pointer items-center gap-2.5 px-4 text-left text-sm focus-visible:-outline-offset-2 ${pressed ? 'bg-primary/10 font-semibold text-primary' : 'hover:bg-base-200'}`}
      onClick={onPick}
    >
      <span className="flex size-5.5 shrink-0 rotate-45 overflow-hidden rounded-full outline outline-base-content/15">
        <span className="flex-1" style={{ background: bg }} />
        <span className="flex-1" style={{ background: accent }} />
      </span>
      {name}
    </button>
  );
}

function Switch({ label, setting }: SwitchRow) {
  const value = useSetting(setting);
  return (
    <Toggle
      label={label}
      checked={value}
      onChange={(checked) => void setting.setValue(checked)}
    />
  );
}

function PermissionSwitch({ label, permission, hint }: PermissionRow) {
  const [granted, setGranted] = useState<boolean>();

  useEffect(() => {
    const load = () =>
      void browser.permissions
        .contains({ permissions: [permission] })
        .then(setGranted);
    load();
    browser.permissions.onAdded.addListener(load);
    browser.permissions.onRemoved.addListener(load);
    return () => {
      browser.permissions.onAdded.removeListener(load);
      browser.permissions.onRemoved.removeListener(load);
    };
  }, [permission]);

  return (
    <Toggle
      label={label}
      hint={hint}
      checked={granted}
      onChange={(checked, input) => {
        // first thing in the change: browsers only ask from a user action.
        // Firefox may close the popup for its prompt.
        const changed = checked
          ? browser.permissions.request({ permissions: [permission] })
          : browser.permissions.remove({ permissions: [permission] });
        void changed.then((done) => {
          // refused: the switch goes back, which a state that didn't change
          // wouldn't do
          if (!done) input.checked = !checked;
        });
      }}
    />
  );
}

// A switch's row; `checked` is undefined until it's known. 40px tall with the
// line under it, like the sections down the side, so the rows line up with
// them; a label too long for one line makes it taller. A `hint` shows
// under the row, the section's width, while its info button is hovered or
// focused, over the rows below, so it takes no room of its own. The label
// names its switch outright: it would otherwise label the first control in
// it, the info button, which hovering or clicking anywhere in the row would
// then reach.
function Toggle({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint?: string;
  checked: boolean | undefined;
  onChange: (checked: boolean, input: HTMLInputElement) => void;
}) {
  const loading = checked === undefined;
  const hintId = useId();
  const inputId = useId();
  return (
    <label
      htmlFor={inputId}
      className="relative flex min-h-10 cursor-pointer items-center justify-between gap-4 px-4 py-2 text-sm hover:bg-base-200"
    >
      <span className="flex min-w-0 items-center gap-1.5">
        {label}
        {hint && (
          <>
            <button
              type="button"
              className="peer -m-1 cursor-help p-1 text-base-content/50 hover:text-base-content focus-visible:text-base-content"
              aria-label={`About ${label}`}
              aria-describedby={hintId}
            >
              <Info />
            </button>
            <span
              id={hintId}
              role="tooltip"
              className="pointer-events-none invisible absolute inset-x-0 top-full z-10 border-b border-base-300 bg-neutral px-4 py-2.5 text-neutral-content shadow-lg peer-hover:visible peer-focus-visible:visible"
            >
              {hint}
            </span>
          </>
        )}
      </span>
      {/* hidden until it's known, then swapped for a fresh input: flipping
          this one would play the toggle's slide every time the popup opens */}
      <input
        key={loading ? 'loading' : 'loaded'}
        id={inputId}
        type="checkbox"
        role="switch"
        // named by the label alone, not its info button too; the hint
        // describes it
        aria-label={label}
        aria-describedby={hint ? hintId : undefined}
        className={`toggle toggle-primary toggle-sm shrink-0 ${loading ? 'invisible' : ''}`}
        checked={checked === true}
        disabled={loading}
        onChange={(e) => {
          onChange(e.currentTarget.checked, e.currentTarget);
        }}
      />
    </label>
  );
}

export default App;
