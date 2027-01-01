import { describe, expect, it } from 'vitest';
import { askedPackage } from './asked-package';

const FILLED = {
  pricing: { tier: 'standard', duration: 45, discount: 0 },
  start: { startsOn: '2026-12-20', lessonsUsedBefore: 2 },
  custom: {},
  shown: 145,
} as const;

describe('askedPackage: what the fields of a package form ask for', () => {
  it('its terms, its first day and the price on screen', () => {
    const { pricing, start } = FILLED;
    expect(askedPackage(FILLED)).toEqual({ pricing, ...start, expectedPrice: 145 });
  });

  it('an own price in place of the one on screen', () => {
    const asked = askedPackage({ ...FILLED, custom: { customPrice: 120 } });
    expect(asked).toMatchObject({ customPrice: 120 });
    expect(asked).not.toHaveProperty('expectedPrice');
  });

  it.each(['pricing', 'start', 'custom'])('nothing while its %s is not filled in', (field) => {
    expect(askedPackage({ ...FILLED, [field]: null })).toBeNull();
  });
});
