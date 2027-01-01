import { z } from 'zod';
import { camelKey } from './camel';

/** The module page / route that writes a key owned outside the generic settings write path (docs/26 §2f, §5). */
export const SETTING_OWNERS = [
  'messages_gate',
  'communications',
  'google_sync',
  'notifications',
  'teacher_chat',
  'crm_sections',
  'hr_settings',
  'gender_rule',
] as const;
export const settingOwnerSchema = z.enum(SETTING_OWNERS);
export type SettingOwner = z.infer<typeof settingOwnerSchema>;

/**
 * Keys owned elsewhere, decided IN CODE (never by a DB column, docs/26 §9 #6). PATCH /settings never
 * writes them: they come back in `moved`. messaging_enabled / auto_messages_enabled / crm_cutover_done
 * → PUT /messages/gate/*; comms_source → POST /admin/communications/source; Google → PUT /admin/google/settings;
 * the 8 notification keys (RULE_SETTING_KEYS, docs/23 phase 4) → PATCH /admin/notifications/:key;
 * the teacher chat mode, number and the two chat switches → PUT /admin/teacher-chat
 * (docs/71 Part 2); the ten CRM section switches → PUT /admin/crm/sections/:section
 * (docs/77 §5); gender_rule → PUT /settings/gender-rule; the HR switches and values → PUT
 * /hr/settings/parts/:part and PATCH /hr/settings (docs/83-hr.md §1, §2).
 */
export const OWNED_SETTING_KEYS = {
  messaging_enabled: 'messages_gate',
  auto_messages_enabled: 'messages_gate',
  crm_cutover_done: 'messages_gate',
  comms_source: 'communications',
  // GOOGLE_SETTING_KEYS, written out (src/settings may not import src/google; google/seed-defs.test.ts pins them).
  google_sync_enabled: 'google_sync',
  google_sync_mode: 'google_sync',
  google_calendar_window_days: 'google_sync',
  // RULE_SETTING_KEYS, written out (notifications/rules.ownership.test.ts pins them): docs/26 §1, 23-P4.
  reminder_minutes_before: 'notifications',
  reminder_24h_enabled: 'notifications',
  teacher_whatsapp_new_student: 'notifications',
  teacher_whatsapp_lesson_reminder: 'notifications',
  follow_up_hours: 'notifications',
  follow_up_slots_from_hours: 'notifications',
  follow_up_slots_to_days: 'notifications',
  feedback_mode: 'notifications',
  teacher_student_chat_mode: 'teacher_chat',
  teacher_chat_number_id: 'teacher_chat',
  teacher_chats_enabled: 'teacher_chat',
  teacher_student_messages_enabled: 'teacher_chat',
  crm_inbox_enabled: 'crm_sections',
  crm_contacts_enabled: 'crm_sections',
  crm_pipeline_enabled: 'crm_sections',
  crm_broadcasts_enabled: 'crm_sections',
  crm_automations_enabled: 'crm_sections',
  crm_ai_enabled: 'crm_sections',
  crm_dashboard_enabled: 'crm_sections',
  crm_instagram_enabled: 'crm_sections',
  crm_messenger_enabled: 'crm_sections',
  crm_api_enabled: 'crm_sections',
  gender_rule: 'gender_rule',
  hr_enabled: 'hr_settings',
  hr_leave_lessons_enabled: 'hr_settings',
  hr_staff_file_enabled: 'hr_settings',
  hr_leave_requests_enabled: 'hr_settings',
  hr_adjustments_enabled: 'hr_settings',
  hr_pay_run_enabled: 'hr_settings',
  hr_leave_approval: 'hr_settings',
  hr_pay_two_people: 'hr_settings',
  hr_pay_alert_percent: 'hr_settings',
  hr_pay_run_day: 'hr_settings',
  hr_pay_staff_sees: 'hr_settings',
  hr_sales_pay_from: 'hr_settings',
  hr_staff_pay_from: 'hr_settings',
  hr_papers_backup: 'hr_settings',
} as const satisfies Record<string, SettingOwner>;

export type OwnedSettingKey = keyof typeof OWNED_SETTING_KEYS;

export const isOwnedSettingKey = (key: string): key is OwnedSettingKey =>
  Object.hasOwn(OWNED_SETTING_KEYS, key);

/** A PATCH body field (camelCase, or the snake_case key itself) → the owned key it names, if any. */
export function ownedKeyOfField(field: string): OwnedSettingKey | null {
  if (isOwnedSettingKey(field)) return field;
  const hit = (Object.keys(OWNED_SETTING_KEYS) as OwnedSettingKey[]).find(
    (k) => camelKey(k) === field,
  );
  return hit ?? null;
}
