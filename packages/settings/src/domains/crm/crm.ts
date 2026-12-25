import type { SettingDef } from '../../defs';
import { CRM_ANSWER_SETTINGS } from './crm-answers';

/**
 * docs/77 §5: one switch per CRM section, off until its phase lands and the owner turns it on.
 * Written only by PUT /admin/crm/sections/:section (PATCH /settings never), which refuses
 * Instagram and Messenger while no enabled channel account of theirs exists. Off hides the
 * section and its new routes answer 404; it never deletes data. Public: the apps hide off sections.
 */
const section = (name: string) =>
  ({
    module: 'crm',
    group: 'messaging',
    ownedBy: 'crm_sections',
    form: false,
    patch: false,
    public: true,
    type: 'bool',
    default: false,
    labelKey: `crmSections.rows.${name}.name`,
    hintKey: `crmSections.rows.${name}.desc`,
  }) as const;

export const CRM_SETTINGS = {
  crm_inbox_enabled: section('inbox'),
  crm_contacts_enabled: section('contacts'),
  crm_pipeline_enabled: section('pipeline'),
  crm_broadcasts_enabled: section('broadcasts'),
  crm_automations_enabled: section('automations'),
  crm_ai_enabled: section('ai'),
  crm_dashboard_enabled: section('dashboard'),
  crm_instagram_enabled: section('instagram'),
  crm_messenger_enabled: section('messenger'),
  crm_api_enabled: section('api'),
  ...CRM_ANSWER_SETTINGS,
} as const satisfies Record<string, SettingDef>;
