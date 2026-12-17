import type { UserRole } from '@ab/catalog';
import { createClient } from '@supabase/supabase-js';
import postgres from 'postgres';

function env(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} missing — run \`pnpm env:local\``);
  return value;
}

/**
 * Wipes every public table and all auth users. Local/CI database only (R-NFR-04).
 * message_templates (migration 141) and expense_categories (20261005000204) are reference data
 * seeded by their migrations (like an enum), so they survive; a journey that changes a template's
 * status puts it back, and a category an e2e adds is harmless (its key is unique per run).
 * The five system roles and their grants (20261005000220) survive too; custom roles are dropped.
 * wa_numbers is deleted, not truncated: message_templates.number_id references it (migration 633), so a
 * TRUNCATE … CASCADE of wa_numbers would empty the template registry too; the delete sets it null.
 * wa_meta_apps is deleted after the numbers for the same reason: wa_numbers.meta_app_id references
 * it, so truncating it would cascade through wa_numbers into message_templates.
 * price_lists refuses every change (20261217000400), so its triggers are off only for the wipe and
 * version 1, seeded by that migration, is put back; versions a journey published are gone.
 */
export async function resetDb(): Promise<void> {
  const url = env('DATABASE_URL');
  if (!/127\.0\.0\.1|localhost/.test(url)) throw new Error(`refusing to reset non-local DB: ${url}`);
  const sql = postgres(url, { max: 1, onnotice: () => undefined });
  try {
    const rows = await sql<{ t: string }[]>`
      select format('%I.%I', schemaname, tablename) as t from pg_tables
      where schemaname = 'public'
        and tablename not in (
          'message_templates', 'expense_categories', 'roles', 'role_permissions', 'wa_numbers',
          'wa_meta_apps'
        )`;
    const tables = rows.map((r) => r.t).join(', ');
    await sql.begin(async (tx) => {
      await tx`alter table public.price_lists disable trigger user`;
      await tx`create temp table kept_price_list on commit drop as
        select * from public.price_lists where version = 1`;
      if (rows.length) await tx.unsafe(`truncate ${tables} restart identity cascade`);
      await tx`insert into public.price_lists select * from kept_price_list`;
      await tx`alter table public.price_lists enable trigger user`;
    });
    await sql`delete from public.wa_numbers`;
    await sql`delete from public.wa_meta_apps`;
    await sql`delete from auth.users`;
    await sql`delete from public.roles where not is_system`;
  } finally {
    await sql.end();
  }
}

/**
 * A fresh SAR→USD rate (the 3.75 peg, as the API publishes it) so USD quotes never call the
 * live currency API during e2e (docs/08 §4: a rate fetched < 24 h ago is reused).
 */
export async function seedFxRate(): Promise<void> {
  const sql = postgres(env('DATABASE_URL'), { max: 1, onnotice: () => undefined });
  try {
    await sql`
      insert into public.fx_rates (base, quote, rate, provider, provider_updated_at)
      values ('SAR', 'USD', 0.266667, 'e2e', now())`;
  } finally {
    await sql.end();
  }
}

/**
 * Default academy settings (migrations 073, 123), which resetDb truncates with everything else.
 * auto_messages_enabled (162) is on here: journey 3 asserts the job-queued renewal_due.
 * teachers_always_available (320) is off here: the journeys book inside the grids they set with
 * setAvailability; teachers-always-available.spec turns it on and back off itself.
 * lesson_confirmation_required (code default false) is ON here: the journeys confirm lessons, and
 * the auto-held job must not close lessons they seed in the past mid-run (the OFF path: unit tests
 * + lessons-auto-held.sql.spec).
 * report_teacher_edit_minutes (docs/46, code default 30) is 0 here: a submitted report goes to the
 * family at once, as the journeys expect; teacher-report-edit-window.spec sets 30 and back.
 * The seven teacher page switches (code default false) are ON here: the journeys open the teacher's
 * earnings, statements, feedback and meetings (off: unit tests). The chat mode is WhatsApp here
 * (code default app): the teacher journeys open her WhatsApp chats; teacher-chat-modes.spec
 * covers app.
 */
export async function seedSettings(): Promise<void> {
  const sql = postgres(env('DATABASE_URL'), { max: 1, onnotice: () => undefined });
  try {
    await sql`
      insert into public.settings (key, value)
      values ('late_cancel_hours', 'null'::jsonb), ('booking_horizon_weeks', '5'::jsonb),
        ('renewal_alert_remaining', '2'::jsonb), ('flag_future_lessons_when_unpaid', 'true'::jsonb),
        ('report_teacher_edit_hours', '24'::jsonb), ('reporting_currency', '"SAR"'::jsonb),
        ('report_teacher_edit_minutes', '0'::jsonb),
        ('payout_count_late', 'false'::jsonb), ('payout_count_no_show', 'false'::jsonb),
        ('payout_count_trials', 'false'::jsonb),
        ('auto_messages_enabled', 'true'::jsonb), ('teachers_always_available', 'false'::jsonb),
        ('lesson_confirmation_required', 'true'::jsonb),
        ('teacher_chats_enabled', 'true'::jsonb), ('teacher_student_messages_enabled', 'true'::jsonb),
        ('teacher_earnings_enabled', 'true'::jsonb), ('teacher_statements_enabled', 'true'::jsonb),
        ('teacher_feedback_enabled', 'true'::jsonb),
        ('teacher_internal_meetings_enabled', 'true'::jsonb),
        ('teacher_scheduled_meetings_enabled', 'true'::jsonb),
        ('teacher_student_chat_mode', '"whatsapp"'::jsonb)
      on conflict (key) do update set value = excluded.value`;
  } finally {
    await sql.end();
  }
}

/**
 * The teachers row owned by a teacher account (profile_id), so teacher journeys log in as a real
 * teacher (R-TCH-03). Upsert on profile_id keeps a re-run idempotent. Availability is left to the
 * journeys (journey 5 sets it through the UI).
 */
export async function seedTeacherRow(profileId: string, name: string): Promise<string> {
  const sql = postgres(env('DATABASE_URL'), { max: 1, onnotice: () => undefined });
  try {
    const [row] = await sql<{ id: string }[]>`
      insert into public.teachers (profile_id, display_name_ar, gender, programs, tz)
      values (${profileId}, ${name}, 'female', '{quran}', 'Africa/Cairo')
      on conflict (profile_id) do update set display_name_ar = excluded.display_name_ar
      returning id`;
    if (!row) throw new Error('teacher row not written');
    return row.id;
  } finally {
    await sql.end();
  }
}

export interface SeedUser {
  email: string;
  password: string;
  role: UserRole;
  fullName: string;
}

/** Creates a confirmed auth user plus its profile (role ends up in the JWT via the hook). */
export async function seedUser(user: SeedUser): Promise<string> {
  const admin = createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), {
    auth: { persistSession: false },
  });
  const { data, error } = await admin.auth.admin.createUser({
    email: user.email,
    password: user.password,
    email_confirm: true,
  });
  if (error) throw error;
  const { error: profileError } = await admin
    .from('profiles')
    .insert({ id: data.user.id, role: user.role, full_name: user.fullName });
  if (profileError) throw profileError;
  return data.user.id;
}
