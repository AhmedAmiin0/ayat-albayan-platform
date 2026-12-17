-- teacher_lesson_v4 (docs/71 Part 0): v3's lesson notice with the two link buttons «Google Meet»
-- (GET /meet/<signed token>, a 302 to the lesson's stored link) and «تقرير الحلقة» (as v3). UTILITY, ar,
-- notifications line, positional {{1}}…{{6}}: the teacher, the students, their codes, the time in the
-- teacher's tz, the duration and the meeting place (our classroom only on a platform lesson, else the
-- Meet button). samples / buttons[].example are Meta's review examples.
-- Status not_submitted: the admin submits it from «القوالب»; the API sends it only once approved and keeps
-- teacher_lesson_v3 until then (packages/shared teacher-lesson-v4.ts holds the same row; a test pins them).
-- RLS / grants: unchanged (message_templates, migration 141). Idempotent: an existing row is kept.

insert into public.message_templates
  (key, meta_name, category, line, language, status, params, samples, buttons, body_ar, footer_ar)
values
  ('teacher_lesson_v4', 'teacher_lesson_v4', 'utility', 'notifications', 'ar', 'not_submitted',
   '["teacher_name", "student_names", "student_codes", "lesson_when", "lesson_duration", "meeting_place"]'::jsonb,
   '["أبرار", "سهيلة ومريم", "AB-0101، AB-0102", "الأحد 8 نوفمبر 5:00 م", "30 دقيقة", "غرفة الأكاديمية: https://app.ayatalbayan.com/classroom/0b5c · وزر «Google Meet» رابط احتياطي"]'::jsonb,
   '[{"type": "url", "text": "Google Meet", "url": "https://api.ayatalbayan.com/meet/{{1}}", "example": "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA.BBBBBBBBBBBBBBBBBBBBBB"}, {"type": "url", "text": "تقرير الحلقة", "url": "https://app.ayatalbayan.com/teacher-report/{{1}}", "example": "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA.BBBBBBBBBBBBBBBBBBBBBB"}]'::jsonb,
   'السلام عليكم ورحمة الله وبركاته
الأستاذ/ة {{1}}، تحية طيبة من أكاديمية آيات البيان.
لديك حلقة مع: {{2}}
كود الطالب: {{3}}
الموعد بتوقيتك: {{4}}
مدة الحلقة: {{5}}
مكان الحلقة: {{6}}
نرجو الدخول قبل الموعد بخمس دقائق، وتسجيل تقرير الحلقة بعد انتهائها عبر زر «تقرير الحلقة».
وإذا طرأ ما يمنعك من حضور الحلقة، فنرجو الرد على هذه الرسالة.',
   'أكاديمية آيات البيان')
on conflict (key) do nothing;

-- MANUAL ROLLBACK (only after the code rollback):
--   delete from public.message_templates where key = 'teacher_lesson_v4' and status = 'not_submitted';
