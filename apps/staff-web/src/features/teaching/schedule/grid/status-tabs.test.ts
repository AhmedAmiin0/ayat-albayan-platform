import type { LessonStatus } from '@ab/catalog';
import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit';
import { emptyTitle, scheduleTabs } from './status-tabs';

const s = t.sales.academySchedule;
const DAY: { status: LessonStatus }[] = [
  { status: 'scheduled' },
  { status: 'confirmed' },
  { status: 'cancelled_by_teacher' },
  { status: 'cancelled_by_admin' },
  { status: 'completed' },
];

describe('scheduleTabs (the compact day status tabs)', () => {
  it('counts every tab from the whole day; held lessons count under all only', () => {
    expect(scheduleTabs(DAY, true)).toEqual([
      { value: 'all', label: s.status.all, count: 5 },
      { value: 'scheduled', label: s.status.scheduled, count: 1 },
      { value: 'confirmed', label: s.status.confirmed, count: 1 },
      { value: 'cancelled', label: s.status.cancelled, count: 2 },
    ]);
  });

  it('shows no counts while the day loads', () => {
    expect(scheduleTabs(undefined, true).map((tab) => tab.count)).toEqual([
      undefined,
      undefined,
      undefined,
      undefined,
    ]);
  });

  it('names the pending tab «upcoming» while no confirmation is required', () => {
    expect(scheduleTabs(DAY, false)[1]?.label).toBe(t.lessons.noConfirm.scheduledShort);
  });
});

describe('emptyTitle', () => {
  it('an empty day says so, for the one picked teacher when there is one', () => {
    expect(emptyTitle({ day: [], shown: 0, oneTeacher: false })).toBe(s.empty);
    expect(emptyTitle({ day: [], shown: 0, oneTeacher: true })).toBe(s.emptyTeacher);
  });

  it('an empty tab on a busy day names the status, and a board to show has no line', () => {
    expect(emptyTitle({ day: DAY, shown: 0, oneTeacher: false })).toBe(s.status.empty);
    expect(emptyTitle({ day: DAY, shown: 2, oneTeacher: true })).toBeNull();
  });

  it('a day still loading has no empty-day line', () => {
    expect(emptyTitle({ day: undefined, shown: 0, oneTeacher: false })).toBe(s.status.empty);
  });
});
