import type { TablesInsert } from '@ab/db';
import type { PaymentView } from '@ab/money';
import type { PaymentWrite } from '@ab/shared';
import { studentRef } from '@/modules/finance/subscriptions/subscriptions.mapper';
import type { Converted } from './payment-inputs';
import type { PaymentRow } from './payments.repo';

/** payments row (+ its package's student) → PaymentView. */
export function toPaymentView(
  row: PaymentRow,
  recorders: ReadonlyMap<string, string>,
): PaymentView {
  const recorder = row.recorded_by === null ? undefined : recorders.get(row.recorded_by);
  return {
    id: row.id,
    subscription_id: row.subscription_id,
    student: studentRef(row.subscription?.student ?? null, row.subscription?.student_id ?? ''),
    amount: row.amount,
    currency: row.currency,
    method: row.method,
    paid_at: row.paid_at,
    receipt_path: row.receipt_path,
    recorded_by:
      row.recorded_by !== null && recorder !== undefined
        ? { id: row.recorded_by, full_name: recorder }
        : null,
    note: row.note,
    created_at: row.created_at,
    kind: row.kind,
    original:
      row.original_amount !== null && row.original_currency !== null && row.fx_rate !== null
        ? {
            amount: row.original_amount,
            currency: row.original_currency,
            fx_rate: row.fx_rate,
          }
        : null,
    invoice_id: row.invoice_id,
  };
}

/** A checked new payment → its payments row, recorded by the actor. */
export function toPaymentInsert(
  input: PaymentWrite,
  booked: { subscriptionId: string; converted: Converted; actorId: string },
): TablesInsert<'payments'> {
  return {
    subscription_id: booked.subscriptionId,
    ...booked.converted,
    kind: input.kind,
    invoice_id: input.invoiceId ?? null,
    method: input.method,
    paid_at: input.paidAt,
    receipt_path: input.receiptPath ?? null,
    recorded_by: booked.actorId,
    note: input.note ?? null,
    client_request_id: input.clientRequestId,
  };
}
