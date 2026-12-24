import { vi } from 'vitest';
import type { Gender } from '@ab/catalog';
import type { TeachersSettings } from '@/modules/people/teachers/teachers.settings';
import type { TeacherFitRepo } from '@/modules/people/teachers/fit/teacher-fit.repo';
import { TeacherFit } from '@/modules/people/teachers/fit/teacher-fit.service';
import type { StudentFile } from '@/modules/people/teachers/fit/teacher-fit.types';

interface FitWorld {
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

/** The academy's settings through the cache; `read` counts the reads. */
export function fitSettings(ruleOn = true) {
  const read = vi.fn(() => Promise.resolve({ gender_rule: ruleOn }));
  return { reader: { read } as unknown as TeachersSettings, read };
}

/** The reads of the rule over plain lists; `rule` counts how often the setting was read. */
export function fitRepo(world: FitWorld = {}) {
  const { ruleOn = true, students = [aStudentFile()], planned = {} } = world;
  const teachers = world.teachers ?? { [MAN]: 'male', [WOMAN]: 'female' };
  const of = <T>(value: T): Promise<T> => Promise.resolve(value);
  const girls = new Set(students.filter((s) => s.gender === 'female').map((s) => s.id));
  const rule = vi.fn(() => of(ruleOn));
  const repo: Pick<TeacherFitRepo, keyof TeacherFitRepo> = {
    ruleOn: rule,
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
  return { repo: repo as TeacherFitRepo, rule };
}

export const fitOver = (repo: TeacherFitRepo, ruleOn = true): TeacherFit =>
  new TeacherFit(repo, fitSettings(ruleOn).reader);

/** The check as another module injects it, over plain lists. */
export const aFit = (world: FitWorld = {}): TeacherFit =>
  fitOver(fitRepo(world).repo, world.ruleOn);

/** Every named teacher is a man and every named student a girl he does not teach yet. */
export const aManForAGirl = (teacherId: string, studentIds: readonly string[] = []): TeacherFit =>
  aFit({
    teachers: { [teacherId]: 'male' },
    students: studentIds.map((id) => aStudentFile({ id })),
  });

/** What a save answers when it would bring a man and a girl together. */
export const REFUSED = { status: 409, response: { code: 'gender_rule' } };
