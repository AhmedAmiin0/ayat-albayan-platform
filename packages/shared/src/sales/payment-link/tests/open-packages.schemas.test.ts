import { describe, expect, it } from 'vitest';
import { paymentLinkRoutes } from '../payment-link.routes';

const QUOTE = {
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
};
const OPEN = {
  id: '00000000-0000-4000-8000-0000000000d1',
  package: '8',
  duration: 60,
  lessons_total: 8,
  starts_on: '2026-11-20',
  price: 200,
  currency: 'SAR',
};

describe('the quote lists the student’s open unpaid packages', () => {
  const answer = paymentLinkRoutes.quote.response;

  it('answers each package a link can pay as it is', () => {
    const body = { ...QUOTE, open_packages: [OPEN] };
    expect(answer.parse(body)).toEqual(body);
    expect(answer.parse({ ...QUOTE, open_packages: [] }).open_packages).toEqual([]);
  });

  it('lists a package of 40 minutes too', () => {
    const body = { ...QUOTE, open_packages: [{ ...OPEN, duration: 40 }] };
    expect(answer.parse(body)).toEqual(body);
  });

  it('a custom lesson count has no package size', () => {
    const custom = { ...OPEN, package: null, lessons_total: 6 };
    expect(answer.parse({ ...QUOTE, open_packages: [custom] }).open_packages).toEqual([custom]);
  });

  it('a quote without the list (an older API) reads as no package', () => {
    expect(answer.parse(QUOTE).open_packages).toEqual([]);
  });

  it('refuses a package of an unknown size, of no length, or with a price that is not a number', () => {
    const bad = [{ ...OPEN, package: '5' }, { ...OPEN, duration: 0 }, { ...OPEN, price: '200' }];
    for (const p of bad) {
      expect(answer.safeParse({ ...QUOTE, open_packages: [p] }).success).toBe(false);
    }
  });
});
