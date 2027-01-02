import type { AcademyMeetingSwitches } from '@ab/schedule';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fakeTeacherAlert } from '@/modules/teaching/booking/teacher/teacher-alert.fakes';
import type { AlertLessonRow } from '@/modules/teaching/booking/teacher/teacher-alert.repo';

// A trial lesson follows settings.trial_lessons_platform, any other settings.meeting_link_auto;
// the teacher's own meeting_mode wins over both.

const MEET = 'https://meet.google.com/abc-defg-hij';
const ROOM = 'https://app.example/classroom/L1';
const T1 = {
  id: 'T1',
  profile_id: 'P1',
  phone_e164: '+201001234567',
  tz: 'Africa/Cairo',
  display_name_ar: 'أ. خالد',
};
const TRIAL_ON = { meeting_link_auto: false, trial_lessons_platform: true };
const TRIAL_OFF = { meeting_link_auto: true, trial_lessons_platform: false };

interface Case {
  academy: AcademyMeetingSwitches;
  pkg: string | null;
  mode?: string | null;
}

const lessonOf = ({ pkg, mode = null }: Case): AlertLessonRow[] => [
  {
    id: 'L1',
    starts_at: '2026-10-04T14:00:00Z',
    ends_at: '2026-10-04T14:45:00Z',
    meeting_link: MEET,
    teacher: { ...T1, meeting_mode: mode },
    rule: { package: pkg },
  },
];

const roomOf = async (c: Case): Promise<unknown> => {
  vi.stubEnv('WEB_ORIGIN', 'https://app.example');
  const fake = fakeTeacherAlert({ lessons: lessonOf(c), v3: true, approved: false });
  fake.queries.academy.mockImplementation(async () => c.academy);
  fake.queries.students.mockImplementation(async () => [
    { id: 's1', name: 'سهيلة', code: 'AB-0101' },
  ]);
  await fake.alert.toTeachers({ lessonIds: ['L1'], studentIds: ['s1'], kind: 'trial' });
  const rows = (fake.queries.queue.mock.calls[0]?.[0] ?? []) as { template_params: object }[];
  return (rows[0]?.template_params as Record<string, unknown> | undefined)?.['6'];
};

describe('TeacherAlert v3 room of a trial lesson', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('trial switch on, academy default off: the trial names our classroom alone', async () => {
    expect(await roomOf({ academy: TRIAL_ON, pkg: 'trial' })).toBe(ROOM);
  });

  it('trial switch off, academy default on: the trial keeps its Meet link', async () => {
    expect(await roomOf({ academy: TRIAL_OFF, pkg: 'trial' })).toBe(MEET);
  });

  it('a package lesson ignores the trial switch and follows meeting_link_auto', async () => {
    expect(await roomOf({ academy: TRIAL_ON, pkg: '8' })).toBe(MEET);
    expect(await roomOf({ academy: TRIAL_OFF, pkg: '8' })).toBe(ROOM);
    expect(await roomOf({ academy: TRIAL_ON, pkg: null })).toBe(MEET);
  });

  it("the teacher's own mode wins over the trial switch", async () => {
    expect(await roomOf({ academy: TRIAL_ON, pkg: 'trial', mode: 'static' })).toBe(MEET);
    expect(await roomOf({ academy: TRIAL_OFF, pkg: 'trial', mode: 'platform' })).toBe(ROOM);
  });
});
