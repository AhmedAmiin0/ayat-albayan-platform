-- Report papers and their notices since heavy work is kept as rows (docs/09 «Heavy work», read-only).
-- count: papers_ready_since
select count(*) from public.lesson_reports where status = 'submitted' and submitted_at >= '2027-01-01T08:03:00Z' and pdf_status = 'ready';

-- count: papers_failed_since
select count(*) from public.lesson_reports where status = 'submitted' and submitted_at >= '2027-01-01T08:03:00Z' and pdf_status = 'failed';

-- count: papers_without_state_since
select count(*) from public.lesson_reports where status = 'submitted' and submitted_at >= '2027-01-01T08:03:00Z' and pdf_status is null;

-- count: papers_waiting_over_an_hour
select count(*) from public.lesson_reports where status = 'submitted' and submitted_at < '2027-01-02T07:30:00Z' and pdf_status in ('pending', 'rendering');

-- count: notices_out_since
select count(*) from public.messages where template_key in ('report_ready', 'report_ready_v2', 'report_ready_family') and created_at >= '2027-01-01T08:03:00Z' and status in ('sent', 'delivered', 'read');

-- count: notices_failed_since
select count(*) from public.messages where template_key in ('report_ready', 'report_ready_v2', 'report_ready_family') and created_at >= '2027-01-01T08:03:00Z' and status = 'failed';

-- count: notices_waiting_over_an_hour
select count(*) from public.messages where template_key in ('report_ready', 'report_ready_v2', 'report_ready_family') and created_at >= '2027-01-01T08:03:00Z' and created_at < '2027-01-02T07:30:00Z' and status = 'queued';
