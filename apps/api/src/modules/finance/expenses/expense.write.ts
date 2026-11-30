import type { TablesInsert, TablesUpdate } from '@ab/db';
import { monthStart, type ExpenseCreate, type ExpenseUpdate } from '@ab/money';

// Expense commands → rows (pure). The accounting month is the one sent, else the paid day's month.

const vendorOf = (vendor: string | null | undefined): string | null => vendor?.trim() || null;

const insertMonth = (input: ExpenseCreate): string =>
  input.month ?? (input.paidOn ?? '').slice(0, 7);

const optionalColumns = (input: ExpenseCreate) => ({
  paid_on: input.paidOn ?? null,
  method: input.method ?? null,
  receipt_path: input.receiptPath ?? null,
  note: input.note ?? null,
});

export function expenseInsert(input: ExpenseCreate, actorId: string): TablesInsert<'expenses'> {
  return {
    month: monthStart(insertMonth(input)),
    category: input.category,
    amount: input.amount,
    currency: input.currency,
    vendor: vendorOf(input.vendor),
    ...optionalColumns(input),
    recurring: input.recurring ?? false,
    created_by: actorId,
  };
}

const COPY = [
  ['category', 'category'],
  ['amount', 'amount'],
  ['currency', 'currency'],
  ['paidOn', 'paid_on'],
  ['method', 'method'],
  ['receiptPath', 'receipt_path'],
  ['recurring', 'recurring'],
  ['isDraft', 'is_draft'],
  ['note', 'note'],
] as const;

/** The month sent, else the month of a sent paid day; undefined leaves the month as it is. */
const patchMonth = (patch: Partial<ExpenseUpdate>): string | undefined =>
  patch.month ?? (patch.paidOn?.slice(0, 7) || undefined);

/**
 * Only the sent fields; `vendor` is trimmed ('' → null); a paid day moves the month unless one is
 * sent.
 */
export function expensePatch(patch: Partial<ExpenseUpdate>): TablesUpdate<'expenses'> {
  const write: Record<string, unknown> = {};
  for (const [from, to] of COPY) if (patch[from] !== undefined) write[to] = patch[from];
  if (patch.vendor !== undefined) write.vendor = vendorOf(patch.vendor);
  const month = patchMonth(patch);
  if (month !== undefined) write.month = monthStart(month);
  return write;
}
