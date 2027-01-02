-- Renewal notices: what went out and what the per-person limit held back (read-only).
-- count: renewal_links_all
select count(*) from public.messages where template_key = 'academy_package_renewal_link_v1';

-- count: renewal_links_out
select count(*) from public.messages where template_key = 'academy_package_renewal_link_v1' and status in ('sent', 'delivered', 'read');

-- count: renewal_links_arrived
select count(*) from public.messages where template_key = 'academy_package_renewal_link_v1' and status in ('delivered', 'read');

-- count: renewal_links_held_back
select count(*) from public.messages where template_key = 'academy_package_renewal_link_v1' and status = 'failed' and error_code = '131049';

-- count: renewal_links_failed_otherwise
select count(*) from public.messages where template_key = 'academy_package_renewal_link_v1' and status = 'failed' and error_code <> '131049';

-- count: renewal_links_queued
select count(*) from public.messages where template_key = 'academy_package_renewal_link_v1' and status = 'queued';

-- count: renewal_links_before_this_year
select count(*) from public.messages where template_key = 'academy_package_renewal_link_v1' and created_at < '2027-01-01T00:00:00Z';

-- count: renewal_links_second_january
select count(*) from public.messages where template_key = 'academy_package_renewal_link_v1' and created_at >= '2027-01-02T00:00:00Z';

-- count: package_finished_all
select count(*) from public.messages where template_key = 'package_finished';

-- count: package_finished_arrived
select count(*) from public.messages where template_key = 'package_finished' and status in ('delivered', 'read');

-- count: package_finished_failed
select count(*) from public.messages where template_key = 'package_finished' and status = 'failed';

-- count: held_back_by_limit_30_days
select count(*) from public.messages where error_code = '131049' and created_at >= '2026-12-03T00:00:00Z';

-- count: old_renewal_due_queued
select count(*) from public.messages where template_key = 'renewal_due' and status = 'queued';
