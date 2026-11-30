import type { TablesInsert } from '@ab/db';
import type { PaymentView } from '@ab/money';
import type { PaymentWrite } from '@ab/shared';
import { studentIdLabel } from '@/common/db/student-label';
import type { Converted } from './payment-inputs';
import type { PaymentRow } from './payments.repo';

const recordedBy = (
  row: PaymentRow,
  recorders: ReadonlyMap<string, string>,
): PaymentView['recorded_by'] => {
  const id = row.recorded_by;
  const name = id === null ? undefined : recorders.get(id);
  return id !== null && name !== undefined ? { id, full_name: name } : null;
};

const originalOf = (row: PaymentRow): PaymentView['original'] => {
  const { original_amount: amount, original_currency: currency, fx_rate: rate } = row;
  const whole = amount !== null && currency !== null && rate !== null;
  return whole ? { amount, currency, fx_rate: rate } : null;
};

/** payments row (+ its package's student) → PaymentView. */
export function toPaymentView(
  row: PaymentRow,
  recorders: ReadonlyMap<string, string>,
): PaymentView {
  const sub = row.subscription;
  return {
    id: row.id,
    subscription_id: row.subscription_id,
    student: studentIdLabel(sub?.student, sub?.student_id ?? ''),
    amount: row.amount,
    currency: row.currency,
    method: row.method,
    paid_at: row.paid_at,
    receipt_path: row.receipt_path,
    recorded_by: recordedBy(row, recorders),
    note: row.note,
    created_at: row.created_at,
    kind: row.kind,
    original: originalOf(row),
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
