import type { CourseSubscription } from '../../sales/course/sales-course/sales-course.schemas';

const BASE: CourseSubscription = {
  id: 'e1000000-0000-4000-8000-000000000001',
  package: '8',
  duration: 45,
  lessons_total: 8,
  lessons_used_before: 0,
  starts_on: '2026-10-01',
};

interface CourseSubscriptionBuilder {
  startingOn: (day: string) => CourseSubscriptionBuilder;
  ofPackage: (size: CourseSubscription['package'], lessons: number) => CourseSubscriptionBuilder;
  ofMinutes: (duration: CourseSubscription['duration']) => CourseSubscriptionBuilder;
  usedBefore: (lessons: number) => CourseSubscriptionBuilder;
  toBook: (lessons: number) => CourseSubscriptionBuilder;
  build: () => CourseSubscription;
}

/** The package a course books: `aCourseSubscription().startingOn('2026-10-10').build()`. */
export function aCourseSubscription(sub: CourseSubscription = BASE): CourseSubscriptionBuilder {
  return {
    startingOn: (day) => aCourseSubscription({ ...sub, starts_on: day }),
    ofPackage: (size, lessons) =>
      aCourseSubscription({ ...sub, package: size, lessons_total: lessons }),
    ofMinutes: (duration) => aCourseSubscription({ ...sub, duration }),
    usedBefore: (lessons) => aCourseSubscription({ ...sub, lessons_used_before: lessons }),
    toBook: (lessons) => aCourseSubscription({ ...sub, lessons_to_book: lessons }),
    build: () => sub,
  };
}
