import type { StaffError } from '@ab/shared';
import { raisedAs, type PgErrorMap } from '@/common/db/errors';
import { badRequest, conflict, notFound } from '@/common/http/errors';

const refuses = (code: StaffError) => () => conflict(code);
const misses = (code: StaffError) => () => notFound(code);
const wrong = (code: StaffError) => () => badRequest(code);

/** What the database refuses when a person is written (docs/81-hr.md §4, §6). */
export const MEMBER_ERRORS: PgErrorMap = {
  constraints: {
    staff_members_teacher_id_key: refuses('person_taken'),
    staff_members_profile_id_key: refuses('person_taken'),
    staff_members_one_person: refuses('person_taken'),
    staff_members_applicant_id_key: refuses('person_taken'),
    staff_members_manager_check: refuses('manager_circle'),
    staff_members_days_check: wrong('end_before_start'),
    staff_members_department_id_fkey: misses('department_not_found'),
    staff_members_manager_id_fkey: misses('staff_not_found'),
    staff_members_teacher_id_fkey: misses('person_not_found'),
    staff_members_profile_id_fkey: misses('person_not_found'),
    staff_members_applicant_id_fkey: misses('person_not_found'),
  },
  raised: raisedAs(['login_mismatch', 'manager_circle'], conflict),
};

/** A contract, paper or opening, or a person or department they lead, still names the row. */
export const MEMBER_DELETE_ERRORS: PgErrorMap = { codes: { '23503': refuses('not_empty') } };

/** What the database refuses when a contract is written. */
export const CONTRACT_ERRORS: PgErrorMap = {
  constraints: {
    staff_contracts_no_overlap: refuses('contract_overlap'),
    staff_contracts_fixed_check: wrong('until_day_required'),
    staff_contracts_days_check: wrong('end_before_start'),
    staff_contracts_trial_check: wrong('end_before_start'),
    staff_contracts_member_id_fkey: misses('staff_not_found'),
  },
};

/** What the database refuses when a department is written. */
export const DEPARTMENT_ERRORS: PgErrorMap = {
  constraints: {
    staff_departments_name_key: refuses('department_name_taken'),
    staff_departments_leader_id_fkey: misses('staff_not_found'),
  },
  raised: raisedAs(['manager_circle'], conflict),
};
