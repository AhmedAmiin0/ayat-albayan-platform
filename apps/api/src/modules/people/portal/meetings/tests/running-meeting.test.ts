import { DEFAULT_JOIN_WINDOW } from '@ab/schedule';
import { describe, expect, it } from 'vitest';
import {
  meetingRow,
  scheduledRow,
} from '@/modules/teaching/classroom/internal-meetings/internal-meetings.fakes';
import { maxMinutesOf, runningMeeting } from '@/modules/people/portal/meetings/running-meeting';

const id = (n: number) => `90000000-0000-4000-8000-00000000000${n}`;
const at = (time: string) => new Date(`2026-10-05T${time}:00.000Z`);
const TZ = 'Africa/Cairo';
const pick = (rows: Parameters<typeof runningMeeting>[0], now: Date, tz = TZ) =>
  runningMeeting(rows, { now, tz, win: DEFAULT_JOIN_WINDOW, maxMinutes: 120 });

describe('runningMeeting: which meeting a child’s chat offers', () => {
  it('an instant meeting is open from its creation for the longest a meeting lasts', () => {
    expect(pick([meetingRow({ id: id(1) })], at('09:30'))).toEqual({
      ...{ id: id(1), title: 'اجتماع الإدارة', starts_at: null, planned_end_at: null },
      ...{ opens_at: '2026-10-05T09:00:00.000Z', closes_at: '2026-10-05T11:00:00.000Z' },
    });
    expect(pick([meetingRow()], at('11:00'))?.id).toBeDefined();
    expect(pick([meetingRow()], at('11:01'))).toBeNull();
  });

  it('a scheduled meeting carries its own window, inside it and earlier the same day', () => {
    const window = {
      opens_at: '2026-10-05T11:45:00.000Z',
      closes_at: '2026-10-05T15:00:00.000Z',
    };
    expect(pick([scheduledRow()], at('12:30'))).toMatchObject(window);
    expect(pick([scheduledRow()], at('08:00'))).toMatchObject(window);
    expect(pick([scheduledRow()], at('15:01'))).toBeNull();
  });

  it('«today» is the student’s own day', () => {
    const late = scheduledRow({
      starts_at: '2026-10-05T23:30:00.000Z',
      planned_end_at: '2026-10-06T00:30:00.000Z',
    });
    expect(pick([late], at('20:00'), 'UTC')).not.toBeNull();
    expect(pick([late], at('20:00'), TZ)).toBeNull();
    expect(pick([late], at('22:00'), TZ)).not.toBeNull();
  });

  it.each([
    ['ended', { ends_at: '2026-10-05T12:10:00.000Z' }],
    ['cancelled', { cancelled_at: '2026-10-05T12:10:00.000Z' }],
    ['revoked', { revoked: true }],
  ])('a meeting that was %s is never offered', (_name, over) => {
    expect(pick([scheduledRow(over), meetingRow(over)], at('12:30'))).toBeNull();
    expect(
      pick([scheduledRow({ ...over, ends_at: '2026-10-05T07:00:00.000Z' })], at('08:00')),
    ).toBeNull();
  });

  it('a limit of 0 stops the ending job only: the read keeps the default', () => {
    expect([maxMinutesOf(45), maxMinutesOf(0)]).toEqual([45, 120]);
  });

  it('several: the joinable one that opened last, before any that opens later', () => {
    const early = meetingRow({ id: id(1), created_at: '2026-10-05T11:00:00.000Z' });
    const last = scheduledRow({ id: id(2) });
    const next = scheduledRow({
      ...{ id: id(3), starts_at: '2026-10-05T14:00:00.000Z' },
      planned_end_at: '2026-10-05T15:00:00.000Z',
    });
    expect(pick([next, early, last], at('12:30'))?.id).toBe(id(2));
    expect(pick([next, early], at('12:30'))?.id).toBe(id(1));
  });

  it('none joinable: the next one to open today; nothing at all: null', () => {
    const later = scheduledRow({
      ...{ id: id(3), starts_at: '2026-10-05T14:00:00.000Z' },
      planned_end_at: '2026-10-05T15:00:00.000Z',
    });
    expect(pick([later, scheduledRow({ id: id(2) })], at('08:00'))?.id).toBe(id(2));
    expect(pick([], at('08:00'))).toBeNull();
  });
});
