import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit';
import { JOUD, lesson, SUHAILA } from '@/features/teaching/schedule/lesson/lesson-fixture';
import {
  formTitle,
  formView,
  hasChange,
  initialFields,
  lacksReason,
  lockNotice,
  sameDayZones,
  storedTime,
  studentNames,
  submitBlocked,
} from '@/features/teaching/schedule/edit-time/EditTimeForm/edit-time-form';

const NOW = new Date('2026-10-03T09:00:00.000Z');
const ready = { changed: true, durationMin: 60, stale: false, locked: false, pending: false };

describe('edit-time form helpers', () => {
  it('titles a correction apart from a move', () => {
    expect(formTitle('correct')).toBe(t.lessons.timeEdit.correctTitle);
    expect(formTitle('move')).toBe(t.lessons.timeEdit.title);
  });

  it('starts from the stored time in the teacher zone, with no reason', () => {
    const l = lesson({ starts_at: '2026-10-04T14:00:00.000Z', minutes: 45 });
    expect(initialFields(l)).toEqual({
      date: '2026-10-04',
      time: '17:00',
      durationMin: 45,
      reason: '',
    });
    expect(storedTime(l)).toEqual({ startsAt: l.starts_at, durationMin: 45 });
  });

  it('lists each zone once with its calendar day, and names students by id', () => {
    const l = lesson({ starts_at: '2026-10-04T22:30:00.000Z', students: [SUHAILA, JOUD] });
    expect(sameDayZones(l)).toEqual([
      { tz: 'Africa/Cairo', date: '2026-10-05' },
      { tz: 'Asia/Riyadh', date: '2026-10-05' },
    ]);
    expect(studentNames(l)).toEqual({ [SUHAILA.id]: SUHAILA.name, [JOUD.id]: JOUD.name });
  });

  it('asks a correction for a reason, never a move', () => {
    expect(lacksReason('correct', '  ')).toBe(true);
    expect(lacksReason('correct', 'سبب')).toBe(false);
    expect(lacksReason('move', '')).toBe(false);
  });

  it('locks only a length change while a payout month is closed', () => {
    const lock = { month: '2026-09', status: 'paid' };
    expect(lockNotice(lock, { start: false, duration: true })).toEqual(expect.any(String));
    expect(lockNotice(lock, { start: true, duration: false })).toBeNull();
    expect(lockNotice(null, { start: false, duration: true })).toBeNull();
    expect(hasChange({ start: false, duration: false })).toBe(false);
    expect(hasChange({ start: true, duration: false })).toBe(true);
  });

  it('blocks the submit for every reason in turn', () => {
    expect(submitBlocked(ready)).toBe(false);
    expect(submitBlocked({ ...ready, changed: false })).toBe(true);
    expect(submitBlocked({ ...ready, durationMin: 40 })).toBe(true);
    expect(submitBlocked({ ...ready, stale: true })).toBe(true);
    expect(submitBlocked({ ...ready, locked: true })).toBe(true);
    expect(submitBlocked({ ...ready, pending: true })).toBe(true);
  });

  it('builds the view of a later move that notifies', () => {
    const l = lesson({ starts_at: '2026-10-04T14:00:00.000Z' });
    const choice = { date: '2026-10-05', time: '18:00', durationMin: 60, tz: 'Africa/Cairo' };
    const view = formView(l, {
      mode: 'move',
      choice,
      change: { start: true, duration: false },
      now: NOW,
    });
    expect(view.next).toEqual({ startsAt: '2026-10-05T15:00:00.000Z', durationMin: 60 });
    expect(view.canNotify).toBe(true);
    expect(view.days).toHaveLength(7);
    expect(view.times).toContain('18:00');
  });
});
