import { reportErrorCode } from '../errors';
import type { FormSends } from './group-report.types';

interface Send {
  isPending: boolean;
  /** Why it was refused; null while it was not. */
  error: unknown;
}

/** Sending the same again meets the same answer. */
const FINAL: ReadonlySet<string | null> = new Set([
  'lesson_cancelled',
  'version_conflict',
  'edit_window_closed',
  'form_version_mismatch',
  'link_expired',
  'link_not_found',
]);

const isFinal = (error: unknown): boolean => FINAL.has(reportErrorCode(error));

/** The send was refused for good: nothing offers to send it again, but its text is still here. */
export const sendRefused = ({ error }: Send, locked: boolean): boolean => !locked && isFinal(error);

/**
 * What the row hears of a send. Once it is answered the form is locked, and it is no longer pending
 * although the lists are still read again. «Failed» asks to send again, so a final refusal is not.
 */
export const sendPhase = (
  { isPending, error }: Send,
  locked: boolean,
): Pick<FormSends, 'pending' | 'failed'> => ({
  pending: isPending && !locked,
  failed: Boolean(error) && !locked && !isFinal(error),
});
