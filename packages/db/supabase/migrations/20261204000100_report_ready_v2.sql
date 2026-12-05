-- report_ready_v2: the family's lesson report as the PDF (document header), the report page's link
-- in the text, and two URL buttons: the feedback page (feedback token) and the report page
-- (lesson_reports.public_id), docs/19 «Report flow».
--
-- UTILITY, notifications line, Arabic, POSITIONAL, status not_submitted: the admin submits it from
-- «القوالب». Until it is approved, the PDF job keeps report_ready (session_report_pdf) or, when
-- approved, report_ready_family. Its body values: {{1}} the student, {{2}} the lesson date,
-- {{3}} the teacher, {{4}} the report page.
--
-- Idempotent and expand-only: an existing row with this key (or meta_name + language) is kept.

set local lock_timeout = '5s';

insert into public.message_templates
  (key, meta_name, language, category, line, header_format, status, params, buttons, body_ar,
   footer_ar) values
  ('report_ready_v2', 'report_ready_v2', 'ar', 'utility', 'notifications', 'document',
   'not_submitted',
   '["student_name", "lesson_date", "teacher_name", "report_link"]',
   '[{"type": "url", "text": "رأيكم يهمنا", "url": "https://app.ayatalbayan.com/feedback/{{1}}", "example": "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA.BBBBBBBBBBBBBBBBBBBBBB"}, {"type": "url", "text": "عرض التقرير", "url": "https://app.ayatalbayan.com/report/{{1}}", "example": "0123456789abcdef0123456789abcdef"}]',
   'السلام عليكم ورحمة الله وبركاته
مرفق تقرير حلقة {{1}} بتاريخ {{2}} مع المعلم/ة {{3}}.
ويمكنكم الاطلاع على التقرير عبر الرابط: {{4}}
يسعدنا أن تشاركونا رأيكم من زر «رأيكم يهمنا»، وجزاكم الله خيرًا.', null)
on conflict do nothing;

-- RLS / grants: unchanged (message_templates has RLS since migration 141; only the API writes).
--
-- MANUAL ROLLBACK (only after the code rollback):
--   delete from public.message_templates where key = 'report_ready_v2' and status = 'not_submitted';
