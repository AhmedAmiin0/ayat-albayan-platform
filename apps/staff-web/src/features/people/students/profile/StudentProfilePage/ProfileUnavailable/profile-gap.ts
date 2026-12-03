import { ApiError } from '@ab/web-kit';
import type { ProfileGap } from './ProfileUnavailable.types';

const isMissing = (error: unknown) => error instanceof ApiError && error.status === 404;

const GAPS: readonly [ProfileGap, (error: unknown) => boolean][] = [
  ['loading', (error) => error === null],
  ['missing', isMissing],
];

/** Why the student file cannot show yet: still loading, gone, or failed to read. */
export function profileGap(error: unknown): ProfileGap {
  return GAPS.find(([, matches]) => matches(error))?.[0] ?? 'failed';
}
