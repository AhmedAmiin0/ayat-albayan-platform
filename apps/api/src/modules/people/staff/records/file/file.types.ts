import type { staffCreateSchema, staffPatchSchema } from '@ab/shared';
import type { z } from 'zod';
import type { StaffLink, StaffMemberUpdate } from '@/modules/people/staff/records/store';

/** The bodies as the routes parsed them. */
export type StaffCreateBody = z.output<typeof staffCreateSchema>;
export type StaffPatchBody = z.output<typeof staffPatchSchema>;

/** What a change sends, without the version it was made over. */
export type StaffChange = Omit<StaffPatchBody, 'version'>;

export interface PersonChange {
  /** The teacher or login the row names from now on; null when no link is written. */
  link: StaffLink | null;
  /** The columns that say who the person is, as far as they change. */
  fields: StaffMemberUpdate;
}
