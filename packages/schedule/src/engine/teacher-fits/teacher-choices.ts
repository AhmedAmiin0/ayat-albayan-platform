import { isManForGirl, teacherFits } from './teacher-fits';
import type { ListedTeacher, TeacherListFor } from './teacher-fits.types';

/**
 * The teachers a person may choose for one student. For a girl: the man who teaches her today
 * first, then the women, then (while the rule is off) the other men.
 */
export function teacherChoices<T extends ListedTeacher>(list: TeacherListFor<T>): T[] {
  const { teachers, student, ruleOn } = list;
  const isHers = ({ id }: T): boolean => list.hers.includes(id);
  const isMan = ({ gender }: T): boolean => isManForGirl(gender, student);
  const fitting = teachers.filter((t) =>
    teacherFits({ teacher: t.gender, student, ruleOn, chosenBy: 'person', isHers: isHers(t) }),
  );
  const men = fitting.filter(isMan);
  return [
    ...men.filter(isHers),
    ...fitting.filter((t) => !isMan(t)),
    ...men.filter((t) => !isHers(t)),
  ];
}
