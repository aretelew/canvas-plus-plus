// Canvas paints almost everything from a small neutral palette: white and
// near-white surfaces, a ladder of near-black text greys, light grey borders.
// Classifying a computed color into one of those roles lets the theme recolor
// any Canvas UI (legacy or InstUI, whose class names don't say which color
// they use) while leaving meaningful colors (course colors, status red and
// green, brand) alone: anything saturated has no role, except saturated text,
// which keeps its hue but is lifted to stay readable on dark surfaces.
// Mid-toned saturated text reads on the darkest themes as it is, so only a theme
// with lighter surfaces lifts that too. Light text, saturated or grey, reads on
// every dark theme; only a light theme acts on it, darkening it for its page.

// For backgrounds the color only says "light neutral" ('surface'); whether it
// becomes page, card or control color depends on the element (recolor.ts).
export type Role =
  | 'surface'
  | 'text'
  | 'muted'
  | 'link'
  | 'lift'
  | 'lift-mid'
  | 'lift-light'
  | 'border'
  | 'border-strong'
  | 'hidden'
  | 'emphasis';

export type Channel = 'bg' | 'fg' | 'border';

interface Rgba {
  r: number;
  g: number;
  b: number;
  a: number;
}

// Pages repeat a handful of computed colors thousands of times, so what each
// one says is worked out once. (Bounded, for pages that animate through
// endless colors.) Undefined marks a miss, so `work` never returns it.
function remembered<T extends object | string | null>(
  work: (css: string) => T,
): (css: string) => T {
  const known = new Map<string, T>();
  return (css) => {
    let value = known.get(css);
    if (value === undefined) {
      if (known.size > 1000) known.clear();
      value = work(css);
      known.set(css, value);
    }
    return value;
  };
}

const parse = remembered((css): Rgba | null => {
  const [r, g, b, a = 1] = (css.match(/[\d.]+/g) ?? []).map(Number);
  return r === undefined || g === undefined || b === undefined
    ? null
    : { r, g, b, a };
});

/**
 * A CSS color as getComputedStyle reports it ("rgb(0, 48, 113)"), for
 * comparing a variable's value (usually hex) with computed colors.
 * Returns '' for anything it can't read.
 */
export function toRgb(css: string): string {
  const value = css.trim();
  if (value.startsWith('rgb')) return value;
  let hex = /^#([\da-f]{3}|[\da-f]{6})$/i.exec(value)?.[1];
  if (!hex) return '';
  if (hex.length === 3) hex = hex.replace(/./g, '$&$&');
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return `rgb(${String(r)}, ${String(g)}, ${String(b)})`;
}

