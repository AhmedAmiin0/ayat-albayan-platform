import type { MonthFinance } from '@ab/money';

export interface MonthChartProps {
  months: readonly MonthFinance[];
  /** The reporting currency every amount is in. */
  currency: string;
}
