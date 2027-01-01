import type { Gender } from '@ab/catalog';
import type { TeacherMatch } from './teacher-fits.types';

export const isManForGirl = (teacher: Gender | null, student: Gender | null): boolean =>
  teacher === 'male' && student === 'female';

/** Whether this teacher may be given to this student. */
export const teacherFits = ({ teacher, student, ruleOn, isHers }: TeacherMatch): boolean =>
  !ruleOn || isHers || !isManForGirl(teacher, student);
