import { intlLocale } from '@ab/core';
import { expect, test } from 'vitest';
import { locale } from '@ab/web-kit';
import { formatDate } from './format-date';

const medium = new Intl.DateTimeFormat(intlLocale(locale), { dateStyle: 'medium' });

test('a day is the medium date in the browser zone', () => {
  const iso = '2026-03-01T08:00:00Z';
  expect(formatDate(iso)).toBe(medium.format(new Date(iso)));
});

test('no day is a dash', () => {
  expect(formatDate(null)).toBe('—');
});
