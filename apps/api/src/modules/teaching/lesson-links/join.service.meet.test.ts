import { afterEach, describe, expect, it, vi } from 'vitest';
import { TeacherJoin } from './join.service';
import { joinExpiry, signTeacherJoin, signTeacherMeet } from './join-token';
import type { JoinLesson } from './join-target';
import type { LessonLinksRepo } from './lesson-links.repo';
import type { LessonLinksSettings } from './lesson-links.settings';

const SECRET = 's'.repeat(40);
const LESSON = '00000000-0000-4000-8000-0000000000d1';
const T = '00000000-0000-4000-8000-0000000000b1';
const MEET = 'https://meet.google.com/abc-defg-hij';
const NOW = new Date('2026-11-06T11:55:00Z');
const pair = { lessonId: LESSON, teacherId: T, exp: joinExpiry('2026-11-06T12:30:00Z') };
const row = (over: Partial<JoinLesson> = {}): JoinLesson => ({
  id: LESSON,
  teacher_id: T,
  status: 'scheduled',
  ends_at: '2026-11-06T12:30:00Z',
  meeting_link: MEET,
  meeting_mode: 'platform',
  package: null,
  ...over,
});

function setup(lesson: JoinLesson | null) {
  vi.stubEnv('WEB_ORIGIN', 'https://app.example');
  const repo = { joinLesson: vi.fn(async () => lesson) };
  const settings = {
    read: vi.fn(async () => ({ meeting_link_auto: false, trial_lessons_platform: false })),
  };
  const join = new TeacherJoin(
    repo as unknown as LessonLinksRepo,
    settings as unknown as LessonLinksSettings,
    { secret: SECRET },
    { idByProfile: vi.fn(async () => null) },
  );
  return { join, repo };
}

describe('TeacherJoin.meet (GET /meet/:token)', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('a valid token, a static lesson: its stored link, read now', async () => {
    const { join, repo } = setup(row({ meeting_mode: 'static' }));
    expect(await join.meet(signTeacherMeet(SECRET, pair), NOW)).toBe(MEET);
    expect(repo.joinLesson).toHaveBeenCalledWith(LESSON);
  });

  it('a platform lesson: our classroom, never its stored Meet link', async () => {
    const { join } = setup(row());
    const room = `https://app.example/classroom/${LESSON}`;
    expect(await join.meet(signTeacherMeet(SECRET, pair), NOW)).toBe(room);
  });

  it('an expired token is refused before any read', async () => {
    const { join, repo } = setup(row());
    const late = new Date('2026-11-06T14:30:00Z');
    expect(await join.meet(signTeacherMeet(SECRET, pair), late)).toBeNull();
    expect(repo.joinLesson).not.toHaveBeenCalled();
  });

  it('a join token (another purpose) is refused', async () => {
    expect(await setup(row()).join.meet(signTeacherJoin(SECRET, pair), NOW)).toBeNull();
  });

  it('refused when the lesson is now another teacher’s', async () => {
    const lesson = row({ teacher_id: '00000000-0000-4000-8000-0000000000b2' });
    expect(await setup(lesson).join.meet(signTeacherMeet(SECRET, pair), NOW)).toBeNull();
  });

  it('refused when a static lesson has no stored link', async () => {
    const token = signTeacherMeet(SECRET, pair);
    const none = row({ meeting_mode: 'static', meeting_link: null });
    expect(await setup(none).join.meet(token, NOW)).toBeNull();
  });
});
