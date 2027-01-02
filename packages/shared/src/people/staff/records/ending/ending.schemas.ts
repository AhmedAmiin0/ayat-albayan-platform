import { id, localDate } from '@ab/core';
import { z } from 'zod';

/** How somebody's work ended. */
export const STAFF_END_KINDS = ['resigned', 'ended_by_us', 'term_over', 'other'] as const;
export const staffEndKindSchema = z.enum(STAFF_END_KINDS);
export type StaffEndKind = z.infer<typeof staffEndKindSchema>;

/** What may still be open when somebody leaves: a list to walk through, never a lock. */
export const STAFF_OPEN_ITEMS = ['students', 'lessons', 'login', 'papers', 'leave', 'pay'] as const;
export const staffOpenItemSchema = z.enum(STAFF_OPEN_ITEMS);
export type StaffOpenItem = z.infer<typeof staffOpenItemSchema>;

/** GET /hr/staff/:id/ending: an item is absent when nothing is open or the caller may not know. */
export const staffEndingSchema = z.object({
  teacher_id: id().nullable(),
  profile_id: id().nullable(),
  open: z.array(z.object({ item: staffOpenItemSchema, count: z.int().min(1) })),
});
export type StaffEnding = z.infer<typeof staffEndingSchema>;

/** POST /hr/staff/:id/end: 409 changed when `version` is not the last one. */
export const staffEndSchema = z.object({
  ended_on: localDate,
  end_kind: staffEndKindSchema,
  version: z.int(),
});
export type StaffEnd = z.infer<typeof staffEndSchema>;

/** DELETE /hr/staff/:id/end: 409 changed when somebody set another end since. */
export const staffEndUndoQuerySchema = z.object({ version: z.coerce.number().int().min(1) });
