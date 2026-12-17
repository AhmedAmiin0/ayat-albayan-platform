import { describe, expect, it } from 'vitest';
import { lessonBarView, namedRunning } from '../lesson-bar';

const LESSON = 'a1111111-1111-4111-8111-111111111111';
const NOW = '2026-12-18T14:10:00.000Z';
const RUNNING = {
  lesson_id: LESSON,
  started_at: '2026-12-18T14:00:00.000Z',
  ends_at: '2026-12-18T14:45:00.000Z',
  inside: false,
};
const WINDOW = {
  next: {
    ...{ lesson_id: LESSON, starts_at: RUNNING.started_at, ends_at: RUNNING.ends_at },
    ...{ opens_at: '2026-12-18T13:45:00.000Z', closes_at: RUNNING.ends_at, state: 'open' as const },
  },
  server_now: NOW,
};

describe('lessonBarView', () => {
  it('a live room: the banner with the read clock, the call from the window', () => {
    const view = lessonBarView({
      ...{ running: { running: RUNNING, server_now: NOW }, window: WINDOW },
      ...{ runningMs: 5000, windowMs: 0 },
    });
    expect(view.running).toEqual({ lesson: RUNNING, at: { serverNow: NOW, elapsedMs: 5000 } });
    expect(view.call).toMatchObject({ kind: 'enabled', lessonId: LESSON });
  });

  it('no live room, or nothing read yet: no banner; the call waits for its window', () => {
    const none = { running: null, server_now: NOW };
    expect(
      lessonBarView({ running: none, window: WINDOW, runningMs: 0, windowMs: 0 }).running,
    ).toBeNull();
    const loading = lessonBarView({
      ...{ running: undefined, window: undefined, runningMs: 0, windowMs: 0 },
    });
    expect(loading).toEqual({ running: null, call: { kind: 'loading' } });
  });
});

describe('lessonBarView past ends_at', () => {
  const after = (inside: boolean, runningMs: number) =>
    lessonBarView({
      running: { running: { ...RUNNING, inside }, server_now: '2026-12-18T14:44:00.000Z' },
      window: { ...WINDOW, server_now: '2026-12-18T14:44:00.000Z' },
      ...{ runningMs, windowMs: runningMs },
    });

  it('at ends_at the banner still offers the room', () => {
    expect(after(false, 60_000).running).not.toBeNull();
  });

  it('a ms after ends_at, outside: the banner stays as the server lists it; no call', () => {
    const view = after(false, 60_001);
    expect(view.running?.lesson.inside).toBe(false);
    expect(view.call).toEqual({ kind: 'disabled', reason: 'no_lesson' });
  });

  it('after ends_at, inside: the banner stays for the time-up state', () => {
    expect(after(true, 5 * 60_000).running?.lesson.inside).toBe(true);
  });
});

describe('namedRunning', () => {
  it('names each running lesson from the rows; an unlisted student is left out', () => {
    const read = {
      items: [
        { ...RUNNING, student_id: 's1' },
        { ...RUNNING, student_id: 'gone' },
      ],
      server_now: NOW,
    };
    const rows = [{ student_id: 's1', student_name: 'سلمى' }];
    expect(namedRunning(read, rows)).toEqual([{ lesson: read.items[0], name: 'سلمى' }]);
    expect(namedRunning(undefined, rows)).toEqual([]);
  });

  it('keeps a lesson past its end that the server still lists: she may join again', () => {
    const read = {
      items: [{ ...RUNNING, student_id: 's1' }],
      server_now: '2026-12-18T14:46:00.000Z',
    };
    const named = namedRunning(read, [{ student_id: 's1', student_name: 'سلمى' }]);
    expect(named).toEqual([{ lesson: read.items[0], name: 'سلمى' }]);
  });
});
