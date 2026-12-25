import { describe, expect, it } from 'vitest';
import {
  openRooms,
  sinceOf,
} from '@/modules/teaching/classroom/engines/agora-list/agora-list.rule';

const at = (hhmm: string): string => `2026-10-30T${hhmm}:00.000Z`;
const join = (room: string, uid: number, hhmm: string) => ({ room, uid, joined_at: at(hhmm) });
const leave = (uid: number, hhmm: string, stay: { room?: string; minutes?: number } = {}) => ({
  ...{ uid, room: stay.room ?? 'r1', left_at: at(hhmm) },
  seconds: (stay.minutes ?? 0) * 60,
});
const agesOf = (...parts: Parameters<typeof openRooms>) =>
  openRooms(...parts).map(({ createdAt }) => createdAt?.toISOString());

describe('openRooms: what ListRooms of LiveKit would say, from the seats and stays', () => {
  it('a room is as old as the first of the people still inside', () => {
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

  it('its age outlives a dropped connection: LiveKit keeps the room for its last leaver', () => {
    const back = [{ room: 'r1', uid: 1, joined_at: at('11:00').replace('00.000', '15.000') }];
    expect(agesOf(back, [leave(1, '11:00', { minutes: 60 })])).toEqual([at('10:00')]);
  });

  it('and is the first join of an unbroken occupation, whoever is left of it', () => {
    const last = [join('r1', 3, '12:00')];
    const before = [leave(1, '11:30', { minutes: 90 }), leave(2, '12:30', { minutes: 75 })];
    expect(agesOf(last, before)).toEqual([at('10:00')]);
  });

  it('a room that stood empty is a new one, and another room’s stays say nothing', () => {
    const joins = [join('r1', 3, '12:00')];
    const emptied = leave(1, '11:59', { minutes: 60 });
    const elsewhere = leave(2, '12:30', { room: 'r2', minutes: 150 });
    expect(agesOf(joins, [emptied, elsewhere])).toEqual([at('12:00')]);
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
