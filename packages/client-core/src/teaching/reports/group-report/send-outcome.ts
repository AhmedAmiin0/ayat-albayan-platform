import { reportErrorCode } from '../errors';
import type { FormSends } from './group-report.types';

interface Send {
  isPending: boolean;
  /** Why it was refused; null while it was not. */
  error: unknown;
}

/** Sending again meets the same answer: the lesson is off, or the server has a newer report. */
const FINAL: ReadonlySet<string | null> = new Set(['lesson_cancelled', 'version_conflict']);

/**
 * What the row hears of a send. Once it is answered the form is locked, and it is no longer pending
 * although the lists are still read again. «Failed» asks to send again, so a final refusal is not.
 */
export const sendPhase = (
  { isPending, error }: Send,
  locked: boolean,
): Pick<FormSends, 'pending' | 'failed'> => ({
  pending: isPending && !locked,
  failed: Boolean(error) && !locked && !FINAL.has(reportErrorCode(error)),
});
