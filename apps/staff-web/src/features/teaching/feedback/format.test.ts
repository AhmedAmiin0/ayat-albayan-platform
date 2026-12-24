import { intlLocale } from '@ab/core';
import { describe, expect, it } from 'vitest';
import { locale, t } from '@ab/web-kit';
import { feedbackDate, keptNumberHint } from './format';

// The date-fns facade swap (docs/34 §7) keeps the exact Intl string shown before.
describe('feedbackDate', () => {
  it('day, short month and the whole year in the browser zone, Western digits', () => {
    const iso = '2026-10-03T09:00:00Z';
    const old = new Intl.DateTimeFormat(intlLocale(locale), { day: 'numeric', month: 'short', year: 'numeric' });
    expect(feedbackDate(iso)).toBe(old.format(new Date(iso)));
    expect(feedbackDate(iso)).toContain('2026');
    expect(feedbackDate(iso)).not.toMatch(/[٠-٩]/);
  });
});

describe('keptNumberHint', () => {
  it('prints the end of the number as one left-to-right piece, so it never reads «67••••»', () => {
    const hint = keptNumberHint('••••67');
    expect(hint).toContain('\u2066••••67\u2069');
    expect(hint).toBe(t.feedback.contactKept.replace('{masked}', '\u2066••••67\u2069'));
  });

  it('says nothing when the server sent no number', () => {
    expect(keptNumberHint(undefined)).toBeUndefined();
  });
});
