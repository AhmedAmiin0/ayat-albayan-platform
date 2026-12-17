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
  | {
      kind: 'disabled';
      reason: 'before_window';
      lessonId: string;
      startsAt: string;
      opensAt: string;
    };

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

/** The server read a live clock counts from, and the UI time shown since it arrived. */
export interface LiveReadAt {
  serverNow: string;
  elapsedMs: number;
}

/** A running lesson as the banner shows it (docs/72 Part 7 item 4). */
export interface RunningLessonClock {
  lessonId: string;
  /** The viewer is in the room: «back to the lesson» rather than «join». */
  inside: boolean;
  elapsedMin: number;
  endsAt: string;
  /** Now is past ends_at: the room no longer takes a join, so the banner says time is up. */
  over: boolean;
}

/** The call button's words (lessonLive.call of ar.json / en.json). */
export interface CallButtonWords {
  call: string;
  /** «{time}»: the next lesson's start. */
  nextLesson: string;
  noLesson: string;
  /** «{time}»: when the window closes. */
  openUntil: string;
}

export interface CallButtonContext {
  words: CallButtonWords;
  /** An instant in the viewer's zone (packages/time formatters in each kit). */
  timeText: (iso: string) => string;
}

/** What the call button shows: its label, the line beside it, the lesson it opens (enabled). */
export interface CallButtonLines {
  enabled: boolean;
  label: string;
  note: string | null;
  lessonId: string | null;
}
