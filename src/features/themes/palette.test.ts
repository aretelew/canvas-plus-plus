import { describe, expect, it } from 'vitest';
import {
  darkenGradient,
  highlights,
  liftsOn,
  recolorRing,
  roleOf,
  shadowKind,
  tints,
  toRgb,
} from './palette';

describe('toRgb', () => {
  it.each([
    ['#003071', 'rgb(0, 48, 113)'],
    [' #fff ', 'rgb(255, 255, 255)'],
    ['rgb(1, 2, 3)', 'rgb(1, 2, 3)'],
    ['', ''],
    ['navy', ''],
  ])('%j -> %j', (css, rgb) => {
    expect(toRgb(css)).toBe(rgb);
  });
});

// Colors measured on real Canvas pages
describe('roleOf', () => {
  it.each([
    ['rgb(255, 255, 255)', 'surface'],
    ['rgba(255, 255, 255, 0.95)', 'surface'],
    ['rgb(242, 244, 244)', 'surface'],
    ['rgb(224, 235, 245)', 'surface'],
  ])('background %s is %s', (css, role) => {
    expect(roleOf('bg', css)).toBe(role);
  });

  it.each([
    ['rgb(0, 0, 0)', 'text'],
    ['rgb(39, 53, 64)', 'text'],
    ['rgb(61, 69, 76)', 'text'],
    ['rgb(71, 71, 71)', 'muted'],
    ['rgb(88, 104, 116)', 'muted'],
    ['rgb(136, 136, 136)', 'muted'],
  ])('text %s is %s', (css, role) => {
    expect(roleOf('fg', css)).toBe(role);
  });

  it.each([
    ['rgb(232, 234, 236)', 'border'],
    ['rgb(204, 204, 204)', 'border'],
    ['rgb(141, 149, 159)', 'border-strong'],
    ['rgb(106, 120, 131)', 'border-strong'],
    ['rgb(255, 255, 255)', 'hidden'],
    ['rgb(0, 0, 0)', 'emphasis'], // selected radio button
    ['rgb(39, 53, 64)', null], // dark text grey used as a border: left alone
  ])('border %s is %s', (css, role) => {
    expect(roleOf('border', css)).toBe(role);
  });

  it("maps the school's link color in text to link", () => {
    expect(
      roleOf('fg', 'rgb(0, 48, 113)', new Map([['rgb(0, 48, 113)', 'link']])),
    ).toBe('link');
  });

  it.each([
    ['rgb(212, 30, 0)'], // course red
    ['rgb(0, 132, 0)'], // course green
    ['rgb(225, 24, 92)'], // course pink
  ])('lifts dark colored text %s', (css) => {
    expect(roleOf('fg', css)).toBe('lift');
  });

  it.each([
    ['rgb(255, 0, 0)'], // the old font tag's red
    ['rgb(22, 145, 121)'], // the editor's Dark Turquoise
    ['rgb(230, 126, 35)'], // the editor's Orange
  ])('marks mid-toned colored text %s for lighter surfaces', (css) => {
    expect(roleOf('fg', css)).toBe('lift-mid');
  });

  it.each([
    ['rgb(138, 180, 255)'], // light blue: reads on dark as it is
    ['rgb(251, 238, 184)'], // the editor's Light Yellow
    ['rgb(149, 165, 166)'], // the editor's Gray
    ['rgb(236, 240, 241)'], // the editor's Light Gray
  ])('marks light text %s for light themes', (css) => {
    expect(roleOf('fg', css)).toBe('lift-light');
  });

  it.each([
    ['bg', 'rgb(0, 48, 113)'], // brand navy (nav, primary buttons)
    ['bg', 'rgb(0, 132, 0)'], // course card green
    ['bg', 'rgb(212, 30, 0)'], // course card red
    ['bg', 'rgb(39, 53, 64)'], // tooltip: already dark
    ['bg', 'rgba(0, 0, 0, 0)'], // transparent
    ['fg', 'rgb(255, 255, 255)'], // white text on dark/brand
  ] as const)('leaves %s %s alone', (channel, css) => {
    expect(roleOf(channel, css)).toBeNull();
  });
});

