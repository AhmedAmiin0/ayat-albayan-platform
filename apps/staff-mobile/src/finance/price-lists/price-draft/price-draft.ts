import { asciiDigits } from '@ab/core';
import { priceTableSchema, type PriceTable } from '@ab/money';
import type { DraftCheck, PriceCell, PriceDraft, PriceGroup, PriceRow } from './price-draft.types';

const cellsOf = (group: PriceGroup, base: Readonly<Record<string, number>>): PriceCell[] =>
  Object.entries(base).map(([minutes, amount]) => ({
    key: `${group}:${minutes}`,
    minutes,
    amount,
  }));

/** Site order: the four tiers, then the weekly and monthly packages; minutes ascending. */
export function priceRows(table: PriceTable): PriceRow[] {
  return [
    ...table.tiers.map((tier) => ({ group: tier.id, cells: cellsOf(tier.id, tier.base) })),
    { group: 'weekly', cells: cellsOf('weekly', table.weekly.base) },
    { group: 'monthly', cells: cellsOf('monthly', table.monthly.base) },
  ];
}

export const draftOf = (table: PriceTable): PriceDraft =>
  Object.fromEntries(
    priceRows(table).flatMap((row) => row.cells.map((c) => [c.key, String(c.amount)])),
  );

const amountOf = (draft: PriceDraft, key: string): number =>
  Number(asciiDigits(draft[key] ?? '').trim() || Number.NaN);

const keyAt = (table: PriceTable, path: readonly PropertyKey[]): string => {
  const group = path[0] === 'tiers' ? table.tiers[Number(path[1])]?.id : path[0];
  return `${String(group)}:${String(path.at(-1))}`;
};

/**
 * The draft as the next version's table: lesson counts and marks come from `base`, only the SAR
 * prices from the draft, and the table schema decides what is a price.
 */
export function checkDraft(base: PriceTable, draft: PriceDraft): DraftCheck {
  const bases = (group: string, from: object) =>
    Object.fromEntries(Object.keys(from).map((m) => [m, amountOf(draft, `${group}:${m}`)]));
  const parsed = priceTableSchema.safeParse({
    tiers: base.tiers.map((tier) => ({ ...tier, base: bases(tier.id, tier.base) })),
    weekly: { ...base.weekly, base: bases('weekly', base.weekly.base) },
    monthly: { ...base.monthly, base: bases('monthly', base.monthly.base) },
  });
  return parsed.success
    ? { ok: true, table: parsed.data }
    : { ok: false, invalid: new Set(parsed.error.issues.map((i) => keyAt(base, i.path))) };
}

export const sameTable = (a: PriceTable, b: PriceTable): boolean =>
  JSON.stringify(draftOf(a)) === JSON.stringify(draftOf(b));
