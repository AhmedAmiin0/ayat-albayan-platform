import { intlLocale } from '@ab/core';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { joinNames } from './booking-confirmation';

describe('joinNames ({{1}}, R-MSG-01)', () => {
  it('one name stays as is', () => {
    expect(joinNames(['سهيلة'])).toBe('سهيلة');
  });

  it('attaches و to the last name, as the engine always did', () => {
    expect(joinNames(['سهيلة', 'مريم'])).toBe('سهيلة ومريم');
  });

  it('three names: each joined with an attached و', () => {
    expect(joinNames(['سهيلة', 'مريم', 'ليان'])).toBe('سهيلة ومريم وليان');
  });

  it('English: commas, then «and» before the last name, no comma before it', () => {
    expect(joinNames(['Suhaila', 'Mariam', 'Layan'], 'en')).toBe('Suhaila, Mariam and Layan');
    expect(joinNames(['Suhaila'], 'en')).toBe('Suhaila');
  });

  it('no names: an empty text in either language', () => {
    expect(joinNames([])).toBe('');
    expect(joinNames([], 'en')).toBe('');
  });
});

const LISTS: string[][] = [[], ['سهيلة'], ['سهيلة', 'مريم'], ['A', 'B', 'C', 'D'], ['a, b', 'c']];

describe('joinNames writes what Intl.ListFormat wrote before', () => {
  it.each(LISTS.map((names) => ({ names })))('ar and en: $names', ({ names }) => {
    for (const locale of ['ar', 'en'] as const) {
      const intl = new Intl.ListFormat(intlLocale(locale), { type: 'conjunction' });
      expect(joinNames(names, locale)).toBe(intl.format(names));
    }
  });
});

// The phones' Hermes has no Intl.ListFormat, and the staff inbox fills template names there.
describe('joinNames without Intl.ListFormat', () => {
  const listFormat = Object.getOwnPropertyDescriptor(Intl, 'ListFormat') ?? {};
  beforeEach(() => {
    Reflect.deleteProperty(Intl, 'ListFormat');
  });
  afterEach(() => {
    Object.defineProperty(Intl, 'ListFormat', listFormat);
  });

  it('still joins the names in both languages', () => {
    expect(Reflect.has(Intl, 'ListFormat')).toBe(false);
    expect(joinNames(['سهيلة', 'مريم'])).toBe('سهيلة ومريم');
    expect(joinNames(['Suhaila', 'Mariam'], 'en')).toBe('Suhaila and Mariam');
  });
});
