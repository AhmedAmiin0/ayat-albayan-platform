import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { QueuedMessage } from './queued-row';
import { at, fakeJob, sampleLesson } from './reminders.fakes';

// The job reads both versions' approval once and lets the plan pick v4, else v3.

const PAGE = 'https://app.example/teacher/report/L1';
const LINKS = {
  ...{ join: 'join-tok', joinUrl: 'https://api.example/join/page-tok', meet: 'meet-tok' },
  report: { suffix: 'L1', url: PAGE },
};
const lesson = sampleLesson({
  meeting_link: 'https://meet.google.com/abc-defg-hij',
  students: [
    {
      id: 's-1',
      name: 'سهيلة',
      code: 'AB-0101',
      guardian: { id: 'g1', phone_e164: '+966500000101', tz: 'Asia/Riyadh' },
    },
  ],
});
const NOW = '2026-10-04T13:10:00Z';
const teacherKeys = (rows: QueuedMessage[]) =>
  rows.filter((r) => r.dedup_key.startsWith('teacher_lesson_reminder:')).map((r) => r.template_key);

describe('RemindersJob: teacher_lesson_v4 selection', () => {
  beforeEach(() => {
    vi.stubEnv('LIVEKIT_URL', '');
    vi.stubEnv('WEB_ORIGIN', 'https://app.example');
  });
  afterEach(() => vi.unstubAllEnvs());

  const run = async (approved: string[]) => {
    const teacherLinks = new Map([[lesson.id, LINKS]]);
    const job = fakeJob({ lessons: [lesson], teacherLinks, approved });
    await job.job.runOnce(at(NOW));
    return job;
  };

  it('v4 approved: the reminder goes as teacher_lesson_v4 with the Meet token', async () => {
    const { queued, queries } = await run(['teacher_lesson_v3', 'teacher_lesson_v4']);
    expect(queries.approved).toHaveBeenCalledWith(['teacher_lesson_v4', 'teacher_lesson_v3']);
    expect(teacherKeys(queued)).toEqual(['teacher_lesson_v4']);
    const row = queued.find((r) => r.template_key === 'teacher_lesson_v4');
    expect(row?.template_params.buttons).toEqual(['meet-tok', 'L1']);
  });

  it('v4 not approved: teacher_lesson_v3 as today', async () => {
    expect(teacherKeys((await run(['teacher_lesson_v3'])).queued)).toEqual(['teacher_lesson_v3']);
  });
});
