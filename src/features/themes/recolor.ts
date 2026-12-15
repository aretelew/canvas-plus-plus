import {
  darkenGradient,
  highlights,
  liftsOn,
  recolorRing,
  roleOf,
  shadowKind,
  tints,
  toRgb,
  type Role,
} from './palette';

// Tags each element with the roles of its colors as data-cpp-* attributes
// (plus a few custom properties carrying original colors); theme.css maps them
// to theme tokens while a theme is on. Tags are inert when the theme is off, so
// turning it off needs no cleanup, and turning it on again only has to tag what
// was added meanwhile.
//
// New elements are queued as they appear and tagged in one batch per frame,
// from requestAnimationFrame: that runs before the frame paints (so nothing
// flashes light) and after the stylesheets it needs have loaded (so computed
// colors are Canvas's real ones).
//
// That holds for the stylesheets in the page's head, but Canvas also adds some
// from script (the calendar's month grid gets its lines from one), and a busy
// browser can tag an element before such a sheet arrives. So what's tagged
// while a stylesheet is still loading is tagged again once one loads (or
// fails: a sheet that never arrives mustn't keep everything waiting on it).
//
// Colors that only exist in a state (a row that turns light blue on hover) are
// invisible at that point, so each element is probed again the first time it's
// hovered or focused, before that frame paints.
//
// Canvas also recolors by moving a class (the global nav's white "active"
// highlight follows the clicked item) or by changing an inline color (the
// inbox's selected row), so an element whose class or inline colors change is
// forgotten, with its insides if it's a small component, and tagged again like
// a new one. Checking a radio button or checkbox recolors without either (its
// facade is styled through the input's :checked), so a checked input's
// surroundings are forgotten too.

// Light backgrounds inside these keep a lighter shade so controls stay visible;
// everything else light goes flat (page color), or card color if Canvas lifts
// it with a drop shadow, or the hover tint if it's one of Canvas's pale blue
// highlights.
const CONTROLS = [
  'button',
  'input',
  'select',
  'textarea',
  '[role="button"]',
  '.btn',
  '.Button',
  '[class*="-textInput__facade"]',
  '[class*="-select__"]',
  '[class*="-checkboxFacade"]',
].join(',');

// Shadowed like cards, but callouts in the page flow rather than floating.
const IN_FLOW = '[class*="-view-alert"], [role="alert"]';

// What teachers write (pages, assignments, announcements, discussions, quiz
// questions, the syllabus): their highlights and colored cells, too light for
// the theme's text, are darkened to a shade of their color.
const CONTENT = '.user_content';

type Background = 'page' | 'elevated' | 'control' | 'highlight';

let observer: MutationObserver | undefined;
let queue: Element[] = [];
// forgotten big containers, tagged again by themselves: what's inside them
// that isn't tagged was queued on its own when it was added
let containers: Element[] = [];
// what was tagged while a stylesheet was still loading
let early: Element[] = [];
// stylesheet <link>s that failed to load, which never get a sheet
const failed = new WeakSet<HTMLLinkElement>();
// text colors whose role is known on this pass (flush): see roleOf
let known = new Map<string, Role>();
// Canvas's own background for every element tagged so far, to tell a state
// color from the resting one. Each is tagged once (until forgotten):
// afterwards its computed colors are ours, not Canvas's.
const resting = new WeakMap<Element, string>();
const probed = {
  mouseover: new WeakSet<Element>(),
  focusin: new WeakSet<Element>(),
};

export function startRecolor(): void {
  if (observer) return;
  observer = new MutationObserver((records) => {
    for (const record of records) {
      const { target } = record;
      if (target instanceof Element && changesColors(record, target)) {
        retag(target);
      }
      for (const node of record.addedNodes) {
        if (node instanceof Element) enqueue(node);
      }
    }
  });
  // the document, not <html>: document.open() replaces <html>
  observer.observe(document, {
    childList: true,
    subtree: true,
    attributeFilter: ['class', 'style'],
    attributeOldValue: true,
  });
  enqueue(document.documentElement);
  for (const type of ['mouseover', 'focusin']) {
    document.addEventListener(type, probeStates, {
      capture: true,
      passive: true,
    });
  }
  document.addEventListener('change', recheck, { capture: true });
  // a <link>'s load and error don't bubble, but they do pass through capture
  for (const type of ['load', 'error']) {
    document.addEventListener(type, sheetSettled, { capture: true });
  }
}

