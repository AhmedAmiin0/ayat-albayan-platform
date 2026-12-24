import type { CourseCardView } from '@ab/shared';
import { useHolds } from '@ab/mobile-kit';
import { router } from 'expo-router';
import { inTree, useTreeBase } from '@/core/nav/tree-base';
import type { BookCourseButtonProps } from './BookCourseButton.types';

/** A package whose lessons are not booked yet (R-SCH-06): renewed and paid, no course. */
const awaitsCourse = (card: CourseCardView | undefined): boolean =>
  !!card?.subscriptionId && card.course === null;

export function useBookCourseButton({ studentId, card }: BookCourseButtonProps) {
  const base = useTreeBase();
  const books = useHolds('booking.write');
  const wizard = inTree(base, { pathname: '/inbox/sales-course', params: { studentId } });
  return { shown: books && awaitsCourse(card), open: () => router.push(wizard) };
}
