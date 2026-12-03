import type { BookingResult } from '@ab/schedule';
import type { StudentLabel as PickedStudent } from '@ab/shared';
import { weekStart, zonedPartsIn } from '@ab/time';
import type { BookingKind, InvoiceView } from '@/features/teaching/booking/draft/contract';

/** The first lesson and its week in the viewer's zone, as the calendar uses. */
export function firstLesson(result: BookingResult, viewer: string) {
  const first = result.lessons.toSorted((a, b) => a.starts_at.localeCompare(b.starts_at))[0];
  return {
    first,
    week: first ? weekStart(zonedPartsIn(new Date(first.starts_at), viewer).date) : undefined,
  };
}

/** The assistant never has an invoice (her course follows the subscription she made). */
export function hasInvoice(kind: BookingKind | undefined, sales: boolean): boolean {
  return !sales && kind !== undefined && kind !== 'trial';
}

/** A package's invoice is paid from here once its subscription is saved, and only once. */
export function canRecordPayment(
  kind: BookingKind | undefined,
  done: { subscribed: boolean; paid: boolean },
  pay: { invoice: InvoiceView | undefined; student: PickedStudent | null | undefined },
): boolean {
  const ready = Boolean(pay.invoice) && Boolean(pay.student);
  return kind === 'package' && done.subscribed && ready && !done.paid;
}

/** The payment dialog's target while it is open. */
export function paymentTarget(
  open: boolean,
  invoice: InvoiceView | undefined,
  student: PickedStudent | null | undefined,
) {
  const target = invoice && student ? { invoiceId: invoice.id, student } : null;
  return open ? target : null;
}
