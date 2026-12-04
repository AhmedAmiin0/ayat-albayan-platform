import { PAYMENT_METHODS, type PaymentMethod } from '@ab/catalog';
import { t, type FilterPill } from '@ab/mobile-kit';
import type { PaymentDraft } from '@/payments/lib/payment-form';

/** '' = no method picked yet: the receipt says which one, so none is preselected. */
export const methodPills = (): FilterPill<PaymentMethod | ''>[] =>
  PAYMENT_METHODS.map((m) => ({ value: m, label: t.enums.paymentMethod[m] }));

const uploads = (draft: PaymentDraft) =>
  draft.receipt !== null || draft.attachments.some((a) => a.kind === 'file');

export function submitLabel(pending: boolean, draft: PaymentDraft): string {
  if (!pending) return t.payments.mobile.record;
  return uploads(draft) ? t.payments.uploading : t.common.saving;
}