export function stopRecolor(): void {
  observer?.disconnect();
  observer = undefined;
  queue = [];
  containers = [];
  early = [];
  for (const type of ['mouseover', 'focusin']) {
    document.removeEventListener(type, probeStates, { capture: true });
  }
  document.removeEventListener('change', recheck, { capture: true });
  for (const type of ['load', 'error']) {
    document.removeEventListener(type, sheetSettled, { capture: true });
  }
}

// A stylesheet that arrives late can change the colors of anything tagged
// before it, so all of that is tagged again.
function sheetSettled({ target, type }: Event): void {
  if (!(target instanceof HTMLLinkElement)) return;
  if (type === 'error') failed.add(target);
  if (!early.length) return;
  const roots = early;
  early = [];
  for (const root of roots) {
    if (root.isConnected) retag(root, true);
  }
}

// A stylesheet <link> has no sheet until it has loaded, nor ever if it failed.
// Checked on every flush, so from a live collection, which the browser keeps
// until elements come or go, rather than a query over the whole page.
const links = document.getElementsByTagName('link');
function sheetsLoading(): boolean {
  for (const link of links) {
    if (
      !link.sheet &&
      !link.disabled &&
      link.relList.contains('stylesheet') &&
      !failed.has(link)
    ) {
      return true;
    }
  }
  return false;
}

// Canvas draws its own radio buttons and checkboxes beside a hidden input
// (`input:checked + label .facade`), so checking one changes no class. Its
// parent holds the facade; a radio's group changes with it, since the one that
// unchecks gets no event of its own.
function recheck({ target }: Event): void {
  if (
    !(target instanceof HTMLInputElement) ||
    (target.type !== 'radio' && target.type !== 'checkbox')
  ) {
    return;
  }
  const inputs =
    target.type === 'radio' && target.name
      ? document.getElementsByName(target.name)
      : [target];
  for (const input of inputs) {
    if (input.parentElement) retag(input.parentElement);
  }
}

// el is tagged on the next frame, with everything inside it unless `deep` is
// false
function enqueue(el: Element, deep = true): void {
  (deep ? queue : containers).push(el);
  if (queue.length + containers.length === 1) requestAnimationFrame(flush);
}

// Whether an attribute change may have recolored el: any class change, or a
// change to its inline colors.
function changesColors(
  { type, attributeName, oldValue }: MutationRecord,
  el: Element,
): boolean {
  if (type !== 'attributes') return false;
  return (
    attributeName !== 'style' ||
    inlineColors(oldValue) !== inlineColors(el.getAttribute('style'))
  );
}

// The colors an inline style sets, from the style attribute's text. Canvas
// recolors with inline styles too (the inbox's selected row gets a light blue
// background, with no class to go with it), but most of its inline changes
// move things (popover positions), and the custom properties this file sets
// are inline as well: none of those recolor.
// (shorthands are read as their longhands: `border` as border-top-color, ...)
const COLOR_PROPERTIES =
  /^(?:color|background-(?:color|image)|border-.*color|box-shadow|text-shadow|fill|stroke)$/;
let scratch: HTMLElement | undefined;

// Text that names none of those can't set one (most of Canvas's inline styles
// are positions), and needs no parsing.
const MAY_COLOR = /color|background|border|shadow|fill|stroke|\ball\b/i;

function inlineColors(css: string | null): string {
  if (!css || !MAY_COLOR.test(css)) return '';
  scratch ??= document.createElement('div');
  scratch.style.cssText = css;
  const { style } = scratch;
  return [...style]
    .filter((name) => COLOR_PROPERTIES.test(name))
    .map((name) => `${name}:${style.getPropertyValue(name)}`)
    .join(';');
}

