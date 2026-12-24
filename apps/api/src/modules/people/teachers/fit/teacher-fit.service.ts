import type { Gender } from '@ab/catalog';
import {
  isManForGirl,
  teacherChoices,
  teacherFits,
  type ListedTeacher,
  type TeacherMatch,
  type TeachersFor,
} from '@ab/schedule';
import { Injectable } from '@nestjs/common';
import { conflict } from '@/common/http/errors';
import { TeachersSettings } from '@/modules/people/teachers/teachers.settings';
import { TeacherFitRepo } from './teacher-fit.repo';
import type {
  FileChange,
  MenByStudent,
  NewPair,
  StudentFile,
  TeacherChoice,
} from './teacher-fit.types';

type Pair = Pick<TeacherMatch, 'teacher' | 'student' | 'isHers'>;

const fits = (pair: Pair, ruleOn: boolean): boolean =>
  teacherFits({ ...pair, ruleOn, chosenBy: 'person' });

const menOf = (planned: MenByStudent, studentId: string): readonly string[] =>
  planned.get(studentId) ?? [];

const teaches = (teacherId: string, { id, teacher_id }: StudentFile, planned: MenByStudent) =>
  teacher_id === teacherId || menOf(planned, id).includes(teacherId);

/** The file as it stands after the change; a field left out stays. */
const after = ({ before, change }: FileChange) => ({
  gender: change.gender === undefined ? before.gender : change.gender,
  teacher_id: change.teacher_id === undefined ? before.teacher_id : change.teacher_id,
});

/**
 * Refuses a new pair of a male teacher and a girl with 409 gender_rule, before the save writes
 * anything (docs/03 R-OPEN). A pair that exists is never touched.
 */
@Injectable()
export class TeacherFit {
  constructor(
    private readonly repo: TeacherFitRepo,
    private readonly settings: TeachersSettings,
  ) {}

  /**
   * The teachers a person may choose for one student, in the order to show them; a list for nobody
   * stays as it is. The setting comes through the cache: the save asks again.
   */
  async choices<T extends ListedTeacher>(
    teachers: readonly T[],
    { studentId, studentGender }: TeachersFor,
  ): Promise<TeacherChoice<T>[]> {
    const ids = studentId ? [studentId] : [];
    const [file] = await this.repo.students(ids);
    const { gender, teacher_id } = file ?? { gender: studentGender, teacher_id: null };
    if (gender !== 'female') return [...teachers];
    const [planned, { gender_rule: ruleOn }] = await Promise.all([
      this.repo.plannedMen(ids),
      this.settings.read(),
    ]);
    const hers = [...planned.values()].flat().concat(teacher_id ?? []);
    const girl_list = ruleOn ? 'women_only' : 'women_first';
    return teacherChoices({ teachers, student: gender, hers, ruleOn }).map((t) => ({
      ...t,
      girl_list,
      ...(isManForGirl(t.gender, gender) && hers.includes(t.id) ? { current_man: true } : {}),
    }));
  }

  /** While the rule is on, a wish for a teacher's gender saved in a girl's file says nothing. */
  async onlyWomen(student: Gender | null): Promise<boolean> {
    return student === 'female' && (await this.settings.read()).gender_rule;
  }

  async assertPair({ teacherId, studentIds = [], newStudents = [] }: NewPair): Promise<void> {
    const [teacher, files, planned] = await Promise.all([
      this.repo.teacherGender(teacherId),
      this.repo.students(studentIds),
      this.repo.plannedMen(studentIds),
    ]);
    await this.assertFits([
      ...files.map((file) => ({
        teacher,
        student: file.gender,
        isHers: teaches(teacherId, file, planned),
      })),
      ...newStudents.map((gender) => ({ teacher, student: gender ?? null, isHers: false })),
    ]);
  }

  async assertFile(edit: FileChange): Promise<void> {
    const { before } = edit;
    const next = after(edit);
    if (next.gender === before.gender && next.teacher_id === before.teacher_id) return;
    const planned = await this.repo.plannedMen([before.id]);
    const wasGirl = before.gender === 'female';
    const teacher = next.teacher_id ? await this.repo.teacherGender(next.teacher_id) : null;
    const isHers = wasGirl && teaches(next.teacher_id ?? '', before, planned);
    const student = next.gender;
    await this.assertFits([
      { teacher, student, isHers },
      ...menOf(planned, before.id).map(() => ({
        teacher: 'male' as const,
        student,
        isHers: wasGirl,
      })),
    ]);
  }

  async assertTeacherGender(teacherId: string, gender: Gender | undefined): Promise<void> {
    if (gender !== 'male' || (await this.repo.teacherGender(teacherId)) === 'male') return;
    const student = (await this.repo.teachesGirl(teacherId)) ? 'female' : null;
    await this.assertFits([{ teacher: gender, student, isHers: false }]);
  }

  /** Rules and lessons of the second file move; its own teacher field is dropped with it. */
  async assertMerge({ keptId, mergedId }: { keptId: string; mergedId: string }): Promise<void> {
    const ids = [keptId, mergedId];
    const [files, planned] = await Promise.all([
      this.repo.students(ids),
      this.repo.plannedMen(ids),
    ]);
    const kept = files.find((f) => f.id === keptId);
    const wasGirl = files.some((f) => f.id === mergedId && f.gender === 'female');
    if (!kept) return;
    await this.assertFits(
      menOf(planned, mergedId).map((teacherId) => ({
        teacher: 'male' as const,
        student: kept.gender,
        isHers: wasGirl || teaches(teacherId, kept, planned),
      })),
    );
  }

  /** The girls who still have a man: they go on until the office has found a woman for them. */
  girlsWithMan(): Promise<string[]> {
    return this.repo.girlsTaughtByMen();
  }

  /** The setting is read only when the answer depends on it. */
  private async assertFits(pairs: readonly Pair[]): Promise<void> {
    if (pairs.every((pair) => fits(pair, true))) return;
    if (await this.repo.ruleOn()) throw conflict('gender_rule');
  }
}
