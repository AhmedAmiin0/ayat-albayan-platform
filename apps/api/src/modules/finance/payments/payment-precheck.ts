import type { PaymentWrite } from '@ab/shared';
import { countsForMoney } from '@ab/money';
import { conflict } from '@/common/http/errors';
import type { CheckedAttachment } from './attachments/payment-attachments.service';
import type { Converted, PaymentInputs } from './payment-inputs';
import type { PaymentRow, PaymentsRepo, PaymentSubscription } from './payments.repo';

/**
 * An unused-cancelled package's money is frozen (it stays net 0; migration 934
 * refuses it too). A stopped one keeps its money (migration 991): its payments
 * stay editable.
 */
export function notCancelled(row: PaymentRow): PaymentRow {
  if (row.subscription && !countsForMoney(row.subscription))
    throw conflict('subscription_cancelled');
  return row;
}

interface PrecheckDeps {
  payments: PaymentsRepo;
  inputs: PaymentInputs;
}

export interface Prechecked {
  files: CheckedAttachment[];
  converted: Converted;
}

/**
 * Every check a new payment passes before its insert (not a cancelled package, the form's files,
 * the invoice and whether it is already used, the conversion, the refund cap). PaymentsService runs
 * it inside one try: a refusal here may only mean a racing send of the same form booked it first,
 * so it replays when that payment exists.
 */
export async function precheckPayment(
  deps: PrecheckDeps,
  v: { input: PaymentWrite; sub: PaymentSubscription },
): Promise<Prechecked> {
  const { input, sub } = v;
  // An unused-cancelled package takes no money; migration 934 refuses the row
  // too. A stopped one still does: the family settles what it owes (migration 991).
  if (!countsForMoney(sub)) throw conflict('subscription_cancelled');
  const files = await deps.inputs.files.check(sub.id, input);
  await checkInvoice(deps, input.invoiceId, sub.student_id);
  const converted = await deps.inputs.convert(input, sub);
  if (input.kind === 'refund' && converted.amount > (await deps.payments.netPaid(sub.id)))
    throw conflict('refund_exceeds_paid');
  return { files, converted };
}

/** The invoice must be the student's and not already paid by another payment. */
async function checkInvoice(deps: PrecheckDeps, invoiceId: string | undefined, studentId: string) {
  if (!invoiceId) return;
  await deps.inputs.checkInvoice(invoiceId, studentId);
  if (await deps.payments.byInvoice(invoiceId)) throw conflict('invoice_used');
}