// el is tagged from scratch on the next flush, and so is everything inside it
// if `deep` or it's a small component. Big containers change classes all the
// time that don't recolor their insides (body's "webkit chrome", each module's
// "completed" while Modules loads), and tagging those again costs a lot.
function retag(el: Element, deep = isSmallComponent(el)): void {
  for (const inner of deep ? [el, ...el.querySelectorAll('*')] : [el]) {
    resting.delete(inner);
    probed.mouseover.delete(inner);
    probed.focusin.delete(inner);
  }
  enqueue(el, deep);
}

// Set on each element found with a transition, as it's tagged or probed, and
// never taken off. theme.css keeps only movement in the transitions of what
// carries it, so our tags (all colors) come and go without fading from
// Canvas's light colors (a white flash). Set in the same writes as an
// element's first tags, it keeps those from fading too; and it stops a color
// fade already running, which jumps to its end.
const FADE = 'data-cpp-fade';

// The tags this file sets and takes off again. Other data-cpp-* attributes are
// FADE, features' switches on <html> (the theme's own, hiding the logo), which
// <html>'s tags come and go beside, and features' own marks (quiz answers).
const TAGS = [
  'data-cpp-bg',
  'data-cpp-fg',
  'data-cpp-border',
  'data-cpp-stroke',
  'data-cpp-fill',
  'data-cpp-pseudo-fg',
  'data-cpp-gradient',
  'data-cpp-emboss',
  'data-cpp-ring',
  'data-cpp-state',
  'data-cpp-state-owner',
] as const;

type Tag = (typeof TAGS)[number];

interface Tags {
  attrs: Partial<Record<Tag, string>>;
  vars: Record<string, string>; // custom properties on the element
}

function flush(): void {
  const roots = queue;
  const lone = containers;
  queue = [];
  containers = [];
  if (!observer) return;
  known = knownColors();
  const elements = new Set<Element>();
  for (const root of roots) {
    // a root inside one already walked (the parser adds each element as it
    // goes, so most are) brought nothing new: its insides were walked with it
    if (!root.isConnected || elements.has(root)) continue;
    if (!resting.has(root)) elements.add(root);
    for (const el of root.getElementsByTagName('*')) {
      if (!resting.has(el)) elements.add(el);
    }
  }
  for (const el of lone) {
    if (el.isConnected && !resting.has(el)) elements.add(el);
  }
  if (elements.size && sheetsLoading()) early.push(...roots, ...lone);
  // Old tags off (on forgotten elements, and copies Canvas made of tagged
  // ones), then all reads, then all writes: interleaving them would force a
  // style recalculation per element, and every read sees Canvas's original
  // colors. Marked as they're tagged (see FADE), they take their new tags
  // without fading. One caught partway through a fade as it was read (a
  // button Canvas just made active, on its way from the light color) was read
  // partway, and so was what's inside it, which inherits its color and sits on
  // its background: those are read again once marking has stopped the fade.
  for (const el of elements) untag(el);
  const read = [...elements].map((el) => [el, classify(el)] as const);
  const fading = markTransitions([...elements]);
  const tagged = read.map(
    ([el, tags]) =>
      [el, fading.some((f) => f.contains(el)) ? classify(el) : tags] as const,
  );
  for (const [el, tags] of tagged) apply(el, tags);
  // the attribute and custom property writes above are ours and recolor
  // nothing: dropped rather than each looked at by changesColors
  observer.takeRecords();
}

// Read on every pass, since the theme can change. Canvas also uses its brand
// color for link and heading text.
function knownColors(): Map<string, Role> {
  const root = getComputedStyle(document.documentElement);
  const roles = {
    '--cpp-muted': 'muted',
    '--cpp-text': 'text',
    '--cpp-link': 'link',
    '--ic-brand-primary': 'link',
  } as const;
  return new Map(
    Object.entries(roles)
      .map(
        ([name, role]) => [toRgb(root.getPropertyValue(name)), role] as const,
      )
      .filter(([css]) => css),
  );
}

