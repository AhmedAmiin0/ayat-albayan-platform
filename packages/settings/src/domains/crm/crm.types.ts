import type { z } from 'zod';
import type { crmSettingKeySchema } from './crm-sections';
import type { crmPipelineSourceSchema } from './pipeline-source';

export type CrmSettingKey = z.infer<typeof crmSettingKeySchema>;

/** The ten switches as read from the settings store. */
export type CrmSwitches = Readonly<Record<CrmSettingKey, boolean>>;

export type CrmPipelineSource = z.infer<typeof crmPipelineSourceSchema>;
