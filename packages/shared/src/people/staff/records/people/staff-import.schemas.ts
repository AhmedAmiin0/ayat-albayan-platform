import { userRoleSchema } from '@ab/catalog';
import { id } from '@ab/core';
import { z } from 'zod';

const linkShape = { teacher_id: id().nullable(), profile_id: id().nullable() };

/** A file that is tied to no account. */
export const staffFileNameSchema = z.object({ id: id(), name: z.string() });
export type StaffFileName = z.infer<typeof staffFileNameSchema>;

/** A teacher or staff login without a staff row; a teacher with a login is one person. */
export const staffCandidateSchema = z.object({
  ...linkShape,
  name: z.string(),
  avatar_url: z.string().nullable(),
  role: userRoleSchema,
  /** False: a teacher who left or a login that is switched off; never picked beforehand. */
  active: z.boolean(),
  /** The last four digits of the account's number, null when it has none: two may share a name. */
  phone_tail: z
    .string()
    .regex(/^\d{4}$/)
    .nullable()
    .optional(),
  /** A file without an account under the same name: perhaps this person's own. */
  same_name_file: staffFileNameSchema.nullable().optional(),
});
export type StaffCandidate = z.infer<typeof staffCandidateSchema>;

export const staffCandidatesSchema = z.object({ items: z.array(staffCandidateSchema) });
export type StaffCandidates = z.infer<typeof staffCandidatesSchema>;

export const STAFF_IMPORT_MAX = 200;
const importPerson = z
  .object({ teacher_id: id().optional(), profile_id: id().optional() })
  .refine((p) => p.teacher_id !== undefined || p.profile_id !== undefined, {
    message: 'person_needed',
  });

export const staffImportSchema = z.object({
  people: z.array(importPerson).min(1).max(STAFF_IMPORT_MAX),
});
export type StaffImport = z.infer<typeof staffImportSchema>;

/** Why one person was left out; the rest go on. */
export const STAFF_IMPORT_SKIPS = ['already_there', 'not_found', 'login_mismatch'] as const;
export const staffImportSkipSchema = z.enum(STAFF_IMPORT_SKIPS);
export type StaffImportSkip = z.infer<typeof staffImportSkipSchema>;

export const staffImportResultSchema = z.object({
  added: z.array(id()),
  skipped: z.array(z.object({ ...linkShape, reason: staffImportSkipSchema })),
});
export type StaffImportResult = z.infer<typeof staffImportResultSchema>;
