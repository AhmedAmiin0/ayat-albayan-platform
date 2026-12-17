import { currentServerNow } from '@ab/client-core';

// Test fixtures (test-only): a family chat's lesson reads, timed from the test's own clock.
export const STUDENT = '11111111-1111-4111-8111-111111111111';
export const LESSON = '22222222-2222-4222-8222-222222222222';
const CHAT = `/portal/students/${STUDENT}/channel`;
export const RUNNING_PATH = `${CHAT}/running-lesson`;
export const WINDOW_PATH = `${CHAT}/lesson-window`;

const MIN = 60_000;
const at = (minutes: number) =>
  new Date(currentServerNow().getTime() + minutes * MIN).toISOString();

export const running = (over: object = {}) => ({
  running: { lesson_id: LESSON, started_at: at(-12), ends_at: at(18), inside: false, ...over },
  server_now: at(0),
});

export const idle = () => ({ running: null, server_now: at(0) });

/** The next lesson `inMin` minutes ahead, its window opening 15 minutes before. */
export const windowIn = (inMin: number) => ({
  next: {
    lesson_id: LESSON,
    starts_at: at(inMin),
    ends_at: at(inMin + 30),
    opens_at: at(inMin - 15),
    closes_at: at(inMin + 30),
    state: inMin > 15 ? 'early' : 'open',
  },
  server_now: at(0),
});

export const MESSAGES_PATH = `${CHAT}/messages`;
export const ME = { kind: 'guardian', students: [], renew_url: null };

/** A thread page with these rows (cards included). */
export const pageOf = (messages: readonly object[] = []) => ({
  ...{ student_name: 'سلمى', messages, has_more: false, read_only: false, open: true },
  ...{ closed_reason: null, channel_id: '', participants: [], my_last_read_at: null },
});

/** A system card row of the thread. */
export const cardRow = (card: object) => ({
  ...{ id: 'k1', body: '', sender_role: 'system', sender_name: '', mine: false },
  ...{ created_at: at(-1), edited: false, deleted: false, kind: 'card', card },
  ...{ attachment: null, reply_to: null, read_by_all: false, client_id: null },
});
