import {
  hrSettingsMutations,
  hrSettingsQuery,
  staffDepartmentsQuery,
  staffPaperKindMutations,
  staffPaperKindsQuery,
  staffRecordMutations,
} from '@ab/client-core';
import { call } from '@ab/web-kit';

/** GET /hr/settings (settings.read): it answers while every part is off. */
export const hrSettings = hrSettingsQuery(call);
export const hrWrites = hrSettingsMutations(call);

/** GET /hr/paper-kinds and /hr/departments: both answer only while the staff file is on. */
export const paperKinds = staffPaperKindsQuery(call);
export const departments = staffDepartmentsQuery(call);

export const kindWrites = staffPaperKindMutations(call);
export const staffWrites = staffRecordMutations(call);
