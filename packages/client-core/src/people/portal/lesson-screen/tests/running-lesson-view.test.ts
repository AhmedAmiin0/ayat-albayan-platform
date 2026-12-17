import { describe, expect, it } from 'vitest';
import { elapsedSince, runningLessonView } from '../running-lesson-view';
import { aRunningRead } from './lesson-screen.builder';

describe('the running lesson banner (docs/72 Part 7 item 4)', () => {
  it('no read yet, or nothing running: no banner', () => {
    expect(runningLessonView({ read: undefined, elapsedMs: 0 })).toBeNull();
    expect(runningLessonView({ read: aRunningRead().idle().build(), elapsedMs: 0 })).toBeNull();
  });

  it('elapsed whole minutes from the server clock at the read plus the time shown since', () => {
    const read = aRunningRead().startedMinutesAgo(12).build();
    expect(runningLessonView({ read, elapsedMs: 0 })).toEqual({
      lessonId: read.running?.lesson_id,
      minutes: 12,
      endsAt: read.running?.ends_at,
      inside: false,
    });
    expect(runningLessonView({ read, elapsedMs: 59_000 })?.minutes).toBe(12);
    expect(runningLessonView({ read, elapsedMs: 60_000 })?.minutes).toBe(13);
  });

  it('a start a little ahead of the server clock reads as zero, never negative', () => {
    const read = aRunningRead().startedMinutesAgo(-1).build();
    expect(runningLessonView({ read, elapsedMs: 0 })?.minutes).toBe(0);
  });

  it('carries whether the viewer is already inside (back to the lesson)', () => {
    const read = aRunningRead().startedMinutesAgo(3).inside().build();
    expect(runningLessonView({ read, elapsedMs: 0 })?.inside).toBe(true);
  });
});

describe('the time shown since a read', () => {
  const read = '2026-12-17T16:20:00.000Z';

  it('the screen tick minus the read’s server_now', () => {
    expect(elapsedSince(new Date('2026-12-17T16:21:30.000Z'), read)).toBe(90_000);
  });

  it('zero with no read yet, or a tick behind the read', () => {
    expect(elapsedSince(new Date(read), undefined)).toBe(0);
    expect(elapsedSince(new Date('2026-12-17T16:19:00.000Z'), read)).toBe(0);
  });
});
