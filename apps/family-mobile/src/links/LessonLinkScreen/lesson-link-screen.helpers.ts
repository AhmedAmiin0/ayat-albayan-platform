import type { PortalLessons, PortalReports } from '@ab/shared';
import type { OwnerChild } from '@/links/lesson-target.types';

interface ChildReads {
  lessons: readonly (PortalLessons | undefined)[];
  reports: readonly (PortalReports | undefined)[];
}

/** Each child's upcoming lessons and the lessons of its sent reports, in the students' order. */
export const ownerChildren = (studentIds: readonly string[], reads: ChildReads): OwnerChild[] =>
  studentIds.map((studentId, i) => ({
    studentId,
    lessonIds: [
      ...(reads.lessons[i]?.lessons ?? []).map((lesson) => lesson.id),
      ...(reads.reports[i]?.reports ?? []).map((report) => report.lesson_id),
    ],
  }));

interface Read {
  isError: boolean;
  data: unknown;
}

/** Failed with nothing cached: a read that still holds data keeps showing it. */
export const failedEmpty = (read: Read): boolean => read.isError && read.data === undefined;