// Shadows measured on real Canvas pages
describe('shadowKind', () => {
  it.each([
    ['rgba(0, 0, 0, 0.3) 0px 2px 5px 0px', 'drop'], // dashboard card
    ['rgb(255, 255, 255) 0px 1px 0px 0px', 'emboss'], // ul.pill
    ['rgba(255, 255, 255, 0.5) 1px 1px 0px', 'emboss'], // module header text
    ['rgba(0, 0, 0, 0.1) 0px 0px 0px 1px inset', null], // inset outline
    ['rgba(0, 0, 0, 0.2) 0px 1px 0px 0px', null], // hard line, no blur
    ['none', null],
  ])('%s is %s', (css, kind) => {
    expect(shadowKind(css)).toBe(kind);
  });
});

describe('darkenGradient', () => {
  it('turns a fade-to-white into a fade-to-page', () => {
    // Recent Feedback items, .event-details::after
    expect(
      darkenGradient(
        'linear-gradient(to right, rgba(255, 255, 255, 0) 0%, rgb(255, 255, 255) 80%)',
        'var(--cpp-bg)',
      ),
    ).toBe(
      'linear-gradient(to right, rgba(255, 255, 255, 0) 0%, var(--cpp-bg) 80%)',
    );
  });

  it.each([
    'none',
    'url("hero.png")',
    'linear-gradient(rgb(0, 48, 113), rgb(0, 132, 0))', // real colors
    'linear-gradient(rgba(0, 0, 0, 0), rgba(0, 0, 0, 0.5))', // dark scrim
  ])('leaves %s alone', (css) => {
    expect(darkenGradient(css, 'var(--cpp-bg)')).toBeNull();
  });
});

describe('recolorRing', () => {
  it('recolors a solid near-black ring, keeping its shape', () => {
    // selected radio button in New Quizzes
    expect(
      recolorRing('rgb(0, 0, 0) 0px 0px 0px 4px inset', 'var(--cpp-emphasis)'),
    ).toBe('var(--cpp-emphasis) 0px 0px 0px 4px inset');
  });

  it.each([
    'none',
    'rgba(0, 0, 0, 0.3) 0px 2px 5px 0px', // drop shadow (blurred)
    'rgb(255, 255, 255) 0px 1px 0px 0px', // emboss (light)
    'rgb(0, 48, 113) 0px 0px 0px 2px', // brand-colored focus ring
  ])('leaves %s alone', (css) => {
    expect(recolorRing(css, 'var(--cpp-emphasis)')).toBeNull();
  });
});

// Backgrounds teachers set in course content, from the editor's color choices
describe('tints', () => {
  it.each([
    ['rgb(251, 238, 184)', true], // light yellow highlight
    ['rgb(241, 196, 15)', true], // yellow
    ['rgb(53, 152, 219)', true], // blue
    ['rgb(206, 212, 217)', true], // medium grey, too dark to be a surface
    ['rgb(126, 140, 141)', true], // dark grey
    ['rgb(186, 55, 42)', true], // dark red, light text only just reads
    ['rgb(52, 73, 94)', false], // navy: light text reads on it as it is
    ['rgb(132, 63, 161)', false], // dark purple
    ['rgb(236, 240, 241)', false], // light grey: a surface
    ['rgb(255, 255, 255)', false],
    ['rgba(251, 238, 184, 0.2)', false], // barely there
    ['rgba(0, 0, 0, 0)', false],
  ])('%s: %s', (css, tinted) => {
    expect(tints(css)).toBe(tinted);
  });
});

// Colors measured on real Canvas pages
describe('highlights', () => {
  it.each([
    ['rgb(229, 242, 248)', true], // the inbox's selected row
    ['rgb(224, 235, 245)', true], // a grades row on hover
    ['rgb(242, 244, 244)', false], // light grey: a surface
    ['rgb(236, 240, 241)', false],
    ['rgb(255, 255, 255)', false],
    ['rgb(53, 152, 219)', false], // blue, too dark to be a surface
    ['rgba(229, 242, 248, 0.2)', false],
  ])('%s: %s', (css, highlighted) => {
    expect(highlights(css)).toBe(highlighted);
  });
});

describe('liftsOn', () => {
  it.each([
    ['rgb(255, 255, 255)', false, true],
    ['rgb(251, 238, 184)', false, false], // a colored badge in Canvas's UI
    ['rgb(251, 238, 184)', true, true], // a teacher's highlight, darkened
    ['rgb(52, 73, 94)', true, false], // a navy banner, kept as written
    ['rgba(0, 0, 0, 0)', true, undefined],
  ])('%s (course content: %s): %s', (css, content, lifts) => {
    expect(liftsOn(css, content)).toBe(lifts);
  });
});
