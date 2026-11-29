import {
  bookedCourseSchema,
  type BookedCourse,
  type BookingRequest,
  type CourseSubscription,
} from '@ab/shared';
import { HttpException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { VIEW } from '@/modules/teaching/booking/course-change/course-change.fakes';
import {
  assertPickAhead,
  courseEndOf,
  courseTieOf,
  firstBookableDay,
} from '@/modules/teaching/booking/sales/course/sales-course.picks';

const SUB: CourseSubscription = {
  id: 'sub1',
  package: '8',
  duration: 45,
  lessons_total: 8,
  starts_on: '2026-10-10',
};
const PREVIOUS: BookedCourse = bookedCourseSchema.parse({ ...VIEW.course, endsOn: '2026-10-28' });
const NOW = new Date('2026-10-12T10:00:00Z');
const pick = (startsAt?: string) => ({ startsAt }) as unknown as BookingRequest;

describe('assertPickAhead (R-ASST-01)', () => {
  it('passes a pick after now, the same instant and no pick', () => {
    expect(() => assertPickAhead(pick('2026-10-12T11:00:00Z'), NOW)).not.toThrow();
    expect(() => assertPickAhead(pick('2026-10-12T10:00:00Z'), NOW)).not.toThrow();
    expect(() => assertPickAhead(pick(), NOW)).not.toThrow();
  });

  it('400 date_in_past for a pick already passed', () => {
    expect(() => assertPickAhead(pick('2026-10-12T09:59:00Z'), NOW)).toThrow(HttpException);
  });
});

describe('courseEndOf', () => {
  it('is null without a subscription', () => {
    expect(courseEndOf(pick(), null, NOW)).toBeNull();
  });
});

describe('courseTieOf (R-ASST-04)', () => {
  it('names the package, the subscription and the course it follows', () => {
    expect(courseTieOf(SUB, PREVIOUS)).toEqual({
      package: '8',
      subscriptionId: 'sub1',
      follows: VIEW.course.subscriptionId,
    });
  });

  it('follows nothing without a previous course', () => {
    expect(courseTieOf(SUB, null).follows).toBeNull();
  });
});

describe('firstBookableDay', () => {
  it('is today without a previous course', () => {
    expect(firstBookableDay(null, '2026-10-12')).toBe('2026-10-12');
  });

  it('is the day after a previous course that ends later', () => {
    expect(firstBookableDay(PREVIOUS, '2026-10-12')).toBe('2026-10-29');
  });

  it('is today when the previous course ended before', () => {
    expect(firstBookableDay(PREVIOUS, '2026-11-05')).toBe('2026-11-05');
  });
});
