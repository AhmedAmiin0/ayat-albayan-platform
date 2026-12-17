import type { PortalLesson, PortalLessons, PortalStudent } from '@ab/shared';

export interface Props {
  lessons: PortalLessons;
  student: PortalStudent;
  skip: PortalLesson | null;
  exceptNext: boolean;
}
