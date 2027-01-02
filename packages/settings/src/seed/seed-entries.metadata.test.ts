import { describe, expect, it } from 'vitest';
import { OWNED_SETTING_KEYS } from '../ownership';
import { SETTING_KEYS, SETTINGS_REGISTRY } from '../registry';
import { SEED_ENTRIES } from './seed-entries';

const byKey = new Map(SEED_ENTRIES.map((e) => [e.key, e]));
const keysWhere = (pick: (e: (typeof SEED_ENTRIES)[number]) => boolean): string[] =>
  SEED_ENTRIES.filter(pick).map((e) => e.key).sort();

/** docs/26b §2: the values-page groups of the CONFIG keys of docs/26 §1 and docs/30. */
const CONFIG_GROUPS: Record<string, string[]> = {
  schedule: ['booking_horizon_weeks', 'late_cancel_hours', 'makeup_window_days', 'teachers_always_available',
    'lesson_confirmation_required', 'lesson_outcome_grace_minutes'],
  attend: ['lesson_attend_ring_enabled', 'lesson_ring_first_min', 'lesson_ring_second_min',
    'lesson_call_enabled', 'lesson_call_daily_max', 'lesson_call_ring_seconds'],
  classroom: ['join_opens_before_min', 'join_closes_after_min', 'default_meeting_title', 'meeting_max_minutes',
    'end_for_all_before_min', 'meeting_link_auto', 'trial_lessons_platform', 'meetings_in_app',
    'classroom_mushaf_enabled', 'classroom_books_enabled', 'classroom_video_enabled',
    'classroom_phone_board_enabled', 'classroom_server', 'classroom_cloud_hours'],
  reports: ['report_teacher_edit_minutes', 'report_teacher_edit_hours', 'report_form_v2', 'short_link_base',
    'short_link_default_days', 'short_link_purge_days', 'short_link_extra_hosts'],
  accounts: ['reporting_currency', 'renewal_alert_remaining', 'subscription_expiry_days', 'flag_future_lessons_when_unpaid', 'refund_attended_rate_percent', 'fx_fresh_hours'],
  payouts: ['payout_count_late', 'payout_count_no_show', 'payout_count_trials'],
  uploads: ['upload_max_mb', 'books_max_mb', 'books_max_pages'],
  academy: ['academy_whatsapp_e164', 'academy_timezone', 'academy_contact', 'recording_consent_notice', 'feedback_rate_window_min',
    'family_login_enabled', 'login_code_ttl_minutes', 'login_code_max_attempts'],
  messaging: ['quick_reply_window_hours', 'reminder_lookahead_hours', 'chat_reopen_template', 'whatsapp_calls_enabled', 'calls_permission_template', 'crm_media_host', 'crm_media_copy_all', 'presence_enabled'],
  sales: ['sales_auto_assign', 'sales_require_assignee', 'renewal_commission_enabled', 'renewal_commission_percent'],
  retention: ['recording_retention_days', 'activity_retention_days'],
  teachers: ['teacher_earnings_enabled', 'teacher_statements_enabled', 'teacher_feedback_enabled'],
  family: [
    'family_chat_enabled',
    'family_meetings_in_app',
    'family_meeting_links_in_app',
    'family_payment_instructions',
  ],
  system: ['maintenance_mode', 'app_min_build_staff', 'app_min_build_family', 'classroom_phone_share_enabled'],
};
/** docs/26 §1: the 8 notification keys and the send-gate keys. */
const NOTIFICATION_KEYS = [
  'reminder_minutes_before', 'reminder_24h_enabled', 'teacher_whatsapp_new_student', 'teacher_whatsapp_lesson_reminder',
  'follow_up_hours', 'follow_up_slots_from_hours', 'follow_up_slots_to_days', 'feedback_mode',
];
const SAFETY_KEYS = ['messaging_enabled', 'auto_messages_enabled', 'crm_cutover_done', 'comms_source'];

