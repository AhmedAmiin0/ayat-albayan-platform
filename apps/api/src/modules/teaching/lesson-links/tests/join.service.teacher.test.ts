import { afterEach, describe, expect, it, vi } from 'vitest';
import { TeacherJoin } from '@/modules/teaching/lesson-links/join.service';
import { joinExpiry, signTeacherJoin } from '@/modules/teaching/lesson-links/join-token';
import type { JoinLesson } from '@/modules/teaching/lesson-links/join-target';
import type { LessonLinksRepo } from '@/modules/teaching/lesson-links/lesson-links.repo';
import type { LessonLinksSettings } from '@/modules/teaching/lesson-links/lesson-links.settings';

const SECRET = 's'.repeat(40);
const LESSON = '00000000-0000-4000-8000-0000000000d1';
const T = '00000000-0000-4000-8000-0000000000b1';
const PROFILE = '00000000-0000-4000-8000-0000000000a1';
const NOW = new Date('2026-11-06T11:55:00Z');
const row = (over: Partial<JoinLesson> = {}): JoinLesson => ({
  id: LESSON,
  teacher_id: T,
  status: 'scheduled',
  ends_at: '2026-11-06T12:30:00Z',
  meeting_link: 'https://meet.google.com/abc-defg-hij',
  meeting_mode: 'static',
  package: null,
  ...over,
});
const sign = (teacherId = T, secret = SECRET) =>
  signTeacherJoin(secret, { lessonId: LESSON, teacherId, exp: joinExpiry(row().ends_at) });

function setup(lesson: JoinLesson | null, mine: string | null = T) {
  vi.stubEnv('WEB_ORIGIN', 'https://app.example');
  const repo = { joinLesson: vi.fn(async () => lesson) };
  const settings = {
    read: vi.fn(async () => ({ meeting_link_auto: false, trial_lessons_platform: false })),
  };
  const teachers = { idByProfile: vi.fn(async () => mine) };
  const join = new TeacherJoin(
    repo as unknown as LessonLinksRepo,
    settings as unknown as LessonLinksSettings,
    { secret: SECRET },
    teachers,
  );
  return {
    join,
    teachers,
    forProfile: (token: string) => join.forTeacher({ token, profileId: PROFILE }, NOW),
  };
}

describe('TeacherJoin.forTeacher (the staff app opened with a join link)', () => {
  afterEach(() => vi.unstubAllEnvs());

  it("the signed-in teacher's own lesson: where it is held", async () => {
    const { forProfile, teachers } = setup(row());
    const url = 'https://meet.google.com/abc-defg-hij';
    expect(await forProfile(sign())).toEqual({ where: 'external', lesson_id: LESSON, url });
    expect(teachers.idByProfile).toHaveBeenCalledWith(PROFILE);
  });

  it('a platform lesson: our classroom, no url', async () => {
    const { forProfile } = setup(row({ meeting_mode: 'platform' }));
    expect(await forProfile(sign())).toEqual({ where: 'classroom', lesson_id: LESSON, url: null });
  });

  it("null for another teacher's token, a login without a teachers row, a forged token", async () => {
    const other = '00000000-0000-4000-8000-0000000000b2';
    expect(await setup(row(), other).forProfile(sign())).toBeNull();
    expect(await setup(row(), null).forProfile(sign())).toBeNull();
    expect(await setup(row()).forProfile(sign(T, 'x'.repeat(40)))).toBeNull();
  });

  it('null for an unknown, moved or long-over lesson', async () => {
    expect(await setup(null).forProfile(sign())).toBeNull();
    expect(await setup(row({ status: 'rescheduled' })).forProfile(sign())).toBeNull();
    const late = setup(row()).join.forTeacher(
      { token: sign(), profileId: PROFILE },
      new Date('2026-11-07T00:00:00Z'),
    );
    expect(await late).toBeNull();
  });
});
