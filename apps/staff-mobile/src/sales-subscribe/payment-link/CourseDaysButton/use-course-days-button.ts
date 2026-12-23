import { useHolds } from '@ab/mobile-kit';
import { router } from 'expo-router';
import { inTree, useTreeBase } from '@/core/nav/tree-base';
import type { CourseDaysButtonProps } from './CourseDaysButton.types';

export function useCourseDaysButton({ studentId }: CourseDaysButtonProps) {
  const base = useTreeBase();
  // The wizard's routes answer assistants only.
  const shown = useHolds('self.sales_money');
  const wizard = inTree(base, { pathname: '/inbox/sales-course', params: { studentId } });
  return { shown, open: () => router.push(wizard) };
}
