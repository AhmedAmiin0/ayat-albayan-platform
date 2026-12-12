import { normalizePhone } from '@ab/core';
import type { BookingResult } from '@ab/schedule';
import type { BookingDraft } from '@/features/teaching/booking/draft/draft';
import type { StudentLabel as PickedStudent } from '@ab/shared';

// What the booked panel offers next (R-SUB-01): the subscription for a regular package, and the way
// back to the chat the lead came from.

const offersSubscription = (d: Pick<BookingDraft, 'kind' | 'course'>): boolean =>
  d.kind === 'package' && !d.course;

/** Each booked student of a regular package; none after a trial, a makeup or a course. */
export function subscribeTargets(d: BookingDraft, r: BookingResult): PickedStudent[] {
  const ids = offersSubscription(d) ? r.student_ids : [];
  const fallback = d.newStudent?.name.trim() ?? '';
  return ids.map((id) => d.students.find((s) => s.id === id) ?? { id, name: fallback, code: null });
}

/** The lead's WhatsApp number (E.164) for returning to the chat; null when not from a lead. */
export function chatPhone(d: Pick<BookingDraft, 'leadId' | 'newStudent'>): string | null {
  if (!d.leadId || !d.newStudent) return null;
  const phone = normalizePhone(d.newStudent.guardianPhone);
  return phone.ok ? phone.e164 : null;
}

/** The student's guardian, else the lead's number. */
export function mediaPhone(
  d: Pick<BookingDraft, 'leadId' | 'newStudent' | 'chatPhone'>,
): string | null {
  return d.chatPhone ?? chatPhone(d);
}

interface Receipt {
  id: string;
  students: readonly { id: string }[];
}
interface ReceiptsFor {
  payer: PickedStudent | undefined;
  /** The booking's own invoice: the first family's. */
  firstId: string | null;
}

/**
 * Each family of a group lesson pays with its own invoice (R-PAY-03), so a payment is recorded only
 * against the invoice listing the payer. The receipt shown is the payer's family's, else the first
 * family's; without its id the oldest, as the list is newest first and other families' come later.
 */
export function bookedReceipts<T extends Receipt>(list: readonly T[], o: ReceiptsFor) {
  const payerInvoice = list.find((i) => i.students.some((s) => s.id === o.payer?.id));
  const first = list.find((i) => i.id === o.firstId) ?? list.at(-1);
  return { shown: payerInvoice ?? first, payerInvoice };
}
