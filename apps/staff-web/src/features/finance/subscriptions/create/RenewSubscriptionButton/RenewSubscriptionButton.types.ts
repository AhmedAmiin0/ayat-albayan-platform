import type { StudentStatus } from '@ab/catalog';
import type { StudentLabel } from '@ab/shared';
import type { ReactNode } from 'react';

export type RenewingStudent = StudentLabel & { status: StudentStatus };

export interface RenewSubscriptionButtonProps {
  student: RenewingStudent;
  /** The page head's primary action (filled), else a secondary one. */
  primary?: boolean;
  /**
   * Draws what is around the button, which may move there or go: the open renewal and its answer
   * are kept here, out of the way of that.
   */
  children?: (button: ReactNode) => ReactNode;
}
