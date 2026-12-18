import { describe, expect, it } from 'vitest';
import { courseSubscriptionSchema } from '../../sales/course/sales-course/sales-course.schemas';
import { aCourseSubscription } from './course-subscription.builder';

describe('aCourseSubscription', () => {
  it('builds a valid 8-lesson package of 45 minutes by default', () => {
    expect(courseSubscriptionSchema.parse(aCourseSubscription().build())).toMatchObject({
      package: '8',
      duration: 45,
      lessons_total: 8,
    });
  });

  it('each step changes its own field only', () => {
    const sub = aCourseSubscription()
      .startingOn('2026-10-10')
      .ofPackage('12', 12)
      .ofMinutes(60)
      .usedBefore(2)
      .build();
    expect(courseSubscriptionSchema.parse(sub)).toEqual({
      ...aCourseSubscription().build(),
      starts_on: '2026-10-10',
      package: '12',
      lessons_total: 12,
      duration: 60,
      lessons_used_before: 2,
    });
  });
});
