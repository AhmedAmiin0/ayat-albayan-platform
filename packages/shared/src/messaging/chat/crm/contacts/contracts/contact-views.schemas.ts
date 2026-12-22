import { conversationChannelSchema } from '@ab/catalog';
import { id } from '@ab/core';
import { z } from 'zod';
import { crmContactStageSchema, crmContactViewSchema } from './contact-row.schemas';

/** The filters a saved view keeps: the list's query without its paging. */
export const crmContactFiltersSchema = z.strictObject({
  view: crmContactViewSchema.default('all'),
  q: z.string().trim().max(100).optional(),
  tag: id().optional(),
  channel: conversationChannelSchema.optional(),
  stage: crmContactStageSchema.optional(),
  owner: id().optional(),
  field: id().optional(),
  value: z.string().trim().min(1).max(500).optional(),
});
export type CrmContactFilters = z.output<typeof crmContactFiltersSchema>;

const viewName = z.string().trim().min(1).max(60);

/** A saved view; private to the person who saved it. */
export const crmSavedViewSchema = z.object({
  id: id(),
  name: z.string(),
  filters: crmContactFiltersSchema,
});
export type CrmSavedView = z.infer<typeof crmSavedViewSchema>;
export const crmSavedViewsSchema = z.object({ items: z.array(crmSavedViewSchema) });
export type CrmSavedViews = z.infer<typeof crmSavedViewsSchema>;

/** POST /crm/contact-views («حفظ العرض الحالي»); 409 view_name_taken. */
export const crmSavedViewCreateSchema = z.object({
  name: viewName,
  filters: crmContactFiltersSchema,
});
export type CrmSavedViewCreate = z.output<typeof crmSavedViewCreateSchema>;
export const crmSavedViewPatchSchema = z.object({ name: viewName });
export type CrmSavedViewPatch = z.infer<typeof crmSavedViewPatchSchema>;
