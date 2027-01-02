import type { RenewalPreview, RenewalProblem } from '@ab/shared';
import { ApiError, t } from '@ab/web-kit';

interface ReadPreview {
  data: RenewalPreview | undefined;
  error: unknown;
}

/** A build without the payments does not know the list at all. */
export const isNotBuiltIn = (error: unknown): boolean =>
  error instanceof ApiError && error.status === 404;

const problemsOf = ({ data, error }: ReadPreview): readonly RenewalProblem[] =>
  isNotBuiltIn(error) ? ['payments_off'] : (data?.problems ?? []);

/** What stands in the way of every message, in words; no line when nothing does. */
export const problemWords = (read: ReadPreview): string[] =>
  problemsOf(read).map((problem) => t.paymentLinks.auto.preview.problems[problem]);
