import { describe, expect, it } from 'vitest';
import { lessonWindowCheckFor } from '@/modules/teaching/classroom/join/join-gate';

// docs/72 Part 7 item 3: teacher-student contact only from 15 minutes before the start to the end.
const REAL = { userIsTest: false, studentIsTest: false };
const BOTH_TEST = { userIsTest: true, studentIsTest: true };
const LESSON = { starts_at: '2026-12-18T10:00:00.000Z', ends_at: '2026-12-18T10:30:00.000Z' };
const at = (iso: string) => new Date(iso);
const refusal = (run: () => void): unknown => {
  try {
    run();
    return 'entered';
  } catch (e) {
    const err = e as { getStatus: () => number; getResponse: () => object };
    return { status: err.getStatus(), ...err.getResponse() };
  }
};

describe('lessonWindowCheckFor', () => {
  it('lets a real login in from 15 minutes before the start to the end, edges included', () => {
    const check = lessonWindowCheckFor(REAL);
    for (const t of ['2026-12-18T09:45:00.000Z', '2026-12-18T10:10:00Z', '2026-12-18T10:30:00Z']) {
      expect(refusal(() => check(LESSON, at(t)))).toBe('entered');
    }
  });

  it('refuses 403 outside_lesson_window before it, with the edges to show', () => {
    expect(refusal(() => lessonWindowCheckFor(REAL)(LESSON, at('2026-12-18T09:44:59Z')))).toEqual({
      status: 403,
      code: 'outside_lesson_window',
      message: 'outside_lesson_window',
      opens_at: '2026-12-18T09:45:00.000Z',
      closes_at: '2026-12-18T10:30:00.000Z',
    });
  });

  it('refuses after the end too (no grace after the lesson)', () => {
    const late = refusal(() => lessonWindowCheckFor(REAL)(LESSON, at('2026-12-18T10:30:01Z')));
    expect(late).toMatchObject({ status: 403, code: 'outside_lesson_window' });
  });

  it('opens with a room the staff opened early', () => {
    const opened = { ...LESSON, room_opened_at: '2026-12-18T09:00:00.000Z' };
    expect(refusal(() => lessonWindowCheckFor(REAL)(opened, at('2026-12-18T09:10:00Z')))).toBe(
      'entered',
    );
  });

  it('a test login on a test lesson skips it, never the end for everyone (docs/56)', () => {
    const early = at('2026-12-18T08:00:00Z');
    expect(refusal(() => lessonWindowCheckFor(BOTH_TEST)(LESSON, early))).toBe('entered');
    const ended = { ...LESSON, room_ended_at: '2026-12-18T07:00:00.000Z' };
    expect(refusal(() => lessonWindowCheckFor(BOTH_TEST)(ended, early))).toMatchObject({
      status: 410,
      code: 'lesson_ended',
    });
  });
});
