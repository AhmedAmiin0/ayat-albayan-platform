import type { CallButtonState } from '@ab/client-core';
import type { ClockOptions } from '@ab/time';

export interface CallRowProps {
  state: CallButtonState;
  /** The student's clock. */
  clock: ClockOptions;
  studentId: string;
}
