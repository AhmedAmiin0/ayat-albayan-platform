import { afterEach, describe, expect, it, vi } from 'vitest';
import { fakeTeacherAlert } from '@/modules/teaching/booking/teacher/teacher-alert.fakes';
import type { AlertLesson } from '@/modules/teaching/booking/teacher/teacher-alert.plan';

// The new-student alert goes as teacher_lesson_v4 once approved, for a lesson with a stored link.

const MEET = 'https://meet.google.com/abc-defg-hij';
const T1 = {
  id: 'T1',
  profile_id: 'P1',
  phone_e164: '+201001234567',
  tz: 'Africa/Cairo',
  display_name_ar: 'أ. خالد',
  meeting_mode: null,
};
const lesson = (meeting_link: string | null): AlertLesson[] => [
  { id: 'L1', starts_at: '2026-10-04T14:00:00Z', ends_at: '2026-10-04T14:45:00Z', teacher: T1, meeting_link },
];
interface Row {
  template_key: string;
  template_params: Record<string, unknown>;
  dedup_key: string;
}

const run = async (over: { v3?: boolean; v4?: boolean; auto?: boolean; link?: string | null }) => {
  vi.stubEnv('WEB_ORIGIN', 'https://app.example');
  const { auto = false, link = MEET, ...flags } = over;
  const fake = fakeTeacherAlert({ lessons: lesson(link), approved: false, ...flags });
  fake.queries.academy.mockImplementation(async () => ({
    meeting_link_auto: auto,
    trial_lessons_platform: auto,
  }));
  fake.queries.students.mockImplementation(async () => [{ id: 's1', name: 'سهيلة', code: 'AB-0101' }]);
  await fake.alert.toTeachers({ lessonIds: ['L1'], studentIds: ['s1'], kind: 'trial' });
  const [row] = (fake.queries.queue.mock.calls[0]?.[0] ?? []) as Row[];
  return row;
};

describe('TeacherAlert with teacher_lesson_v4', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('approved, a platform lesson: never v4 (no Meet button); v3 names our classroom alone', async () => {
    const row = await run({ v3: true, v4: true, auto: true });
    expect([row?.template_key, row?.dedup_key]).toEqual(['teacher_lesson_v3', 'teacher_new_student:L1:T1']);
    expect(row?.template_params).toMatchObject({
      '6': 'https://app.example/classroom/L1',
      buttons: ['join-L1', 'L1'],
    });
    expect(JSON.stringify(row?.template_params)).not.toContain(MEET);
    expect(await run({ v4: true, auto: true })).toBeUndefined();
  });

  it('approved, a static lesson: {{6}} points at the Meet button, no classroom', async () => {
    const row = await run({ v3: true, v4: true });
    expect([row?.template_key, row?.dedup_key]).toEqual(['teacher_lesson_v4', 'teacher_new_student:L1:T1']);
    expect(row?.template_params['6']).toBe('عبر زر «Google Meet» أدناه');
    expect(row?.template_params.buttons).toEqual(['meet-L1', 'L1']);
  });

  it('v4 not approved: v3 as today', async () => {
    expect((await run({ v3: true }))?.template_key).toBe('teacher_lesson_v3');
  });

  it('no usable stored link: v3 when approved, else nothing sendable', async () => {
    expect((await run({ v3: true, v4: true, link: null }))?.template_key).toBe('teacher_lesson_v3');
    expect(await run({ v4: true, link: null })).toBeUndefined();
  });
});
