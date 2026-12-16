import type { PriceTable } from '@ab/money';

export type PriceGroup = PriceTable['tiers'][number]['id'] | 'weekly' | 'monthly';

/** One price of a version: `key` is `group:minutes`, the draft's and the field's id. */
export interface PriceCell {
  key: string;
  minutes: string;
  amount: number;
}

export interface PriceRow {
  group: PriceGroup;
  cells: PriceCell[];
}

/** The form's text per price key, as typed. */
export type PriceDraft = Readonly<Record<string, string>>;

export type DraftCheck =
  | { ok: true; table: PriceTable }
  | { ok: false; invalid: ReadonlySet<string> };
