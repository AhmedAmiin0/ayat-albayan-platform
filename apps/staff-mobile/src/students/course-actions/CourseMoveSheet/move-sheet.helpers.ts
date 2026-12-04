import type { CourseMoveKind } from '@ab/client-core';
import { teacherChangeCalls, timesChangeCalls } from '@/students/course-actions/move-calls';
import type { TeacherPick } from '@/students/course-actions/TeacherStep';

export const moveCallsFor = (studentId: string, teacher: TeacherPick | null) =>
  teacher ? teacherChangeCalls(studentId, teacher.teacherId) : timesChangeCalls(studentId);

export const pickedOf = (teacher: TeacherPick | null) => ({
  teacherId: teacher?.teacherId,
  review: teacher?.keep,
  lines: teacher?.lines,
});

/** The change flow opens on the read view: at once for new times, after a pick for a teacher. */
export function readyFlow<T>(
  data: T | undefined,
  kind: CourseMoveKind,
  teacher: TeacherPick | null,
) {
  return data && (kind === 'times' || teacher !== null) ? data : null;
}
