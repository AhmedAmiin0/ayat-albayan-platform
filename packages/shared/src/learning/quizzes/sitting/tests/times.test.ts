import { describe, expect, it } from 'vitest';
import { acceptedTime, endsAt, minutesLeft, type AttemptClock, type SentTime } from '..';

const at = (time: string): string => `2026-12-24T${time}.000Z`;
const START = at('10:00:00');

describe('endsAt', () => {
  const clock: AttemptClock & { started_at: string } = {
    started_at: START,
    minutes: 20,
    extra_pct: 0,
    closes_at: null,
  };

  it('is the start and the minutes, more for a child with extra time', () => {
    expect(endsAt(clock)).toBe(at('10:20:00'));
    expect(endsAt({ ...clock, extra_pct: 25 })).toBe(at('10:25:00'));
    expect(endsAt({ ...clock, minutes: 15, extra_pct: 50 })).toBe(at('10:22:30'));
  });

  it('is the closing when that comes first, extra time or not', () => {
    expect(endsAt({ ...clock, closes_at: at('10:08:00') })).toBe(at('10:08:00'));
    expect(endsAt({ ...clock, extra_pct: 100, closes_at: at('10:30:00') })).toBe(at('10:30:00'));
    expect(endsAt({ ...clock, closes_at: at('11:00:00') })).toBe(at('10:20:00'));
  });

  it('is the closing without a clock, and nothing without both', () => {
    expect(endsAt({ ...clock, minutes: null, closes_at: at('18:00:00') })).toBe(at('18:00:00'));
    expect(endsAt({ ...clock, minutes: null })).toBeNull();
  });

  it('compares instants, not their text', () => {
    expect(endsAt({ ...clock, closes_at: '2026-12-24T13:08:00+03:00' })).toBe(at('10:08:00'));
  });
});

describe('minutesLeft: told before she starts', () => {
  const clock: AttemptClock & { now: string } = {
    now: START,
    minutes: 20,
    extra_pct: 0,
    closes_at: at('10:08:30'),
  };

  it('tells the whole minutes when less than the full time is left', () => {
    expect(minutesLeft(clock)).toBe(8);
    expect(minutesLeft({ ...clock, extra_pct: 100, closes_at: at('10:30:00') })).toBe(30);
  });

  it('is 0 once it is closed, never less', () => {
    expect(minutesLeft({ ...clock, now: at('10:08:30') })).toBe(0);
    expect(minutesLeft({ ...clock, now: at('10:30:00') })).toBe(0);
  });

  it('says nothing when the full time is left or there is no clock', () => {
    expect(minutesLeft({ ...clock, closes_at: at('10:20:00') })).toBeNull();
    expect(minutesLeft({ ...clock, closes_at: null })).toBeNull();
    expect(minutesLeft({ ...clock, minutes: null })).toBeNull();
  });
});

describe('acceptedTime', () => {
  const sent = {
    made_at: at('10:05:00'),
    now: at('10:05:10'),
    ends_at: at('10:20:00'),
    closed_by: null,
  };

  it('keeps the time the answer was made', () => {
    expect(acceptedTime(sent)).toBe(at('10:05:00'));
    expect(acceptedTime({ ...sent, ends_at: null })).toBe(at('10:05:00'));
  });

  it('cuts a time in the future to a minute from now, the most a device may be ahead', () => {
    expect(acceptedTime({ ...sent, made_at: at('10:06:10') })).toBe(at('10:06:10'));
    expect(acceptedTime({ ...sent, made_at: at('10:09:00') })).toBe(at('10:06:10'));
  });

  it('counts such a time as now for the end: a clock ahead costs her no answer', () => {
    const last = { ...sent, now: at('10:20:30'), made_at: at('10:21:20') };
    expect(acceptedTime(last)).toBe(at('10:21:20'));
  });

  it('gives a minute of grace after the end, no more', () => {
    const late = { ...sent, now: at('10:30:00') };
    expect(acceptedTime({ ...late, made_at: at('10:21:00') })).toBe(at('10:21:00'));
    expect(acceptedTime({ ...late, made_at: at('10:21:01') })).toBeNull();
  });

  it('takes answers made in time for a day after the clock closed it', () => {
    const closed = { ...sent, closed_by: 'clock' } satisfies SentTime;
    expect(acceptedTime({ ...closed, now: at('11:00:00') })).toBe(at('10:05:00'));
    expect(acceptedTime({ ...closed, now: '2026-12-25T10:20:00.000Z' })).toBe(at('10:05:00'));
    expect(acceptedTime({ ...closed, now: '2026-12-25T10:20:01.000Z' })).toBeNull();
  });

  it('takes nothing more once she handed it in herself', () => {
    expect(acceptedTime({ ...sent, closed_by: 'person' })).toBeNull();
  });
});
