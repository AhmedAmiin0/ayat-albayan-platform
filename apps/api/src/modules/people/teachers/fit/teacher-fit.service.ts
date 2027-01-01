import type { Gender } from '@ab/catalog';
import {
  teacherChoices,
  teacherFits,
  type GirlList,
  type ListedTeacher,
  type TeachersFor,
} from '@ab/schedule';
import { GENDER_RULE_REFUSED, type ManIn } from '@ab/settings';
import { Injectable } from '@nestjs/common';
import { conflict } from '@/common/http/errors';
import { GirlsWithManRepo } from './girls-with-man.repo';
import { after, filePairs, menPairs, mergePairs } from './teacher-fit.pairs';
import { TeacherFitRepo } from './teacher-fit.repo';
import { TeacherFitSettings } from './teacher-fit.settings';
import type {
  FileChange,
  FilePairs,
  GirlWithMan,
  MenByStudent,
  NewPair,
  NewPairs,
  Pair,
  StudentFile,
  TeacherChoice,
} from './teacher-fit.types';

const fits = (pair: Pair): boolean => teacherFits({ ...pair, ruleOn: true });

const herMen = (planned: MenByStudent, file: StudentFile | undefined): string[] =>
  [...planned.values()].flat().concat(file?.teacher_id ?? []);

/** In her list a man stands only because he teaches her today. */
const asGirlsCard = <T extends ListedTeacher>(teacher: T): TeacherChoice<T> => ({
  ...teacher,
  girl_list: 'women_only',
  ...(teacher.gender === 'male' ? { current_man: true } : {}),
});

/**
 * Refuses a new pair of a male teacher and a girl with 409 gender_rule, before the save writes
 * anything (docs/03 R-OPEN). A pair that exists is never touched.
 */
@Injectable()
export class TeacherFit {
  constructor(
    private readonly repo: TeacherFitRepo,
    private readonly girls: GirlsWithManRepo,
    private readonly settings: TeacherFitSettings,
  ) {}

  /**
   * The teachers a person may choose for one student, in the order to show them. While the rule is
   * off, and for everybody but a girl, the list stays as it came. The file's gender goes before the
   * one a form gives.
   */
  async choices<T extends ListedTeacher>(
    teachers: readonly T[],
    { studentId, studentGender }: TeachersFor,
  ): Promise<TeacherChoice<T>[]> {
    const ids = studentId ? [studentId] : [];
    const [file] = await this.repo.students(ids);
    if (!(await this.onlyWomen(file?.gender ?? studentGender))) return [...teachers];
    const planned = await this.repo.plannedMen(ids);
    const hers = herMen(planned, file);
    return teacherChoices({ teachers, student: 'female', hers }).map(asGirlsCard);
  }

  /** That the teachers of this girl are only women, told beside an empty list too; else null. */
  async listFor(studentId: string): Promise<GirlList | null> {
    const [file] = await this.repo.students([studentId]);
    return (await this.onlyWomen(file?.gender)) ? 'women_only' : null;
  }

  /** While the rule is on, a wish for a teacher's gender saved in a girl's file says nothing. */
  async onlyWomen(student: Gender | null | undefined): Promise<boolean> {
    return student === 'female' && (await this.settings.forList());
  }

  assertPair({ teacherId, ...students }: NewPair): Promise<void> {
    return this.assertPairs({ ...students, teacherIds: [teacherId] });
  }

  /** One check for the whole save: without a man, or without a girl, it ends after the files. */
  async assertPairs({ teacherIds, studentIds = [], newStudents = [] }: NewPairs): Promise<void> {
    const [genders, files] = await Promise.all([
      this.repo.genders(teacherIds),
      this.repo.students(studentIds),
    ]);
    const men = [...genders].filter(([, gender]) => gender === 'male').map(([id]) => id);
    if (men.length === 0) return;
    const girls = files.filter((file) => file.gender === 'female');
    const ids = girls.map((girl) => girl.id);
    const planned = await this.repo.plannedMen(ids, men);
    await this.assertFits(menPairs({ men, girls, planned, newStudents }));
  }

  async assertFile(edit: FileChange): Promise<void> {
    const { before } = edit;
    const next = after(edit);
    if (next.gender === before.gender && next.teacher_id === before.teacher_id) return;
    const [planned, teacher] = await Promise.all([
      this.repo.plannedMen([before.id]),
      this.genderOf(next.teacher_id),
    ]);
    await this.assertHeld(filePairs({ edit, planned, teacher }));
  }

  async assertTeacherGender(teacherId: string, gender: Gender | undefined): Promise<void> {
    if (gender !== 'male' || (await this.genderOf(teacherId)) === 'male') return;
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
    await this.assertHeld(mergePairs({ kept, merged, planned, teacher }));
  }

  /** The girls who still have a man: they go on until the office has found a woman for them. */
  async girlsWithMan(): Promise<number> {
    return (await this.girls.list()).length;
  }

  /** The same girls while only women teach girls; null while men may too: then nobody waits. */
  async girlsWaiting(): Promise<GirlWithMan[] | null> {
    return (await this.settings.forList()) ? this.girls.list() : null;
  }

  private async genderOf(teacherId: string | null): Promise<Gender | null> {
    if (!teacherId) return null;
    return (await this.repo.genders([teacherId])).get(teacherId) ?? null;
  }

  /** The refusal says where the man stands, so that the page can say what to do first. */
  private assertHeld({ file, lessons }: FilePairs): Promise<void> {
    return this.assertFits([file, ...lessons], { man_in: fits(file) ? 'lessons' : 'file' });
  }

  /** The setting is read only when the answer depends on it. */
  private async assertFits(pairs: readonly Pair[], details: { man_in?: ManIn } = {}) {
    if (pairs.every(fits)) return;
    if (await this.settings.forSave()) throw conflict(GENDER_RULE_REFUSED, details);
  }
}
