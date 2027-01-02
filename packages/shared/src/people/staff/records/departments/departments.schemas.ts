import { hasAnyValue, id } from '@ab/core';
import { z } from 'zod';
import { staffPersonSchema } from '../staff-person.schemas';

const name = z.string().trim().min(1).max(60);

/** The avatars a department's row shows; `people` is the whole number. */
export const DEPARTMENT_FACES_MAX = 6;

/** A row of docs/design/hr/SetDepartments.dc.html; one in use is switched off, never deleted. */
export const staffDepartmentSchema = z.object({
  id: id(),
  name: z.string(),
  leader: staffPersonSchema.nullable(),
  position: z.int(),
  active: z.boolean(),
  /** Who still works in it. */
  people: z.int().min(0),
  faces: z.array(staffPersonSchema).max(DEPARTMENT_FACES_MAX),
});
export type StaffDepartment = z.infer<typeof staffDepartmentSchema>;

export const staffDepartmentsSchema = z.object({
  items: z.array(staffDepartmentSchema),
  /** The people still working who have no department. */
  without: z.int().min(0),
});
export type StaffDepartments = z.infer<typeof staffDepartmentsSchema>;

/** POST /hr/departments: 409 department_name_taken (case and spaces do not tell them apart). */
export const staffDepartmentCreateSchema = z.object({ name, leader_id: id().nullish() });
export type StaffDepartmentCreate = z.infer<typeof staffDepartmentCreateSchema>;

export const staffDepartmentPatchSchema = z
  .object({
    name: name.optional(),
    leader_id: id().nullable().optional(),
    position: z.int().min(0).optional(),
    active: z.boolean().optional(),
  })
  .refine(hasAnyValue, { message: 'empty_update' });
export type StaffDepartmentPatch = z.infer<typeof staffDepartmentPatchSchema>;
