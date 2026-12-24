import { courseAwaited } from '@ab/client-core';
import { useHolds } from '@ab/mobile-kit';
import { router } from 'expo-router';
import { inTree, useTreeBase } from '@/core/nav/tree-base';
import type { BookCourseButtonProps } from './BookCourseButton.types';


export function useBookCourseButton({ studentId, card }: BookCourseButtonProps) {
  const base = useTreeBase();
  const books = useHolds('booking.write');
  const wizard = inTree(base, { pathname: '/inbox/sales-course', params: { studentId } });
  return { shown: books && courseAwaited(card), open: () => router.push(wizard) };
}
