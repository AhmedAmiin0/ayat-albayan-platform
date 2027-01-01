import type { KeptSecrets, KeptTables } from './keep.types';

/**
 * The rows that decide what a family or a teacher reads and may do, and whether it is sent. Rows of
 * people, lessons and money change by themselves all day, so they would hide what a fill changed.
 * `updated_at`, the health of a number and the like are left out for the same reason.
 */
export const KEPT_TABLES = {
  settings: { key: ['key'], read: ['value', 'is_public'] },
  custom_config: { key: ['key'], read: ['value', 'is_public'] },
  integration_config: { key: ['key'], read: ['value'] },
  translation_overrides: { key: ['key', 'locale'], read: ['value'] },
  message_templates: {
    key: ['key', 'language'],
    read: [
      'body_ar',
      'footer_ar',
      'header_format',
      'buttons',
      'params',
      'display',
      'line',
      'category',
      'meta_name',
      'crm_name',
      'crm_language',
      'number_id',
      'sales_starter',
      'status',
    ],
  },
  message_template_numbers: { key: ['template_key', 'number_id'], read: ['status'] },
  notification_rules: { key: ['key'], read: ['enabled', 'channels', 'timing', 'number_id'] },
  saved_replies: {
    key: ['id'],
    read: [
      'title',
      'body',
      'position',
      'owner_profile_id',
      'attachment_path',
      'attachment_mime',
      'attachment_name',
      'attachment_size',
    ],
  },
  wa_numbers: {
    key: ['id'],
    read: [
      'label',
      'enabled',
      'is_default',
      'purpose',
      'provider',
      'fallback_rank',
      'phone_number_id',
      'waba_id',
      'app_id',
      'meta_app_id',
      'display_phone_e164',
      'channel',
      'page_id',
      'ig_user_id',
      'evolution_mode',
      'evolution_auto_sends',
      'evolution_config',
    ],
  },
  wa_meta_apps: { key: ['id'], read: ['label', 'business_id', 'app_id', 'api_version', 'enabled'] },
  price_lists: { key: ['version'], read: ['data'] },
  stripe_settings: { key: ['id'], read: ['stripe_enabled', 'max_discount_pct'] },
  roles: { key: ['key'], read: ['base_role', 'name_ar', 'name_en'] },
  role_permissions: { key: ['role_id', 'permission'], read: ['permission'] },
} as const satisfies KeptTables;

/** Secrets cannot be read here, so the day each was last saved stands for it. */
export const KEPT_SECRETS = {
  integration_secrets_status: { key: ['key'], read: ['updated_at'] },
  wa_number_secret_status: { key: ['number_id', 'name'], read: ['updated_at'] },
  wa_meta_app_secret_status: { key: ['meta_app_id', 'name'], read: ['updated_at'] },
} as const satisfies KeptSecrets;
