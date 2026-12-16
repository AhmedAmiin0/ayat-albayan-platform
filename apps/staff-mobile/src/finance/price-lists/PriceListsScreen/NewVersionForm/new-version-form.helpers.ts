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
