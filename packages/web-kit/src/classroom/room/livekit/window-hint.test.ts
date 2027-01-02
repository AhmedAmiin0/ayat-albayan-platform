import { afterEach, describe, expect, it, vi } from 'vitest';
import * as clockWords from '@ab/web-kit/lib/clock-text';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { joinHint, opensAtText } from './window-hint';

const LESSON = { starts_at: '2026-10-03T16:00:00.000Z', ends_at: '2026-10-03T17:00:00.000Z' };
const at = (iso: string) => new Date(iso);
const H24 = { cycle: '24' } as const;

describe('joinHint', () => {
  it('is closed with «بتفتح الساعة» before the 15-minute window, in Western digits', () => {
    const h = joinHint(LESSON, at('2026-10-03T15:30:00.000Z'), H24);
    expect(h.canJoin).toBe(false);
    expect(h.hint).toBe(
      opensAtText('2026-10-03T15:45:00.000Z', '24', at('2026-10-03T15:30:00.000Z')),
    );
    expect(h.hint).toMatch(/\d{2}:\d{2}/);
    expect(h.hint?.startsWith(t.classroom.opensAt.split('{')[0] as string)).toBe(true);
  });

  it('opens exactly 15 minutes before the start', () => {
    expect(joinHint(LESSON, at('2026-10-03T15:44:59.000Z'), H24).canJoin).toBe(false);
    expect(joinHint(LESSON, at('2026-10-03T15:45:00.000Z'), H24).canJoin).toBe(true);
    expect(joinHint(LESSON, at('2026-10-03T15:45:00.000Z'), H24).hint).toBeNull();
  });

  it('stays open until 2 hours after the end, then says the lesson is over', () => {
    expect(joinHint(LESSON, at('2026-10-03T19:00:00.000Z'), H24).canJoin).toBe(true);
    const late = joinHint(LESSON, at('2026-10-03T19:00:01.000Z'), H24);
    expect(late).toEqual({ canJoin: false, hint: t.classroom.closedHint });
  });

  it('follows the window from the settings (join_opens_before_min / join_closes_after_min)', () => {
    const win = { opensBeforeMin: 30, closesAfterMin: 10 };
    expect(joinHint(LESSON, at('2026-10-03T15:30:00.000Z'), { win, cycle: '24' }).canJoin).toBe(
      true,
    );
    expect(joinHint(LESSON, at('2026-10-03T19:00:00.000Z'), { win, cycle: '24' }).canJoin).toBe(
      false,
    );
  });
});

describe('opensAtText names the day unless it is today where the reader is', () => {
  const OPENS = '2026-10-03T21:30:00.000Z';
  const text = (zone: string, now: string) => {
    vi.spyOn(clockWords, 'viewerZone').mockReturnValue(zone);
    return opensAtText(OPENS, '24', at(now));
  };
  const named = (day: string, time: string) =>
    t.classroom.opensOn.replace('{day}', day).replace('{time}', time);
  afterEach(() => vi.restoreAllMocks());

  it('today: the clock alone', () => {
    const today = t.classroom.opensAt.replace('{time}', '21:30');
    expect(text('UTC', '2026-10-03T00:00:00.000Z')).toBe(today);
  });

  it('tomorrow and next week: the weekday and the date too', () => {
    expect(text('UTC', '2026-10-02T23:59:59.000Z')).toBe(named('السبت 3 أكتوبر', '21:30'));
    expect(text('UTC', '2026-09-26T12:00:00.000Z')).toBe(named('السبت 3 أكتوبر', '21:30'));
  });

  it('the day is the reader’s: past midnight in Riyadh, still today in UTC', () => {
    expect(text('Asia/Riyadh', '2026-10-03T20:00:00.000Z')).toBe(named('الأحد 4 أكتوبر', '00:30'));
  });
});
