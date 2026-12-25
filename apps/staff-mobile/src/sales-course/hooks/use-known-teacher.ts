import type { Program } from '@ab/catalog';
import { teacherName } from '@ab/schedule';
import { useBookingTeachers } from '@/booking';
import { locale } from '@ab/mobile-kit';

export interface KnownTeacher {
  /** Her name; '' until loaded or when she is no longer listed (no row is shown then). */
  name: string;
  /** The only state in which continuing with the same days is enabled. */
  bookable: boolean;
  pending: boolean;
  /** The list failed to load: the error with a retry (refetch), never «unavailable». */
  failed: boolean;
  unavailable: boolean;
  /** Re-asks the list (the retry of failed). */
  refetch: () => void;
}

/** Same options as CourseTeacherStep, any gender; nothing is read without an id. */
export function useKnownTeacher(
  student: { id: string; program: Program },
  teacherId: string | undefined,
): KnownTeacher {
  const students = teacherId === undefined ? [] : [{ id: student.id }];
  const teachers = useBookingTeachers({ program: student.program, gender: null, students });
  const known = teacherId !== undefined;
  // An old list stays after a failed refetch: it says nothing about the teacher any more.
  const isRead = known && !teachers.isError && teachers.data !== undefined;
  const found = teachers.data?.find((o) => o.id === teacherId);
  const bookable = isRead && found?.has_availability === true;
  return {
    name: found ? teacherName(found, locale) : '',
    bookable,
    pending: known && teachers.isPending,
    failed: known && teachers.isError,
    unavailable: isRead && !bookable,
    refetch: teachers.refetch,
  };
}
