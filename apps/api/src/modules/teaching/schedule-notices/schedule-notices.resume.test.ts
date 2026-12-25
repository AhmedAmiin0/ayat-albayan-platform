import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import type { TakenLessonRow } from './notice.build';
import { harness, NOW, RESUMED, teacher } from './schedule-notices.fakes';
import { ScheduleNoticesRepo } from './schedule-notices.repo';

// The teacher the next lesson belongs to hears the resume. Where somebody stands in for a lesson
// the pause had taken, both of that lesson hear it too, each with their own first hour (docs/81
// §5.7).
const back = (id: string, starts_at: string, t = teacher()): TakenLessonRow => ({
  id,
  starts_at,
  stand_in_for: null,
  teacher: t,
});
const OTHER = teacher({ id: 'T2', profile_id: 'pT2', phone_e164: '+966500000002' });
const THIRD = teacher({ id: 'T3', profile_id: 'pT3', phone_e164: '+966500000003' });
/** T1 stands in for T2 in the next lesson back; the one after it is T2's own again. */
const FIRST = { ...back('n1', '2026-11-03T08:00:00Z'), stand_in_for: 'T2' };
const THEIRS = back('n2', '2026-11-05T10:00:00Z', OTHER);
const OWN = back('n1', '2026-11-03T08:00:00Z');
const FURTHER_ON = { ...back('n3', '2026-11-06T08:00:00Z', THIRD), stand_in_for: 'T1' };

/** `lessonIds`: those of `lessons` the pause had taken, every one unless a test says otherwise. */
const resumed = async (lessons: TakenLessonRow[], lessonIds = lessons.map(({ id }) => id)) => {
  const h = harness();
  h.repo.lessonsBack.mockResolvedValue(lessons);
  await h.notices.handle({ ...RESUMED, lessonIds }, NOW);
  return h;
};

describe('ScheduleNotices: a resume without a stand-in', () => {
  it('only the teacher of the next lesson hears it, though another one has lessons too', async () => {
    const h = await resumed([OWN, THEIRS]);
    expect(h.queued()).toEqual(['course_resumed:P1:t:T1', 'course_resumed:P1:g:G1']);
  });
});

describe('ScheduleNotices: a resume that brings back a lesson of a stand-in', () => {
  it('both hear it once, the family once', async () => {
    const h = await resumed([FIRST, back('n3', '2026-11-04T08:00:00Z'), THEIRS]);
    expect(h.queued()).toEqual([
      'course_resumed:P1:t:T1',
      'course_resumed:P1:t:T2',
      'course_resumed:P1:g:G1',
    ]);
  });

  it('a stand-in further on hears it as well, whoever else has lessons does not', async () => {
    const h = await resumed([OWN, THEIRS, FURTHER_ON]);
    expect(h.queued()).toEqual([
      'course_resumed:P1:t:T1',
      'course_resumed:P1:t:T3',
      'course_resumed:P1:g:G1',
    ]);
  });

  it('a stand-in whose lesson the pause never took hears nothing', async () => {
    const h = await resumed([OWN, FURTHER_ON], ['n1']);
    expect(h.queued()).toEqual(['course_resumed:P1:t:T1', 'course_resumed:P1:g:G1']);
  });

  it('where that is the next lesson, its regular teacher hears it with their own first one', async () => {
    const h = await resumed([FIRST, THEIRS], []);
    expect(h.queued()).toEqual(['course_resumed:P1:t:T2', 'course_resumed:P1:g:G1']);
    expect(h.push.notifyProfiles.mock.calls[0]?.[0].data?.lessonId).toBe('n2');
  });

  it('each bell names and opens the first lesson of its own reader', async () => {
    const h = await resumed([FIRST, THEIRS]);
    const bells = h.push.notifyProfiles.mock.calls.map(([target]) => target);
    expect(bells.map((b) => [b.profileIds[0], b.data?.lessonId])).toEqual([
      ['pT1', 'n1'],
      ['pT2', 'n2'],
      ['pG1', 'n1'],
    ]);
    const [first, second] = bells.map((b) => b.vars.when);
    expect(first).not.toBe(second);
  });

  it('each WhatsApp belongs to that lesson and is late once it starts', async () => {
    const h = await resumed([FIRST, THEIRS]);
    const rows = h.repo.queue.mock.calls.flatMap(([queued]) => [...queued]);
    expect(rows).toMatchObject([
      { lesson_id: 'n1', expires_at: '2026-11-03T08:00:00.000Z' },
      { lesson_id: 'n2', expires_at: '2026-11-05T10:00:00.000Z' },
      { lesson_id: 'n1', expires_at: '2026-11-03T08:00:00.000Z' },
    ]);
  });
});

const ASKED = { studentId: 'S1', ruleIds: ['R1'], after: NOW };

describe('ScheduleNoticesRepo.lessonsBack', () => {
  it('no rules: no read', async () => {
    const { db, trips } = fakeDb({});
    expect(await new ScheduleNoticesRepo(db).lessonsBack({ ...ASKED, ruleIds: [] })).toEqual([]);
    expect(trips).toEqual([]);
  });

  it('every open lesson on the rules of the pause, the first one first', async () => {
    const row = { ...FIRST, lesson_students: [{ student_id: 'S1' }] };
    const { db, argsOf } = fakeDb({ lessons: [{ data: [row] }] });
    expect(await new ScheduleNoticesRepo(db).lessonsBack(ASKED)).toEqual([FIRST]);
    expect(argsOf('lessons', 'select')?.[0]).toContain('stand_in_for');
    expect(argsOf('lessons', 'in')).toEqual(['rule_id', ['R1']]);
    expect(argsOf('lessons', 'gt')).toEqual(['starts_at', NOW.toISOString()]);
    expect(argsOf('lessons', 'order')).toEqual(['starts_at']);
  });
});
