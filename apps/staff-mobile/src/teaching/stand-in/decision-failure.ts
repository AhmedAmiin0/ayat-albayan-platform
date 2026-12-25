import { apiErrorCode } from '@ab/client-core';
import { t, type ViewerClock } from '@ab/mobile-kit';
import { isOffline } from '@/core/lib/money/payment-errors';
import { rescheduleFailure, type RescheduleFailure } from '@/teaching/reschedule/reschedule-errors';

const M = t.hr.phone.lessons;

/** Codes this screen words itself; the move sheet's «open it again» asks what it did already. */
const WORDS: Readonly<Record<string, string | undefined>> = {
  ...t.hr.standIn.errors,
  stale_time: M.staleTime,
};

const ownWords = (error: unknown): string | null => WORDS[apiErrorCode(error) ?? ''] ?? null;

/** Without an answer the decision may be saved already, so it is never called a failure. */
export function decisionFailure(error: unknown, viewer: ViewerClock): RescheduleFailure {
  const text = isOffline(error) ? M.offline : ownWords(error);
  return text === null
    ? rescheduleFailure(error, viewer.cycle, viewer.tz)
    : { kind: 'error', text };
}
