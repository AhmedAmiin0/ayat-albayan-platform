-- Rows for db-restore-check.yml, all of them invented. Loaded once, as `postgres`, into a database
-- built from all migrations. Each odd value is here because one wrong way to dump, load or compare
-- would lose or change it.
\set family '+966500000902'
\set login_admin 'a0000000-0000-4000-8000-000000000001'
\set login_sales 'a0000000-0000-4000-8000-000000000002'
\set login_teacher 'a0000000-0000-4000-8000-000000000003'
\set login_guardian 'a0000000-0000-4000-8000-000000000004'
\set sign_in 'b0000000-0000-4000-8000-000000000001'
\set night_desk 'c0000000-0000-4000-8000-000000000001'
\set teacher 'd0000000-0000-4000-8000-000000000001'
\set guardian 'd0000000-0000-4000-8000-000000000002'
\set student_one 'd0000000-0000-4000-8000-000000000003'
\set student_two 'd0000000-0000-4000-8000-000000000004'
\set subscription 'e0000000-0000-4000-8000-000000000001'
\set rule 'e0000000-0000-4000-8000-000000000002'
\set later_rule 'e0000000-0000-4000-8000-000000000003'
\set held 'f0000000-0000-4000-8000-000000000001'
\set moved 'f0000000-0000-4000-8000-000000000002'
\set expense 'f0000000-0000-4000-8000-000000000003'
\set number 'f0000000-0000-4000-8000-000000000004'

begin;

insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, confirmation_token, recovery_token,
  email_change_token_new, email_change, created_at, updated_at)
select '00000000-0000-0000-0000-000000000000',
  ('a0000000-0000-4000-8000-00000000000' || n)::uuid, 'authenticated', 'authenticated',
  'restore-' || n || '@e2e.local',
  extensions.crypt('invented-' || n, extensions.gen_salt('bf')), now(),
  '{"provider":"email","providers":["email"]}', '{"email_verified":true}', '', '', '', '',
  now(), now()
from generate_series(1, 4) n;
insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at,
  created_at, updated_at)
select id::text, id, jsonb_build_object('sub', id, 'email', email, 'email_verified', true),
  'email', now(), now(), now()
from auth.users where email like 'restore-%@e2e.local';
insert into auth.sessions (id, user_id, created_at, updated_at)
values (:'sign_in', :'login_admin', now(), now());

-- A role of the academy's own (composite key id + base_role) and one grant fewer than the
-- migrations seed: a load that keeps the seeded rows brings the grant back.
insert into public.roles (id, key, name_ar, base_role)
values (:'night_desk', 'night-desk', 'مبيعات الليل', 'sales');
insert into public.role_permissions (role_id, permission) values (:'night_desk', 'inbox.notes');
delete from public.role_permissions where permission = 'mcp.use';
insert into public.profiles (id, role, role_id, full_name, push_tokens) values
  (:'login_admin', 'admin', null, 'مدير تجريبي', '{"a,b","c \"d\" \\ e"}'),
  (:'login_sales', 'sales', :'night_desk', 'مبيعات تجريبي', '{}'),
  (:'login_teacher', 'teacher', null, 'معلم تجريبي', '{}'),
  (:'login_guardian', 'guardian', null, 'ولي أمر تجريبي', '{}');
insert into public.push_device_sessions (token, profile_id, session_id)
values ('invented-token-1', :'login_admin', :'sign_in');
insert into public.web_push_subscriptions (profile_id, endpoint, p256dh, auth, session_id)
values (:'login_admin', 'https://push.invalid/1', repeat('A', 87), repeat('A', 22), :'sign_in');

insert into public.teachers (id, profile_id, display_name_ar, gender, programs, phone_e164,
  rate_30, created_by)
values (:'teacher', :'login_teacher', 'معلم تجريبي', 'male', '{quran,arabic}', '+966500000901',
  50, :'login_admin');
insert into public.guardians (id, profile_id, name, phone_e164, created_by)
values (:'guardian', :'login_guardian', 'ولي أمر تجريبي', :'family', :'login_admin');
insert into public.students (id, guardian_id, name, name_normalized, status, teacher_id,
  brought_by)
values
  (:'student_one', :'guardian', 'طالب أول', 'طالب اول', 'active', :'teacher', :'login_sales'),
  (:'student_two', :'guardian', 'طالب ثان', 'طالب ثان', 'active', :'teacher', null);
-- The row an insert trigger made is taken away again: a load with triggers on makes it anew.
delete from public.student_channels where student_id = :'student_two';

insert into public.subscriptions (id, student_id, package, duration, lessons_total, price,
  price_source, starts_on, status)
values (:'subscription', :'student_two', '8', 30, 8, 320.50,
  '{"kind":"invented","parts":[1,2.5,null]}', '2026-12-01', 'active');
