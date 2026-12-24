import { hasAnyValue, id, partialOf } from '@ab/core';
import { z } from 'zod';

/** Who a kind of paper is meant for (docs/design/hr/SetPapers.dc.html). */
export const PAPER_AUDIENCES = ['everyone', 'teachers', 'abroad'] as const;
export const paperAudienceSchema = z.enum(PAPER_AUDIENCES);
export type PaperAudience = z.infer<typeof paperAudienceSchema>;

/** The kinds every academy starts with; one it adds itself has no key. */
export const PAPER_KIND_KEYS = [
  'contract',
  'identity',
  'ijazah',
  'health_certificate',
  'residence',
] as const;
export const paperKindKeySchema = z.enum(PAPER_KIND_KEYS);
export type PaperKindKey = z.infer<typeof paperKindKeySchema>;

const REMIND_MAX = 5;
/** Stored once each, the longest first, whatever order they were typed in. */
const remindDays = z
  .array(z.int().min(0).max(365))
  .max(REMIND_MAX)
  .transform((days) => [...new Set(days)].sort((a, b) => b - a));

const name = z.string().trim().min(1).max(60);

/** The Arabic name stands in wherever nobody typed an English one. */
export const paperKindNamesSchema = z.object({
  name_ar: z.string(),
  name_en: z.string().nullable(),
});
export type PaperKindNames = z.infer<typeof paperKindNamesSchema>;

const fields = {
  name_ar: name,
  name_en: name.nullable(),
  audience: paperAudienceSchema,
  required: z.boolean(),
  /** Months kept after the work ended; null = never proposed for deletion. */
  keep_months: z.int().min(0).max(240).nullable(),
};

/** A kind wherever it is only named; `key` tells the contract kind from the others. */
export const paperKindRefSchema = paperKindNamesSchema.extend({
  id: id(),
  key: paperKindKeySchema.nullable(),
});
export type PaperKindRef = z.infer<typeof paperKindRefSchema>;

/** A kind in use is switched off (`active`), never deleted (docs/81 §2). */
export const staffPaperKindSchema = z.object({
  id: id(),
  key: paperKindKeySchema.nullable(),
  ...fields,
  remind_days: z.array(z.int()),
  position: z.int(),
  active: z.boolean(),
});
export type StaffPaperKind = z.infer<typeof staffPaperKindSchema>;

export const staffPaperKindsSchema = z.object({ items: z.array(staffPaperKindSchema) });
export type StaffPaperKinds = z.infer<typeof staffPaperKindsSchema>;

/** POST /hr/paper-kinds: 409 paper_kind_name_taken (the Arabic name). */
export const staffPaperKindCreateSchema = z.object({ ...fields, remind_days: remindDays });
export type StaffPaperKindCreate = z.input<typeof staffPaperKindCreateSchema>;

/** PATCH /hr/paper-kinds/:id: at least one field. */
export const staffPaperKindPatchSchema = partialOf(staffPaperKindCreateSchema)
  .extend({ position: z.int().min(0).optional(), active: z.boolean().optional() })
  .refine(hasAnyValue, { message: 'empty_update' });
export type StaffPaperKindPatch = z.input<typeof staffPaperKindPatchSchema>;
