import { describe, expect, it } from 'vitest';
import {
  studentMayRejoin,
  teacherMayRejoin,
} from '@/modules/teaching/classroom/max-duration/kept-rooms';
import type { RoomLesson } from '@/modules/teaching/classroom/max-duration/kept-rooms.types';
import { L1, NOW, roomLesson, seat, STUDENT, TEACHER } from './max-duration.fakes';

const WIN = { opensBeforeMin: 15, closesAfterMin: 120 };
const minutesFromNow = (min: number): string =>
  new Date(NOW.getTime() + min * 60_000).toISOString();
const AT = { now: NOW, win: WIN };

const teacherBack = (over: Partial<RoomLesson>, at = AT): boolean =>
  teacherMayRejoin(roomLesson(L1, over), at);
const studentBack = (over: Partial<RoomLesson>, at = AT): boolean =>
  studentMayRejoin(roomLesson(L1, over), at);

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
});
