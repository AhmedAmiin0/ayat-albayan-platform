import { describe, expect, it } from 'vitest';
import type { CrmFieldKind } from '../../contracts';
import { parseFieldValue } from '..';

const field = (kind: CrmFieldKind, choices: readonly string[] = []) => ({ kind, choices });
const value = (v: string) => ({ ok: true, value: v });
const BAD = { ok: false };

describe('parseFieldValue: text', () => {
  it('trims the text', () => {
    expect(parseFieldValue(field('text'), '  حي تجريبي ')).toEqual(value('حي تجريبي'));
  });

  it('accepts one character', () => {
    expect(parseFieldValue(field('text'), ' x ')).toEqual(value('x'));
  });

  it('accepts 500 characters and refuses 501 or a blank', () => {
    expect(parseFieldValue(field('text'), 'x'.repeat(500))).toEqual(value('x'.repeat(500)));
    expect(parseFieldValue(field('text'), 'x'.repeat(501))).toEqual(BAD);
    expect(parseFieldValue(field('text'), '   ')).toEqual(BAD);
  });
});

describe('parseFieldValue: number', () => {
  it.each([
    ['12', '12'],
    [' 007 ', '7'],
    ['-3.50', '-3.5'],
    ['+4', '4'],
    ['.5', '0.5'],
    ['.25', '0.25'],
    ['12.25', '12.25'],
    ['5.', '5'],
    ['١٢٣', '123'],
    ['۴۵', '45'],
    ['٣٫٥', '3.5'],
  ])('reads %j as %s', (raw, canonical) => {
    expect(parseFieldValue(field('number'), raw)).toEqual(value(canonical));
  });

  it.each(['', ' ', 'abc', '1e5', '1,5', '1.2.3', 'Infinity', '-', '.', '12a', '9'.repeat(400)])(
    'refuses %j',
    (raw) => {
      expect(parseFieldValue(field('number'), raw)).toEqual(BAD);
    },
  );
});

describe('parseFieldValue: date', () => {
  it.each([
    ['2026-12-22', '2026-12-22'],
    [' 2026-1-5 ', '2026-01-05'],
    ['5/1/2026', '2026-01-05'],
    ['22/12/2026', '2026-12-22'],
    ['05-01-2026', '2026-01-05'],
    ['٢٠٢٦-١٢-٢٢', '2026-12-22'],
    ['29/2/2028', '2028-02-29'],
    ['2000-02-29', '2000-02-29'],
    ['31/12/2026', '2026-12-31'],
    ['1/1/2026', '2026-01-01'],
    ['0999-01-01', '0999-01-01'],
  ])('reads %j as %s', (raw, iso) => {
    expect(parseFieldValue(field('date'), raw)).toEqual(value(iso));
  });

  it.each([
    '',
    '2026-02-29',
    '1900-02-29',
    '2026-13-01',
    '2026-00-10',
    '2026-04-31',
    '2028-04-31',
    '2028-01-32',
    '5/1-2026',
    '2026-01-00',
    '32/1/2026',
    '1/13/2026',
    '2026/12/22',
    '22.12.2026',
    '22-12-26',
    'tomorrow',
    '2026-12-22T10:00',
  ])('refuses %j', (raw) => {
    expect(parseFieldValue(field('date'), raw)).toEqual(BAD);
  });
});

describe('parseFieldValue: boolean', () => {
  it.each([
    ['نعم', 'true'],
    ['لا', 'false'],
    ['Yes', 'true'],
    [' NO ', 'false'],
    ['true', 'true'],
    ['FALSE', 'false'],
    ['1', 'true'],
    ['0', 'false'],
    ['١', 'true'],
    ['٠', 'false'],
  ])('reads %j as %s', (raw, canonical) => {
    expect(parseFieldValue(field('boolean'), raw)).toEqual(value(canonical));
  });

  it.each(['', 'maybe', '2', 'ربما', 'constructor', 'toString'])('refuses %j', (raw) => {
    expect(parseFieldValue(field('boolean'), raw)).toEqual(BAD);
  });
});

describe('parseFieldValue: choice', () => {
  const times = field('choice', ['صباحًا', 'Evening ']);

  it('returns the choice as defined, ignoring case and surrounding spaces', () => {
    expect(parseFieldValue(times, ' صباحًا ')).toEqual(value('صباحًا'));
    expect(parseFieldValue(times, 'evening')).toEqual(value('Evening '));
  });

  it('refuses a text that is no choice, a part of one, or a blank', () => {
    expect(parseFieldValue(times, 'مساءً')).toEqual(BAD);
    expect(parseFieldValue(times, 'even')).toEqual(BAD);
    expect(parseFieldValue(times, ' ')).toEqual(BAD);
    expect(parseFieldValue(field('choice'), 'x')).toEqual(BAD);
  });
});
