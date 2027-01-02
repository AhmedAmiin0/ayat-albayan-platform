import { describe, expect, it } from 'vitest';
import { answerOfRejection, PG_ERRORS } from '@/common/db/testing/db-answer';
import { fakeDb } from '@/common/db/testing/fake-db';
import { ScheduleNoticesRepo } from './schedule-notices.repo';

const AT = '2027-01-10T15:00:00.000Z';
const LESSON = { id: 'l1', starts_at: AT, stand_in_for: 'khaled', teacher: { id: 'omar' } };
const repoOf = (results: Parameters<typeof fakeDb>[0]) => {
  const fake = fakeDb(results);
  return { ...fake, repo: new ScheduleNoticesRepo(fake.db) };
};

describe('ScheduleNoticesRepo reads', () => {
  it('the lessons a resume brings back, each with whom its teacher stands in for', async () => {
    const seat = { lesson_students: [{ student_id: 's1' }] };
    const { repo, argsOf } = repoOf({ lessons: [{ data: [{ ...LESSON, ...seat }] }] });
    const back = { studentId: 's1', ruleIds: ['r1'], after: new Date(AT) };
    expect(await repo.lessonsBack(back)).toEqual([LESSON]);
    expect(argsOf('lessons', 'eq')).toEqual(['lesson_students.student_id', 's1']);
    expect(argsOf('lessons', 'in')).toEqual(['rule_id', ['r1']]);
    expect(argsOf('lessons', 'gt')).toEqual(['starts_at', AT]);
  });

  it('no rule and no lesson: nothing is asked', async () => {
    const { repo, trips } = repoOf({});
    const none = { studentId: 's1', ruleIds: [], after: new Date(AT) };
    expect(await repo.lessonsBack(none)).toEqual([]);
    expect(await repo.lessons([])).toEqual([]);
    expect(trips).toEqual([]);
  });

  it('the lessons a pause took, and a failed read is a 500', async () => {
    const results = { lessons: [{ data: [LESSON] }, { error: PG_ERRORS.other }] };
    const { repo, argsOf } = repoOf(results);
    expect(await repo.lessons(['l1'])).toEqual([LESSON]);
    expect(argsOf('lessons', 'in')).toEqual(['id', ['l1']]);
    expect(await answerOfRejection(repo.lessons(['l1']))).toMatchObject({ status: 500 });
  });

  it('a teacher and a student by id', async () => {
    const teacher = { profile_id: 'p1', tz: 'Asia/Riyadh' };
    const student = { id: 's1', name: 'يوسف' };
    const { repo } = repoOf({ teachers: [{ data: teacher }], students: [{ data: student }] });
    expect(await repo.teacher('khaled')).toEqual(teacher);
    expect(await repo.student('s1')).toEqual(student);
  });

  it('the rules a pause held, its own and the shared ones; none for a pause that is gone', async () => {
    const held = { rule_ids: ['r1'], shared_rule_ids: ['r2'] };
    const { repo } = repoOf({ course_pauses: [{ data: held }, { data: null }] });
    expect(await repo.pauseRules('p1')).toEqual(['r1', 'r2']);
    expect(await repo.pauseRules('p2')).toEqual([]);
  });
});

describe('ScheduleNoticesRepo error paths: the answer a failed query gives today', () => {
  it('a unique violation is 409 duplicate', async () => {
    const { db } = fakeDb({ lessons: [{ error: PG_ERRORS.unique }] });
    expect(await answerOfRejection(new ScheduleNoticesRepo(db).lesson('l1'))).toEqual({
      status: 409,
      body: { message: 'duplicate' },
    });
  });

  it('any other error is a 500 naming the code', async () => {
    const { db } = fakeDb({ lessons: [{ error: PG_ERRORS.other }] });
    expect(await answerOfRejection(new ScheduleNoticesRepo(db).lesson('l1'))).toEqual({
      status: 500,
      body: 'db error XX000: boom',
    });
  });
});
