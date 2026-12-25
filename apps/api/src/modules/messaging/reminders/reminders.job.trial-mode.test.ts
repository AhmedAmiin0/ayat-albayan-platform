import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { at, fakeJob, sampleLesson } from './reminders.fakes';

// One tick with a trial lesson and a subscribed one: the trial follows
// settings.trial_lessons_platform, the other settings.meeting_link_auto. Invented data.

const NOW = at('2026-10-04T13:10:00Z');
const ROOM = 'https://app.example/classroom';
const teacher = (meeting_mode: string | null) => ({
  id: 't-1',
  display_name_ar: 'هدى',
  phone_e164: '+966500000201',
  tz: 'Asia/Riyadh',
  meeting_mode,
});
const lessons = [
  sampleLesson({ id: 'lesson-t', rule: { package: 'trial' }, teacher: teacher(null) }),
  sampleLesson({ id: 'lesson-m', rule: { package: 'monthly_8' }, teacher: teacher(null) }),
];

const run = async (settings: { meeting_link_auto: boolean; trial_lessons_platform: boolean }) => {
  const { job, queries, queued } = fakeJob({ settings, approved: ['lesson_join_link'], lessons });
  await job.runOnce(NOW);
  const teacherLink = (id: string) =>
    queued.find((r) => r.lesson_id === id && r.template_key === 'teacher_lesson_reminder')
      ?.template_params['2'];
  const families = queries.roomLinks.mock.calls[0]?.[0] ?? [];
  return { teacherLink, familyLessons: [...new Set(families.map((c) => c.lessonId))] };
};

describe('RemindersJob — trial lessons follow their own academy switch', () => {
  beforeEach(() => {
    vi.stubEnv('WEB_ORIGIN', 'https://app.example');
    vi.stubEnv('LIVEKIT_URL', 'wss://livekit.example');
    vi.stubEnv('LIVEKIT_API_KEY', 'key');
    vi.stubEnv('LIVEKIT_API_SECRET', 'secret');
  });
  afterEach(() => vi.unstubAllEnvs());

  it('trial switch on, meeting_link_auto off: only the trial goes out with the classroom', async () => {
    const { teacherLink, familyLessons } = await run({
      meeting_link_auto: false,
      trial_lessons_platform: true,
    });
    expect(teacherLink('lesson-t')).toContain(`${ROOM}/lesson-t`);
    expect(teacherLink('lesson-t')).not.toContain('meet.jit.si');
    expect(teacherLink('lesson-m')).toContain('meet.jit.si');
    expect(familyLessons).toEqual(['lesson-t']);
  });

  it('trial switch off, meeting_link_auto on: the trial keeps its fixed link, the other the classroom', async () => {
    const { teacherLink, familyLessons } = await run({
      meeting_link_auto: true,
      trial_lessons_platform: false,
    });
    expect(teacherLink('lesson-t')).toContain('meet.jit.si');
    expect(teacherLink('lesson-m')).toContain(`${ROOM}/lesson-m`);
    expect(familyLessons).toEqual(['lesson-m']);
  });
});
