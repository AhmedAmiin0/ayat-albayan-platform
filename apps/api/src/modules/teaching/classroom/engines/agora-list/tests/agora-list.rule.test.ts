import { describe, expect, it } from 'vitest';
import {
  openRooms,
  sinceOf,
} from '@/modules/teaching/classroom/engines/agora-list/agora-list.rule';

const at = (hhmm: string): string => `2026-10-30T${hhmm}:00.000Z`;
const join = (room: string, uid: number, hhmm: string) => ({ room, uid, joined_at: at(hhmm) });
const leave = (uid: number, hhmm: string) => ({ uid, left_at: at(hhmm) });

describe('openRooms: what ListRooms of LiveKit would say, from the seats and stays', () => {
  it('a room is as old as the oldest of the people still inside', () => {
    const joins = [join('r1', 1, '10:00'), join('r1', 2, '09:00'), join('r2', 3, '11:00')];
    expect(openRooms(joins, [])).toEqual([
      { name: 'r1', createdAt: new Date(at('09:00')) },
      { name: 'r2', createdAt: new Date(at('11:00')) },
    ]);
  });

  it('who left does not count, and a room everyone left is not open', () => {
    const joins = [join('r1', 1, '10:00'), join('r1', 2, '09:00'), join('r2', 3, '11:00')];
    expect(openRooms(joins, [leave(2, '09:30'), leave(3, '11:00')])).toEqual([
      { name: 'r1', createdAt: new Date(at('10:00')) },
    ]);
  });

  it('who came back after a leave is inside again', () => {
    const joins = [join('r1', 1, '10:00')];
    expect(openRooms(joins, [leave(1, '09:59'), leave(1, '09:10')])).toHaveLength(1);
  });

  it('nothing joined, nothing open', () => {
    expect(openRooms([], [leave(1, '09:00')])).toEqual([]);
  });
});

describe('sinceOf', () => {
  it('looks a day back: longer than any lesson, meeting or token', () => {
    expect(sinceOf(new Date(at('12:00')))).toBe('2026-10-29T12:00:00.000Z');
  });
});
