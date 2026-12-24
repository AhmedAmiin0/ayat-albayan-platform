import type { Conflict } from '@ab/schedule';
import { onlyOutsideHours } from '@/sales-course/components/CourseOutsideHours/outside-hours';

const at = { startsAt: '2026-10-09T06:00:00.000Z', endsAt: '2026-10-09T06:45:00.000Z' };
const hours: Conflict = { kind: 'outside_availability', ...at };

test('only the hours clash: the outside-hours flag would book it', () => {
  expect(onlyOutsideHours([hours, hours])).toBe(true);
});

test('no clash, or any other clash beside it: nothing to waive', () => {
  expect(onlyOutsideHours([])).toBe(false);
  expect(onlyOutsideHours([hours, { kind: 'student_busy', ...at }])).toBe(false);
});
