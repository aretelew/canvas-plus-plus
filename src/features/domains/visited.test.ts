import { describe, expect, it } from 'vitest';
import { canvasSites, withVisit } from './visited';

describe('withVisit', () => {
  it('puts a new site first', () => {
    expect(withVisit(['https://a.edu'], 'https://b.edu')).toEqual([
      'https://b.edu',
      'https://a.edu',
    ]);
  });

  it('moves a site already there to the front, once', () => {
    expect(
      withVisit(['https://a.edu', 'https://b.edu'], 'https://b.edu'),
    ).toEqual(['https://b.edu', 'https://a.edu']);
  });

  it('keeps the last three', () => {
    expect(
      withVisit(
        ['https://a.edu', 'https://b.edu', 'https://c.edu'],
        'https://d.edu',
      ),
    ).toEqual(['https://d.edu', 'https://a.edu', 'https://b.edu']);
  });
});

describe('canvasSites', () => {
  it('lists the last opened, then open tabs, then turned-on domains, once each', () => {
    expect(
      canvasSites(
        ['https://a.edu'],
        ['https://b.instructure.com', 'https://a.edu'],
        ['https://c.edu/*', 'https://d.edu/*'],
      ),
    ).toEqual(['https://a.edu', 'https://b.instructure.com', 'https://c.edu']);
  });
});
