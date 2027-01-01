import { PAYMENT_METHODS } from '@ab/catalog';
import { parseAmount } from '@ab/money';
import { z } from 'zod';
import { t } from '@ab/web-kit';
import type { ExpenseBody, ExpenseView } from './api';

// The expense dialog's form ↔ the API body (pure, unit-tested).

/** The form offers the manual methods only, so a stored platform method opens blank. */
export const expenseMethodSchema = z.union([z.enum(PAYMENT_METHODS), z.literal('')]).catch('');

export type ExpenseForm = {
  category: string;
  amount: string;
  currency: string;
  paidOn: string;
  vendor: string;
  method: z.infer<typeof expenseMethodSchema>;
  recurring: boolean;
  note: string;
};

export function expenseForm(e: ExpenseView | null, today: string): ExpenseForm {
  return {
    category: e?.category ?? 'ads',
    amount: e ? String(e.amount) : '',
    currency: e?.currency ?? 'EGP',
    paidOn: e?.paid_on ?? today,
    vendor: e?.vendor ?? '',
    method: expenseMethodSchema.parse(e?.method ?? ''),
    recurring: e?.recurring ?? false,
    note: e?.note ?? '',
  };
}

/** A new expense opens on today, or on the 1st of another month in view (the paid day sets it). */
export function newExpenseDay({ month, today }: { month: string; today: string }): string {
  return today.startsWith(month) ? today : `${month}-01`;
}

const isPositive = (amount: number | null): amount is number => amount !== null && amount > 0;

const problemOf = (text: string) => (text.trim() ? 'invalid' : 'required');

/** An empty amount is required; a zero or badly written one is invalid. */
export function expenseAmountProblem(text: string): 'invalid' | 'required' | null {
  return isPositive(parseAmount(text)) ? null : problemOf(text);
}

export type ExpenseCheck =
  | { ok: true; body: ExpenseBody }
  | { ok: false; errors: { amount?: string } };

/** Field errors instead of a silent no-op: an empty, zero or badly written amount says why. */
export function expenseBody(form: ExpenseForm, month: string): ExpenseCheck {
  const amount = parseAmount(form.amount);
  if (!isPositive(amount)) {
    const invalid = problemOf(form.amount) === 'invalid';
    return {
      ok: false,
      errors: { amount: invalid ? t.payments.mobile.amountInvalid : t.common.required },
    };
  }
  const paidOn = form.paidOn || null;
  return {
    ok: true,
    body: {
      // the paid day decides the month when there is one (an expense of «2026-10-03» is October's)
      month: paidOn ? paidOn.slice(0, 7) : month,
      category: form.category,
      amount,
      currency: form.currency,
      paidOn,
      vendor: form.vendor.trim() || null,
      method: form.method || null,
      recurring: form.recurring,
      note: form.note.trim() || null,
    },
  };
}
