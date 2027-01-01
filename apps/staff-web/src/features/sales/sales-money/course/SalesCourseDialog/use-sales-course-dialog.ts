import { courseActionsKey } from '@ab/client-core';
import type { RouteOwner as BookingMode } from '@ab/catalog';
import type { SalesCourseView } from '@ab/shared';
import { useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { adminCourseQuery } from '@/features/teaching/booking';
import { refreshAfterSalesWrite, salesCourseQuery } from '@/features/sales/sales-money/api';
import { courseDraft } from '@/features/sales/sales-money/course/course-draft';
import type { SalesCourseDialogProps, SalesCourseDialogView } from './SalesCourseDialog.types';

const COURSE_READS = { admin: adminCourseQuery, sales: salesCourseQuery };

/** The booking itself refreshed the lessons, students and money; the admin's card is left. */
const REFRESH: Record<BookingMode, (client: QueryClient, studentId: string) => Promise<void>> = {
  admin: (client, studentId) => client.invalidateQueries({ queryKey: courseActionsKey(studentId) }),
  sales: (client) => refreshAfterSalesWrite(client),
};

export function useSalesCourseDialog(props: SalesCourseDialogProps): SalesCourseDialogView {
  const { studentId, onClose, mode = 'sales' } = props;
  const queryClient = useQueryClient();
  const course = useQuery(COURSE_READS[mode](studentId));
  // The first bookable view stays, so a refetch after booking (course_exists) cannot show refusal.
  const [held, setHeld] = useState<SalesCourseView | null>(null);
  if (!held && course.data && courseDraft(course.data)) setHeld(course.data);
  const close = () => {
    void REFRESH[mode](queryClient, studentId);
    onClose();
  };
  return { mode, course, view: held ?? course.data, close };
}