describe('registry metadata (docs/26 §1, §2b; owner defaults 2026-10-23)', () => {
  it('every registry entry declares module and group', () => {
    const missing = SETTING_KEYS.filter((k) => {
      const d: { module?: string; group?: string } = SETTINGS_REGISTRY[k];
      return !d.module || !d.group;
    });
    expect(missing).toEqual([]);
  });

  it('the 78 CONFIG keys (28 + chat_reopen_template + whatsapp_calls_enabled + calls_permission_template + renewal_commission_percent, docs/28, + renewal_commission_enabled, + the 3 family login keys, docs/30, + crm_media_host, crm_media_copy_all, + report_form_v2, + meetings_in_app, docs/35, + meeting_max_minutes, + presence_enabled, docs/33, + sales_require_assignee, docs/16 row 39, + lesson_confirmation_required, lesson_outcome_grace_minutes, + short_link_base, + refund_attended_rate_percent, + report_teacher_edit_minutes, docs/46, + the 3 teacher page switches, + the 3 family app keys, docs/50, + family_meeting_links_in_app, docs/81, + the 3 managed short link keys, docs/19, + maintenance_mode, + classroom_mushaf_enabled, docs/73, + the 2 app minimum builds, + the 3 lesson book keys, docs/74, + the 3 attendance ring keys, docs/77, + classroom_video_enabled, classroom_phone_share_enabled and classroom_phone_board_enabled, docs/78, + the 3 lesson call keys, docs/79, + end_for_all_before_min, + classroom_server and classroom_cloud_hours, docs/80, + trial_lessons_platform) sit in their «القيم» group, scope config', () => {
    const config = Object.values(CONFIG_GROUPS).flat();
    expect(config).toHaveLength(78);
    for (const [group, keys] of Object.entries(CONFIG_GROUPS))
      expect([group, keysWhere((e) => e.group === group && e.scope === 'config')]).toEqual([group, [...keys].sort()]);
    expect(keysWhere((e) => e.scope === 'config')).toEqual([...config].sort());
  });

  it('the 8 notification keys: group notifications, scope module, owned by the notification rules (23-P4)', () => {
    expect(keysWhere((e) => e.group === 'notifications')).toEqual([...NOTIFICATION_KEYS].sort());
    for (const k of NOTIFICATION_KEYS) expect(byKey.get(k)).toMatchObject({ scope: 'module', ownedBy: 'notifications' });
  });

  it('the teacher chat mode, number and chat switches: group teachers, scope module, owned', () => {
    const keys = ['teacher_student_chat_mode', 'teacher_chat_number_id', 'teacher_chats_enabled',
      'teacher_student_messages_enabled'];
    for (const k of keys)
      expect(byKey.get(k)).toMatchObject({ group: 'teachers', scope: 'module', ownedBy: 'teacher_chat' });
  });

  it('the send-gate keys: group safety, owned by their module page', () => {
    expect(keysWhere((e) => e.group === 'safety')).toEqual([...SAFETY_KEYS].sort());
  });

  it('ownership agrees with OWNED_SETTING_KEYS both ways', () => {
    for (const [key, owner] of Object.entries(OWNED_SETTING_KEYS))
      expect([key, byKey.get(key)?.ownedBy]).toEqual([key, owner]);
    expect(keysWhere((e) => e.ownedBy !== null)).toEqual(Object.keys(OWNED_SETTING_KEYS).sort());
    expect(byKey.get('comms_source')?.ownedBy).toBe('communications');
    expect(byKey.get('messaging_enabled')?.ownedBy).toBe('messages_gate');
  });

  it('confirmations are exactly the owner defaults', () => {
    expect(keysWhere((e) => e.confirm === 'typed')).toEqual(['activity_retention_days', 'recording_retention_days']);
    expect(keysWhere((e) => e.confirm === 'simple')).toEqual(['app_min_build_family', 'app_min_build_staff', 'classroom_books_enabled', 'classroom_mushaf_enabled', 'classroom_phone_board_enabled', 'classroom_phone_share_enabled', 'classroom_server', 'classroom_video_enabled', 'crm_media_copy_all', 'family_chat_enabled', 'family_login_enabled', 'lesson_attend_ring_enabled', 'lesson_call_enabled', 'maintenance_mode', 'meeting_link_auto', 'report_form_v2', 'sales_auto_assign', 'sales_require_assignee', 'teachers_always_available', 'trial_lessons_platform', 'whatsapp_calls_enabled']);
  });

  it('reachesFamilies marks what families see or receive, and only that', () => {
    for (const k of ['messaging_enabled', 'auto_messages_enabled', 'comms_source', 'academy_contact', 'academy_whatsapp_e164',
      'recording_consent_notice', 'quick_reply_window_hours', 'meeting_link_auto', 'trial_lessons_platform', 'default_meeting_title', 'feedback_mode',
      'reminder_minutes_before', 'follow_up_hours']) expect([k, byKey.get(k)?.reachesFamilies]).toEqual([k, true]);
    for (const k of ['teacher_whatsapp_new_student', 'payout_count_late', 'reporting_currency', 'activity_retention_days',
      'google_sync_enabled', 'crm_cutover_done']) expect([k, byKey.get(k)?.reachesFamilies]).toEqual([k, false]);
  });

  it('module is the domain file of the entry', () => {
    expect(byKey.get('follow_up_hours')?.module).toBe('follow_ups');
    expect(byKey.get('reminder_lookahead_hours')?.module).toBe('notifications');
    expect(byKey.get('feedback_rate_window_min')?.module).toBe('feedback');
    expect(byKey.get('recording_consent_notice')?.module).toBe('recordings');
  });
});