function classify(el: Element): Tags {
  const style = getComputedStyle(el);
  // each read of a computed style builds its string again: read each once
  const { backgroundColor, color, boxShadow } = style;
  resting.set(el, backgroundColor);
  const attrs: Tags['attrs'] = {};
  const vars: Record<string, string> = {};

  const borderColor = visibleBorderColor(style);
  const border = borderColor ? roleOf('border', borderColor) : null;
  if (border) attrs['data-cpp-border'] = border;

  if (roleOf('bg', backgroundColor)) {
    attrs['data-cpp-bg'] = background(el, backgroundColor, boxShadow, border);
  } else if (tints(backgroundColor) && el.closest(CONTENT)) {
    attrs['data-cpp-bg'] = 'tint';
    vars['--cpp-tint'] = backgroundColor;
  }
  const fg = roleOf('fg', color, known);
  if (fg === 'lift' || fg === 'lift-mid' || fg === 'lift-light') {
    if (onDarkenedBackdrop(el)) {
      attrs['data-cpp-fg'] = fg;
      vars['--cpp-fg'] = color;
    }
  } else if (fg) {
    attrs['data-cpp-fg'] = fg;
  }
  if (el instanceof SVGElement && onDarkenedBackdrop(el)) {
    // lines drawn for a white page (spinner tracks, progress rings)
    if (roleOf('bg', style.stroke)) attrs['data-cpp-stroke'] = '';
    // icons filled with Canvas's text greys. One filled the same as its color
    // may be currentColor or the same grey written twice (the Rich Content
    // Editor's toolbar: color and fill both #222f3e), and computed styles
    // can't tell which, so it's filled with currentColor: the color its fg
    // tag gives it, which it keeps following on hover.
    const fill = roleOf('fg', style.fill);
    if (fill === 'text' || fill === 'muted') {
      attrs['data-cpp-fill'] = style.fill === color ? 'current' : fill;
    }
  }

  const pseudos = (
    drawsPseudos(el)
      ? ([
          ['before', getComputedStyle(el, '::before')],
          ['after', getComputedStyle(el, '::after')],
        ] as const)
      : []
  ).filter(([, layerStyle]) => {
    const { content } = layerStyle;
    return content !== 'none' && content !== 'normal';
  });

  // icon-font glyphs drawn in ::before/::after (Canvas's
  // `.standalone-icon::before { color: #555 }`), which the element's fg tag
  // doesn't reach when they set a grey of their own. Computed styles can't
  // tell an inherited color from the same grey written again, so each gets
  // its own role either way. Empty ones (clearfixes) draw nothing.
  const pseudoFg = pseudos.flatMap(([layer, layerStyle]) => {
    if (!drawsText(layerStyle.content)) return [];
    const role = roleOf('fg', layerStyle.color);
    return role === 'text' || role === 'muted' ? [`${layer}-${role}`] : [];
  });
  if (pseudoFg.length) attrs['data-cpp-pseudo-fg'] = pseudoFg.join(' ');

  // fades made to melt into white, on the element or its ::before/::after
  const gradients = ([['self', style], ...pseudos] as const).flatMap(
    ([layer, layerStyle]) => {
      const gradient = darkenGradient(
        layerStyle.backgroundImage,
        'var(--cpp-surface, var(--cpp-bg))',
      );
      if (gradient) vars[`--cpp-${layer}-gradient`] = gradient;
      return gradient ? [layer] : [];
    },
  );
  if (gradients.length) attrs['data-cpp-gradient'] = gradients.join(' ');

  const emboss = [
    shadowKind(boxShadow) === 'emboss' ? ['box'] : [],
    shadowKind(style.textShadow) === 'emboss' ? ['text'] : [],
  ].flat();
  if (emboss.length) attrs['data-cpp-emboss'] = emboss.join(' ');

  // solid black rings drawn with box-shadow (selected radio buttons)
  const ring = recolorRing(boxShadow, 'var(--cpp-emphasis)');
  if (ring) {
    attrs['data-cpp-ring'] = '';
    vars['--cpp-ring'] = ring;
  }

  return { attrs, vars };
}

