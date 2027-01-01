import type { SettingKey } from '../registry';
import { HR_SWITCH_KEYS, HR_VALUE_KEYS } from '../domains/hr';
import { ATTEND_KEYS, SCHEDULE_KEYS } from '../domains/teaching/schedule-keys';
import { TEACHER_CHAT_KEYS } from '../domains/teaching/teacher-chat';
import { TEACHER_CHAT_SWITCH_KEYS, TEACHER_VALUE_KEYS } from '../domains/teaching/teacher-pages';

// Values page (docs/26b §2): small groups, one per view; kept apart from layout.ts.

/** The editable values-page groups, in list order (76 keys). */
export const VALUE_GROUPS = {
  schedule: SCHEDULE_KEYS,
  attend: ATTEND_KEYS,
  classroom: ['join_opens_before_min', 'join_closes_after_min', 'default_meeting_title', 'meeting_max_minutes',
    'end_for_all_before_min', 'meeting_link_auto', 'meetings_in_app'],
  // The room's sharing switches: a view of their own keeps each group to eight rows.
  room_tools: ['classroom_mushaf_enabled', 'classroom_books_enabled', 'classroom_video_enabled',
    'classroom_phone_board_enabled'],
  classroom_server: ['classroom_server', 'classroom_cloud_hours'],
  reports: ['report_teacher_edit_minutes', 'report_teacher_edit_hours', 'report_form_v2', 'short_link_base',
    'short_link_default_days', 'short_link_purge_days', 'short_link_extra_hosts'],
  accounts: [
    'reporting_currency',
    'renewal_alert_remaining',
    'subscription_expiry_days',
    'flag_future_lessons_when_unpaid',
    'refund_attended_rate_percent',
    'fx_fresh_hours',
  ],
  payouts: ['payout_count_late', 'payout_count_no_show', 'payout_count_trials'],
  uploads: ['upload_max_mb', 'books_max_mb', 'books_max_pages'],
  academy: [
    'academy_whatsapp_e164',
    'academy_timezone',
    'feedback_rate_window_min',
    'academy_contact',
    'recording_consent_notice',
    'family_login_enabled',
    'login_code_ttl_minutes',
    'login_code_max_attempts',
  ],
  messages: ['quick_reply_window_hours', 'reminder_lookahead_hours', 'chat_reopen_template', 'whatsapp_calls_enabled', 'calls_permission_template', 'crm_media_host', 'crm_media_copy_all', 'presence_enabled'],
  sales: ['sales_auto_assign', 'sales_require_assignee', 'renewal_commission_enabled', 'renewal_commission_percent'],
  retention: ['recording_retention_days', 'activity_retention_days'],
  teachers: TEACHER_VALUE_KEYS,
  family: ['family_chat_enabled', 'family_meetings_in_app', 'family_meeting_links_in_app', 'family_payment_instructions'],
  system: ['maintenance_mode', 'app_min_build_staff', 'app_min_build_family', 'classroom_phone_share_enabled'],
} as const satisfies Record<string, readonly SettingKey[]>;
export type ValueGroupId = keyof typeof VALUE_GROUPS;
export const VALUE_GROUP_IDS = Object.keys(VALUE_GROUPS) as ValueGroupId[];

/** First rows of a group with an editor and a route of their own; the common save refuses them. */
const OWN_EDITOR_ROWS: Partial<Record<ValueGroupId, readonly SettingKey[]>> = {
  schedule: ['gender_rule'],
};
export const OWN_EDITOR_KEYS: readonly SettingKey[] = Object.values(OWN_EDITOR_ROWS).flat();

/** The rows of a group as the values page lists them. */
export const valueGroupKeys = (id: ValueGroupId): readonly SettingKey[] => [
  ...(OWN_EDITOR_ROWS[id] ?? []),
  ...VALUE_GROUPS[id],
];

/** Module-owned keys, read-only in the values page; the Google values live in google_settings. */
export const OWNED_VALUE_GROUPS = {
  notifications: [
    'reminder_minutes_before',
    'reminder_24h_enabled',
    'teacher_whatsapp_new_student',
    'teacher_whatsapp_lesson_reminder',
    'follow_up_hours',
    'feedback_mode',
    'follow_up_slots_from_hours',
    'follow_up_slots_to_days',
  ],
  sending: ['messaging_enabled', 'auto_messages_enabled', 'crm_cutover_done', 'comms_source'],
  teacher_chat: [...TEACHER_CHAT_KEYS, ...TEACHER_CHAT_SWITCH_KEYS],
  crm: ['crm_inbox_enabled', 'crm_contacts_enabled', 'crm_pipeline_enabled', 'crm_broadcasts_enabled',
    'crm_automations_enabled', 'crm_ai_enabled', 'crm_dashboard_enabled'],
  crm_connections: ['crm_instagram_enabled', 'crm_messenger_enabled', 'crm_api_enabled'],
} as const satisfies Record<string, readonly SettingKey[]>;

/**
 * Keys shown only on their own page (/admin/settings/hr), in no group of the values page: with the
 * module off nothing new appears there (docs/83-hr.md §1).
 */
export const OWN_PAGE_KEYS: readonly SettingKey[] = [...HR_SWITCH_KEYS, ...HR_VALUE_KEYS];

export type OwnedValueGroupId = keyof typeof OWNED_VALUE_GROUPS | 'google';

/** Every key the values page may write (owned keys never in it). */
export const EDITABLE_VALUE_KEYS: readonly SettingKey[] = Object.values(VALUE_GROUPS).flat();

/** False for module-owned keys and unknown names. */
export const isEditableValueKey = (key: string): key is SettingKey =>
  (EDITABLE_VALUE_KEYS as readonly string[]).includes(key);

/**
 * A typed confirmation (type the number of days) for values that
 * delete data; a plain dialog for booking-wide switches.
 */
export const VALUE_CONFIRM: Partial<Record<SettingKey, 'typed' | 'plain'>> = {
  recording_retention_days: 'typed',
  activity_retention_days: 'typed',
  teachers_always_available: 'plain',
  lesson_attend_ring_enabled: 'plain',
  lesson_call_enabled: 'plain',
  meeting_link_auto: 'plain',
  classroom_server: 'plain',
  classroom_mushaf_enabled: 'plain',
  classroom_books_enabled: 'plain',
  classroom_video_enabled: 'plain',
  classroom_phone_share_enabled: 'plain',
  classroom_phone_board_enabled: 'plain',
  sales_auto_assign: 'plain',
  sales_require_assignee: 'plain',
  whatsapp_calls_enabled: 'plain',
  crm_media_copy_all: 'plain',
  family_login_enabled: 'plain',
  family_chat_enabled: 'plain',
  report_form_v2: 'plain',
  maintenance_mode: 'plain',
  app_min_build_staff: 'plain',
  app_min_build_family: 'plain',
};
