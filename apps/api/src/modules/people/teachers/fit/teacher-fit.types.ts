import type { Gender } from '@ab/catalog';
import type { ListedTeacher, TeacherCard, TeacherMatch } from '@ab/schedule';

/** What a student's file says about the pair. */
export interface StudentFile {
  id: string;
  gender: Gender | null;
  teacher_id: string | null;
}

/** Student id → the men who teach them in a running rule or in a lesson ahead. */
export type MenByStudent = ReadonlyMap<string, readonly string[]>;

/** A person gives these students this teacher. */
export interface NewPair {
  teacherId: string;
  studentIds?: readonly string[];
  /** The genders of students who have no file yet. */
  newStudents?: readonly (Gender | null | undefined)[];
}

/** The two fields of a student's file that make a pair; an absent one stays as it is. */
export interface FileChange {
  before: StudentFile;
  change: { gender?: Gender | null | undefined; teacher_id?: string | null | undefined };
}

/** A teacher of a list, with what the card says when the list is for a girl. */
export type TeacherChoice<T extends ListedTeacher> = T &
  Pick<TeacherCard, 'girl_list' | 'current_man'>;

export type Pair = Pick<TeacherMatch, 'teacher' | 'student' | 'isHers'>;

/** Two files about to become one; the rules and lessons of `merged` move to `kept`. */
export interface MergedFiles {
  kept: StudentFile;
  merged: StudentFile | undefined;
  planned: MenByStudent;
  /** The gender of the teacher the kept file names. */
  teacher: Gender | null;
}
