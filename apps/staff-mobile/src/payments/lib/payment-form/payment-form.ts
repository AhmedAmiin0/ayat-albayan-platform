import type { PaymentMethod } from '@ab/catalog';
import {
  countsForMoney,
  owesMore,
  parseAmount,
  type StudentBalanceView,
  type SubscriptionView,
} from '@ab/money';
import { t } from '@ab/mobile-kit';
import { type Attachment, withAttachment } from '@/payments/receipts/attachments';
import type { PaymentInput } from '@/payments/lib/optimistic';
import { paidAtFor } from '@/core/lib/money/paid-day';
import type { Receipt } from '@/core/lib/receipts/receipt';

/** What the admin has entered so far. Nothing is prefilled that the receipt should say. */
export interface PaymentDraft {
  amountText: string;
  method?: PaymentMethod;
  /** Days back on the Riyadh calendar; 0 = today (paid-day.ts). */
  daysAgo: number;
  /** Any method but a bank transfer: one optional slip photo. */
  receipt: Receipt | null;
  /** Bank transfers only, up to 5. */
  attachments: Attachment[];
}

export const emptyDraft: PaymentDraft = {
  amountText: '',
  daysAgo: 0,
  receipt: null,
  attachments: [],
};

/**
 * The method picked. Onto a bank transfer the slip already picked becomes its first attachment;
 * away from it the attachments are dropped (the API takes them for a bank transfer only).
 */
export function withMethod(draft: PaymentDraft, method: PaymentMethod): PaymentDraft {
  if (method !== 'bank') return { ...draft, method, attachments: [] };
  const attachments = draft.receipt
    ? withAttachment(draft.attachments, { kind: 'file', receipt: draft.receipt })
    : draft.attachments;
  return { ...draft, method, receipt: null, attachments };
}

/** A picked file, which may be read only after another method was chosen. */
export function withFile(draft: PaymentDraft, receipt: Receipt): PaymentDraft {
  if (draft.method !== 'bank') return { ...draft, receipt };
  return { ...draft, attachments: withAttachment(draft.attachments, { kind: 'file', receipt }) };
}

// An unused cancel is never owed; a stopped package (991) owes its stored
// decision (owedFor).
const owed = (p: SubscriptionView) => countsForMoney(p) && owesMore(p);

/**
 * Packages a payment can go to: the current one, any older one still owed money and the one the
 * form holds, oldest first. The held one stays whatever becomes of it: what was entered is about
 * it, and the optimistic balance says «nothing owed» while its full rest is still on its way.
 */
export function payablePackages(balance: StudentBalanceView, heldId?: string): SubscriptionView[] {
  const named = [balance.current?.id, heldId];
  return balance.packages.filter((p) => named.includes(p.id) || owed(p));
}

/** The oldest package still owed money (packages are used FIFO too), else the current one. */
export function defaultPackage(balance: StudentBalanceView): SubscriptionView | null {
  return balance.packages.find(owed) ?? balance.current;
}

/** The package the form is on: the held one, else the default. */
export function chosenPackage(
  balance: StudentBalanceView,
  heldId: string | undefined,
): SubscriptionView | null {
  return payablePackages(balance, heldId).find((p) => p.id === heldId) ?? defaultPackage(balance);
}

interface DraftCheck {
  input?: PaymentInput;
  errors: { amount?: string; method?: string };
}

/**
 * The payment to send, or why not. The currency is always the package's (v1 rule, docs/11 §7:
 * another currency is 400 currency_mismatch), so it is never asked.
 */
export function checkDraft(
  draft: PaymentDraft,
  context: { sub: SubscriptionView; now: Date },
): DraftCheck {
  const amount = parseAmount(draft.amountText);
  const errors: DraftCheck['errors'] = {};
  if (amount === null) {
    errors.amount = draft.amountText.trim() ? t.payments.mobile.amountInvalid : t.common.required;
  }
  if (!draft.method) errors.method = t.common.required;
  if (amount === null || !draft.method) return { errors };
  const { sub, now } = context;
  const bank = draft.method === 'bank';
  return {
    errors,
    input: {
      subscriptionId: sub.id,
      student: sub.student,
      amount,
      currency: sub.currency,
      method: draft.method,
      paidAt: paidAtFor(now, draft.daysAgo).toISOString(),
      receipt: bank ? null : draft.receipt,
      ...(bank && draft.attachments.length ? { attachments: draft.attachments } : {}),
    },
  };
}
