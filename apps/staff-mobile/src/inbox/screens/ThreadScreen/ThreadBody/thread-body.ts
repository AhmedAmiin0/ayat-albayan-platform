import {
  sessionWindowOpen,
  type ThreadDetail,
  type ThreadLesson,
  type ThreadView,
} from '@ab/shared';
import type { ThreadMode } from '@/inbox/thread/hooks/thread-mode';

const NO_LESSONS: ThreadLesson[] = [];

type SavedPage = Partial<Pick<ThreadDetail, 'lessons' | 'people'>> | undefined;

/** An admin may ask a guardian for a rating once the 24-hour window has closed. */
export const asksRating = (
  mode: ThreadMode,
  thread: ThreadView | null,
  now: Date,
): thread is ThreadView =>
  mode.kind === 'admin' &&
  Boolean(thread?.guardian_id) &&
  !sessionWindowOpen(thread?.last_inbound_at, now);

/** The newest page's lessons, one stable empty list while there are none. */
export const lessonsOf = (page: SavedPage): ThreadLesson[] => page?.lessons ?? NO_LESSONS;

/** A thread saved before `people` existed has none. */
export const firstStudent = (page: SavedPage): string | null =>
  page?.people?.students[0]?.name ?? null;
