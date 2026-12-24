-- Files that lie only in the storage of the Supabase project the rows came from: no copy holds them
-- (docs/backups.md, steps 13 and 15). `<table.column>|<how many>`, last `in all|<how many>`. A
-- stored path that begins with `minio:` is in our own MinIO, each other one is such a file.
with paths (place, path) as (
  select 'lesson_reports.pdf_path', pdf_path from public.lesson_reports
  union all select 'report_attachments.storage_path', storage_path from public.report_attachments
  union all select 'lesson_files.storage_path', storage_path from public.lesson_files
  union all select 'payments.receipt_path', receipt_path from public.payments
  union all select 'payment_attachments.path', path from public.payment_attachments
  union all select 'expenses.receipt_path', receipt_path from public.expenses
  union all select 'teacher_payments.receipt_path', receipt_path from public.teacher_payments
  union all select 'teacher_payouts.receipt_path', receipt_path from public.teacher_payouts
  union all select 'assistant_statements.receipt_path', receipt_path from public.assistant_statements
  union all select 'invoices.storage_path', storage_path from public.invoices
  union all select 'saved_replies.attachment_path', attachment_path from public.saved_replies
  union all select 'messages.media_path', media_path from public.messages
  union all select 'profiles.avatar_path', avatar_path from public.profiles
  union all select 'teachers.avatar_path', avatar_path from public.teachers
  union all select 'channel_messages.attachment_path', attachment_path from public.channel_messages
  union all select 'lesson_resources.storage_path', storage_path from public.lesson_resources
  union all select 'staff_papers.path', path from public.staff_papers
  union all select 'lesson_recordings.file_path', file_path from public.lesson_recordings
  union all select 'lesson_books.source_path', source_path from public.lesson_books
  union all select 'lesson_books.files_path', files_path from public.lesson_books
)
select coalesce(place, 'in all'), count(*)
from paths
where path <> '' and path not like 'minio:%'
group by rollup (place)
order by place nulls last;
