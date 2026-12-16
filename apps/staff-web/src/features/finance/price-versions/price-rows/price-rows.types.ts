import type { PackageId, PricingDuration, WeeklyDuration } from '@ab/money';

/** The draft form's field that holds one price, named as TanStack Form names it. */
export type PriceField =
  | `data.tiers[${number}].base.${PricingDuration}`
  | `data.monthly.base.${PricingDuration}`
  | `data.weekly.base.${WeeklyDuration}`;

export interface PriceCell {
  minutes: WeeklyDuration;
  /** SAR; null where the package has no lesson of that length. */
  amount: number | null;
  field: PriceField | null;
}

export interface PriceRow {
  id: PackageId;
  lessons: number;
  cells: readonly PriceCell[];
}

/** A cell the draft form shows a field for. */
export interface EditableCell extends PriceCell {
  field: PriceField;
}
