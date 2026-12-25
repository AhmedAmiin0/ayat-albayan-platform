import { counted } from '@ab/core';
import { t } from '@ab/mobile-kit';

/** The reason (when typed) and the booked count the person saw; no count when the check failed. */
export function cancelBody(input: { reason: string; booked: number | undefined }) {
  const text = input.reason.trim();
  return {
    ...(text ? { reason: text } : {}),
    ...(input.booked === undefined ? {} : { lessons: input.booked }),
  };
}

/** The warning line of the confirmation; none when no lesson is booked. */
export const lessonsLine = (booked: number | undefined): string | null =>
  booked ? counted(t.subscriptions.cancel.lessons, booked) : null;
