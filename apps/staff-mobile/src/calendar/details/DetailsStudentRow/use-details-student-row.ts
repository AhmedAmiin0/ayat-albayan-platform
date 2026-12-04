import { useNow } from '@ab/mobile-kit';
import { pushInTab } from '@/core/nav/back-within';
import { useStudentHref, useTreeBase } from '@/core/nav/tree-base';
import { reportHref, reportState, studentHref } from '@/calendar/details/details-text';
import type { DetailsStudentRowProps } from './DetailsStudentRow.types';

export function useDetailsStudentRow(props: DetailsStudentRowProps) {
  const { lesson, student, role, onLeave, here = false } = props;
  const now = useNow();
  const base = useTreeBase();
  const inStack = useStudentHref();
  const go = (to: string) => {
    onLeave();
    pushInTab(inStack(to));
  };
  const admin = role === 'admin';
  return {
    go,
    admin,
    href: here ? null : studentHref(role, student, base),
    // The unpaid flag is the admin's (no teacher screen shows it today).
    unpaid: admin && student.unpaid === true,
    report: role === 'sales' ? null : reportState(lesson, student, now),
    toReport: admin ? reportHref(role, lesson, student) : null,
  };
}
