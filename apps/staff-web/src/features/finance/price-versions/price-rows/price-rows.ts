import { PRICING_DURATIONS, WEEKLY_DURATIONS, type PriceTable } from '@ab/money';
import type { EditableCell, PriceCell, PriceRow } from './price-rows.types';

type Three = PriceTable['monthly']['base'];

const NO_NINETY: PriceCell = { minutes: 90, amount: null, field: null };

const tierCells = (base: Three, i: number): PriceCell[] => [
  ...PRICING_DURATIONS.map((m): PriceCell => ({
    minutes: m,
    amount: base[m],
    field: `data.tiers[${i}].base.${m}`,
  })),
  NO_NINETY,
];

const monthlyCells = (base: Three): PriceCell[] => [
  ...PRICING_DURATIONS.map((m): PriceCell => ({
    minutes: m,
    amount: base[m],
    field: `data.monthly.base.${m}`,
  })),
  NO_NINETY,
];

const weeklyCells = (base: PriceTable['weekly']['base']): PriceCell[] =>
  WEEKLY_DURATIONS.map((m) => ({
    minutes: m,
    amount: base[m],
    field: `data.weekly.base.${m}`,
  }));

/** Every package of a price version as rows of SAR prices by lesson length, in site order. */
export function priceRows(table: PriceTable): PriceRow[] {
  const { weekly, monthly } = table;
  return [
    ...table.tiers.map((tier, i) => ({
      id: tier.id,
      lessons: tier.lessons,
      cells: tierCells(tier.base, i),
    })),
    { id: 'weekly', lessons: weekly.lessons, cells: weeklyCells(weekly.base) },
    { id: 'monthly', lessons: monthly.lessons, cells: monthlyCells(monthly.base) },
  ];
}

/** The cells of a row that hold a price, each with its field. */
export const editableCells = (row: PriceRow): EditableCell[] =>
  row.cells.flatMap(({ field, ...cell }) => (field === null ? [] : [{ ...cell, field }]));
