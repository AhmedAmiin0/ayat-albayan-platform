import { HOME_BY_ROLE, type UserRole } from '@ab/catalog';

/** Everybody's papers are read from the staff list; the web has no page of a person's own ones. */
export const staffPapersWebPath = (role: UserRole): string =>
  role === 'admin' ? '/admin/staff' : HOME_BY_ROLE[role];
