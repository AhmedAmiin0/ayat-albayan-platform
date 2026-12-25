import type { Gender } from '@ab/catalog';
import type { BookingTeacherOption } from '@ab/schedule';

export interface InstantTeacherFieldProps {
  /** Absent before a student is picked and while the list loads. */
  teachers: readonly BookingTeacherOption[] | undefined;
  /** A girl's empty list then says that no woman is free. */
  studentGender: Gender | null;
  /** Off before a student is picked: the student's program lists the teachers. */
  disabled: boolean;
  error: string | undefined;
  value: string;
  onChange: (teacherId: string) => void;
}
