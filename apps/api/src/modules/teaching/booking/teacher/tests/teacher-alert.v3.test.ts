import { afterEach, describe, expect, it, vi } from 'vitest';
import { fakeTeacherAlert } from '@/modules/teaching/booking/teacher/teacher-alert.fakes';
import type { AlertLesson } from '@/modules/teaching/booking/teacher/teacher-alert.plan';

// The new-student alert goes as teacher_lesson_v3 once approved.

const T1 = {
  id: 'T1',
  profile_id: 'P1',
  phone_e164: '+201001234567',
  tz: 'Africa/Cairo',
  display_name_ar: 'أ. خالد',
  meeting_mode: null,
};
const lessons: AlertLesson[] = [
  {
    id: 'L2',
    starts_at: '2026-10-11T14:00:00Z',
    ends_at: '2026-10-11T14:45:00Z',
    teacher: T1,
    meeting_link: 'https://meet.google.com/abc-defg-hij',
  },
  {
    id: 'L1',
    starts_at: '2026-10-04T14:00:00Z',
    ends_at: '2026-10-04T14:45:00Z',
    teacher: T1,
    meeting_link: 'https://meet.google.com/abc-defg-hij',
  },
];
const STUDENTS = [{ id: 's1', name: 'سهيلة', code: 'AB-0101' }];
interface Over {
  v3?: boolean;
  approved?: boolean;
  auto?: boolean;
  joinUrl?: null;
}
const run = async (over: Over) => {
  vi.stubEnv('WEB_ORIGIN', 'https://app.example');
  const { auto = false, ...flags } = over;
  const fake = fakeTeacherAlert({ lessons, ...flags });
  fake.queries.academyAuto.mockImplementation(async () => auto);
  fake.queries.students.mockImplementation(async () => STUDENTS);
  await fake.alert.toTeachers({ lessonIds: ['L1', 'L2'], studentIds: ['s1'], kind: 'trial' });
  return fake;
};

describe('TeacherAlert with teacher_lesson_v3', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('approved: the first lesson as v3, its room in {{6}}, the join token and the lesson id as buttons', async () => {
    const { queries, links } = await run({ v3: true, approved: false });
    const [row] = queries.queue.mock.calls[0]?.[0] as {
      template_key: string;
      template_params: object;
      dedup_key: string;
    }[];
    expect(row?.template_key).toBe('teacher_lesson_v3');
    expect(row?.dedup_key).toBe('teacher_new_student:L1:T1');
    expect(row?.template_params).toMatchObject({
      '6': 'https://meet.google.com/abc-defg-hij',
      buttons: ['join-L1', 'L1'],
    });
    expect(links.forLesson).toHaveBeenCalledTimes(1);
  });

  it('platform calls as the default: {{6}} is our classroom alone, never the Meet link', async () => {
    const { queries } = await run({ v3: true, approved: false, auto: true });
    const rows = (queries.queue.mock.calls[0]?.[0] ?? []) as readonly { template_params: object }[];
    expect(rows[0]?.template_params).toMatchObject({
      '6': 'https://api.example/join/page-L1',
      buttons: ['join-L1', 'L1'],
    });
    expect(JSON.stringify(rows[0]?.template_params)).not.toContain('meet.google.com');
  });

  it('no api address to send: {{6}} is our classroom page, as before', async () => {
    const { queries } = await run({ v3: true, approved: false, auto: true, joinUrl: null });
    const rows = (queries.queue.mock.calls[0]?.[0] ?? []) as readonly { template_params: object }[];
    expect(rows[0]?.template_params).toMatchObject({ '6': 'https://app.example/classroom/L1' });
  });

  it('not approved: teacher_new_student as before, no links made', async () => {
    const { queries, links } = await run({ v3: false });
    const [row] = queries.queue.mock.calls[0]?.[0] as { template_key: string }[];
    expect(row?.template_key).toBe('teacher_new_student');
    expect(links.forLesson).not.toHaveBeenCalled();
  });

  it('neither sendable: nothing queued', async () => {
    const { queries } = await run({ v3: false, approved: false });
    expect(queries.queue).not.toHaveBeenCalled();
  });
});
