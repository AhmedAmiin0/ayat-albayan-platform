import type { ListedStudent } from '@ab/client-core';

export interface MoveFailedProps {
  error: Error;
  /** Absent where the page is the student's file. */
  listed: ListedStudent | undefined;
}
