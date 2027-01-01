import { describe, expect, it } from 'vitest';
import { OWNED_SETTING_KEYS, isOwnedSettingKey } from '../ownership';
import { SEED_ENTRIES } from './seed-entries';

declare global {
  interface ImportMeta {
    glob<T>(pattern: string | string[], options: { query: '?raw'; import: 'default'; eager: true }): Record<string, T>;
  }
}

const FILES = import.meta.glob<string>('../../../db/supabase/migrations/*_config_describe.sql', {
  query: '?raw',
  import: 'default',
  eager: true,
});
const sql = Object.values(FILES)[0] ?? '';

// The one-time override copy (docs/26 §3) names its (key, hint key) pairs: pinned to the registry.
// The 23-P4 notification keys became owned after this migration shipped; it copies only their
// description (never a value), so they stay in the pinned list.
const ownedAtCopy = (key: string): boolean => isOwnedSettingKey(key) && OWNED_SETTING_KEYS[key] !== 'notifications';
/** Keys added after the copy shipped: no override of theirs existed; the seeder writes their description. */
const AFTER_COPY: readonly string[] = [
  'chat_reopen_template', 'crm_media_host', 'crm_media_copy_all', 'whatsapp_calls_enabled', 'calls_permission_template', 'renewal_commission_percent',
  'family_login_enabled', 'login_code_ttl_minutes', 'login_code_max_attempts', 'report_form_v2', 'presence_enabled',
  'meeting_max_minutes', 'meetings_in_app', 'renewal_commission_enabled', 'sales_require_assignee',
  'lesson_confirmation_required',
  'refund_attended_rate_percent', 'lesson_outcome_grace_minutes',
  'short_link_base', 'report_teacher_edit_minutes',
  'teacher_chats_enabled', 'teacher_student_messages_enabled', 'teacher_earnings_enabled',
  'teacher_statements_enabled', 'teacher_feedback_enabled', 'teacher_internal_meetings_enabled',
  'teacher_scheduled_meetings_enabled', 'teacher_student_chat_mode', 'teacher_chat_number_id',
  'family_chat_enabled', 'family_payment_instructions', 'family_meetings_in_app',
  'family_meeting_links_in_app',
  'short_link_default_days', 'short_link_purge_days', 'short_link_extra_hosts',
  'maintenance_mode', 'classroom_mushaf_enabled', 'app_min_build_staff', 'app_min_build_family',
  'classroom_books_enabled', 'books_max_mb', 'books_max_pages',
  'lesson_attend_ring_enabled', 'lesson_ring_first_min', 'lesson_ring_second_min',
  'lesson_call_enabled', 'lesson_call_daily_max', 'lesson_call_ring_seconds',
  'classroom_video_enabled', 'classroom_phone_share_enabled',
  'classroom_phone_board_enabled', 'end_for_all_before_min', 'trial_lessons_platform',
  'classroom_server', 'classroom_cloud_hours',
];

describe('migration config_describe', () => {
  it('copies exactly the registry hint keys, never a key owned at copy time (send gate, Google)', () => {
    const pairs = [...sql.matchAll(/\('([a-z0-9_]+)', '([A-Za-z0-9_.]+)'\)/g)].map((m) => [m[1], m[2]]);
    const want = SEED_ENTRIES.filter(
      (e) => e.hintKey && !ownedAtCopy(e.key) && !AFTER_COPY.includes(e.key),
    ).map((e) => [e.key, e.hintKey]);
    expect(pairs).toEqual(want);
  });

  it('writes no value: new rows are JSON null and the conflict branch sets only the description', () => {
    const copy = sql.slice(sql.indexOf('with pairs'));
    const update = /on conflict \(key\) do update set([\s\S]*?)where s\.description is null/.exec(copy)?.[1] ?? '';
    expect(update).toContain('description = excluded.description');
    expect(update).not.toMatch(/\bvalue\s*=/);
    expect(copy).toContain("'null'::jsonb");
    expect(sql).not.toMatch(/messaging_enabled|auto_messages_enabled|crm_cutover_done|comms_source|google_sync/);
  });

  it('config_describe is service-role only and checks the 500-character limit', () => {
    expect(sql).toContain('grant execute on function public.config_describe(text, text, text, uuid) to service_role');
    expect(sql).toContain('char_length(p_text) > 500');
  });

  it('never cuts a longer override, and a description-only insert has no writer', () => {
    expect(sql).toContain('where char_length(o.value) <= 500');
    expect(sql).not.toContain('left(o.value');
    expect(sql).toContain("values (p_key, 'null'::jsonb, p_text, p_text is not null)");
  });
});
