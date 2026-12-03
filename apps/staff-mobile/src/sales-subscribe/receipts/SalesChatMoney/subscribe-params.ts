import type { SalesFamilyView } from '@ab/shared';

type Student = SalesFamilyView['students'][number];

/** The subscribe route's params: renew when a package is due, the student when only one is. */
export function subscribeParams(phone: string, students: readonly Student[], tz?: string | null) {
  const due = students.filter((s) => s.renew_due);
  const only = due.length === 1 ? due[0] : undefined;
  return {
    phone,
    ...(due.length > 0 ? { renew: '1' } : {}),
    ...(only ? { studentId: only.id } : {}),
    ...(tz ? { tz } : {}),
  };
}
