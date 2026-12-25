import { id, localDate } from '@ab/core';
import { z } from 'zod';
import { papersChipSchema } from '../../papers';
import { staffContractSchema } from '../contracts/contracts.schemas';
import { staffEndKindSchema } from '../ending/ending.schemas';
import { staffJobSchema, staffPersonSchema } from '../staff-person.schemas';

export const WORK_KINDS = ['employee', 'freelancer', 'volunteer'] as const;
export const workKindSchema = z.enum(WORK_KINDS);
export type WorkKind = z.infer<typeof workKindSchema>;

/**
 * GET /hr/staff/:id (docs/design/hr/StaffFile.dc.html). Name, phone and photo are the teacher's or
 * the login's when the row is linked. A key the caller has no right to is absent, never null
 * (docs/81 §4); pay is never here.
 */
export const staffFileSchema = staffJobSchema.extend({
  /** Sent back with a change: 409 changed when somebody else saved first. */
  version: z.int(),
  teacher_id: id().nullable(),
  profile_id: id().nullable(),
  phone_e164: z.string().nullable(),
  /** As in the list: without a manager of their own, the department's leader. */
  manager: staffPersonSchema.nullable(),
  /** The one chosen for this person alone; null: `manager` is the department's, or nobody. */
  manager_id: id().nullable(),
  work_kind: workKindSchema.nullable(),
  /** null: nobody said yet, and the file asks. */
  lives_abroad: z.boolean().nullable(),
  started_on: localDate.nullable(),
  ended_on: localDate.nullable(),
  end_kind: staffEndKindSchema.nullable(),
  /** Newest first; absent without staff.read. */
  contracts: z.array(staffContractSchema).optional(),
  /** Absent without staff.papers. */
  papers: papersChipSchema.optional(),
});
export type StaffFile = z.infer<typeof staffFileSchema>;
