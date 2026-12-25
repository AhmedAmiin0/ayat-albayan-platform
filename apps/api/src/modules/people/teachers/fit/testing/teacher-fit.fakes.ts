import { vi } from 'vitest';
import type { Gender } from '@ab/catalog';
import type { TeacherFitRepo } from '@/modules/people/teachers/fit/teacher-fit.repo';
import { TeacherFit } from '@/modules/people/teachers/fit/teacher-fit.service';
import type { TeacherFitSettings } from '@/modules/people/teachers/fit/teacher-fit.settings';
import type { StudentFile } from '@/modules/people/teachers/fit/teacher-fit.types';

export interface FitWorld {
  ruleOn?: boolean;
  teachers?: Readonly<Record<string, Gender>>;
  students?: readonly StudentFile[];
  /** Student id → the men of a running rule or a lesson ahead. */
  planned?: Readonly<Record<string, readonly string[]>>;
}

export const MAN = 'teacher-man';
export const WOMAN = 'teacher-woman';

export const aStudentFile = (over: Partial<StudentFile> = {}): StudentFile => ({
  id: 'girl',
  gender: 'female',
  teacher_id: null,
  ...over,
});

function fitRepo(world: FitWorld): TeacherFitRepo {
  const { students = [aStudentFile()], planned = {} } = world;
  const teachers = world.teachers ?? { [MAN]: 'male', [WOMAN]: 'female' };
  const of = <T>(value: T): Promise<T> => Promise.resolve(value);
  const girls = new Set(students.filter((s) => s.gender === 'female').map((s) => s.id));
  const repo: Pick<TeacherFitRepo, keyof TeacherFitRepo> = {
    teacherGender: (id) => of(teachers[id] ?? null),
    students: (ids) => of(students.filter((s) => ids.includes(s.id))),
    plannedMen: (ids) => of(new Map(ids.map((id) => [id, planned[id] ?? []]))),
    teachesGirl: (id) =>
      of(
        students.some(
          (s) => girls.has(s.id) && (s.teacher_id === id || planned[s.id]?.includes(id)),
        ),
      ),
    girlsTaughtByMen: () => of([...girls]),
  };
  return repo as TeacherFitRepo;
}

/** The check over plain lists, with the two reads of the setting to count. */
export function watchedFit(world: FitWorld = {}) {
  const { ruleOn = true } = world;
  const forList = vi.fn(() => Promise.resolve(ruleOn));
  const forSave = vi.fn(() => Promise.resolve(ruleOn));
  const settings: Pick<TeacherFitSettings, keyof TeacherFitSettings> = { forList, forSave };
  const fit = new TeacherFit(fitRepo(world), settings as TeacherFitSettings);
  return { fit, forList, forSave };
}

/** The check as another module injects it, over plain lists. */
export const aFit = (world: FitWorld = {}): TeacherFit => watchedFit(world).fit;

/** Every named teacher is a man and every named student a girl he does not teach yet. */
export const aManForAGirl = (teacherId: string, studentIds: readonly string[] = []): TeacherFit =>
  aFit({
    teachers: { [teacherId]: 'male' },
    students: studentIds.map((id) => aStudentFile({ id })),
  });

/** What a save answers when it would bring a man and a girl together. */
export const REFUSED = { status: 409, response: { code: 'gender_rule' } };
