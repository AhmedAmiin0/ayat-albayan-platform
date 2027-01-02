import type { StaffRow } from '@ab/shared';
import { t } from '@ab/web-kit';

/** What somebody does: their own job title, else the role of their account, else nothing. */
export function jobText({ job_title, role }: Pick<StaffRow, 'job_title' | 'role'>): string {
  const ofRole = role === null ? '' : t.activity.roles[role];
  return job_title ?? ofRole;
}