function background(
  el: Element,
  backgroundColor: string,
  boxShadow: string,
  border: Role | null,
): Background {
  // a control only stands out where Canvas made it: with a visible border, or
  // a shade other than what's behind it (not a white arrow on a white toolbar)
  if (inControl(el)) {
    return (border && border !== 'hidden') || backgroundColor !== backdrop(el)
      ? 'control'
      : 'page';
  }
  if (highlights(backgroundColor)) return 'highlight';
  return shadowKind(boxShadow) === 'drop' && !el.matches(IN_FLOW)
    ? 'elevated'
    : 'page';
}

// SVG elements never draw ::before/::after, nor do these (void elements and
// ones never rendered), whatever content a stylesheet gives them.
const NO_PSEUDOS = new Set([
  'BR',
  'WBR',
  'HEAD',
  'META',
  'LINK',
  'SCRIPT',
  'STYLE',
  'TITLE',
  'NOSCRIPT',
  'TEMPLATE',
]);

function drawsPseudos(el: Element): boolean {
  return !(el instanceof SVGElement) && !NO_PSEUDOS.has(el.tagName);
}

// A pseudo-element's computed content: `none`/`normal` when it has none,
// otherwise quoted strings (`"\ea0e"`) and possibly other values (counters,
// url()), all of which draw something unless it's only empty strings.
function drawsText(content: string): boolean {
  if (content === 'none' || content === 'normal') return false;
  return !/^(?:\s*"\s*")+\s*$/.test(content);
}

function untag(el: Element): void {
  for (const name of TAGS) el.removeAttribute(name);
  // and the custom properties classify() set (original colors)
  if (el instanceof HTMLElement || el instanceof SVGElement) {
    for (const name of [...el.style]) {
      if (name.startsWith('--cpp-')) el.style.removeProperty(name);
    }
  }
}

// a button, a nav item, a list row: styles keyed to its state or class reach
// inside it (`button:hover > span`, `.active a`)
function isSmallComponent(el: Element): boolean {
  // counting only as far as the 51st, not the whole of a big one
  return !el.getElementsByTagName('*').item(50);
}

function inControl(el: Element): boolean {
  return el.closest(CONTROLS) !== null;
}

function apply(el: Element, { attrs, vars }: Tags): void {
  for (const [name, value] of Object.entries(attrs)) {
    el.setAttribute(name, value);
  }
  if (el instanceof HTMLElement || el instanceof SVGElement) {
    for (const [name, value] of Object.entries(vars)) {
      el.style.setProperty(name, value);
    }
  }
}

// Hover and focus apply to the target and all its ancestors, so walk up and
// look at Canvas's color for each in this state; light ones get a state tag.
// Hover styles also reach into small components (`button:hover > span`), so
// their insides are checked too, with the hovered element as the owner whose
// state turns them on.
//
// Elements not tagged yet are skipped (a dialog that focuses its button as it
// opens): their color now is their resting one, which flush() is about to
// read. Inner elements aren't marked as probed either: they're only in the
// state while their owner is, so each new owner looks at them again until one
// finds a state.
function probeStates(event: Event): void {
  const seenFor = probed[event.type as keyof typeof probed];
  // element -> owner; the innermost owner wins
  const candidates = new Map<HTMLElement, Element>();
  const consider = (el: Element, owner: Element) => {
    if (
      el instanceof HTMLElement &&
      resting.has(el) &&
      !el.hasAttribute('data-cpp-state') &&
      !candidates.has(el)
    ) {
      candidates.set(el, owner);
    }
  };
  for (
    let el = event.target instanceof Element ? event.target : null;
    el && el !== document.body;
    el = el.parentElement
  ) {
    if (seenFor.has(el) || !resting.has(el)) continue;
    seenFor.add(el);
    consider(el, el);
    if (isSmallComponent(el)) {
      for (const inner of el.querySelectorAll('*')) consider(inner, el);
    }
  }
  if (!candidates.size) return;

  // Marked first (see FADE), so neither looking (our tag off and on again) nor
  // the state tag going on fades, and a fade only a hover rule gives
  // (`:hover { transition }`) stops where it ends, the color looked at.
  const elements = [...candidates.keys()];
  markTransitions(elements);
  const now = canvasBackgrounds(elements);
  elements.forEach((el, i) => {
    const background = now[i] ?? '';
    if (!roleOf('bg', background) || background === resting.get(el)) return;
    el.setAttribute('data-cpp-state', inControl(el) ? 'control' : 'row');
    const owner = candidates.get(el);
    if (owner !== el) owner?.setAttribute('data-cpp-state-owner', '');
  });
}

