import type { TeacherPage } from '@ab/settings';
import { useRouterState } from '@tanstack/react-router';
import type { SectionLink } from '@/components/shell/nav/SectionLinks';
import { useTeacherPageOn } from '@/lib/settings/teacher-pages';
import type { TeacherNavItem, TeacherNavPath } from './TeacherNav.types';

const NAV_PAGE: Partial<Record<TeacherNavPath, TeacherPage>> = {
  '/teacher/inbox': 'chats',
  '/teacher/messages': 'messages',
  '/teacher/earnings': 'earnings',
  '/teacher/payouts': 'statements',
  '/teacher/feedback': 'feedback',
};

/** One open chat lives on its own path (/teacher/chats/<ref>), still under the chats item. */
const CURRENT_UNDER: Partial<Record<TeacherNavPath, string>> = {
  '/teacher/inbox': '/teacher/chats/',
};

/** The pages her academy switches open, each marked current when the path sits under it. */
export function useTeacherNav(items: readonly TeacherNavItem[]): SectionLink[] {
  const pageOn = useTeacherPageOn();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const switchedOn = (to: TeacherNavPath): boolean => {
    const page = NAV_PAGE[to];
    return page === undefined || pageOn(page);
  };
  const under = (to: TeacherNavPath): boolean => {
    const prefix = CURRENT_UNDER[to];
    return prefix !== undefined && pathname.startsWith(prefix);
  };
  return items
    .filter((item) => switchedOn(item.to))
    .map((item) => ({ ...item, current: under(item.to) }));
}
