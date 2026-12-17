import type { CallButtonState } from '@ab/client-core';

export interface Props {
  state: CallButtonState;
  /** The family's clock for this student. */
  tz: string;
}
