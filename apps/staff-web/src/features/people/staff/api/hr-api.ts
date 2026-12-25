import {
  hrSettingsMutations,
  hrSettingsQuery,
  staffCandidatesQuery,
  staffDepartmentsQuery,
  staffPageQuery,
  staffPaperKindMutations,
  staffPaperKindsQuery,
  staffRecordMutations,
} from '@ab/client-core';
import type { StaffListQuery } from '@ab/shared';
import { call } from '@ab/web-kit';

/** GET /hr/settings (settings.read): it answers while every part is off. */
export const hrSettings = hrSettingsQuery(call);
export const hrWrites = hrSettingsMutations(call);

/** GET /hr/paper-kinds and /hr/departments: both answer only while the staff file is on. */
export const paperKinds = staffPaperKindsQuery(call);
export const departments = staffDepartmentsQuery(call);

/** GET /hr/staff: one page of the people, by name. */
export const staffPage = (query: StaffListQuery) => staffPageQuery(call, query);
/** Teachers and staff logins that have no file yet (staff.write). */
export const staffCandidates = staffCandidatesQuery(call);

export const kindWrites = staffPaperKindMutations(call);
export const staffWrites = staffRecordMutations(call);
