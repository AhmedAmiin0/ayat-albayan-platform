import { describe, expect, it } from 'vitest';
import { keptRooms, lessonIdsOf } from '@/modules/teaching/classroom/live/max-duration/kept-rooms';
import type { RoomLesson } from '@/modules/teaching/classroom/live/max-duration/kept-rooms.types';
import type { OwnedRoom } from '@/modules/teaching/classroom/live/max-duration/max-duration.rule';
import { L1, L2, M1, NOW, roomLesson, seat, STUDENT, TEACHER } from './max-duration.fakes';

const WIN = { opensBeforeMin: 15, closesAfterMin: 120 };
const minutesFromNow = (min: number): string =>
  new Date(NOW.getTime() + min * 60_000).toISOString();

const kept = (over: Partial<RoomLesson>, at = { now: NOW, win: WIN }): boolean =>
  keptRooms([roomLesson(L1, over)], at).has(`lesson-${L1}`);

describe('keptRooms: after the end', () => {
  it('keeps the room while the teacher and a student are both inside', () => {
    expect(kept({})).toBe(true);
  });

  it('closes it as before with only the teacher, only the student, or nobody inside', () => {
    expect(kept({ inside: [TEACHER] })).toBe(false);
    expect(kept({ inside: [STUDENT] })).toBe(false);
    expect(kept({ inside: [] })).toBe(false);
  });

  it('counts a guardian as the student side; other staff count as neither side', () => {
    expect(kept({ inside: [TEACHER, seat('guardian')] })).toBe(true);
    const staff = ['assistant', 'admin', 'sales'].map((role) => seat(role));
    expect(kept({ inside: [TEACHER, ...staff] })).toBe(false);
    expect(kept({ inside: [seat('admin'), STUDENT] })).toBe(false);
    expect(kept({ inside: [TEACHER, seat('robot')] })).toBe(false);
  });

  it('a guest by a link of no student is not the student side', () => {
    expect(kept({ inside: [TEACHER, seat('guest')] })).toBe(false);
    expect(kept({ inside: [TEACHER, { role: 'guest', link: { student_id: null } }] })).toBe(false);
  });
});

describe('keptRooms: the hard cap', () => {
  it('keeps the room up to the classroom window close (join_closes_after_min), not after', () => {
    expect(kept({ ends_at: minutesFromNow(-120) })).toBe(true);
    const past = new Date(NOW.getTime() - 120 * 60_000 - 1).toISOString();
    expect(kept({ ends_at: past })).toBe(false);
  });

  it('a window closing at the end (0 minutes) keeps nothing past the end', () => {
    const win = { opensBeforeMin: 15, closesAfterMin: 0 };
    expect(kept({ ends_at: minutesFromNow(-1) }, { now: NOW, win })).toBe(false);
    expect(kept({ ends_at: minutesFromNow(0) }, { now: NOW, win })).toBe(true);
  });
});

describe('keptRooms: before the end and closed lessons', () => {
  it('before the end, both inside keeps the room too; one side alone closes as before', () => {
    expect(kept({ ends_at: minutesFromNow(20) })).toBe(true);
    expect(kept({ ends_at: minutesFromNow(20), inside: [TEACHER] })).toBe(false);
  });

  it('never keeps a lesson ended for everyone, cancelled or moved', () => {
    expect(kept({ room_ended_at: minutesFromNow(-5) })).toBe(false);
    expect(kept({ status: 'cancelled_by_teacher' })).toBe(false);
    expect(kept({ status: 'rescheduled' })).toBe(false);
    expect(kept({ status: 'completed' })).toBe(true);
  });

  it('answers the room names of the kept lessons only', () => {
    const lessons = [roomLesson(L1), roomLesson(L2, { inside: [TEACHER] })];
    expect([...keptRooms(lessons, { now: NOW, win: WIN })]).toEqual([`lesson-${L1}`]);
    expect(keptRooms([], { now: NOW, win: WIN }).size).toBe(0);
  });
});

describe('lessonIdsOf', () => {
  it('answers the lesson ids of the rooms, never a meeting id', () => {
    const at = new Date(0);
    const rooms: OwnedRoom[] = [
      { name: `lesson-${L1}`, createdAt: at, target: { kind: 'lesson', id: L1 } },
      { name: `meeting-${M1}`, createdAt: at, target: { kind: 'meeting', id: M1 } },
    ];
    expect(lessonIdsOf(rooms)).toEqual([L1]);
  });
});
