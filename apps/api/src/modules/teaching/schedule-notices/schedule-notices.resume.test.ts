import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import type { TakenLessonRow } from './notice.build';
import { harness, NOW, teacher } from './schedule-notices.fakes';
import { ScheduleNoticesRepo } from './schedule-notices.repo';

// Whoever has lessons back hears the resume, each with their own first hour (docs/81-hr.md §5.7).
const RESUME = { kind: 'course_resumed', pauseId: 'P1', studentId: 'S1', actorId: null } as const;
const back = (id: string, starts_at: string, t = teacher()): TakenLessonRow => ({
  id,
  starts_at,
  teacher: t,
});
const OTHER = teacher({ id: 'T2', profile_id: 'pT2', phone_e164: '+966500000002' });
const FIRST = back('n1', '2026-11-03T08:00:00Z');
const THEIRS = back('n2', '2026-11-05T10:00:00Z', OTHER);

const resumed = async (lessons: TakenLessonRow[]) => {
  const h = harness();
  h.repo.lessonsBack.mockResolvedValue(lessons);
  await h.notices.handle(RESUME, NOW);
  return h;
};

describe('ScheduleNotices: a resume with lessons back at two teachers', () => {
  it('both hear it once, the family once', async () => {
    const h = await resumed([FIRST, back('n3', '2026-11-04T08:00:00Z'), THEIRS]);
    expect(h.queued()).toEqual([
      'course_resumed:P1:t:T1',
      'course_resumed:P1:t:T2',
      'course_resumed:P1:g:G1',
    ]);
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
    expect(argsOf('lessons', 'in')).toEqual(['rule_id', ['R1']]);
    expect(argsOf('lessons', 'gt')).toEqual(['starts_at', NOW.toISOString()]);
    expect(argsOf('lessons', 'order')).toEqual(['starts_at']);
  });
});
