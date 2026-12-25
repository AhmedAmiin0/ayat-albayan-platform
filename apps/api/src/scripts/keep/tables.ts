import type { KeptTables } from './keep.types';

/**
 * The rows that decide what a family or a teacher reads and may do. Rows of people, lessons and
 * money change by themselves all day, so they would hide what a fill changed. `updated_at` and the
 * like are left out: a row saved again with the same words is the same.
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
    ],
  },
  notification_rules: { key: ['key'], read: ['enabled', 'channels', 'timing', 'number_id'] },
  saved_replies: { key: ['id'], read: ['title', 'body', 'position', 'owner_profile_id'] },
  wa_numbers: {
    key: ['id'],
    read: ['label', 'enabled', 'is_default', 'purpose', 'provider', 'fallback_rank'],
  },
  price_lists: { key: ['version'], read: ['data'] },
  stripe_settings: { key: ['id'], read: ['stripe_enabled', 'max_discount_pct'] },
  expense_categories: { key: ['key'], read: ['label_ar', 'label_en', 'active', 'sort'] },
  roles: { key: ['key'], read: ['base_role', 'name_ar', 'name_en'] },
  role_permissions: { key: ['role_id', 'permission'], read: ['permission'] },
} as const satisfies KeptTables;
