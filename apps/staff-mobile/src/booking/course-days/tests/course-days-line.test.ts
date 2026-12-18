import { counted } from '@ab/core';
import { pickUpToProgress } from '@ab/schedule';
import { t } from '@ab/mobile-kit';
import { courseDaysLine } from '@/booking/course-days/course-days-line';

test('nothing picked asks for one up to the plan’s days', () => {
  expect(courseDaysLine(2, 0)).toBe(counted(t.booking.pickUpToNDays, 2));
});

test('fewer days than the plan: the fewer-days note; the plan’s days: none', () => {
  expect(courseDaysLine(2, 1)).toBe(t.booking.fewerDaysNote);
  expect(courseDaysLine(3, 2)).toBe(t.booking.fewerDaysNote);
  expect(courseDaysLine(2, 2)).toBeNull();
  expect(courseDaysLine(1, 1)).toBeNull();
});

test('one more than the plan says which to remove', () => {
  expect(courseDaysLine(2, 3)).toBe(pickUpToProgress(t.booking, 3, 2));
});

test('a custom count (no days a week) has no count to report', () => {
  expect(courseDaysLine(null, 1)).toBeNull();
});
