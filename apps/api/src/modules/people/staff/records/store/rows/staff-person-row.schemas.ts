import { id } from '@ab/core';
import { staffFileSchema } from '@ab/shared';
import { z } from 'zod';

/** A row of the view staff_people: who somebody is, with the ids of department and leader. */
export const staffPersonRowSchema = staffFileSchema
  .pick({
    ...{ id: true, name: true, phone_e164: true, role: true, teacher_id: true, profile_id: true },
    ...{ job_title: true, work_kind: true, lives_abroad: true, started_on: true, ended_on: true },
    ...{ end_kind: true, version: true, manager_id: true },
  })
  .extend({
    department_id: id().nullable(),
    department_name: z.string().nullable(),
    leader_id: id().nullable(),
  });
export type StaffPersonRow = z.infer<typeof staffPersonRowSchema>;

/** A person who is only named; the links are for the photo. */
export const staffNamedRowSchema = staffPersonRowSchema.pick({
  ...{ id: true, name: true, teacher_id: true, profile_id: true },
});
export type StaffNamedRow = z.infer<typeof staffNamedRowSchema>;
