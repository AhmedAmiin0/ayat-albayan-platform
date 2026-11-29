import { PAYMENT_METHODS } from '@ab/catalog';
import { parseAmount } from '@ab/money';
import { z } from 'zod';
import { t } from '@ab/web-kit';
import type { ExpenseBody, ExpenseView } from './api';

// The expense dialog's form ↔ the API body (pure, unit-tested).

/** The form offers the manual methods only, so a stored platform method opens blank. */
const formMethod = z.union([z.enum(PAYMENT_METHODS), z.literal('')]).catch('');

export interface ExpenseForm {
  category: string;
  amount: string;
  currency: string;
  paidOn: string;
  vendor: string;
  method: z.infer<typeof formMethod>;
  recurring: boolean;
  note: string;
}

/** Trimmed text, or null when nothing is left. */
const optionalText = (text: string): string | null => text.trim() || null;

/** The stored expense as the form edits it; a new one starts on `today`. */
function storedForm(e: ExpenseView, today: string): ExpenseForm {
  return {
    category: e.category,
    amount: String(e.amount),
    currency: e.currency,
    paidOn: e.paid_on ?? today,
    vendor: e.vendor ?? '',
    method: formMethod.parse(e.method ?? ''),
    recurring: e.recurring,
    note: e.note ?? '',
  };
}

const NEW_FORM: Omit<ExpenseForm, 'paidOn'> = {
  category: 'ads',
  amount: '',
  currency: 'EGP',
  vendor: '',
  method: '',
  recurring: false,
  note: '',
};

export function expenseForm(e: ExpenseView | null, today: string): ExpenseForm {
  return e ? storedForm(e, today) : { ...NEW_FORM, paidOn: today };
}

export type ExpenseCheck =
  | { ok: true; body: ExpenseBody }
  | { ok: false; errors: { amount?: string } };

/** A typed amount that is not blank but cannot be read, or is zero, says so; blank is required. */
const amountError = (typed: string): string =>
  typed.trim() ? t.payments.mobile.amountInvalid : t.common.required;

/** The paid day decides the month when there is one (an expense of «2026-10-03» is October's). */
const expenseMonth = (paidOn: string | null, month: string): string =>
  paidOn ? paidOn.slice(0, 7) : month;

/** Field errors instead of a silent no-op: an empty, zero or badly written amount says why. */
export function expenseBody(form: ExpenseForm, month: string): ExpenseCheck {
  const amount = parseAmount(form.amount);
  if (amount === null || amount <= 0)
    return { ok: false, errors: { amount: amountError(form.amount) } };
  const paidOn = form.paidOn || null;
  return {
    ok: true,
    body: {
      month: expenseMonth(paidOn, month),
      category: form.category,
      amount,
      currency: form.currency,
      paidOn,
      vendor: optionalText(form.vendor),
      method: form.method || null,
      recurring: form.recurring,
      note: optionalText(form.note),
    },
  };
}
