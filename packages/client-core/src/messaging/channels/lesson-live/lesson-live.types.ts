import type { ChannelLessonWindow } from '@ab/shared';
import type { RouteQueryContext } from '../../../core/query';

type Key = readonly unknown[];

/** The queryOptions of a lesson-live read: its route's key and request, a short stale time. */
export interface LessonLiveQuery<T> {
  queryKey: unknown[];
  queryFn: (context?: RouteQueryContext) => Promise<T>;
  staleTime: number;
}

/** The two sides of a chat that have a lesson window and a running lesson. */
export type LessonAudience = 'teacher' | 'portal';

export interface LessonChatRef {
  audience: LessonAudience;
  studentId: string;
}

/**
 * The call button (docs/72 Part 7 item 3): enabled inside the lesson window; disabled with the
 * next lesson's start (and the window's opening) to show, or with no lesson ahead.
 */
export type CallButtonState =
  | { kind: 'loading' }
  | { kind: 'enabled'; lessonId: string; endsAt: string }
  | { kind: 'disabled'; reason: 'no_lesson' }
  | { kind: 'disabled'; reason: 'before_window'; lessonId: string; startsAt: string; opensAt: string };

export interface CallButtonInput {
  /** The last read of the chat's lesson window (undefined while loading). */
  window: ChannelLessonWindow | undefined;
  /** Milliseconds since that read arrived (a UI timer): added to its server_now. */
  elapsedMs: number;
}

/**
 * The query keys a card's arrival refreshes, per kind of read. An app passes its own where it keys
 * a read itself (DEFAULT_CARD_KEYS holds the shared ones).
 */
export interface CardKeyBuilders {
  runningLessons: () => Key[];
  lessonWindows: () => Key[];
  lessons: (lessonId: string) => Key[];
  rescheduleRequests: (lessonId: string) => Key[];
  lessonResources: (lessonId: string) => Key[];
  meetings: () => Key[];
}
