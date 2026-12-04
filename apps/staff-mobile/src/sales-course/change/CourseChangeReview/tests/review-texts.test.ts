import { t, whenText } from '@ab/mobile-kit';
import { changeRequest } from '@/sales-course/change/change-body';
import { reviewTexts } from '@/sales-course/change/CourseChangeReview/review-texts';
import { daysText, requestDays } from '@/sales-course/lib/course-days';
import { bookedCourse } from '@/sales-course/testing/fixtures';

const viewer = { tz: 'Asia/Riyadh', cycle: '24' } as const;
const words = t.booking.courseChange;
const course = bookedCourse();
const body = changeRequest({
  subscriptionId: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
  picks: ['2026-10-04T14:00:00.000Z'],
  tz: course.tz,
  requestId: '12345678-1234-4234-8234-123456789012',
  prefilled: [],
});

test('reviewTexts: before a pick only the current days', () => {
  expect(reviewTexts(course, null, viewer)).toEqual({
    current: words.currentDays.replace('{days}', daysText(course.days, course.tz, viewer)),
    next: undefined,
    first: undefined,
  });
});

test('reviewTexts: a pick adds the new days and the first new lesson', () => {
  expect(body).not.toBeNull();
  const texts = reviewTexts(course, body, viewer);
  const picked = body ? requestDays(body) : [];
  expect(texts.next).toBe(words.newDays.replace('{days}', daysText(picked, course.tz, viewer)));
  expect(texts.first).toBe(
    words.firstNew.replace('{when}', whenText(body?.startsAt ?? '', course.tz, viewer)),
  );
});
