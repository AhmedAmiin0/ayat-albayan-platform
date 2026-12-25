import {
  hrSettingsMutations,
  hrSettingsQuery,
  paperMutations,
  staffCandidatesQuery,
  staffDepartmentsQuery,
  staffEndingQuery,
  staffFileQuery,
  staffPageQuery,
  staffPaperCalls,
  staffPaperKindMutations,
  staffPaperKindsQuery,
  staffPaperMutations,
  staffPapersQuery,
  staffRecordMutations,
} from '@ab/client-core';
import type { StaffListQuery } from '@ab/shared';
import { call } from '@ab/web-kit';
import { signedUpload } from '@/lib/storage/upload-slot';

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

/** One person: the file, their papers (staff.papers), and what is open when they leave (staff.write). */
export const staffFile = (id: string) => staffFileQuery(call, id);
export const staffPapers = (id: string) => staffPapersQuery(call, id);
export const staffEnding = (id: string) => staffEndingQuery(call, id);

/** What the office does with one person's papers. */
export function paperWritesOf(id: string) {
  const calls = staffPaperCalls(call, id);
  return { ...paperMutations(calls, signedUpload), ...staffPaperMutations(calls) };
}

export const kindWrites = staffPaperKindMutations(call);
export const staffWrites = staffRecordMutations(call);
