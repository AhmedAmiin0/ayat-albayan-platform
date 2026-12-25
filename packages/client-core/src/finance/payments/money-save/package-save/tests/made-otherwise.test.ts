import { describe, expect, it } from 'vitest';
import { madeOtherwise } from '../made-otherwise';
import type { AskedPackage, SavedPackage } from '../package-save.types';
import { ASKED, MADE, TODAY } from './package-form.fixture';

const custom = { count: 12, duration: 45, discount: 0 } as const;
const LATER = '2027-01-04';

/** Whether the server made something else than what `asked` changes, on tries that also asked. */
const differs = (
  asked: Partial<AskedPackage>,
  made: Partial<SavedPackage> = {},
  ...before: Partial<AskedPackage>[]
) => {
  const sent = { ...ASKED, ...asked };
  const tries = [...before.map((other) => ({ ...ASKED, ...other })), sent];
  return madeOtherwise({ asked: sent, made: { ...MADE, ...made }, tries, today: TODAY });
};

describe('madeOtherwise: is the answered package another one than the one asked for', () => {
  it('no, when every term is what was sent', () => {
    expect(differs({})).toBe(false);
    expect(differs({ customPrice: 150 }, { price: 150 })).toBe(false);
    expect(differs({ pricing: custom }, { package: null })).toBe(false);
    expect(differs({ startsOn: LATER }, { starts_on: LATER })).toBe(false);
  });

  it.each<[string, Partial<AskedPackage>, Partial<SavedPackage>]>([
    ['another length', { pricing: { ...custom, tier: 'standard', duration: 60 } }, {}],
    ['another package', { pricing: { tier: 'premium', duration: 45, discount: 0 } }, {}],
    ['a package instead of a custom count', { pricing: custom }, {}],
    ['a custom count instead of a package', {}, { package: null }],
    ['another custom count', { pricing: custom }, { package: null, lessons_total: 10 }],
    ['another own price', { customPrice: 150 }, { price: 200 }],
    ['the quoted price instead of an own one', { customPrice: 150 }, {}],
    ['an own price instead of the quoted one', {}, { price: 150 }],
    ['another first day', { startsOn: '2026-12-28' }, {}],
    ['a first day that has passed', {}, { starts_on: '2026-12-24' }],
    ['a package that has been paid', {}, { paid: 1 }],
  ])('yes: %s', (_what, asked, made) => {
    expect(differs(asked, made)).toBe(true);
  });

  it('compares the price and the day only when the form sent them', () => {
    const open = { startsOn: undefined, expectedPrice: undefined };
    expect(differs(open, { price: 99, starts_on: LATER })).toBe(false);
    expect(differs({ ...open, customPrice: 150 }, { price: 99 })).toBe(true);
  });

  it('lets the server start a package of today after the current one', () => {
    expect(differs({}, { starts_on: LATER })).toBe(false);
    expect(differs({}, { starts_on: LATER }, {}, { startsOn: '2026-12-28' })).toBe(false);
    expect(differs({ startsOn: '2026-12-28' }, { starts_on: LATER }, {})).toBe(true);
  });

  it('takes a later day for the earlier try that asked for it', () => {
    expect(differs({}, { starts_on: LATER }, { startsOn: LATER })).toBe(true);
    const open = { startsOn: undefined };
    expect(differs(open, { starts_on: LATER }, { startsOn: LATER })).toBe(true);
  });
});
