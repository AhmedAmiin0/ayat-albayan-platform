import type { SalesCourseView } from '@ab/shared';
import type { ReactNode } from 'react';

export interface CourseContentProps {
  view: SalesCourseView;
  onClose: () => void;
  /** The booking or the reason it is blocked. */
  children: ReactNode;
}
