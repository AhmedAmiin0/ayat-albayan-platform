import { describe, expect, it, vi } from 'vitest';
import {
  assertStudentWindow,
  assertTeacherWindow,
  studentBack,
} from '@/modules/teaching/classroom/join/join-gate';
import type {
  Inside,
  RoomLesson,
  RoomPerson,
} from '@/modules/teaching/classroom/live/max-duration/kept-rooms.types';
import {
  roomLesson,
  STUDENT,
  TEACHER,
} from '@/modules/teaching/classroom/live/max-duration/tests/max-duration.fakes';
import type { ModerationRepo } from '@/modules/teaching/classroom/moderation/moderation.repo';

// A connection that dropped after the end may come back while the other side keeps the room.
const ID = '00000000-0000-4000-8000-0000000000c7';
const ENDS = '2026-12-18T10:30:00.000Z';
const LESSON = { id: ID, starts_at: '2026-12-18T10:00:00.000Z', ends_at: ENDS };
const WIN = { opensBeforeMin: 15, closesAfterMin: 120 };
const at = (iso: string) => new Date(iso);
const AFTER = at('2026-12-18T10:40:00Z');
/** The teacher's login and the student's link, both in the room before the drop. */
const ME: RoomPerson = { user_id: 'p-teacher' };
const KID: RoomPerson = { student_id: 'student-1' };

const reader = (inside: readonly Inside[], over: Partial<RoomLesson> = {}) => ({
  roomLessons: vi.fn<ModerationRepo['roomLessons']>(async () => [
    roomLesson(ID, { ends_at: ENDS, inside, entered: [ME, KID], ...over }),
  ]),
});
const gate = (now: Date, rooms = reader([]), who = ME) => ({
  lesson: LESSON,
  now,
  win: WIN,
  rooms,
  who,
});
const kid = (now: Date, rooms = reader([])) => gate(now, rooms, KID);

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
    expect(await outcome(assertStudentWindow(kid(AFTER, reader([TEACHER]))))).toBe('entered');
    const own = kid(AFTER, reader([STUDENT]));
    expect(await outcome(assertStudentWindow(own))).toMatchObject({ status: 403 });
    expect(await studentBack(kid(AFTER, reader([TEACHER])))).toBe(true);
    expect(await studentBack(own)).toBe(false);
  });

  it('a lesson ended for everyone stays closed', async () => {
    const rooms = reader([TEACHER], { room_ended_at: ENDS });
    expect(await outcome(assertStudentWindow(kid(AFTER, rooms)))).toMatchObject({ status: 403 });
  });
});

describe('after the end, never a first join', () => {
  it('someone who never reached the room is refused while the other side keeps it', async () => {
    const fresh = reader([TEACHER, STUDENT], { entered: [] });
    const refused = { status: 403, code: 'outside_lesson_window' };
    expect(await outcome(assertTeacherWindow(gate(AFTER, fresh)))).toMatchObject(refused);
    expect(await outcome(assertStudentWindow(kid(AFTER, fresh)))).toMatchObject(refused);
    expect(await studentBack(kid(AFTER, fresh))).toBe(false);
  });

  it('another login is not the teacher who was inside', async () => {
    const other = gate(AFTER, reader([STUDENT]), { user_id: 'p-someone-else' });
    expect(await outcome(assertTeacherWindow(other))).toMatchObject({ status: 403 });
  });
});

describe('a failed presence read', () => {
  it('studentBack answers no, so the page shows the lesson ended instead of failing', async () => {
    const broken = { roomLessons: vi.fn<ModerationRepo['roomLessons']>(async () => {
      throw new Error('db down');
    }) };
    expect(await studentBack(kid(AFTER, broken))).toBe(false);
    await expect(assertStudentWindow(kid(AFTER, broken))).rejects.toThrow('db down');
  });
});

describe('before the end nothing changes, and the room is not read', () => {
  it('inside the lesson window both enter; before it, refused with its opening', async () => {
    const rooms = reader([TEACHER, STUDENT]);
    const atEnd = gate(at('2026-12-18T10:30:00Z'), rooms);
    expect(await outcome(assertTeacherWindow(atEnd))).toBe('entered');
    const atOpening = kid(at('2026-12-18T09:45:00Z'), rooms);
    expect(await outcome(assertStudentWindow(atOpening))).toBe('entered');
    const early = await outcome(assertStudentWindow(kid(at('2026-12-18T09:44:59Z'), rooms)));
    expect(early).toMatchObject({ status: 403, opens_at: '2026-12-18T09:45:00.000Z' });
    expect(await studentBack(kid(at('2026-12-18T10:10:00Z'), rooms))).toBe(false);
    expect(rooms.roomLessons).not.toHaveBeenCalled();
  });

  it('a test login on a test lesson still skips the lesson window (docs/56)', async () => {
    const flags = { userIsTest: true, studentIsTest: true };
    const early = { ...gate(at('2026-12-18T08:00:00Z')), flags };
    expect(await outcome(assertTeacherWindow(early))).toBe('entered');
  });
});
