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
