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
 * the login's when the row is linked. `papers` is null without staff.papers; pay is never here.
 */
export const staffFileSchema = staffJobSchema.extend({
  /** Sent back with a change: 409 changed when somebody else saved first. */
  version: z.int(),
  teacher_id: id().nullable(),
  profile_id: id().nullable(),
  phone_e164: z.string().nullable(),
  manager: staffPersonSchema.nullable(),
  work_kind: workKindSchema.nullable(),
  started_on: localDate.nullable(),
  ended_on: localDate.nullable(),
  end_kind: staffEndKindSchema.nullable(),
  /** Newest first. */
  contracts: z.array(staffContractSchema),
  papers: papersChipSchema.nullable(),
});
export type StaffFile = z.infer<typeof staffFileSchema>;
