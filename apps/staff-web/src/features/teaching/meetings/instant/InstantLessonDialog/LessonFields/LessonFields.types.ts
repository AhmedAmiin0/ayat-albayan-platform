import type { Duration } from '@ab/catalog';

export interface TeacherChoice {
  id: string;
  display_name_ar: string;
  display_name_en?: string | null;
}

export interface LessonFieldsProps {
  teacherId: string;
  teachers: readonly TeacherChoice[];
  /** Teachers load once a student fixes the program. */
  hasProgram: boolean;
  teacherMissing: boolean;
  durationMin: Duration;
  onTeacher: (teacherId: string) => void;
  onDuration: (durationMin: Duration) => void;
}
