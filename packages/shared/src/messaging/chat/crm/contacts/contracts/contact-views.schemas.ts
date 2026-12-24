import { id } from '@ab/core';
import { z } from 'zod';
import { crmContactFilterShape } from './contact-row.schemas';

/** The filters a saved view keeps: the list's query without its paging. */
export const crmContactFiltersSchema = z.strictObject(crmContactFilterShape);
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

/** POST /crm/contact-views (save the current view); 409 view_name_taken. */
export const crmSavedViewCreateSchema = z.object({
  name: viewName,
  filters: crmContactFiltersSchema,
});
export type CrmSavedViewCreate = z.output<typeof crmSavedViewCreateSchema>;
export const crmSavedViewPatchSchema = z.object({ name: viewName });
export type CrmSavedViewPatch = z.infer<typeof crmSavedViewPatchSchema>;
