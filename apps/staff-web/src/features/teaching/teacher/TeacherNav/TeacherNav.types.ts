import type { Permission } from '@ab/catalog';
import type { SectionLink } from '@/components/shell/nav/SectionLinks';

export interface TeacherNavProps {
  can?: (permission: Permission) => boolean;
}

export interface TeacherNavItem extends SectionLink {
  to: TeacherNavPath;
}

export type TeacherNavPath =
  | '/teacher'
  | '/teacher/calendar'
  | '/teacher/availability'
  | '/teacher/inbox'
  | '/teacher/students'
  | '/teacher/messages'
  | '/teacher/earnings'
  | '/teacher/payouts'
  | '/teacher/feedback';
