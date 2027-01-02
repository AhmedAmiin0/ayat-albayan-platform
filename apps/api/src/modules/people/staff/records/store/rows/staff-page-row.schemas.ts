import { contractKindSchema, contractPaidBySchema } from '@ab/shared';
import { id } from '@ab/core';
import { z } from 'zod';
import { staffPersonRowSchema } from './staff-person-row.schemas';

/** A row of staff_page; `name_key` is the folded name the page is ordered by. */
export const staffPageRowSchema = staffPersonRowSchema
  .pick({
    ...{ name: true, role: true, teacher_id: true, profile_id: true, job_title: true },
    ...{ department_id: true, department_name: true, leader_id: true, work_kind: true },
    ...{ ended_on: true },
  })
  .extend({
    member_id: id(),
    name_key: z.string(),
    contract_kind: contractKindSchema.nullable(),
    paid_by: contractPaidBySchema.nullable(),
    away_today: z.boolean(),
  });
export type StaffPageRow = z.infer<typeof staffPageRowSchema>;
