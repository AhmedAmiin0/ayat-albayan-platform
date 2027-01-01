import type { Gender } from '@ab/catalog';
import type {
  FileChange,
  FilePairs,
  MenByStudent,
  MergedFiles,
  NewPairs,
  Pair,
  StudentFile,
} from './teacher-fit.types';

const menOf = (planned: MenByStudent, studentId: string): readonly string[] =>
  planned.get(studentId) ?? [];

/** One student's men of today, the file's teacher among them. */
export const herMen = (planned: MenByStudent, file: StudentFile | undefined): string[] =>
  [...planned.values()].flat().concat(file?.teacher_id ?? []);

const teaches = (
  teacherId: string,
  { id, teacher_id }: StudentFile,
  planned: MenByStudent,
): boolean => teacher_id === teacherId || menOf(planned, id).includes(teacherId);

interface NewMen {
  men: readonly string[];
  girls: readonly StudentFile[];
  planned: MenByStudent;
  newStudents: NonNullable<NewPairs['newStudents']>;
}

/** Each man with each girl, and with each student who has no file yet. */
export const menPairs = ({ men, girls, planned, newStudents }: NewMen): Pair[] =>
  men.flatMap((man) => [
    ...girls.map((girl) => ({
      teacher: 'male' as const,
      student: girl.gender,
      isHers: teaches(man, girl, planned),
    })),
    ...newStudents.map((gender) => ({
      teacher: 'male' as const,
      student: gender ?? null,
      isHers: false,
    })),
  ]);

/** The file as it stands after the change; a field left out stays. */
export const after = ({ before, change }: FileChange) => ({
  gender: change.gender === undefined ? before.gender : change.gender,
  teacher_id: change.teacher_id === undefined ? before.teacher_id : change.teacher_id,
});

interface ChangedFile {
  edit: FileChange;
  planned: MenByStudent;
  /** The gender of the teacher the file names after the change. */
  teacher: Gender | null;
}

/**
 * Clearing the gender does not make her a stranger: she is judged as the file knew her. Where it
 * said nothing, the man who teaches her today is hers already; a boy's teacher is not.
 */
export function filePairs({ edit, planned, teacher }: ChangedFile): FilePairs {
  const { before } = edit;
  const next = after(edit);
  const student = next.gender ?? before.gender;
  const mayBeHers = before.gender !== 'male';
  const isHers = mayBeHers && teaches(next.teacher_id ?? '', before, planned);
  const men = menOf(planned, before.id);
  return {
    file: { teacher, student, isHers },
    lessons: men.map(() => ({ teacher: 'male' as const, student, isHers: mayBeHers })),
  };
}

/** Who taught a girl in either file goes on; the second names the gender the kept one lacks. */
export function mergePairs({ kept, merged, planned, teacher }: MergedFiles): FilePairs {
  const student = kept.gender ?? merged?.gender ?? null;
  const files = [kept, ...(merged ? [merged] : [])];
  const girls = files.filter((file) => file.gender === 'female');
  const isHers = (id: string) => girls.some((girl) => teaches(id, girl, planned));
  const men = files.flatMap((file) => menOf(planned, file.id));
  return {
    file: { teacher, student, isHers: isHers(kept.teacher_id ?? '') },
    lessons: men.map((id) => ({ teacher: 'male' as const, student, isHers: isHers(id) })),
  };
}
