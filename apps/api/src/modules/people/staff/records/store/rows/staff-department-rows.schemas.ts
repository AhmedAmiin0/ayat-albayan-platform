import { id } from '@ab/core';
import { staffDepartmentSchema, staffDepartmentsSchema } from '@ab/shared';
import { z } from 'zod';

/** One department of staff_departments_read; the people come by id, their names from the view. */
export const staffDepartmentRowSchema = staffDepartmentSchema
  .omit({ leader: true, faces: true })
  .extend({ leader_id: id().nullable(), face_ids: z.array(id()) });
export type StaffDepartmentRow = z.infer<typeof staffDepartmentRowSchema>;

export const staffDepartmentRowsSchema = staffDepartmentsSchema.extend({
  items: z.array(staffDepartmentRowSchema),
});
export type StaffDepartmentRows = z.infer<typeof staffDepartmentRowsSchema>;
