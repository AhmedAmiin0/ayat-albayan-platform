import type { AcademyMeetingSwitches } from '@ab/schedule';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TeacherJoin } from '@/modules/teaching/lesson-links/join.service';
import { joinExpiry, signTeacherJoin } from '@/modules/teaching/lesson-links/join-token';
import type { JoinLesson } from '@/modules/teaching/lesson-links/join-target';
import type { LessonLinksRepo } from '@/modules/teaching/lesson-links/lesson-links.repo';
import type { LessonLinksSettings } from '@/modules/teaching/lesson-links/lesson-links.settings';

const SECRET = 's'.repeat(40);
const LESSON = '00000000-0000-4000-8000-0000000000d1';
const T = '00000000-0000-4000-8000-0000000000b1';
const NOW = new Date('2026-11-06T11:55:00Z');
const MEET = 'https://meet.google.com/abc-defg-hij';
const ROOM = `https://app.example/classroom/${LESSON}`;
const row = (pkg: string | null): JoinLesson => ({
  id: LESSON,
  teacher_id: T,
  status: 'scheduled',
  ends_at: '2026-11-06T12:30:00Z',
  meeting_link: MEET,
  meeting_mode: null,
  package: pkg,
});
const token = signTeacherJoin(SECRET, {
  lessonId: LESSON,
  teacherId: T,
  exp: joinExpiry('2026-11-06T12:30:00Z'),
});

function targetOf(pkg: string | null, academy: AcademyMeetingSwitches) {
  vi.stubEnv('WEB_ORIGIN', 'https://app.example');
  const repo = { joinLesson: vi.fn(async () => row(pkg)) };
  const settings = { read: vi.fn(async () => academy) };
  const join = new TeacherJoin(
    repo as unknown as LessonLinksRepo,
    settings as unknown as LessonLinksSettings,
    { secret: SECRET },
    { idByProfile: vi.fn(async () => T) },
  );
  return join.target(token, NOW);
}

describe('TeacherJoin.target of a trial lesson (GET /join/:token)', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('trial switch on, academy default off: our classroom for the trial only', async () => {
    const academy = { meeting_link_auto: false, trial_lessons_platform: true };
    expect(await targetOf('trial', academy)).toBe(ROOM);
    expect(await targetOf('8', academy)).toBe(MEET);
  });

  it('trial switch off, academy default on: the trial keeps the fixed link', async () => {
    const academy = { meeting_link_auto: true, trial_lessons_platform: false };
    expect(await targetOf('trial', academy)).toBe(MEET);
    expect(await targetOf('8', academy)).toBe(ROOM);
  });
});
