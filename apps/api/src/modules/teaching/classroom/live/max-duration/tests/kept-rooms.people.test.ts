import { describe, expect, it } from 'vitest';
import {
  keptRooms,
  linkStudentOf,
  withInside,
} from '@/modules/teaching/classroom/live/max-duration/kept-rooms';
import type {
  EnteredRow,
  RoomLessonRow,
} from '@/modules/teaching/classroom/live/max-duration/kept-rooms.types';
import { L1, L2, NOW, S1 } from './max-duration.fakes';

const ENDS = '2026-10-30T11:50:00.000Z';
const LESSON: RoomLessonRow = { id: L1, ends_at: ENDS, status: 'scheduled', room_ended_at: null };
const person = (over: Partial<EnteredRow>): EnteredRow => ({
  lesson_id: L1,
  role: 'guest',
  user_id: null,
  join_link_id: null,
  left_at: null,
  link: null,
  ...over,
});
const TEACHER = person({ role: 'teacher', user_id: 'p-t' });
/** A link staff sent by WhatsApp: its student is only in sent_for_student_id. */
const SENT = { student_id: null, sent_for_student_id: S1 };

describe('linkStudentOf', () => {
  it('the row’s own student, else the one a staff send named, else none', () => {
    expect(linkStudentOf({ student_id: 's-own', sent_for_student_id: S1 })).toBe('s-own');
    expect(linkStudentOf(SENT)).toBe(S1);
    expect(linkStudentOf({ student_id: null, sent_for_student_id: null })).toBeNull();
    expect(linkStudentOf(null)).toBeNull();
  });
});

describe('withInside: who is inside now and who reached the room before', () => {
  it('a hand-sent link counts as its student: inside, and kept with the teacher', () => {
    const guest = person({ join_link_id: 'jl-1', link: SENT });
    const [room] = withInside([LESSON], [TEACHER, guest]);
    expect(room?.inside).toEqual([
      { role: 'teacher', link: null },
      { role: 'guest', link: { student_id: S1 } },
    ]);
    const win = { opensBeforeMin: 15, closesAfterMin: 120 };
    expect(keptRooms(room ? [room] : [], { now: NOW, win }).size).toBe(1);
  });

  it('someone who left is no longer inside but still reached the room', () => {
    const gone = person({ join_link_id: 'jl-1', link: SENT, left_at: '2026-10-30T11:55:00.000Z' });
    const [room] = withInside([LESSON], [TEACHER, gone]);
    expect(room?.inside).toEqual([{ role: 'teacher', link: null }]);
    expect(room?.entered).toEqual([
      { user_id: 'p-t', join_link_id: null, student_id: null },
      { user_id: null, join_link_id: 'jl-1', student_id: S1 },
    ]);
  });

  it('each lesson keeps its own people', () => {
    const other = person({ lesson_id: L2, role: 'teacher', user_id: 'p-x' });
    const rooms = withInside([LESSON, { ...LESSON, id: L2 }], [TEACHER, other]);
    expect(rooms.map((r) => r.entered.map((p) => p.user_id))).toEqual([['p-t'], ['p-x']]);
  });
});
