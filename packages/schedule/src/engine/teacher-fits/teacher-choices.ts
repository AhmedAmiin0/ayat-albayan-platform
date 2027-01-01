import { isManForGirl, teacherFits } from './teacher-fits';
import type { ListedTeacher, TeacherListFor } from './teacher-fits.types';

/**
 * The teachers a person may choose for one student while only women teach girls. For a girl: the
 * man who teaches her today first, then the women.
 */
export function teacherChoices<T extends ListedTeacher>(list: TeacherListFor<T>): T[] {
  const { teachers, student, hers } = list;
  const fitting = teachers.filter(({ id, gender }) =>
    teacherFits({ teacher: gender, student, ruleOn: true, isHers: hers.includes(id) }),
  );
  const isMan = ({ gender }: T): boolean => isManForGirl(gender, student);
  return [...fitting.filter(isMan), ...fitting.filter((t) => !isMan(t))];
}
