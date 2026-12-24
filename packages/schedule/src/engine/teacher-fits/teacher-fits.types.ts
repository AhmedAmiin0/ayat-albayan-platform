import type { Gender } from '@ab/catalog';
import type { ChosenBy } from './teacher-fits.schemas';

export interface TeacherMatch {
  teacher: Gender | null;
  /** null = the student's file names no gender yet: staff go on without the rule. */
  student: Gender | null;
  /** The academy's setting gender_rule. */
  ruleOn: boolean;
  chosenBy: ChosenBy;
  /** This teacher teaches this student already: an existing pair is never broken up. */
  isHers: boolean;
}

/** A teacher as a list for one student needs them. */
export interface ListedTeacher {
  id: string;
  gender: Gender;
}

export interface TeacherListFor<T extends ListedTeacher> {
  teachers: readonly T[];
  student: Gender | null;
  /** The ids of the teachers who teach this student today. */
  hers: readonly string[];
  ruleOn: boolean;
}