insert into public.payments (subscription_id, amount, currency, method, paid_at,
  original_amount, original_currency, fx_rate)
values (:'subscription', 320.50, 'SAR', 'bank', '2026-12-01T09:00:00.123456Z', 85.47, 'USD',
  3.74985375);
insert into public.schedule_rules (id, teacher_id, duration_min, start_time_local, tz, byday,
  starts_on, first_rule_id, subscription_id)
values
  (:'rule', :'teacher', 30, '18:00', 'Asia/Riyadh', '{1,3}', '2026-12-01', null,
    :'subscription'),
  (:'later_rule', :'teacher', 30, '19:00', 'Asia/Riyadh', '{5}', '2026-12-01', :'rule', null);
insert into public.schedule_rule_students (rule_id, student_id)
values (:'rule', :'student_two');
insert into public.lessons (id, rule_id, teacher_id, starts_at, ends_at, status,
  rescheduled_from_id, created_by)
values
  (:'held', :'rule', :'teacher', '2026-12-02T15:00:00Z', '2026-12-02T15:30:00Z', 'completed',
    null, :'login_admin'),
  (:'moved', null, :'teacher', '2026-12-09T15:00:00Z', '2026-12-09T15:30:00Z', 'scheduled',
    :'held', null);
-- Rewrites the parent row, so it is dumped after the lesson that points at it.
update public.lessons set conflicts = '{"invented":true}' where id = :'held';
insert into public.lesson_students (lesson_id, student_id, attendance)
values (:'held', :'student_one', 'on_time'), (:'held', :'student_two', 'on_time');
insert into public.lesson_reports (lesson_id, student_id, teacher_id, attendance, status,
  version, submitted_at, form_version, content)
values
  (:'held', :'student_two', :'teacher', 'on_time', 'submitted', 1, now(), 2,
    '{"note":"سطر\nثان"}'),
  (:'held', :'student_one', :'teacher', 'on_time', 'submitted', 1, now(), 2, '{"note":"x"}');

insert into public.messages (direction, phone_e164, guardian_id, body, wa_message_id, status)
values ('inbound', :'family', :'guardian', E'سطر أول\nline two\t\\N "quoted"',
  'wamid.INVENTED1', 'read');
insert into public.messages (direction, phone_e164, body, template_params, reply_to_wa_id,
  wa_message_id, status, created_by)
values ('outbound', :'family', '', '["a", {"b": null}]', 'wamid.INVENTED1', 'wamid.INVENTED2',
  'sent', :'login_admin');
-- Work that waits: what «sending off» must hold and «sending on» must find again.
insert into public.messages (direction, phone_e164, body) values ('outbound', :'family', 'later');
insert into public.domain_events (kind, payload) values ('invented.event', '{"id":1}');
-- Heavy work of a kind that no list names: «sending off» must stop it.
select public.enqueue_work('invented.call', 'someone', 'someone:1', '{"id":1}');
-- One waits for its PDF and one failed: «sending off» must make both quiet.
update public.lesson_reports set pdf_status = 'pending' where student_id = :'student_two';
update public.lesson_reports set pdf_status = 'failed' where student_id = :'student_one';

-- One receipt lies only in the old project, which files-at-supabase.sql must find, one in MinIO.
insert into public.expenses (id, month, category, amount, receipt_path)
values (:'expense', '2026-11-01', 'ads', 10, 'invented/one.jpg');
insert into public.expenses (month, category, amount, template_id, receipt_path)
values ('2026-12-01', 'ads', 10, :'expense', 'minio:invented/two.jpg');
insert into public.settings (key, value)
values ('custom.restore_probe', '{"ar":"قيمة","list":[1,2]}');
update public.settings set value = '6', updated_by = :'login_admin'
where key = 'booking_horizon_weeks';
update public.google_account set scopes = '{"scope one","scope,two"}';
-- Counters past the highest row: a load that reads max() instead of the copy's value is caught.
select setval(pg_get_serial_sequence('public.students', 'code_seq'), 5000),
  setval('public.settings_version_seq', 7000);

-- Two saved keys and the audit rows that ask for them after a restore.
insert into public.wa_numbers (id, label, purpose, phone_number_id)
values (:'number', 'رقم تجريبي', 'chat', 'invented-number');
select public.integration_secret_set('WA_VERIFY_TOKEN',
  E'invented "value" \\ with a\nsecond line');
select public.wa_number_secret_set(:'number', 'access_token', 'invented, with a comma: قيمة');
insert into public.audit_log (actor_id, entity, entity_id, action, after) values
  (:'login_admin', 'students', :'student_one', 'invented', '{"n":1e3}'),
  (:'login_admin', 'integration_config', :'number', 'secret_set:WA_VERIFY_TOKEN', '{}'),
  (:'login_admin', 'wa_numbers', :'number', 'secret_set', '{"name":"access_token"}');

commit;
