import { describe, expect, it } from 'vitest';
import { quotedFor, soldPackage } from './sold-package.builder';

const standard = { tier: 'standard', duration: 45, discount: 0 } as const;

const server = { price: 290, starts_on: '2026-10-12' };

describe('soldPackage: what the API stores for the body of a create', () => {
  it('has the length, the lessons, the price and the day that were asked for', () => {
    const body = { pricing: standard, startsOn: '2026-12-28', expectedPrice: 180, notes: null };
    expect(soldPackage(body, server)).toEqual({
      status: 'unpaid',
      package: '12',
      duration: 45,
      lessons_total: 12,
      price: 180,
      starts_on: '2026-12-28',
      paid: 0,
      lessons_used_before: 0,
    });
  });

  it('has no size for a custom count, and takes an own price', () => {
    const pricing = { count: 10, duration: 60, discount: 0 } as const;
    const body = { pricing, startsOn: '2026-12-28', customPrice: 99.5 };
    expect(soldPackage(body, server)).toMatchObject({
      package: null,
      lessons_total: 10,
      price: 99.5,
    });
  });

  it('takes from the server what the body leaves to it', () => {
    expect(soldPackage({ pricing: standard }, server)).toMatchObject(server);
  });

  it('takes a discount off that price, and counts the lessons used before', () => {
    const body = { pricing: { ...standard, discount: 10 }, lessonsUsedBefore: 2 };
    expect(soldPackage(body, server)).toMatchObject({ price: 261, lessons_used_before: 2 });
  });
});

it('quotedFor: the quote of a body has its discount', () => {
  const quote = { discount: 0, afterDiscount: 180, currency: 'SAR' };
  const body = { studentId: 's1', pricing: { ...standard, discount: 10 } };
  expect(quotedFor(body, quote)).toEqual({ ...quote, discount: 10, afterDiscount: 162 });
});
