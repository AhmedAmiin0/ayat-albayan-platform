import type { Program } from '@ab/catalog';
import { teacherName } from '@ab/schedule';
import { useBookingTeachers } from '@/booking/shared/queries';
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

type Teachers = ReturnType<typeof useBookingTeachers>;
type TeacherOption = NonNullable<Teachers['data']>[number];
type Flags = Pick<KnownTeacher, 'bookable' | 'pending' | 'failed' | 'unavailable'>;

const NO_TEACHER: Flags = { bookable: false, pending: false, failed: false, unavailable: false };

function teacherFlags(teachers: Teachers, found: TeacherOption | undefined): Flags {
  const bookable = teachers.isSuccess && found?.has_availability === true;
  return {
    bookable,
    pending: teachers.isPending,
    failed: teachers.isError,
    unavailable: teachers.isSuccess && !bookable,
  };
}

/** Same options as CourseTeacherStep, any gender; nothing is read without an id. */
export function useKnownTeacher(program: Program, teacherId: string | undefined): KnownTeacher {
  const known = teacherId !== undefined;
  const teachers = useBookingTeachers({ program, gender: null, enabled: known });
  const found = teachers.data?.find((o) => o.id === teacherId);
  return {
    name: found ? teacherName(found, locale) : '',
    ...(known ? teacherFlags(teachers, found) : NO_TEACHER),
    refetch: () => void teachers.refetch(),
  };
}
