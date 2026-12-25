import type { Permission } from '@ab/catalog';
import type { StaffEnding, StaffOpenItem } from '@ab/shared';
import { t } from '@ab/web-kit';
import { linkOptions } from '@tanstack/react-router';
import type { MouseEvent } from 'react';

/** A link opened in a new tab or window leaves this one as it is. */
export function leaving(event: MouseEvent, onLeave: (() => void) | undefined): void {
  if (event.ctrlKey || event.metaKey || event.shiftKey) return;
  onLeave?.();
}

const NAMES = t.hr.staff.openItems;

/** Whose items these are. */
interface Whose {
  staffId: string;
  teacherId: string | null;
}

const teacherPage = ({ teacherId }: Whose, tab: 'students' | 'timeoff') =>
  teacherId === null
    ? null
    : linkOptions({ to: '/admin/teachers/$teacherId', params: { teacherId }, search: { tab } });

function lessonsOf({ teacherId }: Whose) {
  if (teacherId === null) return null;
  const teachers: string[] = [teacherId];
  return linkOptions({ to: '/admin/schedule', search: { teachers } });
}

const papersOf = ({ staffId }: Whose) =>
  linkOptions({ to: '/admin/staff/$staffId', params: { staffId }, search: { tab: 'papers' } });

type Target = ReturnType<
  | typeof teacherPage
  | typeof lessonsOf
  | typeof papersOf
  | (() => { to: '/admin/users' | '/admin/payouts' })
>;

/** Where each item is settled, and the right its page asks for (admin-access.ts). */
const PLACES: Readonly<
  Record<StaffOpenItem, { right: Permission; target: (whose: Whose) => Target }>
> = {
  students: { right: 'teachers.read', target: (whose) => teacherPage(whose, 'students') },
  lessons: { right: 'lessons.read', target: lessonsOf },
  login: { right: 'users.read', target: () => ({ to: '/admin/users' }) },
  papers: { right: 'staff.papers', target: papersOf },
  leave: { right: 'teachers.read', target: (whose) => teacherPage(whose, 'timeoff') },
  pay: { right: 'payouts.read', target: () => ({ to: '/admin/payouts' }) },
};

/** Each open item with the way to it, or null when this caller may not open that page. */
export const openLines = (
  { open, teacher_id }: StaffEnding,
  { staffId, can }: { staffId: string; can: (key: Permission) => boolean },
) =>
  open.map(({ item, count }) => {
    const { right, target } = PLACES[item];
    const link = can(right) ? target({ staffId, teacherId: teacher_id }) : null;
    return { item, name: NAMES[item], count, link };
  });
