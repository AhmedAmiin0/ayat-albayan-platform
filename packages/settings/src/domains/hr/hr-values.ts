import { z } from 'zod';

/** Who approves leave: recorded at once, the direct leader, or the leader and then the office. */
export const HR_LEAVE_APPROVALS = ['direct', 'leader', 'leader_office'] as const;
export const hrLeaveApprovalSchema = z.enum(HR_LEAVE_APPROVALS);

/** The single values of docs/81-hr.md §2, written only by PATCH /hr/settings. */
export const HR_VALUE_KEYS = [
  'hr_leave_approval',
  'hr_pay_two_people',
  'hr_pay_alert_percent',
  'hr_pay_run_day',
  'hr_pay_staff_sees',
  'hr_sales_pay_from',
  'hr_staff_pay_from',
  'hr_papers_backup',
] as const;
export const hrValueKeySchema = z.enum(HR_VALUE_KEYS);
