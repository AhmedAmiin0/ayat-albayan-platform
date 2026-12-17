import { describe, expect, it, vi } from 'vitest';
import {
  assertStudentWindow,
  assertTeacherWindow,
  studentBack,
} from '@/modules/teaching/classroom/join/join-gate';
import type {
  Inside,
  RoomLesson,
} from '@/modules/teaching/classroom/max-duration/kept-rooms.types';
import type { ModerationRepo } from '@/modules/teaching/classroom/moderation/moderation.repo';

// A connection that dropped after the end may come back while the other side keeps the room.
const ID = '00000000-0000-4000-8000-0000000000c7';
const ENDS = '2026-12-18T10:30:00.000Z';
const LESSON = { id: ID, starts_at: '2026-12-18T10:00:00.000Z', ends_at: ENDS };
const WIN = { opensBeforeMin: 15, closesAfterMin: 120 };
const TEACHER: Inside = { role: 'teacher', link: null };
const S1 = '00000000-0000-4000-8000-0000000000d1';
const STUDENT: Inside = { role: 'guest', link: { student_id: S1 } };
const at = (iso: string) => new Date(iso);
const AFTER = at('2026-12-18T10:40:00Z');

const roomWith = (inside: readonly Inside[]): RoomLesson => ({
  id: ID, ends_at: ENDS, status: 'scheduled', room_ended_at: null, inside,
});
const reader = (inside: readonly Inside[], over: Partial<RoomLesson> = {}) => ({
  roomLessons: vi.fn<ModerationRepo['roomLessons']>(async () => [{ ...roomWith(inside), ...over }]),
});
const gate = (now: Date, rooms = reader([])) => ({ lesson: LESSON, now, win: WIN, rooms });

const outcome = async (p: Promise<void>): Promise<unknown> => {
  try {
    await p;
    return 'entered';
  } catch (e) {
    const err = e as { getStatus: () => number; getResponse: () => object };
    return { status: err.getStatus(), ...err.getResponse() };
  }
};

describe('the teacher after the end', () => {
  it('comes back while a student is inside; the room is read for this lesson only', async () => {
    const rooms = reader([STUDENT]);
    expect(await outcome(assertTeacherWindow(gate(AFTER, rooms)))).toBe('entered');
    expect(rooms.roomLessons).toHaveBeenCalledWith([ID]);
  });

  it('is refused as before with nobody inside, or only the teacher side', async () => {
    const refused = { status: 403, code: 'outside_lesson_window', closes_at: ENDS };
    expect(await outcome(assertTeacherWindow(gate(AFTER)))).toMatchObject(refused);
    const alone = gate(AFTER, reader([TEACHER]));
    expect(await outcome(assertTeacherWindow(alone))).toMatchObject(refused);
  });

  it('is refused after the classroom window close, even with a student inside', async () => {
    const late = gate(at('2026-12-18T12:30:01Z'), reader([STUDENT]));
    expect(await outcome(assertTeacherWindow(late))).toMatchObject({ status: 403 });
  });
});

describe('the student side after the end', () => {
  it('comes back while the teacher is inside, never while only the student side is', async () => {
    expect(await outcome(assertStudentWindow(gate(AFTER, reader([TEACHER]))))).toBe('entered');
    const own = gate(AFTER, reader([STUDENT]));
    expect(await outcome(assertStudentWindow(own))).toMatchObject({ status: 403 });
    expect(await studentBack(gate(AFTER, reader([TEACHER])))).toBe(true);
    expect(await studentBack(own)).toBe(false);
  });

  it('a lesson ended for everyone stays closed', async () => {
    const rooms = reader([TEACHER], { room_ended_at: ENDS });
    expect(await outcome(assertStudentWindow(gate(AFTER, rooms)))).toMatchObject({ status: 403 });
  });
});

describe('before the end nothing changes, and the room is not read', () => {
  it('inside the lesson window both enter; before it, refused with its opening', async () => {
    const rooms = reader([TEACHER, STUDENT]);
    const atEnd = gate(at('2026-12-18T10:30:00Z'), rooms);
    expect(await outcome(assertTeacherWindow(atEnd))).toBe('entered');
    const atOpening = gate(at('2026-12-18T09:45:00Z'), rooms);
    expect(await outcome(assertStudentWindow(atOpening))).toBe('entered');
    const early = await outcome(assertStudentWindow(gate(at('2026-12-18T09:44:59Z'), rooms)));
    expect(early).toMatchObject({ status: 403, opens_at: '2026-12-18T09:45:00.000Z' });
    expect(await studentBack(gate(at('2026-12-18T10:10:00Z'), rooms))).toBe(false);
    expect(rooms.roomLessons).not.toHaveBeenCalled();
  });

  it('a test login on a test lesson still skips the lesson window (docs/56)', async () => {
    const flags = { userIsTest: true, studentIsTest: true };
    const early = { ...gate(at('2026-12-18T08:00:00Z')), flags };
    expect(await outcome(assertTeacherWindow(early))).toBe('entered');
  });
});
