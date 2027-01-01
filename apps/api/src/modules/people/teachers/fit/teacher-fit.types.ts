import type { Gender } from '@ab/catalog';
import type { ListedTeacher, TeacherCard, TeacherMatch, TeachersFor } from '@ab/schedule';

/** What a student's file says about the pair. */
export interface StudentFile {
  id: string;
  gender: Gender | null;
  teacher_id: string | null;
}

/** Student id → the men who teach them in a running rule or in a lesson ahead. */
export type MenByStudent = ReadonlyMap<string, readonly string[]>;

interface NewStudents {
  studentIds?: readonly string[];
  /** The genders of students who have no file yet. */
  newStudents?: readonly (Gender | null | undefined)[];
}

/** A person gives these students this teacher. */
export interface NewPair extends NewStudents {
  teacherId: string;
}

/** One save gives these students several teachers: each student each of them. */
export interface NewPairs extends NewStudents {
  teacherIds: readonly string[];
}

/** A girl whom a man teaches now: in her file, in a running rule or in a lesson ahead. */
export interface GirlWithMan {
  id: string;
  code: string | null;
  /** His name as the lists show it. */
  man: string;
}

/** The two fields of a student's file that make a pair; an absent one stays as it is. */
export interface FileChange {
  before: StudentFile;
  change: { gender?: Gender | null | undefined; teacher_id?: string | null | undefined };
}

/**
 * Whose list, and for what: after a clash at the payment other days are booked with the teacher of
 * the paid plan, so a list to book from holds him too.
 */
export type ListFor = TeachersFor & { isToBook?: boolean };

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

/** The pairs a file would hold: with the teacher it names, and with the men still ahead. */
export interface FilePairs {
  file: Pair;
  lessons: Pair[];
}
