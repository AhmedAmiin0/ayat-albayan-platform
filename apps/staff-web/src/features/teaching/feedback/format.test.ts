import { intlLocale } from '@ab/core';
import { describe, expect, it } from 'vitest';
import { locale, t } from '@ab/web-kit';
import { emptyReviews, feedbackDate, keptNumberHint } from './format';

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

  it('asks one parent, as the rest of the form does', () => {
    expect(t.feedback.contactKept).toBe(
      'اترك الحقل فارغًا ليبقى الرقم المنتهي بـ {masked}، أو اكتب رقمًا آخر.',
    );
  });

  it('says nothing when the server sent no number', () => {
    expect(keptNumberHint(undefined)).toBeUndefined();
  });
});

describe('emptyReviews', () => {
  it('«no reviews yet» only without a filter; with one, nothing matches', () => {
    expect(emptyReviews({}, false)).toBe('لا توجد آراء بعد');
    expect(emptyReviews({ note: '' }, false)).toBe('لا توجد آراء بعد');
    expect(emptyReviews({ note: 'ممتازة' }, false)).toBe('لا توجد نتائج مطابقة');
    expect(emptyReviews({ student: '0012' }, false)).toBe('لا توجد نتائج مطابقة');
  });

  it('a teacher who searches the notes by digits reads that this search is off', () => {
    for (const note of ['0100', 'رقمي ٠', '۰۱']) {
      expect(emptyReviews({ note }, false)).toBe(
        'لا توجد نتائج مطابقة. لا يمكن البحث في الملاحظات بالأرقام.',
      );
    }
    expect(emptyReviews({ note: '0100' }, true)).toBe('لا توجد نتائج مطابقة');
  });
});
