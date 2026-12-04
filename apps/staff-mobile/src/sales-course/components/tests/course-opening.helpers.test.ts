import { bookedCourse } from '@/sales-course/testing/fixtures';
import {
  continueStart,
  repeatsPrevious,
} from '@/sales-course/components/course-opening.helpers';

const previous = bookedCourse();

test('continueStart: only on the continue step, with a previous course and a start day', () => {
  expect(continueStart('continue', previous, '2026-12-01')).toEqual({
    previous,
    opensOn: '2026-12-01',
  });
  expect(continueStart('teacher', previous, '2026-12-01')).toBeNull();
  expect(continueStart('continue', null, '2026-12-01')).toBeNull();
  expect(continueStart('continue', previous, null)).toBeNull();
});

test('repeatsPrevious: the course being changed is the one the renewal choice names', () => {
  expect(repeatsPrevious('continue', previous, previous)).toBe(true);
  const other = bookedCourse({ subscriptionId: 'other' });
  expect(repeatsPrevious('continue', previous, other)).toBe(false);
  expect(repeatsPrevious('teacher', previous, previous)).toBe(false);
  expect(repeatsPrevious('continue', undefined, undefined)).toBe(true);
});
