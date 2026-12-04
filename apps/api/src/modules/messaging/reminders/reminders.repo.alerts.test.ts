import { describe, expect, it } from 'vitest';
import { callsOf, chainDb } from './chain-db.fake';
import { RemindersRepo } from './reminders.repo';
import { sampleLesson } from './reminders.fakes';

describe('RemindersRepo.teacherAlerts', () => {
  it('reads each lesson’s new-student alert to its own teacher, never a failed one', async () => {
    const { db, log } = chainDb({
      messages: [{ data: [{ lesson_id: 'lesson-1', created_at: '2026-10-04T12:00:00Z' }] }],
    });
    const lessons = [sampleLesson(), sampleLesson({ id: 'lesson-2', teacher: null })];
    const alerts = await new RemindersRepo(db).teacherAlerts(lessons);
    expect([...alerts]).toEqual([['lesson-1', '2026-10-04T12:00:00Z']]);
    expect(callsOf(log, 'messages')).toEqual([
      ['select', ['lesson_id, created_at']],
      ['in', ['dedup_key', ['teacher_new_student:lesson-1:t-1']]],
      ['neq', ['status', 'failed']],
    ]);
  });

  it('no lesson with a teacher: no request', async () => {
    const { db, log } = chainDb();
    const alerts = await new RemindersRepo(db).teacherAlerts([sampleLesson({ teacher: null })]);
    expect(alerts.size).toBe(0);
    expect(log).toHaveLength(0);
  });

  it('a database error is thrown (the job logs it)', async () => {
    const { db } = chainDb({ messages: [{ data: null, error: { message: 'boom' } }] });
    await expect(new RemindersRepo(db).teacherAlerts([sampleLesson()])).rejects.toBeTruthy();
  });
});
