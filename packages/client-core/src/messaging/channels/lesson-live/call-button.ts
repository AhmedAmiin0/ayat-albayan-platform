import type { CallButtonInput, CallButtonState } from './lesson-live.types';

const LOADING: CallButtonState = { kind: 'loading' };
const NO_LESSON: CallButtonState = { kind: 'disabled', reason: 'no_lesson' };

/**
 * The call button's state from the chat's lesson window. «Now» is the server's clock at the read
 * plus the time shown since (rule 22: the client never decides from its own clock), so the button
 * opens by itself at the window's opening; after the end it waits for the next read.
 */
export function callButtonState({ window, elapsedMs }: CallButtonInput): CallButtonState {
  const next = window?.next;
  if (!window) return LOADING;
  if (!next) return NO_LESSON;
  const now = Date.parse(window.server_now) + elapsedMs;
  if (now > Date.parse(next.closes_at)) return NO_LESSON;
  return now < Date.parse(next.opens_at)
    ? { kind: 'disabled', reason: 'before_window', lessonId: next.lesson_id, startsAt: next.starts_at, opensAt: next.opens_at }
    : { kind: 'enabled', lessonId: next.lesson_id, endsAt: next.ends_at };
}
