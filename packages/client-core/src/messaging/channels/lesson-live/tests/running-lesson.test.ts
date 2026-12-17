import { describe, expect, it } from 'vitest';
import { runningByStudent, runningLessonClock } from '../running-lesson';

const LESSON = 'a1111111-1111-4111-8111-111111111111';
const STUDENT = 'b1111111-1111-4111-8111-111111111111';
const RUNNING = {
  lesson_id: LESSON,
  started_at: '2026-12-18T10:00:00.000Z',
  ends_at: '2026-12-18T10:45:00.000Z',
  inside: false,
};
const MIN = 60_000;

describe('runningLessonClock', () => {
  it('elapsed minutes from the server read plus the time shown since', () => {
    const at = { serverNow: '2026-12-18T10:12:30.000Z', elapsedMs: 3 * MIN };
    expect(runningLessonClock(RUNNING, at)).toEqual({
      lessonId: LESSON,
      inside: false,
      elapsedMin: 15,
      endsAt: RUNNING.ends_at,
      over: false,
    });
  });

  it('never negative when the read lags the start (a clock skew)', () => {
    const at = { serverNow: '2026-12-18T09:59:00.000Z', elapsedMs: 0 };
    expect(runningLessonClock(RUNNING, at).elapsedMin).toBe(0);
  });

  it('keeps counting past the planned end while the room is live', () => {
    const at = { serverNow: '2026-12-18T10:50:00.000Z', elapsedMs: 0 };
    expect(runningLessonClock({ ...RUNNING, inside: true }, at)).toMatchObject({
      elapsedMin: 50,
      inside: true,
      over: true,
    });
  });

  it('over only once now passes ends_at: the end instant itself still counts as on time', () => {
    const at = (iso: string) => ({ serverNow: iso, elapsedMs: 0 });
    expect(runningLessonClock(RUNNING, at('2026-12-18T10:45:00.000Z')).over).toBe(false);
    expect(runningLessonClock(RUNNING, at('2026-12-18T10:45:00.001Z')).over).toBe(true);
    const ticked = { serverNow: '2026-12-18T10:44:59.000Z', elapsedMs: 1001 };
    expect(runningLessonClock(RUNNING, ticked).over).toBe(true);
  });
});

describe('runningByStudent', () => {
  it('finds a running lesson by its student; none for the others', () => {
    const map = runningByStudent({
      items: [{ ...RUNNING, student_id: STUDENT }],
      server_now: RUNNING.started_at,
    });
    expect(map.get(STUDENT)?.lesson_id).toBe(LESSON);
    expect(map.has(LESSON)).toBe(false);
  });

  it('nothing while the list is loading', () => {
    expect(runningByStudent(undefined).size).toBe(0);
  });

  it('a lesson past its end the server still lists keeps its pill, inside or not', () => {
    const read = (inside: boolean) => ({
      items: [{ ...RUNNING, inside, student_id: STUDENT }],
      server_now: '2026-12-18T11:00:00.000Z',
    });
    expect(runningByStudent(read(false)).size).toBe(1);
    expect(runningByStudent(read(true)).size).toBe(1);
  });
});
