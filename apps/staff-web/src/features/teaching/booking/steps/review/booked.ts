import { normalizePhone } from '@ab/core';
import type { BookingResult } from '@ab/schedule';
import type { BookingDraft } from '@/features/teaching/booking/draft/draft';
import type { StudentLabel as PickedStudent } from '@ab/shared';

// What the booked panel offers next (R-SUB-01): the subscription for a regular package, and the way
// back to the chat the lead came from.

/** Null after a trial, makeup or the assistant's course; siblings subscribe from their profiles. */
export function subscribeTarget(d: BookingDraft, r: BookingResult): PickedStudent | null {
  const id = r.student_ids[0];
  if (!subscribes(d) || !id) return null;
  return d.students.find((s) => s.id === id) ?? { id, name: newStudentName(d), code: null };
}

const subscribes = (d: BookingDraft): boolean => d.kind === 'package' && !d.course;

const newStudentName = (d: BookingDraft): string => d.newStudent?.name.trim() ?? '';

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
