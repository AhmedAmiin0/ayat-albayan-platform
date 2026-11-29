import type { OpenUnpaidPackage, PaymentLinkQuoteView } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { linkPrice, linkTarget, NEW_PACKAGE, targetPackage } from '../link-target';

const pkg = (id: string, price = 200): OpenUnpaidPackage => ({
  id,
  package: '8',
  duration: 60,
  lessons_total: 8,
  starts_on: '2026-11-20',
  price,
  currency: 'AED',
});
const QUOTE: PaymentLinkQuoteView = {
  quote: {
    package: 'weekly',
    lessons: 4,
    duration: 90,
    currency: 'SAR',
    discount: 0,
    afterDiscount: 145,
    perLesson: 36.25,
  },
  max_discount_pct: null,
  min_amount: null,
  converted_from: null,
  open_packages: [],
};

describe('targetPackage: what the link pays', () => {
  it('nothing open: a new package', () => {
    expect(targetPackage([], null)).toBeNull();
    expect(targetPackage([], 'gone')).toBeNull();
  });

  it('an open package is preselected: the first, newest', () => {
    expect(targetPackage([pkg('a'), pkg('b')], null)?.id).toBe('a');
  });

  it('her pick wins: another open package, or a new package', () => {
    expect(targetPackage([pkg('a'), pkg('b')], 'b')?.id).toBe('b');
    expect(targetPackage([pkg('a')], NEW_PACKAGE)).toBeNull();
  });

  it('a pick no longer open falls back to a new package, never another one silently', () => {
    expect(targetPackage([pkg('a')], 'paid-meanwhile')).toBeNull();
  });
});

describe('linkPrice: the price the agreed amount starts from', () => {
  it('a new package: the calculator price in its currency', () => {
    expect(linkPrice(QUOTE, null)).toEqual({ reference: 145, currency: 'SAR' });
  });

  it('an open package: its own price and currency', () => {
    expect(linkPrice(QUOTE, pkg('a', 230))).toEqual({ reference: 230, currency: 'AED' });
  });
});

describe('linkTarget: the quote’s packages and her pick for this student', () => {
  const quote = { ...QUOTE, open_packages: [pkg('a'), pkg('b')] };

  it('no quote yet: nothing open, a new package', () => {
    expect(linkTarget(undefined, { studentId: 's1', picked: null })).toEqual({
      open: [],
      pkg: null,
      value: NEW_PACKAGE,
    });
  });

  it('her pick for this student counts; one made for another student does not', () => {
    const picked = { studentId: 's1', id: 'b' };
    expect(linkTarget(quote, { studentId: 's1', picked }).value).toBe('b');
    expect(linkTarget(quote, { studentId: 's2', picked }).value).toBe('a');
  });
});
