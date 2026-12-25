import type { Gender } from '@ab/catalog';
import {
  isManForGirl,
  teacherChoices,
  teacherFits,
  type ListedTeacher,
  type TeachersFor,
} from '@ab/schedule';
import { Injectable } from '@nestjs/common';
import { conflict } from '@/common/http/errors';
import { TeachersSettings } from '@/modules/people/teachers/teachers.settings';
import { after, filePairs, mergePairs, teaches } from './teacher-fit.pairs';
import { TeacherFitRepo } from './teacher-fit.repo';
import type { FileChange, NewPair, Pair, TeacherChoice } from './teacher-fit.types';

const fits = (pair: Pair, ruleOn: boolean): boolean =>
  teacherFits({ ...pair, ruleOn, chosenBy: 'person' });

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
    const [planned, teacher] = await Promise.all([
      this.repo.plannedMen([before.id]),
      this.genderOf(next.teacher_id),
    ]);
    await this.assertFits(filePairs({ edit, planned, teacher }));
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
    const [kept, merged] = ids.map((id) => files.find((file) => file.id === id));
    if (!kept) return;
    const teacher = await this.genderOf(kept.teacher_id);
    await this.assertFits(mergePairs({ kept, merged, planned, teacher }));
  }

  /** The girls who still have a man: they go on until the office has found a woman for them. */
  girlsWithMan(): Promise<string[]> {
    return this.repo.girlsTaughtByMen();
  }

  private genderOf(teacherId: string | null): Promise<Gender | null> {
    return teacherId ? this.repo.teacherGender(teacherId) : Promise.resolve(null);
  }

  /** The setting is read only when the answer depends on it. */
  private async assertFits(pairs: readonly Pair[]): Promise<void> {
    if (pairs.every((pair) => fits(pair, true))) return;
    if (await this.repo.ruleOn()) throw conflict('gender_rule');
  }
}
