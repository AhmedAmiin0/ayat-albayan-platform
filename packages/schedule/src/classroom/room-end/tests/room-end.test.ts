import { describe, expect, it } from 'vitest';
import {
  DEFAULT_END_BEFORE_MIN,
  endOpensAt,
  endWindow,
  reopenUntil,
  reopenVerdict,
} from '../room-end';
import { aRoomLesson } from '../testing';

const at = (iso: string) => new Date(iso);

describe('endOpensAt / endWindow: «إنهاء الحلقة للجميع» only near the end', () => {
  it('opens N minutes before ends_at, 10 by default', () => {
    expect(DEFAULT_END_BEFORE_MIN).toBe(10);
    expect(endOpensAt(aRoomLesson().build(), 10)).toBe('2026-10-05T16:35:00.000Z');
    expect(endOpensAt(aRoomLesson().build(), 0)).toBe('2026-10-05T16:45:00.000Z');
  });

  it('is early before that instant and open from it on (the edge counts)', () => {
    const lesson = aRoomLesson().build();
    const early = endWindow(lesson, { now: at('2026-10-05T16:34:59.999Z'), beforeMin: 10 });
    expect(early).toEqual({ open: false, opens_at: '2026-10-05T16:35:00.000Z' });
    expect(endWindow(lesson, { now: at('2026-10-05T16:35:00.000Z'), beforeMin: 10 }).open).toBe(
      true,
    );
    expect(endWindow(lesson, { now: at('2026-10-05T18:00:00.000Z'), beforeMin: 10 }).open).toBe(
      true,
    );
  });

  it('the setting moves the instant: 30 minutes opens at 16:15', () => {
    const w = endWindow(aRoomLesson().build(), { now: at('2026-10-05T16:20:00Z'), beforeMin: 30 });
    expect(w).toEqual({ open: true, opens_at: '2026-10-05T16:15:00.000Z' });
  });
});

describe('reopenVerdict: a room ended for everyone reopens while the lesson time runs', () => {
  it('ok for a held lesson before ends_at', () => {
    expect(reopenVerdict(aRoomLesson().build(), at('2026-10-05T16:10:00Z'))).toBe('ok');
    expect(reopenVerdict(aRoomLesson().build(), at('2026-10-05T15:57:00Z'))).toBe('ok');
  });

  it('over at and after ends_at', () => {
    expect(reopenVerdict(aRoomLesson().build(), at('2026-10-05T16:45:00Z'))).toBe('over');
    expect(reopenVerdict(aRoomLesson().build(), at('2026-10-05T17:00:00Z'))).toBe('over');
  });

  it('closed for a cancelled or moved lesson, whatever the time', () => {
    const now = at('2026-10-05T16:10:00Z');
    expect(reopenVerdict(aRoomLesson().cancelled().build(), now)).toBe('closed');
    expect(reopenVerdict(aRoomLesson().moved().build(), at('2026-10-05T17:00:00Z'))).toBe('closed');
    expect(reopenVerdict(aRoomLesson().moved().build(), now)).toBe('closed');
  });

  it('reopenUntil: ends_at while it may reopen, else null', () => {
    const now = at('2026-10-05T16:10:00Z');
    expect(reopenUntil(aRoomLesson().build(), now)).toBe('2026-10-05T16:45:00.000Z');
    expect(reopenUntil(aRoomLesson().cancelled().build(), now)).toBeNull();
    expect(reopenUntil(aRoomLesson().build(), at('2026-10-05T16:50:00Z'))).toBeNull();
  });
});
