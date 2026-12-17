// Test fixtures (test-only): a family chat's lesson reads and the lesson's way in.
export const STUDENT = '11111111-1111-4111-8111-111111111111';
export const LESSON = '22222222-2222-4222-8222-222222222222';
export const MEET = 'https://meet.google.com/abc-defg-hij';
export const SERVER_NOW = '2026-12-17T16:12:00.000Z';
const CHAT = `/portal/students/${STUDENT}/channel`;
export const RUNNING_PATH = `${CHAT}/running-lesson`;
export const WINDOW_PATH = `${CHAT}/lesson-window`;
export const TARGET_PATH = `/portal/lessons/${LESSON}/join-target`;

export const running = (over: object = {}) => ({
  running: {
    lesson_id: LESSON,
    started_at: '2026-12-17T16:00:00.000Z',
    ends_at: '2026-12-17T16:30:00.000Z',
    inside: false,
    ...over,
  },
  server_now: SERVER_NOW,
});

export const IDLE = { running: null, server_now: SERVER_NOW };

/** The next lesson at 18:00Z, its window opening at 17:45Z. */
export const windowOf = (over: object = {}) => ({
  next: {
    lesson_id: LESSON,
    starts_at: '2026-12-17T18:00:00.000Z',
    ends_at: '2026-12-17T18:30:00.000Z',
    opens_at: '2026-12-17T17:45:00.000Z',
    closes_at: '2026-12-17T18:30:00.000Z',
    state: 'early',
    ...over,
  },
  server_now: SERVER_NOW,
});

export const target = (over: object = {}) => ({
  lesson_id: LESSON,
  student_id: STUDENT,
  tz: 'Africa/Cairo',
  starts_at: '2026-12-17T16:00:00.000Z',
  ends_at: '2026-12-17T16:30:00.000Z',
  opens_at: '2026-12-17T15:45:00.000Z',
  state: 'open',
  url: MEET,
  server_now: SERVER_NOW,
  ...over,
});
