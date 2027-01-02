import { vi } from 'vitest';
import { readerOf } from '@/common/settings/settings.fakes';
import { TeacherJoin } from '@/modules/teaching/lesson-links/join.service';
import {
  joinExpiry,
  movedExpiry,
  signTeacherJoin,
  signTeacherPage,
} from '@/modules/teaching/lesson-links/join-token';
import type { LessonLinksRepo } from '@/modules/teaching/lesson-links/lesson-links.repo';
import type { LessonLinksSettings } from '@/modules/teaching/lesson-links/lesson-links.settings';
import { RoomOpening, RoomOpeningSettings } from '@/modules/teaching/lesson-links/targets';

const SECRET = 's'.repeat(40);
export const LESSON_ID = '00000000-0000-4000-8000-0000000000d1';
export const ORIGIN = 'https://app.ayatalbayan.com';
const TEACHER_ID = '00000000-0000-4000-8000-0000000000b1';
const PROFILE_ID = '00000000-0000-4000-8000-0000000000a1';

/** A lesson of 12:00 to 12:30 in our classroom, as the join link reads it. */
const LESSON = {
  ...{ id: LESSON_ID, teacher_id: TEACHER_ID, status: 'confirmed', package: null },
  ...{ starts_at: '2026-11-06T12:00:00Z', ends_at: '2026-11-06T12:30:00Z' },
  ...{ meeting_link: null, meeting_mode: 'platform', room_opened_at: null },
};

const PAIR = { lessonId: LESSON_ID, teacherId: TEACHER_ID };
/** The address in a text or a calendar entry, as it was written for the lesson's first time. */
const SENT = signTeacherPage(SECRET, { ...PAIR, exp: movedExpiry(LESSON.ends_at) });
/** The same message's button. */
export const BUTTON = signTeacherJoin(SECRET, { ...PAIR, exp: joinExpiry(LESSON.ends_at) });

type Changed = Partial<Record<keyof typeof LESSON, string | null>>;

/**
 * TeacherJoin over the lesson as it stands now; `over` is what changed since the link was sent, and
 * `opensBeforeMin` the academy's setting for when a room opens.
 */
export function joinOf(over: Changed = {}, opensBeforeMin = 15) {
  vi.stubEnv('WEB_ORIGIN', `${ORIGIN},https://family.ayatalbayan.com`);
  const lesson = { ...LESSON, ...over };
  const repo = {
    joinLesson: vi.fn().mockResolvedValue(lesson),
    roomTimes: vi.fn().mockResolvedValue(lesson),
  };
  const switches = { meeting_link_auto: false, trial_lessons_platform: false };
  const settings = { read: () => Promise.resolve(switches) };
  const join = new TeacherJoin(
    repo as unknown as LessonLinksRepo,
    settings as unknown as LessonLinksSettings,
    { secret: SECRET },
    { idByProfile: () => Promise.resolve(TEACHER_ID) },
  );
  const store = readerOf(RoomOpeningSettings, { join_opens_before_min: opensBeforeMin });
  const opening = new RoomOpening(repo as unknown as LessonLinksRepo, store);
  return {
    repo,
    browser: (at: string, token = SENT) => join.target(token, new Date(at)),
    /** As the controller answers; null for its 404. */
    app: async (at: string, { token = SENT, isTest = false } = {}) => {
      const now = new Date(at);
      const target = await join.forTeacher({ token, profileId: PROFILE_ID }, now);
      return target && opening.onTime(target, { now, isTest });
    },
  };
}
