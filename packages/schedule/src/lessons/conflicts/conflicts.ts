import type { Conflict } from '../../schemas';

/** 409 body of POST /booking and POST /lessons/:id/reschedule without override. */
export interface ConflictResponse {
  code: 'conflict';
  conflicts: Conflict[];
}
