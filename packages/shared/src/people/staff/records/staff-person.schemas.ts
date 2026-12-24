import { userRoleSchema } from '@ab/catalog';
import { id } from '@ab/core';
import { z } from 'zod';

/** A staff row wherever a person is only named; the photo is a short-lived signed URL. */
export const staffPersonSchema = z.object({
  id: id(),
  name: z.string(),
  avatar_url: z.string().nullable(),
});
export type StaffPerson = z.infer<typeof staffPersonSchema>;

export const departmentRefSchema = z.object({ id: id(), name: z.string() });
export type DepartmentRef = z.infer<typeof departmentRefSchema>;

/** Who somebody is at work, as the list, the file and the own page say it. */
export const staffJobSchema = staffPersonSchema.extend({
  /** The linked login's role, or `teacher`; named when `job_title` is empty. */
  role: userRoleSchema.nullable(),
  job_title: z.string().nullable(),
  department: departmentRefSchema.nullable(),
});
export type StaffJob = z.infer<typeof staffJobSchema>;
