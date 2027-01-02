import type { ReportView } from '@ab/shared';
import { ApiError } from '../../../core/http';
import { reportErrorCode } from '../errors';
import type { FormSends } from './group-report.types';

interface Send {
  isPending: boolean;
  /** Why it was refused; null while it was not. */
  error: unknown;
}

const isCalledOff = (error: unknown): boolean => reportErrorCode(error) === 'lesson_cancelled';

/**
 * What the row hears of a send. Once it is answered the form is locked, and it is no longer pending
 * although the lists are still read again. A lesson called off leaves nothing to be sent again.
 */
export const sendPhase = (
  { isPending, error }: Send,
  locked: boolean,
): Pick<FormSends, 'pending' | 'failed'> => ({
  pending: isPending && !locked,
  failed: Boolean(error) && !locked && !isCalledOff(error),
});

const CHANGED: ReadonlySet<string | null> = new Set(['version_conflict', 'lesson_cancelled']);

/** No answer of the api itself: the report may have been received all the same. */
const isLost = (error: unknown): boolean => !(error instanceof ApiError) || error.status >= 500;

/** After such a send the server may have another copy than the page. */
export const readsAgain = (error: unknown): boolean =>
  isLost(error) || CHANGED.has(reportErrorCode(error));

interface Copies {
  own: Pick<ReportView, 'status' | 'version'>;
  server: Pick<ReportView, 'version'>;
  /** The last send of this form was refused. */
  refused: boolean;
}

/** The open form takes the server's newer copy; a correction still typed is never taken away. */
export const isOvertaken = ({ own, server, refused }: Copies): boolean =>
  server.version > own.version && (refused || own.status === 'draft');
