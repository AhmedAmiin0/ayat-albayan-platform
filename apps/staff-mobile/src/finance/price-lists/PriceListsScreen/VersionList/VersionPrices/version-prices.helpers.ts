import { money, t } from '@ab/mobile-kit';
import { priceRows, type PriceRow } from '@/finance/price-lists/price-draft';
import type { PriceListVersion } from '@ab/shared';

const minutesText: Readonly<Record<string, string | undefined>> = t.pricing.durations;

export const minutesOf = (minutes: string): string => minutesText[minutes] ?? minutes;

const linesOf = (row: PriceRow) => ({
  key: row.group,
  name: t.pricing.packages[row.group].name,
  sessions: t.pricing.packages[row.group].sessions,
  cells: row.cells.map((c) => ({
    key: c.key,
    text: `${minutesOf(c.minutes)}: ${money(c.amount, 'SAR')}`,
  })),
});

/** Each package of the version with its SAR price per lesson length. */
export const priceLines = (version: PriceListVersion) => ({
  title: t.mobilePriceLists.pricesTitle.replace('{n}', String(version.version)),
  groups: priceRows(version.data).map(linesOf),
});
