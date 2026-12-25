import { describe, expect, it } from 'vitest';
import {
  studentMayRejoin,
  teacherMayRejoin,
} from '@/modules/teaching/classroom/live/max-duration/kept-rooms';
import type {
  RoomLesson,
  RoomPerson,
} from '@/modules/teaching/classroom/live/max-duration/kept-rooms.types';
import { L1, NOW, roomLesson, S1, seat, STUDENT, TEACHER } from './max-duration.fakes';

const WIN = { opensBeforeMin: 15, closesAfterMin: 120 };
const minutesFromNow = (min: number): string =>
  new Date(NOW.getTime() + min * 60_000).toISOString();
const AT = { now: NOW, win: WIN };
/** The teacher's login and the student's link, each in the room before the drop. */
const ME: RoomPerson = { user_id: 'p-teacher' };
const KID: RoomPerson = { student_id: S1 };

const teacherBack = (over: Partial<RoomLesson>, at = AT): boolean =>
  teacherMayRejoin(roomLesson(L1, { entered: [ME], ...over }), { ...at, who: ME });
const studentBack = (over: Partial<RoomLesson>, at = AT): boolean =>
  studentMayRejoin(roomLesson(L1, { entered: [KID], ...over }), { ...at, who: KID });

describe('teacherMayRejoin: the teacher back after the end', () => {
  it('lets the teacher back while a student is inside: by the student link or a guardian', () => {
    expect(teacherBack({ inside: [STUDENT] })).toBe(true);
    expect(teacherBack({ inside: [seat('guardian')] })).toBe(true);
  });

  it('refuses with nobody inside, only other staff, or a guest link of no student', () => {
    expect(teacherBack({ inside: [] })).toBe(false);
    const staff = ['assistant', 'admin', 'sales'].map((role) => seat(role));
    expect(teacherBack({ inside: staff })).toBe(false);
    expect(teacherBack({ inside: [seat('guest')] })).toBe(false);
    expect(teacherBack({ inside: [{ role: 'guest', link: { student_id: null } }] })).toBe(false);
  });
});

describe('studentMayRejoin: the student side back after the end', () => {
  it('lets the student or a guardian back while the teacher is inside', () => {
    expect(studentBack({ inside: [TEACHER] })).toBe(true);
  });

  it('refuses with nobody inside, only the student side, or only other staff', () => {
    expect(studentBack({ inside: [] })).toBe(false);
    expect(studentBack({ inside: [STUDENT, seat('guardian')] })).toBe(false);
    expect(studentBack({ inside: [seat('assistant'), seat('admin')] })).toBe(false);
  });
});

describe('a rejoin: only someone who reached the room before', () => {
  it('a first join after the end is refused, the other side inside or not', () => {
    expect(teacherBack({ inside: [STUDENT], entered: [] })).toBe(false);
    expect(studentBack({ inside: [TEACHER], entered: [] })).toBe(false);
  });

  it('another login, another link or another student is not the same person', () => {
    expect(teacherBack({ inside: [STUDENT], entered: [{ user_id: 'p-other' }, KID] })).toBe(false);
    const other = [{ student_id: 'another-student' }, { join_link_id: 'jl-9' }, ME];
    expect(studentBack({ inside: [TEACHER], entered: other })).toBe(false);
  });

  it('the same join link, or any link of the same student, counts as that person', () => {
    const link = { join_link_id: 'jl-1', student_id: null };
    const room = roomLesson(L1, { inside: [TEACHER], entered: [link] });
    expect(studentMayRejoin(room, { ...AT, who: { join_link_id: 'jl-1' } })).toBe(true);
    const sent = roomLesson(L1, { inside: [TEACHER], entered: [{ join_link_id: 'jl-2', ...KID }] });
    expect(studentMayRejoin(sent, { ...AT, who: { join_link_id: 'jl-3', ...KID } })).toBe(true);
  });

  it('a person with no ids never matches a joiner with none', () => {
    const blank = { user_id: null, join_link_id: null, student_id: null };
    const room = roomLesson(L1, { inside: [TEACHER], entered: [blank] });
    expect(studentMayRejoin(room, { ...AT, who: blank })).toBe(false);
    expect(studentMayRejoin(room, { ...AT, who: {} })).toBe(false);
  });
});

describe('a rejoin: only between the end and the classroom window close', () => {
  it('up to join_closes_after_min after the end, not a millisecond later', () => {
    expect(teacherBack({ ends_at: minutesFromNow(-120), inside: [STUDENT] })).toBe(true);
    const past = new Date(NOW.getTime() - 120 * 60_000 - 1).toISOString();
    expect(teacherBack({ ends_at: past, inside: [STUDENT] })).toBe(false);
    expect(studentBack({ ends_at: past, inside: [TEACHER] })).toBe(false);
  });

  it('before the end (and at it) it is no rejoin: the lesson window decides as before', () => {
    expect(teacherBack({ ends_at: minutesFromNow(20), inside: [STUDENT] })).toBe(false);
    expect(studentBack({ ends_at: minutesFromNow(0), inside: [TEACHER] })).toBe(false);
  });

  it('never into a lesson ended for everyone, cancelled or moved', () => {
    const ended = { room_ended_at: minutesFromNow(-5) };
    expect(teacherBack({ ...ended, inside: [STUDENT] })).toBe(false);
    expect(studentBack({ ...ended, inside: [TEACHER] })).toBe(false);
    expect(studentBack({ status: 'cancelled_by_teacher', inside: [TEACHER] })).toBe(false);
    expect(teacherBack({ status: 'rescheduled', inside: [STUDENT] })).toBe(false);
  });

  it('a lesson marked held or late after the end is still kept (auto-held at +30 min)', () => {
    expect(studentBack({ status: 'completed', inside: [TEACHER] })).toBe(true);
    expect(teacherBack({ status: 'late', inside: [STUDENT] })).toBe(true);
  });
});
