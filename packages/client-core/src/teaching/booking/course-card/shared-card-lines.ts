import type { CourseCardShared, CourseCardView } from '@ab/shared';
import { count, type CountWords, fill } from './course-card-text';

/** ar.json `courseCard`, as far as a card without an own course needs it. */
export interface SharedCardWords {
  shared: string;
  /** Used when no teacher is known. */
  sharedPlain: string;
  noCourse: string;
  noPackage: string;
  unbooked: CountWords;
}

type Course = CourseCardShared['courses'][number];
type SharedCourseLine = Pick<Course, 'days' | 'tz'> & { text: string };

export interface SharedCardLines {
  courses: SharedCourseLine[];
  /** What is still to book; null with an own course, whose lines say it. */
  rest: { text: string; isOpen: boolean } | null;
}

const teacherLine = (words: SharedCardWords, { teacherName }: Course): string =>
  teacherName === null ? words.sharedPlain : fill(words.shared, 'teacher', teacherName);

/** «Not booked yet» only while no lesson of the package has a date. */
function restLine(card: CourseCardView, words: SharedCardWords): SharedCardLines['rest'] {
  if (card.course) return null;
  const toBook = card.shared?.toBook ?? null;
  if (toBook !== null) return { text: count(words.unbooked, toBook), isOpen: toBook > 0 };
  return { text: card.subscriptionId ? words.noCourse : words.noPackage, isOpen: false };
}

/** The courses of other students this one has a place on, and the lessons without a date. */
export function sharedCardLines(card: CourseCardView, words: SharedCardWords): SharedCardLines {
  const courses = card.shared?.courses ?? [];
  return {
    courses: courses.map((c) => ({ days: c.days, tz: c.tz, text: teacherLine(words, c) })),
    rest: restLine(card, words),
  };
}
