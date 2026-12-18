import { z } from 'zod';
import type { CrmSettingKey, CrmSwitches } from './crm.types';

/** The CRM sections of docs/77 §5, in the order of the communication sections page. */
export const CRM_SECTIONS = [
  'inbox',
  'contacts',
  'pipeline',
  'broadcasts',
  'automations',
  'ai',
  'dashboard',
  'instagram',
  'messenger',
  'api',
] as const;
export const crmSectionSchema = z.enum(CRM_SECTIONS);
export type CrmSection = z.infer<typeof crmSectionSchema>;

export const CRM_SETTING_KEYS = [
  'crm_inbox_enabled',
  'crm_contacts_enabled',
  'crm_pipeline_enabled',
  'crm_broadcasts_enabled',
  'crm_automations_enabled',
  'crm_ai_enabled',
  'crm_dashboard_enabled',
  'crm_instagram_enabled',
  'crm_messenger_enabled',
  'crm_api_enabled',
] as const;
export const crmSettingKeySchema = z.enum(CRM_SETTING_KEYS);

export const CRM_SECTION_KEY = z.record(crmSectionSchema, crmSettingKeySchema).readonly().decode({
  inbox: 'crm_inbox_enabled',
  contacts: 'crm_contacts_enabled',
  pipeline: 'crm_pipeline_enabled',
  broadcasts: 'crm_broadcasts_enabled',
  automations: 'crm_automations_enabled',
  ai: 'crm_ai_enabled',
  dashboard: 'crm_dashboard_enabled',
  instagram: 'crm_instagram_enabled',
  messenger: 'crm_messenger_enabled',
  api: 'crm_api_enabled',
});

/**
 * Whether a section's NEW features are on. A switch gates only what its own phase adds; today's
 * inbox (routes, screens, sending, lists, quick replies) never asks this.
 */
export const crmSectionOn = (values: CrmSwitches, section: CrmSection): boolean =>
  values[CRM_SECTION_KEY[section]];

export const isCrmSettingKey = (key: string): key is CrmSettingKey =>
  crmSettingKeySchema.safeParse(key).success;
