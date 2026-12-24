import type { PhoneCountry } from '@ab/core';
import { id, instant } from '@ab/core';
import { z } from 'zod';
import { crmTagNameSchema } from './contact-tags.schemas';

/** The import's limits (docs/77-crm-contacts-plan «Import»). */
export const CRM_IMPORT_MAX_BYTES = 5 * 1024 * 1024;
export const CRM_IMPORT_MAX_ROWS = 5000;
export const CRM_IMPORT_MAX_COLUMNS = 60;

/** The default country a local number is read in (the wizard's choice). */
export const CRM_IMPORT_COUNTRIES = [
  'SA',
  'EG',
  'AE',
  'QA',
  'KW',
  'OM',
] as const satisfies readonly PhoneCountry[];
export const crmImportCountrySchema = z.enum(CRM_IMPORT_COUNTRIES);
export type CrmImportCountry = z.infer<typeof crmImportCountrySchema>;

/** What one column of the file becomes; «ignore» is not imported. */
export const CRM_IMPORT_TARGETS = [
  'ignore',
  'name',
  'phone',
  'instagram',
  'messenger',
  'tags',
  'note',
  'field',
] as const;
export const crmImportTargetKindSchema = z.enum(CRM_IMPORT_TARGETS);
export type CrmImportTargetKind = z.infer<typeof crmImportTargetKindSchema>;
export const crmImportTargetSchema = z.discriminatedUnion('kind', [
  z.object({ kind: crmImportTargetKindSchema.exclude(['field']) }),
  z.object({ kind: z.literal('field'), field_id: id() }),
]);
export type CrmImportTarget = z.infer<typeof crmImportTargetSchema>;

/** When the number or handle already exists: fill what is missing (default), replace, or skip. */
export const CRM_IMPORT_RULES = ['fill', 'replace', 'skip'] as const;
export const crmImportRuleSchema = z.enum(CRM_IMPORT_RULES);
export type CrmImportRule = z.infer<typeof crmImportRuleSchema>;

/** The owner choice: nobody, one person (inbox.assign is not needed), or by turns among sales. */
export const crmImportOwnerSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('none') }),
  z.object({ kind: z.literal('profile'), profile_id: id() }),
  z.object({ kind: z.literal('auto') }),
]);
export type CrmImportOwner = z.infer<typeof crmImportOwnerSchema>;

/** POST /crm/contact-imports: the file, base64, parsed and checked on the server only. */
export const crmImportUploadSchema = z.object({
  file_name: z
    .string()
    .trim()
    .min(1)
    .max(200)
    .regex(/\.csv$/i),
  data_base64: z
    .string()
    .min(1)
    .max(Math.ceil(CRM_IMPORT_MAX_BYTES / 3) * 4),
});
export type CrmImportUpload = z.infer<typeof crmImportUploadSchema>;

export const crmImportStatusSchema = z.enum([
  'uploaded',
  'previewed',
  'running',
  'finished',
  'failed',
]);
export type CrmImportStatus = z.infer<typeof crmImportStatusSchema>;

/** Step 3's summary, and the run's count report with the same keys. */
export const crmImportSummarySchema = z.object({
  rows: z.number().int().min(0),
  created: z.number().int().min(0),
  existing: z.number().int().min(0),
  skipped: z.number().int().min(0),
  invalid: z.number().int().min(0),
  repeated: z.number().int().min(0),
  /** Rows that end with no chat: their note is not kept and they get no owner (review 2.11). */
  no_phone: z.number().int().min(0).default(0),
});
export type CrmImportSummary = z.infer<typeof crmImportSummarySchema>;

/**
 * The wizard's choices (PUT /crm/contact-imports/:id); nothing is written yet. The tag for
 * everyone is an existing tag's id or a name the run finds or makes, never both.
 */
export const crmImportSettingsSchema = z
  .object({
    mapping: z.array(crmImportTargetSchema).min(1).max(CRM_IMPORT_MAX_COLUMNS),
    rule: crmImportRuleSchema.default('fill'),
    country: crmImportCountrySchema.default('SA'),
    tag_id: id().nullable().default(null),
    tag_name: crmTagNameSchema.nullable().default(null),
    owner: crmImportOwnerSchema.default({ kind: 'none' }),
  })
  .refine((s) => s.tag_id === null || s.tag_name === null, {
    path: ['tag_name'],
    message: 'tag_id_or_tag_name',
  });
export type CrmImportSettings = z.output<typeof crmImportSettingsSchema>;

/** An import as the wizard reads it; `samples` is the first data row, `guesses` the mapping. */
export const crmImportSchema = z.object({
  id: id(),
  file_name: z.string(),
  status: crmImportStatusSchema,
  columns: z.array(z.string()),
  samples: z.array(z.string()),
  guesses: z.array(crmImportTargetSchema),
  row_count: z.number().int().min(0),
  summary: crmImportSummarySchema.nullable(),
  totals: crmImportSummarySchema.nullable(),
  /** The duplicate rule saved with the choices (null before the preview): the report names it. */
  rule: crmImportRuleSchema.nullable().default(null),
  created_at: instant,
  finished_at: instant.nullable(),
});
export type CrmImport = z.infer<typeof crmImportSchema>;

export const crmImportParamsSchema = z.object({ id: id() });
