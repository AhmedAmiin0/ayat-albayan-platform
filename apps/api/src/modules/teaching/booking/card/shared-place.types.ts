import type { CourseCardLesson, CourseCardShared } from '@ab/shared';

/** What the card says of the student's places on other students' courses. */
export interface SharedPlaces extends CourseCardShared {
  /** Their next lessons, earliest first. */
  upcoming: CourseCardLesson[];
}
