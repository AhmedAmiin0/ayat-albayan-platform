import type { SalesCourseView } from '@ab/shared';
import { courseView } from '@/sales-course/testing/fixtures';
import { KID } from './fixtures';

/** GET /sales/booking/course for «ريم»: as the API does, it names the student it was asked for. */
export const kidCourse = (): SalesCourseView =>
  courseView({ student: { ...courseView().student, id: KID } });
