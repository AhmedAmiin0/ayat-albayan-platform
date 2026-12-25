import { apiErrorCode } from '@ab/client-core';
import { standInErrorSchema } from '@ab/schedule';
import { t, type ViewerClock } from '@ab/mobile-kit';
import { isOffline } from '@/core/lib/money/payment-errors';
import { rescheduleFailure, type RescheduleFailure } from '@/teaching/reschedule/reschedule-errors';

const TEXTS = t.hr.standIn.errors;

const ownWords = (error: unknown): string | null => {
  const known = standInErrorSchema.safeParse(apiErrorCode(error));
  return known.success ? TEXTS[known.data] : null;
};

/** Without an answer the decision may be saved already, so it is never called a failure. */
export function decisionFailure(error: unknown, viewer: ViewerClock): RescheduleFailure {
  const text = isOffline(error) ? t.hr.phone.lessons.offline : ownWords(error);
  return text === null
    ? rescheduleFailure(error, viewer.cycle, viewer.tz)
    : { kind: 'error', text };
}
