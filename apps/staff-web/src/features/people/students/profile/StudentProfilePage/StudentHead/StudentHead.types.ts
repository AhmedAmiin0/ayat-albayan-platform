import type { StudentProfileView } from '@ab/shared';
import type { ReactNode } from 'react';

export interface StudentHeadProps {
  student: StudentProfileView;
  /** The renewal's button, when one is offered. */
  renew: ReactNode;
  onEditGuardian: () => void;
}
