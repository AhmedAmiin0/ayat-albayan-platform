import type { z } from 'zod';
import type { CRM_ANSWER_SETTING_KEYS, crmAnswerProviderSchema } from './crm-answers';
import type { crmSettingKeySchema } from './crm-sections';

export type CrmSettingKey = z.infer<typeof crmSettingKeySchema>;

/** The ten switches as read from the settings store. */
export type CrmSwitches = Readonly<Record<CrmSettingKey, boolean>>;

export type CrmAnswerProvider = z.infer<typeof crmAnswerProviderSchema>;
export type CrmAnswerSettingKey = (typeof CRM_ANSWER_SETTING_KEYS)[number];
