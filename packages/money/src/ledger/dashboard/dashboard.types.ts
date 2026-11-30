/** One list of the work queue: at most the API's WORK_ITEMS items and the total before the cut. */
export interface WorkList<T> {
  total: number;
  items: T[];
}

/** Money lines in the reporting currency; source rows carry no expenses. */
export interface MoneyLine {
  revenue: number;
  teacher_cost: number;
  expenses?: number;
}

export type FootedLine<T extends MoneyLine> = T & { gross_margin: number };

export interface FootedMonths<T extends MoneyLine> {
  by_month: FootedLine<T>[];
  revenue: number;
  teacher_cost: number;
  expenses: number;
  gross_margin: number;
}
