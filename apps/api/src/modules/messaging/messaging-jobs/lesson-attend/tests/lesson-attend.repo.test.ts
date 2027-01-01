import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { LessonAttendRepo } from '@/modules/messaging/messaging-jobs/lesson-attend/lesson-attend.repo';
import { aRow } from './lesson-attend.row.builder';

const NOW = new Date('2026-12-21T11:00:00Z');
const UNTIL = new Date('2026-12-21T12:00:00Z');

describe('LessonAttendRepo.upcoming', () => {
  it('one bounded query of open lessons in (now, until], with both sides’ answers, mapped', async () => {
    const { db, calls, trips } = fakeDb({ lessons: [{ data: [aRow().teacherIn().build()] }] });
    const lessons = await new LessonAttendRepo(db).upcoming({ now: NOW, until: UNTIL });
    expect(trips).toEqual(['lessons']);
    const on = (method: string) => calls.filter((c) => c.method === method).map((c) => c.args);
    expect(on('in')).toEqual([['status', ['scheduled', 'confirmed']]]);
    expect(on('gt')).toEqual([['starts_at', NOW.toISOString()]]);
    expect(on('lte')).toEqual([['starts_at', UNTIL.toISOString()]]);
    expect(on('limit')).toHaveLength(1);
    const select = String(on('select')[0]?.[0]);
    const parts = ['teacher_confirmed_at', 'time_edited_at', 'classroom_participants', 'left_at', 'sent_for_student_id', '_fkey(requested_by)', 'lessons_rule_id_fkey(counted_on)'];
    for (const part of parts)
      expect(select).toContain(part);
    expect(lessons).toMatchObject([{ id: 'l-1', teacher_entered: true }]);
  });

  it('a failed read throws (the job logs it)', async () => {
    const { db } = fakeDb({ lessons: [{ error: { code: 'XX000', message: 'boom' } }] });
    await expect(new LessonAttendRepo(db).upcoming({ now: NOW, until: UNTIL })).rejects.toThrow();
  });
});

it('LessonAttendRepo.told: which of these notices are in the bell already; none asks nothing', async () => {
  const { db, argsOf, trips } = fakeDb({ push_notifications: [{ data: [{ dedup_key: 'k1' }] }] });
  const repo = new LessonAttendRepo(db);
  expect(await repo.told([])).toEqual(new Set());
  expect(trips).toEqual([]);
  expect(await repo.told(['k1', 'k2'])).toEqual(new Set(['k1']));
  expect(argsOf('push_notifications', 'in')).toEqual(['dedup_key', ['k1', 'k2']]);
});
