// Test fixtures (test-only): a family chat's reads, the lesson's way in and a fake browser tab.
import { currentServerNow } from '@ab/client-core';
import { vi } from 'vitest';

export const STUDENT = '11111111-1111-4111-8111-111111111111';
export const LESSON = '22222222-2222-4222-8222-222222222222';
export const MEETING = '33333333-3333-4333-8333-333333333333';
export const RESOURCE = '44444444-4444-4444-8444-444444444444';
export const MEET = 'https://meet.google.com/abc-defg-hij';
const SERVER_NOW = '2026-12-17T16:12:00.000Z';
const CHAT = `/portal/students/${STUDENT}/channel`;
export const MESSAGES_PATH = `${CHAT}/messages`;
export const RUNNING_PATH = `${CHAT}/running-lesson`;
export const WINDOW_PATH = `${CHAT}/lesson-window`;
export const TARGET_PATH = `/portal/lessons/${LESSON}/join-target`;
export const MEETING_JOIN_PATH = `/portal/students/${STUDENT}/meetings/${MEETING}/join`;
export const RESOURCES_PATH = `/portal/students/${STUDENT}/lessons/${LESSON}/resources`;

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
/** An instant on the scheduled meeting's day. */
export const meetingDay = (time: string) => `2026-12-18T${time}:00.000Z`;
/** A meeting from 14:00Z to 15:00Z, open from 13:45Z. */
export const scheduledMeeting = (over: object = {}) => ({
  ...{ id: MEETING, title: 'متابعة', starts_at: meetingDay('14:00') },
  ...{ planned_end_at: meetingDay('15:00'), opens_at: meetingDay('13:45') },
  ...{ closes_at: meetingDay('17:00'), ...over },
});

export const NO_WINDOW = { next: null, server_now: SERVER_NOW };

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

/** window.open's tab: the page points it at the link once the link arrives. */
export function fakeTab() {
  const tab = { opener: {}, location: { href: '' }, close: vi.fn() };
  const open = vi.spyOn(window, 'open').mockReturnValue(tab as unknown as Window);
  return { tab, open };
}

/** The server's clock, started at this time of the meeting's day and moving on with the test's. */
export const clockFrom = (time: string): (() => string) => {
  const aheadMs = Date.parse(meetingDay(time)) - currentServerNow().getTime();
  return () => new Date(currentServerNow().getTime() + aheadMs).toISOString();
};
