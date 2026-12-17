import { hasBigChange, priceChanges, type PriceChange } from '@ab/client-core';
import type { PriceTable } from '@ab/money';
import { t } from '@ab/mobile-kit';
import { sameTable } from '@/finance/price-lists/price-draft';
import type { DraftCheck } from '@/finance/price-lists/price-draft';

const w = t.mobilePriceLists;

/** Why publish is off: a price the schema refuses, or no price changed; null when it may go. */
export function problemOf(check: DraftCheck, current: PriceTable): string | null {
  if (!check.ok) return w.invalid;
  return sameTable(check.table, current) ? w.unchanged : null;
}

const minutesText: Readonly<Record<string, string | undefined>> = t.pricing.durations;

const changeLine = (c: PriceChange): string =>
  w.changeLine
    .replace('{package}', t.pricing.packages[c.pkg].name)
    .replace('{minutes}', minutesText[c.minutes] ?? String(c.minutes))
    .replace('{from}', String(c.from))
    .replace('{to}', String(c.to));

/** The question's list of changed prices, and whether one moved enough to look like a typo. */
export function changeSummary(check: DraftCheck, current: PriceTable) {
  const changes = check.ok ? priceChanges(current, check.table) : [];
  return { lines: changes.map(changeLine), big: hasBigChange(changes) };
}
