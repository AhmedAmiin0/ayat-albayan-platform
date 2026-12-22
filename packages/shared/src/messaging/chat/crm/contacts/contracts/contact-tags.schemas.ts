import { id } from '@ab/core';
import { z } from 'zod';

/** A tag's colour: one of the six avatar tones (packages/catalog avatarTones, AA both themes). */
export const crmTagColorSchema = z.int().min(0).max(5);

/** A tag's name: 1–60 characters once trimmed (tags.name's check). */
export const crmTagNameSchema = z.string().trim().min(1).max(60);

export const crmTagSchema = z.object({
  id: id(),
  name: z.string(),
  color: crmTagColorSchema,
  archived: z.boolean(),
  contacts: z.number().int().min(0),
});
export type CrmTag = z.infer<typeof crmTagSchema>;
export const crmTagsSchema = z.object({ items: z.array(crmTagSchema) });
export type CrmTags = z.infer<typeof crmTagsSchema>;

/** POST /crm/tags (tags.manage, inline too); 409 tag_name_taken ignoring case and spaces. */
export const crmTagCreateSchema = z.object({
  name: crmTagNameSchema,
  color: crmTagColorSchema.default(0),
});
export type CrmTagCreate = z.output<typeof crmTagCreateSchema>;
/** PATCH /crm/tags/:id: rename, recolour, archive (hides it, keeps every contact's tag). */
export const crmTagPatchSchema = z.object({
  name: crmTagNameSchema.optional(),
  color: crmTagColorSchema.optional(),
  archived: z.boolean().optional(),
});
export type CrmTagPatch = z.infer<typeof crmTagPatchSchema>;

export const CRM_FIELD_KINDS = ['text', 'number', 'date', 'boolean', 'choice'] as const;
export const crmFieldKindSchema = z.enum(CRM_FIELD_KINDS);
export type CrmFieldKind = z.infer<typeof crmFieldKindSchema>;

const choice = z.string().trim().min(1).max(60);

export const crmFieldSchema = z.object({
  id: id(),
  name: z.string(),
  kind: crmFieldKindSchema,
  choices: z.array(z.string()),
  archived: z.boolean(),
  position: z.number().int(),
});
export type CrmField = z.infer<typeof crmFieldSchema>;
export const crmFieldsSchema = z.object({ items: z.array(crmFieldSchema) });
export type CrmFields = z.infer<typeof crmFieldsSchema>;

/** POST /crm/fields (fields.manage); a choice field needs 1–50 distinct choices. */
export const crmFieldCreateSchema = z
  .object({
    name: crmTagNameSchema,
    kind: crmFieldKindSchema,
    choices: z.array(choice).max(50).default([]),
  })
  .refine((f) => (f.kind === 'choice') === f.choices.length > 0, { message: 'choices_kind' })
  .refine((f) => new Set(f.choices).size === f.choices.length, { message: 'choices_repeat' });
export type CrmFieldCreate = z.output<typeof crmFieldCreateSchema>;

/**
 * PATCH /crm/fields/:id: rename, add choices, reorder, archive. The kind never changes. Choices
 * are for a choice field; any other field accepts only an empty list (the same as none).
 */
export const crmFieldPatchSchema = z.object({
  name: crmTagNameSchema.optional(),
  choices: z.array(choice).max(50).optional(),
  position: z.number().int().min(0).max(1000).optional(),
  archived: z.boolean().optional(),
});
export type CrmFieldPatch = z.infer<typeof crmFieldPatchSchema>;

export const crmCatalogParamsSchema = z.object({ id: id() });
