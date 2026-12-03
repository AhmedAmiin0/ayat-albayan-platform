import type { PaymentMethod } from '@ab/catalog';
import { amountProblem, parseAmount, type AmountProblem } from '@ab/money';
import { t } from '@ab/mobile-kit';
import { paidAtFor } from '@/core/lib/money/paid-day';
import type { Receipt } from '@/core/lib/receipts/receipt';
import { egp } from './format';

/** The admin's payment form entry. The method is not preselected: the receipt says which. */
export interface PayDraft {
  amountText: string;
  method?: PaymentMethod;
  /** Days back on the Riyadh calendar; 0 = today (payments/paid-day.ts). */
  daysAgo: number;
  receipt: Receipt | null;
}

export interface PayInput {
  amount: number;
  method: PaymentMethod;
  paidAt: string;
  receipt: Receipt | null;
  /** The ticked sessions; undefined = every unpaid one, oldest first (the API's default). */
  earningIds: string[] | undefined;
}

interface PayCheck {
  input?: PayInput;
  errors: { amount?: string; method?: string };
}

function amountLine(problem: NonNullable<AmountProblem>, ceiling: number): string {
  const lines = {
    required: () => t.common.required,
    invalid: () => t.payments.mobile.amountInvalid,
    overpayment: () => t.earnings.overpayment.replace('{amount}', egp(ceiling)),
  };
  return lines[problem]();
}

/**
 * The payment to send, or why not. `ceiling` = what the ticked sessions (or the whole balance)
 * still owe.
 */
export function checkPayDraft(
  draft: PayDraft,
  ctx: { ceiling: number; now: Date; earningIds: string[] | undefined },
): PayCheck {
  const amount = parseAmount(draft.amountText);
  const problem = amountProblem({ amount, text: draft.amountText, ceiling: ctx.ceiling });
  const errors: PayCheck['errors'] = {
    ...(problem && { amount: amountLine(problem, ctx.ceiling) }),
    ...(!draft.method && { method: t.common.required }),
  };
  if (problem || amount === null || !draft.method) return { errors };
  const paidAt = paidAtFor(ctx.now, draft.daysAgo).toISOString();
  return {
    errors,
    input: {
      amount,
      method: draft.method,
      paidAt,
      receipt: draft.receipt,
      earningIds: ctx.earningIds,
    },
  };
}
