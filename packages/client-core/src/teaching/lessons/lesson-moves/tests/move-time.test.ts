import { describe, expect, it } from 'vitest';
import { moveFloorDate, moveInput, moveStartsAt, moveValueOf, quarterHours } from '../move-time';

describe('quarterHours', () => {
  it('a whole day in 15-minute steps', () => {
    const all = quarterHours();
    expect([all.length, all[0], all[1], all.at(-1)]).toEqual([96, '00:00', '00:15', '23:45']);
  });

  it('keeps an off-grid current time, in order', () => {
    const all = quarterHours('10:10');
    expect(all).toHaveLength(97);
    expect(all.slice(all.indexOf('10:00'), all.indexOf('10:00') + 3)).toEqual([
      '10:00',
      '10:10',
      '10:15',
    ]);
  });
});

describe('moveValueOf / moveStartsAt', () => {
  it('a stored instant back on the viewer clock, and the wall clock forward to UTC', () => {
    const value = moveValueOf('2026-12-18T14:00:00.000Z', 'Africa/Cairo');
    expect(value).toEqual({ date: '2026-12-18', time: '16:00' });
    expect(moveStartsAt(value, 'Africa/Cairo')).toBe('2026-12-18T14:00:00.000Z');
  });

  it('the same wall clock is another instant in another zone (Riyadh is UTC+3)', () => {
    expect(moveStartsAt({ date: '2026-12-18', time: '16:00' }, 'Asia/Riyadh')).toBe(
      '2026-12-18T13:00:00.000Z',
    );
  });

  it('null until both the day and the time are picked', () => {
    expect(moveStartsAt({ date: '', time: '16:00' }, 'Asia/Riyadh')).toBeNull();
    expect(moveStartsAt({ date: '2026-12-18', time: '' }, 'Asia/Riyadh')).toBeNull();
  });
});

describe('moveFloorDate', () => {
  it('the server day in the viewer zone (late evening UTC is tomorrow in Riyadh)', () => {
    expect(moveFloorDate(new Date('2026-12-17T22:30:00.000Z'), 'Asia/Riyadh')).toBe('2026-12-18');
    expect(moveFloorDate(new Date('2026-12-17T22:30:00.000Z'), 'America/New_York')).toBe(
      '2026-12-17',
    );
  });
});

describe('moveInput', () => {
  const from = '2026-12-20T14:00:00+00:00';
  const form = { lessonId: 'l1', from, tz: 'Africa/Cairo', reason: '  سفر ' };
  it('the picked wall clock as UTC, the reason trimmed', () => {
    expect(moveInput({ ...form, value: { date: '2026-12-20', time: '18:30' } })).toEqual({
      id: 'l1',
      startsAt: '2026-12-20T16:30:00.000Z',
      reason: 'سفر',
    });
  });

  it('nothing to send while the time is the one the lesson has', () => {
    expect(moveInput({ ...form, value: { date: '2026-12-20', time: '16:00' } })).toBeNull();
    expect(moveInput({ ...form, value: { date: '2026-12-21', time: '16:00' } })).not.toBeNull();
  });

  it('nothing to send until both parts are picked', () => {
    expect(moveInput({ ...form, value: { date: '', time: '18:30' } })).toBeNull();
  });
});
