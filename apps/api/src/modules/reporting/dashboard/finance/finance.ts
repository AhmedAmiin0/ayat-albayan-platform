import { convert, round2, type Conversion } from '@/modules/reporting/dashboard/work/conversion';
import type { SourceKey } from '@/modules/reporting/dashboard/dashboard.types';
import { CENTS, footMonths, type MonthFinance } from '@ab/money';

// Range finance in the reporting currency (R-RPT-02, docs/11 D1): revenue = payments by paid_at,
// teacher cost = what teachers earned for payable lessons (accrual, in the margin), teacher paid =
// what was paid of it (cash, shown beside it, docs/65 DATA-1), expenses by their month. Amounts in
// a currency with no rate are left out (Conversion.missing). Months are Riyadh months, a lesson's
// is its teacher's month, as on the payouts page.

interface Money {
  amount: number;
  currency: string;
  /** "YYYY-MM". */
  month: string;
}
export type PaymentFact = Money & { source: SourceKey };
/** One lesson's cost, split equally between its students' sources (none → unknown). */
export type CostFact = Money & { sources: SourceKey[] };
export type PaidFact = Money;
export type ExpenseFact = Money & { category: string };

export interface FinanceFacts {
  conversion: Conversion;
  months: string[];
  payments: PaymentFact[];
  costs: CostFact[];
  paid: PaidFact[];
  expenses: ExpenseFact[];
}

export type SourceMoney = Map<SourceKey, { revenue: number; teacher_cost: number }>;

export interface FinanceTotals {
  revenue: number;
  teacher_cost: number;
  teacher_paid: number;
  expenses: number;
  gross_margin: number;
  by_month: MonthFinance[];
  /** Every category met in the range (keys of expense_categories). */
  expenses_by_category: Record<string, number>;
  by_source: SourceMoney;
}

type MonthKey = 'revenue' | 'teacher_cost' | 'expenses';
type MonthRow = Record<MonthKey, number> & { month: string };

interface Ledger {
  conversion: Conversion;
  months: Map<string, MonthRow>;
  categories: Record<string, number>;
  bySource: SourceMoney;
}

function sourceRow(l: Ledger, key: SourceKey): { revenue: number; teacher_cost: number } {
  const row = l.bySource.get(key) ?? { revenue: 0, teacher_cost: 0 };
  l.bySource.set(key, row);
  return row;
}

/** Converted amount of a fact inside the range's months; null = left out. */
function book(l: Ledger, m: Money, key: MonthKey): number | null {
  const row = l.months.get(m.month);
  const v = convert(l.conversion, m.amount, m.currency);
  if (!row || v === null) return null;
  row[key] += v;
  return v;
}

function bookCost(l: Ledger, c: CostFact): void {
  const v = book(l, c, 'teacher_cost');
  if (v === null) return;
  const keys: SourceKey[] = c.sources.length > 0 ? c.sources : ['unknown'];
  for (const k of keys) sourceRow(l, k).teacher_cost += v / keys.length;
}

function bookPayment(l: Ledger, p: PaymentFact): void {
  const v = book(l, p, 'revenue');
  if (v !== null) sourceRow(l, p.source).revenue += v;
}

function bookExpense(l: Ledger, e: ExpenseFact): void {
  const v = book(l, e, 'expenses');
  if (v !== null) l.categories[e.category] = (l.categories[e.category] ?? 0) + v;
}

export function financeTotals(f: FinanceFacts): FinanceTotals {
  const months = new Map(
    f.months.map((m) => [m, { month: m, revenue: 0, teacher_cost: 0, expenses: 0 }]),
  );
  const l: Ledger = { conversion: f.conversion, months, categories: {}, bySource: new Map() };
  for (const p of f.payments) bookPayment(l, p);
  for (const c of f.costs) bookCost(l, c);
  for (const e of f.expenses) bookExpense(l, e);
  const { by_month, ...totals } = footMonths([...months.values()], CENTS);
  return {
    ...totals,
    teacher_paid: paidTotal(f),
    by_month,
    expenses_by_category: Object.fromEntries(
      Object.entries(l.categories).map(([c, v]) => [c, round2(v)]),
    ),
    by_source: l.bySource,
  };
}

/** What was paid of the range's earned cost, in the reporting currency; other months left out. */
function paidTotal(f: FinanceFacts): number {
  const inRange = new Set(f.months);
  const shown = f.paid
    .filter((p) => inRange.has(p.month))
    .map((p) => convert(f.conversion, p.amount, p.currency) ?? 0);
  return round2(shown.reduce((sum, v) => sum + v, 0));
}
