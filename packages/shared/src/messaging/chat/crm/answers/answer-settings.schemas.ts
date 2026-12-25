import {
  CRM_ANSWER_MODEL_MAX,
  CRM_ANSWER_TONE_MAX,
  crmAnswerModeSchema,
  crmAnswerProviderSchema,
  crmAnswerWhenSchema,
} from '@ab/settings';
import { z } from 'zod';

/** PUT /crm/answers/settings; mode «auto» parses and is then refused (answers_auto_not_ready). */
export const crmAnswerSettingsSaveSchema = z.object({
  mode: crmAnswerModeSchema,
  max_per_chat: z.number().int().min(1).max(20),
  when: crmAnswerWhenSchema,
  families: z.boolean(),
  provider: crmAnswerProviderSchema,
  tone: z.string().trim().max(CRM_ANSWER_TONE_MAX),
  /** Empty: the adapter's own constant; else a model id as the provider names it. */
  model: z
    .string()
    .trim()
    .max(CRM_ANSWER_MODEL_MAX)
    .regex(/^(?:claude-[a-z0-9-]+)?$/),
});
export type CrmAnswerSettingsSave = z.infer<typeof crmAnswerSettingsSaveSchema>;

/** Whether the provider key is in the integrations page; the key itself is never returned. */
export const CRM_ANSWER_KEY_STATES = ['saved', 'missing'] as const;

export const crmAnswerSettingsSchema = crmAnswerSettingsSaveSchema.extend({
  key: z.enum(CRM_ANSWER_KEY_STATES),
});
export type CrmAnswerSettings = z.infer<typeof crmAnswerSettingsSchema>;
