import type { SalesCourseView } from '@ab/shared';
import type { CourseChangeEntry } from '@/sales-course/components/CourseOpening';
import type { useCourseWizard } from './use-course-wizard';

export interface Teacher {
  id: string;
  name: string;
}

export interface CourseWizardProps {
  /** A bookable course (courseBlock is null): a subscription and its weekly days are known. */
  view: SalesCourseView;
  onLeave: () => void;
  transfer?: (() => void) | undefined;
  change?: CourseChangeEntry | undefined;
}

/** What each step's view reads: the wizard's props and its state. */
export interface StepViewProps extends CourseWizardProps {
  wizard: ReturnType<typeof useCourseWizard>;
}
