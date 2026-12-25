import type { LeaveLessonChange } from '@/common/infra/events/lesson-events';
import type { NoticeLessonRow } from '@/modules/teaching/schedule-notices/notice.build';
import type { NoticeStudent } from '@/modules/teaching/schedule-notices/notice.types';

export type News = 'stand_in' | 'given_back' | 'kept';
export type Hearer = 'family' | 'holder' | 'first';

/** The teacher who held the lesson until now: where to tell them, and in which zone. */
export interface FirstTeacher {
  profile_id: string | null;
  tz: string;
}

/** A lesson of a leave once decided, as read. */
export interface DecidedLesson {
  change: LeaveLessonChange;
  lesson: NoticeLessonRow;
  first: FirstTeacher | null;
}

/** One person to tell, and the students the lesson is about for them. */
export interface Reader {
  profileId: string | null;
  tz: string;
  students: readonly NoticeStudent[];
}
