import { z } from 'zod';

/** What a staff file write answers besides the shared codes; texts under `hr.staff.errors`. */
export const STAFF_ERRORS = [
  'changed',
  'person_taken',
  'login_mismatch',
  'own_name_needed',
  'own_name_linked',
  'manager_circle',
  'department_name_taken',
  'until_day_required',
  'end_before_start',
  'contract_overlap',
  'not_empty',
  'staff_not_found',
  'person_not_found',
  'department_not_found',
  'contract_not_found',
] as const;
export const staffErrorSchema = z.enum(STAFF_ERRORS);
export type StaffError = z.infer<typeof staffErrorSchema>;
