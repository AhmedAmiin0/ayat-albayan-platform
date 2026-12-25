import type { Gender, TeacherStatus } from '@ab/catalog';
import type { AcademySettings } from '@ab/settings';
import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { readerOf } from '@/common/settings/settings.fakes';
import { HrPartGate } from '@/modules/platform/hr-gate';
import { HrSettings } from '@/modules/platform/hr-gate/hr.settings';
import type { TeachersRepo } from '@/modules/people/teachers';
import { LESSON_ID, OTHER_TEACHER_ID, TEACHER_ID } from '@/modules/teaching/lessons/lessons.fakes';
import { AskedLessonsRepo } from '@/modules/teaching/lessons/reschedule/stand-in/asked';
import { StandInTeachersRepo } from '@/modules/teaching/lessons/reschedule/stand-in/teachers';
import { aLessonRow } from '@/modules/teaching/lessons/reschedule/stand-in/tests/asked-lesson.builder';
import { StandInRule } from '.';

const NOW = new Date('2026-10-02T10:00:00Z');
const START = Date.parse('2026-10-04T14:00:00Z');
const ON = { hr_enabled: true, hr_leave_lessons_enabled: true };

interface Person {
  id?: string;
  gender?: Gender;
  status?: TeacherStatus;
  profile?: { is_test: boolean } | null;
}

interface World {
  lesson?: ReturnType<typeof aLessonRow> | null;
  teacher?: Person | null;
  settings?: Partial<AcademySettings>;
}

const WOMAN = { id: OTHER_TEACHER_ID, gender: 'female', status: 'active', profile: null };
const rowOf = (teacher: Person | null) => teacher && { ...WOMAN, ...teacher };

function setup({ lesson = aLessonRow(), teacher = {}, settings = ON }: World = {}) {
  const fake = fakeDb({
    lessons: [{ data: lesson ? [lesson.build()] : [] }],
    teachers: [{ data: rowOf(teacher) }],
  });
  const rule = new StandInRule(
    new HrPartGate(readerOf(HrSettings, settings)),
    new AskedLessonsRepo(fake.db),
    new StandInTeachersRepo(fake.db, {} as TeachersRepo),
  );
  const check = (teacherId = OTHER_TEACHER_ID, now = NOW) =>
    rule.check({ lessonId: LESSON_ID, teacherId }, now);
  return { rule, check, trips: fake.trips };
}

const refused = (code: string) => ({ status: 409, response: { code, message: code } });
const MAN = { gender: 'male' } as const;
const LEFT = { status: 'inactive' } as const;
const TEST_ACCOUNT = { profile: { is_test: true } };

describe('StandInRule (docs/81 §5.6): who may be given one lesson by hand', () => {
  it('says yes to another woman, active, before the hour', async () => {
    await expect(setup().check()).resolves.toBe(true);
  });

  it.each([
    ['a man for a girl', { teacher: MAN }, 'gender_rule'],
    [
      'a man when the gender is not on file',
      { lesson: aLessonRow().ofGender(null), teacher: MAN },
      'gender_missing',
    ],
    ['a teacher who is not active', { teacher: LEFT }, 'teacher_not_active'],
    ['a test account for a real student', { teacher: TEST_ACCOUNT }, 'test_account'],
    [
      'a lesson whose family asked for another time',
      { lesson: aLessonRow().asks('2026-10-05T14:00:00Z') },
      'proposal_pending',
    ],
  ])('refuses %s', async (_what, world, code) => {
    await expect(setup(world).check()).rejects.toMatchObject(refused(code));
  });

  it('lets a test account teach a test student, and a real login a real one', async () => {
    const lesson = aLessonRow().of({ is_test: true });
    await expect(setup({ lesson, teacher: TEST_ACCOUNT }).check()).resolves.toBe(true);
    const real = setup({ teacher: { profile: { is_test: false } } });
    await expect(real.check()).resolves.toBe(true);
  });

  it('refuses a man when one girl of several students is in the lesson', async () => {
    const lesson = aLessonRow().of({ id: 'b1', gender: 'male' }, { id: 'g1', gender: 'female' });
    await expect(setup({ lesson, teacher: MAN }).check()).rejects.toMatchObject(
      refused('gender_rule'),
    );
  });

  it('refuses from the very instant the lesson starts', async () => {
    await expect(setup().check(OTHER_TEACHER_ID, new Date(START - 1))).resolves.toBe(true);
    await expect(setup().check(OTHER_TEACHER_ID, new Date(START))).rejects.toMatchObject(
      refused('lesson_started'),
    );
  });

  it('lets a man teach a boy', async () => {
    const lesson = aLessonRow().ofGender('male');
    await expect(setup({ lesson, teacher: MAN }).check()).resolves.toBe(true);
  });

  it('gives a girl back to her own male teacher, and to no other man', async () => {
    const lesson = aLessonRow().heldBy('00000000-0000-4000-8000-0000000000c3', TEACHER_ID);
    const own = { ...MAN, id: TEACHER_ID };
    await expect(setup({ lesson, teacher: own }).check(TEACHER_ID)).resolves.toBe(true);
    await expect(setup({ lesson, teacher: MAN }).check()).rejects.toMatchObject(
      refused('gender_rule'),
    );
  });

  it("a teacher's own request and an answered one stop nothing", async () => {
    const asked = aLessonRow().asks('2026-10-05T14:00:00Z', 'teacher');
    const answered = { proposed_starts_at: '2026-10-05T14:00:00Z', status: 'rejected' };
    const lesson = aLessonRow().with({ proposals: [{ ...answered, requested_by: 'family' }] });
    await expect(setup({ lesson: asked }).check()).resolves.toBe(true);
    await expect(setup({ lesson }).check()).resolves.toBe(true);
  });
});

describe('StandInRule: what is not a stand-in', () => {
  it('the part off: nothing is asked and nothing refused, a man for a girl included', async () => {
    const { check, trips } = setup({ teacher: MAN, settings: {} });
    await expect(check()).resolves.toBe(false);
    expect(trips).toEqual([]);
  });

  it('no teacher named: the lesson only moves in time', async () => {
    const { rule, trips } = setup();
    await expect(rule.check({ lessonId: LESSON_ID, teacherId: undefined })).resolves.toBe(false);
    expect(trips).toEqual([]);
  });

  it('the teacher who holds it, whatever the letters of the id', async () => {
    const own = setup({ teacher: { ...MAN, id: TEACHER_ID } });
    await expect(own.check(TEACHER_ID.toUpperCase())).resolves.toBe(false);
  });

  it('a lesson or a teacher nobody knows is left to the move itself (404)', async () => {
    await expect(setup({ lesson: null }).check()).resolves.toBe(false);
    await expect(setup({ teacher: null }).check()).resolves.toBe(false);
  });

  it('a lesson decided meanwhile is left to the move itself (409 invalid_transition)', async () => {
    const lesson = aLessonRow().status('rescheduled').asks('2026-10-05T14:00:00Z');
    await expect(setup({ lesson, teacher: MAN }).check()).resolves.toBe(false);
  });
});
