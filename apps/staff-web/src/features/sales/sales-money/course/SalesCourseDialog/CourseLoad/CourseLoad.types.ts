import type { SalesCourseView } from '@ab/shared';
import type { UseQueryResult } from '@tanstack/react-query';

export interface CourseLoadProps {
  course: UseQueryResult<SalesCourseView>;
}