// Canvas's backgrounds for the elements' current state, without our tags, read
// in one pass. Those with transitions must be marked (see FADE), or this
// reports colors partway through a fade.
function canvasBackgrounds(elements: HTMLElement[]): string[] {
  const tags = elements.map((el) => el.getAttribute('data-cpp-bg'));
  for (const el of elements) el.removeAttribute('data-cpp-bg');
  const backgrounds = elements.map(
    (el) => getComputedStyle(el).backgroundColor,
  );
  elements.forEach((el, i) => {
    const tag = tags[i];
    if (tag) el.setAttribute('data-cpp-bg', tag);
  });
  return backgrounds;
}

// Marks those of the elements that have transitions (see FADE), all read,
// then all written. Returns those it caught partway through fading one of the
// colors classify() reads, which marking stops: what was read of them then is
// partway.
function markTransitions(elements: Element[]): Element[] {
  const unmarked = elements.filter(
    (el) => !el.hasAttribute(FADE) && animates(getComputedStyle(el)),
  );
  const fading = unmarked.filter((el) =>
    el
      .getAnimations()
      .some(
        (animation) =>
          animation instanceof CSSTransition &&
          COLOR_PROPERTIES.test(animation.transitionProperty),
      ),
  );
  for (const el of unmarked) el.setAttribute(FADE, '');
  return fading;
}

function animates(style: CSSStyleDeclaration): boolean {
  const durations = style.transitionDuration;
  return (
    durations !== '0s' &&
    durations.split(',').some((duration) => parseFloat(duration) > 0)
  );
}

// The color of the first side that actually draws a border. Sides without one
// still report a color (the text color, by default), which says nothing.
function visibleBorderColor(style: CSSStyleDeclaration): string | null {
  // most elements have none: one read says so for all four sides
  if (style.borderWidth === '0px') return null;
  for (const side of ['Top', 'Right', 'Bottom', 'Left'] as const) {
    if (parseFloat(style[`border${side}Width`]) <= 0) continue;
    const lineStyle = style[`border${side}Style`];
    if (lineStyle !== 'none' && lineStyle !== 'hidden') {
      return style[`border${side}Color`];
    }
  }
  return null;
}

// Canvas's own background behind el: the first opaque one among its
// ancestors, or the white page if none.
function backdrop(el: Element): string {
  for (let node = el.parentElement; node; node = node.parentElement) {
    const color = resting.get(node) ?? getComputedStyle(node).backgroundColor;
    if (liftsOn(color) !== undefined) return color;
  }
  return 'rgb(255, 255, 255)';
}

// Whether el sits on a background the theme darkens (its own or what's behind
// it): a neutral one, or in course content any that tints. Colored ones in
// Canvas's own UI (badges) aren't.
function onDarkenedBackdrop(el: Element): boolean {
  const content = el.closest(CONTENT) !== null;
  return (
    liftsOn(getComputedStyle(el).backgroundColor, content) ??
    liftsOn(backdrop(el), content) !== false
  );
}
