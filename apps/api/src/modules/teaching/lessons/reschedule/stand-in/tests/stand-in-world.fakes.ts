import type { Gender, Program, TeacherStatus } from '@ab/catalog';
import type { AcademySettings } from '@ab/settings';
import { fakeDb, type FakeResult } from '@/common/db/testing/fake-db';
import { fakePhotos } from '@/common/storage/avatars/avatars.fakes';
import { readerOf } from '@/common/settings/settings.fakes';
import { TeachersRepo } from '@/modules/people/teachers';
import { aFit } from '@/modules/people/teachers/fit/testing/teacher-fit.fakes';
import { LessonsSettings } from '@/modules/teaching/lessons/lessons.settings';
import { StandInCandidates, StandInLoads } from '@/modules/teaching/lessons/reschedule/stand-in/teachers';
import { StandInTeachersRepo } from '@/modules/teaching/lessons/reschedule/stand-in/teachers/stand-in-teachers.repo';
import { RuleProjectionRepo } from '@/modules/teaching/scheduling';

// Test fixtures (not shipped): the academy as the stand-in reads see it, one table at a time.

interface Person {
  id: string;
  name?: string;
  gender?: Gender;
  status?: TeacherStatus;
  programs?: Program[];
  isTest?: boolean;
  disabledAt?: string;
}

/** Without `isTest` there is no login at all. */
const loginOf = ({ isTest, disabledAt }: Person) =>
  isTest === undefined ? null : { is_test: isTest, disabled_at: disabledAt ?? null };

export const person = (input: Person) => ({
  id: input.id,
  display_name_ar: input.name ?? input.id,
  gender: input.gender ?? 'female',
  status: input.status ?? 'active',
  programs: input.programs ?? ['quran'],
  max_students: null,
  profile: loginOf(input),
});

type Row = Record<string, unknown>;
interface Tables {
  teachers: Row[];
  /** One row a student: whose load they are. */
  students: { teacher_id: string }[];
  slots: Row[];
  timeOff: Row[];
  lessons: Row[];
  rules: Row[];
  held: Row[];
  taught: { student_id: string; teacher_ids: string[] }[];
}
export interface World extends Partial<Tables> {
  settings?: Partial<AcademySettings>;
  photos?: Record<string, string>;
  /** «Only women teach girls», the academy's setting gender_rule. */
  onlyWomen?: boolean;
  /** Tables of the caller's own reads, in place of the shared ones. */
  more?: Record<string, FakeResult[]>;
}

const EMPTY: Tables = {
  ...{ teachers: [], students: [], slots: [], timeOff: [] },
  ...{ lessons: [], rules: [], held: [], taught: [] },
};

export function standInWorld(world: World) {
  const { settings, photos: urls, more, onlyWomen: ruleOn = false, ...tables } = world;
  const data = { ...EMPTY, ...tables };
  const fake = fakeDb({
    teachers: [{ data: data.teachers }],
    students: [{ data: data.students }],
    teacher_availability: [{ data: data.slots }],
    teacher_time_off: [{ data: data.timeOff }],
    lessons: [{ data: data.lessons }, { data: data.held }],
    schedule_rules: [{ data: data.rules }],
    'rpc:taught_teachers': [{ data: data.taught }],
    ...more,
  });
  const { photos, calls } = fakePhotos(urls);
  const loads = new StandInLoads(
    new StandInTeachersRepo(fake.db, new TeachersRepo(fake.db, photos)),
    new RuleProjectionRepo(fake.db),
    readerOf(LessonsSettings, { teachers_always_available: true, ...settings }),
    aFit({ ruleOn }),
  );
  return { ...fake, candidates: new StandInCandidates(loads, photos), photoCalls: calls };
}
