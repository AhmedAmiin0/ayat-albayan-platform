import { ApiError, apiErrorCode } from '@ab/client-core';
import type { ReadLook, ReadState } from './read-state.types';

const PART_OFF = 'hr_part_off';

const isGone = (error: unknown): boolean => error instanceof ApiError && error.status === 404;

const goneState = (error: unknown): ReadState =>
  apiErrorCode(error) === PART_OFF ? 'off' : 'missing';

/** A read with nothing cached. */
const emptyState = ({ error, isPaused }: ReadLook): ReadState =>
  isPaused || error !== null ? 'failed' : 'loading';

/**
 * null once the screen has something to show. A 404 or a switched-off part hides the cached copy
 * too; a later read that only failed leaves it on screen.
 */
export function readStateOf(on: boolean, query: ReadLook): ReadState | null {
  if (!on) return 'off';
  const without = query.data === undefined ? emptyState(query) : null;
  return isGone(query.error) ? goneState(query.error) : without;
}
