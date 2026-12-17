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
    for (const part of ['teacher_confirmed_at', 'classroom_participants', '_fkey(requested_by)'])
      expect(select).toContain(part);
    expect(lessons).toMatchObject([{ id: 'l-1', teacher_entered: true }]);
  });

  it('a failed read throws (the job logs it)', async () => {
    const { db } = fakeDb({ lessons: [{ error: { code: 'XX000', message: 'boom' } }] });
    await expect(new LessonAttendRepo(db).upcoming({ now: NOW, until: UNTIL })).rejects.toThrow();
  });
});
