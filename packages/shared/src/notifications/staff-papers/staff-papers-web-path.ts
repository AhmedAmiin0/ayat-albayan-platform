import { HOME_BY_ROLE, type UserRole } from '@ab/catalog';
import { isWaitingPaperNotice } from '../../people/staff';

const listPath = (data: unknown): string =>
  isWaitingPaperNotice(data) ? '/admin/staff?papers=waiting' : '/admin/staff';

/** Everybody's papers are read from the staff list; the web has no page of a person's own ones. */
export const staffPapersWebPath = (role: UserRole, data: unknown): string =>
  role === 'admin' ? listPath(data) : HOME_BY_ROLE[role];
