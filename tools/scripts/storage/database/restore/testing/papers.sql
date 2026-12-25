-- What a worker of the restored academy finds, before and after a person asks for the report whose
-- PDF had failed (as reports.repo.ts, retryPdf, does): open items | those whose report is quiet.
create temporary view papers as
select count(*) as open, count(*) filter (where r.paper_quiet) as quiet
from public.work_items w join public.lesson_reports r on r.id::text = w.subject
where w.kind = 'report.paper' and w.state = 'open';

table papers;
update public.lesson_reports set pdf_status = 'pending' where pdf_status = 'failed';
table papers;

-- Heavy work of a kind that no list names must have ended before a worker comes.
select state, code from public.work_items where kind = 'invented.call';
