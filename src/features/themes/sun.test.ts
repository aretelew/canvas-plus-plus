import { describe, expect, it } from 'vitest';
import { placeOfTimeZone } from './place';
import { isSunDown, nextSunChange } from './sun';

const chicago = { lat: 41.85, lon: -87.65 };
const tromso = { lat: 69.65, lon: 18.96 };

// minutes between two times
const apart = (a: Date | undefined, b: string) =>
  Math.abs((a?.getTime() ?? NaN) - new Date(b).getTime()) / 60_000;

describe('nextSunChange', () => {
  // Chicago's published times: 5:15 AM and 8:29 PM CDT on the June solstice,
  // 7:15 AM and 4:22 PM CST on the December one
  it('finds sunset and sunrise on the June solstice', () => {
    const noon = new Date('2026-06-21T12:00:00-05:00');
    expect(isSunDown(noon, chicago)).toBe(false);
    const sunset = nextSunChange(noon, chicago);
    expect(apart(sunset, '2026-06-21T20:29:00-05:00')).toBeLessThan(3);
    expect(
      apart(
        nextSunChange(sunset ?? noon, chicago),
        '2026-06-22T05:15:00-05:00',
      ),
    ).toBeLessThan(3);
  });

  it('finds sunrise from a December night', () => {
    const night = new Date('2026-12-21T22:00:00-06:00');
    expect(isSunDown(night, chicago)).toBe(true);
    expect(
      apart(nextSunChange(night, chicago), '2026-12-22T07:16:00-06:00'),
    ).toBeLessThan(3);
    expect(
      apart(
        nextSunChange(new Date('2026-12-22T12:00:00-06:00'), chicago),
        '2026-12-22T16:23:00-06:00',
      ),
    ).toBeLessThan(3);
  });

  it('finds none in a polar night or under the midnight sun', () => {
    const winter = new Date('2026-12-21T12:00:00Z');
    expect(isSunDown(winter, tromso)).toBe(true);
    expect(nextSunChange(winter, tromso)).toBeUndefined();
    const summer = new Date('2026-06-21T00:00:00Z');
    expect(isSunDown(summer, tromso)).toBe(false);
    expect(nextSunChange(summer, tromso)).toBeUndefined();
  });
});

describe('placeOfTimeZone', () => {
  it('finds the place a zone is named after', () => {
    expect(placeOfTimeZone('America/Chicago', -300)).toEqual({
      lat: 42,
      lon: -88,
    });
  });

  it('knows the old names Chrome still reports', () => {
    expect(placeOfTimeZone('Asia/Calcutta', 330)).toEqual(
      placeOfTimeZone('Asia/Kolkata', 330),
    );
  });

  it("doesn't match a zone by the start of its name", () => {
    expect(placeOfTimeZone('America/Indiana', -300)).toEqual({
      lat: 0,
      lon: -75,
    });
  });

  it('puts a zone with no place on the equator, at its offset', () => {
    expect(placeOfTimeZone('UTC', 0)).toEqual({ lat: 0, lon: 0 });
    expect(placeOfTimeZone('Etc/GMT-3', 180)).toEqual({ lat: 0, lon: 45 });
  });
});
