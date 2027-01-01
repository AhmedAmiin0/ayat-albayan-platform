import { vi } from 'vitest';
import type { Gender } from '@ab/catalog';
import type { GirlsWithManRepo } from '@/modules/people/teachers/fit/girls-with-man.repo';
import type { TeacherFitRepo } from '@/modules/people/teachers/fit/teacher-fit.repo';
import { readerOf } from '@/common/settings/settings.fakes';
import type { ConfigStore } from '@/common/configuration/config-store/store/config-store.service';
import { TeacherFit } from '@/modules/people/teachers/fit/teacher-fit.service';
import { TeacherFitSettings } from '@/modules/people/teachers/fit/teacher-fit.settings';
import { TeachersSettings } from '@/modules/people/teachers/teachers.settings';
import type { StudentFile } from '@/modules/people/teachers/fit/teacher-fit.types';

export interface FitWorld {
  ruleOn?: boolean;
  teachers?: Readonly<Record<string, Gender>>;
  students?: readonly StudentFile[];
  /** Student id → the men of a running rule or a lesson ahead. */
  planned?: Readonly<Record<string, readonly string[]>>;
  /** Student id → the teachers of paid plans without a course yet. */
  paidPlans?: Readonly<Record<string, readonly string[]>>;
}

export const MAN = 'teacher-man';
export const WOMAN = 'teacher-woman';

export const aStudentFile = (over: Partial<StudentFile> = {}): StudentFile => ({
  id: 'girl',
  gender: 'female',
  teacher_id: null,
  ...over,
});

const of = <T>(value: T): Promise<T> => Promise.resolve(value);

const filled = (world: FitWorld): Required<FitWorld> => ({
  ruleOn: true,
  teachers: { [MAN]: 'male', [WOMAN]: 'female' },
  students: [aStudentFile()],
  planned: {},
  paidPlans: {},
  ...world,
});

function fitRepo({ teachers, students, planned, paidPlans }: Required<FitWorld>): TeacherFitRepo {
  const menOf = (id: string, among?: readonly string[]) =>
    (planned[id] ?? []).filter((man) => among?.includes(man) ?? true);
  const hasTeacher = (id: string, file: StudentFile) =>
    file.teacher_id === id || menOf(file.id).includes(id);
  const repo: Pick<TeacherFitRepo, keyof TeacherFitRepo> = {
    genders: (ids) => of(new Map(Object.entries(teachers).filter(([id]) => ids.includes(id)))),
    students: (ids) => of(students.filter((s) => ids.includes(s.id))),
    plannedMen: (ids, among) => of(new Map(ids.map((id) => [id, menOf(id, among)]))),
    paidPlanTeachers: ({ studentId = '', isToBook }) =>
      of(isToBook ? [...(paidPlans[studentId] ?? [])] : []),
    teachesGirl: (id) => of(students.some((s) => s.gender === 'female' && hasTeacher(id, s))),
  };
  return repo as TeacherFitRepo;
}

/** Every girl of the world with the first of her men, who goes by his id. */
function girlsRepo({ teachers, students, planned }: Required<FitWorld>) {
  const menOf = ({ id, teacher_id }: StudentFile) =>
    [teacher_id ?? '', ...(planned[id] ?? [])].filter((t) => teachers[t] === 'male');
  const girls = students.filter((s) => s.gender === 'female');
  const list = girls.flatMap((girl) =>
    menOf(girl)
      .slice(0, 1)
      .map((man) => ({ id: girl.id, code: `AB-${girl.id}`, man })),
  );
  return { list: vi.fn(() => of(list)) };
}

/** The two reads of the setting, to count and to hand in. */
export function watchedRule(ruleOn = true) {
  const forList = vi.fn(() => of(ruleOn));
  const forSave = vi.fn(() => of(ruleOn));
  const settings: Pick<TeacherFitSettings, keyof TeacherFitSettings> = { forList, forSave };
  return { forList, forSave, settings: settings as TeacherFitSettings };
}

/** The check over plain lists, with the reads to count. */
export function watchedFit(world: FitWorld = {}) {
  const whole = filled(world);
  const { settings, ...reads } = watchedRule(whole.ruleOn);
  const girls = girlsRepo(whole);
  const fit = new TeacherFit(fitRepo(whole), girls as unknown as GirlsWithManRepo, settings);
  return { fit, ...reads, girlsWithMan: girls.list };
}

/** The check as another module injects it, over plain lists. */
export const aFit = (world: FitWorld = {}): TeacherFit => watchedFit(world).fit;

/** The same where nobody ever chose: the real reader of the setting, with no row stored. */
export function aFitNobodyChose(world: FitWorld = {}): TeacherFit {
  const whole = filled(world);
  const store: Pick<ConfigStore, 'fresh'> = { fresh: () => of({ rev: 0, rows: [] }) };
  const settings = new TeacherFitSettings(readerOf(TeachersSettings), store as ConfigStore);
  return new TeacherFit(fitRepo(whole), girlsRepo(whole) as unknown as GirlsWithManRepo, settings);
}

/** Every named teacher is a man and every named student a girl he does not teach yet. */
export const aManForAGirl = (
  teacherId: string,
  studentIds: readonly string[] = [],
  fitOf: typeof aFit = aFit,
): TeacherFit =>
  fitOf({
    teachers: { [teacherId]: 'male' },
    students: studentIds.map((id) => aStudentFile({ id })),
  });

/** What a save answers when it would bring a man and a girl together. */
export const REFUSED = { status: 409, response: { code: 'gender_rule' } };
