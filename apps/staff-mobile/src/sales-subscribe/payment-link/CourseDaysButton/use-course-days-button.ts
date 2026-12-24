import { useHolds } from '@ab/mobile-kit';
import { router } from 'expo-router';
import { inTree, useTreeBase } from '@/core/nav/tree-base';
import type { CourseDaysButtonProps } from './CourseDaysButton.types';

export function useCourseDaysButton({ studentId }: CourseDaysButtonProps) {
  const base = useTreeBase();
  // The assistant keeps the picks as a draft until paid; staff who book use their own route.
  const sells = useHolds('self.sales_money');
  const books = useHolds('booking.write');
  const wizard = inTree(base, { pathname: '/inbox/sales-course', params: { studentId } });
  return { shown: sells || books, open: () => router.push(wizard) };
}
