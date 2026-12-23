import { asciiDigits } from '@ab/core';
import { PRICING_DURATIONS, type PriceTable } from '@ab/money';
import type { DraftIssue, DraftThree, PriceDraftData } from './price-draft.types';

type Three = PriceTable['monthly']['base'];

/** A whole SAR amount above zero, read in Western digits (docs/07 §2 Numerals). */
const WHOLE = /^[1-9]\d*$/;

const text3 = (b: Three): DraftThree => ({
  30: String(b[30]),
  45: String(b[45]),
  60: String(b[60]),
});
const western = (text: string): string => asciiDigits(text.trim());
const amount = (text: string): number => Number(western(text));
const amount3 = (t: DraftThree): Three => ({
  30: amount(t[30]),
  45: amount(t[45]),
  60: amount(t[60]),
});

/** The body leaves a blank note out: the API refuses an empty one. */
export const noteOf = (text: string): string | undefined => (text.trim() === '' ? undefined : text);

export function draftOf(table: PriceTable): PriceDraftData {
  const weekly = table.weekly.base;
  return {
    tiers: table.tiers.map((tier) => ({ base: text3(tier.base) })),
    weekly: { base: { ...text3(weekly), 90: String(weekly[90]) } },
    monthly: { base: text3(table.monthly.base) },
  };
}

/** The table to publish: the source's packages and counts with the draft's prices. */
export function tableOf(source: PriceTable, draft: PriceDraftData): PriceTable {
  const [a, b, c, d] = source.tiers;
  const tier = (i: number, from: Three) => amount3(draft.tiers[i]?.base ?? text3(from));
  const weekly = draft.weekly.base;
  return {
    tiers: [
      { ...a, base: tier(0, a.base) },
      { ...b, base: tier(1, b.base) },
      { ...c, base: tier(2, c.base) },
      { ...d, base: tier(3, d.base) },
    ],
    weekly: { ...source.weekly, base: { ...amount3(weekly), 90: amount(weekly[90]) } },
    monthly: { ...source.monthly, base: amount3(draft.monthly.base) },
  };
}

const textsAt = (path: string, base: DraftThree): [string, string][] =>
  PRICING_DURATIONS.map((m) => [`${path}.base.${m}`, base[m]]);

const isWhole = (text: string): boolean => WHOLE.test(western(text));

/** Each price that is not a whole SAR amount, under its field; else «unchanged» on the form. */
export function draftIssues(source: PriceTable, draft: PriceDraftData): DraftIssue[] {
  const weekly = draft.weekly.base;
  const texts: [string, string][] = [
    ...draft.tiers.flatMap((tier, i) => textsAt(`data.tiers.${i}`, tier.base)),
    ...textsAt('data.weekly', weekly),
    ['data.weekly.base.90', weekly[90]],
    ...textsAt('data.monthly', draft.monthly.base),
  ];
  const bad = texts.filter(([, text]) => !isWhole(text));
  if (bad.length > 0) return bad.map(([path]) => ({ path, message: 'price_invalid' }));
  const same = JSON.stringify(tableOf(source, draft)) === JSON.stringify(source);
  return same ? [{ path: '', message: 'unchanged' }] : [];
}
