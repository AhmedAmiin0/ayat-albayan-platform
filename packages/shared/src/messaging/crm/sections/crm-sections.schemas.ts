import { crmSectionSchema } from '@ab/settings';
import { z } from 'zod';

/** One row of the communication sections page: its switch, and whether it may be turned on yet. */
export const crmSectionStateSchema = z.object({
  section: crmSectionSchema,
  on: z.boolean(),
  locked: z.boolean(),
});
export type CrmSectionState = z.infer<typeof crmSectionStateSchema>;

/** GET /admin/crm/sections and the PUT's answer: every section, in page order. */
export const crmSectionsViewSchema = z.object({ sections: z.array(crmSectionStateSchema) });
export type CrmSectionsView = z.infer<typeof crmSectionsViewSchema>;

export const crmSectionParamsSchema = z.object({ section: crmSectionSchema });
export const crmSectionSaveSchema = z.object({ on: z.boolean() });
export type CrmSectionSave = z.infer<typeof crmSectionSaveSchema>;

/** One switch flip: the section (path) and its new state (body). */
export const crmSectionToggleSchema = crmSectionParamsSchema.extend(crmSectionSaveSchema.shape);
export type CrmSectionToggle = z.infer<typeof crmSectionToggleSchema>;

/** The PUT's refusals, shown in words by the admin screens. */
export const CRM_SECTION_ERRORS = ['crm_channel_not_connected'] as const;
export const crmSectionErrorSchema = z.enum(CRM_SECTION_ERRORS);
export type CrmSectionError = z.infer<typeof crmSectionErrorSchema>;

/** A gated route of an off section answers 404 with this code (docs/77 §5). */
export const CRM_SECTION_OFF = 'crm_section_off';
