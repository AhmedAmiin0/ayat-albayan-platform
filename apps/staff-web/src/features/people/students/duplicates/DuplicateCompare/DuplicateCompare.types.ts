import type { StudentProfile, StudentRef } from '@ab/shared';
import type { CreateStudentValues } from '@/features/people/students/create/create-student';

export interface DuplicateCompareProps {
  typed: CreateStudentValues;
  candidate: StudentRef;
  /** The candidate's profile; undefined while loading (or if it failed). */
  profile: StudentProfile | undefined;
}