// WCAG relative luminance, 0 (black) to 1 (white)
function luminance({ r, g, b }: Rgba): number {
  const lin = (c: number) =>
    (c /= 255) <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

// Canvas's greys carry a slight blue tint (#273540, #586874); real colors
// start well above this.
const isNeutral = ({ r, g, b }: Rgba) =>
  Math.max(r, g, b) - Math.min(r, g, b) <= 32;

/**
 * The role a computed color plays, or null to leave it alone.
 * `known` maps text colors whose role is known up front: the school's brand
 * color, which Canvas also uses for links, and the theme's own text, muted and
 * link colors, which Canvas's text takes through its variables. Read as what
 * they stand for, the theme's colors follow a switch to another theme instead
 * of being kept as the colors they were.
 */
export function roleOf(
  channel: Channel,
  css: string,
  known: ReadonlyMap<string, Role> = new Map(),
): Role | null {
  const role = channel === 'fg' ? known.get(css) : undefined;
  if (role) {
    const color = parse(css);
    return color && color.a >= 0.5 ? role : null;
  }
  return neutralRoles[channel](css);
}

// what a color says on its own, without the page's brand
const neutralRoles = {
  bg: remembered((css) => neutralRole('bg', css)),
  fg: remembered((css) => neutralRole('fg', css)),
  border: remembered((css) => neutralRole('border', css)),
} satisfies Record<Channel, (css: string) => Role | null>;

function neutralRole(channel: Channel, css: string): Role | null {
  const color = parse(css);
  if (!color || color.a < 0.5) return null;
  const l = luminance(color);
  if (!isNeutral(color)) {
    if (channel !== 'fg') return null;
    return l < 0.2 ? 'lift' : l < 0.45 ? 'lift-mid' : 'lift-light';
  }

  switch (channel) {
    case 'bg':
      return l >= 0.7 ? 'surface' : null;
    case 'fg':
      // light greys read on dark as they are, so only a light theme darkens
      // them; white stays white (text on photos and colored buttons)
      if (l >= LIGHT_GREY_BELOW) return null;
      return band(l, [
        [0.35, 'lift-light'],
        [0.06, 'muted'],
        [0, 'text'],
      ]);
    case 'border':
      // black is Canvas's strongest mark (selected radio, focus); on dark the
      // strongest mark is light
      if (l < NEAR_BLACK) return 'emphasis';
      // white borders are invisible separators on white; keep them invisible
      return band(l, [
        [0.95, 'hidden'],
        [0.5, 'border'],
        [0.12, 'border-strong'],
      ]);
  }
}

// Canvas's lightest greys (#ecf0f1) and below; white and near-white aren't
const LIGHT_GREY_BELOW = 0.9;

// #262626 and darker; Canvas's dark text greys (#273540, ...) stay out
const NEAR_BLACK = 0.025;

/**
 * Whether a background in course content (a teacher's highlight, table cell or
 * callout) is too light for the theme's light text, which needs one darker
 * than TINT_ABOVE. The theme darkens these to a shade of their own hue. Light
 * neutral ones are surfaces instead, and dark ones (a navy banner) read as
 * they are.
 */
export function tints(background: string): boolean {
  const color = parse(background);
  if (!color || color.a < 0.5) return false;
  return luminance(color) > TINT_ABOVE && roleOf('bg', background) === null;
}

// Every theme's text (#e3e5e8 and alike) reads at 4.5:1 on backgrounds up to
// about 0.13
const TINT_ABOVE = 0.12;

/**
 * Whether a light background is one of Canvas's pale blue highlights (a
 * selected inbox row; a grades row on hover) rather than a plain surface. The
 * theme shows these as its hover tint, so they still stand out on dark.
 */
export function highlights(background: string): boolean {
  const color = parse(background);
  return (
    !!color &&
    roleOf('bg', background) === 'surface' &&
    color.b - color.r >= HIGHLIGHT_CAST
  );
}

// Canvas's light greys lean blue by a few steps at most (#f2f4f4), its pale
// blues by about 20 (#e0ebf5, #e5f2f8)
const HIGHLIGHT_CAST = 12;

/**
 * Whether lifted text may sit on this background: one the theme darkens, which
 * is an opaque neutral one, or in course content (`content`) any that tints.
 * Colored ones in Canvas's own UI (badges) keep dark text.
 * Returns undefined for transparent backgrounds, which don't decide.
 */
export function liftsOn(
  background: string,
  content = false,
): boolean | undefined {
  const color = parse(background);
  if (!color || color.a < 0.5) return undefined;
  return isNeutral(color) || (content && tints(background));
}

/**
 * What a computed box-shadow or text-shadow is for. `drop`: a dark, blurred
 * shadow that lifts an element (cards, menus), shown on dark as a lighter
 * surface. `emboss`: light shadows that fake an engraved edge on light grey,
 * which on dark look like a ghost copy of the text or a stray line.
 */
export function shadowKind(css: string): 'drop' | 'emboss' | null {
  if (css === 'none') return null;
  const shadows = parseShadows(css);
  const light = ({ color }: (typeof shadows)[number]) =>
    !!color && color.a > 0 && luminance(color) > 0.5;
  if (shadows.every(light)) return 'emboss';
  return shadows.some((s) => !s.inset && !light(s) && s.blur > 0)
    ? 'drop'
    : null;
}

/**
 * A box-shadow used as a solid near-black ring (no blur, like the thick ring
 * on a selected radio button) with its color replaced by `to`, keeping the
 * ring's geometry. Null for any other shadow.
 */
export function recolorRing(css: string, to: string): string | null {
  if (css === 'none') return null;
  const solidBlack = parseShadows(css).every(
    ({ color, blur }) =>
      !!color &&
      color.a >= 0.5 &&
      blur === 0 &&
      isNeutral(color) &&
      luminance(color) < NEAR_BLACK,
  );
  return solidBlack ? css.replace(/rgba?\([^)]*\)/g, to) : null;
}

// computed form: "<color> <x> <y> <blur> [<spread>] [inset]", comma-separated
function parseShadows(css: string) {
  return css.split(/,(?![^(]*\))/).map((shadow) => ({
    color: parse(/^\s*(rgba?\([^)]*\))/.exec(shadow)?.[1] ?? ''),
    blur: parseFloat(shadow.split('px')[2] ?? '0'),
    inset: shadow.includes('inset'),
  }));
}

/**
 * A gradient built from light neutrals (fades made to melt into a white
 * page) with those colors replaced by `to`, so it melts into the theme's page
 * instead. Null for anything else, including gradients with real colors.
 */
export function darkenGradient(css: string, to: string): string | null {
  if (!css.includes('gradient(')) return null;
  const colors = (css.match(/rgba?\([^)]*\)/g) ?? []).map((c) => ({
    css: c,
    rgba: parse(c),
  }));
  const light = (c: Rgba) => c.a > 0 && isNeutral(c) && luminance(c) >= 0.7;
  const meaningful = colors.some(
    ({ rgba }) => rgba && rgba.a > 0 && !isNeutral(rgba),
  );
  if (meaningful || !colors.some(({ rgba }) => rgba && light(rgba))) {
    return null;
  }
  return css.replace(/rgba?\([^)]*\)/g, (c) => {
    const rgba = parse(c);
    return rgba && light(rgba) ? to : c;
  });
}

// The role of the first band (brightest first) whose minimum l reaches.
function band(l: number, bands: [number, Role][]): Role | null {
  return bands.find(([min]) => l >= min)?.[1] ?? null;
}
