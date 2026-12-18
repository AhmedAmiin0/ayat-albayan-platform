import { describe, expect, it } from 'vitest';
import {
  pageRange,
  roomOpen,
} from '@/modules/teaching/student-recordings/lesson-books/room/room.rules';

const WIN = { opensBeforeMin: 15, closesAfterMin: 120 };
const lesson = (over: object = {}) => ({
  starts_at: '2026-12-20T09:00:00Z',
  ends_at: '2026-12-20T09:30:00Z',
  status: 'scheduled',
  room_opened_at: null,
  room_ended_at: null,
  ...over,
});
const at = (iso: string) => new Date(iso);

describe('roomOpen: the classroom join window, server time', () => {
  it('open from 15 minutes before to join_closes_after_min after the end', () => {
    expect(roomOpen({ lesson: lesson(), now: at('2026-12-20T08:45:00Z'), win: WIN })).toBe(true);
    expect(roomOpen({ lesson: lesson(), now: at('2026-12-20T11:30:00Z'), win: WIN })).toBe(true);
  });

  it('closed before, after, once ended for everyone, or for a cancelled lesson', () => {
    expect(roomOpen({ lesson: lesson(), now: at('2026-12-20T08:44:00Z'), win: WIN })).toBe(false);
    expect(roomOpen({ lesson: lesson(), now: at('2026-12-20T11:31:00Z'), win: WIN })).toBe(false);
    const ended = lesson({ room_ended_at: '2026-12-20T09:20:00Z' });
    expect(roomOpen({ lesson: ended, now: at('2026-12-20T09:25:00Z'), win: WIN })).toBe(false);
    const cancelled = lesson({ status: 'cancelled_by_teacher' });
    expect(roomOpen({ lesson: cancelled, now: at('2026-12-20T09:10:00Z'), win: WIN })).toBe(false);
  });
});

describe('pageRange: the pages asked, cut at the last page', () => {
  it('cuts at the page count', () => {
    expect(pageRange({ from: 2, to: 6 }, 4)).toEqual([2, 3, 4]);
    expect(pageRange({ from: 1, to: 1 }, 4)).toEqual([1]);
  });

  it('a range past the last page is null', () => {
    expect(pageRange({ from: 5, to: 6 }, 4)).toBeNull();
  });
});
