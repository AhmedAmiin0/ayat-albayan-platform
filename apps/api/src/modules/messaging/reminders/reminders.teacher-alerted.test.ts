import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { at, fakeJob, sampleLesson } from './reminders.fakes';
import { planReminders } from './plan/reminders.plan';
import type { ReminderLesson } from './plan/reminders.plan.types';

// The new-student alert and the same-day reminder are the same lesson message (teacher_lesson_v3):
// once the alert reached the teacher on the lesson's own day, the reminder would repeat it.
const NOW = at('2026-10-04T13:10:00Z');
const RIYADH_TEACHER = {
  id: 't-1',
  display_name_ar: 'هدى',
  phone_e164: '+966500000201',
  tz: 'Asia/Riyadh',
};
const LONDON_TEACHER = { ...RIYADH_TEACHER, tz: 'Europe/London' };

const teacherRows = (lessons: ReminderLesson[], alerted: Record<string, string>) =>
  planReminders({
    lessons,
    minutesBefore: 60,
    dayBefore: false,
    origin: '',
    teacherAlerted: new Map(Object.entries(alerted)),
    now: NOW,
  }).filter((r) => r.template_key.startsWith('teacher_'));

describe('teacher reminder after the new-student alert', () => {
  it('alerted earlier on the lesson day (teacher tz): no teacher reminder, guardians unchanged', () => {
    const rows = planReminders({
      lessons: [sampleLesson()],
      minutesBefore: 60,
      dayBefore: false,
      origin: '',
      teacherAlerted: new Map([['lesson-1', '2026-10-04T12:00:00Z']]),
      now: NOW,
    });
    expect(rows.map((r) => r.template_key)).toEqual(['lesson_reminder', 'lesson_reminder']);
  });

  it('alerted on an earlier day: the teacher still gets the reminder', () => {
    const rows = teacherRows([sampleLesson()], { 'lesson-1': '2026-10-03T18:00:00Z' });
    expect(rows.map((r) => r.dedup_key)).toEqual(['teacher_lesson_reminder:lesson-1:t-1']);
  });

  it('the day starts at the teacher’s local midnight: at it skipped, a second before sent', () => {
    // 4 Oct 00:00 Riyadh = 3 Oct 21:00Z.
    expect(teacherRows([sampleLesson()], { 'lesson-1': '2026-10-03T21:00:00Z' })).toEqual([]);
    expect(teacherRows([sampleLesson()], { 'lesson-1': '2026-10-03T20:59:59Z' })).toHaveLength(1);
  });

  it('the day is the teacher’s own: 22:00Z is already 4 Oct in Riyadh but still 3 Oct in London', () => {
    const alerted = { 'lesson-1': '2026-10-03T22:00:00Z' };
    expect(teacherRows([sampleLesson({ teacher: RIYADH_TEACHER })], alerted)).toEqual([]);
    expect(teacherRows([sampleLesson({ teacher: LONDON_TEACHER })], alerted)).toHaveLength(1);
  });

  it('only the alerted lesson is skipped', () => {
    const lessons = [sampleLesson(), sampleLesson({ id: 'lesson-2' })];
    const rows = teacherRows(lessons, { 'lesson-1': '2026-10-04T12:00:00Z' });
    expect(rows.map((r) => r.lesson_id)).toEqual(['lesson-2']);
  });
});

describe('RemindersJob reads the new-student alerts', () => {
  beforeEach(() => vi.stubEnv('LIVEKIT_URL', ''));
  afterEach(() => vi.unstubAllEnvs());

  it('skips the teacher reminder of a lesson whose alert went out today', async () => {
    const { job, queued } = fakeJob({ alerted: [['lesson-1', '2026-10-04T12:00:00Z']] });
    await job.runOnce(NOW);
    expect(queued.map((r) => r.template_key)).toEqual(['lesson_reminder', 'lesson_reminder']);
  });

  it('asks only for the lessons whose teacher reminder is due now', async () => {
    const later = sampleLesson({
      id: 'lesson-2',
      starts_at: '2026-10-04T18:00:00Z',
      ends_at: '2026-10-04T18:45:00Z',
    });
    const { job, queries } = fakeJob({ lessons: [sampleLesson(), later] });
    await job.runOnce(NOW);
    expect(queries.teacherAlerts).toHaveBeenCalledTimes(1);
    expect(queries.teacherAlerts.mock.calls[0]?.[0].map((l: ReminderLesson) => l.id)).toEqual([
      'lesson-1',
    ]);
  });

  it('reads nothing while the teacher reminder rule is off', async () => {
    const { job, queries } = fakeJob({ settings: { teacher_whatsapp_lesson_reminder: false } });
    await job.runOnce(NOW);
    expect(queries.teacherAlerts).not.toHaveBeenCalled();
  });
});
