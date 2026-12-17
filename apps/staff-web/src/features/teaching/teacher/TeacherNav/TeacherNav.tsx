import { SectionLinks } from '@/components/shell/nav/SectionLinks';
import { t } from '@ab/web-kit';
import type { TeacherNavItem, TeacherNavProps } from './TeacherNav.types';
import { useTeacherNav } from './use-teacher-nav';

// The teacher's own pages (R-TCH-03), the same order as the mobile tabs.
export const TEACHER_NAV_ITEMS = [
  {
    to: '/teacher',
    label: t.teacherNav.today,
    icon: 'clock',
    exact: true,
    // Today stays active on any search, for old ?tab= links.
    activeOptions: { exact: true, includeSearch: false },
    permission: 'self.teacher',
  },
  { to: '/teacher/calendar', label: t.teacherNav.calendar, icon: 'calendar', permission: 'self.teacher' },
  { to: '/teacher/availability', label: t.availability.title, icon: 'grid', permission: 'self.teacher' },
  { to: '/teacher/inbox', label: t.teacherNav.chats, icon: 'chat', permission: 'inbox.read' },
  { to: '/teacher/students', label: t.teacherNav.students, icon: 'users', permission: 'self.teacher' },
  { to: '/teacher/messages', label: t.teacherNav.messages, icon: 'send', permission: 'self.teacher' },
  { to: '/teacher/earnings', label: t.teacherNav.payouts, icon: 'wallet', permission: 'self.teacher' },
  { to: '/teacher/payouts', label: t.teacherNav.statements, icon: 'receipt', permission: 'self.teacher' },
  { to: '/teacher/feedback', label: t.teacherNav.feedback, icon: 'star', permission: 'self.teacher' },
] as const satisfies readonly TeacherNavItem[];

/** Shows only pages her role's permissions and the academy switches open (docs/07 §7). */
export function TeacherNav({ can }: TeacherNavProps) {
  const items = useTeacherNav(TEACHER_NAV_ITEMS);
  return <SectionLinks label={t.teacherNav.label} items={items} can={can} />;
}
