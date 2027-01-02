import { describe, expect, it } from 'vitest';
import { madeOtherwise } from '../made-otherwise';
import type { AskedPackage, SavedPackage } from '../package-save.types';
import { ASKED, MADE, TODAY } from './package-form.fixture';

const custom = { count: 12, duration: 45, discount: 0 } as const;
const LATER = '2027-01-04';
const USED_NONE = { lessons_used_before: 0 };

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

/** An earlier try with the id that asked for something else. */
const OTHER: Partial<AskedPackage> = { pricing: { tier: 'bulk', duration: 30, discount: 0 } };
const TEN_OFF = { ...ASKED.pricing, discount: 10 };

describe('madeOtherwise: is the answered package another one than the one asked for', () => {
  it('no, when every term is what was sent', () => {
    expect(differs({}, {}, OTHER)).toBe(false);
    expect(differs({ customPrice: 150 }, { price: 150 }, OTHER)).toBe(false);
    expect(differs({ pricing: custom }, { package: null }, OTHER)).toBe(false);
    expect(differs({ startsOn: LATER }, { starts_on: LATER }, OTHER)).toBe(false);
    const used = { lessonsUsedBefore: 2 };
    expect(differs(used, { lessons_used_before: 2 }, OTHER)).toBe(false);
  });

  it('no, whatever the server made of it, when the id asked for nothing else', () => {
    const made = { price: 190, starts_on: '2026-12-26', lessons_used_before: 1 };
    expect(differs({}, made)).toBe(false);
    expect(differs({}, made, {})).toBe(false);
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
    ['lessons used before that it does not know', { lessonsUsedBefore: 2 }, USED_NONE],
    ['used lessons that are not asked for', {}, { lessons_used_before: 2 }],
  ])('yes: %s', (_what, asked, made) => {
    expect(differs(asked, made, OTHER)).toBe(true);
  });

  it('yes: a package that has been paid, also when nothing else was asked for', () => {
    expect(differs({}, { paid: 1 })).toBe(true);
  });

  it('knows another discount by the price on screen', () => {
    const tenOff = { pricing: TEN_OFF, expectedPrice: 162 };
    expect(differs(tenOff, {}, {})).toBe(true);
    expect(differs(tenOff, { price: 162 }, {})).toBe(false);
    expect(differs({}, { price: 162 }, tenOff)).toBe(true);
  });

  it('takes no answer for its own when no price tells two discounts apart', () => {
    expect(differs({ pricing: TEN_OFF }, {}, {})).toBe(true);
    const unpriced = { expectedPrice: undefined };
    expect(differs({ pricing: TEN_OFF, ...unpriced }, {}, unpriced)).toBe(true);
    expect(differs(unpriced, {}, { customPrice: 180, ...unpriced })).toBe(true);
  });

  it('asks for no discount when an own price stands for it', () => {
    const own = { customPrice: 150 };
    expect(differs({ ...own, pricing: TEN_OFF }, { price: 150 }, own)).toBe(false);
  });

  it('asks for another currency with another country, also at the same number', () => {
    const emirates = { pricing: { ...TEN_OFF, discount: 0, country: 'AE' } };
    expect(differs(emirates, {}, {})).toBe(true);
    const own = { customPrice: 150 };
    expect(differs({ ...own, ...emirates }, { price: 150 }, own)).toBe(true);
  });

  it('compares the price and the day only when the form sent them', () => {
    const open = { startsOn: undefined, expectedPrice: undefined };
    expect(differs(open, { price: 99, starts_on: LATER }, OTHER)).toBe(false);
    expect(differs({ ...open, customPrice: 150 }, { price: 99 }, OTHER)).toBe(true);
  });

  it('lets the server start a package of today after the current one', () => {
    expect(differs({}, { starts_on: LATER }, OTHER)).toBe(false);
    expect(differs({}, { starts_on: LATER }, {}, { startsOn: '2026-12-28' })).toBe(false);
    expect(differs({ startsOn: '2026-12-28' }, { starts_on: LATER }, {})).toBe(true);
  });

  it('takes a later day for the earlier try that asked for it', () => {
    expect(differs({}, { starts_on: LATER }, { startsOn: LATER })).toBe(true);
    const open = { startsOn: undefined };
    expect(differs(open, { starts_on: LATER }, { startsOn: LATER })).toBe(true);
  });
});
